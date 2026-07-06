import { describe, it, expect } from "vitest";
import { buildPrompt, type Biz } from "../shared/promptEngine";

// ============================================================
// مصفوفة شاملة: عنصر مرفوع من الكتالوج (selectedProduct) عبر كل أنواع المحتوى،
// لكل تركيبات النشاط: منتج طعام، منتج غير طعامي، خدمة.
// المطلوب التأكد منه في كل حالة:
//  1) قفل العنصر (SELECTED ITEM LOCK) يظهر دائماً.
//  2) اسم العنصر المرفوع يُحقن حرفياً في البرومبت.
//  3) الاستناد التلقائي (IDEA GROUNDING) لا يُفعّل (العنصر يتجاوزه).
//  4) النوع الطعامي يُفعّل مسار الطعام؛ غير الطعامي لا يُفعّله.
// ============================================================

const TYPES = ["snap", "carousel", "offer", "testimonial", "beforeafter", "faq", "launch", "myth", "occasion"] as const;
// أوضاع متعددة لتغطية المسار العربي (default) والمسار المفاهيمي (conceptual)
const MODES = ["default", "conceptual"] as const;

const baseBiz = (over: Partial<Biz> = {}): Biz => ({
  name: "علامتي",
  field: "منتجات",
  desc: "وصف عام للنشاط",
  tone: "ودّي",
  heroType: "product",
  colors: { p: "#E8503A", s: "#1B2559", a: "#1B2559" },
  ...over,
});

// ---- منتج طعامي مرفوع ----
describe("عنصر طعام مرفوع من الكتالوج — كل الأنواع", () => {
  for (const type of TYPES) {
    for (const mode of MODES) {
      it(`[${type}/${mode}] يقفل العنصر ويحترم اسمه حرفياً`, () => {
        const biz = baseBiz({
          heroType: "product",
          desc: "مطعم وجبات سريعة",
          selectedProduct: "تشيز برجر",
        });
        const prompt = buildPrompt("", type, mode, "instagram", biz);
        expect(prompt).toContain("SELECTED ITEM LOCK");
        expect(prompt).toContain("تشيز برجر");
        expect(prompt).not.toContain("IDEA GROUNDING");
      });
    }
  }
});

// ---- منتج غير طعامي مرفوع ----
describe("منتج غير طعامي مرفوع من الكتالوج — كل الأنواع", () => {
  for (const type of TYPES) {
    for (const mode of MODES) {
      it(`[${type}/${mode}] يقفل العنصر ويحترم اسمه حرفياً`, () => {
        const biz = baseBiz({
          heroType: "product",
          desc: "متجر إلكترونيات",
          selectedProduct: "سماعة لاسلكية برو",
        });
        const prompt = buildPrompt("", type, mode, "instagram", biz);
        expect(prompt).toContain("SELECTED ITEM LOCK");
        expect(prompt).toContain("سماعة لاسلكية برو");
        expect(prompt).not.toContain("IDEA GROUNDING");
      });
    }
  }

  it("[beforeafter/conceptual] منتج غير طعامي يأخذ مسار المنتج لا الطعام", () => {
    const biz = baseBiz({
      heroType: "product",
      desc: "متجر إلكترونيات",
      selectedProduct: "سماعة لاسلكية برو",
    });
    const prompt = buildPrompt("", "beforeafter", "conceptual", "instagram", biz);
    expect(prompt).toContain("PRODUCT BEFORE/AFTER");
    expect(prompt).not.toContain("FOOD BEFORE/AFTER");
  });
});

// ---- خدمة مرفوعة ----
describe("خدمة مرفوعة من الكتالوج — كل الأنواع", () => {
  for (const type of TYPES) {
    for (const mode of MODES) {
      it(`[${type}/${mode}] يقفل الخدمة ويحترم اسمها حرفياً`, () => {
        const biz = baseBiz({
          heroType: "service",
          field: "خدمات",
          desc: "صالون تجميل نسائي",
          selectedProduct: "جلسة عناية بالبشرة",
        });
        const prompt = buildPrompt("", type, mode, "instagram", biz);
        expect(prompt).toContain("SELECTED ITEM LOCK");
        expect(prompt).toContain("جلسة عناية بالبشرة");
        expect(prompt).not.toContain("IDEA GROUNDING");
      });
    }
  }

  it("[beforeafter/conceptual] خدمة تأخذ مسار الخدمة", () => {
    const biz = baseBiz({
      heroType: "service",
      field: "خدمات",
      desc: "غسيل سيارات",
      selectedProduct: "غسيل خارجي وتلميع",
    });
    const prompt = buildPrompt("", "beforeafter", "conceptual", "instagram", biz);
    expect(prompt).toContain("SERVICE BEFORE/AFTER");
    expect(prompt).not.toContain("FOOD BEFORE/AFTER");
  });
});

// ---- ثبات: نفس المدخلات تنتج نفس البرومبت لكل نوع ----
describe("حتمية المخرجات مع عنصر مرفوع لكل الأنواع", () => {
  for (const type of TYPES) {
    it(`[${type}] نفس المدخلات → برومبت ثابت`, () => {
      const biz = baseBiz({ selectedProduct: "منتج مميز", desc: "متجر هدايا" });
      const a = buildPrompt("فكرة ثابتة", type, "conceptual", "instagram", biz);
      const b = buildPrompt("فكرة ثابتة", type, "conceptual", "instagram", biz);
      expect(a).toBe(b);
    });
  }
});
