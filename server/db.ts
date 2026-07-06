import { eq, desc, and, lt, sql, isNull, inArray, isNotNull, or, ne } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { createPool, type Pool as MySqlPool } from "mysql2";
import { InsertUser, users, businesses, contents, InsertBusiness, InsertContent, creditTransactions, socialConnections, pushSubscriptions, scheduledPosts, InsertScheduledPost, payments, InsertPayment, products, InsertProduct, systemSettings, freeGrantSignals, teamInvites, appleTransactions, InsertAppleTransaction } from "../drizzle/schema";
import { ENV } from './_core/env';
import { type PlanTier, type BillingCycle, quotaForCycle, computeMonthlyRenewal, consumeQuotaSource } from "@shared/plans";

// ثوابت الأعمال (مثبتة حسب اتفاق المستخدم)
export const FREE_LIMIT = 5;            // عدد التوليدات المجانية لكلا النوعين (رصيد ترحيبي 5$ = 5 تصاميم @ 1$)
export const CHARGE_PER_GENERATION = 1; // خصم 1 دولار لكل توليد (للحر/الوكالة)

// الكاروسيل الحقيقي: 3 شرائح متسلسلة، تكلفته = 3 توليدات.
export const CAROUSEL_SLIDE_COUNT = 3;
export const CAROUSEL_CHARGE = CHARGE_PER_GENERATION * CAROUSEL_SLIDE_COUNT; // 3 دولار

// حدود عدد العلامات التجارية حسب حالة الاشتراك الشهري/السنوي (نوع حساب موحّد).
export const MAX_BRANDS_SUBSCRIBER = 6; // المشترك شهرياً/سنوياً
export const MAX_BRANDS_FREE = 1;       // غير المشترك: علامة واحدة فقط

/**
 * المصدر الوحيد لحالة الاشتراك: هل المستخدم مشترك بباقة نشطة (شهري/سنوي)؟
 * نوع الحساب أُلغي توحيداً — كل مستخدم يستطيع الاشتراك وشحن الرصيد معاً.
 * الاشتراك نشط = planTier != none (تنتهي صلاحية السنوي تلقائياً عبر ensureQuotaFresh).
 */
export function isMonthlySubscriber(user: { planTier?: string | null } | null | undefined): boolean {
  return !!user && !!user.planTier && user.planTier !== "none";
}

/** الحد الأقصى لعدد العلامات حسب حالة الاشتراك. */
export function maxBrandsFor(user: { planTier?: string | null } | null | undefined): number {
  return isMonthlySubscriber(user) ? MAX_BRANDS_SUBSCRIBER : MAX_BRANDS_FREE;
}

/** عدد العلامات التجارية الحالية للمستخدم. */
export async function countBusinesses(userId: number): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const rows = await db.select().from(businesses).where(eq(businesses.userId, userId));
  return rows.length;
}

let _db: ReturnType<typeof drizzle> | null = null;
let _pool: MySqlPool | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
// يستخدم pool حقيقي مع keep-alive بدل اتصال مفرد. الاتصال المفرد
// يُغلقه خادم MySQL بعد خمول طويل، فتفشل أول استعلام cron بخطأ
// PROTOCOL_CONNECTION_LOST. الـ pool يتخلّص من الاتصالات الميّتة تلقائياً،
// وenableKeepAlive يبقي الاتصال حيّاً.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _pool = createPool({
        uri: process.env.DATABASE_URL,
        waitForConnections: true,
        connectionLimit: 10,
        maxIdle: 10,
        idleTimeout: 60000,
        enableKeepAlive: true,
        keepAliveInitialDelay: 10000,
      });
      _db = drizzle(_pool);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
      _pool = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

/**
 * يُطبَّق عند أول دخول للمستخدم: إن وُجدت دعوة فريق معلّقة لبريده، يُمنح الدور تلقائياً
 * وتُعلَّم الدعوة كمُطبَّقة. يُرجع الدور المُطبَّق أو null. آمن للاستدعاء في كل دخول.
 */
export async function applyPendingInviteByEmail(email: string | null | undefined): Promise<"admin" | "mediator" | null> {
  if (!email) return null;
  const db = await getDb();
  if (!db) return null;
  const e = email.trim().toLowerCase();
  try {
    const rows = await db.select().from(teamInvites).where(and(eq(teamInvites.email, e), eq(teamInvites.applied, false))).limit(1);
    const invite = rows[0];
    if (!invite) return null;
    await db.update(users).set({ role: invite.role }).where(sql`lower(${users.email}) = ${e}`);
    await db.update(teamInvites).set({ applied: true }).where(eq(teamInvites.id, invite.id));
    return invite.role;
  } catch (err) {
    console.error("[Team] applyPendingInviteByEmail failed:", err);
    return null;
  }
}

// ============================================================
// User account: type, free usage, credit, subscription, active brand
// ============================================================

/** تحديد نوع الحساب عند أول دخول (Onboarding). */
export async function setAccountType(userId: number, accountType: "brand_owner" | "freelancer") {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ accountType }).where(eq(users.id, userId));
}

/** ضبط العلامة النشطة (للوكالة). */
export async function setActiveBrand(userId: number, brandId: number | null) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ activeBrandId: brandId }).where(eq(users.id, userId));
}

/** زيادة عداد التوليد المجاني بمقدار 1. */
export async function incrementFreeUsed(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ freeUsed: sql`${users.freeUsed} + 1` }).where(eq(users.id, userId));
}

/** إنقاص عداد التوليد المجاني بمقدار 1 (استرداد عند الفشل) — لا ينزل تحت الصفر. */
export async function decrementFreeUsed(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ freeUsed: sql`GREATEST(${users.freeUsed} - 1, 0)` }).where(eq(users.id, userId));
}

/** تعبئة الرصيد (للحر/الوكالة) وتسجيل المعاملة. */
export async function topupCredit(userId: number, amount: number, note?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ creditBalance: sql`${users.creditBalance} + ${amount}` }).where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const balanceAfter = Number(fresh[0]?.creditBalance ?? 0);
  await db.insert(creditTransactions).values({
    userId,
    kind: "topup",
    amount: amount.toFixed(2),
    balanceAfter: balanceAfter.toFixed(2),
    note: note ?? `تعبئة رصيد ${amount}$`,
  });
  return balanceAfter;
}

/** خصم مبلغ من الرصيد وتسجيل المعاملة. */
export async function chargeCredit(userId: number, amount: number, contentId?: number, note?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ creditBalance: sql`${users.creditBalance} - ${amount}` }).where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const balanceAfter = Number(fresh[0]?.creditBalance ?? 0);
  await db.insert(creditTransactions).values({
    userId,
    kind: "charge",
    amount: amount.toFixed(2),
    balanceAfter: balanceAfter.toFixed(2),
    contentId: contentId ?? null,
    note: note ?? `خصم توليد ${amount}$`,
  });
  return balanceAfter;
}

/** استرداد مبلغ للرصيد وتسجيل معاملة refund (عند فشل التوليد بعد الخصم). */
export async function refundCredit(userId: number, amount: number, contentId?: number, note?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  if (amount <= 0) return;
  await db.update(users).set({ creditBalance: sql`${users.creditBalance} + ${amount}` }).where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const balanceAfter = Number(fresh[0]?.creditBalance ?? 0);
  await db.insert(creditTransactions).values({
    userId,
    kind: "refund",
    amount: amount.toFixed(2),
    balanceAfter: balanceAfter.toFixed(2),
    contentId: contentId ?? null,
    note: note ?? `استرداد توليد فاشل ${amount}$`,
  });
  return balanceAfter;
}

/** إعادة وحدة واحدة لحصة صاحب الأعمال (عكس consumeQuota): أولاً الحصة المستهلكة ثم الصور الإضافية. */
export async function refundQuota(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const u = rows[0];
  if (!u) return;
  // إذا كان هناك استهلاك من الحصة نردّه أولاً؛ وإلا نعيد صورة إضافية.
  if ((u.quotaUsed ?? 0) > 0) {
    await db.update(users).set({ quotaUsed: sql`${users.quotaUsed} - 1` }).where(eq(users.id, userId));
  } else {
    await db.update(users).set({ extraImages: sql`${users.extraImages} + 1` }).where(eq(users.id, userId));
  }
}

// ============================================================
// محاسبة السجل والاسترداد الآلي عند الفشل بعد الإرسال
// ============================================================

/**
 * تسجيل ما خُصِم فعلاً على السجل وقت التوليد، لتمكين الاسترداد الآلي الدقيق عند الفشل.
 * kind: free أو quota (تُعكَس بعدد units)، credit (يُسترد amount)، none (لا شيء).
 */
export async function setContentCharge(
  id: number,
  kind: "free" | "quota" | "credit" | "none",
  amount: number,
  units: number,
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .update(contents)
    .set({ chargeKind: kind, chargeAmount: amount.toFixed(2), chargeUnits: units })
    .where(eq(contents.id, id));
}

/**
 * استرداد ما خُصِم لسجل واحد فقط (حارس refundedAt يمنع الازدواج) — يُستدعى
 * عند أي تحوّل إلى failed بعد الإرسال (fal فشل/مهلة/فشل حفظ).
 *
 * يعتمد على أعمدة chargeKind/chargeAmount/chargeUnits المخزّنة وقت الخصم.
 * يحجز الاسترداد ذريّاً عبر UPDATE مشروط على refundedAt IS NULL لمنع السباق.
 * يُرجع true إذا تمّ استرداد فعلي الآن، false إذا لا شيء لاسترداده أو سبق استرداده.
 * يُستخدم خادمياً بمعرّف السجل فقط (لا قيد المستخدم) داخل الكرون ومسارات الفشل.
 */
export async function refundContentIfCharged(contentId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const rows = await db.select().from(contents).where(eq(contents.id, contentId)).limit(1);
  const c = rows[0];
  if (!c) return false;
  if (c.refundedAt) return false; // سبق استرداده
  const kind = c.chargeKind ?? "none";
  if (kind === "none") return false; // لا خصم مسجل

  // استرداد فقط عند الفشل *النهائي* بعد استنفاد إعادة المحاولة التلقائية (falRetries >= 2).
  // بهذا لا نسترد عند فشل مؤقت ستُنقذه إعادة المحاولة (وإلا لكان العميل استرد وحصل على التصميم معاً).
  const MAX_RETRIES = 2;
  if ((c.falRetries ?? 0) < MAX_RETRIES) return false;

  // حجز ذريّ: نضبط refundedAt فقط إذا كان NULL؛ إن تأثّر 0 صفوف فأحد سبقنا — نتوقف.
  const claim = await db
    .update(contents)
    .set({ refundedAt: new Date() })
    .where(and(eq(contents.id, contentId), isNull(contents.refundedAt)));
  // mysql2 يُرجع affectedRows عبر rowsAffected/affectedRows حسب المحرّك؛ نتحقق بأمان.
  const affected = (claim as any)?.rowsAffected ?? (claim as any)?.[0]?.affectedRows ?? (Array.isArray(claim) ? (claim[0] as any)?.affectedRows : undefined);
  if (affected === 0) return false; // سباق: استُرد للتوّ في خيط آخر

  const units = c.chargeUnits ?? 1;
  try {
    if (kind === "free") {
      for (let i = 0; i < units; i++) await decrementFreeUsed(c.userId);
    } else if (kind === "quota") {
      for (let i = 0; i < units; i++) await refundQuota(c.userId);
    } else if (kind === "credit") {
      const amount = Number(c.chargeAmount ?? 0);
      if (amount > 0) await refundCredit(c.userId, amount, contentId, "استرداد تلقائي لتوليد فاشل");
    }
  } catch (err) {
    // في حال فشل الاسترداد الفعلي، نرجع refundedAt إلى NULL حتى تُعاد المحاولة لاحقاً.
    await db.update(contents).set({ refundedAt: null }).where(eq(contents.id, contentId));
    console.error(`[refundContentIfCharged] فشل الاسترداد الفعلي (id=${contentId}):`, err);
    return false;
  }
  console.log(`[refundContentIfCharged] استرداد ناجح (id=${contentId}, kind=${kind}, units=${units}, amount=${c.chargeAmount})`);
  return true;
}

