import { describe, it, expect } from "vitest";
import { buildOfferText } from "../client/src/lib/buildOfferText";

describe("buildOfferText - دمج حقول العرض المنفصلة", () => {
  it("يدمج كل الحقول مع العملة بالصيغة المنظّمة", () => {
    const out = buildOfferText({
      product: "اشتراك سنوي بريميوم",
      extras: "يشمل التوصيل المجاني",
      oldPrice: "1200",
      newPrice: "900",
      currency: "ر.س",
    });
    expect(out).toBe(
      "المنتج/الخدمة: اشتراك سنوي بريميوم | الإضافات: يشمل التوصيل المجاني | السعر السابق: 1200 ر.س | السعر الحالي: 900 ر.س",
    );
  });

  it("يُرجع نصاً فارغاً عند ترك كل الحقول فارغة (لا اختلاق سعر)", () => {
    const out = buildOfferText({
      product: "",
      extras: "",
      oldPrice: "",
      newPrice: "",
      currency: "",
    });
    expect(out).toBe("");
  });

  it("لا يضيف العملة عندما لا يُكتب سعر (العملة اختيارية)", () => {
    const out = buildOfferText({
      product: "حقيبة جلد",
      extras: "",
      oldPrice: "",
      newPrice: "",
      currency: "USD",
    });
    expect(out).toBe("المنتج/الخدمة: حقيبة جلد");
    expect(out).not.toContain("USD");
  });

  it("يُلحق العملة بالسعر الحالي فقط عند غياب السعر السابق", () => {
    const out = buildOfferText({
      product: "",
      extras: "",
      oldPrice: "",
      newPrice: "49",
      currency: "د.ك",
    });
    expect(out).toBe("السعر الحالي: 49 د.ك");
  });

  it("يتعامل مع السعر بدون اختيار عملة (يكتب الرقم فقط)", () => {
    const out = buildOfferText({
      product: "",
      extras: "",
      oldPrice: "200",
      newPrice: "150",
      currency: "",
    });
    expect(out).toBe("السعر السابق: 200 | السعر الحالي: 150");
  });

  it("يتجاهل الفراغات الزائدة في المدخلات", () => {
    const out = buildOfferText({
      product: "  منتج  ",
      extras: "   ",
      oldPrice: "  100 ",
      newPrice: " 80 ",
      currency: "  $ ",
    });
    expect(out).toBe("المنتج/الخدمة: منتج | السعر السابق: 100 $ | السعر الحالي: 80 $");
  });
});
