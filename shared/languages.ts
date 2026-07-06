// ============================================================
// بنية اللغات (i18n) — العربية والإنجليزية فقط
// ------------------------------------------------------------
// مبدأ معماري صارم: العربية (ar) هي خط الأساس المحمي.
// عند lang==="ar" لا تُحقن أي كتلة لغة جديدة في البرومبت إطلاقاً،
// فيبقى المسار العربي مطابقاً حرفياً للسلوك الحالي.
// أي لغة أخرى تحصل على كتلة حقن صغيرة تحدّد نظام الكتابة + الاتجاه
// + النص المرئي المقفل، دون المساس بالتوجيه الفني الإبداعي للأنماط.
// ============================================================

export type LangScript =
  | "arabic"
  | "latin";

export type LangDirection = "rtl" | "ltr";

export type LangDef = {
  /** رمز ISO 639-1 */
  code: string;
  /** الاسم بالإنجليزية (للتوجيه الفني الموجّه للنموذج) */
  englishName: string;
  /** الاسم الأصلي (للعرض في واجهة اختيار اللغة) */
  nativeName: string;
  /** الاسم العربي (لواجهة المالك العربية) */
  arabicName: string;
  /** نظام الكتابة — يُذكر صراحةً للنموذج لضمان رسم حروف صحيحة */
  script: LangScript;
  /** اتجاه الكتابة */
  direction: LangDirection;
  /** علم تعبيري للعرض السريع في القائمة */
  flag: string;
};

// اللغتان المدعومتان: العربية (خط الأساس) والإنجليزية فقط.
export const LANGUAGES: LangDef[] = [
  { code: "ar", englishName: "Arabic", nativeName: "العربية", arabicName: "العربية", script: "arabic", direction: "rtl", flag: "🇸🇦" },
  { code: "en", englishName: "English", nativeName: "English", arabicName: "الإنجليزية", script: "latin", direction: "ltr", flag: "🇬🇧" },
];

export const DEFAULT_LANG = "ar";

export const SUPPORTED_LANG_CODES = LANGUAGES.map((l) => l.code);

export function isSupportedLang(code: string | null | undefined): boolean {
  if (!code) return false;
  return SUPPORTED_LANG_CODES.includes(code);
}

export function getLang(code: string | null | undefined): LangDef {
  const found = LANGUAGES.find((l) => l.code === code);
  return found ?? LANGUAGES[0];
}

/** تطبيع رمز لغة وارد (مثل "en-US" → "en")؛ يرجع DEFAULT_LANG إن لم يُدعم. */
export function normalizeLang(code: string | null | undefined): string {
  if (!code) return DEFAULT_LANG;
  const base = code.toLowerCase().split(/[-_]/)[0];
  return isSupportedLang(base) ? base : DEFAULT_LANG;
}

/**
 * كتلة الحقن متعددة اللغات — تُلحَق بنهاية البرومبت الأساسي.
 * القاعدة الذهبية: التوجيه الفني الإبداعي (الإنجليزي) يبقى كما هو،
 * ونحقن فقط: نظام الكتابة + الاتجاه + النص المرئي المقفل بلغة العميل.
 *
 * ⚠️ للغة العربية (ar): تُرجع سلسلة فارغة "" — أي لا حقن إطلاقاً،
 * فيبقى المسار العربي مطابقاً حرفياً للسلوك الحالي.
 *
 * @param langCode رمز اللغة المختارة
 * @param visibleTexts النصوص المرئية التي يجب أن تظهر على التصميم بلغة العميل
 *                     (مثل العنوان، العنوان الفرعي، الـCTA، الشارة). تُحقن حرفياً ومقفلة.
 */
