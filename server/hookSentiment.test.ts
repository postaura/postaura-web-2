import { describe, it, expect } from "vitest";
import { buildPrompt, type Biz } from "../shared/promptEngine";
import { PLAN_SYSTEM } from "./_core/carousel";

// ============================================================
// ضابط القطبية الإيجابية للهوك (HOOK SENTIMENT POLARITY)
// يجب أن يُحقن في الطبقتين: المفرد (promptEngine)
// + الكاروسيل (carousel). والشرط: يظهر عند وجود منتج مختار من الكتالوج،
// وهو توجيه دلالي فقط لا يقيّد الإبداع.
// ============================================================

const POLARITY_MARKER = "HOOK SENTIMENT POLARITY";

const baseBiz = (over: Partial<Biz> = {}): Biz => ({
  name: "علامتي",
  field: "منتجات",
  desc: "وصف عام للنشاط",
  tone: "ودّي",
  heroType: "product",
  colors: { p: "#E8503A", s: "#1B2559", a: "#1B2559" },
  ...over,
});

describe("المسار المفرد — promptEngine (طبقة المنتج المختار)", () => {
  it("يحقن ضابط القطبية الإيجابية عند وجود منتج مختار", () => {
    const biz = baseBiz({ selectedProduct: "قهوة مختصة" });
    const prompt = buildPrompt("", "snap", "default", "instagram", biz);
    expect(prompt).toContain(POLARITY_MARKER);
    // أمثلة الاتجاه الدلالي حاضرة كتوجيه (لا قائمة جامدة)
    expect(prompt).toContain("خفيف على القلب");
    // نص التأكيد على عدم تقييد الإبداع موجود
    expect(prompt).toContain("does NOT limit creativity");
  });

  it("لا يحقن الضابط (طبقة المنتج) عند غياب منتج مختار", () => {
    const biz = baseBiz({ selectedProduct: "" });
    const prompt = buildPrompt("فكرة عامة", "snap", "default", "instagram", biz);
    expect(prompt).not.toContain(POLARITY_MARKER);
  });
});

describe("مسار الكاروسيل — carousel (نظام المخطّط)", () => {
  it("يحتوي نظام الكاروسيل على ضابط القطبية الإيجابية", () => {
    expect(PLAN_SYSTEM).toContain(POLARITY_MARKER);
    expect(PLAN_SYSTEM).toContain("خفيف على القلب");
    expect(PLAN_SYSTEM).toContain("does NOT limit creativity");
  });
});

describe("الضابط توجيه دلالي لا يقيّد الإبداع", () => {
  it("المسار المفرد يبقي الهوك حرّاً وإبداعياً (لا يلغي حرية الصياغة)", () => {
    const biz = baseBiz({ selectedProduct: "ساعة فاخرة" });
    const prompt = buildPrompt("", "snap", "default", "instagram", biz);
    // ما زال يصرّح بأن الهوك إبداعي وحر
    expect(prompt).toContain("CREATIVE and FREE");
    // ولا يفرض قائمة كلمات جامدة
    expect(prompt).toContain("NOT a fixed word list");
  });
});
