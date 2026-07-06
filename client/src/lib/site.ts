// =============================================================================
// معلومات الموقع المركزية المستخدمة في وسوم SEO وبيانات JSON-LD.
//
// التصميم هنا «مقاوم للمستقبل»:
//   • النطاق يُحتسب تلقائياً من نطاق الموقع الفعلي وقت التشغيل.
//   • اسم العلامة موحّد عالمياً: "Postaura" في اللغتين.
// =============================================================================

// -----------------------------------------------------------------------------
// اسم العلامة لكل لغة: نقطة التحكّم الوحيدة. غيّره هنا متى استقر القرار النهائي.
// يجب أن يطابق مفتاح الترجمة "brand.name" في client/src/lib/i18n/base.ts.
// -----------------------------------------------------------------------------
export const BRAND_NAME_AR = "Postaura";
export const BRAND_NAME_EN = "Postaura";

/** اسم العلامة حسب اللغة (افتراضي: العربية). */
export function siteName(lang?: string): string {
  return lang === "en" ? BRAND_NAME_EN : BRAND_NAME_AR;
}

// متوافق مع الاسم القديم؛ يُبقي العربية كقيمة افتراضية للاستخدامات غير اللغوية.
export const BRAND_NAME = BRAND_NAME_AR;
export const BRAND_SHORT_NAME = BRAND_NAME_AR;
export const SITE_NAME = BRAND_NAME_AR;

// -----------------------------------------------------------------------------
// البريد الرسمي للتواصل: نقطة التحكّم الوحيدة. يُعرض في الفوتر والأسئلة الشائعة
// وصفحة التواصل، ويُستخدم كعنوان "رد إلى"/توقيع في رسائل النظام.
// -----------------------------------------------------------------------------
export const CONTACT_EMAIL = "info@postaura.ai";
/** رابط mailto جاهز للاستخدام في الواجهة. */
export const CONTACT_MAILTO = `mailto:${CONTACT_EMAIL}`;

// -----------------------------------------------------------------------------
// روابط حسابات التواصل الرسمية: نقطة التحكّم الوحيدة لإشارة الكيان (sameAs) في
// بيانات Organization المنظّمة (E-E-A-T). أضِف الروابط الجديدة هنا فقط عند تفعيل
// الحسابات (تيك توك/تويتر…)، فتُلتقط تلقائياً في كل مواضع Schema.
// تُدرج فقط الروابط غير الفارغة لتفادي إشارات كيان مكسورة.
// -----------------------------------------------------------------------------
export const SOCIAL_LINKS = {
  instagram: "https://www.instagram.com/postaura.ai",
  tiktok: "https://www.tiktok.com/@postaura.ai",
  twitter: "https://x.com/postauraai",
} as const;

/** قائمة روابط التواصل الفعّالة فقط (غير الفارغة) لاستخدامها في sameAs. */
export function socialProfiles(): string[] {
  return Object.values(SOCIAL_LINKS).filter((v) => typeof v === "string" && v.length > 0);
}

// -----------------------------------------------------------------------------
// النطاق: احتياطي ثابت يُستخدم فقط أثناء التصيير خارج المتصفح (SSR/البناء)
// أو إن تعذّر قراءة الأصل. في المتصفح نعتمد دائماً على window.location.origin.
// -----------------------------------------------------------------------------
const FALLBACK_ORIGIN = "https://postaura.ai";

/** يعيد أصل الموقع الحالي (origin) ديناميكياً، مع احتياطي آمن. */
export function getOrigin(): string {
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin.replace(/\/$/, "");
  }
  return FALLBACK_ORIGIN;
}

// متوافق مع الاسم القديم؛ القيمة تُحسب وقت الاستدعاء لا وقت الاستيراد.
export function getSiteUrl(): string {
  return getOrigin();
}

// -----------------------------------------------------------------------------
// الوصف الافتراضي للموقع، ثنائي اللغة (يُستخدم كاحتياطي عند غياب وصف الصفحة).
// -----------------------------------------------------------------------------
export const SITE_DESCRIPTION_AR =
  `${BRAND_NAME_AR} منصة ذكاء اصطناعي تحوّل فكرتك إلى تصاميم ومحتوى وإعلانات احترافية لإنستقرام وتيك توك وسناب شات وغيرها في ثوانٍ، بعقول إبداعية تناسب نشاطك التجاري وبلا خبرة تصميم.`;

export const SITE_DESCRIPTION_EN =
  `${BRAND_NAME_EN} is an AI platform that turns your idea into professional designs, content and ads for Instagram, TikTok, Snapchat and more in seconds — with creative minds tailored to your business and no design experience required.`;

/** وصف الموقع حسب اللغة (افتراضي: العربية). */
export function siteDescription(lang?: string): string {
  return lang === "en" ? SITE_DESCRIPTION_EN : SITE_DESCRIPTION_AR;
}

// متوافق مع الاسم القديم (العربية كقيمة افتراضية).
export const SITE_DESCRIPTION = SITE_DESCRIPTION_AR;

// مسار صورة المشاركة الاجتماعية النسبي (يُبنى رابطها المطلق ديناميكياً).
const OG_IMAGE_PATH = "/og-image.png";

/** يبني رابط صورة OG المطلق من الأصل الحالي. */
export function getOgImage(): string {
  return `${getOrigin()}${OG_IMAGE_PATH}`;
}

/** بناء رابط canonical مطلق من مسار نسبي اعتماداً على الأصل الحالي. */
export function canonical(path = "/"): string {
  if (!path.startsWith("/")) path = `/${path}`;
  const origin = getOrigin();
  return `${origin}${path === "/" ? "/" : path.replace(/\/$/, "")}`;
}
