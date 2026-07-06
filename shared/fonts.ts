/**
 * كتالوج خطوط الهوية — يضم مجموعتين:
 *   • خطوط عربية (script = "ar")  — مرتّبة بالأكثر استخداماً عربياً (Cairo أولاً).
 *   • خطوط لاتينية عالمية (script = "latin") — أشهر الخطوط المستخدمة عالمياً للإنجليزية.
 *
 * تُستخدم في:
 *  - الواجهة: قائمتان منسدلتان (خط العناوين / خط النصوص) في إعداد البراند والتسجيل.
 *    تُعرض مجموعة الخطوط المناسبة حسب لغة تصميم/واجهة المستخدم، مع تسمية ثنائية اللغة.
 *  - المحرك: حقل `desc` يصف طابع الخط (لا اسم الملف) ليفهمه نموذج توليد الصور،
 *    لأن النموذج لا يستورد ملف خط بل يحترم "الطابع الطباعي" (عريض/خفيف، هندسي/إنساني، serif/sans...).
 *
 * ملاحظة مهمة: معرّف الخط (id) فقط هو ما يُخزَّن في قاعدة البيانات.
 * أي تعديل على id لاحقاً يتطلب ترحيل بيانات.
 */

export type FontScript = "ar" | "latin";

export type FontItem = {
  /** المعرّف المخزّن في قاعدة البيانات (لا يتغيّر). */
  id: string;
  /** نوع الكتابة: عربي أو لاتيني. */
  script: FontScript;
  /** الاسم المعروض في القائمة المنسدلة (عربي). */
  labelAr: string;
  /** الاسم اللاتيني للخط (للعرض ولاسم الخط في عائلة CSS عند الحاجة). */
  labelEn: string;
  /** وصف الطابع الطباعي الذي يُحقن في البرومبت (إنجليزي، يفهمه نموذج الصور). */
  desc: string;
};

/**
 * الخطوط العربية — مرتّبة بالأكثر استخداماً عربياً (Cairo أولاً).
 */
export const ARABIC_FONTS: FontItem[] = [
  { id: "cairo", script: "ar", labelAr: "القاهرة (Cairo)", labelEn: "Cairo", desc: "a modern geometric Arabic sans-serif with even strokes and a clean contemporary feel" },
  { id: "tajawal", script: "ar", labelAr: "تجوال (Tajawal)", labelEn: "Tajawal", desc: "a clean humanist Arabic sans-serif, friendly and highly legible with soft terminals" },
  { id: "almarai", script: "ar", labelAr: "المراعي (Almarai)", labelEn: "Almarai", desc: "a simple rounded Arabic sans-serif, neutral, soft and very readable for body text" },
  { id: "changa", script: "ar", labelAr: "تشانجا (Changa)", labelEn: "Changa", desc: "a strong condensed Arabic display sans-serif with bold confident headlines energy" },
  { id: "elmessiri", script: "ar", labelAr: "المسيري (El Messiri)", labelEn: "El Messiri", desc: "an elegant modern Arabic typeface blending Kufi structure with smooth curves, refined for headlines" },
  { id: "reemkufi", script: "ar", labelAr: "ريم كوفي (Reem Kufi)", labelEn: "Reem Kufi", desc: "a geometric Kufic Arabic display typeface, angular, decorative and premium for bold headlines" },
  { id: "amiri", script: "ar", labelAr: "أميري (Amiri)", labelEn: "Amiri", desc: "a classical Naskh Arabic serif typeface, traditional, calligraphic and elegant" },
  { id: "arefruqaa", script: "ar", labelAr: "عارف رقعة (Aref Ruqaa)", labelEn: "Aref Ruqaa", desc: "a traditional Ruqaa Arabic calligraphy style, ornate and authentic with handwritten character" },
  { id: "lateef", script: "ar", labelAr: "لطيف (Lateef)", labelEn: "Lateef", desc: "a fluid extended Naskh Arabic typeface, calm and readable with a gentle classical tone" },
  { id: "markazi", script: "ar", labelAr: "مركزي (Markazi Text)", labelEn: "Markazi Text", desc: "a contemporary Arabic text serif rooted in Naskh, warm and literary, great for elegant body text" },
];

/**
 * الخطوط اللاتينية العالمية — أشهر الخطوط المستخدمة عالمياً للإنجليزية،
 * مرتّبة بالأكثر شيوعاً وعملية في الهوية والتسويق.
 */
