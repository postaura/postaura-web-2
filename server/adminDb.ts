import { eq, desc, and, sql, like, or, gte, inArray, isNull } from "drizzle-orm";
import { getDb } from "./db";
import {
  users,
  businesses,
  contents,
  payments,
  creditTransactions,
  coupons,
  couponRedemptions,
  adminAuditLog,
  broadcasts,
  socialConnections,
  contactMessages,
  teamInvites,
  products,
  pushSubscriptions,
  scheduledPosts,
  appleTransactions,
  freeGrantSignals,
  type InsertCoupon,
} from "../drizzle/schema";

/**
 * طبقة استعلامات لوحة التحكم الإدارية.
 * كل الدوال هنا تُستدعى حصراً من adminProcedure في adminRouter (محمية بدور admin).
 */

// ============================================================
// سجل التدقيق — يوثّق كل إجراء إداري حسّاس
// ============================================================
export async function logAdminAction(params: {
  adminId: number;
  adminName?: string | null;
  action: string;
  targetUserId?: number | null;
  detail?: string | null;
  meta?: unknown;
}) {
  const db = await getDb();
  if (!db) return;
  await db.insert(adminAuditLog).values({
    adminId: params.adminId,
    adminName: params.adminName ?? null,
    action: params.action,
    targetUserId: params.targetUserId ?? null,
    detail: params.detail ?? null,
    meta: params.meta ? JSON.stringify(params.meta) : null,
  });
}

export async function listAuditLog(limit = 200) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(adminAuditLog).orderBy(desc(adminAuditLog.createdAt)).limit(limit);
}

// ============================================================
// وحدة 1: نظرة عامة (KPIs)
// ============================================================
export async function getOverviewStats() {
  const db = await getDb();
  if (!db) {
    return {
      totalUsers: 0, newUsers7d: 0, activeUsers7d: 0,
      totalContents: 0, doneContents: 0, failedContents: 0, pendingContents: 0,
      contents7d: 0, subscribers: 0, totalBusinesses: 0,
      walletTotal: 0, paidRevenue: 0, revenue30d: 0,
      activeRecurring: 0, failedRecurring: 0,
    };
  }
  const now = Date.now();
  const d7 = new Date(now - 7 * 24 * 60 * 60 * 1000);
  const d30 = new Date(now - 30 * 24 * 60 * 60 * 1000);

  const count = async (q: any): Promise<number> => {
    const r = await q;
    return Number(r[0]?.c ?? 0);
  };

  const [
    totalUsers, newUsers7d, activeUsers7d,
    totalContents, doneContents, failedContents, pendingContents, contents7d,
    subscribers, totalBusinesses,
    activeRecurring, failedRecurring,
  ] = await Promise.all([
    count(db.select({ c: sql`count(*)` }).from(users)),
    count(db.select({ c: sql`count(*)` }).from(users).where(gte(users.createdAt, d7))),
    count(db.select({ c: sql`count(*)` }).from(users).where(gte(users.lastSignedIn, d7))),
    count(db.select({ c: sql`count(*)` }).from(contents)),
    count(db.select({ c: sql`count(*)` }).from(contents).where(eq(contents.status, "done"))),
    count(db.select({ c: sql`count(*)` }).from(contents).where(eq(contents.status, "failed"))),
    count(db.select({ c: sql`count(*)` }).from(contents).where(eq(contents.status, "pending"))),
    count(db.select({ c: sql`count(*)` }).from(contents).where(gte(contents.createdAt, d7))),
    count(db.select({ c: sql`count(*)` }).from(users).where(sql`${users.planTier} <> 'none'`)),
    count(db.select({ c: sql`count(*)` }).from(businesses)),
    count(db.select({ c: sql`count(*)` }).from(users).where(eq(users.recurringStatus, "active"))),
    count(db.select({ c: sql`count(*)` }).from(users).where(eq(users.recurringStatus, "failed"))),
  ]);

  const walletRow = await db.select({ s: sql`coalesce(sum(${users.creditBalance}),0)` }).from(users);
  const walletTotal = Number(walletRow[0]?.s ?? 0);

  const paidRow = await db.select({ s: sql`coalesce(sum(${payments.amount}),0)` }).from(payments).where(eq(payments.status, "paid"));
  const paidRevenue = Number(paidRow[0]?.s ?? 0);

  const rev30Row = await db.select({ s: sql`coalesce(sum(${payments.amount}),0)` }).from(payments).where(and(eq(payments.status, "paid"), gte(payments.createdAt, d30)));
  const revenue30d = Number(rev30Row[0]?.s ?? 0);

  return {
    totalUsers, newUsers7d, activeUsers7d,
    totalContents, doneContents, failedContents, pendingContents, contents7d,
    subscribers, totalBusinesses,
    walletTotal, paidRevenue, revenue30d,
    activeRecurring, failedRecurring,
  };
}