/**
 * وضع علامة "تم الاسترداد" يدوياً على سجل — يُستدعى من مسارات الاسترداد اليدوي
 * (فشل الإرسال في generate/regenerate) بعد عكس المحاسبة، لمنع أي استرداد آلي
 * لاحق مزدوج عبر refundContentIfCharged مهما تغيّر منطق falRetries مستقبلاً.
 */
export async function markContentRefunded(contentId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .update(contents)
    .set({ refundedAt: new Date() })
    .where(and(eq(contents.id, contentId), isNull(contents.refundedAt)));
}

// ============================================================
// Business subscriptions (باقات أصحاب الأعمال: حصة صور شهرية/سنوية)
// ============================================================

/** حساب تاريخ التجديد القادم (بعد شهر واحد من الأساس). */
function addMonths(base: Date, months: number): Date {
  const d = new Date(base);
  d.setMonth(d.getMonth() + months);
  return d;
}

/** خيارات تفعيل الاشتراك (للتكرار والترقية/الترحيل). */
export interface ActivateSubscriptionOptions {
  /** معرّف التكرار لدى MyFatoorah (للشهري المتكرر فقط). null = بلا تكرار (سنوي). */
  recurringId?: string | null;
  /** نوع العملية: subscribe = اشتراك جديد، upgrade = ترقية فورية مع ترحيل الصور. */
  action?: "subscribe" | "upgrade";
  /** عدد الصور المتبقية المراد ترحيلها فوق الحصة الجديدة (للترقية). */
  carryOverImages?: number;
}

/**
 * تفعيل/تغيير باقة صاحب الأعمال (تُستدعى بعد تأكيد الدفع فقط).
 * يضبط الحصة الكاملة للدورة، ويصفّر الاستهلاك، ويضبط تاريخ التجديد والانتهاء.
 *
 * الترقية (action=upgrade): تُرحّل الصور المتبقية (carryOverImages) فوق حصة الباقة الجديدة
 * (عبر خصمها من quotaUsed السالب) وتُعاد الدورة من الآن.
 * التكرار (recurringId): يُخزّن وتُضبط الحالة active مع تفعيل التجديد التلقائي.
 */
export async function activateSubscription(
  userId: number,
  tier: PlanTier,
  cycle: BillingCycle,
  options: ActivateSubscriptionOptions = {}
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const now = new Date();
  const quota = quotaForCycle(tier, cycle);
  // للشهري: تجديد بعد شهر. للسنوي: الحصة سنوية دفعة واحدة والتجديد بعد سنة.
  const renewsAt = cycle === "monthly" ? addMonths(now, 1) : addMonths(now, 12);
  const subscriptionEndsAt = cycle === "yearly" ? addMonths(now, 12) : null;

  // ترحيل الصور المتبقية عند الترقية: quotaUsed سالب يعني رصيد إضافي فوق الحصة.
  const carry = options.action === "upgrade" ? Math.max(0, Math.floor(options.carryOverImages ?? 0)) : 0;
  const quotaUsed = carry > 0 ? -carry : 0;

  // إعدادات التكرار: شهري بـrecurringId → active وتجديد تلقائي، غير ذلك → none.
  const recurringId = options.recurringId ?? null;
  const recurringStatus: "none" | "active" = recurringId ? "active" : "none";

  await db
    .update(users)
    .set({
      planTier: tier,
      billingCycle: cycle,
      quotaTotal: quota,
      quotaUsed,
      renewsAt,
      subscriptionEndsAt,
      recurringId,
      recurringStatus,
      autoRenew: recurringId ? true : false,
      // أي ترقية/اشتراك جديد يلغي أي طلب تخفيض معلّق ويصفّر عدّاد الفشل.
      pendingDowngradeTier: "none",
      recurringFailedAttempts: 0,
      lastRecurringChargeAt: now,
    })
    .where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return fresh[0];
}

/**
 * يضمن تجديد الحصة إذا تجاوز تاريخ renewsAt (للشهري).
 * يدفع تاريخ التجديد إلى الأمام بمقدار الأشهر الفائتة ويصفّر الاستهلاك.
 * لا يفعل شيئاً للحسابات غير المشتركة.
 */
export async function ensureQuotaFresh(userId: number) {
  const db = await getDb();
  if (!db) return;
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const u = rows[0];
  if (!u || u.planTier === "none" || !u.renewsAt) return;
  const now = new Date();
  if (now < new Date(u.renewsAt)) return;

  // السنوي: الحصة سنوية، لا يُعاد تعبئتها إلا عند انتهاء السنة.
  if (u.billingCycle === "yearly") {
    if (u.subscriptionEndsAt && now >= new Date(u.subscriptionEndsAt)) {
      // انتهت السنة دون تجديد دفع → تعود للحالة غير المشتركة.
      await db.update(users).set({ planTier: "none", billingCycle: "none", quotaTotal: 0, quotaUsed: 0, renewsAt: null, subscriptionEndsAt: null }).where(eq(users.id, userId));
    }
    return;
  }

  // الشهري: دفع تاريخ التجديد للأمام وتصفير الاستهلاك (منطق محض موحّد).
  const { renewed, nextRenewsAt } = computeMonthlyRenewal(new Date(u.renewsAt), now);
  if (renewed) {
    await db.update(users).set({ quotaUsed: 0, renewsAt: nextRenewsAt }).where(eq(users.id, userId));
  }
}

/** خصم صورة واحدة من حصة صاحب الأعمال (أولاً الحصة ثم الصور الإضافية). */
export async function consumeQuota(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const u = rows[0];
  if (!u) throw new Error("User not found");
  const source = consumeQuotaSource(u.quotaTotal, u.quotaUsed, u.extraImages);
  if (source === "quota") {
    await db.update(users).set({ quotaUsed: sql`${users.quotaUsed} + 1` }).where(eq(users.id, userId));
  } else if (source === "extra") {
    await db.update(users).set({ extraImages: sql`${users.extraImages} - 1` }).where(eq(users.id, userId));
  } else {
    throw new Error("لا توجد حصة متاحة");
  }
}

/** شراء صور إضافية (1$ للصورة) — تُضاف إلى extraImages. الدفع يُربط لاحقاً. */
export async function buyExtraImages(userId: number, count: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ extraImages: sql`${users.extraImages} + ${count}` }).where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return fresh[0]?.extraImages ?? 0;
}

/** سجل معاملات الرصيد. */
export async function listCreditTransactions(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(creditTransactions).where(eq(creditTransactions.userId, userId)).orderBy(desc(creditTransactions.createdAt)).limit(100);
}

// ============================================================
// Businesses (تدعم عدة علامات للوكالة)
// ============================================================

/** كل العلامات التجارية للمستخدم. */
export async function listBusinesses(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(businesses).where(eq(businesses.userId, userId)).orderBy(desc(businesses.updatedAt));
}

