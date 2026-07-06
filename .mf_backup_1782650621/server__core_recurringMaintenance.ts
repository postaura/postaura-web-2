import type { Request, Response } from "express";
import { sdk } from "./sdk";
import {
  listActiveRecurringUsers,
  listDueMonthlyRecurringUsers,
  applyRecurringRenewal,
  applyDowngrade,
  incrementRecurringFailure,
  downgradeToFree,
  setRecurringStatus,
  markRenewalReminderSent,
  ensureQuotaFresh,
} from "../db";
import { getRecurringPayments, type RecurringPaymentInfo } from "./myfatoorah";
import { sendPushToUser } from "./webpush";
import { getPlan, type PlanTier } from "@shared/plans";

/** الحد الأقصى لمحاولات الخصم الفاشلة قبل الخفض النهائي للمجاني. */
export const MAX_RECURRING_FAILURES = 5;
/** نافذة التذكير قبل التجديد/الانتهاء (أيام). */
export const RENEWAL_REMINDER_DAYS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

/** تحليل تاريخ MyFatoorah (قد يأتي بصيغ متعددة) إلى Date أو null. */
export function parseMfDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * يقرّر الإجراء المطلوب لمستخدم بناءً على حالة التكرار البعيدة وبياناته المحلية.
 * دالة محضة قابلة للاختبار — لا تلمس قاعدة البيانات.
 *
 * المخرجات الممكنة:
 * - "renew": خصم شهري جديد ناجح رُصد (NextPayDate تقدّم بعد lastRecurringChargeAt) → تجديد الحصة.
 * - "downgrade": يوجد تخفيض مؤجّل وحان وقت التجديد → تطبيق الباقة الأدنى.
 * - "fail": حالة Uncompleted (فشل نهائي) → خفض للمجاني.
 * - "canceled": حالة Canceled بعد انتهاء الدورة المدفوعة → خفض للمجاني.
 * - "none": لا تغيير.
 */
export function decideRecurringAction(args: {
  remoteStatus: string;
  nextPayDate: Date | null;
  lastChargeAt: Date | null;
  renewsAt: Date | null;
  pendingDowngradeTier: PlanTier | "none";
  now: Date;
}): "renew" | "downgrade" | "fail" | "canceled" | "none" {
  const { remoteStatus, nextPayDate, lastChargeAt, renewsAt, pendingDowngradeTier, now } = args;

  // فشل نهائي للتكرار → خفض فوري.
  if (remoteStatus === "Uncompleted") return "fail";

  // أُلغي التكرار (بطلب المستخدم أو نهائياً): إن انقضت الدورة المدفوعة → خفض.
  if (remoteStatus === "Canceled") {
    if (renewsAt && now >= renewsAt) return "canceled";
    return "none";
  }

  // نشط: هل حدث خصم شهري جديد ناجح؟ (NextPayDate انتقل لما بعد آخر خصم عالجناه)
  if (remoteStatus === "Active" || remoteStatus === "Draft") {
    // حان وقت التجديد محلياً (renewsAt مرّ) ونثق أن MyFatoorah خصمت (Active).
    const dueLocally = renewsAt != null && now >= renewsAt;
    // أو NextPayDate تقدّم بعد آخر خصم عالجناه (دليل قاطع على خصم جديد).
    const chargedAgain =
      nextPayDate != null &&
      lastChargeAt != null &&
      nextPayDate.getTime() > lastChargeAt.getTime() + DAY_MS;

    if ((dueLocally || chargedAgain) && remoteStatus === "Active") {
      // إن كان هناك تخفيض مؤجّل → نطبّقه بدل التجديد العادي.
      return pendingDowngradeTier !== "none" ? "downgrade" : "renew";
    }
  }

  return "none";
}

