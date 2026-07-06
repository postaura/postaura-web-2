// ============================================================
// توافق منصات النشر مع قياس (نسبة أبعاد) الصورة المولّدة
// ============================================================
// الهدف: عند النشر/الجدولة، عرض منصات النشر المتوافقة مع قياس الصورة فقط
// قابلة للاختيار (عدة معاً)، وإظهار غير المتوافقة معطّلة مع تلميح تعليمي.
//
// المنطق معزول هنا (shared) ليُستخدم في الواجهة (PublishPanel) والخادم (social.ts)
// بنفس المصدر الواحد للحقيقة، دون أي مساس بمحرك البرومبت أو منطق التوليد.

import { PLATS } from "./promptEngine";

/** أقياس الصورة الممكنة (تطابق SubmitFalImageInput["imageSize"] المستعملة في الخادم). */
export type ImageSize = "portrait_16_9" | "landscape_16_9" | "portrait_4_5";

/** منصات النشر المدعومة (تطابق SUPPORTED_PLATFORMS في social.ts). */
export const PUBLISH_PLATFORMS = [
  "instagram",
  "tiktok",
  "twitter",
  "facebook",
  "linkedin",
] as const;

export type PublishPlatform = (typeof PUBLISH_PLATFORMS)[number];

/**
 * خريطة التوافق: لكل قياس صورة، قائمة منصات النشر التي يناسبها هذا القياس فعلياً.
 * (معتمدة من المستخدمة)
 * - portrait_16_9 (عمودي 9:16 — ستوري/ريلز/تيك توك/سناب):
 *     instagram, tiktok
 * - landscape_16_9 (أفقي 16:9 / 1.91:1 — تويتر/فيسبوك/لينكدإن):
 *     twitter, facebook, linkedin
 * - portrait_4_5 (عمودي 4:5 — منشور إنستقرام/فيسبوك/تيك توك):
 *     instagram, facebook, tiktok
 */
export const PLATFORM_COMPAT: Record<ImageSize, PublishPlatform[]> = {
  portrait_16_9: ["instagram", "tiktok"],
  landscape_16_9: ["twitter", "facebook", "linkedin"],
  portrait_4_5: ["instagram", "facebook", "tiktok"],
};

// ============================================================
// أشكال النشر (Post Formats) لكل منصة نشر
// ============================================================
// الفرق بين "ستوري" و"منشور" ليس في قياس الصورة (قد يكون نفسه 9:16)
// بل في وجهة النشر داخل التطبيق. لذا يختار العميل الشكل في لوحة النشر.
// كل شكل قد يكون مفعّلاً الآن (صورة) أو "قريباً" (يحتاج فيديو غير مدعوم بعد).

export type PostFormatId = "post" | "story" | "reel" | "video" | "carousel";

export interface PostFormatOption {
  /** معرّف الشكل */
  id: PostFormatId;
  /** هل الشكل متاح الآن؟ (false = "قريباً"، يحتاج توليد فيديو) */
  enabled: boolean;
}

/**
 * أشكال النشر المتاحة لكل منصة نشر.
 * - المنصات التي لها وجهة واحدة فقط تظهر بشكل واحد (لا يحتاج العميل اختياراً متعدداً).
 * - reel/video معطّلة الآن ("قريباً") لأن المنتج يولّد صوراً فقط.
 */
export const POST_FORMATS: Record<PublishPlatform, PostFormatOption[]> = {
  instagram: [
    { id: "post", enabled: true },
    { id: "carousel", enabled: true }, // منشور متعدّد الصور (يظهر لأنواع الكاروسيل/الترويجي فقط)
    { id: "story", enabled: true },
    { id: "reel", enabled: false }, // قريباً (فيديو)
  ],
  tiktok: [
    { id: "post", enabled: true }, // منشور صورة (Photo Mode) — متاح
    { id: "carousel", enabled: true }, // منشور صور متعدّد (Photo Mode)
    { id: "video", enabled: false }, // قريباً (فيديو)
  ],
  twitter: [{ id: "post", enabled: true }],
  facebook: [{ id: "post", enabled: true }],
  linkedin: [{ id: "post", enabled: true }],
};

