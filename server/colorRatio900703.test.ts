import { describe, it, expect } from "vitest";
import { buildPrompt, type Biz } from "../shared/promptEngine";

// ماركر قاعدة النِسَب الجديدة
const RATIO_MARKER = "COLOR RATIO DISCIPLINE — 90 / 7 / 3";

// ألوان هوية مميزة وفريدة لإثبات الحقن الحرفي
const P = "#123ABC";
const S = "#456DEF";
const A = "#789012";

const baseBiz: Biz = {
  name: "بوتيك لمسة",
  field: "حقائب فاخرة",
  desc: "متجر حقائب وإكسسوارات فاخرة مع توصيل سريع وتشكيلة واسعة من الماركات",
  tone: "فصحى",
  heroType: "product",
  colors: { p: P, s: S, a: A },
};

const bizWithProduct: Biz = {
  ...baseBiz,
  selectedProduct: "شنطة لويس فيتون ميديام",
};

// الأنماط التي يجب أن تطبّق القاعدة (مرتبطة بالهوية)
const RATIO_MODES = ["conceptual_services", "inqilab", "dawaran"];
// الأنماط المستثناة تماماً (حرية لونية كاملة)
const EXEMPT_MODES = ["conceptual", "hurr"];

describe("قاعدة نِسَب الألوان 90/7/3 — حصراً مع منتج من الكتالوج", () => {
  it("تُحقن القاعدة في الأنماط الثلاثة المرتبطة بالهوية عند وجود منتج مختار", () => {
    for (const mode of RATIO_MODES) {
      const out = buildPrompt("فكرة", "snap", mode, "ig_post", bizWithProduct);
      expect(out.includes(RATIO_MARKER), `mode=${mode} يجب أن يحتوي قاعدة النِسَب`).toBe(true);
    }
  });

  it("تحقن ألوان الهوية الثلاثة حرفياً مع أدوارها (90 أساسي / 7 ثانوي / 3 مميز)", () => {
    const out = buildPrompt("فكرة", "snap", "inqilab", "ig_post", bizWithProduct);
    expect(out).toContain(`90% DOMINANT`);
    expect(out).toContain(`7% SECONDARY`);
    expect(out).toContain(`3% ACCENT`);
    // اللون الأساسي يرتبط بـ DOMINANT، الثانوي بـ SECONDARY، المميز بـ ACCENT
    expect(out).toMatch(new RegExp(`90% DOMINANT[\\s\\S]*${P}`));
    expect(out).toMatch(new RegExp(`7% SECONDARY[\\s\\S]*${S}`));
    expect(out).toMatch(new RegExp(`3% ACCENT[\\s\\S]*${A}`));
  });

  it("لا تُحقن القاعدة في المفاهيمي و'بلا قيود' حتى مع وجود منتج مختار", () => {
    for (const mode of EXEMPT_MODES) {
      const out = buildPrompt("فكرة", "snap", mode, "ig_post", bizWithProduct);
      expect(out.includes(RATIO_MARKER), `mode=${mode} يجب ألا يحتوي قاعدة النِسَب`).toBe(false);
    }
  });

  it("لا تُحقن القاعدة في أي نمط عند غياب منتج الكتالوج (الاستوديو/بلا صورة)", () => {
    for (const mode of [...RATIO_MODES, ...EXEMPT_MODES]) {
      const out = buildPrompt("فكرة", "snap", mode, "ig_post", baseBiz);
      expect(out.includes(RATIO_MARKER), `mode=${mode} بلا منتج يجب ألا يحتوي القاعدة`).toBe(false);
    }
  });

  it("selectedProduct فارغ/مسافات → لا حقن للقاعدة", () => {
    const emptyBiz: Biz = { ...baseBiz, selectedProduct: "   " };
    for (const mode of RATIO_MODES) {
      const out = buildPrompt("فكرة", "snap", mode, "ig_post", emptyBiz);
      expect(out.includes(RATIO_MARKER)).toBe(false);
    }
  });

  it("القاعدة تؤكد عدم تلوين جسم المنتج (حماية الهوية أقوى)", () => {
    const out = buildPrompt("فكرة", "snap", "dawaran", "ig_post", bizWithProduct);
    expect(out).toContain("NEVER recolors the product");
    expect(out).toContain("background/atmosphere/lighting/props around it");
  });

  it("القاعدة لا تكسر إبداع النمط (حدّ لا استبدال)", () => {
    const out = buildPrompt("فكرة", "snap", "conceptual_services", "ig_post", bizWithProduct);
    expect(out).toContain("does NOT replace or weaken the chosen style");
  });
});
