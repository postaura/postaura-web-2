import { describe, it, expect } from "vitest";
import { buildPrompt, type Biz } from "../shared/promptEngine";
import {
  ARABIC_FONTS,
  LATIN_FONTS,
  ALL_FONTS,
  FONT_BY_ID,
  fontsForScript,
  fontLabel,
  fontDesc,
  fontLabelEn,
} from "../shared/fonts";

const baseBiz: Biz = {
  name: "Elegance Store",
  field: "fashion store",
  desc: "modern premium clothing",
  tone: "premium",
  heroType: "product",
  colors: { p: "#E8503A", s: "#1B2559", a: "#1B2559" },
};

function build(biz: Biz, mode: string) {
  return buildPrompt("general idea", "snap", mode, "ig_post", { ...biz, colorHint: "navy" });
}

describe("الخطوط اللاتينية العالمية — سلامة الكتالوج", () => {
  it("توجد خطوط لاتينية ومرتبطة بالمشاهير العالميين", () => {
    expect(LATIN_FONTS.length).toBeGreaterThanOrEqual(10);
    const ids = LATIN_FONTS.map((f) => f.id);
    // عيّنة من الخطوط المعتمدة يجب أن تكون موجودة
    for (const must of ["helvetica", "futura", "gotham", "montserrat", "didot"]) {
      expect(ids).toContain(must);
    }
    expect(LATIN_FONTS.length).toBe(20);
  });

  it("جميع المعرّفات فريدة عبر العربي واللاتيني معاً", () => {
    const ids = ALL_FONTS.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("كل خط لاتيني موسوم script=latin وله labelEn ووصف غير فارغ", () => {
    for (const f of LATIN_FONTS) {
      expect(f.script).toBe("latin");
      expect(f.labelEn.length).toBeGreaterThan(0);
      expect(f.desc.length).toBeGreaterThan(0);
    }
  });

  it("FONT_BY_ID يشمل العربي واللاتيني", () => {
    expect(FONT_BY_ID["cairo"]).toBeTruthy();
    expect(FONT_BY_ID["helvetica"]).toBeTruthy();
  });

  it("fontsForScript تُرجع المجموعة الصحيحة", () => {
    expect(fontsForScript("ar")).toBe(ARABIC_FONTS);
    expect(fontsForScript("latin")).toBe(LATIN_FONTS);
  });

  it("fontLabel تتبع اللغة المطلوبة", () => {
    expect(fontLabel("helvetica", "en")).toBe("Helvetica");
    expect(fontLabel("helvetica", "ar")).toContain("Helvetica");
    expect(fontLabel(null)).toBeNull();
    expect(fontLabel("__nope__", "en")).toBeNull();
  });

  it("fontDesc/fontLabelEn يعملان مع المعرّفات اللاتينية", () => {
    expect(fontDesc("futura")).toBeTruthy();
    expect(fontLabelEn("futura")).toBe("Futura");
  });
});

describe("الخطوط اللاتينية — الحقن في برومبت التوليد", () => {
  it("اختيار خطين لاتينيين يحقن طبقة BRAND TYPOGRAPHY باسميهما اللاتينيين", () => {
    const p = build({ ...baseBiz, headlineFont: "didot", bodyFont: "helvetica" }, "inqilab");
    expect(p).toContain("BRAND TYPOGRAPHY");
    expect(p).toContain("Didot");
    expect(p).toContain("Helvetica");
  });

  it("بلا اختيار: لا حقن طباعي (عزل افتراضي محفوظ)", () => {
    const def = build(baseBiz, "inqilab");
    const withLatin = build({ ...baseBiz, headlineFont: "helvetica", bodyFont: "helvetica" }, "inqilab");
    expect(def).not.toContain("BRAND TYPOGRAPHY");
    expect(withLatin.startsWith(def)).toBe(true);
  });
});
