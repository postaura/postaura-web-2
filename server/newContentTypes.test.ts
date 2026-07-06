import { describe, it, expect } from "vitest";
import { buildPrompt, TN, TI, SUGG, type Biz } from "../shared/promptEngine";

// الأنواع الثلاثة الجديدة: إطلاق منتج / تصحيح خرافة / تهنئة
const NEW_TYPES = ["launch", "myth", "occasion"] as const;

const biz: Biz = {
  name: "متجر الأناقة",
  field: "متجر ملابس",
  desc: "ملابس عصرية فاخرة",
  tone: "راقٍ",
  heroType: "product",
  colors: { p: "#E8503A", s: "#1B2559", a: "#1B2559" },
};

describe("أنواع المحتوى الجديدة — التعريف الكامل في المحرك", () => {
  it("كل نوع جديد له اسم حقن (TN) غير فارغ", () => {
    for (const t of NEW_TYPES) {
      expect(TN[t]).toBeTruthy();
      expect(TN[t].length).toBeGreaterThan(2);
    }
  });

  it("كل نوع جديد له تعليمات برومبت (TI) غير فارغة", () => {
    for (const t of NEW_TYPES) {
      expect(TI[t]).toBeTruthy();
      expect(TI[t].length).toBeGreaterThan(10);
    }
  });

  it("كل نوع جديد له اقتراحات (SUGG) بأربعة عناصر", () => {
    for (const t of NEW_TYPES) {
      expect(Array.isArray(SUGG[t])).toBe(true);
      expect(SUGG[t].length).toBe(4);
    }
  });
});

describe("أنواع المحتوى الجديدة — حقن طبقة CONTENT-TYPE في البرومبت", () => {
  it("نوع الإطلاق يحقن طبقة LAUNCH في النمط المفاهيمي", () => {
    const p = buildPrompt("منتج جديد", "launch", "conceptual", "ig_post", biz);
    expect(p).toContain("LAUNCH");
  });

  it("نوع تصحيح الخرافة يحقن طبقة MYTH في النمط المفاهيمي", () => {
    const p = buildPrompt("خرافة شائعة", "myth", "conceptual", "ig_post", biz);
    expect(p).toContain("MYTH");
  });

  it("نوع التهنئة يحقن طبقة OCCASION في النمط المفاهيمي", () => {
    const p = buildPrompt("عيد الفطر", "occasion", "conceptual", "ig_post", biz);
    expect(p).toContain("OCCASION");
  });

  it("كل نوع جديد ينتج برومبت غير فارغ في الأنماط الأخرى (لا يكسر المحرك)", () => {
    for (const mode of ["conceptual_services", "inqilab", "dawaran", "hurr"]) {
      for (const t of NEW_TYPES) {
        const p = buildPrompt("فكرة اختبار", t, mode, "ig_post", { ...biz, colorHint: "navy" });
        expect(typeof p).toBe("string");
        expect(p.length).toBeGreaterThan(50);
      }
    }
  });
});
