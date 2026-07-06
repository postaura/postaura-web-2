import { describe, it, expect } from "vitest";
import { buildPrompt, type Biz } from "../shared/promptEngine";

// نشاط عام يبيع عدة أصناف دون تحديد موديل بعينه (سيناريو العميل الذي ذكره المستخدم)
const genericBiz: Biz = {
  name: "متجر التقنية",
  field: "إلكترونيات وأجهزة كهربائية",
  desc: "نبيع منتجات إلكترونية وكهربائية متنوعة للمنزل والمكتب",
  tone: "ودّي",
  heroType: "product",
  colors: { p: "#E8503A", s: "#1B2559", a: "#1B2559" },
};

describe("حقن العنصر المختار من المكتبة (SELECTED ITEM LOCK)", () => {
  it("يحقن قفل العنصر المختار عند تمرير selectedProduct", () => {
    const biz: Biz = { ...genericBiz, selectedProduct: "مكواة بخار فيليبس 2400 واط" };
    const prompt = buildPrompt("", "snap", "creative", "ig_post", biz);
    expect(prompt).toContain("SELECTED ITEM LOCK");
    expect(prompt).toContain("مكواة بخار فيليبس 2400 واط");
  });

  it("يمنع منعاً باتاً اختراع منتج آخر عند وجود عنصر مختار", () => {
    const biz: Biz = { ...genericBiz, selectedProduct: "خلاط كهربائي" };
    const prompt = buildPrompt("", "snap", "creative", "ig_post", biz);
    expect(prompt).toContain("ممنوع منعاً باتاً اختراع");
  });

  it("يتجاوز IDEA GROUNDING عند وجود عنصر مختار (لا يختار صنفاً وهمياً من الوصف)", () => {
    const biz: Biz = { ...genericBiz, selectedProduct: "مكنسة لاسلكية" };
    const prompt = buildPrompt("", "snap", "creative", "ig_post", biz);
    expect(prompt).not.toContain("IDEA GROUNDING — AUTO-DERIVE FROM BUSINESS");
  });

  it("يدمج فكرة المستخدم الحقيقية مع قفل العنصر المختار", () => {
    const biz: Biz = { ...genericBiz, selectedProduct: "مكواة بخار" };
    const prompt = buildPrompt("عرض خاص لنهاية الأسبوع بخصم 30%", "snap", "creative", "ig_post", biz);
    expect(prompt).toContain("SELECTED ITEM LOCK");
    expect(prompt).toContain("عرض خاص لنهاية الأسبوع");
  });
});

describe("حارس الوصف العام (IDEA GROUNDING) عند غياب عنصر مختار", () => {
  it("يفعّل IDEA GROUNDING عند فكرة ضعيفة ووصف عام", () => {
    const prompt = buildPrompt("", "snap", "creative", "ig_post", genericBiz);
    expect(prompt).toContain("IDEA GROUNDING — AUTO-DERIVE FROM BUSINESS");
  });

  it("يمنع اختراع علامة/موديل/منتج محدد بالاسم غير مذكور", () => {
    const prompt = buildPrompt("", "snap", "creative", "ig_post", genericBiz);
    expect(prompt).toContain("ممنوع اختراع علامة تجارية أو موديل");
  });

  it("يطلب التنويع بين التوليدات حتى لا يتكرر نفس الصنف", () => {
    const prompt = buildPrompt("", "snap", "creative", "ig_post", genericBiz);
    expect(prompt).toContain("نوّع الاختيار بين التوليدات");
  });

  it("لا يفعّل قفل العنصر المختار عندما لا يوجد selectedProduct", () => {
    const prompt = buildPrompt("", "snap", "creative", "ig_post", genericBiz);
    expect(prompt).not.toContain("SELECTED ITEM LOCK");
  });
});
