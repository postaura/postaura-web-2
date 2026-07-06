// ============================================================
// توليد النص المرئي بلغة العميل (Localized Visible Copy)
// ------------------------------------------------------------
// مبدأ الفصل: التوجيه الفني الإبداعي يبقى إنجليزياً ثابتاً في promptEngine،
// وهذه الوحدة تُنتج فقط النصوص المرئية (عنوان/فرعي/CTA/شارة) أصلياً بلغة
// العميل لتُحقن في طبقة اللغة المقفلة. لا تُغيّر النمط ولا التكوين.
//
// ⚠️ للعربية: لا تُستدعى هذه الوحدة إطلاقاً من مسار التوليد (المسار العربي محمي).
// ============================================================

import { invokeLLM } from "./llm";
import { getLang, type LangDef } from "@shared/languages";

export type LocalizedCopy = {
  headline?: string;
  subheadline?: string;
  cta?: string;
  badge?: string;
};

export type LocalizedCopyInput = {
  langCode: string;
  /** فكرة المستخدم (قد تكون بأي لغة) */
  idea: string;
  /** نوع المحتوى (snap/offer/testimonial/...) */
  type: string;
  /** اسم النشاط */
  businessName: string;
  /** مجال النشاط */
  field: string;
  /** وصف مختصر للنشاط */
  desc?: string;
  /** نبرة التصميم */
  tone?: string;
  /** نص حرفي يجب الحفاظ عليه كما هو إن وُجد (شهادة/تفاصيل عرض) */
  verbatim?: string;
};

function buildSystemPrompt(lang: LangDef): string {
  return [
    `You are an elite multilingual advertising copywriter.`,
    `Your ONLY job is to write SHORT, punchy, native marketing copy in ${lang.englishName} (${lang.nativeName}).`,
    `Rules:`,
    `- Write the copy NATIVELY in ${lang.englishName}. Do NOT translate word-for-word from another language; write as a native ${lang.englishName} marketer would.`,
    `- Keep it extremely concise and visual-friendly (this text will be rendered on a graphic design).`,
    `- headline: max ~6 words, emotionally compelling.`,
    `- subheadline: max ~10 words, optional supporting line.`,
    `- cta: 1-3 words, an action button label (e.g. the ${lang.englishName} equivalent of "Order now").`,
    `- badge: 1-3 words, optional small tag (e.g. discount/new), only if relevant.`,
    `- Never use words from another language unless it is a brand name.`,
    `- Do not use quotation marks, emojis, or hashtags.`,
    `- Return strictly valid JSON matching the requested schema.`,
  ].join("\n");
}

function buildUserPrompt(input: LocalizedCopyInput): string {
  const parts = [
    `Business name: ${input.businessName}`,
    `Field / industry: ${input.field}`,
  ];
  if (input.desc) parts.push(`Business description: ${input.desc}`);
  if (input.tone) parts.push(`Desired tone: ${input.tone}`);
  parts.push(`Content type: ${input.type}`);
  parts.push(`User idea / brief (may be in any language, understand its meaning): ${input.idea}`);
  if (input.verbatim) {
    parts.push(
      `IMPORTANT verbatim text that must appear EXACTLY as-is (do not rewrite, treat as the headline or main quote): ${input.verbatim}`,
    );
  }
  parts.push(`Now write the marketing copy as JSON.`);
  return parts.join("\n");
}

const COPY_SCHEMA = {
  type: "object",
  properties: {
    headline: { type: "string", description: "Short compelling headline in the target language" },
    subheadline: { type: "string", description: "Optional supporting line in the target language" },
    cta: { type: "string", description: "Short call-to-action button label in the target language" },
    badge: { type: "string", description: "Optional short tag/badge in the target language" },
  },
  required: ["headline", "cta"],
  additionalProperties: false,
} as const;

/**
 * يولّد النص المرئي بلغة العميل. يرجع كائناً فارغاً عند الفشل (fail-safe):
 * في تلك الحالة تطلب طبقة اللغة من النموذج كتابة المحتوى أصلياً بنفسه،
 * فلا ينكسر التوليد أبداً.
 */
export async function generateLocalizedCopy(input: LocalizedCopyInput): Promise<LocalizedCopy> {
  const lang = getLang(input.langCode);
  // العربية: لا توليد نص منفصل (المسار العربي محمي ولا يمرّ من هنا أصلاً).
  if (lang.code === "ar") return {};

  try {
    const res = await invokeLLM({
      messages: [
        { role: "system", content: buildSystemPrompt(lang) },
        { role: "user", content: buildUserPrompt(input) },
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "localized_copy", strict: true, schema: COPY_SCHEMA },
      },
    });

    const raw = res?.choices?.[0]?.message?.content;
    const content = typeof raw === "string" ? raw : Array.isArray(raw) ? raw.map((p) => ("text" in p ? p.text : "")).join("") : "";
    if (!content) return {};
    const parsed = JSON.parse(content) as LocalizedCopy;

    // إذا وُجد نص حرفي يجب الحفاظ عليه (شهادة)، اجعله هو العنوان.
    if (input.verbatim && input.verbatim.trim()) {
      parsed.headline = input.verbatim.trim();
    }

    return {
      headline: clean(parsed.headline),
      subheadline: clean(parsed.subheadline),
      cta: clean(parsed.cta),
      badge: clean(parsed.badge),
    };
  } catch {
    // fail-safe: لا نكسر التوليد؛ طبقة اللغة ستطلب من النموذج الكتابة أصلياً.
    return {};
  }
}

function clean(s?: string): string | undefined {
  if (!s) return undefined;
  const t = s.trim().replace(/^["'«»“”]+|["'«»“”]+$/g, "").trim();
  return t.length ? t : undefined;
}