/** العلامة النشطة للمستخدم: activeBrandId إن وجدت، وإلا أحدث واحدة. */
export async function getBusinessByUser(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const u = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const activeId = u[0]?.activeBrandId;
  if (activeId) {
    const active = await db.select().from(businesses).where(and(eq(businesses.userId, userId), eq(businesses.id, activeId))).limit(1);
    if (active.length > 0) return active[0];
  }
  const result = await db.select().from(businesses).where(eq(businesses.userId, userId)).orderBy(desc(businesses.updatedAt)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

/** جلب علامة محددة بمعرفها (مع التحقق من الملكية). */
export async function getBusinessById(userId: number, brandId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(businesses).where(and(eq(businesses.userId, userId), eq(businesses.id, brandId))).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

/** إنشاء علامة جديدة. */
export async function createBusiness(userId: number, data: Omit<InsertBusiness, "userId">) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const res = await db.insert(businesses).values({ ...data, userId }).$returningId();
  const insertedId = Array.isArray(res) ? res[0]?.id : undefined;
  if (insertedId == null || Number.isNaN(Number(insertedId))) {
    throw new Error("تعذّر إنشاء العلامة (معرّف غير صالح)");
  }
  const created = await db.select().from(businesses).where(eq(businesses.id, Number(insertedId))).limit(1);
  return created[0];
}

/** تحديث علامة محددة. */
export async function updateBusiness(userId: number, brandId: number, data: Omit<InsertBusiness, "userId">) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(businesses).set({ ...data }).where(and(eq(businesses.userId, userId), eq(businesses.id, brandId)));
  const updated = await db.select().from(businesses).where(eq(businesses.id, brandId)).limit(1);
  return updated[0];
}

/** حذف علامة. */
export async function deleteBusiness(userId: number, brandId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(businesses).where(and(eq(businesses.userId, userId), eq(businesses.id, brandId)));
}

/**
 * توافقية: upsertBusiness لصاحب العلامة (علامة واحدة).
 * يحدّث العلامة الوحيدة إن وجدت، وإلا ينشئها.
 */
export async function upsertBusiness(userId: number, data: Omit<InsertBusiness, "userId">) {
  const existing = await db_getFirstBusiness(userId);
  if (existing) {
    return updateBusiness(userId, existing.id, data);
  }
  return createBusiness(userId, data);
}

async function db_getFirstBusiness(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(businesses).where(eq(businesses.userId, userId)).orderBy(desc(businesses.updatedAt)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============================================================
// Products (مكتبة المنتجات/الخدمات لكل علامة)
// ============================================================

/** سرد عناصر مكتبة علامة محددة (مع تحقق ملكية المستخدم). */
export async function listProducts(userId: number, businessId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(products)
    .where(and(eq(products.userId, userId), eq(products.businessId, businessId)))
    .orderBy(desc(products.updatedAt));
}

/** جلب عنصر واحد بمعرّفه (مع تحقق الملكية). */
export async function getProductById(userId: number, productId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db
    .select()
    .from(products)
    .where(and(eq(products.userId, userId), eq(products.id, productId)))
    .limit(1);
  return rows.length > 0 ? rows[0] : undefined;
}

/** إنشاء عنصر جديد في المكتبة. */
export async function createProduct(userId: number, data: Omit<InsertProduct, "userId">) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const res = await db.insert(products).values({ ...data, userId }).$returningId();
  const insertedId = Array.isArray(res) ? res[0]?.id : undefined;
  if (insertedId == null || Number.isNaN(Number(insertedId))) {
    throw new Error("تعذّر إنشاء العنصر (معرّف غير صالح)");
  }
  const created = await db.select().from(products).where(eq(products.id, Number(insertedId))).limit(1);
  return created[0];
}

/** تحديث عنصر محدد (مع تحقق الملكية). */
export async function updateProduct(userId: number, productId: number, data: Partial<Omit<InsertProduct, "userId" | "businessId">>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(products).set({ ...data }).where(and(eq(products.userId, userId), eq(products.id, productId)));
  const updated = await db.select().from(products).where(eq(products.id, productId)).limit(1);
  return updated[0];
}

/** حذف عنصر (مع تحقق الملكية). */
export async function deleteProduct(userId: number, productId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(products).where(and(eq(products.userId, userId), eq(products.id, productId)));
}

/**
 * حفظ/مسح معلومات التواصل الافتراضية الدائمة على مستوى العلامة (الهاتف/الموقع فقط).
 * تُمرَّر القيمة كـ string لتخزينها، أو null لمسحها. القيمة undefined تعني «لا تغيير».
 */
export async function setBusinessContactDefaults(
  userId: number,
  businessId: number,
  data: { defaultPhone?: string | null; defaultWebsite?: string | null },
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const patch: Record<string, string | null> = {};
  if (data.defaultPhone !== undefined) patch.defaultPhone = data.defaultPhone;
  if (data.defaultWebsite !== undefined) patch.defaultWebsite = data.defaultWebsite;
  if (Object.keys(patch).length === 0) return;
  await db.update(businesses).set(patch).where(and(eq(businesses.userId, userId), eq(businesses.id, businessId)));
}

// ============================================================
// Contents
// ============================================================
export async function createContent(data: InsertContent) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const res = await db.insert(contents).values(data).$returningId();
  const insertedId = Array.isArray(res) ? res[0]?.id : undefined;
  if (insertedId == null || Number.isNaN(Number(insertedId))) {
    throw new Error("تعذّر إنشاء سجل المحتوى (معرّف غير صالح)");
  }
  const created = await db.select().from(contents).where(eq(contents.id, Number(insertedId))).limit(1);
  return created[0];
}

/**
 * سرد تصاميم المستخدم بتحميل تدريجي (cursor-based).
 * cursor = معرّف آخر عنصر في الصفحة السابقة (نجلب ما هو أقدم منه إذ الترتيب تنازلي).
 * يُرجع items وnextCursor (null عند انتهاء النتائج).
 */
export async function listContents(
  userId: number,
  opts?: { cursor?: number | null; limit?: number; businessId?: number | null },
) {
  const db = await getDb();
  if (!db) return { items: [], nextCursor: null as number | null };
  const limit = Math.min(60, Math.max(1, opts?.limit ?? 24));
  const conds = [eq(contents.userId, userId)];
  // فلترة بالعلامة النشطة: نعرض سجلات العلامة + السجلات القديمة بلا علامة (businessId = null).
  if (opts?.businessId != null) {
    conds.push(
      or(eq(contents.businessId, opts.businessId), isNull(contents.businessId))!,
    );
  }
  if (opts?.cursor != null) conds.push(lt(contents.id, opts.cursor));
  const rows = await db
    .select()
    .from(contents)
    .where(and(...conds))
    .orderBy(desc(contents.id))
    .limit(limit + 1);
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const nextCursor = hasMore ? items[items.length - 1]!.id : null;
  return { items, nextCursor };
}

/**
 * حالة النشر المشتقّة لكل تصميم — تُجمَع دفعة واحدة لقائمة معرّفات (تفادي N+1).
 * تدمج جدول scheduled_posts مع التصاميم وتُرجع لكل contentId:
 *   - publishState: "published" | "scheduled" | "queued" | "unpublished"
 *   - scheduledFor: وقت الجدولة القادم (ms) إن وُجد منشور مجدول لم يُنشر بعد
 *   - publishedPlatforms: مصفوفة معرّفات المنصات التي طُلب النشر عليها (موحّدة)
 * منطق الأولوية: published > scheduled > queued/posting > unpublished.
 * هذه دالة قراءة بحتة لا تمسّ أي بيانات أو منطق نشر قائم.
 */
export async function getPublishStatesForContents(
  userId: number,
  contentIds: number[],
): Promise<
  Map<
    number,
    {
      publishState: "published" | "scheduled" | "queued" | "unpublished";
      scheduledFor: number | null;
      publishedPlatforms: string[];
    }
  >
> {
  const result = new Map<
    number,
    {
      publishState: "published" | "scheduled" | "queued" | "unpublished";
      scheduledFor: number | null;
      publishedPlatforms: string[];
    }
  >();
  if (contentIds.length === 0) return result;
  const db = await getDb();
  if (!db) return result;
  const rows = await db
    .select({
      contentId: scheduledPosts.contentId,
      status: scheduledPosts.status,
      postType: scheduledPosts.postType,
      scheduledAt: scheduledPosts.scheduledAt,
      platforms: scheduledPosts.platforms,
      createdAt: scheduledPosts.createdAt,
    })
    .from(scheduledPosts)
    .where(
      and(
        eq(scheduledPosts.userId, userId),
        inArray(scheduledPosts.contentId, contentIds),
      ),
    );

  // وزن الأولوية: published(4) > scheduled(3) > queued/posting(2) > أخرى(1)
  const rank = (s: string): number => {
    if (s === "posted") return 4;
    if (s === "scheduled") return 3;
    if (s === "queued" || s === "posting") return 2;
    return 1; // failed/partial → نعدّها محاولة نشر سابقة (غير منشور حالياً)
  };
  const parsePlatforms = (raw: string | null): string[] => {
    if (!raw) return [];
    try {
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.map((x) => String(x)) : [];
    } catch {
      return [];
    }
  };

  // لكل تصميم نحتفظ بأعلى حالة أولوية، ونجمع كل منصاته.
  const best = new Map<number, { rankVal: number; status: string; scheduledFor: number | null }>();
  const platformsByContent = new Map<number, Set<string>>();
  for (const r of rows) {
    const cid = r.contentId;
    if (cid == null) continue;
    const set = platformsByContent.get(cid) ?? new Set<string>();
    for (const p of parsePlatforms(r.platforms)) set.add(p);
    platformsByContent.set(cid, set);
    const rv = rank(String(r.status));
    const cur = best.get(cid);
    const schedFor =
      r.scheduledAt instanceof Date ? r.scheduledAt.getTime() : null;
    if (!cur || rv > cur.rankVal) {
      best.set(cid, { rankVal: rv, status: String(r.status), scheduledFor: schedFor });
    }
  }

  for (const cid of contentIds) {
    const b = best.get(cid);
    const platforms = Array.from(platformsByContent.get(cid) ?? []);
    if (!b) {
      result.set(cid, { publishState: "unpublished", scheduledFor: null, publishedPlatforms: platforms });
      continue;
    }
    let publishState: "published" | "scheduled" | "queued" | "unpublished" = "unpublished";
    if (b.status === "posted") publishState = "published";
    else if (b.status === "scheduled") publishState = "scheduled";
    else if (b.status === "queued" || b.status === "posting") publishState = "queued";
    else publishState = "unpublished";
    result.set(cid, {
      publishState,
      scheduledFor: publishState === "scheduled" ? b.scheduledFor : null,
      publishedPlatforms: platforms,
    });
  }
  return result;
}

export async function getContent(userId: number, id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(contents).where(and(eq(contents.userId, userId), eq(contents.id, id))).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateContentResult(userId: number, id: number, result: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(contents).set({ result }).where(and(eq(contents.userId, userId), eq(contents.id, id)));
}

// ============================================================
// منشورات النشر/الجدولة (Later)
// ============================================================

/** إنشاء منشور نشر/جدولة جديد. */
export async function createScheduledPost(userId: number, data: Omit<InsertScheduledPost, "id" | "userId" | "createdAt" | "updatedAt">) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const res = await db.insert(scheduledPosts).values({ ...data, userId }).$returningId();
  const insertedId = Array.isArray(res) ? res[0]?.id : undefined;
  if (insertedId == null) throw new Error("تعذّر إنشاء المنشور");
  const created = await db.select().from(scheduledPosts).where(eq(scheduledPosts.id, Number(insertedId))).limit(1);
  return created[0];
}

/** قائمة منشورات المستخدم (الأحدث أولاً). يفلتر بالعلامة إذا مُرِّرت. */
export async function listScheduledPosts(userId: number, businessId?: number | null) {
  const db = await getDb();
  if (!db) return [];
  const conds = [eq(scheduledPosts.userId, userId)];
  if (businessId != null) conds.push(eq(scheduledPosts.businessId, businessId));
  return db.select().from(scheduledPosts).where(and(...conds)).orderBy(desc(scheduledPosts.createdAt)).limit(100);
}

/** تحديث معرّف ملف (profile) العلامة في Zernio. */
export async function setBusinessZernioProfile(userId: number, businessId: number, zernioProfileId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .update(businesses)
    .set({ zernioProfileId })
    .where(and(eq(businesses.userId, userId), eq(businesses.id, businessId)));
}

/** جلب منشور واحد بالمعرّف ضمن ملكية المستخدم. */
export async function getScheduledPostById(id: number, userId?: number) {
  const db = await getDb();
  if (!db) return null;
  const conds = [eq(scheduledPosts.id, id)];
  if (userId != null) conds.push(eq(scheduledPosts.userId, userId));
  const rows = await db.select().from(scheduledPosts).where(and(...conds)).limit(1);
  return rows[0] ?? null;
}

/**
 * تحديث حالة منشور النشر/الجدولة ومعرّفه في Zernio.
 * يُستخدم من راوتر النشر ومن Heartbeat عند الدفع.
 */
export async function updateScheduledPostStatus(
  id: number,
  data: {
    status: "queued" | "scheduled" | "posting" | "posted" | "partial" | "failed";
    zernioPostId?: string | null;
    errorMessage?: string | null;
    postedAt?: Date | null;
    platformResults?: string | null;
  },
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const patch: Record<string, unknown> = { status: data.status };
  if (data.zernioPostId !== undefined) patch.zernioPostId = data.zernioPostId;
  if (data.errorMessage !== undefined) patch.errorMessage = data.errorMessage;
  if (data.postedAt !== undefined) patch.postedAt = data.postedAt;
  if (data.platformResults !== undefined) patch.platformResults = data.platformResults;
  await db.update(scheduledPosts).set(patch).where(eq(scheduledPosts.id, id));
}

/** جلب منشور بمعرّف Zernio (لمعالجة الـ webhook). */
export async function getScheduledPostByZernioId(zernioPostId: string) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db
    .select()
    .from(scheduledPosts)
    .where(eq(scheduledPosts.zernioPostId, zernioPostId))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * تحديث منشور بنتائج الـ webhook الوارد من Zernio (حسب zernioPostId).
 * يُعيد عدد الصفوف المتأثرة (0 إن لم يُعثر على المنشور).
 */
export async function applyWebhookToPost(
  zernioPostId: string,
  data: {
    status: "scheduled" | "posted" | "partial" | "failed";
    platformResults?: string | null;
    errorMessage?: string | null;
    postedAt?: Date | null;
  },
): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const patch: Record<string, unknown> = { status: data.status };
  if (data.platformResults !== undefined) patch.platformResults = data.platformResults;
  if (data.errorMessage !== undefined) patch.errorMessage = data.errorMessage;
  if (data.postedAt !== undefined) patch.postedAt = data.postedAt;
  const res = await db
    .update(scheduledPosts)
    .set(patch)
    .where(eq(scheduledPosts.zernioPostId, zernioPostId));
  const affected =
    (res as unknown as { rowsAffected?: number; affectedRows?: number })?.rowsAffected ??
    (res as unknown as { affectedRows?: number })?.affectedRows ??
    (Array.isArray(res) ? (res[0] as { affectedRows?: number })?.affectedRows : undefined) ??
    0;
  return Number(affected);
}