/** سلسلة زمنية لآخر 14 يوماً: تسجيلات + توليدات + إيراد. */
export async function getTimeseries(days = 14) {
  const db = await getDb();
  if (!db) return [];
  const start = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const [signups, gens, revenue] = await Promise.all([
    db.select({ d: sql`DATE(${users.createdAt})`.as("d"), c: sql`count(*)` }).from(users).where(gte(users.createdAt, start)).groupBy(sql`DATE(${users.createdAt})`),
    db.select({ d: sql`DATE(${contents.createdAt})`.as("d"), c: sql`count(*)` }).from(contents).where(gte(contents.createdAt, start)).groupBy(sql`DATE(${contents.createdAt})`),
    db.select({ d: sql`DATE(${payments.createdAt})`.as("d"), c: sql`coalesce(sum(${payments.amount}),0)` }).from(payments).where(and(eq(payments.status, "paid"), gte(payments.createdAt, start))).groupBy(sql`DATE(${payments.createdAt})`),
  ]);
  const map: Record<string, { date: string; signups: number; generations: number; revenue: number }> = {};
  for (let i = 0; i < days; i++) {
    const dt = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
    const key = dt.toISOString().slice(0, 10);
    map[key] = { date: key, signups: 0, generations: 0, revenue: 0 };
  }
  const norm = (v: any) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10));
  for (const r of signups as any[]) { const k = norm(r.d); if (map[k]) map[k].signups = Number(r.c); }
  for (const r of gens as any[]) { const k = norm(r.d); if (map[k]) map[k].generations = Number(r.c); }
  for (const r of revenue as any[]) { const k = norm(r.d); if (map[k]) map[k].revenue = Number(r.c); }
  return Object.values(map).sort((a, b) => a.date.localeCompare(b.date));
}

// ============================================================
// وحدة 2: إدارة المستخدمين
// ============================================================
export async function listUsers(params: { search?: string; limit?: number; offset?: number }) {
  const db = await getDb();
  if (!db) return { rows: [], total: 0 };
  const limit = Math.min(params.limit ?? 50, 200);
  const offset = params.offset ?? 0;
  const s = params.search?.trim();
  const where = s
    ? or(like(users.email, `%${s}%`), like(users.name, `%${s}%`), like(users.openId, `%${s}%`))
    : undefined;
  const rows = await db.select().from(users).where(where).orderBy(desc(users.createdAt)).limit(limit).offset(offset);
  const totalRow = await db.select({ c: sql`count(*)` }).from(users).where(where);
  return { rows, total: Number(totalRow[0]?.c ?? 0) };
}

export async function getUserDetail(userId: number) {
  const db = await getDb();
  if (!db) return null;
  const u = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!u.length) return null;
  const [brands, recentContents, txns, pays] = await Promise.all([
    db.select().from(businesses).where(eq(businesses.userId, userId)),
    db.select().from(contents).where(eq(contents.userId, userId)).orderBy(desc(contents.createdAt)).limit(20),
    db.select().from(creditTransactions).where(eq(creditTransactions.userId, userId)).orderBy(desc(creditTransactions.createdAt)).limit(20),
    db.select().from(payments).where(eq(payments.userId, userId)).orderBy(desc(payments.createdAt)).limit(20),
  ]);
  return { user: u[0], brands, recentContents, transactions: txns, payments: pays };
}

export async function findUserByEmail(email: string) {
  const db = await getDb();
  if (!db) return null;
  const e = email.trim().toLowerCase();
  const rows = await db.select().from(users).where(sql`lower(${users.email}) = ${e}`).limit(1);
  return rows[0] ?? null;
}

export async function setUserRole(userId: number, role: "admin" | "user" | "mediator") {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ role }).where(eq(users.id, userId));
}

/** تعديل حصة صاحب الأعمال يدوياً (إضافة صور إضافية). */
export async function grantExtraImages(userId: number, count: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ extraImages: sql`${users.extraImages} + ${count}` }).where(eq(users.id, userId));
}