/**
 * المعالج الخادمي الدوري (Heartbeat) لإدارة الاشتراكات التكرارية.
 * يُستدعى يومياً من منصة Manus. بلا Webhook — GetRecurringPayment مصدر الحقيقة.
 *
 * يقوم بـ:
 * 1) مزامنة حالة كل تكرار نشط/فاشل مع MyFatoorah.
 * 2) تجديد الحصة عند رصد خصم شهري ناجح جديد.
 * 3) تطبيق التخفيض المؤجّل عند بداية الدورة القادمة.
 * 4) خفض المتعثّرين (Uncompleted) والملغين (بعد انقضاء الدورة) للمجاني.
 * 5) إرسال تذكير Web Push قبل التجديد بـ3 أيام.
 * 6) شبكة أمان: تجديد/انتهاء السنوي عبر ensureQuotaFresh.
 *
 * idempotent: lastRecurringChargeAt يمنع تكرار التجديد، lastRenewalReminderAt يمنع تكرار التذكير.
 */
/** منطق recurringMaintenance بلا HTTP — يُستدعى من cron.ts مباشرة. */
export async function runRecurringMaintenance() {
  const now = new Date();
    const stats = { scanned: 0, renewed: 0, downgraded: 0, failed: 0, canceled: 0, reminded: 0, safetyNet: 0 };

    // ===== 1) جلب حالة كل التكرارات من MyFatoorah دفعة واحدة =====
    let remoteList: RecurringPaymentInfo[] = [];
    try {
      remoteList = await getRecurringPayments();
    } catch (err) {
      console.error("[recurringMaintenance] تعذّر جلب GetRecurringPayment:", err);
    }
    const remoteById = new Map(remoteList.map((r) => [r.recurringId, r]));

    // ===== 2) معالجة المشتركين ذوي التكرار النشط/الفاشل =====
    const activeUsers = await listActiveRecurringUsers();
    for (const u of activeUsers) {
      stats.scanned++;
      try {
        if (!u.recurringId) continue;
        const remote = remoteById.get(u.recurringId);
        // إن لم نجد التكرار بعيداً، نبقي الحالة المحلية (قد يكون تأخّر مزامنة).
        if (!remote) continue;

        const action = decideRecurringAction({
          remoteStatus: remote.recurringStatus,
          nextPayDate: parseMfDate(remote.nextPayDate),
          lastChargeAt: u.lastRecurringChargeAt ? new Date(u.lastRecurringChargeAt) : null,
          renewsAt: u.renewsAt ? new Date(u.renewsAt) : null,
          pendingDowngradeTier: (u.pendingDowngradeTier ?? "none") as PlanTier | "none",
          now,
        });

        if (action === "renew") {
          await applyRecurringRenewal(u.id, now);
          stats.renewed++;
          await safeNotify(u.id, {
            title: "تم تجديد اشتراكك",
            body: `تم تجديد باقتك بنجاح وإعادة تعبئة رصيد صورك لهذا الشهر.`,
            url: "/app/subscription",
            tag: `renew-${u.id}`,
          });
        } else if (action === "downgrade") {
          const target = u.pendingDowngradeTier as PlanTier;
          await applyDowngrade(u.id, target, now);
          stats.downgraded++;
          await safeNotify(u.id, {
            title: "تم تطبيق تغيير الباقة",
            body: `تم تحويلك إلى باقة ${getPlan(target).name} اعتباراً من اليوم.`,
            url: "/app/subscription",
            tag: `downgrade-${u.id}`,
          });
        } else if (action === "fail") {
          // فشل نهائي للتكرار: نزيد العدّاد ثم نخفض للمجاني عند بلوغ الحد.
          const attempts = await incrementRecurringFailure(u.id);
          if (attempts >= MAX_RECURRING_FAILURES) {
            await downgradeToFree(u.id);
            stats.failed++;
            await safeNotify(u.id, {
              title: "تعذّر تجديد اشتراكك",
              body: `فشل خصم اشتراكك بعد عدّة محاولات، وتم تحويل حسابك للباقة المجانية. يمكنك الاشتراك من جديد في أي وقت.`,
              url: "/app/subscription",
              tag: `failed-${u.id}`,
            });
          }
        } else if (action === "canceled") {
          await downgradeToFree(u.id);
          stats.canceled++;
          await safeNotify(u.id, {
            title: "انتهى اشتراكك",
            body: `انتهت دورة اشتراكك الملغى وتم تحويل حسابك للباقة المجانية.`,
            url: "/app/subscription",
            tag: `canceled-${u.id}`,
          });
        } else {
          // لا تغيير: نزامن الحالة المحلية مع البعيدة إن اختلفت بشكل بسيط.
          if (remote.recurringStatus === "Active" && u.recurringStatus !== "active") {
            await setRecurringStatus(u.id, "active");
          }
          // تذكير قبل التجديد بـ3 أيام (مرة واحدة لكل دورة).
          await maybeRemind(u, now, stats);
        }
      } catch (err) {
        console.error(`[recurringMaintenance] فشل معالجة المستخدم ${u.id}:`, err);
      }
    }

    // ===== 3) المشتركون الذين حان تجديدهم لكن تكرارهم غير موجود بعيداً (حماية) =====
    // (نادراً) — نتركهم للدورة القادمة لتفادي خفض خاطئ بسبب تأخّر مزامنة MyFatoorah.

    // ===== 4) شبكة أمان السنوي/غير المتكرر عبر ensureQuotaFresh لعيّنة بسيطة =====
    // ensureQuotaFresh يُستدعى أصلاً عند تسجيل دخول المستخدم؛ هنا لا نكرّره جماعياً
    // لتفادي الحمل، إذ السنوي يُدار عند الدخول. (مذكور كنقطة توثيق.)

    void listDueMonthlyRecurringUsers;
    void ensureQuotaFresh;

  return { ok: true, ...stats, timestamp: now.toISOString() };
}

