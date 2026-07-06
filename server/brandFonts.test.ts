import { describe, it, expect } from "vitest";
import { buildPrompt, type Biz } from "../shared/promptEngine";
import { ARABIC_FONTS } from "../shared/fonts";

const baseBiz: Biz = {
  name: "متجر الأناقة",
  field: "متجر ملابس",
  desc: "ملابس عصرية فاخرة",
  tone: "راقٍ",
  heroType: "product",
  colors: { p: "#E8503A", s: "#1B2559", a: "#1B2559" },
};

const MODES = ["conceptual_services", "inqilab", "dawaran", "conceptual", "hurr"] as const;
const FONT_MARKER = "BRAND TYPOGRAPHY";
const CONCEPTUAL_MARKER = "TYPOGRAPHY PREFERENCE (SECONDARY";

function build(biz: Biz, mode: string) {
  return buildPrompt("فكرة عامة", "snap", mode, "ig_post", { ...biz, colorHint: "navy" });
}

describe("خطوط الهوية — العزل الافتراضي (بلا اختيار = صفر تغيير)", () => {
  for (const mode of MODES) {
    it(`النمط ${mode}: بلا خطوط لا يحقن أي طبقة طباعة`, () => {
      const p = build(baseBiz, mode);
      expect(p).not.toContain(FONT_MARKER);
      expect(p).not.toContain(CONCEPTUAL_MARKER);
    });

    it(`النمط ${mode}: وجود الميزة لا يغيّر البرومبت الافتراضي بايت-ببايت`, () => {
      // نفس الـ biz بحقلي خط فارغين/معدومين يجب أن ينتج نفس برومبت biz بلا الحقلين إطلاقاً.
      const withoutFields = build(baseBiz, mode);
      const withNullFields = build({ ...baseBiz, headlineFont: null, bodyFont: null }, mode);
      const withEmptyFields = build({ ...baseBiz, headlineFont: "", bodyFont: "" }, mode);
      expect(withNullFields).toBe(withoutFields);
      expect(withEmptyFields).toBe(withoutFields);
    });
  }
});

describe("خطوط الهوية — الحقن عند الاختيار", () => {
  const cairo = ARABIC_FONTS[0]; // القاهرة
  const tajawal = ARABIC_FONTS[1]; // تجوال

  it("الأنماط غير المفاهيمية: تحقن طبقة BRAND TYPOGRAPHY باسمي الخطين", () => {
    for (const mode of ["conceptual_services", "inqilab", "dawaran", "hurr"]) {
      const p = build({ ...baseBiz, headlineFont: cairo.id, bodyFont: tajawal.id }, mode);
      expect(p).toContain(FONT_MARKER);
      expect(p).toContain(cairo.labelEn);
      expect(p).toContain(tajawal.labelEn);
    }
  });

  it("اختيار خط العناوين فقط: يحقن العنوان دون النص", () => {
    const p = build({ ...baseBiz, headlineFont: cairo.id }, "inqilab");
    expect(p).toContain(cairo.labelEn);
    expect(p).toContain("Headlines / hook text");
    expect(p).not.toContain("Body / supporting text");
  });

  it("اختيار خط النصوص فقط: يحقن النص دون العنوان", () => {
    const p = build({ ...baseBiz, bodyFont: tajawal.id }, "inqilab");
    expect(p).toContain(tajawal.labelEn);
    expect(p).toContain("Body / supporting text");
    expect(p).not.toContain("Headlines / hook text");
  });

  it("الطبقة دائماً تذيّل في النهاية (إضافة لا استبدال): البرومبت يبدأ بنفس بداية الافتراضي", () => {
    const def = build(baseBiz, "inqilab");
    const withFonts = build({ ...baseBiz, headlineFont: cairo.id, bodyFont: tajawal.id }, "inqilab");
    // البرومبت الافتراضي بالكامل بادئة للبرومبت الجديد (الطبقة مُلحقة فقط)
    expect(withFonts.startsWith(def)).toBe(true);
  });

  it("معرّف خط غير معروف يُعامل كافتراضي (لا حقن)", () => {
    const p = build({ ...baseBiz, headlineFont: "__nope__", bodyFont: "__nope__" }, "inqilab");
    expect(p).not.toContain(FONT_MARKER);
  });
});

describe("خطوط الهوية — النمط المفاهيمي يحترم قاعدة (النص ثانوي)", () => {
  const cairo = ARABIC_FONTS[0];

  it("المفاهيمي: نسخة مخفّفة لا تفرض طباعة بوستر، وتحفظ قاعدة WITHOUT text", () => {
    const p = build({ ...baseBiz, headlineFont: cairo.id, bodyFont: cairo.id }, "conceptual");
    expect(p).toContain(CONCEPTUAL_MARKER);
    expect(p).not.toContain(FONT_MARKER); // لا يستخدم الطبقة القوية
    expect(p).toContain("ONLY IF text appears");
    // قاعدة النمط الأصلية لا تزال موجودة
    expect(p).toContain("work WITHOUT text");
  });
});
