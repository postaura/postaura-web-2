import { describe, it, expect } from "vitest";
import { buildPrompt, type Biz } from "@shared/promptEngine";

/**
 * يثبت تمايز نمط "الإبداعي" (conceptual_services) عن نمط "الانقلاب" (inqilab):
 * - برومبت الإبداعي يجب أن يكون خالياً من قائمة آليات التحوّل الفيزيائي،
 *   وأن يمنعها صراحةً (STYLE BOUNDARY)، حتى عند رفع صورة منتج.
 * - برومبت الانقلاب يجب أن يحتفظ بقائمة آليات التحوّل الفيزيائي.
 */
function makeBiz(withProduct: boolean): Biz {
  return {
    name: "علامة اختبار",
    field: "متجر منتجات",
    desc: "منتجات راقية",
    tone: "فاخر",
    heroType: "product",
    colors: { p: "#123ABC", s: "#456DEF", a: "#789012" },
    ...(withProduct ? { productImage: "https://example.com/p.png" } : {}),
  } as Biz;
}

// مفردات التحوّل الفيزيائي الخاصة بالانقلاب التي يجب ألا تظهر كآليات مقترحة في الإبداعي
const PHYSICAL_DEVICE_WORDS = [
  "Transformation",
  "Unveiling",
  "The before and after",
  "The moment just before",
  "The moment just after",
];

describe("تمايز الإبداعي عن الانقلاب", () => {
  it("الإبداعي: لا يقترح آليات التحوّل الفيزيائي كبنود قائمة مستقلة", () => {
    const prompt = buildPrompt("فكرة", "post", "conceptual_services", "ig_post", makeBiz(false));
    // الآلية تظهر كبند مستقل في سطر بذاته: "- Word\n" (وليس ضمن جملة عاطفية)
    for (const w of PHYSICAL_DEVICE_WORDS) {
      expect(prompt).not.toMatch(new RegExp(`^- ${w}\\s*$`, "m"));
    }
  });

  it("الإبداعي: يمنع التحوّل الفيزيائي صراحةً عبر حدّ أسلوبي (STYLE BOUNDARY)", () => {
    const prompt = buildPrompt("فكرة", "post", "conceptual_services", "ig_post", makeBiz(false));
    expect(prompt).toContain("STYLE BOUNDARY");
    expect(prompt).toMatch(/NOT a physical-transformation style/i);
    expect(prompt).toMatch(/STRICTLY AVOID physical-transformation devices/i);
  });

  it("الإبداعي مع رفع منتج: يبقى الحدّ الأسلوبي ساري المفعول", () => {
    const prompt = buildPrompt("فكرة", "post", "conceptual_services", "ig_post", makeBiz(true));
    expect(prompt).toContain("STYLE BOUNDARY");
    expect(prompt).toMatch(/never as a physical destruction or state-change of the product/i);
  });

  it("الانقلاب: يحتفظ بآليات التحوّل الفيزيائي (PHYSICAL-STATE MECHANISMS)", () => {
    const prompt = buildPrompt("فكرة", "post", "inqilab", "ig_post", makeBiz(true));
    expect(prompt).toMatch(/PHYSICAL-STATE MECHANISMS/i);
    expect(prompt).toMatch(/physical transformation/i);
  });

  it("الانقلاب والإبداعي ينتجان فلسفتين مختلفتين", () => {
    const creative = buildPrompt("فكرة", "post", "conceptual_services", "ig_post", makeBiz(true));
    const inqilab = buildPrompt("فكرة", "post", "inqilab", "ig_post", makeBiz(true));
    // الانقلاب: المنتج يصنع المفهوم فيزيائياً
    expect(inqilab).toMatch(/the product must CREATE the concept physically/i);
    // الإبداعي: المفهوم عاطفي وليس تحوّلاً مادياً
    expect(creative).toMatch(/EMOTIONAL truth/i);
    expect(creative).not.toMatch(/the product must CREATE the concept physically/i);
  });
});
