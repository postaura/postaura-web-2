/**
 * منطق دفع منشور إلى Zernio (نشر فوري أو جدولة).
 *
 * يُستدعى من مكانين:
 * 1) راوتر social.publish — محاولة دفع فوري بعد إنشاء المنشور.
 * 2) Heartbeat (scheduledAdvance) — التقاط المنشورات queued التي لم تُدفع بعد.
 *
 * يضمن عدم الازدواج عبر قفل ذرّي (claimScheduledPost): ينقل الحالة
 * queued → posting قبل النداء الخارجي، فإن التقطه مستدعٍ آخر فشل القفل وتوقّف.
 */
import {
  getScheduledPostById,
  listSocialConnections,
  claimScheduledPost,
  updateScheduledPostStatus,
} from "../db";
import {
  createPost as zernioCreatePost,
  isZernioConfigured,
  type DesignerPlatform,
  ZernioError,
} from "./zernio";
import { ENV } from "./env";

export class DispatchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DispatchError";
  }
}

/**
 * يدفع منشوراً واحداً إلى Zernio.
 * @returns معرّف منشور Zernio عند النجاح.
 * @throws DispatchError/ZernioError عند الفشل (المستدعي يقرّر هل يُظهر الخطأ أم يتركه لـHeartbeat).
 */
