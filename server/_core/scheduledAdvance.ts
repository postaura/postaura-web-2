import type { Request, Response } from "express";
import { sdk } from "./sdk";
import {
  listPendingContents,
  listContentsAwaitingNotify,
  markContentNotified,
  getContentById,
  failStaleContents,
  listRetryableFailedContents,
  listDuePostsForDispatch,
  refundFinalFailedContents,
} from "../db";
import { sendPushToUser } from "./webpush";
import { advanceContent, retryFailedContent } from "../routers/content";
import { dispatchPostToZernio } from "./socialDispatch";
import { isZernioConfigured } from "./zernio";
import { repairManusStorageContents } from "./manusStorageRepair";

/**
 * تسمية المنصة بالعربية للإشعار.
 */
export function platformLabel(p: string): string {
  const map: Record<string, string> = {
    instagram: "إنستقرام",
    tiktok: "تيك توك",
    twitter: "تويتر/X",
    x: "تويتر/X",
    facebook: "فيسبوك",
    snapchat: "سناب شات",
  };
  return map[p?.toLowerCase?.()] ?? p ?? "";
}

export function typeLabel(t: string): string {
  if (t === "carousel") return "كاروسيل";
  return "تصميم";
}

/**
 * المعالج الخادمي الدوري (Heartbeat): يُستدعى من منصة Manus كل دقيقة.
 *
 * الخطوة 1: إكمال كل السجلات قيد المعالجة (pending) — جلب نتيجة fal.ai،
 *           رفعها إلى S3، إرسال الشريحة/الإعلان التالي في التسلسل، تحديث الحالة.
 *           هذا يجعل التوليد يكتمل خادمياً حتى لو أغلق المستخدم الموقع تماماً.
 *
 * الخطوة 2: إرسال إشعار اكتمال للمالك للسجلات المكتملة (done/failed) التي
 *           فعّل أصحابها notifyOnComplete ولم يُرسَل لها إشعار بعد.
 *
 * idempotent: آمن لإعادة التشغيل — advanceContent لا يكرّر العمل المنتهي،
 * وnotifiedAt يمنع تكرار الإشعار.
 */
