import { describe, expect, it } from "vitest";
import { buildPrompt, type Biz } from "../shared/promptEngine";

// نمط مفاهيمي يستخدم conceptualTypeLayer (حيث طُبّق تعديل قبل/بعد)
const CONCEPTUAL_MODE = "inqilab";

const serviceBiz: Biz = {
  name: "صالون لمسات",
  field: "صالون تجميل",
  desc: "قص وتصفيف وعناية بالشعر",
  tone: "راقٍ",
  heroType: "service",
  colors: { p: "#E8503A", s: "#1B2559", a: "#F5A623" },
};

// مطعم: heroType=product لكن المجال طعام → يجب أن يأخذ مسار FOOD
const foodBiz: Biz = {
  name: "برجر هاوس",
  field: "مطعم وجبات سريعة",
  desc: "برجر لحم طازج وبطاطس",
  tone: "حيوي",
  heroType: "product",
  colors: { p: "#8B5A2B", s: "#1B2559", a: "#F5A623" },
};

// منتج مادي غير غذائي
const goodsBiz: Biz = {
  name: "عطور النخبة",
  field: "متجر عطور فاخرة",
  desc: "عطور شرقية وفرنسية",
  tone: "فخم",
  heroType: "product",
  colors: { p: "#1B2559", s: "#8B5A2B", a: "#F5A623" },
};

describe("نمط قبل/بعد — التمييز بين الطعام والخدمة والمنتج المادي", () => {
  it("[طعام] يستخدم مسار FOOD: قبل = وجبة كاملة شهية، بعد = صحن انتهى بأناقة", () => {
    const prompt = buildPrompt("جربه", "beforeafter", CONCEPTUAL_MODE, "ig_post", foodBiz);
    expect(prompt).toContain("FOOD BEFORE/AFTER");
    expect(prompt).toContain("elegantly empty or near-empty clean plate");
    expect(prompt).toContain("NEVER a messy, dirty, sloppy");
  });

  it("[طعام] يمنع فرق الإضاءة كأداة تباين", () => {
    const prompt = buildPrompt("جربه", "beforeafter", CONCEPTUAL_MODE, "ig_post", foodBiz);
    expect(prompt).toContain("DO NOT fake the before/after using a LIGHTING");
    expect(prompt).toContain("Both halves MUST share the SAME high-quality lighting");
  });

  it("[طعام] لا يستخدم مسار الخدمة ولا مسار المنتج المادي", () => {
    const prompt = buildPrompt("جربه", "beforeafter", CONCEPTUAL_MODE, "ig_post", foodBiz);
    expect(prompt).not.toContain("SERVICE BEFORE/AFTER");
    expect(prompt).not.toContain("PRODUCT BEFORE/AFTER (physical goods)");
  });

  it("[خدمة] يستخدم مسار SERVICE: قبل = الموقف قبل الخدمة، بعد = النتيجة", () => {
    const prompt = buildPrompt("نتيجة", "beforeafter", CONCEPTUAL_MODE, "ig_post", serviceBiz);
    expect(prompt).toContain("SERVICE BEFORE/AFTER");
    expect(prompt).toContain("BEFORE the service is performed");
    expect(prompt).not.toContain("FOOD BEFORE/AFTER");
  });

  it("[خدمة] يمنع فرق الإضاءة كأداة تباين", () => {
    const prompt = buildPrompt("نتيجة", "beforeafter", CONCEPTUAL_MODE, "ig_post", serviceBiz);
    expect(prompt).toContain("DO NOT fake the before/after using a LIGHTING");
  });

  it("[منتج مادي] يستخدم مسار PRODUCT: قبل = موقف العميل بلا المنتج", () => {
    const prompt = buildPrompt("مشكلة", "beforeafter", CONCEPTUAL_MODE, "ig_post", goodsBiz);
    expect(prompt).toContain("PRODUCT BEFORE/AFTER (physical goods)");
    expect(prompt).toContain("BEFORE the product appears");
    expect(prompt).toContain("The product must NEVER look bad");
  });

  it("[منتج مادي] يمنع فرق الإضاءة ولا يستخدم مساري الطعام/الخدمة", () => {
    const prompt = buildPrompt("مشكلة", "beforeafter", CONCEPTUAL_MODE, "ig_post", goodsBiz);
    expect(prompt).toContain("DO NOT fake the before/after using a LIGHTING");
    expect(prompt).not.toContain("FOOD BEFORE/AFTER");
    expect(prompt).not.toContain("SERVICE BEFORE/AFTER");
  });

  it("لا يحقن طبقة قبل/بعد لأنواع أخرى (offer)", () => {
    const prompt = buildPrompt("خصم", "offer", CONCEPTUAL_MODE, "ig_post", foodBiz);
    expect(prompt).not.toContain("FOOD BEFORE/AFTER");
    expect(prompt).not.toContain("PRODUCT BEFORE/AFTER");
    expect(prompt).not.toContain("SERVICE BEFORE/AFTER");
  });
});