export async function dispatchPostToZernio(postId: number): Promise<string> {
  if (!isZernioConfigured()) {
    throw new DispatchError("Zernio غير مهيّأ");
  }

  const post = await getScheduledPostById(postId);
  if (!post) throw new DispatchError("المنشور غير موجود");

  // لا نعيد دفع ما نُشر/قيد النشر بالفعل
  if (post.status === "posted") return post.zernioPostId ?? "";
  if (post.status === "posting") {
    throw new DispatchError("المنشور قيد الإرسال بالفعل");
  }

  // قفل ذرّي: من queued (أو scheduled) → posting. إن فشل، التقطه مستدعٍ آخر.
  const fromStatus = post.status === "scheduled" ? "scheduled" : "queued";
  const claimed = await claimScheduledPost(postId, fromStatus as "queued" | "scheduled");
  if (!claimed) {
    throw new DispatchError("المنشور قيد المعالجة من عملية أخرى");
  }

  try {
    // المنصات المطلوبة
    const platforms: DesignerPlatform[] = post.platforms
      ? (JSON.parse(post.platforms) as DesignerPlatform[])
      : [];
    if (platforms.length === 0) {
      throw new DispatchError("لا توجد منصات محددة للنشر");
    }

    // جلب حسابات Zernio المربوطة لهذا المستخدم/العلامة
    const connections = await listSocialConnections(post.userId, post.businessId ?? null);
    const accountByPlatform = new Map(
      connections
        .filter((c) => c.status === "connected" && c.zernioAccountId)
        .map((c) => [c.platform, c.zernioAccountId as string]),
    );

    // نحوّل المسارات النسبية (/r2-storage/...) لروابط عامة كاملة يقبلها Zernio.
    const toAbsoluteUrl = (url: string): string => {
      if (url.startsWith("http://") || url.startsWith("https://")) return url;
      const base = (ENV.appUrl || "").replace(/\/$/, "");
      if (!base) throw new DispatchError("APP_URL غير محدد — لا يمكن بناء رابط مطلق للوسائط");
      return `${base}${url.startsWith("/") ? url : `/${url}`}`;
    };

    let mediaUrls: string[] = [];
    if (post.mediaUrls) {
      try {
        const parsed = JSON.parse(post.mediaUrls);
        if (Array.isArray(parsed)) {
          mediaUrls = parsed
            .filter((u): u is string => typeof u === "string" && u.length > 0)
            .map(toAbsoluteUrl);
        }
      } catch {
        // تجاهل JSON التالف وارجع لـ imageUrl أدناه.
      }
    }
    if (mediaUrls.length === 0 && post.imageUrl) {
      mediaUrls = [toAbsoluteUrl(post.imageUrl)];
    }
    if (mediaUrls.length === 0) {
      throw new DispatchError("لا توجد صورة مرتبطة بالمنشور");
    }

    // postFormats: {"instagram":["story"],"tiktok":["video"]} — نوع المنشور لكل منصة
    let postFormats: Record<string, string[]> = {};
    if (post.postFormats) {
      try { postFormats = JSON.parse(post.postFormats); } catch { /* تجاهل */ }
    }

    // قراءة أبعاد الصورة الأولى من header فقط (24 byte) — تُستدعى مرة واحدة وتُخزَّن
    let cachedDims: { w: number; h: number } | null | undefined = undefined;
    const getImageDims = async (): Promise<{ w: number; h: number } | null> => {
      if (cachedDims !== undefined) return cachedDims;
      const url = mediaUrls[0];
      if (!url) { cachedDims = null; return null; }
      try {
        const res = await fetch(url, { headers: { Range: "bytes=0-23" } });
        if (!res.ok) { cachedDims = null; return null; }
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length >= 24 && buf[0] === 0x89 && buf[1] === 0x50) {
          cachedDims = { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
          return cachedDims;
        }
      } catch { /* تجاهل — لا نعطّل النشر */ }
      cachedDims = null;
      return null;
    };

    // تحديد platformSpecificData لكل منصة
    const getPlatformSpecificData = async (p: DesignerPlatform): Promise<Record<string, unknown> | undefined> => {
      const fmt = (postFormats[p] ?? [])[0] ?? "post";

      if (p === "instagram") {
        if (fmt === "story") return { contentType: "story" };
        if (fmt === "reel" || fmt === "reels") return { contentType: "reels" };
        if (fmt === "carousel") return { contentType: "carousel" };
        // feed (post): الواجهة الآن ترسل الشكل صراحةً (post = منشور 4:5/1:1).
        // نحترم اختيار المستخدم ولا نحوّله. نكتفي بحارس أمان للحالات الشاذة
        // فقط عندما لا يُمرّر شكل صريح (fmt افتراضي) والصورة طويلة جداً (أطول من 9:16 تقريباً).
        const explicit = (postFormats[p] ?? []).length > 0;
        if (!explicit) {
          const dims = await getImageDims();
          if (dims && dims.h > 0 && dims.w / dims.h < 0.6) {
            return { contentType: "story" };
          }
        }
        return undefined;
      }

      if (p === "snapchat") {
        // Snapchat غير مدعوم للنشر حالياً — يُتجاهل في الـ targets
        return undefined;
      }

      if (p === "facebook") {
        if (fmt === "story") return { contentType: "story" };
        if (fmt === "reel") return { contentType: "reel" };
        return undefined;
      }

      // twitter, tiktok, linkedin — لا contentType على مستوى platformSpecificData
      return undefined;
    };

    // tiktokSettings (top-level في payload) — إعدادات TikTok الإلزامية
    const getTiktokSettings = (): Record<string, unknown> | undefined => {
      if (!platforms.includes("tiktok")) return undefined;
      const fmt = (postFormats["tiktok"] ?? [])[0] ?? "post";
      // TikTok في مشروعنا يُنشر صوراً حالياً (post/story = صورة مفردة، carousel = صور متعددة).
      // الفيديو (video) غير مدعوم بعد (قريباً).
      const isPhoto = fmt === "post" || fmt === "story" || fmt === "carousel" || fmt === "photo";
      const settings: Record<string, unknown> = {
        privacy_level: "PUBLIC_TO_EVERYONE",
        allow_comment: true,
        allow_duet: isPhoto ? false : true,
        allow_stitch: isPhoto ? false : true,
        auto_add_music: isPhoto ? true : false,
        video_made_with_ai: true,
        content_preview_confirmed: true,
        express_consent_given: true,
      };
      if (isPhoto) {
        settings.media_type = "photo";
      }
      return settings;
    };

    const targets: Array<{ platform: DesignerPlatform; accountId: string; platformSpecificData?: Record<string, unknown> }> = [];
    const missing: string[] = [];
    for (const p of platforms) {
      const accountId = accountByPlatform.get(p);
      if (!accountId) { missing.push(p); continue; }
      const psd = await getPlatformSpecificData(p);
      const target: { platform: DesignerPlatform; accountId: string; platformSpecificData?: Record<string, unknown> } = { platform: p, accountId };
      if (psd) target.platformSpecificData = psd;
      targets.push(target);
    }
    if (targets.length === 0) {
      throw new DispatchError(`لا توجد حسابات مربوطة للمنصات المطلوبة: ${missing.join(", ")}`);
    }

    const tiktokSettings = getTiktokSettings();

    const isScheduled = post.postType === "scheduled" && post.scheduledAt;
    const zPost = await zernioCreatePost({
      content: post.caption ?? "",
      mediaUrls,
      targets,
      tiktokSettings,
      publishNow: !isScheduled,
      scheduledForIso: isScheduled ? new Date(post.scheduledAt as Date).toISOString() : undefined,
    });

    // نجاح: نحدّث الحالة. المجدول يبقى "scheduled" (ينتظر موعده في Zernio)،
    // والفوري يصبح "posted".
    await updateScheduledPostStatus(postId, {
      status: isScheduled ? "scheduled" : "posted",
      zernioPostId: zPost._id ?? null,
      postedAt: isScheduled ? null : new Date(),
      errorMessage: null,
    });

    return zPost._id ?? "";
  } catch (e) {
    const msg =
      e instanceof ZernioError
        ? `Zernio: ${e.message}`
        : e instanceof Error
          ? e.message
          : String(e);
    await updateScheduledPostStatus(postId, {
      status: "failed",
      errorMessage: msg.slice(0, 500),
    });
    throw e;
  }
}
