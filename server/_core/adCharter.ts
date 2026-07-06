/**
 * ميثاق الإعلان الاحترافي — طبقة جودة عالية الأولوية تُلحَق فوق ناتج buildPrompt
 * لنوع المحتوى متعدّد النواتج (الكاروسيل carousel).
 *
 * سبب وجوده:
 *   لوحظ أن المخرجات تخرج أحياناً (1) مزدحمة بالعناصر، (2) بألوان مخترَعة من صورة
 *   المنتج/العبوة بدل ألوان هوية العميل (انحراف لوني خطير)، و(3) بشعار يتغيّر شكله
 *   بين الإعلانات (تاج/وجه/شكل مختلف) فينهار توقيع العلامة.
 *
 * الحل: ميثاق قاطع بأسلوب أبل يفرض:
 *   - قفل لوني صارم على ألوان الهوية (مع منع صريح لالتقاط لون المنتج/العبوة المرجعي).
 *   - تثبيت الشعار (نسخ أمين، لا إعادة رسم، لا اختراع شكل جديد).
 *   - بساطة ومساحة فارغة وبطل واحد.
 *   - طباعة عربية منضبطة (تباعد/أوزان) ونبرة عنوان واثقة هادئة.
 *
 * ❗ لا يمسّ محرّك البرومبت ولا الأنماط — مجرّد نص يُلحَق في النهاية كطبقة عليا.
 */

import { type Biz, HURR_COLORS } from "@shared/promptEngine";

/**
 * يبني نص ميثاق الإعلان الاحترافي لعلامة تجارية معيّنة.
 * يُحقن في نهاية برومبت كل شريحة كاروسيل.
 *
 * @param biz بيانات العلامة (نأخذ منها لوحة الألوان والشعار)
 */