/**
 * قفل ذرّي لمنشور قبل الدفع إلى Zernio (يمنع الازدواج عند تكرار Heartbeat).
 * ينقل الحالة من `fromStatus` إلى `posting` فقط إن كانت ما زالت كذلك.
 * يُعيد true إذا نجح القفل (هذا المستدعي يملك المعالجة).
 */
export async function claimScheduledPost(id: number, fromStatus: "queued" | "scheduled"): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  const res = await db
    .update(scheduledPosts)
    .set({ status: "posting" })
    .where(and(eq(scheduledPosts.id, id), eq(scheduledPosts.status, fromStatus)));
  // mysql2 يعيد affectedRows في rowsAffected/affectedRows
  const affected = (res as unknown as { rowsAffected?: number; affectedRows?: number })?.rowsAffected
    ?? (res as unknown as { affectedRows?: number })?.affectedRows
    ?? (Array.isArray(res) ? (res[0] as { affectedRows?: number })?.affectedRows : undefined)
    ?? 0;
  return Number(affected) > 0;
}

/**
 * المنشورات المستحقة للدفع إلى Zernio عبر Heartbeat:
 * - النشر الفوري (postType=now) بحالة queued.
 * - المجدول (postType=scheduled) بحالة queued يكون قد حان وقته أو لم يُرسل بعد.
 * نُرجع دفعة محدودة لتجنّب طول التنفيذ.
 */
export async function listDuePostsForDispatch(limit = 10) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(scheduledPosts)
    .where(eq(scheduledPosts.status, "queued"))
    .orderBy(scheduledPosts.createdAt)
    .limit(limit);
}

/** تحديث سجل المحتوى بنتيجة الصورة بعد التوليد عبر fal.ai. */
export async function updateContentImage(
  userId: number,
  id: number,
  data: {
    resultImageUrl?: string | null;
    resultImageKey?: string | null;
    watermarked?: boolean;
    status: "pending" | "done" | "failed";
    /** سبب الفشل (يُخزّن فقط عند status="failed" لعرضه في لوحة الأدمن). */
    errorMessage?: string | null;
  },
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // حماية وقائية: لا نسمح بحفظ حالة "done" إلا إذا كانت الصورة على مسار R2 الصحيح.
  // يمنع ظهور صور بيضاء/معطوبة (مثل /manus-storage/ القديم أو رابط فارغ) كأنها مكتملة.
  // أي رابط غير صالح يُحوَّل تلقائياً إلى "failed" ليظهر زر إعادة التوليد.
  let finalStatus = data.status;
  let finalUrl = data.resultImageUrl ?? null;
  let finalKey = data.resultImageKey ?? null;
  if (finalStatus === "done" && !(typeof finalUrl === "string" && finalUrl.startsWith("/r2-storage/"))) {
    console.error(
      `[updateContentImage] رفض حفظ done لصورة غير صالحة (id=${id}, url=${finalUrl}) — تحويل إلى failed`,
    );
    finalStatus = "failed";
    finalUrl = null;
    finalKey = null;
  }

  await db
    .update(contents)
    .set({
      resultImageUrl: finalUrl,
      resultImageKey: finalKey,
      watermarked: data.watermarked ? 1 : 0,
      status: finalStatus,
      // نخزّن سبب الفشل فقط عند الفشل؛ ونمسحه (null) عند النجاح/الانتظار.
      errorMessage: finalStatus === "failed" ? (data.errorMessage ?? null) : null,
    })
    .where(and(eq(contents.userId, userId), eq(contents.id, id)));

  // استرداد آلي عند الفشل بعد الإرسال (fal فشل/فشل حفظ/رابط غير صالح) — مرّة واحدة فقط.
  if (finalStatus === "failed") {
    try {
      await refundContentIfCharged(id);
    } catch (err) {
      console.error(`[updateContentImage] تعذّر الاسترداد (id=${id}):`, err);
    }
  }

  const updated = await db.select().from(contents).where(eq(contents.id, id)).limit(1);
  return updated[0];
}

/** حفظ معرّف طلب fal.ai (والنموذج) بعد الإرسال غير المتزامن. */
export async function setContentFalRequest(
  userId: number,
  id: number,
  falRequestId: string,
  falModel: string,
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .update(contents)
    .set({ falRequestId, falModel, status: "pending", falSubmittedAt: new Date() })
    .where(and(eq(contents.userId, userId), eq(contents.id, id)));
}

/**
 * إعادة إرسال طلب fal.ai لسجل أحادي عالق في الطابور: يحدّث معرّف الطلب
 * والنموذج ووقت الإرسال، ويزيد عدّاد إعادة المحاولة (لمنع التكرار اللانهائي).
 * يُستخدم خادمياً بمعرّف السجل فقط (لا قيد المستخدم).
 */
export async function resubmitContentFal(
  id: number,
  falRequestId: string,
  falModel: string,
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .update(contents)
    .set({
      falRequestId,
      falModel,
      status: "pending",
      falSubmittedAt: new Date(),
      falRetries: sql`${contents.falRetries} + 1`,
    })
    .where(eq(contents.id, id));
}

/** حالة شريحة واحدة في الكاروسيل. */
export type CarouselSlide = {
  index: number;            // 0..n-1
  role: "hook" | "core" | "cta"; // الدور السردي (للكاروسيل)
  // الزاوية الإقناعية (لنوع «ترويجي» فقط) — تُخزّن داخل JSON دون أعمدة جديدة.
  // تُترك فارغة في الكاروسيل العادي.
  angle?: string;           // معرّف الزاوية: pain/transformation/proof/desire/curiosity/urgency/benefit
  cta?: string;             // نداء الإجراء العربي (للترويجي)
  prompt: string;           // البرومبت النهائي لهذه الشريحة
  status: "pending" | "done" | "failed";
  // خطة الشريحة السردية (من المخطّط الذكي) — تُخزّن داخل JSON دون أعمدة جديدة.
  headline?: string;        // نص/عنوان الشريحة العربي الظاهر على الصورة
  subline?: string;         // سطر داعم اختياري
  scene?: string;           // وصف المشهد البصري المقترح لهذه الشريحة
  falRequestId?: string | null;
  falModel?: string | null;
  url?: string | null;      // رابط الصورة في S3
  key?: string | null;      // مفتاح التخزين
  // الصور المرجعية (الشعار/المنتج) التي يجب تمريرها لـ fal.ai مع كل شريحة
  // حتى تبقى الهوية والشعار ثابتين عبر جميع الشرائح/الإعلانات. تُخزّن داخل JSON.
  refImageUrls?: string[];
  // وقت إرسال الطلب الحالي إلى fal.ai (Unix ms) — لرصد تجاوز المهلة ومنع العلوق الأبدي.
  submittedAt?: number;
  // عدد مرات إعادة إرسال هذه الشريحة بعد تجاوز المهلة (حدّ أقصى واحدة).
  retries?: number;
};

/** قراءة شرائح الكاروسيل المخزّنة (JSON) من السجل. */
export function parseCarouselSlides(raw: string | null | undefined): CarouselSlide[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? (arr as CarouselSlide[]) : [];
  } catch {
    return [];
  }
}

/**
 * جمع روابط صور المنشور بالترتيب للإرسال إلى المنصات (دالة نقية قابلة للاختبار).
 *
 * - الأنواع متعددة الصور (carousel): تُرجع كل روابط الشرائح
 *   المكتملة (لها url) مرتّبة حسب index — لتُنشَر كمنشور واحد متعدّد الصور.
 * - بقية الأنواع: صورة واحدة (resultImageUrl).
 * - عند غياب أي شريحة مكتملة يُرجَع resultImageUrl إن وُجد (أمان خلفي).
 *
 * تُعاد الروابط دون تكرار وبدون قيم فارغة.
 */
export function collectPostMediaUrls(content: {
  type: string;
  resultImageUrl?: string | null;
  carouselSlides?: string | null;
}): string[] {
  const isMulti = content.type === "carousel";
  if (isMulti) {
    const slides = parseCarouselSlides(content.carouselSlides);
    const ordered = [...slides]
      .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
      .map((s) => s.url)
      .filter((u): u is string => !!u);
    const unique = Array.from(new Set(ordered));
    if (unique.length > 0) return unique;
  }
  // مفرد / fallback: صورة واحدة إن وُجدت.
  return content.resultImageUrl ? [content.resultImageUrl] : [];
}

/** تهيئة سجل كاروسيل بعدد الشرائح ومصفوفتها الأولية. */
export async function setCarouselMeta(
  userId: number,
  id: number,
  slideCount: number,
  slides: CarouselSlide[],
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .update(contents)
    .set({ slideCount, carouselSlides: JSON.stringify(slides) })
    .where(and(eq(contents.userId, userId), eq(contents.id, id)));
}

/** تحديث مصفوفة شرائح الكاروسيل (واختيارياً الحالة العامة للسجل). */
export async function updateCarouselSlides(
  userId: number,
  id: number,
  slides: CarouselSlide[],
  opts?: {
    status?: "pending" | "done" | "failed";
    // عند الاكتمال ننسخ غلاف الكاروسيل (الشريحة الأولى) إلى resultImageUrl للتوافق مع العرض القديم.
    resultImageUrl?: string | null;
    resultImageKey?: string | null;
    // الشريحة التالية قيد الإرسال — تحديث falRequestId/falModel العام للاستطلاع.
    falRequestId?: string | null;
    falModel?: string | null;
    /** سبب الفشل (يُخزّن فقط عند status="failed" لعرضه في لوحة الأدمن). */
    errorMessage?: string | null;
  },
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // حماية وقائية للكاروسيل: لا نسمح بحفظ "done" إلا إذا كانت كل الشرائح
  // لها رابط صالح على /r2-storage/ وكذلك غلاف الكاروسيل (resultImageUrl).
  // يمنع عرض/نشر كاروسيل بشرائح بيضاء/معطوبة كأنه مكتمل. أي خلل → failed.
  const isValidR2 = (u: string | null | undefined): boolean =>
    typeof u === "string" && u.startsWith("/r2-storage/");
  let effStatus = opts?.status;
  let effResultUrl = opts?.resultImageUrl;
  let effResultKey = opts?.resultImageKey;
  if (effStatus === "done") {
    const allSlidesValid = slides.length > 0 && slides.every((s) => isValidR2(s.url));
    const coverValid = effResultUrl === undefined ? true : isValidR2(effResultUrl);
    if (!allSlidesValid || !coverValid) {
      console.error(
        `[updateCarouselSlides] رفض حفظ done لكاروسيل غير صالح (id=${id}, allSlidesValid=${allSlidesValid}, coverValid=${coverValid}) — تحويل إلى failed`,
      );
      effStatus = "failed";
      effResultUrl = null;
      effResultKey = null;
    }
  }

  const set: Record<string, unknown> = { carouselSlides: JSON.stringify(slides) };
  if (effStatus) set.status = effStatus;
  // نخزّن سبب الفشل فقط عند الفشل؛ ونمسحه عند النجاح.
  if (effStatus === "failed") set.errorMessage = opts?.errorMessage ?? null;
  else if (effStatus === "done") set.errorMessage = null;
  if (effResultUrl !== undefined) set.resultImageUrl = effResultUrl;
  if (effResultKey !== undefined) set.resultImageKey = effResultKey;
  if (opts?.falRequestId !== undefined) set.falRequestId = opts.falRequestId;
  if (opts?.falModel !== undefined) set.falModel = opts.falModel;
  await db.update(contents).set(set).where(and(eq(contents.userId, userId), eq(contents.id, id)));

  // استرداد آلي عند فشل الكاروسيل (fal فشل/فشل حفظ/شريحة غير صالحة) — مرّة واحدة فقط.
  if (effStatus === "failed") {
    try {
      await refundContentIfCharged(id);
    } catch (err) {
      console.error(`[updateCarouselSlides] تعذّر الاسترداد (id=${id}):`, err);
    }
  }

  const updated = await db.select().from(contents).where(eq(contents.id, id)).limit(1);
  return updated[0];
}

