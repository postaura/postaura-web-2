import { describe, it, expect } from "vitest";
import { fallbackPrompt, type VisualPromptInput } from "./_core/visualPrompt";

function baseInput(overrides: Partial<VisualPromptInput> = {}): VisualPromptInput {
  return {
    brief: "أمر إبداعي عربي طويل للاختبار",
    businessName: "مطعم الذوق",
    field: "مطاعم",
    description: "مطعم برجر فاخر",
    tone: "نبرة العلامة",
    heroType: "product",
    modeLabel: "إعلان منتج",
    typeLabel: "منشور",
    platformLabel: "إنستقرام",
    platformRatio: "1:1",
    idea: "إطلاق برجر جديد",
    colors: { p: "#E2603F", s: "#1F2A44", a: "#F5C84B" },
    hasProductImage: false,
    hasLogo: false,
    ...overrides,
  };
}

describe("fallbackPrompt", () => {
  it("يذكر اسم النشاط والمجال دائماً", () => {
    const out = fallbackPrompt(baseInput());
    expect(out).toContain("مطعم الذوق");
    expect(out).toContain("مطاعم");
  });

  it("يذكر الألوان الثلاثة للعلامة", () => {
    const out = fallbackPrompt(baseInput());
    expect(out).toContain("#E2603F");
    expect(out).toContain("#1F2A44");
    expect(out).toContain("#F5C84B");
  });

  it("يضيف إرشاد المنتج المرجعي عند توفر صورة منتج", () => {
    const out = fallbackPrompt(baseInput({ hasProductImage: true }));
    expect(out.toLowerCase()).toContain("product reference");
  });

  it("لا يذكر إرشاد المنتج المرجعي عند عدم توفر صورة منتج", () => {
    const out = fallbackPrompt(baseInput({ hasProductImage: false }));
    expect(out.toLowerCase()).not.toContain("product reference");
  });

  it("يضيف إرشاد الحفاظ على الشعار عند توفر الشعار", () => {
    const out = fallbackPrompt(baseInput({ hasLogo: true }));
    expect(out.toLowerCase()).toContain("logo");
  });

  it("لا يذكر الشعار عند عدم توفره", () => {
    const out = fallbackPrompt(baseInput({ hasLogo: false }));
    expect(out.toLowerCase()).not.toContain("logo");
  });

  it("يعمل بدون أي صور مرجعية وينتج نصاً غير فارغ", () => {
    const out = fallbackPrompt(baseInput());
    expect(out.trim().length).toBeGreaterThan(20);
  });

  it("يعكس نوع الخدمة في الوصف عند heroType=service", () => {
    const out = fallbackPrompt(baseInput({ heroType: "service" }));
    expect(out.toLowerCase()).toContain("service marketing design");
  });

  it("يتضمن نسبة وأبعاد المنصة والمنصة المطلوبة", () => {
    const out = fallbackPrompt(baseInput({ platformLabel: "تيك توك", platformRatio: "9:16" }));
    expect(out).toContain("تيك توك");
    expect(out).toContain("9:16");
  });
});
