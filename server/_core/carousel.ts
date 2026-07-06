/**
 * طبقة الكاروسيل السردية — تعمل **فوق** ناتج buildPrompt، دون أي مساس بمحرك البرومبت
 * أو الأنماط الأربعة أو فلسفتها الإبداعية.
 *
 * المبدأ الذهبي (مستمدّ من تصميم الكاروسيل الاحترافي على إنستقرام):
 *   «وحدة الهوية، تنوّع المحتوى — فكرة واحدة لكل شريحة، وكل شريحة تدفع للتالية».
 *
 * ما يوحّد الشرائح:  الألوان + الخط + موضع الشعار + المزاج العام (بطاقة الهوية البصرية).
 * ما يميّز الشرائح:  التخطيط + المشهد + زاوية الكاميرا + كثافة العناصر + الدور السردي.
 *
 * ❌ القديم كان يأمر بـ"نفس المنتج/نفس الإضاءة/نفس التكوين" → أنتج 3 صور متطابقة.
 * ✅ الجديد يُلزم بهوية موحّدة لكن مشهد وتخطيط مختلف جوهرياً لكل شريحة.
 *
 * يُستخدم حصراً عندما يكون نوع المحتوى = carousel.
 */

export type SlideRole = "hook" | "core" | "cta";

/** ترتيب الأدوار السردية الثابت للكاروسيل ثلاثي الشرائح. */
export const CAROUSEL_ROLES: SlideRole[] = ["hook", "core", "cta"];

/**
 * يحدّد الصور المرجعية لشريحة كاروسيل بحسب موقعها ووجود صورة منتج حقيقية.
 *
 * القاعدة (الحل أ):
 * - الشريحة الأولى (index 0): تُرسل مراجعها مباشرة عبر imageUrls فلا تخزّن هنا → undefined.
 * - الشرائح التالية ويوجد منتج حقيقي: المنتج+الشعار (تثبيت شكل المنتج عبر الكل).
 * - الشرائح التالية بلا منتج: الشعار فقط (للحفاظ على التنوّع السردي).
 */
export function carouselSlideRefs(
  index: number,
  hasProduct: boolean,
  productAndLogoRefs: string[],
  logoOnlyRefs: string[] | undefined,
): string[] | undefined {
  if (index === 0) return undefined;
  if (hasProduct) {
    return productAndLogoRefs.length > 0 ? productAndLogoRefs : logoOnlyRefs;
  }
  return logoOnlyRefs;
}

/** خطة شريحة واحدة من المخطّط السردي الذكي. */
export type SlidePlan = {
  role: SlideRole;
  /** عنوان/نص الشريحة الموجز (عربي) — يأتي من المخطّط الذكي أو الاشتقاق. */
  headline: string;
  /** سطر داعم اختياري (عربي). */
  subline?: string;
  /** وصف المشهد البصري المقترح لهذه الشريحة (يضمن التنوّع). */
  scene: string;
};

/**
 * بطاقة الهوية البصرية: العنصر الوحيد المُوحَّد بين كل الشرائح.
 * تُبنى مرة واحدة عند توليد الشريحة الأولى وتُمرَّر نصياً لبقية الشرائح،
 * بدل تمرير "الصورة السابقة" التي كانت تُنسَخ حرفياً.
 */
export type VisualIdentity = {
  palette: string; // وصف نظام الألوان
  mood: string; // المزاج/النبرة البصرية
  logoNote: string; // ملاحظة موضع الشعار
};

/**
 * قيد أمانة المنتج: يُحقن في الشرائح حين يوجد منتج حقيقي مرفوع (صورة مرجعية).
 * يمنع النموذج من تقطيع المنتج أو إظهار طبقات/مكوّنات داخلية أو استبداله بنسخة مختلفة —
 * كان هذا سبب ظهور "برجر مقطوع بطبقات" في الشريحة الوسطى بدل المنتج الحقيقي.
 */
const PRODUCT_FIDELITY =
  ` PRODUCT FIDELITY (CRITICAL): a REAL product photo is provided as reference. The product MUST stay the ` +
  `EXACT same item, whole and intact, identical in shape, color, ingredients and presentation to the reference. ` +
  `Do NOT cut it open, slice it, cross-section it, deconstruct it, or reveal invented inner layers/fillings. ` +
  `Do NOT add, remove, or swap any ingredient or component. Do NOT replace it with a different variant. ` +
  `Vary ONLY the camera angle, background, lighting and composition — never the product itself.`;

