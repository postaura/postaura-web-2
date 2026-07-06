import { describe, it, expect } from "vitest";
import { ar, en } from "../client/src/lib/i18n/base";
import {
  MODES,
  TYPES,
  PLATS,
  TONES,
  modeLabelT,
  modeDescT,
  modeDetailT,
  typeLabelT,
  platLabelT,
  toneLabelT,
} from "../client/src/lib/catalog";
import { PLANS, planNameT, planTaglineT } from "../shared/plans";

// صانع دالة t يحاكي useT لكل لغة (دون استبدال متغيرات — غير مطلوب هنا)
function makeT(dict: Record<string, string>) {
  return (key: string) => dict[key] ?? key;
}

const tAr = makeT(ar);
const tEn = makeT(en);

describe("ترجمة الكتالوج عبر دوال *LabelT", () => {
  it("لكل نمط مفاتيح label/d/dt بالعربية والإنجليزية (لا fallback للمفتاح)", () => {
    for (const m of MODES) {
      for (const fn of [modeLabelT, modeDescT, modeDetailT]) {
        const arV = fn(tAr, m.id);
        const enV = fn(tEn, m.id);
        expect(arV).not.toContain("mode.");
        expect(enV).not.toContain("mode.");
        expect(arV.trim().length).toBeGreaterThan(0);
        expect(enV.trim().length).toBeGreaterThan(0);
        // الاسم يجب أن يختلف بين اللغتين لاسم النمط على الأقل
      }
      // اسم النمط مختلف بين العربية والإنجليزية
      expect(modeLabelT(tAr, m.id)).not.toBe(modeLabelT(tEn, m.id));
    }
  });

  it("أسماء الأنماط الإنجليزية مطابقة للمطلوب", () => {
    expect(modeLabelT(tEn, "conceptual_services")).toBe("Creative");
    expect(modeLabelT(tEn, "inqilab")).toBe("Advertising Mind");
    expect(modeLabelT(tEn, "dawaran")).toBe("Boundless");
    expect(modeLabelT(tEn, "conceptual")).toBe("Conceptual");
  });

  it("لكل نوع محتوى مفتاح ترجمة بلا fallback", () => {
    for (const ty of TYPES) {
      expect(typeLabelT(tAr, ty.id)).not.toContain("type.");
      expect(typeLabelT(tEn, ty.id)).not.toContain("type.");
      expect(typeLabelT(tEn, ty.id).trim().length).toBeGreaterThan(0);
    }
  });

  it("لكل منصة مفتاح ترجمة بلا fallback", () => {
    for (const p of PLATS) {
      expect(platLabelT(tAr, p.id)).not.toContain("plat.");
      expect(platLabelT(tEn, p.id)).not.toContain("plat.");
      expect(platLabelT(tEn, p.id).trim().length).toBeGreaterThan(0);
    }
  });

  it("لكل نبرة مفتاح ترجمة (id العربي يبقى كما هو للحقن)", () => {
    for (const tone of TONES) {
      const enV = toneLabelT(tEn, tone.id);
      const arV = toneLabelT(tAr, tone.id);
      expect(enV).not.toContain("tone.");
      expect(arV).not.toContain("tone.");
      expect(enV.trim().length).toBeGreaterThan(0);
      // id يبقى عربياً (لم يتغير في الكتالوج)
      expect(/[\u0600-\u06FF]/.test(tone.id)).toBe(true);
    }
    // نبرة «إبداعية» (id=مضحكة وخفيفة) تترجم إلى Creative
    expect(toneLabelT(tEn, "مضحكة وخفيفة")).toBe("Creative");
    expect(toneLabelT(tAr, "مضحكة وخفيفة")).toBe("إبداعية");
  });
});

describe("ترجمة الباقات عبر planNameT/planTaglineT", () => {
  it("لكل باقة اسم ووصف بالعربية والإنجليزية بلا fallback", () => {
    for (const p of PLANS) {
      const enName = planNameT(tEn, p.tier);
      const arName = planNameT(tAr, p.tier);
      const enTag = planTaglineT(tEn, p.tier);
      expect(enName).not.toContain("plan.");
      expect(arName).not.toContain("plan.");
      expect(enTag).not.toContain("plan.");
      expect(enName.trim().length).toBeGreaterThan(0);
      // اسم الباقة مختلف بين اللغتين
      expect(arName).not.toBe(enName);
    }
  });

  it("أسماء الباقات الإنجليزية مطابقة للمطلوب", () => {
    expect(planNameT(tEn, "starter")).toBe("Starter");
    expect(planNameT(tEn, "growth")).toBe("Growth");
    expect(planNameT(tEn, "pro")).toBe("Professional");
    expect(planNameT(tEn, "business")).toBe("Business");
    expect(planNameT(tEn, "advanced")).toBe("Advanced");
  });
});

describe("اسم العلامة التجارية", () => {
  it("brand.name = Postaura موحّد في اللغتين", () => {
    expect(ar["brand.name"]).toBe("Postaura");
    expect(en["brand.name"]).toBe("Postaura");
  });
});

import { FAQS_AR, FAQS_EN, getFaqs } from "../client/src/lib/faq";

describe("الأسئلة الشائعة ثنائية اللغة", () => {
  it("نفس عدد العناصر في العربية والإنجليزية", () => {
    expect(FAQS_AR.length).toBe(FAQS_EN.length);
    expect(FAQS_AR.length).toBeGreaterThan(0);
  });

  it("getFaqs ترجع الإنجليزية لـ en والعربية لغيرها", () => {
    expect(getFaqs("en")).toBe(FAQS_EN);
    expect(getFaqs("ar")).toBe(FAQS_AR);
    expect(getFaqs("fr")).toBe(FAQS_AR);
  });

  it("لا قيم فارغة في أي لغة", () => {
    for (const f of [...FAQS_AR, ...FAQS_EN]) {
      expect(f.q.trim().length).toBeGreaterThan(0);
      expect(f.a.trim().length).toBeGreaterThan(0);
    }
  });

  it("الإنجليزية لا تحتوي حروفاً عربية والعربية تحتويها", () => {
    const arabicRe = /[\u0600-\u06FF]/;
    for (const f of FAQS_EN) {
      expect(arabicRe.test(f.q)).toBe(false);
    }
    expect(FAQS_AR.some((f) => arabicRe.test(f.q))).toBe(true);
  });
});

describe("مفاتيح صفحة FAQ موجودة في القاموسين", () => {
  it("مفاتيح faqpage.* مترجمة في ar و en", () => {
    const keys = [
      "faqpage.badge",
      "faqpage.title",
      "faqpage.intro",
      "faqpage.contact",
      "faqpage.ctaTitle",
      "faqpage.ctaDesc",
      "faqpage.ctaBtn",
      "faqpage.seoTitle",
      "faqpage.seoDesc",
    ];
    for (const k of keys) {
      expect(ar[k]?.trim().length ?? 0).toBeGreaterThan(0);
      expect(en[k]?.trim().length ?? 0).toBeGreaterThan(0);
      expect(ar[k]).not.toBe(en[k]);
    }
  });
});
