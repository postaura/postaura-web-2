import { describe, it, expect } from "vitest";
import { buildPrompt, type Biz } from "../shared/promptEngine";

const MODES = ["conceptual", "conceptual_services", "inqilab", "dawaran", "hurr"];

const serviceBiz: Biz = {
  name: "عيادة الابتسامة",
  field: "عيادة طبية",
  desc: "عيادة أسنان متخصصة في تجميل وزراعة الأسنان",
  tone: "احترافي",
  heroType: "service",
  colors: { p: "#E8503A", s: "#1B2559", a: "#1B2559" },
};

const foodProductBiz: Biz = {
  name: "مطعم برجر",
  field: "مطعم وجبات سريعة",
  desc: "برجر لحم طازج وتشيز برجر",
  tone: "ودود",
  heroType: "product",
  colors: { p: "#27A4E0", s: "#0B2942", a: "#0B2942" },
  logo: "https://example.com/logo.png",
  productImage: "https://example.com/burger.png",
  selectedProduct: "تشيز برجر",
};

const goodsProductBiz: Biz = {
  name: "متجر الأناقة",
  field: "متجر ملابس",
  desc: "ملابس عصرية فاخرة",
  tone: "راقٍ",
  heroType: "product",
  colors: { p: "#E8503A", s: "#1B2559", a: "#1B2559" },
};

describe("بنية سؤال/جواب (faq) — السؤال والجواب كعنصرين مرئيين", () => {
  it("كل الأنماط تفرض إخراج سؤال + جواب كعنصرين نصيين (NON-NEGOTIABLE)", () => {
    for (const m of MODES) {
      const p = buildPrompt("هل يستاهل؟", "faq", m, "ig_story", foodProductBiz);
      expect(p).toContain("CONTENT-TYPE LAYER — Q&A / OBJECTION BREAK");
      expect(p).toContain("QUESTION");
      expect(p).toContain("ANSWER");
      expect(p).toContain("NON-NEGOTIABLE");
    }
  });

  it("يمنع استخدام اسم المنتج وحده كجواب", () => {
    for (const m of MODES) {
      const p = buildPrompt("هل يستاهل؟", "faq", m, "ig_story", foodProductBiz);
      expect(p).toContain("FORBIDDEN to use the product/service NAME alone");
    }
  });

  it("الجواب والسؤال متمايزان بصرياً (ليس عنوان + عنوان فرعي)", () => {
    for (const m of MODES) {
      const p = buildPrompt("هل يستاهل؟", "faq", m, "ig_story", goodsProductBiz);
      expect(p).toContain("VISUALLY DIFFERENTIATED");
      expect(p).toContain("NOT as a single headline plus a subtitle");
    }
  });

  it("مسار المنتج يستخدم تأطير PRODUCT Q&A", () => {
    for (const m of MODES) {
      const p = buildPrompt("هل يستاهل؟", "faq", m, "ig_story", foodProductBiz);
      expect(p).toContain("PRODUCT Q&A");
      expect(p).not.toContain("SERVICE Q&A");
    }
  });

  it("مسار الخدمة يستخدم تأطير SERVICE Q&A", () => {
    for (const m of MODES) {
      const p = buildPrompt("هل التكلفة مرتفعة؟", "faq", m, "ig_post", serviceBiz);
      expect(p).toContain("SERVICE Q&A");
      expect(p).not.toContain("PRODUCT Q&A");
    }
  });

  it("يعمل مع العنصر المختار من الكتالوج (تشيز برجر) دون جعله الجواب", () => {
    const p = buildPrompt("هل يستاهل؟", "faq", "inqilab", "ig_story", foodProductBiz);
    // قفل العنصر المختار محفوظ
    expect(p).toContain("تشيز برجر");
    // والبنية مفروضة
    expect(p).toContain("QUESTION");
    expect(p).toContain("ANSWER");
  });

  it("لا يفرض اختلاق أسعار أو ضمانات", () => {
    const p = buildPrompt("هل يستاهل؟", "faq", "hurr", "ig_story", foodProductBiz);
    expect(p).toContain("Do NOT fabricate specific prices");
  });
});