// ============================================================
// وحدة 3: المالية والاشتراكات
// ============================================================
export async function listPayments(params: { status?: string; limit?: number }) {
  const db = await getDb();
  if (!db) return [];
  const limit = Math.min(params.limit ?? 100, 300);
  const where = params.status ? eq(payments.status, params.status as any) : undefined;
  return db
    .select({
      id: payments.id,
      userId: payments.userId,
      amount: payments.amount,
      status: payments.status,
      purpose: payments.purpose,
      createdAt: payments.createdAt,
      userName: users.name,
      userEmail: users.email,
    })
    .from(payments)
    .leftJoin(users, eq(payments.userId, users.id))
    .where(where)
    .orderBy(desc(payments.createdAt))
    .limit(limit);
}

export async function countAdmins(): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const r = await db.select({ c: sql`count(*)` }).from(users).where(eq(users.role, "admin"));
  return Number(r[0]?.c ?? 0);
}

export async function listRecurring() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      planTier: users.planTier,
      billingCycle: users.billingCycle,
      recurringId: users.recurringId,
      recurringStatus: users.recurringStatus,
      autoRenew: users.autoRenew,
      renewsAt: users.renewsAt,
      lastRecurringChargeAt: users.lastRecurringChargeAt,
      pendingDowngradeTier: users.pendingDowngradeTier,
      creditBalance: users.creditBalance,
      // حقول نمط Vendor-Managed (v3)
      recurringMode: users.recurringMode,
      cardMasked: users.cardMasked,
      cardBrand: users.cardBrand,
      recurringFailedAttempts: users.recurringFailedAttempts,
    })
    .from(users)
    .where(sql`${users.recurringStatus} <> 'none'`)
    .orderBy(desc(users.lastRecurringChargeAt))
    .limit(200);
}

/**
 * سجل محاولات الخصم الشهري (subscription_recurring) للعرض في لوحة التحكم.
 * يشمل الناجحة والفاشلة مع المبلغ والتاريخ والمستخدم.
 */
export async function listRecurringChargeLog(limit = 100) {
  const db = await getDb();
  if (!db) return [];
  const lim = Math.min(limit, 300);
  return db
    .select({
      id: payments.id,
      userId: payments.userId,
      amount: payments.amount,
      status: payments.status,
      invoiceId: payments.invoiceId,
      createdAt: payments.createdAt,
      userName: users.name,
      userEmail: users.email,
    })
    .from(payments)
    .leftJoin(users, eq(payments.userId, users.id))
    .where(eq(payments.purpose, "subscription_recurring"))
    .orderBy(desc(payments.createdAt))
    .limit(lim);
}

// ============================================================
// وحدة 4: مراقبة التوليد (Ops)
// ============================================================
export async function listGenerations(params: { status?: "done" | "failed" | "pending"; limit?: number }) {
  const db = await getDb();
  if (!db) return [];
  const limit = Math.min(params.limit ?? 100, 300);
  const where = params.status ? eq(contents.status, params.status) : undefined;
  return db.select({
    id: contents.id, userId: contents.userId, businessId: contents.businessId,
    idea: contents.idea, type: contents.type, mode: contents.mode, platform: contents.platform,
    status: contents.status, resultImageUrl: contents.resultImageUrl,
    falRequestId: contents.falRequestId, falModel: contents.falModel,
    falRetries: contents.falRetries, falSubmittedAt: contents.falSubmittedAt,
    watermarked: contents.watermarked, createdAt: contents.createdAt,
    errorMessage: contents.errorMessage,
    userName: users.name, userEmail: users.email,
  }).from(contents).leftJoin(users, eq(contents.userId, users.id)).where(where).orderBy(desc(contents.createdAt)).limit(limit);
}

/**
 * منشورات النشر الفاشلة/الجزئية (جدول scheduled_posts) مع سبب الفشل للعرض في لوحة الأدمن.
 * status=failed أو partial. يتضمّن errorMessage العام وplatformResults (سبب كل منصة).
 */
export async function listFailedPosts(params: { limit?: number }) {
  const db = await getDb();
  if (!db) return [];
  const limit = Math.min(params.limit ?? 100, 300);
  return db.select({
    id: scheduledPosts.id, userId: scheduledPosts.userId, businessId: scheduledPosts.businessId,
    contentId: scheduledPosts.contentId, caption: scheduledPosts.caption,
    imageUrl: scheduledPosts.imageUrl, platforms: scheduledPosts.platforms,
    status: scheduledPosts.status, postType: scheduledPosts.postType,
    scheduledAt: scheduledPosts.scheduledAt, zernioPostId: scheduledPosts.zernioPostId,
    platformResults: scheduledPosts.platformResults, errorMessage: scheduledPosts.errorMessage,
    postedAt: scheduledPosts.postedAt, createdAt: scheduledPosts.createdAt,
    userName: users.name, userEmail: users.email,
  }).from(scheduledPosts).leftJoin(users, eq(scheduledPosts.userId, users.id))
    .where(inArray(scheduledPosts.status, ["failed", "partial"]))
    .orderBy(desc(scheduledPosts.createdAt)).limit(limit);
}

