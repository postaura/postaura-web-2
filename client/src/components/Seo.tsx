import { Helmet } from "react-helmet-async";
import { siteName, siteDescription, getOgImage, canonical } from "@/lib/site";
import { useI18n } from "@/contexts/I18nContext";

interface SeoProps {
  /** عنوان الصفحة (يُلحق به اسم الموقع تلقائياً ما لم يكن هو الرئيسية). */
  title: string;
  /** وصف الصفحة لمحركات البحث. */
  description?: string;
  /** المسار النسبي للصفحة لبناء رابط canonical وروابط hreflang. */
  path?: string;
  /** نوع Open Graph (website افتراضياً). */
  type?: "website" | "article";
  /** صورة المشاركة الاجتماعية. */
  image?: string;
  /** منع الفهرسة (للصفحات الخاصة/لوحة التحكم). */
  noindex?: boolean;
  /** بيانات JSON-LD منظّمة (كائن واحد أو مصفوفة). */
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

// خريطة لغة الواجهة إلى رمز og:locale القياسي.
const OG_LOCALE: Record<string, string> = {
  ar: "ar_AR",
  en: "en_US",
};

/**
 * مكوّن SEO موحّد وثنائي اللغة: يضبط العنوان والوصف وcanonical ووسوم Open Graph
 * وTwitter، إضافةً إلى روابط hreflang (ar/en/x-default) وlang الصفحة وبيانات
 * JSON-LD المنظّمة. يُبنى فوق react-helmet-async ويتبع اللغة الحالية للواجهة.
 *
 * ملاحظة معمارية: روابط hreflang تشير إلى نفس الـ URL (canonical) لأن الموقع
 * أحادي الـ URL ومتعدد اللغات عبر تبديل العميل (localStorage)، فنُعلِم محركات
 * البحث أن الصفحة متاحة بالعربية والإنجليزية على نفس العنوان. هذا أنسب نمط
 * متاح دون مسارات لغة منفصلة، ويمنع اعتبار النسخ محتوى مكرراً.
 */
export default function Seo({
  title,
  description,
  path = "/",
  type = "website",
  image,
  noindex = false,
  jsonLd,
}: SeoProps) {
  const { lang } = useI18n();
  const SITE_NAME = siteName(lang);
  const metaDescription = description ?? siteDescription(lang);
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
  const url = canonical(path);
  const ogImage = image ?? getOgImage();
  const locale = OG_LOCALE[lang] ?? OG_LOCALE.ar;
  const altLocale = lang === "ar" ? OG_LOCALE.en : OG_LOCALE.ar;
  const htmlLang = lang === "en" ? "en" : "ar";
  const htmlDir = lang === "en" ? "ltr" : "rtl";

  // حقن inLanguage في كتل JSON-LD التي لا تحدّده، لتعكس لغة الواجهة الحالية.
  const rawBlocks = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];
  const blocks = rawBlocks.map((b) =>
    b && typeof b === "object" && !("inLanguage" in b) && !("@graph" in b)
      ? { ...b, inLanguage: htmlLang }
      : b,
  );

  return (
    <Helmet htmlAttributes={{ lang: htmlLang, dir: htmlDir }}>
      <title>{fullTitle}</title>
      <meta name="title" content={fullTitle} />
      <meta name="description" content={metaDescription} />
      {noindex ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : (
        <meta name="robots" content="index, follow, max-image-preview:large" />
      )}
      <link rel="canonical" href={url} />

      {/* hreflang: نُعلن توفّر الصفحة بالعربية والإنجليزية على نفس العنوان */}
      <link rel="alternate" hrefLang="ar" href={url} />
      <link rel="alternate" hrefLang="en" href={url} />
      <link rel="alternate" hrefLang="x-default" href={url} />

      {/* Open Graph */}
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content={locale} />
      <meta property="og:locale:alternate" content={altLocale} />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={metaDescription} />
      <meta property="og:image" content={ogImage} />

      {/* Twitter / X */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={metaDescription} />
      <meta name="twitter:image" content={ogImage} />

      {blocks.map((block, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(block)}
        </script>
      ))}
    </Helmet>
  );
}