// ============================================================
// عرض الأشكال في الواجهة (Display) — تظهر دائماً مع حالة كل شكل
// ============================================================
// المطلوب: عند اختيار إنستقرام تظهر الأشكال الثلاثة (منشور/ستوري/ريلز) دائماً،
// ويُفعَّل منها ما يناسب قياس الصورة الحالي فقط، والباقي يظهر مطفأً مع سبب.
// وعند تيك توك يظهر (منشور مفعّل + فيديو «قريباً» مطفأ).
// هذا منطق عرض بحت؛ الحماية الفعلية للنشر تبقى في الخادم عبر isPostFormatCompatible.

/** سبب إطفاء شكل النشر في الواجهة. */
export type FormatDisableReason = null | "soon" | "size";

export interface PostFormatDisplay {
  /** معرّف الشكل */
  id: PostFormatId;
  /** هل الشكل قابل للاختيار الآن (مفعّل + متوافق مع المقاس الحالي)؟ */
  selectable: boolean;
  /** سبب الإطفاء إن وُجد: "soon" = قريباً (فيديو)، "size" = لا يناسب المقاس الحالي. */
  reason: FormatDisableReason;
}

/**
 * الأشكال التي تُعرض في الواجهة لمنصة معيّنة (تظهر دائماً)، مع حالة كل شكل:
 * - selectable=true: مفعّل ومتوافق مع المقاس الحالي → قابل للنقر والنشر.
 * - reason="soon": شكل فيديو غير مدعوم بعد (ريلز/فيديو) → مطفأ دائماً.
 * - reason="size": شكل مدعوم لكنه لا يناسب المقاس الحالي (مثل ستوري لصورة 4:5) → مطفأ.
 */
export function getDisplayPostFormats(
  platform: string,
  contentType?: string | null,
  imageSize?: ImageSize | null,
): PostFormatDisplay[] {
  const opts = POST_FORMATS[platform as PublishPlatform] ?? [];
  return formatsForContentType(opts, contentType).map((o) => {
    if (!o.enabled) {
      // شكل فيديو غير مدعوم بعد — يظهر «قريباً» مطفأ في كل الأحوال.
      return { id: o.id, selectable: false, reason: "soon" as const };
    }
    const sizeOk = isPostFormatCompatible(o.id, imageSize, platform);
    return {
      id: o.id,
      selectable: sizeOk,
      reason: sizeOk ? null : ("size" as const),
    };
  });
}

/** هل ينبغي إظهار صف اختيار شكل النشر لهذه المنصة؟ (تظهر إن كان لها أكثر من شكل معروض) */
export function hasDisplayPostFormats(
  platform: string,
  contentType?: string | null,
  imageSize?: ImageSize | null,
): boolean {
  return getDisplayPostFormats(platform, contentType, imageSize).length > 1;
}

/**
 * هل نوع المحتوى يُنتج عدّة صور (كاروسيل)؟ فقط هذا النوع يدعم شكل الكاروسيل.
 */
export function isMultiImageContentType(contentType?: string | null): boolean {
  return contentType === "carousel";
}

/**
 * توافق شكل النشر مع قياس (نسبة) الصورة المولّدة.
 * هذا هو إصلاح "ظهور ستوري لصورة 4:5 والعكس": كل شكل لا يظهر/يُسمح به
 * إلا إذا كان قياس الصورة الفعلي يناسب وجهة عرضه داخل المنصة.
 *
 * - post     : خلاصة المنشور — يناسب العمودي 4:5.
 * - carousel : مثل المنشور (4:5).
 * - story    : ملء الشاشة 9:16 فقط.
 * - reel/video: فيديو عمودي 9:16 (معطّلة الآن، لكن نُبقي توافقها صحيحاً).
 */