export function buildLangTextBlock(
  langCode: string,
  visibleTexts?: {
    headline?: string;
    subheadline?: string;
    cta?: string;
    badge?: string;
    extra?: string[];
  }
): string {
  const lang = getLang(langCode);

  // العربية = خط الأساس المحمي: لا حقن إطلاقاً.
  if (lang.code === "ar") return "";

  const scriptLabel: Record<LangScript, string> = {
    arabic: "Arabic script",
    latin: "Latin script",
  };

  const dirLabel = lang.direction === "rtl" ? "right-to-left (RTL)" : "left-to-right (LTR)";

  // بناء سطور النص المرئي المقفل (إن وُجدت)
  const lines: string[] = [];
  const v = visibleTexts || {};
  if (v.headline && v.headline.trim()) lines.push(`  • HEADLINE (render exactly, verbatim): «${v.headline.trim()}»`);
  if (v.subheadline && v.subheadline.trim()) lines.push(`  • SUBHEADLINE (render exactly, verbatim): «${v.subheadline.trim()}»`);
  if (v.cta && v.cta.trim()) lines.push(`  • CALL-TO-ACTION button (render exactly, verbatim): «${v.cta.trim()}»`);
  if (v.badge && v.badge.trim()) lines.push(`  • BADGE / tag (render exactly, verbatim): «${v.badge.trim()}»`);
  if (v.extra && v.extra.length) {
    for (const e of v.extra) {
      if (e && e.trim()) lines.push(`  • TEXT (render exactly, verbatim): «${e.trim()}»`);
    }
  }

  // توجيه حصر صارم: لا ترسم أي عنصر نصي/تفاعلي لم يُذكر صراحةً أعلاه.
  // بوجه خاص: إن لم يُمرّر cta فلا ترسم زر CALL-TO-ACTION إطلاقاً، وإن لم تُمرّر شارة فلا ترسم badge.
  // هذا يُطابق سلوك العربية التي لا تطلب زراً ولا شارة.
  const hasCta = !!(v.cta && v.cta.trim());
  const hasBadge = !!(v.badge && v.badge.trim());
  const noButtonGuards: string[] = [];
  if (!hasCta) noButtonGuards.push("Do NOT add, invent, or render any call-to-action button, pill, or clickable label. There is no CTA button in this design.");
  if (!hasBadge) noButtonGuards.push("Do NOT add any badge, tag, sticker, or discount label.");
  const noButtonSection = noButtonGuards.length ? `\n- ${noButtonGuards.join(" ")}` : "";

  const lockedTextSection = lines.length
    ? `\n- The on-design text content should be the following copy. Render it in correct, well-spelled ${lang.englishName}, keeping the meaning faithful — do NOT replace it with a different message. Keep it as clean, minimal typography that sits over the visual concept; it must NOT become the hero or push the physical concept aside:\n${lines.join("\n")}${noButtonSection}`
    : `\n- Any visible copy in the design should be written natively in ${lang.englishName}. Do NOT use any other-language words unless they are part of the brand name. Keep text minimal and secondary to the visual concept.${noButtonSection}`;

  // ملاحظة: لا نلمس أي تعليمة فنية سابقة (التكوين/الإضاءة/الألوان/البساطة).
  // هذه الكتلة تتحكم فقط في طبقة النص ولغته ونظام كتابته واتجاهه.
  return `

━━━━━━━━━━━━━━━━━━
TEXT RENDERING SUB-LAYER — SUBORDINATE TO THE VISUAL CONCEPT (governs ONLY the language/script/direction of any text; it must NOT weaken or reduce the physical transformation, the creative concept, the composition, colors, or lighting)
━━━━━━━━━━━━━━━━━━
- PRIORITY GUARD: The bold physical transformation and the award-winning creative concept defined above REMAIN THE HERO and the first priority. This sub-layer only decides HOW any text is spelled and laid out — never trade away conceptual boldness, motion, or physical transformation to foreground text. If text and concept ever compete, the concept wins and the text stays minimal.
- TARGET LANGUAGE: ${lang.englishName} (${lang.nativeName}).
- WRITING SYSTEM: Any on-design text should be rendered in correct, well-formed ${scriptLabel[lang.script]} — properly shaped, correctly spelled, and natural for native ${lang.englishName} readers.
- TEXT DIRECTION: Lay out the text ${dirLabel}. Align and order the typography accordingly.${lockedTextSection}
- Keep the SAME bold creative concept, physical transformation, composition, palette, lighting, and visual style defined above — ONLY the text's language, script and reading direction follow this block. The text is a small, elegant, secondary element, exactly as it would be in the Arabic baseline.
- Typography should look premium and legible — never garbled, never mixing scripts within a single word — but it stays understated so the visual idea breathes.`;
}
