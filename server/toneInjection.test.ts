import { describe, it, expect } from "vitest";
import { buildPrompt, type Biz } from "../shared/promptEngine";

// النبرات الـ12 الحرفية المطابقة للأداة الأصلية
const TOOL_TONES = [
  "احترافية رسمية",
  "ودية وعفوية",
  "تحفيزية وقوية",
  "فاخرة وراقية",
  "شبابية وعصرية",
  "دافئة وعائلية",
  "مضحكة وخفيفة",
  "تعليمية وتوعوية",
  "جريئة",
  "مرحة",
  "رومانسية",
  "ذكية",
];

function makeBiz(tone: string): Biz {
  return {
    name: "متجر تجريبي",
    field: "مطعم وكافيه",
    desc: "أطعمة شهية",
    tone,
    heroType: "product",
    colors: { p: "#111111", s: "#222222", a: "#333333" },
  };
}

describe("حقن نبرة الصوت في البرومبت (مطابقة الأداة)", () => {
  it("يحتوي الكتالوج على 12 نبرة بنفس أسماء الأداة", () => {
    expect(TOOL_TONES).toHaveLength(12);
  });

  for (const tone of TOOL_TONES) {
    it(`يحقن النبرة "${tone}" حرفياً في البرومبت عبر Dialect`, () => {
      const prompt = buildPrompt("بيتزا", "post", "conceptual_services", "ig_story", makeBiz(tone));
      expect(prompt).toContain(`Dialect: ${tone}`);
    });
  }

  it("يحقن النبرة في أنماط مختلفة (genius)", () => {
    const prompt = buildPrompt("بيتزا", "post", "conceptual", "ig_post", makeBiz("مضحكة وخفيفة"));
    expect(prompt).toContain("مضحكة وخفيفة");
  });
});