export const LATIN_FONTS: FontItem[] = [
  { id: "helvetica", script: "latin", labelAr: "هلفتيكا (Helvetica)", labelEn: "Helvetica", desc: "a neutral Swiss neo-grotesque sans-serif with even strokes, tight spacing and a timeless professional feel" },
  { id: "futura", script: "latin", labelAr: "فيوتورا (Futura)", labelEn: "Futura", desc: "a geometric sans-serif built on perfect circles and triangles, sharp apexes, modernist and confident" },
  { id: "gotham", script: "latin", labelAr: "جوثام (Gotham)", labelEn: "Gotham", desc: "a broad geometric sans-serif inspired by American signage, structured, masculine and trustworthy" },
  { id: "sanfrancisco", script: "latin", labelAr: "سان فرانسيسكو (San Francisco)", labelEn: "San Francisco", desc: "a clean modern neutral sans-serif optimized for screens with subtle humanist details, crisp and contemporary" },
  { id: "productsans", script: "latin", labelAr: "برودكت سانس (Product Sans)", labelEn: "Product Sans", desc: "a friendly geometric sans-serif with circular letterforms and a playful approachable yet clean tech feel" },
  { id: "circular", script: "latin", labelAr: "سيركولار (Circular)", labelEn: "Circular", desc: "a geometric sans-serif with near-perfect circular bowls, warm, modern and minimal for premium branding" },
  { id: "proximanova", script: "latin", labelAr: "بروكسيما نوفا (Proxima Nova)", labelEn: "Proxima Nova", desc: "a hybrid between geometric and humanist sans-serif, balanced, versatile and highly legible for modern brands" },
  { id: "avenir", script: "latin", labelAr: "أفينير (Avenir)", labelEn: "Avenir", desc: "a refined geometric sans-serif with humanist warmth, elegant proportions, clean and sophisticated" },
  { id: "gilroy", script: "latin", labelAr: "جيلروي (Gilroy)", labelEn: "Gilroy", desc: "a modern geometric sans-serif with a bold confident character, sleek and stylish for contemporary branding" },
  { id: "montserrat", script: "latin", labelAr: "مونتسيرات (Montserrat)", labelEn: "Montserrat", desc: "an urban geometric sans-serif inspired by old posters, confident and stylish for branding" },
  { id: "avantgarde", script: "latin", labelAr: "أفانت جارد جوثيك (ITC Avant Garde Gothic)", labelEn: "ITC Avant Garde Gothic", desc: "a geometric sans-serif with tight circular forms and distinctive ligatures, retro-modernist and bold" },
  { id: "bodoni", script: "latin", labelAr: "بودوني (Bodoni)", labelEn: "Bodoni", desc: "a high-contrast modern serif with thin hairlines and dramatic thick-thin strokes, luxurious and editorial" },
  { id: "garamond", script: "latin", labelAr: "جاراموند (Garamond)", labelEn: "Garamond", desc: "a classic old-style serif with elegant calligraphic roots, warm, refined and timeless for editorial text" },
  { id: "didot", script: "latin", labelAr: "ديدو (Didot)", labelEn: "Didot", desc: "a high-fashion modern serif with extreme thin-thick contrast and fine hairlines, chic and couture" },
  { id: "druk", script: "latin", labelAr: "دروك (Druk)", labelEn: "Druk", desc: "an ultra-bold condensed display sans-serif, heavy, tall and impactful for dramatic editorial headlines" },
  { id: "ppeditorialnew", script: "latin", labelAr: "بي بي إديتوريال نيو (PP Editorial New)", labelEn: "PP Editorial New", desc: "a contemporary high-contrast serif with delicate hairlines and a literary couture feel, elegant for headlines" },
  { id: "romie", script: "latin", labelAr: "رومي (Romie)", labelEn: "Romie", desc: "a stylish contemporary serif blending vintage and modern, with characterful curves, refined and fashionable" },
  { id: "geist", script: "latin", labelAr: "جايست (Geist)", labelEn: "Geist", desc: "a precise modern grotesque sans-serif with technical clarity and minimal geometry, clean and developer-friendly" },
  { id: "bricolagegrotesque", script: "latin", labelAr: "بريكولاج غروتسك (Bricolage Grotesque)", labelEn: "Bricolage Grotesque", desc: "a contemporary grotesque sans-serif with quirky humanist details and mixed proportions, expressive and modern" },
  { id: "gamuthsans", script: "latin", labelAr: "جاموث سانس (Gamuth Sans)", labelEn: "Gamuth Sans", desc: "a clean versatile contemporary sans-serif with balanced humanist proportions, neutral and refined for branding" },
];

/** كل الخطوط مجتمعة (عربي ثم لاتيني). */
export const ALL_FONTS: FontItem[] = [...ARABIC_FONTS, ...LATIN_FONTS];

/** خريطة سريعة id → عنصر الخط (تشمل العربي واللاتيني). */
export const FONT_BY_ID: Record<string, FontItem> = Object.fromEntries(
  ALL_FONTS.map((f) => [f.id, f]),
);

/** إرجاع قائمة الخطوط المناسبة لنوع الكتابة المطلوب. */
export function fontsForScript(script: FontScript): FontItem[] {
  return script === "latin" ? LATIN_FONTS : ARABIC_FONTS;
}

/** إرجاع وصف الطابع لمعرّف خط، أو null إن لم يوجد/فارغ. */
export function fontDesc(id?: string | null): string | null {
  if (!id) return null;
  const f = FONT_BY_ID[id];
  return f ? f.desc : null;
}

/** إرجاع الاسم اللاتيني لمعرّف خط، أو null. */
export function fontLabelEn(id?: string | null): string | null {
  if (!id) return null;
  const f = FONT_BY_ID[id];
  return f ? f.labelEn : null;
}

/** إرجاع الاسم المعروض حسب اللغة (عربي/إنجليزي)، أو null. */
export function fontLabel(id?: string | null, lang?: string): string | null {
  if (!id) return null;
  const f = FONT_BY_ID[id];
  if (!f) return null;
  return lang === "en" ? f.labelEn : f.labelAr;
}
