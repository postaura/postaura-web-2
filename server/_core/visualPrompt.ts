import { invokeLLM } from "./llm";

/**
 * Converts the (long, Arabic, LLM-oriented) creative brief produced by the
 * original prompt engine into a compact, structured ENGLISH visual prompt
 * suitable for an image model (gpt-image-2 / edit).
 *
 * gpt-image-2 rewards structure, so we emit clearly-labelled sections:
 * Scene / Subject / Composition / Style / Text / Constraints.
 */

export type VisualPromptInput = {
  /** The raw Arabic brief from buildPrompt(). */
  brief: string;
  businessName: string;
  field: string;
  description: string;
  tone: string;
  heroType: "service" | "product";
  modeLabel: string;
  typeLabel: string;
  platformLabel: string;
  platformRatio: string;
  idea: string;
  colors: { p: string; s: string; a: string };
  /** Whether a product image reference is being passed to the editor. */
  hasProductImage: boolean;
  /** Whether a logo reference is being passed to the editor. */
  hasLogo: boolean;
  /** عند false: استخدم ألوان الهوية فقط دون استلهام ألوان الشعار. الافتراضي true. */
  useLogoColors?: boolean;
};

const SYSTEM = `You are an expert art director who writes prompts for OpenAI's gpt-image-2 image model.
You receive a long Arabic creative brief (written for a text LLM) plus structured metadata, and you must distill it into ONE compact, vivid ENGLISH image-generation prompt.

Rules:
- Output ENGLISH only (the image model performs best in English), EXCEPT any on-image Arabic text/headline which must stay in correct Arabic.
- Be concrete and visual: describe the scene, subject, lighting, mood, composition, color palette, and style. Avoid meta-instructions, avoid "generate", avoid lists of don'ts.
- The image is a social-media marketing design. Make it look like a premium, professionally art-directed ad — not a generic AI poster.
- If a PRODUCT reference image is provided, instruct that the real product from the reference must be the hero, preserved faithfully (same shape/colors/details), re-lit and composed into the new scene.
- If a LOGO reference image is provided, instruct that the logo must be preserved exactly (never redesigned/distorted), placed small and elegant in a safe corner, occupying under 10% of the frame.
- Respect the requested brand colors as the palette foundation.
- Keep any on-image headline SHORT, in Arabic, and marketing-oriented, derived from the idea/goal. Place it with clear visual hierarchy and high legibility.
- Match the requested aspect ratio / platform.
- Keep the whole prompt under 220 words.`;

const SCHEMA = {
  name: "visual_prompt",
  strict: true,
  schema: {
    type: "object",
    properties: {
      prompt: {
        type: "string",
        description:
          "The final compact English image-generation prompt, including a short Arabic on-image headline where appropriate.",
      },
      headline_ar: {
        type: "string",
        description: "The short Arabic headline that should appear on the design.",
      },
    },
    required: ["prompt", "headline_ar"],
    additionalProperties: false,
  },
} as const;

export function fallbackPrompt(input: VisualPromptInput): string {
  const refNote = input.hasProductImage
    ? "Use the provided product reference as the faithful hero of the composition, re-lit and placed in a premium scene. "
    : "";
  const logoNote = input.hasLogo
    ? "Preserve the provided logo exactly, small and elegant in a safe corner (under 10% of the frame). "
    : "";
  const logoColorNote = (input.hasLogo && input.useLogoColors === false)
    ? "IMPORTANT: Build the entire color palette ONLY from the brand identity colors listed below; do NOT sample, extend, or echo the logo's own colors or gradients anywhere in the design except inside the logo itself. "
    : "";
  return [
    `Premium ${input.heroType === "product" ? "product" : "service"} marketing design for "${input.businessName}" (${input.field}).`,
    `Creative direction: ${input.modeLabel}. Goal: ${input.idea}.`,
    refNote + logoNote + logoColorNote,
    `Color palette built around ${input.colors.p}, ${input.colors.s}, ${input.colors.a}.`,
    `Cinematic professional advertising look, strong visual hierarchy, ${input.platformLabel} format (${input.platformRatio}).`,
    `Include a short, bold Arabic headline derived from the goal, highly legible.`,
  ]
    .filter(Boolean)
    .join(" ");
}

export type VisualPromptResult = { prompt: string; headlineAr: string };

export async function buildVisualPrompt(
  input: VisualPromptInput,
): Promise<VisualPromptResult> {
  // Cap the brief length to keep token usage sane.
  const trimmedBrief = input.brief.length > 6000 ? input.brief.slice(0, 6000) : input.brief;

  const meta = [
    `Business name: ${input.businessName}`,
    `Field: ${input.field}`,
    `Description: ${input.description}`,
    `Tone/Dialect: ${input.tone}`,
    `Hero type: ${input.heroType}`,
    `Creative mode: ${input.modeLabel}`,
    `Content type: ${input.typeLabel}`,
    `Platform: ${input.platformLabel} (ratio ${input.platformRatio})`,
    `Goal/Idea: ${input.idea}`,
    `Brand colors: primary ${input.colors.p}, secondary ${input.colors.s}, accent ${input.colors.a}`,
    `Product reference image provided: ${input.hasProductImage ? "YES" : "no"}`,
    `Logo reference image provided: ${input.hasLogo ? "YES" : "no"}`,
    `Use logo colors in palette: ${input.useLogoColors === false ? "NO — use ONLY the brand identity colors above; do not sample/echo the logo's own colors or gradients anywhere except inside the logo itself" : "yes"}`,
  ].join("\n");

  try {
    const res = await invokeLLM({
      messages: [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: `METADATA:\n${meta}\n\nARABIC CREATIVE BRIEF (for reference, distill it):\n${trimmedBrief}`,
        },
      ],
      responseFormat: { type: "json_schema", json_schema: SCHEMA },
      maxTokens: 900,
    });

    const content = res.choices?.[0]?.message?.content;
    const text = typeof content === "string"
      ? content
      : Array.isArray(content)
        ? content.map((c) => ("text" in c ? c.text : "")).join("")
        : "";

    const parsed = JSON.parse(text) as { prompt?: string; headline_ar?: string };
    if (parsed.prompt && parsed.prompt.trim().length > 0) {
      return { prompt: parsed.prompt.trim(), headlineAr: parsed.headline_ar ?? "" };
    }
  } catch (err) {
    console.warn("buildVisualPrompt LLM failed, using fallback:", err);
  }

  return { prompt: fallbackPrompt(input), headlineAr: "" };
}