export async function getContentById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const r = await db.select().from(contents).where(eq(contents.id, id)).limit(1);
  return r[0] ?? null;
}

export async function markContentStatus(id: number, status: "done" | "failed" | "pending") {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(contents).set({ status }).where(eq(contents.id, id));
}

// ============================================================
// وحدة 5: إدارة المعرض العام
// ============================================================
export async function listGalleryItems(params: { onlyPublic?: boolean; limit?: number }) {
  const db = await getDb();
  if (!db) return [];
  const limit = Math.min(params.limit ?? 100, 300);
  // الأدمن يرى كل الصور التي لها نتيجة فعلية؛ ويمكن تصفية المنشور فقط اختيارياً
  const conds = [sql`${contents.resultImageUrl} IS NOT NULL`];
  if (params.onlyPublic) conds.push(eq(contents.isPublic, 1));
  return db.select({
    id: contents.id, userId: contents.userId, idea: contents.idea,
    resultImageUrl: contents.resultImageUrl, isPublic: contents.isPublic,
    publishedAt: contents.publishedAt, views: contents.views,
    creatorName: contents.creatorName, showCreator: contents.showCreator,
    createdAt: contents.createdAt,
  }).from(contents).where(and(...conds)).orderBy(desc(contents.createdAt)).limit(limit);
}

export async function setGalleryVisibility(id: number, isPublic: 0 | 1) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(contents).set({ isPublic, publishedAt: isPublic ? new Date() : null }).where(eq(contents.id, id));
}

// ============================================================
// وحدة 7: أكواد الخصم (الكوبونات)
// ============================================================
export async function createCoupon(data: InsertCoupon) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(coupons).values(data);
  const rows = await db.select().from(coupons).where(eq(coupons.code, data.code)).limit(1);
  return rows[0];
}

export async function listCoupons() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(coupons).orderBy(desc(coupons.createdAt)).limit(300);
}

export async function getCouponByCode(code: string) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(coupons).where(eq(coupons.code, code.trim().toUpperCase())).limit(1);
  return rows[0] ?? null;
}

export async function setCouponActive(id: number, active: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(coupons).set({ active }).where(eq(coupons.id, id));
}

export async function getCouponRedemptions(couponId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    id: couponRedemptions.id,
    userId: couponRedemptions.userId,
    code: couponRedemptions.code,
    creditAmount: couponRedemptions.creditAmount,
    createdAt: couponRedemptions.createdAt,
    userName: users.name,
    userEmail: users.email,
  }).from(couponRedemptions).leftJoin(users, eq(couponRedemptions.userId, users.id)).where(eq(couponRedemptions.couponId, couponId)).orderBy(desc(couponRedemptions.createdAt));
}

/** هل استبدل المستخدم هذا الكود سابقاً؟ */
export async function hasUserRedeemed(couponId: number, userId: number) {
  const db = await getDb();
  if (!db) return false;
  const rows = await db.select({ c: sql`count(*)` }).from(couponRedemptions).where(and(eq(couponRedemptions.couponId, couponId), eq(couponRedemptions.userId, userId)));
  return Number(rows[0]?.c ?? 0) > 0;
}

/**
 * تسجيل استبدال كوبون: يزيد عداد الكود ويسجّل صف الاستبدال.
 * منح الرصيد نفسه يتم عبر topupCredit في الراوتر (لتوحيد سجل المعاملات).
 */
export async function recordRedemption(params: { couponId: number; userId: number; code: string; creditAmount: number }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(couponRedemptions).values({
    couponId: params.couponId,
    userId: params.userId,
    code: params.code,
    creditAmount: params.creditAmount.toFixed(2),
  });
  await db.update(coupons).set({ redeemedCount: sql`${coupons.redeemedCount} + 1` }).where(eq(coupons.id, params.couponId));
}

// ============================================================
// وحدة 9: البثّ + التواصل + الربط الاجتماعي
// ============================================================
export async function recordBroadcast(params: { adminId: number; title: string; body: string; url?: string | null; sentCount: number; failedCount: number }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(broadcasts).values({
    adminId: params.adminId,
    title: params.title,
    body: params.body,
    url: params.url ?? null,
    sentCount: params.sentCount,
    failedCount: params.failedCount,
  });
}

export async function listBroadcasts() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(broadcasts).orderBy(desc(broadcasts.createdAt)).limit(100);
}