/** التخطيط البصري المتمايز لكل دور — يضمن ألا تتشابه الشرائح. */
function layoutForRole(role: SlideRole, index: number, total: number, hasRealProduct = false): string {
  switch (role) {
    case "hook":
      return (
        `LAYOUT FOR THIS SLIDE — COVER / HOOK (slide ${index + 1}/${total}): ` +
        `A bold, poster-like HERO composition. ONE giant punchy headline as the dominant element, ` +
        `lots of negative space, minimal supporting detail, a single strong focal subject. ` +
        `This is the least cluttered slide — it must stop the scroll in under a second. ` +
        `Think magazine cover, not infographic.` +
        (hasRealProduct ? PRODUCT_FIDELITY : "")
      );
    case "core":
      return (
        `LAYOUT FOR THIS SLIDE — VALUE / SUBSTANCE (slide ${index + 1}/${total}): ` +
        `A COMPLETELY DIFFERENT composition from the cover. This slide carries the substance: ` +
        (hasRealProduct
          ? `use a structured layout such as feature callouts, a benefit highlight, or a fresh hero angle of the ` +
            `SAME product. Higher information density than the cover. ` +
            `Do NOT use a cut-open or cross-section "detail shot" — keep the product whole. `
          : `use a structured layout such as an icon grid, a labelled diagram, feature callouts, a comparison, ` +
            `numbered points, or a close-up product/detail shot. Higher information density than the cover. `) +
        `It MUST NOT reuse the cover's framing, camera angle, or subject placement — it is a new scene that ` +
        `explains the idea, sharing only the brand colors, fonts and logo style.` +
        (hasRealProduct ? PRODUCT_FIDELITY : "")
      );
    case "cta":
      return (
        `LAYOUT FOR THIS SLIDE — CLOSE / CALL TO ACTION (slide ${index + 1}/${total}): ` +
        `A calm, resolved composition, simpler again than the value slide. Center a clear closing message and ` +
        `a single obvious action (order / visit / contact / follow), with the logo given prominence and ` +
        `generous breathing room. A DIFFERENT scene/framing from both previous slides — the satisfying ending.`
      );
  }
}

/**
 * يبني سطر التوجيه الذي يُلحق بنهاية ناتج buildPrompt لشريحة واحدة.
 * @param plan        خطة الشريحة (الدور + النص + المشهد) من المخطّط الذكي
 * @param index       ترتيب الشريحة (0-based)
 * @param total       عدد الشرائح
 * @param identity    بطاقة الهوية البصرية الموحّدة (تتوفّر من الشريحة الثانية فصاعداً)
 */
export function slideRoleLayer(
  plan: SlidePlan,
  index: number,
  total: number,
  identity?: VisualIdentity,
  hasRealProduct = false,
): string {
  const unity = identity
    ? `\nVISUAL IDENTITY TO MATCH (keep IDENTICAL across the whole carousel): ` +
      `palette = ${identity.palette}; mood = ${identity.mood}; ${identity.logoNote}. ` +
      `Match ONLY these identity elements — do NOT copy the previous slide's layout, scene, camera angle, ` +
      `subject pose, or composition. Each slide is a NEW scene within one consistent brand world.`
    : `\nThis is the FIRST slide; it ESTABLISHES the visual identity (palette, fonts, logo placement, mood) ` +
      `that all later slides will follow. Make the brand world clear and distinctive here.`;

  const headlineLine = plan.headline
    ? `\nSLIDE TEXT (render this Arabic message as the on-image copy, do not translate it): "${plan.headline}"` +
      (plan.subline ? ` — supporting line: "${plan.subline}"` : "")
    : "";

  const sceneLine = plan.scene ? `\nSUGGESTED SCENE FOR THIS SLIDE: ${plan.scene}` : "";

  return (
    `\n\n--- CAROUSEL SLIDE ${index + 1} OF ${total} ---\n` +
    `This image is ONE slide of a ${total}-slide swipeable Instagram carousel about the SAME subject. ` +
    `GOLDEN RULE: unite the slides by BRAND IDENTITY (colors, fonts, logo, mood), but make every slide a ` +
    `VISUALLY DISTINCT scene with its own layout and purpose. The slides must feel like one cohesive family, ` +
    `NOT ${total} near-identical copies. Do NOT draw slide numbers or page dots inside the image.` +
    unity +
    `\n${layoutForRole(plan.role, index, total, hasRealProduct)}` +
    headlineLine +
    sceneLine
  );
}