export async function deleteContent(userId: number, id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(contents).where(and(eq(contents.userId, userId), eq(contents.id, id)));
}

// ============================================================
// Community Gallery (معرض المجتمع العام)
// ============================================================

/**
 * نشر تصميم في المعرض العام (محمي للمالك).
 * يُنشر فقط إذا كان التصميم مكتملاً (status=done) ولديه صورة ناتجة.
 */
export async function publishContent(
  userId: number,
  id: number,
  opts: { showCreator: boolean; creatorName?: string | null },
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const rows = await db.select().from(contents).where(and(eq(contents.userId, userId), eq(contents.id, id))).limit(1);
  const c = rows[0];
  if (!c) throw new Error("التصميم غير موجود");
  const hasImage = !!c.resultImageUrl || parseCarouselSlides(c.carouselSlides).some((s) => !!s.url);
  if (c.status !== "done" || !hasImage) {
    throw new Error("لا يمكن نشر تصميم غير مكتمل");
  }
  await db
    .update(contents)
    .set({
      isPublic: 1,
      publishedAt: new Date(),
      showCreator: opts.showCreator ? 1 : 0,
      creatorName: opts.showCreator ? (opts.creatorName ?? null) : null,
    })
    .where(and(eq(contents.userId, userId), eq(contents.id, id)));
  const updated = await db.select().from(contents).where(eq(contents.id, id)).limit(1);
  return updated[0];
}

/** إلغاء نشر تصميم من المعرض (محمي للمالك). */
export async function unpublishContent(userId: number, id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .update(contents)
    .set({ isPublic: 0, publishedAt: null })
    .where(and(eq(contents.userId, userId), eq(contents.id, id)));
}

/**
 * سرد التصاميم المنشورة عامّةً (بلا تسجيل دخول). دعم فلاتر اختيارية.
 * لا تُرجع أي بيانات حساسة (لا userId ولا prompt الكامل).
 */
export async function listPublicContents(filters?: {
  mode?: string;
  type?: string;
  platform?: string;
  limit?: number;
  cursor?: number | null;
}) {
  const db = await getDb();
  if (!db) return [];
  const conds = [eq(contents.isPublic, 1), eq(contents.status, "done")];
  if (filters?.mode) conds.push(eq(contents.mode, filters.mode));
  if (filters?.type) conds.push(eq(contents.type, filters.type));
  if (filters?.platform) conds.push(eq(contents.platform, filters.platform));
  if (filters?.cursor != null) conds.push(lt(contents.id, filters.cursor));
  const rows = await db
    .select({
      id: contents.id,
      idea: contents.idea,
      type: contents.type,
      mode: contents.mode,
      platform: contents.platform,
      bizField: businesses.field,
      bizHeroType: businesses.heroType,
      bizTone: businesses.tone,
      resultImageUrl: contents.resultImageUrl,
      carouselSlides: contents.carouselSlides,
      slideCount: contents.slideCount,
      showCreator: contents.showCreator,
      creatorName: contents.creatorName,
      views: contents.views,
      publishedAt: contents.publishedAt,
    })
    .from(contents)
    .leftJoin(businesses, eq(contents.businessId, businesses.id))
    .where(and(...conds))
    .orderBy(desc(contents.id))
    .limit(filters?.limit ?? 60);
  return rows;
}

/** جلب تصميم منشور واحد بمعرّفه (عامّ). يُرجع الوصفة دون بيانات المالك الحساسة. */
export async function getPublicContent(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db
    .select({
      id: contents.id,
      idea: contents.idea,
      type: contents.type,
      mode: contents.mode,
      platform: contents.platform,
      bizField: businesses.field,
      bizHeroType: businesses.heroType,
      bizTone: businesses.tone,
      resultImageUrl: contents.resultImageUrl,
      carouselSlides: contents.carouselSlides,
      slideCount: contents.slideCount,
      showCreator: contents.showCreator,
      creatorName: contents.creatorName,
      views: contents.views,
      publishedAt: contents.publishedAt,
    })
    .from(contents)
    .leftJoin(businesses, eq(contents.businessId, businesses.id))
    .where(and(eq(contents.id, id), eq(contents.isPublic, 1), eq(contents.status, "done")))
    .limit(1);
  return rows.length > 0 ? rows[0] : undefined;
}

/** زيادة عدّاد المشاهدات لتصميم منشور. */
export async function incrementContentViews(id: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(contents).set({ views: sql`${contents.views} + 1` }).where(and(eq(contents.id, id), eq(contents.isPublic, 1)));
}

export async function countContents(userId: number) {
  const db = await getDb();
  if (!db) return 0;
  const rows = await db.select().from(contents).where(eq(contents.userId, userId));
  return rows.length;
}


// ============================================================
// Social Connections (ربط المنصات الاجتماعية عبر Later)
// ============================================================

/** قائمة روابط المنصات للمستخدم. يفلتر بالعلامة إذا مُرِّرت (الربط مستقل لكل علامة). */
export async function listSocialConnections(userId: number, businessId?: number | null) {
  const db = await getDb();
  if (!db) return [];
  const conds = [eq(socialConnections.userId, userId)];
  if (businessId != null) conds.push(eq(socialConnections.businessId, businessId));
  return db
    .select()
    .from(socialConnections)
    .where(and(...conds))
    .orderBy(desc(socialConnections.createdAt));
}

/**
 * إنشاء/تحديث ربط منصة. حالياً (قبل تهيئة Later) يُسجَّل بحالة pending.
 * عند توفّر Later، تُمرَّر accountName/laterProfileId وتُضبط الحالة connected.
 */
export async function upsertSocialConnection(
  userId: number,
  platform: string,
  data?: { status?: "pending" | "connected" | "error"; accountName?: string | null; laterProfileId?: string | null; zernioAccountId?: string | null; businessId?: number | null },
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const bizConds = [eq(socialConnections.userId, userId), eq(socialConnections.platform, platform)];
  if (data?.businessId != null) bizConds.push(eq(socialConnections.businessId, data.businessId));
  else bizConds.push(isNull(socialConnections.businessId));
  const existing = await db
    .select()
    .from(socialConnections)
    .where(and(...bizConds))
    .limit(1);
  if (existing.length > 0) {
    await db
      .update(socialConnections)
      .set({
        status: data?.status ?? existing[0].status,
        accountName: data?.accountName ?? existing[0].accountName,
        laterProfileId: data?.laterProfileId ?? existing[0].laterProfileId,
        zernioAccountId: data?.zernioAccountId ?? existing[0].zernioAccountId,
      })
      .where(eq(socialConnections.id, existing[0].id));
    return existing[0].id;
  }
  const inserted = await db.insert(socialConnections).values({
    userId,
    businessId: data?.businessId ?? null,
    platform,
    status: data?.status ?? "pending",
    accountName: data?.accountName ?? null,
    laterProfileId: data?.laterProfileId ?? null,
    zernioAccountId: data?.zernioAccountId ?? null,
  });
  return Number((inserted as unknown as { insertId: number }).insertId);
}

/** حذف ربط منصة لعلامة محددة (أو الربط بلا علامة إن لم تُمرَّر). */
export async function removeSocialConnection(userId: number, platform: string, businessId?: number | null) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const conds = [eq(socialConnections.userId, userId), eq(socialConnections.platform, platform)];
  if (businessId != null) conds.push(eq(socialConnections.businessId, businessId));
  else conds.push(isNull(socialConnections.businessId));
  await db.delete(socialConnections).where(and(...conds));
}

/**
 * تحديث حالة ربط المنصة من webhook الحسابات (دون مستخدم محدّد).
 * يحدّث كل الروابط المطابقة للمنصة (واختيارياً لمعرّف حساب Zernio).
 * connected → "connected" ، disconnected → "error" (يحتاج إعادة ربط).
 * يُعيد عدد الصفوف المتأثرة.
 */
export async function markSocialConnectionStatus(
  platform: string,
  status: "connected" | "disconnected",
  zernioAccountId?: string | null,
): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const newStatus: "connected" | "error" = status === "connected" ? "connected" : "error";
  const conds = [eq(socialConnections.platform, platform)];
  if (zernioAccountId) conds.push(eq(socialConnections.zernioAccountId, zernioAccountId));
  const res = await db
    .update(socialConnections)
    .set({ status: newStatus })
    .where(and(...conds));
  const affected =
    (res as unknown as { rowsAffected?: number; affectedRows?: number })?.rowsAffected ??
    (res as unknown as { affectedRows?: number })?.affectedRows ??
    (Array.isArray(res) ? (res[0] as { affectedRows?: number })?.affectedRows : undefined) ??
    0;
  return Number(affected);
}

/** ضبط تفضيل إشعار اكتمال التوليد. */
export async function setNotifyOnComplete(userId: number, enabled: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ notifyOnComplete: enabled }).where(eq(users.id, userId));
}


// ============================================================
// المهمة الدورية: إكمال التوليد خادمياً (بلا متصفح)
// ============================================================

/**
 * جلب كل السجلات قيد المعالجة (pending) عبر كل المستخدمين.
 * تستخدمها المهمة الدورية لإكمال التوليد خادمياً.
 * نحدّ العدد لتفادي تجاوز مهلة المعالج (دقيقتان).
 */
export async function listPendingContents(limit = 25) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(contents)
    .where(eq(contents.status, "pending"))
    .orderBy(contents.createdAt)
    .limit(limit);
}

/**
 * يحسب لحظة "آخر نشاط" لسجل كاروسيل/ترويجي بالاعتماد على شرائحه:
 * أحدث `submittedAt` بين الشرائح (آخر إرسال إلى fal.ai). إن لم تُوجد طوابع زمنية
 * صالحة في الشرائح (سجل قديم أو لم يُرسَل شيء بعد) نرجع `fallbackMs` (عادةً createdAt).
 *
 * دالة نقية قابلة للاختبار: لا تمسّ قاعدة البيانات.
 */
export function lastCarouselActivityAt(
  slides: Pick<CarouselSlide, "submittedAt">[] | null | undefined,
  fallbackMs: number,
): number {
  if (!Array.isArray(slides) || slides.length === 0) return fallbackMs;
  let latest = -1;
  for (const s of slides) {
    if (typeof s?.submittedAt === "number" && Number.isFinite(s.submittedAt) && s.submittedAt > latest) {
      latest = s.submittedAt;
    }
  }
  return latest > 0 ? latest : fallbackMs;
}

/**
 * يقرّر هل سجل كاروسيل/ترويجي "عالق" فعلاً (يستحقّ التعليم كـفاشل).
 * المعيار: مرّ على آخر نشاط فعلي (آخر إرسال شريحة) أكثر من المهلة المسموح بها.
 * بهذا لا يُقتَل كاروسيل ما زال يتقدّم (تكتمل شرائحه شريحةً شريحة خادمياً) حتى لو
 * تجاوز إجماليه مهلة الإنشاء، ويُقتَل فقط ما توقّف فعلاً عن التقدّم.
 *
 * دالة نقية قابلة للاختبار.
 */
