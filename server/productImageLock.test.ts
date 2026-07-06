import { describe, it, expect } from "vitest";
import { buildPrompt, type Biz } from "../shared/promptEngine";

// كائن نشاط أساسي قابل لإعادة الاستخدام في الاختبارات
function makeBiz(overrides: Partial<Biz> = {}): Biz {
  return {
    name: "عصير تايم",
    field: "مطعم وكافيه",
    desc: "عصائر طبيعية وآيس كريم وشوكليت",
    tone: "ودّي",
    heroType: "product",
    colors: { p: "#1B7A6B", s: "#0E4A41", a: "#F2C84B" },
    logo: "https://example.com/logo.png",
    productImage: "https://example.com/cup.png",
    colorHint: "navy",
    ...overrides,
  };
}

describe("قفل صورة المنتج المرفوعة — نمط المفاهيمي للخدمات (conceptual_services)", () => {
  it("يحقن بروتوكول الصورة المقدّس عند وجود صورة منتج", () => {
    const p = buildPrompt("فكرة عاطفية", "snap", "conceptual_services", "instagram_story", makeBiz());
    expect(p).toContain("SACRED PRODUCT IMAGE PROTOCOL");
    expect(p).toContain("photographed identically to the uploaded image");
  });

  it("يستثني المنتج المرفوع من قاعدة حرية اللون", () => {
    const p = buildPrompt("فكرة عاطفية", "snap", "conceptual_services", "instagram_story", makeBiz());
    expect(p).toContain("IMPORTANT EXCEPTION (a real product photo WAS uploaded)");
    expect(p).toContain("MUST keep its EXACT original colors, material and shape from the photo");
  });

  it("بلا صورة منتج: لا يحقن بروتوكول الصورة وتبقى حرية اللون كما هي", () => {
    const p = buildPrompt("فكرة عاطفية", "snap", "conceptual_services", "instagram_story", makeBiz({ productImage: undefined }));
    expect(p).not.toContain("SACRED PRODUCT IMAGE PROTOCOL");
    expect(p).not.toContain("IMPORTANT EXCEPTION (a real product photo WAS uploaded)");
    expect(p).toContain("the product/item color is NOT tied to brand identity colors");
  });
});

describe("قفل صورة المنتج المرفوعة — نمط بلا حدود (hurr)", () => {
  it("يرقّي البروتوكول ويستثني المنتج من حرية اللون UNBOUND", () => {
    const p = buildPrompt("فكرة جريئة", "snap", "hurr", "instagram_story", makeBiz());
    expect(p).toContain("SACRED PRODUCT IMAGE PROTOCOL");
    expect(p).toContain("UNBOUND COLOR FREEDOM EXCEPTION");
    expect(p).toContain("never recolor, restyle, or re-tint the uploaded product body");
  });

  it("بلا صورة منتج: لا يحقن استثناء حرية اللون UNBOUND", () => {
    const p = buildPrompt("فكرة جريئة", "snap", "hurr", "instagram_story", makeBiz({ productImage: undefined }));
    expect(p).not.toContain("UNBOUND COLOR FREEDOM EXCEPTION");
  });
});

describe("ثبات الأنماط السليمة (الانقلاب) — لم تتأثر", () => {
  it("الانقلاب ما زال يحقن بروتوكول الصورة عند وجود صورة منتج", () => {
    const p = buildPrompt("فكرة", "snap", "inqilab", "instagram_story", makeBiz());
    expect(p).toContain("SACRED PRODUCT IMAGE PROTOCOL");
  });
});