/** نص افتراضي للدور حين يغيب المخطّط الذكي (اشتقاق احتياطي). */
export function fallbackSlidePlan(role: SlideRole): SlidePlan {
  switch (role) {
    case "hook":
      return { role, headline: "", scene: "A bold hero cover that introduces the subject." };
    case "core":
      return { role, headline: "", scene: "A structured value scene (icons/diagram/close-up) explaining the main benefit." };
    case "cta":
      return { role, headline: "", scene: "A clean closing scene with a clear call to action and prominent logo." };
  }
}

// ============================================================
// المخطّط السردي الذكي (LLM): يوزّع المحتوى على الشرائح الثلاث قبل التوليد.
// ============================================================

import { invokeLLM } from "./llm";
import type { Biz } from "@shared/promptEngine";

export const PLAN_SYSTEM = `You are a senior Instagram carousel strategist for Arabic-speaking small businesses.
Given a business and a marketing idea, you design a 3-slide swipeable carousel that tells ONE coherent story.

Golden rule: UNITY of brand identity, but VARIETY of content. Each slide must do a different job and show a different scene:
- Slide 1 = HOOK (cover): one bold scroll-stopping promise/question. Shortest text. A striking hero scene.
- Slide 2 = CORE (value): the substance — concrete benefits, a mini story, a comparison, or 2-3 key points. A different, more detailed scene (icon grid / diagram / close-up).
- Slide 3 = CTA (close): a clear, satisfying call to action (order / visit / contact / follow). A calm closing scene with the logo prominent.

For each slide produce:
- headline: SHORT, CALM and CONFIDENT Arabic copy rendered ON the image (max ~7 words). Different message per slide; no slide numbers.
  * Write like Apple's Arabic copy: understated, premium, self-assured — stop the scroll through clarity and confidence, NOT hype.
  * FORBIDDEN: multiple exclamation marks, ALL-CAPS shouting, "حصريًا!!"، "الأفضل على الإطلاق". At most ONE exclamation mark per headline, prefer none.
  * HOOK SENTIMENT POLARITY (mandatory, does NOT limit creativity): every headline must leave a POSITIVE, appetizing, encouraging impression about the offering — it must attract, never repel. Never describe the product or its effect with a negative/off-putting word even as wordplay. If a phrase could read negatively (e.g. «ثقيل على القلب/المزاج»، «يتعب»، «ممل»), flip it to its positive, inviting counterpart (e.g. «خفيف على القلب»، «خفيف على المزاج»، «يُنعش المزاج»، «يطمئن القلب»). This is a direction for sentiment only — NOT a fixed word list, and it does NOT restrict the headline's style, tone, or creative freedom in any other way.
- subline: optional short Arabic supporting line (may be empty).
- scene: a concise ENGLISH description of the visual scene/layout for that slide, deliberately DIFFERENT from the other slides so the three images never look identical. Keep EVERY scene CLEAN and PROFESSIONAL: ONE clear focal subject, generous negative space, at most 2–3 deliberate elements. Do NOT describe crowded scenes (no multiple people, no scattered props, no busy backgrounds). Premium minimal aesthetic, not a busy stock photo.

Derive the points from the business description + idea. Stay truthful — never invent prices, claims, or fake reviews. Output JSON only.`;

const PLAN_SCHEMA = {
  name: "carousel_plan",
  strict: true,
  schema: {
    type: "object",
    properties: {
      slides: {
        type: "array",
        description: "Exactly 3 slides in order: hook, core, cta.",
        items: {
          type: "object",
          properties: {
            role: { type: "string", enum: ["hook", "core", "cta"] },
            headline: { type: "string", description: "Short Arabic on-image copy." },
            subline: { type: "string", description: "Optional Arabic supporting line (may be empty)." },
            scene: { type: "string", description: "English description of a DISTINCT visual scene/layout for this slide." },
          },
          required: ["role", "headline", "subline", "scene"],
          additionalProperties: false,
        },
      },
    },
    required: ["slides"],
    additionalProperties: false,
  },
} as const;

/** يضمن أن المخطّط الناتج يحوي الأدوار الثلاثة بالترتيب الصحيح. */
function normalizePlan(raw: Partial<SlidePlan>[] | undefined): SlidePlan[] {
  return CAROUSEL_ROLES.map((role) => {
    const found = raw?.find((s) => s?.role === role);
    if (found && typeof found.scene === "string" && found.scene.trim().length > 0) {
      return {
        role,
        headline: (found.headline ?? "").trim(),
        subline: found.subline?.trim() || undefined,
        scene: found.scene.trim(),
      };
    }
    return fallbackSlidePlan(role);
  });
}