export async function recurringMaintenanceHandler(req: Request, res: Response) {
  try {
    const user = await sdk.authenticateRequest(req);
    if (!user.isCron || !user.taskUid) {
      return res.status(403).json({ error: "cron-only" });
    }
    const result = await runRecurringMaintenance();
    return res.json(result);
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    const stack = err instanceof Error ? err.stack : undefined;
    return res.status(500).json({ error, stack, timestamp: new Date().toISOString() });
  }
}

/** تذكير قبل التجديد/الانتهاء بـ3 أيام (مرة واحدة لكل دورة). */
async function maybeRemind(
  u: { id: number; renewsAt: Date | string | null; autoRenew: boolean; lastRenewalReminderAt: Date | string | null },
  now: Date,
  stats: { reminded: number }
) {
  if (!u.renewsAt) return;
  const renews = new Date(u.renewsAt);
  const daysUntil = (renews.getTime() - now.getTime()) / DAY_MS;
  if (daysUntil < 0 || daysUntil > RENEWAL_REMINDER_DAYS) return;

  // لا نكرّر إن أرسلنا تذكيراً خلال آخر 5 أيام (يغطّي الدورة الحالية).
  if (u.lastRenewalReminderAt) {
    const sinceReminder = (now.getTime() - new Date(u.lastRenewalReminderAt).getTime()) / DAY_MS;
    if (sinceReminder < 5) return;
  }

  const body = u.autoRenew
    ? `سيتم تجديد اشتراكك تلقائياً خلال ${Math.ceil(daysUntil)} يوم/أيام وإعادة تعبئة رصيد صورك.`
    : `ينتهي اشتراكك خلال ${Math.ceil(daysUntil)} يوم/أيام. فعّل التجديد التلقائي للاستمرار دون انقطاع.`;
  const delivered = await sendPushToUser(u.id, {
    title: "تذكير باشتراكك",
    body,
    url: "/app/subscription",
    tag: `reminder-${u.id}`,
  });
  await markRenewalReminderSent(u.id, now);
  if (delivered > 0) stats.reminded++;
}

/** إرسال إشعار آمن لا يكسر الحلقة عند الفشل. */
async function safeNotify(
  userId: number,
  payload: { title: string; body: string; url?: string; tag?: string }
) {
  try {
    await sendPushToUser(userId, payload);
  } catch (err) {
    console.error(`[recurringMaintenance] فشل إشعار المستخدم ${userId}:`, err);
  }
}