export function professionalAdCharter(biz: Biz, mode?: string): string {
  const { p, s, a } = biz.colors;
  const hasLogo = !!(biz.logo && biz.logo.trim().length > 0);
  // نمط "بلا قيود" (hurr): حرية لونية كاملة — لا نفرض ألوان الهوية.
  const isHurr = mode === "hurr";
  // نمط "ملكي" (king): توازن مثل الإبداعي — الخلفية مبنية على الهوية كأساس،
  // ولون البطل في الخدمة (بلا صورة) حرّ يخدم العاطفة، ولون المنتج المرفوع يبقى حقيقياً.
  const isKing = mode === "king";

  // ── قسم الألوان ──
  // الأنماط العادية: قفل قاطع على ألوان الهوية.
  // نمط hurr: حرية لونية كاملة من فلسفة الخلفيات الفاخرة (لا ألوان هوية إطلاقاً).
  const chosenHurr = HURR_COLORS.find((c) => c.id === (biz.colorHint || "").trim());
  const hasProductImg = !!((biz as any).productImage && String((biz as any).productImage).trim().length > 0);
  const kingColorBlock = [
    `BRAND-DRIVEN COLOR (KING mode) — premium, brand-connected, NOT a rigid lock:`,
    `- Build the palette AROUND the brand identity: primary ${p} (dominant base), secondary ${s} (depth/support), accent ${a} (small highlights). Keep it cohesive, minimal and luxurious.`,
    hasProductImg
      ? `- A real product photo was uploaded: the PRODUCT keeps its EXACT original colors/material from the photo — never recolor it. Keep the background solid/monochrome in the brand colors so the product stays the hero.`
      : `- No product photo: the HERO subject's color is FREE to serve the emotional idea (it is NOT forced to a brand color). The brand colors live in the background, lighting, atmosphere and typography. For a SERVICE, use an elegant gradient/atmosphere built from the brand colors.`,
    `- The background color SERVES THE IDEA while staying brand-connected — avoid rainbow palettes, disconnected random colors, busy environments, or dirty/faded tones.`,
    hasLogo
      ? `- The logo mark keeps its own colors strictly inside its footprint; it must NOT drive or bleed into the whole palette.`
      : ``,
  ].filter(Boolean).join("\n");
  const colorBlock = isKing
    ? kingColorBlock
    : isHurr
    ? [
        `COLOR FREEDOM — ABSOLUTE (this OVERRIDES any brand-palette or reference color hint): this is the UNBOUND mode.`,
        `- IGNORE the brand identity palette ENTIRELY. Do NOT use any brand primary/secondary/accent color for the background, gradients, surfaces, lighting, typography, or color grading.`,
        chosenHurr
          ? `- MANDATORY DOMINANT COLOR (client selected): ${chosenHurr.en} (${chosenHurr.en_desc}, approx ${chosenHurr.hex}). This selected luxury color MUST dominate the palette across the WHOLE set (same dominant color on every ad/slide), as the background base and emotional foundation. Build refined tonal variations and tasteful complementary shades AROUND it — never random unrelated colors. It is a creative choice, NOT a brand identity color.`
          : `- Choose ONE dominant premium luxury tone (deep navy, espresso, emerald, coral, charcoal, cream, graphite, sunset, purple, or taupe) by the emotion of the concept and keep it consistent across the whole set.`,
        `- Avoid boring gray, dirty beige, flat white, faded colors, random gradients, dead visual tones. The background must feel clean, rich, modern, shiny, simple, luxurious, and enhance the hero emotionally.`,
        `- Do NOT sample or borrow the color of the product, its packaging, the case, or any prop in the reference image to build the scene. The reference image contributes SHAPE and SUBJECT ONLY.`,
        hasLogo
          ? `- The logo mark keeps its own original colors — but those colors stay strictly INSIDE the logo footprint and must NOT bleed into the background or the rest of the design, and must NOT drive the palette.`
          : ``,
      ]
        .filter(Boolean)
        .join("\n")
    : [
        `BRAND COLOR LOCK — ABSOLUTE (this OVERRIDES any color implied by reference photos, products, packaging, or props):`,
        `- The ENTIRE design's color palette MUST be built EXCLUSIVELY from the brand identity: primary ${p} (dominant), secondary ${s} (strong support), accent ${a} (small highlights only).`,
        `- Background, gradients, surfaces, lighting tints, shapes, typography and color grading MUST all derive from ${p} / ${s} / ${a} and their natural tints & shades — nothing else.`,
        `- CRITICAL: Do NOT sample or borrow the color of the product, its packaging, the case, or any prop in the reference image to build the scene. If the product/case is green, beige, pink, gold, etc., the SCENE STILL stays in the brand colors above. The reference image contributes SHAPE and SUBJECT ONLY — never the color scheme.`,
        `- Explicitly forbidden as scene/background colors unless they ARE one of the brand colors: olive green, sage, khaki, beige, blush pink, generic gold backdrops.`,
        hasLogo
          ? `- The ONLY exception is the logo mark itself, which keeps its own original colors — but those colors stay strictly INSIDE the logo footprint and must NOT bleed into the background or the rest of the design.`
          : ``,
      ]
        .filter(Boolean)
        .join("\n");

  // ── قسم الشعار: تثبيت صارم لمنع تغيّر شكله بين الإعلانات ──
  const logoBlock = hasLogo
    ? [
        `LOGO STABILITY — SACRED (the logo is provided as a reference image):`,
        `- Reproduce the provided logo EXACTLY as given: same mark, same shapes, same proportions, same wordmark. Treat it as a fixed asset to be PLACED, never re-drawn.`,
        `- Do NOT invent, redesign, restyle, or substitute the logo. Never generate a different icon (no new crown, no smiley face, no flower, no alternative symbol).`,
        `- Place it small and elegant in a safe corner (under ~10% of the frame). It must look identical across every ad in the set.`,
        `- If you cannot faithfully reproduce the provided logo, omit it entirely rather than drawing a fake/different one.`,
      ].join("\n")
    : [
        `LOGO RULE:`,
        `- No logo asset is provided. Do NOT invent or draw any logo, icon, crown, smiley, or brand symbol. Keep the brand presence to clean typography only.`,
      ].join("\n");

  // ── قسم البساطة: بطل واحد + مساحة فارغة + حد أقصى للعناصر ──
  const simplicityBlock = [
    `PROFESSIONAL AD COMPOSITION (premium, minimal, Apple-grade):`,
    `- ONE clear hero subject only. Do NOT crowd the frame with multiple people, scattered tools, busy salons/offices, or background clutter.`,
    `- Keep at most 2–3 deliberate visual elements total. Everything else is calm, clean negative space (~40% empty breathing room).`,
    `- Think high-end Apple product ad: lots of air, a single focal point, premium controlled lighting, sharp clean composition.`,
    `- Avoid stocky, AI-busy scenes (many faces, crowds, messy desks). Less is more — clarity beats decoration.`,
    `- Maintain one refined, cohesive, professional mood across the whole set. No visual noise.`,
  ].join("\n");

  // ── قسم الطباعة والنبرة: عربية منضبطة + رسالة واثقة هادئة بأسلوب أبل ──
  const typographyBlock = [
    `ARABIC TYPOGRAPHY & MESSAGE (calm, confident, Apple-like):`,
    `- The Arabic headline is the dominant element: clean, perfectly legible, high contrast against its background.`,
    `- Use ONE consistent, well-balanced Arabic weight for the headline. Do NOT mix random heavy/thin weights inside the same line.`,
    `- Render Arabic correctly: proper right-to-left letter joining, generous and even line spacing, NEVER clip, crop, overlap, or cut any word or letter.`,
    `- Keep the headline short and quietly confident — state ONE clear benefit. Avoid loud hype, multiple exclamation marks, or shouting punctuation. Confidence, not noise.`,
  ].join("\n");

  return (
    `\n\n━━━━━━━━━━━━━━━━━━\n` +
    `PROFESSIONAL AD CHARTER — HIGHEST PRIORITY (overrides earlier composition/color hints)\n` +
    `━━━━━━━━━━━━━━━━━━\n` +
    colorBlock +
    `\n\n` +
    logoBlock +
    `\n\n` +
    simplicityBlock +
    `\n\n` +
    typographyBlock
  );
}
