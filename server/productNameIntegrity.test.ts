import { describe, it, expect } from "vitest";
import { buildPrompt, type Biz } from "../shared/promptEngine";

/**
 * يثبّت قاعدة "احترام اسم المنتج كوحدة واحدة" في الطبقة المشتركة:
 * - تظهر فقط عند وجود منتج مختار، وتنطبق على كل أنواع المحتوى.
 * - تمنع تفكيك/إعادة تأويل الاسم (تشيز برجر ≠ تشيز كيك).
 * - بلا منتج مختار → لا تُحقن إطلاقاً (صفر أثر).
 */

const baseBiz = (overrides: Partial<Biz> = {}): Biz => ({
  name: "عصير تايم",
  field: "مطاعم",
  desc: "برجر ومأكولات",
  tone: "friendly",
  heroType: "product",
  colors: { p: "#b00", s: "#fff", a: "#f50" },
  logo: "https://example.com/logo.png",
  ...overrides,
});

describe("PRODUCT NAME INTEGRITY (shared layer)", () => {
  it("does NOT inject the rule when no product is selected", () => {
    const out = buildPrompt("وجبة شهية", "post", "conceptual", "instagram", baseBiz());
    expect(out).not.toContain("PRODUCT NAME INTEGRITY");
  });

  it("injects the integrity rule with the exact product name when a product is selected", () => {
    const out = buildPrompt(
      "وجبة شهية",
      "post",
      "conceptual",
      "instagram",
      baseBiz({ selectedProduct: "تشيز برجر" }),
    );
    expect(out).toContain("PRODUCT NAME INTEGRITY");
    expect(out).toContain("تشيز برجر");
    // يحوي التحذير الحاسم ضد تأويل الاسم كصنف آخر
    expect(out).toContain("Cheesecake");
  });

  it("applies across all content types (carousel example)", () => {
    const out = buildPrompt(
      "وجبة شهية",
      "carousel",
      "conceptual",
      "instagram",
      baseBiz({ selectedProduct: "تشيز برجر" }),
    );
    expect(out).toContain("PRODUCT NAME INTEGRITY");
    expect(out).toContain("atomic, literal token");
  });
});