export function isMultiSlideStale(args: {
  slides: Pick<CarouselSlide, "submittedAt">[] | null | undefined;
  createdAtMs: number;
  nowMs: number;
  maxInactiveMs: number;
}): boolean {
  const { slides, createdAtMs, nowMs, maxInactiveMs } = args;
  const lastActivity = lastCarouselActivityAt(slides, createdAtMs);
  return nowMs - lastActivity >= maxInactiveMs;
}

/**
 * تعليم السجلات العالقة قيد المعالجة (pending) الأقدم من مهلة معيّنة كـ"failed".
 * يمنع بقاء توليد علِق عند fal.ai إلى الأبد وفحصه العبثي كل دقيقة.
 *
 * تمييز جوهري:
 * - الأنواع المفردة: تُقاس بالمهلة من وقت الإنشاء (createdAt) كما كانت.
 * - الأنواع متعددة الشرائح (كاروسيل/ترويجي): تُقاس بـ"عدم النشاط" من آخر إرسال شريحة
 *   فعلي، لا من وقت إنشاء السجل بأكمله — كي لا يُقتَل كاروسيل ما زال يتقدّم خادمياً
 *   شريحةً تلو الأخرى (قد يتجاوز إجماليه عدة دقائق وهو سليم). يبقى الحارس فاعلاً
 *   لقتل ما توقّف فعلاً عن التقدّم.
 *
 * تُرجع عدد السجلات التي عُلّمت.
 */
export async function failStaleContents(maxAgeMinutes = 20): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const now = Date.now();
  const maxInactiveMs = maxAgeMinutes * 60 * 1000;
  const cutoff = new Date(now - maxInactiveMs);

  // 1) الأنواع المفردة: المنطق السابق كما هو (قياس من createdAt).
  const singleStale = await db
    .select({ id: contents.id })
    .from(contents)
    .where(
      and(
        eq(contents.status, "pending"),
        sql`${contents.type} != 'carousel'`,
        sql`${contents.createdAt} < ${cutoff}`,
      ),
    );

  // 2) الأنواع متعددة الشرائح: نفحص كل سجل معلّق ونقيس عدم النشاط من آخر شريحة أُرسلت.
  //    لا نقتل ما تجاوز createdAt لكنه ما زال يتقدّم. نضيف هامشاً للأنواع المتعددة
  //    (مهلة عدم النشاط = نفس maxAgeMinutes) فيكفي لاكتمال أي شريحة جارية.
  const multiPending = await db
    .select({ id: contents.id, carouselSlides: contents.carouselSlides, createdAt: contents.createdAt })
    .from(contents)
    .where(
      and(
        eq(contents.status, "pending"),
        sql`${contents.type} = 'carousel'`,
      ),
    );
  const multiStaleIds = multiPending
    .filter((row) =>
      isMultiSlideStale({
        slides: parseCarouselSlides(row.carouselSlides),
        createdAtMs: row.createdAt ? new Date(row.createdAt).getTime() : now,
        nowMs: now,
        maxInactiveMs,
      }),
    )
    .map((row) => row.id);

  const staleIds = [...singleStale.map((r) => r.id), ...multiStaleIds];
  if (staleIds.length === 0) return 0;

  await db
    .update(contents)
    .set({ status: "failed" })
    .where(and(eq(contents.status, "pending"), inArray(contents.id, staleIds)));

  // استرداد آلي لكل سجل عالق تحوّل إلى failed (مهلة الإرسال) — مرّة واحدة لكل سجل.
  for (const sid of staleIds) {
    try {
      await refundContentIfCharged(sid);
    } catch (err) {
      console.error(`[failStaleContents] تعذّر الاسترداد (id=${sid}):`, err);
    }
  }
  return staleIds.length;
}

/**
 * جلب التصاميم الفاشلة (failed) القابلة لإعادة المحاولة التلقائية من المهمة الدورية.
 *
 * المعايير:
 * - status = 'failed'
 * - falRetries < maxRetries (حدّ أقصى للمحاولات التلقائية لمنع الحلقة اللانهائية).
 * - prompt صالح (غير فارغ) — لا يمكن إعادة التوليد بلا وصفة.
 * - عمر السجل ضمن نافذة معقولة (افتراضياً آخر 24 ساعة) — لا نعيد إحياء تصاميم
 *   قديمة جداً قد تكون مراجعها (صور المنتج/الشعار) مفقودة من التخزين.
 *
 * يُستخدم خادمياً بمعرّف السجل فقط (لا قيد المستخدم) داخل الكرون.
 */

/**
 * زيادة عدّاد falRetries لسجل دون تغيير حالته — يُستخدم عند فشل إعادة الإرسال
 * نفسها في المهمة الدورية، حتى لا تُعاد المحاولة لانهائياً على سجل لا يُرسَل.
 */
/**
 * شبكة أمان مركزية للاسترداد: تجلب السجلّات التي فشلت فشلاً *نهائياً*
 * (status='failed' وfalRetries >= maxRetries) ولم تُسترَد بعد (refundedAt IS NULL)
 * ولها خصم فعلي (chargeKind != 'none'), وتستدعي refundContentIfCharged لكلٍ منها.
 *
 * سبب الحاجة إليها: refundContentIfCharged يُستدعى لحظة الفشل (داخل
 * updateContentImage/updateCarouselSlides), لكنه يرفض الاسترداد ما دام
 * falRetries < 2 (لإتاحة إعادة المحاولة التلقائية). بعد أن ترفع المهمة الدورية
 * falRetries إلى الحد عبر retryFailedContent, لا يُعاد استدعاء الاسترداد —
 * فيبقى السجل failed دون استرداد. هذه الدالة تسدّ تلك الفجوة لكل الأنواع
 * (مفرد/كاروسيل) وتُستدعى من runAdvanceGenerations كل دقيقة.
 *
 * idempotent تماماً: refundContentIfCharged يحجز refundedAt ذرّياً ويتجاهل
 * أي سجل سبق استرداده, فلا خطر من الاسترداد المزدوج.
 */
export async function refundFinalFailedContents(maxRetries = 2, limit = 20): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const rows = await db
    .select({ id: contents.id })
    .from(contents)
    .where(
      and(
        eq(contents.status, "failed"),
        sql`${contents.falRetries} >= ${maxRetries}`,
        isNull(contents.refundedAt),
        isNotNull(contents.chargeKind),
        sql`${contents.chargeKind} <> 'none'`,
      ),
    )
    .orderBy(contents.createdAt)
    .limit(limit);
  let refunded = 0;
  for (const r of rows) {
    try {
      const ok = await refundContentIfCharged(r.id);
      if (ok) refunded++;
    } catch (err) {
      console.error(`[refundFinalFailedContents] تعذّر استرداد السجل ${r.id}:`, err);
    }
  }
  return refunded;
}


export async function bumpFalRetries(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .update(contents)
    .set({ falRetries: sql`${contents.falRetries} + 1` })
    .where(eq(contents.id, id));
}

export async function listRetryableFailedContents(
  maxRetries = 2,
  maxAgeHours = 24,
  limit = 5,
) {
  const db = await getDb();
  if (!db) return [];
  const cutoff = new Date(Date.now() - maxAgeHours * 60 * 60 * 1000);
  return db
    .select()
    .from(contents)
    .where(
      and(
        eq(contents.status, "failed"),
        lt(contents.falRetries, maxRetries),
        sql`${contents.prompt} IS NOT NULL AND ${contents.prompt} != ''`,
        sql`${contents.createdAt} >= ${cutoff}`,
      ),
    )
    .orderBy(contents.createdAt)
    .limit(limit);
}


/**
 * جلب السجلات المكتملة حديثاً (done) التي لم يُرسَل لها إشعار بعد،
 * لمستخدمين فعّلوا notifyOnComplete. تُرجع السجل مع openId المالك لإرسال الإشعار.
 */
export async function listContentsAwaitingNotify(limit = 25, maxAgeMinutes = 30) {
  const db = await getDb();
  if (!db) return [];
  // قيد أمان: لا تُشعَر إلا السجلّات الحديثة — الإشعار مفيد لتوليد جارٍ، لا لتوليد قديم.
  const cutoff = new Date(Date.now() - maxAgeMinutes * 60 * 1000);
  const rows = await db
    .select({
      contentId: contents.id,
      userId: contents.userId,
      type: contents.type,
      platform: contents.platform,
      status: contents.status,
      refundedAt: contents.refundedAt,
      openId: users.openId,
      userName: users.name,
      notifyOnComplete: users.notifyOnComplete,
    })
    .from(contents)
    .innerJoin(users, eq(contents.userId, users.id))
    .where(
      and(
        inArray(contents.status, ["done", "failed"]),
        isNull(contents.notifiedAt),
        eq(users.notifyOnComplete, true),
        sql`${contents.createdAt} >= ${cutoff}`,
      ),
    )
    .orderBy(contents.createdAt)
    .limit(limit);
  return rows;
}

/** تعليم سجل بأن إشعار اكتماله أُرسِل (لمنع التكرار). */
export async function markContentNotified(contentId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(contents).set({ notifiedAt: new Date() }).where(eq(contents.id, contentId));
}

/** جلب سجل بمعرّفه فقط (بدون قيد المستخدم) — للاستخدام الخادمي الموثوق في المهمة الدورية. */
export async function getContentById(contentId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(contents).where(eq(contents.id, contentId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}


// ===== اشتراكات Web Push =====

/** حفظ/تحديث اشتراك Push (upsert حسب endpoint الفريد). */
export async function savePushSubscription(sub: {
  userId: number;
  endpoint: string;
  p256dh: string;
  auth: string;
}): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db
    .insert(pushSubscriptions)
    .values(sub)
    .onDuplicateKeyUpdate({
      set: { userId: sub.userId, p256dh: sub.p256dh, auth: sub.auth },
    });
}

/** حذف اشتراك Push بالـendpoint (عند فك الاشتراك أو انتهاء صلاحيته 410/404). */
export async function deletePushSubscription(endpoint: string): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint));
}

/** جلب كل اشتراكات Push لمستخدم معيّن. */
export async function listPushSubscriptionsForUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId));
}

/** جلب كل اشتراكات Push (للبثّ الجماعي من لوحة التحكم). */
export async function listAllPushSubscriptions() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(pushSubscriptions);
}


// ============================================================
// Payments (MyFatoorah)
// ============================================================

/** إنشاء سجل دفعة بحالة pending وإرجاع معرّفه. */
export async function createPayment(row: InsertPayment): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const res = (await db.insert(payments).values(row)) as any;
  // mysql2: نتيجة الإدراج قد تكون مصفوفة [header] أو الـheader مباشرة
  const header = Array.isArray(res) ? res[0] : res;
  return Number(header?.insertId ?? 0);
}

/** جلب دفعة بالمعرّف الداخلي. */
export async function getPaymentById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(payments).where(eq(payments.id, id)).limit(1);
  return rows.length > 0 ? rows[0] : undefined;
}

/** تحديث حقول الدفعة (InvoiceId/PaymentURL بعد الإنشاء، أو الحالة/الإيفاء بعد التحقق). */
export async function updatePayment(
  id: number,
  patch: Partial<Pick<InsertPayment, "status" | "fulfilled" | "invoiceId" | "gatewayPaymentId" | "paymentUrl" | "recurringId">>
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(payments).set(patch).where(eq(payments.id, id));
}

