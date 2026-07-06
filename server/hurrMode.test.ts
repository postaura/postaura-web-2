import { describe, it, expect } from "vitest";
import { buildPrompt, MODES, type Biz } from "@shared/promptEngine";
import { professionalAdCharter } from "./_core/adCharter";

/**
 * نمط "بلا قيود" (hurr) — حرية لونية كاملة:
 * - لا يحقن ألوان الهوية (p/s/a) في الخلفية/الإضاءة/الطباعة إطلاقاً.
 * - يحقن طبقة COLOR FREEDOM + فلسفة الخلفيات الفاخرة.
 * - يحقن اسم العلامة ووصفها والفكرة والنبرة (Dialect).
 * - مستثنى من طبقة BRAND-ONLY COLOR OVERRIDE حتى مع useLogoColors=false.
 * - يتوافق مع كل أنواع المحتوى (offer/testimonial/beforeafter/faq) وكل النبرات.
 * - ميثاق الإعلان الاحترافي (للكاروسيل/الترويجي) يفرض حرية الألوان لا قفل الهوية.
 */

const PALETTE = { p: "#E8503A", s: "#1B2559", a: "#0AABCD" };

function makeBiz(opts: { logo?: boolean; useLogoColors?: boolean; tone?: string } = {}): Biz {
  return {
    name: "علامة بلا قيود",
    field: "متجر ملابس",
    desc: "ملابس عصرية فاخرة بتصميم جريء",
    tone: opts.tone ?? "فاخرة وراقية",
    heroType: "product",
    colors: PALETTE,
    ...(opts.logo ? { logo: "https://example.com/logo.png" } : {}),
    ...(opts.useLogoColors !== undefined ? { useLogoColors: opts.useLogoColors } : {}),
  };
}

const TONES = [
  "احترافية رسمية", "ودية وعفوية", "تحفيزية وقوية", "فاخرة وراقية",
  "شبابية وعصرية", "دافئة وعائلية", "مضحكة وخفيفة", "تعليمية وتوعوية",
  "جريئة", "مرحة", "رومانسية", "ذكية",
];

describe("نمط بلا قيود (hurr) — تسجيله في الكتالوج", () => {
  it("النمط مُسجّل ومتاح للجميع (for=all)", () => {
    const m = MODES.find((x) => x.id === "hurr");
    expect(m).toBeDefined();
    expect(m?.label).toBe("بلا قيود");
    expect(m?.for).toBe("all");
  });
});

describe("نمط بلا قيود (hurr) — حرية الألوان وعزل الهوية", () => {
  it("لا يحقن أي لون من ألوان الهوية في البرومبت", () => {
    const p = buildPrompt("تشكيلة شتوية", "snap", "hurr", "ig_post", makeBiz({ logo: true }));
    expect(p).not.toContain(PALETTE.p);
    expect(p).not.toContain(PALETTE.s);
    expect(p).not.toContain(PALETTE.a);
  });

  it("يحقن طبقة COLOR FREEDOM واللون المهيمن", () => {
    const p = buildPrompt("تشكيلة شتوية", "snap", "hurr", "ig_post", makeBiz({ logo: true }));
    expect(p).toContain("COLOR FREEDOM OVERRIDE");
    expect(p).toContain("UNBOUND");
    expect(p).toContain("MANDATORY DOMINANT COLOR");
  });

  it("يحقن اسم العلامة ووصفها والفكرة والنبرة", () => {
    const p = buildPrompt("تشكيلة شتوية جريئة", "snap", "hurr", "ig_post", makeBiz());
    expect(p).toContain("علامة بلا قيود");
    expect(p).toContain("ملابس عصرية فاخرة بتصميم جريء");
    expect(p).toContain("تشكيلة شتوية جريئة");
    expect(p).toContain("Dialect: فاخرة وراقية");
  });

  it("الشعار يُعزل لونياً (لا يُستخرج لونه) ويظهر بألوانه الأصلية فقط", () => {
    const p = buildPrompt("تشكيلة شتوية", "snap", "hurr", "ig_post", makeBiz({ logo: true }));
    expect(p).toContain("Do NOT extract, sample, derive, or echo ANY color from the logo");
    expect(p).toContain("its own original colors");
  });

  it("مستثنى من طبقة BRAND-ONLY COLOR OVERRIDE حتى مع useLogoColors=false", () => {
    const p = buildPrompt("فكرة", "snap", "hurr", "ig_post", makeBiz({ logo: true, useLogoColors: false }));
    expect(p).not.toContain("BRAND-ONLY COLOR OVERRIDE");
    // ولا يحقن ألوان الهوية رغم useLogoColors=false
    expect(p).not.toContain(PALETTE.p);
  });
});

