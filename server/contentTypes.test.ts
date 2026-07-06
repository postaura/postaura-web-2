import { describe, expect, it } from "vitest";
import { buildPrompt, TYPES, TN, TI, type Biz } from "../shared/promptEngine";

const biz: Biz = {
  name: "علامة اختبار",
  field: "صالون تجميل",
  desc: "خدمات عناية وتجميل",
  tone: "راقٍ",
  heroType: "service",
  colors: { p: "#E8503A", s: "#1B2559", a: "#F5A623" },
};

// نمط مفاهيمي معتمد يحقن طبقة نوع المحتوى (CONTENT-TYPE LAYER) ونص الشهادة الحقيقي.
const SHARED_MODE = "conceptual";

describe("أنواع المحتوى الجديدة — البنية", () => {
  it("الأنواع الستة فقط معرّفة في TYPES", () => {
    const ids = TYPES.map((t) => t.id).sort();
    expect(ids).toEqual(["beforeafter", "carousel", "faq", "offer", "snap", "testimonial"]);
  });

  it("الأنواع المحذوفة لم تعد موجودة", () => {
    const ids = TYPES.map((t) => t.id);
    for (const removed of ["post", "ad", "hooks", "script", "email", "plan", "prod_desc", "general"]) {
      expect(ids).not.toContain(removed);
    }
  });

  it("كل نوع له اسم (TN) وقاعدة (TI)", () => {
    for (const t of TYPES) {
      expect(TN[t.id]).toBeTruthy();
      expect(TI[t.id]).toBeTruthy();
    }
  });
});

describe("أنواع المحتوى الجديدة — حقن القاعدة والاسم في الأمر", () => {
  it("[snap] النوع الافتراضي يولّد برومبت سليماً", () => {
    const prompt = buildPrompt("عرض خاص", "snap", SHARED_MODE, "ig_story", biz);
    expect(prompt.length).toBeGreaterThan(200);
    expect(prompt).toContain(biz.name);
  });

  it("[carousel] يحقن طبقة الكاروسيل", () => {
    const prompt = buildPrompt("دليل خطوة بخطوة", "carousel", SHARED_MODE, "ig_post", biz);
    expect(prompt).toContain("CAROUSEL");
  });

  it("[offer] يحقن طبقة العرض السعري", () => {
    const prompt = buildPrompt("خصم محدود", "offer", SHARED_MODE, "ig_post", biz);
    expect(prompt).toContain("PRICE OFFER");
  });

  it("[testimonial] يحقن طبقة شهادة العميل ويمنع اختلاق الآراء", () => {
    const prompt = buildPrompt("رأي عميل", "testimonial", SHARED_MODE, "ig_post", biz);
    expect(prompt).toContain("TESTIMONIAL");
  });

  it("[beforeafter] يحقن طبقة قبل/بعد", () => {
    const prompt = buildPrompt("نتيجة الخدمة", "beforeafter", SHARED_MODE, "ig_post", biz);
    expect(prompt).toContain("BEFORE");
  });

  it("[faq] يحقن طبقة كسر الاعتراض", () => {
    const prompt = buildPrompt("ليش سعرنا يستاهل", "faq", SHARED_MODE, "ig_post", biz);
    expect(prompt).toContain("OBJECTION");
  });
});

describe("شهادة العميل — حقن النص الحقيقي من المستخدم", () => {
  const customerQuote = "تجربة ممتازة، الخدمة سريعة والنتيجة فوق التوقع — أحمد";

  it("يحقن نص الشهادة حرفياً عند type=testimonial", () => {
    const prompt = buildPrompt("رأي عميل", "testimonial", SHARED_MODE, "ig_post", biz, customerQuote);
    expect(prompt).toContain(customerQuote);
  });

  it("لا يحقن نص الشهادة لأنواع المحتوى الأخرى", () => {
    const prompt = buildPrompt("فكرة", "offer", SHARED_MODE, "ig_post", biz, customerQuote);
    expect(prompt).not.toContain(customerQuote);
  });

  it("يتجاهل النص الفارغ/المسافات (لا يحقن نص شهادة)", () => {
    const prompt = buildPrompt("رأي عميل", "testimonial", SHARED_MODE, "ig_post", biz, "   ");
    expect(prompt).not.toContain("VERBATIM customer testimonial");
  });
});
