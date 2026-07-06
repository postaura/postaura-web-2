import webpush from "web-push";
import { listPushSubscriptionsForUser, deletePushSubscription, listAllPushSubscriptions } from "../db";

/**
 * مساعد Web Push — يرسل إشعارات حقيقية تصل للهاتف/سطح المكتب مثل التطبيقات،
 * حتى لو كان الموقع مغلقاً، عبر معيار Web Push القياسي (مجاني، بلا خدمة خارجية).
 *
 * يتطلب مفاتيح VAPID المحقونة من البيئة:
 *   VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY
 */

let _configured = false;

function ensureConfigured(): boolean {
  if (_configured) return true;
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) {
    console.warn("[webpush] مفاتيح VAPID غير مهيّأة — تخطّي الإرسال.");
    return false;
  }
  const subject = process.env.VAPID_SUBJECT || "mailto:noreply@almosaem.app";
  webpush.setVapidDetails(subject, publicKey, privateKey);
  _configured = true;
  return true;
}

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
  tag?: string;
};

/**
 * بثّ إشعار لكل الأجهزة المشتركة (إعلان جماعي من لوحة التحكم).
 * يعيد { sent, failed }.
 */
export async function sendPushToAll(payload: PushPayload): Promise<{ sent: number; failed: number }> {
  if (!ensureConfigured()) return { sent: 0, failed: 0 };
  const subs = await listAllPushSubscriptions();
  if (!subs.length) return { sent: 0, failed: 0 };
  const body = JSON.stringify(payload);
  let sent = 0;
  let failed = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          body,
        );
        sent++;
      } catch (err: unknown) {
        failed++;
        const statusCode = (err as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await deletePushSubscription(s.endpoint);
        }
      }
    }),
  );
  return { sent, failed };
}

/**
 * إرسال إشعار Push لكل أجهزة مستخدم معيّن. يعيد عدد الأجهزة التي وصلها الإشعار.
 */
export async function sendPushToUser(userId: number, payload: PushPayload): Promise<number> {
  if (!ensureConfigured()) return 0;
  const subs = await listPushSubscriptionsForUser(userId);
  if (!subs.length) return 0;

  const body = JSON.stringify(payload);
  let delivered = 0;

  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: s.endpoint,
            keys: { p256dh: s.p256dh, auth: s.auth },
          },
          body,
        );
        delivered++;
      } catch (err: unknown) {
        const statusCode = (err as { statusCode?: number })?.statusCode;
        // اشتراك منتهٍ/ملغى → احذفه حتى لا نعيد المحاولة عليه.
        if (statusCode === 404 || statusCode === 410) {
          await deletePushSubscription(s.endpoint);
        } else {
          console.error(`[webpush] فشل الإرسال للاشتراك ${s.id}:`, err);
        }
      }
    }),
  );

  return delivered;
}