/**
 * يحدّد الدفعة كمُوفّاة بشكل ذرّي (atomically) لمنع المعالجة المزدوجة.
 * يُرجع true إذا نجح هذا الاستدعاء في الانتقال من fulfilled=false إلى true
 * (أي أنه أول من نفّذ الإيفاء)، و false إن كانت موفّاة سلفاً.
 */
export async function markPaymentFulfilled(id: number): Promise<boolean> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const res = await db
    .update(payments)
    .set({ status: "paid", fulfilled: true })
    .where(and(eq(payments.id, id), eq(payments.fulfilled, false)));
  // mysql2: affectedRows > 0 يعني أننا أول من حدّثها
  const header = Array.isArray(res) ? (res as any)[0] : (res as any);
  return Number(header?.affectedRows ?? 0) > 0;
}

/** سجل مدفوعات المستخدم. */
export async function listPayments(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(payments).where(eq(payments.userId, userId)).orderBy(desc(payments.createdAt)).limit(100);
}

// ============================================================
// إدارة الاشتراك التكراري (التجديد التلقائي/الإلغاء/التخفيض/المتابعة)
// ============================================================

/** جلب مستخدم بالمعرّف الداخلي. */
export async function getUserById(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return rows.length > 0 ? rows[0] : undefined;
}

/**
 * ربط معرّف التكرار (RecurringId) بالمستخدم بعد تأكيد أول دفعة.
 * يُستدعى من منطق الإيفاء عند توفّر RecurringId من GetPaymentStatus/ExecutePayment.
 */
export async function setUserRecurringId(userId: number, recurringId: string | null) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(users)
    .set({
      recurringId,
      recurringStatus: recurringId ? "active" : "none",
      autoRenew: recurringId ? true : false,
    })
    .where(eq(users.id, userId));
}

/**
 * إلغاء التجديد التلقائي (يبقى الاشتراك فعّالاً حتى نهاية الدورة المدفوعة).
 * لا يُلغى الوصول فوراً — فقط يوقف الخصم القادم.
 */
export async function setAutoRenew(userId: number, autoRenew: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ autoRenew }).where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return fresh[0];
}

/**
 * تحديث حالة التكرار محلياً (none/active/canceled/failed) بعد مزامنة GetRecurringPayment.
 */
export async function setRecurringStatus(
  userId: number,
  status: "none" | "active" | "canceled" | "failed"
) {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set({ recurringStatus: status }).where(eq(users.id, userId));
}

/**
 * تسجيل طلب تخفيض مؤجّل لباقة أدنى (يُطبَّق عند بداية الدورة القادمة).
 * tier = "none" يعني إلغاء طلب التخفيض المعلّق.
 */
export async function setPendingDowngrade(userId: number, tier: PlanTier | "none") {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ pendingDowngradeTier: tier }).where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return fresh[0];
}

/**
 * تجديد شهري ناجح عبر التكرار: تصفير الاستهلاك، إعادة ضبط الحصة الكاملة للباقة الحالية،
 * دفع تاريخ التجديد شهراً للأمام، تصفير عدّاد الفشل، تحديث lastRecurringChargeAt.
 * يُستدعى من المهمة اليومية عند اكتشاف خصم شهري جديد ناجح.
 */
export async function applyRecurringRenewal(userId: number, chargedAt: Date) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const u = rows[0];
  if (!u || !u.planTier || u.planTier === "none") return undefined;
  const quota = quotaForCycle(u.planTier as PlanTier, "monthly");
  await db
    .update(users)
    .set({
      quotaTotal: quota,
      quotaUsed: 0,
      renewsAt: addMonths(chargedAt, 1),
      lastRecurringChargeAt: chargedAt,
      recurringFailedAttempts: 0,
      recurringStatus: "active",
    })
    .where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return fresh[0];
}

/**
 * تطبيق التخفيض المؤجّل عند التجديد: تحويل المستخدم للباقة الأدنى المطلوبة.
 * يُستدعى بدل applyRecurringRenewal عندما يكون pendingDowngradeTier محدداً.
 * ملاحظة: يتطلّب وجود تكرار جديد بقيمة الباقة الأدنى (يُدار في طبقة الإيفاء/المهمة).
 */
export async function applyDowngrade(userId: number, newTier: PlanTier, effectiveAt: Date) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const quota = quotaForCycle(newTier, "monthly");
  await db
    .update(users)
    .set({
      planTier: newTier,
      billingCycle: "monthly",
      quotaTotal: quota,
      quotaUsed: 0,
      renewsAt: addMonths(effectiveAt, 1),
      lastRecurringChargeAt: effectiveAt,
      recurringFailedAttempts: 0,
      recurringStatus: "active",
      pendingDowngradeTier: "none",
    })
    .where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return fresh[0];
}

/**
 * زيادة عدّاد محاولات الخصم الفاشلة وإرجاع القيمة الجديدة.
 * تُستخدم لتتبّع فشل التكرار قبل الخفض النهائي للمجاني.
 */
export async function incrementRecurringFailure(userId: number): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .update(users)
    .set({ recurringFailedAttempts: sql`${users.recurringFailedAttempts} + 1`, recurringStatus: "failed" })
    .where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return fresh[0]?.recurringFailedAttempts ?? 0;
}

/**
 * خفض المستخدم للباقة المجانية فوراً (فشل نهائي للتكرار أو إلغاء نهائي).
 * يُلغي كل المزايا: planTier=none، الحصة=0، إيقاف التجديد، تصفير التكرار.
 */
export async function downgradeToFree(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .update(users)
    .set({
      planTier: "none",
      billingCycle: "none",
      quotaTotal: 0,
      quotaUsed: 0,
      renewsAt: null,
      subscriptionEndsAt: null,
      recurringId: null,
      recurringStatus: "none",
      autoRenew: false,
      pendingDowngradeTier: "none",
      recurringFailedAttempts: 0,
    })
    .where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return fresh[0];
}

/**
 * جلب كل المشتركين الذين لديهم تكرار نشط (recurringId غير فارغ وحالة active/failed).
 * تستخدمها المهمة اليومية لمطابقتهم مع GetRecurringPayment.
 */
export async function listActiveRecurringUsers() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(users)
    .where(and(isNotNull(users.recurringId), inArray(users.recurringStatus, ["active", "failed"])));
}

/**
 * جلب المشتركين الشهريين الذين حان موعد تجديدهم (renewsAt <= now) ولديهم تكرار.
 * تستخدمها المهمة اليومية لتطبيق التخفيض المؤجّل أو رصد التجديد.
 */
export async function listDueMonthlyRecurringUsers(now: Date) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(users)
    .where(
      and(
        isNotNull(users.recurringId),
        eq(users.billingCycle, "monthly"),
        isNotNull(users.renewsAt),
        lt(users.renewsAt, now)
      )
    );
}

/** تسجيل وقت إرسال تذكير التجديد/الانتهاء (لمنع التكرار اليومي). */
export async function markRenewalReminderSent(userId: number, at: Date) {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set({ lastRenewalReminderAt: at }).where(eq(users.id, userId));
}

// ============================================================
// MyFatoorah v3 Vendor-Managed Recurring (التوكنة والخصم الذاتي)
// ============================================================

/**
 * حفظ توكن البطاقة بعد أول اشتراك شهري ناجح بنمط vendor.
 * يُفعّل النمط vendor ويضبط الحالة active والتجديد التلقائي.
 */
export async function saveCardToken(
  userId: number,
  args: { token: string; masked?: string | null; brand?: string | null; customerReference: string }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .update(users)
    .set({
      cardToken: args.token,
      cardMasked: args.masked ?? null,
      cardBrand: args.brand ?? null,
      mfCustomerReference: args.customerReference,
      recurringMode: "vendor",
      recurringStatus: "active",
      autoRenew: true,
    })
    .where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return fresh[0];
}

/**
 * مسح البطاقة المحفوظة (عند الإلغاء / فشل نهائي). لا يمسّ الوصول الحالي.
 */
export async function clearCardToken(userId: number) {
  const db = await getDb();
  if (!db) return;
  await db
    .update(users)
    .set({ cardToken: null, cardMasked: null, cardBrand: null })
    .where(eq(users.id, userId));
}

/**
 * تحديث حقول التجديد بعد خصم شهري ذاتي ناجح بنمط vendor.
 * مثل applyRecurringRenewal لكن لا يعتمد على recurringId.
 */
export async function applyVendorRenewal(userId: number, chargedAt: Date) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const u = rows[0];
  if (!u || !u.planTier || u.planTier === "none") return undefined;
  const quota = quotaForCycle(u.planTier as PlanTier, "monthly");
  await db
    .update(users)
    .set({
      quotaTotal: quota,
      quotaUsed: 0,
      renewsAt: addMonths(chargedAt, 1),
      lastRecurringChargeAt: chargedAt,
      recurringFailedAttempts: 0,
      recurringStatus: "active",
    })
    .where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return fresh[0];
}

/**
 * جلب مشتركي نمط vendor المستحقّين للخصم اليوم (حان موعد التجديد).
 * الشروط: نمط vendor + توكن محفوظ + شهري + autoRenew + باقة نشطة + renewsAt <= now.
 * تستخدمها المهمة اليومية للخصم الذاتي.
 */
export async function listDueVendorRecurringUsers(now: Date) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(users)
    .where(
      and(
        eq(users.recurringMode, "vendor"),
        isNotNull(users.cardToken),
        eq(users.billingCycle, "monthly"),
        eq(users.autoRenew, true),
        ne(users.planTier, "none"),
        isNotNull(users.renewsAt),
        lt(users.renewsAt, now)
      )
    );
}

// ============================================================
// إعدادات النظام العامة (system_settings) — مخزّن مفتاح/قيمة
// ============================================================

/** مفاتيح الإعدادات المعروفة وقيمها الافتراضية (تُستخدم عند غياب صف في الجدول). */
export const SETTING_DEFAULTS = {
  freeTrialEnabled: "1",                 // 1 = التجربة المجانية مفعّلة للجميع؛ 0 = موقوفة تماماً (الحاليين والجدد)
  freeLimit: String(FREE_LIMIT),         // عدد التوليدات المجانية الترحيبية
  extraImagePrice: "1",                  // سعر الصورة الإضافية بالدولار
  adminWhatsapp: "",                     // رقم واتساب الأدمن لاستقبال الإشعارات (بصيغة دولية، مثل +9665xxxxxxxx)
  // مكافحة استغلال المجاني: الحد الأقصى لعدد الحسابات التي تأخذ مجاني من نفس بصمة الجهاز
  freeAbuseMaxPerFingerprint: "1",       // 1 = حساب واحد مجاني لكل جهاز
  // الحد الأقصى لعدد الحسابات التي تأخذ مجاني من نفس شبكة IP (أوسع، لأن الشبكة قد تكون مشتركة)
  freeAbuseMaxPerIp: "4",                // حتى 4 حسابات مجانية لكل شبكة (مراعاة العوائل/المكاتب)
  freeAbuseEnabled: "1",                 // 1 = تفعيل الحماية، 0 = تعطيل
} as const;

export type SettingKey = keyof typeof SETTING_DEFAULTS;

/** قراءة كل الإعدادات مدموجةً مع الافتراضات (مفتاح → قيمة نصية). */
export async function getAllSettings(): Promise<Record<string, string>> {
  const merged: Record<string, string> = { ...SETTING_DEFAULTS };
  const db = await getDb();
  if (!db) return merged;
  const rows = await db.select().from(systemSettings);
  for (const r of rows) merged[r.settingKey] = r.settingValue;
  return merged;
}

