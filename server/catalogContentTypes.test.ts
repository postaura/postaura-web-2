import { describe, it, expect } from "vitest";
import { buildPrompt, TYPES, type Biz } from "../shared/promptEngine";

const MODES = ["conceptual", "conceptual_services", "inqilab", "dawaran", "hurr"];

const productBiz: Biz = {
  name: "مطعم برجر",
  field: "مطعم وجبات سريعة",
  desc: "برجر لحم طازج",
  tone: "ودود",
  heroType: "product",
  colors: { p: "#27A4E0", s: "#0B2942", a: "#0B2942" },
  logo: "https://example.com/logo.png",
  productImage: "https://example.com/burger.png",
  selectedProduct: "تشيز برجر",
};

const serviceBiz: Biz = {
  name: "عيادة الابتسامة",
  field: "عيادة طبية",
  desc: "تجميل وزراعة الأسنان",
  tone: "احترافي",
  heroType: "service",
  colors: { p: "#E8503A", s: "#1B2559", a: "#1B2559" },
  logo: "https://example.com/logo.png",
  selectedProduct: "زراعة الأسنان",
};

const ALL_TYPE_IDS = TYPES.map((t: { id: string }) => t.id);

describe("قفل العنصر المختار من الكتالوج يصل لكل أنواع المحتوى (منتج)", () => {
  it("SELECTED ITEM LOCK + اسم العنصر يظهران في كل نوع وكل نمط", () => {
    for (const type of ALL_TYPE_IDS) {
      for (const m of MODES) {
        const p = buildPrompt("", type, m, "ig_post", productBiz);
        expect(p, `type=${type} mode=${m}`).toContain("SELECTED ITEM LOCK");
        expect(p, `type=${type} mode=${m}`).toContain("تشيز برجر");
      }
    }
  });
});

describe("قفل العنصر المختار من الكتالوج يصل لكل أنواع المحتوى (خدمة)", () => {
  it("SELECTED ITEM LOCK + اسم الخدمة يظهران في كل نوع وكل نمط", () => {
    for (const type of ALL_TYPE_IDS) {
      for (const m of MODES) {
        const p = buildPrompt("", type, m, "ig_post", serviceBiz);
        expect(p, `type=${type} mode=${m}`).toContain("SELECTED ITEM LOCK");
        expect(p, `type=${type} mode=${m}`).toContain("زراعة الأسنان");
      }
    }
  });
});

describe("ربط أنواع المحتوى بالعنصر المختار كبطل (خرافة/كاروسيل/تهنئة)", () => {
  it("كاروسيل: المنتج المختار بطل (PRODUCT) والخدمة (SERVICE)", () => {
    for (const m of MODES) {
      const pp = buildPrompt("", "carousel", m, "ig_post", productBiz);
      expect(pp).toContain("the chosen PRODUCT");
      const ps = buildPrompt("", "carousel", m, "ig_post", serviceBiz);
      expect(ps).toContain("the chosen SERVICE");
    }
  });

  it("خرافة: التباين بين الخرافة والحقيقة + البطل المختار", () => {
    for (const m of MODES) {
      const pp = buildPrompt("", "myth", m, "ig_post", productBiz);
      expect(pp).toContain("MYTH vs FACT");
      expect(pp).toContain("the chosen PRODUCT");
      const ps = buildPrompt("", "myth", m, "ig_post", serviceBiz);
      expect(ps).toContain("the chosen SERVICE");
    }
  });

  it("تهنئة: العنصر المختار يظهر كبطل ضمن الاحتفال", () => {
    for (const m of MODES) {
      const pp = buildPrompt("عيد الفطر", "occasion", m, "ig_post", productBiz);
      expect(pp).toContain("OCCASION / GREETING");
      expect(pp).toContain("the chosen PRODUCT");
      const ps = buildPrompt("عيد الفطر", "occasion", m, "ig_post", serviceBiz);
      expect(ps).toContain("the chosen SERVICE");
    }
  });
});

describe("قبل/بعد وإطلاق وعرض مع العنصر المختار", () => {
  it("قبل/بعد طعام يستخدم مسار FOOD ولا يُتلف المنتج", () => {
    const p = buildPrompt("", "beforeafter", "inqilab", "ig_post", productBiz);
    expect(p).toContain("FOOD BEFORE/AFTER");
  });

  it("قبل/بعد خدمة يستخدم مسار SERVICE", () => {
    const p = buildPrompt("", "beforeafter", "inqilab", "ig_post", serviceBiz);
    expect(p).toContain("SERVICE BEFORE/AFTER");
  });

  it("إطلاق يبقي المنتج/الخدمة بطلاً", () => {
    for (const biz of [productBiz, serviceBiz]) {
      const p = buildPrompt("", "launch", "conceptual", "ig_post", biz);
      expect(p).toContain("PRODUCT/SERVICE LAUNCH");
    }
  });
});
