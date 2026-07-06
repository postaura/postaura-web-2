import { describe, it, expect } from "vitest";
import { z } from "zod";

// نفس مخطط الإدخال المستخدم في server/routers/business.ts.
// نتحقق أن حفظ النشاط يعمل دون صورة منتج (null أو محذوفة) دون كسر بقية الحقول.
const businessInput = z.object({
  name: z.string().min(1).max(255),
  field: z.string().min(1).max(255),
  heroType: z.enum(["service", "product"]),
  description: z.string().max(5000).optional().nullable(),
  tone: z.string().max(120).optional().nullable(),
  colorPrimary: z.string().max(32).optional().nullable(),
  colorSecondary: z.string().max(32).optional().nullable(),
  colorAccent: z.string().max(32).optional().nullable(),
  logoUrl: z.string().optional().nullable(),
  logoKey: z.string().max(512).optional().nullable(),
  productImageUrl: z.string().optional().nullable(),
  productImageKey: z.string().max(512).optional().nullable(),
});

const base = {
  name: "مطعم برجر",
  field: "مطاعم",
  heroType: "product" as const,
  colorPrimary: "#E8503A",
  colorSecondary: "#1B2559",
  colorAccent: "#1B2559",
  logoUrl: "https://example.com/logo.png",
  logoKey: "user-1/logo.png",
};

describe("business save without product image", () => {
  it("يقبل الحفظ مع صورة منتج = null دون كسر بقية الحقول", () => {
    const parsed = businessInput.parse({
      ...base,
      productImageUrl: null,
      productImageKey: null,
    });
    expect(parsed.productImageUrl).toBeNull();
    expect(parsed.productImageKey).toBeNull();
    expect(parsed.name).toBe("مطعم برجر");
    expect(parsed.logoUrl).toBe("https://example.com/logo.png");
    expect(parsed.colorPrimary).toBe("#E8503A");
  });

  it("يقبل الحفظ مع حذف حقلي صورة المنتج تماماً", () => {
    const parsed = businessInput.parse({ ...base });
    expect(parsed.productImageUrl).toBeUndefined();
    expect(parsed.productImageKey).toBeUndefined();
    expect(parsed.field).toBe("مطاعم");
    expect(parsed.heroType).toBe("product");
  });

  it("يحافظ على بقية الحقول عند نشاط خدمات بلا صورة منتج", () => {
    const parsed = businessInput.parse({
      ...base,
      heroType: "service",
      field: "استشارات",
      productImageUrl: null,
      productImageKey: null,
    });
    expect(parsed.heroType).toBe("service");
    expect(parsed.field).toBe("استشارات");
    expect(parsed.colorAccent).toBe("#1B2559");
  });
});