/**
 * يبني خطة الكاروسيل السردية (3 شرائح) عبر LLM، مع fallback آمن عند أي فشل.
 * يُستدعى مرة واحدة قبل بدء التوليد.
 */
export async function buildCarouselPlan(
  biz: Biz,
  idea: string,
  userNote?: string,
  hasRealProduct = false,
): Promise<SlidePlan[]> {
  const meta = [
    `Business name: ${biz.name}`,
    `Field: ${biz.field}`,
    `Description: ${biz.desc}`,
    `Tone/Dialect: ${biz.tone}`,
    `Hero type: ${biz.heroType}`,
    `Marketing idea / key points from the user: ${idea}`,
    userNote && userNote.trim().length > 0 ? `Extra user note: ${userNote.trim()}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  // بذرة عشوائية + تلميح تنويع: بدونها يُعيد النموذج نفس الهوك في كل مرّة لنفس الفكرة.
  const seed = Math.floor(Math.random() * 1_000_000);
  const variationHint =
    `\n\nVARIATION DIRECTIVE (seed ${seed}): Produce a FRESH take this time. ` +
    `Pick a DIFFERENT hook angle than the most obvious one (e.g. vary between a bold question, a surprising stat-style claim, ` +
    `a pain-point callout, a curiosity gap, a direct promise, or a playful line). Vary the wording, rhythm and scenes from any ` +
    `typical version. Do not reuse a generic opener. Keep it truthful and on-brand.`;

  // اسم المنتج المختار (إن وجد): نمنع المخطّط من تفكيكه/إعادة تأويله (تشيز برجر ≠ تشيز كيك).
  const pickedName = (biz.selectedProduct || "").trim();
  const nameIntegrityHint = pickedName
    ? `\n\nPRODUCT NAME INTEGRITY (CRITICAL): the selected product is named EXACTLY "${pickedName}". ` +
      `Treat this name as ONE atomic, literal token. Do NOT split it into separate words and re-interpret it as a different item ` +
      `(decisive example: "Cheeseburger" / "تشيز برجر" means a burger with cheese — it is NEVER "Cheesecake" / "تشيز كيك"; "hot dog" is not a dog; etc.). ` +
      `In ALL headline/subline copy and scenes, never describe the product as being, resembling, a "version of", or a "blend of" any category other than what its name literally denotes. Stay within the literal product category, in both text and imagery.`
    : "";

  // عند وجود منتج حقيقي مرفوع: نمنع المخطّط من اختراع مكوّنات/أوصاف مادية للمنتج
  // (طبقات، حشوات، تقطيع، نكهات غير موجودة)، لأن وصف الشريحة الوسطى كان يصف منتجاً مختلفاً.
  const productFidelityHint = hasRealProduct
    ? `\n\nPRODUCT FIDELITY (CRITICAL): a REAL product photo of this exact product is attached as the visual reference. ` +
      `In BOTH the headline/subline copy AND the scene descriptions, treat the product as a fixed, known item. ` +
      `Do NOT invent or describe any physical attribute, ingredient, inner layer, filling, flavor, texture, or "cut-open/cross-section" detail ` +
      `that is not clearly present in the reference photo. The scenes must keep the product WHOLE and intact (no slicing, no deconstruction, no swapping for a variant). ` +
      `Keep the copy emotional/value-driven (taste, experience, quality, occasion) — never fabricate a recipe or composition.`
    : "";

  try {
    const res = await invokeLLM({
      messages: [
        { role: "system", content: PLAN_SYSTEM },
        { role: "user", content: `Design the 3-slide carousel plan for:\n${meta}${variationHint}${nameIntegrityHint}${productFidelityHint}` },
      ],
      responseFormat: { type: "json_schema", json_schema: PLAN_SCHEMA },
      maxTokens: 900,
      temperature: 0.95,
      seed,
    });

    const content = res.choices?.[0]?.message?.content;
    const text = typeof content === "string"
      ? content
      : Array.isArray(content)
        ? content.map((c) => ("text" in c ? c.text : "")).join("")
        : "";

    const parsed = JSON.parse(text) as { slides?: Partial<SlidePlan>[] };
    return normalizePlan(parsed.slides);
  } catch (err) {
    console.warn("buildCarouselPlan LLM failed, using fallback plan:", err);
    return CAROUSEL_ROLES.map((role) => fallbackSlidePlan(role));
  }
}