describe("نمط بلا قيود (hurr) — اللون الفاخر المختار (إجباري)", () => {
  it("يحقن اللون المختار كلون مهيمن عند توفير colorHint", () => {
    const biz = { ...makeBiz({ logo: true }), colorHint: "emerald" };
    const p = buildPrompt("فكرة", "snap", "hurr", "ig_post", biz);
    expect(p).toContain("Premium Emerald");
    expect(p).toContain("#0F5D45");
    expect(p).toContain("MUST dominate the overall palette");
    // لا علاقة بألوان الهوية
    expect(p).not.toContain(PALETTE.p);
  });

  it("عند غياب colorHint يبقى السلوك حرية كاملة (دون لون مفروض)", () => {
    const p = buildPrompt("فكرة", "snap", "hurr", "ig_post", makeBiz({ logo: true }));
    expect(p).toContain("Choose ONE dominant premium luxury background tone");
    expect(p).not.toContain(PALETTE.p);
  });

  it("اللون المختار يهيمن في ميثاق الإعلان (كاروسيل/ترويجي) بثبات عبر المجموعة", () => {
    const biz = { ...makeBiz({ logo: true }), colorHint: "burgundy" };
    const charter = professionalAdCharter(biz, "hurr");
    expect(charter).toContain("Deep Burgundy");
    expect(charter).toContain("#5A1A2B");
    expect(charter).toContain("across the WHOLE set");
    expect(charter).not.toContain(PALETTE.p);
  });
});

describe("نمط بلا قيود (hurr) — التوافق مع كل أنواع المحتوى", () => {
  for (const [type, marker] of [
    ["offer", "CONTENT-TYPE LAYER — PRICE OFFER"],
    ["beforeafter", "CONTENT-TYPE LAYER — BEFORE / AFTER"],
    ["faq", "CONTENT-TYPE LAYER — Q&A / OBJECTION BREAK"],
  ] as const) {
    it(`يحقن طبقة نوع المحتوى عند type=${type}`, () => {
      const p = buildPrompt("فكرة تسويقية", type, "hurr", "ig_post", makeBiz({ logo: true }));
      expect(p).toContain(marker);
      // مع الحفاظ على حرية الألوان في كل نوع
      expect(p).not.toContain(PALETTE.p);
    });
  }

  it("النوع snap لا يضيف طبقة نوع محتوى", () => {
    const p = buildPrompt("فكرة", "snap", "hurr", "ig_post", makeBiz({ logo: true }));
    expect(p).not.toContain("CONTENT-TYPE LAYER —");
  });

  it("شهادة العميل تُحقن حرفياً عند type=testimonial دون اختلاق", () => {
    const p = buildPrompt("", "testimonial", "hurr", "ig_post", makeBiz(), "خدمة راقية وسريعة");
    expect(p).toContain("خدمة راقية وسريعة");
  });
});

describe("نمط بلا قيود (hurr) — التوافق مع كل النبرات", () => {
  for (const tone of TONES) {
    it(`يحقن النبرة "${tone}" عبر Dialect مع الحفاظ على حرية الألوان`, () => {
      const p = buildPrompt("فكرة", "snap", "hurr", "ig_story", makeBiz({ tone, logo: true }));
      expect(p).toContain(`Dialect: ${tone}`);
      expect(p).not.toContain(PALETTE.p);
    });
  }
});

describe("ميثاق الإعلان الاحترافي (الكاروسيل/الترويجي) — وعي النمط", () => {
  const biz = makeBiz({ logo: true });

  it("الأنماط العادية: قفل ألوان الهوية", () => {
    const charter = professionalAdCharter(biz, "conceptual");
    expect(charter).toContain("BRAND COLOR LOCK");
    expect(charter).toContain(PALETTE.p);
  });

  it("نمط hurr: حرية لونية بدل قفل الهوية (لا ألوان هوية)", () => {
    const charter = professionalAdCharter(biz, "hurr");
    expect(charter).toContain("COLOR FREEDOM");
    expect(charter).not.toContain("BRAND COLOR LOCK");
    expect(charter).not.toContain(PALETTE.p);
    expect(charter).not.toContain(PALETTE.s);
    expect(charter).not.toContain(PALETTE.a);
  });
});