/** منطق advanceGenerations بلا HTTP — يُستدعى من cron.ts مباشرة. */
export async function runAdvanceGenerations() {
  // ===== الخطوة 0: تنظيف السجلات العالقة القديمة لمنع الفحص العبثي اللانهائي =====
    // المهلة 8 دقائق = مدّة "عدم النشاط":
    // - الأنواع المفردة: تُقاس من وقت الإنشاء (createdAt) — تمنح فرصة إعادة الإرسال (بعد 3د) ثم الاكتمال.
    // - الكاروسيل/الترويجي (متعدد الشرائح): تُقاس من آخر إرسال شريحة فعلي لا من عمر السجل
    //   بأكمله، فلا يُقتَل كاروسيل ما زال يتقدّم خادمياً شريحةً تلو الأخرى (قد يتجاوز إجماليه 8د وهو سليم).
    // محمية بشكل مستقلّ: خطأ DB عابر (مثل PROTOCOL_CONNECTION_LOST) في هذه الخطوة
    // يجب ألا يُسقِط الدورة بأكملها، فتستمر بقية الخطوات (إكمال التوليد) بطبيعتها.
    let staleFailed = 0;
    try {
      staleFailed = await failStaleContents(8);
    } catch (err) {
      console.error("[advanceGenerations] تعذّر تنظيف السجلات العالقة (خطأ عابر، ستُعاد المحاولة الدورة القادمة):", err);
    }

    // ===== الخطوة 1: إكمال السجلات المعلقة =====
    // محمية: خطأ DB عابر عند جلب السجلات المعلقة لا يُسقِط الدورة؛ تُعاد المحاولة بعد دقيقة.
    let pending: Awaited<ReturnType<typeof listPendingContents>> = [];
    try {
      pending = await listPendingContents(25);
    } catch (err) {
      console.error("[advanceGenerations] تعذّر جلب السجلات المعلقة (خطأ عابر، ستُعاد المحاولة الدورة القادمة):", err);
    }
    let advanced = 0;
    let stillPending = 0;
    let done = 0;
    let failed = 0;

    for (const row of pending) {
      try {
        // أعد جلب السجل بصيغته الكاملة (advanceContent يتوقع شكل getContent).
        const full = await getContentById(row.id);
        if (!full) continue;
        const result = await advanceContent(full.userId, full);
        advanced++;
        if (result.status === "done") done++;
        else if (result.status === "failed") failed++;
        else stillPending++;
      } catch (err) {
        // خطأ في سجل واحد لا يوقف الباقي.
        console.error(`[advanceGenerations] فشل إكمال السجل ${row.id}:`, err);
      }
    }

    // ===== الخطوة 1.5: إعادة محاولة التصاميم الفاشلة تلقائياً (نفس السجل، بلا خصم) =====
    // تلتقط التصاميم التي أصبحت failed (مثلاً علقت في طابور fal.ai أو رفضها المحرّك
    // مؤقتاً) وتعيد إرسالها على نفس السجل دون إنشاء سجل جديد ودون خصم رصيد إضافي.
    // الحد: محاولتان تلقائيتان (falRetries < 2)، بعدها يبقى failed ويظهر الزر اليدوي.
    // نافذة العمر 24 ساعة لتجنّب إحياء تصاميم قديمة قد تكون مراجعها مفقودة.
    let retried = 0;
    let retryFailedCount = 0;
    try {
      const retryable = await listRetryableFailedContents(2, 24, 5);
      for (const c of retryable) {
        try {
          const ok = await retryFailedContent(c);
          if (ok) retried++;
          else retryFailedCount++;
        } catch (err) {
          retryFailedCount++;
          console.error(`[advanceGenerations] فشل إعادة محاولة السجل الفاشل ${c.id}:`, err);
        }
      }
    } catch (err) {
      console.error("[advanceGenerations] تعذّر جلب التصاميم الفاشلة لإعادة المحاولة:", err);
    }

    // ===== الخطوة 1.6: استرداد مركزي للسجلّات الفاشلة نهائياً (شبكة أمان) =====
    // أي سجل بلغ falRetries=الحد وبقي failed دون استرداد (chargeKind != none) يُسترَد هنا.
    // idempotent بالكامل عبر حجز refundedAt الذرّي داخل refundContentIfCharged.
    let finalRefunded = 0;
    try {
      finalRefunded = await refundFinalFailedContents(2, 20);
    } catch (err) {
      console.error("[advanceGenerations] تعذّر الاسترداد المركزي للفاشل نهائياً:", err);
    }

    // ===== الخطوة 1.7: إصلاح تلقائي لمسارات /manus-storage/ القديمة (شبكة أمان) =====
    // تكتشف أي سجل خُزِّن بالمسار القديم (قد تكتبه بيئة مشاركة قديمة في قاعدة TiDB)
    // وتعيد جلب صورته من fal.ai ورفعها إلى R2 وتصحيح المسار. idempotent ومعزولة.
    let manusRepaired = 0;
    try {
      manusRepaired = await repairManusStorageContents(10);
    } catch (err) {
      console.error("[advanceGenerations] تعذّر إصلاح مسارات manus-storage:", err);
    }
    // ===== الخطوة 2: إشعارات الاكتمال عبر Web Push =====
    // طبقة أمان: حدّ أقصى 5 إشعارات/دورة + سجلّات آخر 30 دقيقة فقط، لمنع أي فيضان إشعارات.
    // الإشعار يصل لجهاز المستخدم مباشرةً (مثل التطبيقات) حتى لو كان الموقع مغلقاً.
    const awaiting = await listContentsAwaitingNotify(5, 30);
    let notified = 0;
    for (const item of awaiting) {
      try {
        const payload =
          item.status === "done"
            ? {
                title: "تصميمك جاهز",
                body: `اكتمل توليد ${typeLabel(item.type)} لمنصة ${platformLabel(
                  item.platform,
                )}. افتح الاستوديو لعرضه وتنزيله.`,
                url: "/app/studio",
                tag: `content-${item.contentId}`,
              }
            : {
                title: "تعذّر إكمال التصميم",
                body: `لم يكتمل توليد ${typeLabel(item.type)} لمنصة ${platformLabel(
                  item.platform,
                )}.${item.refundedAt ? " وتمّ استرداد ما خُصِم تلقائياً." : ""} يمكنك إعادة المحاولة من الاستوديو.`,
                url: "/app/studio",
                tag: `content-${item.contentId}`,
              };
        // إرسال Push لكل أجهزة هذا المستخدم تحديداً (لا للمالك).
        const delivered = await sendPushToUser(item.userId, payload);
        // علّم السجل بأن الإشعار عولج (حتى لو لم يوجد جهاز مشترك نتجنّب الحلقة اللانهائية).
        await markContentNotified(item.contentId);
        if (delivered > 0) notified++;
      } catch (err) {
        console.error(`[advanceGenerations] فشل إشعار السجل ${item.contentId}:`, err);
      }
    }

    // ===== الخطوة 3: دفع منشورات النشر/الجدولة المعلّقة إلى Zernio =====
    // تلتقط المنشورات بحالة queued التي لم تُدفع فوراً (مثلاً فشل النداء الفوري
    // أو أُنشئت أثناء انقطاع مؤقت). القفل الذرّي داخل dispatchPostToZernio يمنع الازدواج.
    let postsDispatched = 0;
    let postsFailed = 0;
    if (isZernioConfigured()) {
      const duePosts = await listDuePostsForDispatch(10);
      for (const p of duePosts) {
        try {
          await dispatchPostToZernio(p.id);
          postsDispatched++;
        } catch (err) {
          // الفشل مسجّل داخل dispatchPostToZernio (status=failed)؛ لا نوقف الباقي.
          postsFailed++;
          console.error(`[advanceGenerations] فشل دفع المنشور ${p.id}:`, err);
        }
      }
    }

  return {
    ok: true,
    pendingScanned: pending.length,
    staleFailed,
    retried,
    retryFailedCount,
    finalRefunded,
    manusRepaired,
    advanced,
    done,
    failed,
    stillPending,
    notified,
    postsDispatched,
    postsFailed,
    timestamp: new Date().toISOString(),
  };
}

export async function advanceGenerationsHandler(req: Request, res: Response) {
  try {
    const user = await sdk.authenticateRequest(req);
    if (!user.isCron || !user.taskUid) {
      return res.status(403).json({ error: "cron-only" });
    }
    const result = await runAdvanceGenerations();
    return res.json(result);
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    const stack = err instanceof Error ? err.stack : undefined;
    return res.status(500).json({
      error,
      stack,
      context: { url: req.originalUrl, taskUid: (req.body as { taskUid?: string })?.taskUid },
      timestamp: new Date().toISOString(),
    });
  }
}