export const FORMAT_COMPAT: Record<PostFormatId, ImageSize[]> = {
  post: ["portrait_4_5"],
  carousel: ["portrait_4_5"],
  story: ["portrait_16_9"],
  reel: ["portrait_16_9"],
  video: ["portrait_16_9"],
};

/**
 * تجاوزات توافق خاصة بكل منصة (تغلب FORMAT_COMPAT العام):
 * - تيك توك: يقبل الصور بمقاس 9:16 و4:5 كمنشور (Photo Mode).
 *   كلا القياسين متاحان كمنشور دائم في تيك توك.
 */
const PLATFORM_FORMAT_COMPAT: Partial<
  Record<PublishPlatform, Partial<Record<PostFormatId, ImageSize[]>>>
> = {
  tiktok: {
    post: ["portrait_16_9", "portrait_4_5"],
    carousel: ["portrait_16_9", "portrait_4_5"],
    video: ["portrait_16_9"],
  },
};

/**
 * هل شكل النشر متوافق مع قياس صورة معيّن؟ (إن لم يُمرّر القياس نعتبره متوافقاً للتوافق الرجعي)
 * يمكن تمرير المنصة لتطبيق توافق خاص بها (مثل تيك توك). */
export function isPostFormatCompatible(
  format: PostFormatId,
  imageSize?: ImageSize | null,
  platform?: string | null,
): boolean {
  if (!imageSize) return true;
  const override = platform
    ? PLATFORM_FORMAT_COMPAT[platform as PublishPlatform]?.[format]
    : undefined;
  const allowed = override ?? FORMAT_COMPAT[format] ?? [];
  return allowed.includes(imageSize);
}

/**
 * تصفية شكل الكاروسيل حسب نوع المحتوى:
 * - لأنواع متعددة الصور (كاروسيل): يُعرض شكل الكاروسيل.
 * - لغيرها (صورة مفردة): يُحذف شكل الكاروسيل (لا معنى له بصورة واحدة).
 */
function formatsForContentType(
  opts: PostFormatOption[],
  contentType?: string | null,
): PostFormatOption[] {
  if (isMultiImageContentType(contentType)) return opts;
  return opts.filter((o) => o.id !== "carousel");
}

/** أشكال النشر المفعّلة فقط (المتاحة للاختيار الآن) لمنصة معيّنة. */
export function getEnabledPostFormats(
  platform: string,
  contentType?: string | null,
  imageSize?: ImageSize | null,
): PostFormatId[] {
  const opts = POST_FORMATS[platform as PublishPlatform] ?? [];
  return formatsForContentType(opts, contentType)
    .filter((o) => o.enabled)
    .map((o) => o.id)
    .filter((id) => isPostFormatCompatible(id, imageSize, platform));
}

/** كل أشكال النشر (مفعّلة + قريباً) لمنصة معيّنة. */
export function getAllPostFormats(
  platform: string,
  contentType?: string | null,
  imageSize?: ImageSize | null,
): PostFormatOption[] {
  const opts = POST_FORMATS[platform as PublishPlatform] ?? [];
  return formatsForContentType(opts, contentType).filter((o) =>
    isPostFormatCompatible(o.id, imageSize, platform),
  );
}

/** الشكل الافتراضي لمنصة: للأنواع متعددة الصور يكون الكاروسيل هو الافتراضي. */
export function getDefaultPostFormat(
  platform: string,
  contentType?: string | null,
  imageSize?: ImageSize | null,
): PostFormatId | null {
  const enabled = getEnabledPostFormats(platform, contentType, imageSize);
  if (isMultiImageContentType(contentType) && enabled.includes("carousel")) {
    return "carousel";
  }
  return enabled[0] ?? null;
}