export async function listSocialConnections() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(socialConnections).orderBy(desc(socialConnections.createdAt)).limit(200);
}

export async function listContactMessages(limit = 100) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(limit);
}

export async function markContactRead(id: number, isRead: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(contactMessages).set({ isRead }).where(eq(contactMessages.id, id));
}

export async function countUnreadContact(): Promise<number> {
  const db = await getDb();
  if (!db) return 0;
  const r = await db.select({ c: sql`count(*)` }).from(contactMessages).where(eq(contactMessages.isRead, false));
  return Number(r[0]?.c ?? 0);
}


// ============================================================
// أعضاء الفريق: إضافة أدمن/وسيط بالإيميل + الدعوات المعلّقة
// ============================================================

/**
 * إضافة عضو فريق بالإيميل. إن كان المستخدم مسجّلاً، يُرقّى دوره فوراً.
 * وإلا تُسجَّل دعوة معلّقة تُطبَّق تلقائياً عند أول دخول له.
 * يُرجع حالة العملية: "promoted" (رُقّي حالاً) أو "invited" (دعوة معلّقة).
 */
export async function addTeamMemberByEmail(params: {
  email: string;
  role: "admin" | "mediator";
  invitedBy: number;
  invitedByName?: string | null;
}): Promise<"promoted" | "invited"> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const email = params.email.trim().toLowerCase();

  // هل المستخدم مسجّل بالفعل؟
  const existing = await db.select().from(users).where(sql`lower(${users.email}) = ${email}`).limit(1);
  if (existing[0]) {
    await db.update(users).set({ role: params.role }).where(eq(users.id, existing[0].id));
    // نظّف أي دعوة معلّقة لنفس البريد
    await db.delete(teamInvites).where(eq(teamInvites.email, email));
    return "promoted";
  }

  // سجّل/حدّث دعوة معلّقة
  await db
    .insert(teamInvites)
    .values({ email, role: params.role, invitedBy: params.invitedBy, invitedByName: params.invitedByName ?? null })
    .onDuplicateKeyUpdate({
      set: { role: params.role, invitedBy: params.invitedBy, invitedByName: params.invitedByName ?? null, applied: false },
    });
  return "invited";
}

/** قائمة الدعوات المعلّقة (لم تُطبَّق بعد). */
export async function listPendingInvites() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(teamInvites)
    .where(eq(teamInvites.applied, false))
    .orderBy(desc(teamInvites.createdAt))
    .limit(100);
}

/** حذف دعوة معلّقة بالمعرّف. */
export async function deletePendingInvite(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(teamInvites).where(eq(teamInvites.id, id));
}

// ============================================================
// حذف العمليات (المحتوى) الفاشلة
// ============================================================

/** حذف كل المحتويات ذات الحالة "failed". يُرجع عدد الصفوف المحذوفة. */
export async function deleteAllFailedContents(): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const failed = await db.select({ id: contents.id }).from(contents).where(eq(contents.status, "failed"));
  if (failed.length === 0) return 0;
  await db.delete(contents).where(eq(contents.status, "failed"));
  return failed.length;
}

// ============================================================
// حذف حساب مستخدم نهائياً (مع كل بياناته المرتبطة)
// ============================================================
/**
 * يحذف المستخدم وكل صفوفه في الجداول المرتبطة (حذف متسلسل يدوي).
 * يُستدعى حصراً من adminProcedure بعد فحوص الحوكمة (لا حذف للنفس/المالك/آخر أدمن).
 * نُبقي صفوف admin_audit_log كما هي (سجل تاريخي للمساءلة) ولا نلمس targetUserId.
 */
export async function deleteUserCascade(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // الترتيب: نحذف الجداول التابعة أولاً ثم صف المستخدم أخيراً.
  await db.delete(scheduledPosts).where(eq(scheduledPosts.userId, userId));
  await db.delete(contents).where(eq(contents.userId, userId));
  await db.delete(products).where(eq(products.userId, userId));
  await db.delete(businesses).where(eq(businesses.userId, userId));
  await db.delete(creditTransactions).where(eq(creditTransactions.userId, userId));
  await db.delete(socialConnections).where(eq(socialConnections.userId, userId));
  await db.delete(pushSubscriptions).where(eq(pushSubscriptions.userId, userId));
  await db.delete(payments).where(eq(payments.userId, userId));
  await db.delete(appleTransactions).where(eq(appleTransactions.userId, userId));
  await db.delete(couponRedemptions).where(eq(couponRedemptions.userId, userId));
  await db.delete(freeGrantSignals).where(eq(freeGrantSignals.userId, userId));
  await db.delete(users).where(eq(users.id, userId));
}
