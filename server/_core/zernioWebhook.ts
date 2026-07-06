/**
 * معالج Webhook لإشعارات Zernio (النشر والجدولة وحالة الحسابات).
 *
 * يتلقّى الأحداث: post.scheduled / post.published / post.failed / post.partial /
 * account.connected / account.disconnected — ويحدّث حالة المنشور المقابل عندنا
 * (حسب zernioPostId) مع نتائج كل منصة (رابط النشر أو سبب الفشل).
 *
 * الأمان: نتحقّق من توقيع HMAC-SHA256 على الجسم الخام عبر ترويسة
 * `x-zernio-signature` مقابل السر المشترك. لذلك يُسجَّل هذا المسار بـ
 * express.raw (وليس express.json) ليصل الجسم خاماً دون تحليل.
 */
import type { Request, Response } from "express";
import {
  verifyWebhookSignature,
  ZERNIO_PLATFORM_REVERSE,
  type ZernioWebhookEvent,
  type ZernioPlatformResult,
} from "./zernio";
import { ENV } from "./env";
import {
  applyWebhookToPost,
  getScheduledPostByZernioId,
  markSocialConnectionStatus,
} from "../db";

/** تطبيع نتائج المنصات إلى الشكل المخزّن عندنا. */
function normalizePlatformResults(
  platforms: ZernioPlatformResult[] | undefined,
): Array<{ platform: string; status: string; url?: string; error?: string }> {
  if (!Array.isArray(platforms)) return [];
  return platforms.map((p) => {
    const designer = ZERNIO_PLATFORM_REVERSE[p.platform] ?? p.platform;
    const url = p.publishedUrl ?? p.url;
    const out: { platform: string; status: string; url?: string; error?: string } = {
      platform: designer,
      status: (p.status ?? "pending").toLowerCase(),
    };
    if (url) out.url = url;
    if (p.error) out.error = p.error;
    return out;
  });
}

/** اشتقاق الحالة العامة عندنا من حدث Zernio. */
function mapEventToStatus(
  event: string,
  results: Array<{ status: string }>,
): "scheduled" | "posted" | "partial" | "failed" | null {
  switch (event) {
    case "post.scheduled":
      return "scheduled";
    case "post.published":
      return "posted";
    case "post.failed":
      return "failed";
    case "post.partial":
      return "partial";
    default:
      break;
  }
  // احتياط: استنتاج من النتائج إن كان الحدث غير معروف
  if (results.length > 0) {
    const ok = results.filter((r) => r.status === "published").length;
    if (ok === results.length) return "posted";
    if (ok === 0) return "failed";
    return "partial";
  }
  return null;
}

export async function zernioWebhookHandler(req: Request, res: Response): Promise<void> {
  try {
    // الجسم الخام (Buffer) من express.raw
    const raw: string = Buffer.isBuffer(req.body)
      ? req.body.toString("utf8")
      : typeof req.body === "string"
        ? req.body
        : JSON.stringify(req.body ?? {});

    const signature =
      (req.headers["x-zernio-signature"] as string | undefined) ??
      (req.headers["x-webhook-signature"] as string | undefined);

    const secret = ENV.zernioWebhookSecret;
    if (!verifyWebhookSignature(raw, signature, secret)) {
      res.status(401).json({ ok: false, reason: "invalid_signature" });
      return;
    }

    let payload: ZernioWebhookEvent;
    try {
      payload = JSON.parse(raw) as ZernioWebhookEvent;
    } catch {
      res.status(400).json({ ok: false, reason: "invalid_json" });
      return;
    }

    const event = payload.event ?? "";

    // ===== أحداث الحسابات =====
    if (event.startsWith("account.")) {
      const acc = payload.account;
      if (acc?.platform) {
        const designer = ZERNIO_PLATFORM_REVERSE[acc.platform] ?? acc.platform;
        const connected = event === "account.connected";
        try {
          await markSocialConnectionStatus(designer, connected ? "connected" : "disconnected");
        } catch {
          // لا نفشل الإشعار إن تعذّر التحديث
        }
      }
      res.status(200).json({ ok: true });
      return;
    }

    // ===== أحداث المنشورات =====
    if (event.startsWith("post.")) {
      const post = payload.post;
      const zid = post?.id ?? post?._id;
      if (!zid) {
        res.status(200).json({ ok: true, reason: "missing_post_id" });
        return;
      }
      const existing = await getScheduledPostByZernioId(String(zid));
      if (!existing) {
        // قد يكون منشوراً لم يُنشأ عبرنا — نتجاهله بهدوء
        res.status(200).json({ ok: true, reason: "post_not_found" });
        return;
      }

      const results = normalizePlatformResults(post?.platforms);
      const status = mapEventToStatus(event, results);
      if (!status) {
        res.status(200).json({ ok: true, reason: "unhandled_event" });
        return;
      }

      const failed = results.filter((r) => r.status === "failed");
      const errorMessage =
        status === "failed" || status === "partial"
          ? failed.map((f) => `${f.platform}: ${f.error ?? "failed"}`).join(" · ") || null
          : null;
      const postedAt =
        status === "posted" || status === "partial"
          ? post?.publishedAt
            ? new Date(post.publishedAt)
            : new Date()
          : null;

      await applyWebhookToPost(String(zid), {
        status,
        platformResults: results.length > 0 ? JSON.stringify(results) : null,
        errorMessage,
        postedAt,
      });

      res.status(200).json({ ok: true });
      return;
    }

    res.status(200).json({ ok: true, reason: "ignored_event" });
  } catch (err) {
    res.status(500).json({ ok: false, error: (err as Error).message });
  }
}