/** قراءة قيمة إعداد واحد كنص، مع رجوع للافتراضي. */
export async function getSetting(key: string): Promise<string | undefined> {
  const db = await getDb();
  if (db) {
    const rows = await db.select().from(systemSettings).where(eq(systemSettings.settingKey, key)).limit(1);
    if (rows.length > 0) return rows[0].settingValue;
  }
  return (SETTING_DEFAULTS as Record<string, string>)[key];
}

/** قراءة قيمة إعداد رقمية مع افتراضي آمن. */
export async function getSettingNumber(key: string, fallback: number): Promise<number> {
  const v = await getSetting(key);
  const n = v != null ? Number(v) : NaN;
  return Number.isFinite(n) ? n : fallback;
}

/** كتابة/تحديث إعداد (upsert على settingKey). */
export async function setSetting(key: string, value: string, updatedBy?: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .insert(systemSettings)
    .values({ settingKey: key, settingValue: value, updatedBy: updatedBy ?? null })
    .onDuplicateKeyUpdate({ set: { settingValue: value, updatedBy: updatedBy ?? null } });
}

/**
 * إعدادات التجربة المجانية الفعّالة (تُقرأ ديناميكياً من الإعدادات):
 * - enabled: إذا كان false تتوقّف التجربة المجانية للجميع (الحاليين والجدد).
 * - limit: عدد التوليدات المجانية الترحيبية لكل مستخدم.
 * effectiveLimit = 0 عند الإيقاف (يعطّل المجاني فعلياً دون الحاجة لتعديل حسابات المستخدمين).
 */
export async function getFreeConfig(): Promise<{ enabled: boolean; limit: number; effectiveLimit: number }> {
  const enabled = (await getSetting("freeTrialEnabled")) !== "0";
  const limit = await getSettingNumber("freeLimit", FREE_LIMIT);
  const safeLimit = Number.isFinite(limit) && limit >= 0 ? Math.floor(limit) : FREE_LIMIT;
  return { enabled, limit: safeLimit, effectiveLimit: enabled ? safeLimit : 0 };
}


// ============================================================
// مكافحة استغلال الرصيد المجاني (بصمة الجهاز + IP)
// ============================================================

/** اشتقاق بادئة شبكة IP للتجميع التقريبي (IPv4 → /24، IPv6 → أول 4 مقاطع). */
export function deriveIpPrefix(ip: string): string {
  if (!ip) return "";
  const clean = ip.trim();
  if (clean.includes(":")) {
    // IPv6: نأخذ أول 4 مجموعات تقريباً كشبكة
    return clean.split(":").slice(0, 4).join(":");
  }
  // IPv4: نأخذ أول 3 أوكتيتات (/24)
  const parts = clean.split(".");
  if (parts.length === 4) return parts.slice(0, 3).join(".") + ".0/24";
  return clean;
}

/**
 * عدّ الحسابات المتمايزة التي سجّلت إشارة منح مجاني بنفس بصمة الجهاز.
 * يُستبعد userId الحالي من العدّ (حتى لا يُحسب على نفسه).
 */
export async function countFreeAccountsByFingerprint(fingerprint: string, excludeUserId: number): Promise<number> {
  const db = await getDb();
  if (!db || !fingerprint) return 0;
  const rows = await db
    .selectDistinct({ userId: freeGrantSignals.userId })
    .from(freeGrantSignals)
    .where(and(eq(freeGrantSignals.fingerprint, fingerprint), sql`${freeGrantSignals.userId} <> ${excludeUserId}`));
  return rows.length;
}

/** عدّ الحسابات المتمايزة التي سجّلت إشارة منح مجاني بنفس بادئة شبكة IP. */
export async function countFreeAccountsByIpPrefix(ipPrefix: string, excludeUserId: number): Promise<number> {
  const db = await getDb();
  if (!db || !ipPrefix) return 0;
  const rows = await db
    .selectDistinct({ userId: freeGrantSignals.userId })
    .from(freeGrantSignals)
    .where(and(eq(freeGrantSignals.ipPrefix, ipPrefix), sql`${freeGrantSignals.userId} <> ${excludeUserId}`));
  return rows.length;
}

/** هل سبق لهذا المستخدم تسجيل إشارة منح مجاني؟ (لتفادي التكرار). */
export async function hasFreeGrantSignal(userId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) return false;
  const rows = await db.select({ id: freeGrantSignals.id }).from(freeGrantSignals).where(eq(freeGrantSignals.userId, userId)).limit(1);
  return rows.length > 0;
}

/** تسجيل إشارة منح مجاني للمستخدم (تُستدعى عند أول استهلاك مجاني فعلي). */
export async function recordFreeGrantSignal(userId: number, fingerprint: string, ip: string): Promise<void> {
  const db = await getDb();
  if (!db) return;
  const ipPrefix = deriveIpPrefix(ip);
  await db.insert(freeGrantSignals).values({
    userId,
    fingerprint: fingerprint || "unknown",
    ip: ip || "unknown",
    ipPrefix: ipPrefix || "unknown",
  });
}

export type FreeAbuseDecision = {
  blocked: boolean;
  reason: "fingerprint" | "ip" | null;
  fingerprintCount: number;
  ipCount: number;
};

/**
 * تقييم ما إذا كان يجب منع المجاني عن هذا المستخدم بسبب الاستغلال.
 * يُمنع فقط إذا تجاوز عدد الحسابات السابقة (من نفس البصمة أو الشبكة) الحدّ المسموح.
 * المستخدم الذي سبق له تسجيل إشارة (أي استخدم المجاني فعلاً) لا يُمنع — فهو حساب قائم.
 */
export async function evaluateFreeAbuse(params: {
  userId: number;
  fingerprint: string;
  ip: string;
}): Promise<FreeAbuseDecision> {
  const { userId, fingerprint, ip } = params;
  const enabled = (await getSetting("freeAbuseEnabled")) !== "0";
  if (!enabled) {
    return { blocked: false, reason: null, fingerprintCount: 0, ipCount: 0 };
  }

  // الحساب الذي استهلك مجاني سابقاً (مسجّل) لا يخضع للمنع مجدداً
  if (await hasFreeGrantSignal(userId)) {
    return { blocked: false, reason: null, fingerprintCount: 0, ipCount: 0 };
  }

  const maxPerFp = await getSettingNumber("freeAbuseMaxPerFingerprint", 1);
  const maxPerIp = await getSettingNumber("freeAbuseMaxPerIp", 4);
  const ipPrefix = deriveIpPrefix(ip);

  const fingerprintCount = fingerprint ? await countFreeAccountsByFingerprint(fingerprint, userId) : 0;
  const ipCount = ipPrefix ? await countFreeAccountsByIpPrefix(ipPrefix, userId) : 0;

  // البصمة أقوى دلالة (نفس الجهاز). إن بلغ عدد الحسابات السابقة الحد → منع.
  if (fingerprint && fingerprintCount >= maxPerFp) {
    return { blocked: true, reason: "fingerprint", fingerprintCount, ipCount };
  }
  if (ipPrefix && ipCount >= maxPerIp) {
    return { blocked: true, reason: "ip", fingerprintCount, ipCount };
  }
  return { blocked: false, reason: null, fingerprintCount, ipCount };
}

/**
 * قائمة المجموعات المشبوهة (بصمات/شبكات لديها حسابات متعددة) للوحة الأدمن.
 * تُرجع البصمة + عدد الحسابات + آخر نشاط، مرتّبة تنازلياً حسب العدد.
 */
export async function listSuspiciousFreeGroups(minAccounts = 2, limit = 100): Promise<Array<{
  fingerprint: string;
  ipPrefix: string;
  accountCount: number;
  lastSeen: Date;
}>> {
  const db = await getDb();
  if (!db) return [];
  const rows = await db
    .select({
      fingerprint: freeGrantSignals.fingerprint,
      ipPrefix: freeGrantSignals.ipPrefix,
      accountCount: sql<number>`COUNT(DISTINCT ${freeGrantSignals.userId})`,
      lastSeen: sql<Date>`MAX(${freeGrantSignals.createdAt})`,
    })
    .from(freeGrantSignals)
    .groupBy(freeGrantSignals.fingerprint, freeGrantSignals.ipPrefix)
    .having(sql`COUNT(DISTINCT ${freeGrantSignals.userId}) >= ${minAccounts}`)
    .orderBy(sql`COUNT(DISTINCT ${freeGrantSignals.userId}) DESC`)
    .limit(limit);
  return rows.map((r) => ({
    fingerprint: r.fingerprint,
    ipPrefix: r.ipPrefix,
    accountCount: Number(r.accountCount),
    lastSeen: r.lastSeen,
  }));
}

// ============================================================
// Apple IAP Transactions (StoreKit — idempotency لـ iOS)
// ============================================================

/** تسجيل معاملة Apple IAP جديدة (تُستدعى بعد التحقق). يُرجع معرّف الصف. */
export async function insertAppleTransaction(data: InsertAppleTransaction): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const res = (await db.insert(appleTransactions).values(data)) as any;
  const header = Array.isArray(res) ? res[0] : res;
  return Number(header?.insertId ?? 0);
}

/** البحث عن معاملة آبل بـ transactionId (لمنع الإيفاء المكرر). */
export async function findAppleTransactionByTxId(transactionId: string) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db
    .select()
    .from(appleTransactions)
    .where(eq(appleTransactions.transactionId, transactionId))
    .limit(1);
  return rows[0] ?? null;
}

/** تعليم معاملة آبل كمُوفّاة (بعد منح الباقة/الرصيد/الصور بنجاح). */
export async function markAppleTransactionFulfilled(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(appleTransactions).set({ fulfilled: true }).where(eq(appleTransactions.id, id));
}

// ============================================================
// Email + password auth helpers (DB layer)
// أُضيفت لدعم تسجيل/دخول/استعادة كلمة المرور بالبريد.
// ============================================================

/**
 * إنشاء أو تحديث مستخدم بريد + تجزئة كلمة المرور.
 * `upsertUser` العام لا يكتب passwordHash، لذلك نتعامل مع التجزئة هنا مباشرة.
 */
export async function upsertEmailUser(params: {
  openId: string;
  name: string;
  email: string;
  passwordHash: string;
}): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const now = new Date();
  await db
    .insert(users)
    .values({
      openId: params.openId,
      name: params.name,
      email: params.email,
      passwordHash: params.passwordHash,
      loginMethod: "email",
      lastSignedIn: now,
    })
    .onDuplicateKeyUpdate({
      set: {
        name: params.name,
        email: params.email,
        passwordHash: params.passwordHash,
        loginMethod: "email",
        lastSignedIn: now,
      },
    });
}

/** ضبط رمز إعادة تعيين كلمة المرور وانتهاء صلاحيته. */
export async function setResetToken(userId: number, token: string, expiry: Date): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .update(users)
    .set({ resetToken: token, resetTokenExpiry: expiry })
    .where(eq(users.id, userId));
}

/** جلب مستخدم برمز إعادة التعيين (دون التحقق من الصلاحية — يتحقق المُستدعي). */
export async function getUserByResetToken(token: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.resetToken, token)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

/** مسح رمز إعادة التعيين وتحديث كلمة المرور بعد نجاح الاستعادة. */
export async function clearResetToken(userId: number, newPasswordHash: string): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .update(users)
    .set({ passwordHash: newPasswordHash, resetToken: null, resetTokenExpiry: null })
    .where(eq(users.id, userId));
}
