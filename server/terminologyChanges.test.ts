import { describe, it, expect } from "vitest";
import { ar, en } from "../client/src/lib/i18n/base";

/**
 * يثبّت دفعة تصحيح المصطلحات والأماكن التي طلبها المستخدم:
 * 1) عنصر القائمة الجانبية الجديد "ربط وسائل التواصل" بدل "دليل الأنماط".
 * 2) نص خيار الرفع في المولّد يصبح "رفع منتج/خدمة من الكتالوج".
 * 4) حذف عبارة "بدل اختيار صنف عشوائي قد لا تبيعه" من نص الكتالوج التوضيحي.
 */
describe("Terminology & placement fixes", () => {
  it("adds the new sidebar key app.nav.social in both languages", () => {
    expect(ar["app.nav.social"]).toBe("ربط وسائل التواصل");
    expect(en["app.nav.social"]).toBe("Connect social media");
  });

  it("renames the generator upload option to product-only catalog wording", () => {
    expect(ar["gen.product.fromLibrary"]).toBe("رفع منتج من الكتالوج");
    expect(en["gen.product.fromLibrary"]).toContain("catalog");
    // لم يعد يذكر الخدمة ولا "مكتبتي"
    expect(ar["gen.product.fromLibrary"]).not.toContain("مكتبتي");
    expect(ar["gen.product.fromLibrary"]).not.toContain("خدمة");
    expect(en["gen.product.fromLibrary"]).not.toContain("service");
  });

  it("removes the 'random item you may not sell' phrase and service mention from catalog hint", () => {
    expect(ar["products.whyHint"]).not.toContain("بدل اختيار صنف عشوائي");
    expect(ar["products.whyHint"]).not.toContain("قد لا تبيعه");
    expect(en["products.whyHint"]).not.toContain("random item");
    // تنظيف ذكر الخدمة من سياق الكتالوج
    expect(ar["products.whyHint"]).not.toContain("خدمتك");
    expect(ar["products.whyHint"]).toContain("يصمّم النظام لمنتجك الحقيقي");
  });

  it("renames the catalog page title to product-only wording", () => {
    expect(ar["app.nav.products"]).toBe("كتالوج المنتجات");
    expect(ar["products.title"]).toBe("كتالوج المنتجات");
    expect(en["app.nav.products"]).toBe("Products catalog");
    expect(en["products.title"]).toBe("Products catalog");
    // لا أثر للخدمة في عناوين الكتالوج
    expect(ar["products.title"]).not.toContain("خدم");
    expect(ar["app.nav.products"]).not.toContain("خدم");
  });

  it("keeps social connect button/status labels intact (connect → connected)", () => {
    expect(ar["social.tConnect"]).toBe("ربط");
    expect(ar["social.tConnected"]).toBe("مربوط");
  });
});