/** هل تدعم المنصة أكثر من شكل نشر مفعّل (تحتاج إظهار اختيار)؟ */
export function hasMultiplePostFormats(
  platform: string,
  contentType?: string | null,
  imageSize?: ImageSize | null,
): boolean {
  return getEnabledPostFormats(platform, contentType, imageSize).length > 1;
}

/**
 * استخراج قياس الصورة (ImageSize) من معرّف منصة التوليد (مثل "ig_story").
 * يطابق منطق imageSizeForPlatform في server/routers/content.ts اعتماداً على
 * نسبة الأبعاد المُعرّفة في PLATS داخل promptEngine.ts.
 *
 * - 9:16 أو 2:3 → portrait_16_9
 * - 16:9 أو 1.91 → landscape_16_9
 * - 4:5 → portrait_4_5
 * - غير ذلك → portrait_4_5 (قيمة آمنة افتراضية)
 */
export function getImageSizeFromGenerationPlatform(
  generationPlatformId: string | null | undefined,
): ImageSize {
  const plat = PLATS.find((p) => p.id === generationPlatformId);
  const ratio = plat?.ratio ?? "4:5";
  if (ratio.startsWith("9:16") || ratio.startsWith("2:3")) return "portrait_16_9";
  if (ratio.startsWith("16:9") || ratio.startsWith("1.91")) return "landscape_16_9";
  if (ratio.startsWith("4:5")) return "portrait_4_5";
  return "portrait_4_5";
}

/** قائمة منصات النشر المتوافقة مع قياس صورة معيّن. */
export function getCompatiblePublishPlatforms(imageSize: ImageSize): PublishPlatform[] {
  return PLATFORM_COMPAT[imageSize] ?? [];
}

/** هل منصة النشر متوافقة مع قياس صورة معيّن؟ */
export function isPlatformCompatible(
  publishPlatform: string,
  imageSize: ImageSize,
): boolean {
  return getCompatiblePublishPlatforms(imageSize).includes(
    publishPlatform as PublishPlatform,
  );
}

/**
 * تحقّق مباشر انطلاقاً من معرّف منصة التوليد:
 * هل منصة النشر متوافقة مع قياس الصورة الناتجة عن منصة التوليد؟
 */
export function isPlatformCompatibleForGeneration(
  publishPlatform: string,
  generationPlatformId: string | null | undefined,
): boolean {
  return isPlatformCompatible(
    publishPlatform,
    getImageSizeFromGenerationPlatform(generationPlatformId),
  );
}

/**
 * اقتراح منصات التوليد المناسبة لنشر منصة معيّنة (لاستخدامه في التلميح التعليمي).
 * يعيد قائمة معرّفات منصات التوليد (PLATS) التي قياسها يناسب منصة النشر.
 */
export function suggestedGenerationPlatformsFor(
  publishPlatform: string,
): string[] {
  const sizes = (Object.keys(PLATFORM_COMPAT) as ImageSize[]).filter((size) =>
    PLATFORM_COMPAT[size].includes(publishPlatform as PublishPlatform),
  );
  return PLATS.filter((p) =>
    sizes.includes(getImageSizeFromGenerationPlatform(p.id)),
  ).map((p) => p.id);
}

/**
 * تطبيع منصة التوليد وفق نوع المحتوى.
 * القاعدة: انستقرام لا يقبل الكاروسيل بقياس الستوري (9:16) — لذا عند
 * (نوع = carousel ومنصة = ig_story) نحوّلها تلقائياً إلى ig_post (4:5).
 * تُستخدم في الواجهة والخادم لضمان سلوك موحّد. لا تمسّ أي منطق إبداعي أو مسار محتوى.
 */
export function normalizeGenerationPlatform(
  contentType: string | null | undefined,
  generationPlatformId: string,
): string {
  if (contentType === "carousel" && generationPlatformId === "ig_story") {
    return "ig_post";
  }
  return generationPlatformId;
}
