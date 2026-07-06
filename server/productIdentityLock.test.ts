import { describe, it, expect } from "vitest";
import { buildPrompt, MODES, TYPES, type Biz } from "../shared/promptEngine";

const ALL_MODE_IDS = MODES.map((m: { id: string }) => m.id);
const ALL_TYPE_IDS = TYPES.map((t: { id: string }) => t.id);

// منتج مختار من الكتالوج + صورة منتج مرفوعة فعلاً
const pickedWithImage: Biz = {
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

describe("قفل هوية المنتج المرفوع من الكتالوج يصل لكل الأنماط الخمسة بنفس القواعد", () => {
  it("الطبقة المشتركة PRODUCT SHOWCASE + IDENTITY LOCK تُحقن في كل نمط", () => {
    for (const mode of ALL_MODE_IDS) {
      const p = buildPrompt("", "snap", mode, "ig_post", pickedWithImage);
      expect(p, `mode=${mode}`).toContain("PRODUCT SHOWCASE — SHARED BOUNDARIES");
      expect(p, `mode=${mode}`).toContain("IDENTITY LOCK");
      // منع تحويل المنتج لمنتج آخر / إعادة تصميم هويته
      expect(p, `mode=${mode}`).toContain("NEVER a different item");
      expect(p, `mode=${mode}`).toContain("must always remain unmistakably the SAME uploaded product");
    }
  });

  it("منع إتلاف/إفساد المنتج (BOUNDARY 2) في كل نمط", () => {
    for (const mode of ALL_MODE_IDS) {
      const p = buildPrompt("", "snap", mode, "ig_post", pickedWithImage);
      expect(p, `mode=${mode}`).toContain("Do NOT turn the product INTO another object");
    }
  });

  it("قفل الهوية الصارم ثابت عبر كل أنواع المحتوى لكل نمط (لا نوع يلغيه)", () => {
    for (const type of ALL_TYPE_IDS) {
      for (const mode of ALL_MODE_IDS) {
        const p = buildPrompt("فكرة ما", type, mode, "ig_post", pickedWithImage);
        expect(p, `type=${type} mode=${mode}`).toContain("IDENTITY LOCK");
        expect(p, `type=${type} mode=${mode}`).toContain("تشيز برجر");
      }
    }
  });

  it("أربعة أنماط تحقن أيضاً SACRED PRODUCT IMAGE PROTOCOL الداخلي", () => {
    for (const mode of ["conceptual", "hurr", "inqilab", "dawaran"]) {
      const p = buildPrompt("", "snap", mode, "ig_post", pickedWithImage);
      expect(p, `mode=${mode}`).toContain("SACRED PRODUCT IMAGE PROTOCOL");
    }
  });

  it("النمط الإبداعي (conceptual_services) محمي عبر الطبقة المشتركة حتى دون البروتوكول الداخلي", () => {
    const p = buildPrompt("", "snap", "conceptual_services", "ig_post", pickedWithImage);
    expect(p).toContain("IDENTITY LOCK");
    expect(p).toContain("NEVER a different item");
  });

  it("بلا منتج مختار: لا تُحقن الطبقة المشتركة (سلوك محايد)", () => {
    const noPick: Biz = { ...pickedWithImage, selectedProduct: undefined };
    for (const mode of ALL_MODE_IDS) {
      const p = buildPrompt("فكرة", "snap", mode, "ig_post", noPick);
      expect(p, `mode=${mode}`).not.toContain("PRODUCT SHOWCASE — SHARED BOUNDARIES");
    }
  });

  it("منتج مختار بلا صورة مرفوعة: تُحقن الطبقة لكن بحرية الهوية (IDENTITY FREEDOM) لا قفل الصورة", () => {
    const pickNoImg: Biz = { ...pickedWithImage, productImage: undefined };
    for (const mode of ALL_MODE_IDS) {
      const p = buildPrompt("", "snap", mode, "ig_post", pickNoImg);
      expect(p, `mode=${mode}`).toContain("PRODUCT SHOWCASE — SHARED BOUNDARIES");
      expect(p, `mode=${mode}`).toContain("IDENTITY FREEDOM");
    }
  });
});
