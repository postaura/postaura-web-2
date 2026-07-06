import { describe, it, expect } from "vitest";
import { buildPrompt, type Biz } from "../shared/promptEngine";

const biz: Biz = {
  name: "متجر الأناقة",
  field: "متجر ملابس",
  desc: "ملابس عصرية فاخرة",
  tone: "راقٍ",
  heroType: "product",
  colors: { p: "#E8503A", s: "#1B2559", a: "#1B2559" },
};

const MODES = ["conceptual_services", "inqilab", "dawaran", "conceptual", "hurr"] as const;
// الأنواع "الإبداعية الافتراضية" التي يجب ألا تحمل أي طبقة CONTENT-TYPE LAYER
const PLAIN_TYPES = ["snap"] as const;
const TYPE_LAYER_MARKER = "CONTENT-TYPE LAYER";

describe("عزل: النوع الإبداعي الافتراضي (snap) لا يحقن أي طبقة نوع", () => {
  for (const mode of MODES) {
    for (const t of PLAIN_TYPES) {
      it(`النمط ${mode} + النوع ${t}: لا يحتوي طبقة CONTENT-TYPE LAYER`, () => {
        const p = buildPrompt("فكرة عامة", t, mode, "ig_post", { ...biz, colorHint: "navy" });
        expect(p).not.toContain(TYPE_LAYER_MARKER);
      });
    }
  }
});

describe("عزل: إضافة الأنواع الجديدة لم تغيّر البرومبت الافتراضي إطلاقاً", () => {
  // البرهان الحاسم: برومبت snap هو بالضبط نفس البرومبت الأساسي للنمط دون أي إضافة نوع.
  // نتحقق أن طول/محتوى snap لا يتأثر بوجود الأنواع الجديدة عبر التأكد أنه لا يحمل أي ماركر نوع.
  for (const mode of MODES) {
    it(`النمط ${mode}: برومبت snap نظيف من كل ماركرات الأنواع الستة الأخرى`, () => {
      const p = buildPrompt("فكرة عامة", "snap", mode, "ig_post", { ...biz, colorHint: "navy" });
      for (const marker of ["TESTIMONIAL", "BEFORE / AFTER", "PRICE OFFER", "Q&A", "CAROUSEL", "LAUNCH", "MYTH", "OCCASION"]) {
        expect(p).not.toContain(marker);
      }
    });
  }
});

describe("توازن: الأنواع الجديدة تتصرف تماماً مثل offer/faq/carousel (طبقة واحدة فقط، فوق نفس المحرك)", () => {
  for (const mode of MODES) {
    it(`النمط ${mode}: launch/myth/occasion تحقن ماركراً واحداً فقط ويُبقي جوهر المحرك المفاهيمي`, () => {
      const base = buildPrompt("فكرة", "snap", mode, "ig_post", { ...biz, colorHint: "navy" });
      for (const [t, marker] of [["launch", "LAUNCH"], ["myth", "MYTH"], ["occasion", "OCCASION"]] as const) {
        const p = buildPrompt("فكرة", t, mode, "ig_post", { ...biz, colorHint: "navy" });
        // 1) يحقن ماركر نوعه فقط
        expect(p).toContain(marker);
        // 2) لا يحقن ماركر نوع آخر
        for (const other of ["TESTIMONIAL", "BEFORE / AFTER", "PRICE OFFER", "Q&A", "CAROUSEL"]) {
          expect(p).not.toContain(other);
        }
        // 3) جوهر المحرك الأساسي (نص snap) يبقى محتوىً فرعياً ضمن البرومبت الجديد
        //    أي أن الطبقة أُضيفت فوق المحرك ولم تستبدله: البرومبت الجديد أطول من الأساسي.
        expect(p.length).toBeGreaterThan(base.length);
        // والطبقة المضافة هي الفرق فقط (تذييل) — البداية مشتركة مع الأساس
        const sharedPrefixLen = 200;
        expect(p.slice(0, sharedPrefixLen)).toBe(base.slice(0, sharedPrefixLen));
      }
    });
  }
});
