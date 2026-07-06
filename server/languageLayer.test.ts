import { describe, it, expect } from "vitest";
import { buildPrompt, type Biz } from "@shared/promptEngine";
import {
  LANGUAGES,
  DEFAULT_LANG,
  isSupportedLang,
  getLang,
  normalizeLang,
  buildLangTextBlock,
} from "@shared/languages";

const biz: Biz = {
  name: "Aurora Cafe",
  field: "مقهى قهوة مختصة",
  desc: "قهوة مختصة وأجواء راقية",
  tone: "راقٍ",
  heroType: "product",
  colors: { p: "#6F4E37", s: "#1B1B1B", a: "#E8A04B" },
};

describe("بنية اللغات", () => {
  it("تضم لغتين بالضبط (العربية والإنجليزية) والعربية أولها", () => {
    expect(LANGUAGES).toHaveLength(2);
    expect(LANGUAGES[0].code).toBe("ar");
    expect(DEFAULT_LANG).toBe("ar");
  });

  it("الرموز المدعومة هي العربية والإنجليزية فقط", () => {
    const codes = LANGUAGES.map((l) => l.code).sort();
    expect(codes).toEqual(["ar", "en"]);
  });

  it("كل لغة لها اسم أصلي واسم عربي ونظام كتابة واتجاه", () => {
    for (const l of LANGUAGES) {
      expect(l.nativeName).toBeTruthy();
      expect(l.arabicName).toBeTruthy();
      expect(l.script).toBeTruthy();
      expect(["rtl", "ltr"]).toContain(l.direction);
    }
  });

  it("العربية اتجاهها rtl والإنجليزية ltr", () => {
    expect(getLang("ar").direction).toBe("rtl");
    expect(getLang("en").direction).toBe("ltr");
  });
});

describe("دوال اللغة المساعدة", () => {
  it("isSupportedLang", () => {
    expect(isSupportedLang("en")).toBe(true);
    expect(isSupportedLang("ar")).toBe(true);
    expect(isSupportedLang("zh")).toBe(false); // لم يعد مدعوماً
    expect(isSupportedLang("ja")).toBe(false);
    expect(isSupportedLang(null)).toBe(false);
    expect(isSupportedLang(undefined)).toBe(false);
  });

  it("normalizeLang يطبّع المتغيرات الإقليمية", () => {
    expect(normalizeLang("en-US")).toBe("en");
    expect(normalizeLang("ar-SA")).toBe("ar");
    expect(normalizeLang("EN-gb")).toBe("en");
    expect(normalizeLang("zh-hans")).toBe(DEFAULT_LANG); // غير مدعوم → افتراضي
    expect(normalizeLang("ja-JP")).toBe(DEFAULT_LANG); // غير مدعوم → افتراضي
    expect(normalizeLang(null)).toBe(DEFAULT_LANG);
  });

  it("getLang يرجع العربية كافتراضي عند رمز غير معروف", () => {
    expect(getLang("xx").code).toBe("ar");
  });
});

describe("حماية المسار العربي: لا حقن إطلاقاً", () => {
  it("buildLangTextBlock للعربية يرجع سلسلة فارغة", () => {
    expect(buildLangTextBlock("ar", { headline: "عنوان" })).toBe("");
  });

  it("buildPrompt بدون langOptions = المسار الأصلي (لا كتلة لغة)", () => {
    const prompt = buildPrompt("فكرة", "snap", "conceptual", "ig_post", biz);
    expect(prompt).not.toContain("TEXT RENDERING SUB-LAYER");
  });

  it("buildPrompt مع lang=ar مطابق تماماً للمسار بدون langOptions", () => {
    const withoutLang = buildPrompt("فكرة", "snap", "conceptual", "ig_post", biz);
    const withAr = buildPrompt("فكرة", "snap", "conceptual", "ig_post", biz, undefined, undefined, {
      lang: "ar",
      visibleTexts: { headline: "عنوان", cta: "اطلب الآن" },
    });
    expect(withAr).toBe(withoutLang);
  });
});

describe("حقن طبقة اللغة للإنجليزية", () => {
  it("الإنجليزية: يحقن طبقة اللغة مع نظام لاتيني واتجاه LTR", () => {
    const prompt = buildPrompt("فكرة", "snap", "conceptual", "ig_post", biz, undefined, undefined, {
      lang: "en",
      visibleTexts: { headline: "Mornings, perfected.", cta: "Order now" },
    });
    expect(prompt).toContain("TEXT RENDERING SUB-LAYER");
    expect(prompt).toContain("English");
    expect(prompt).toContain("Latin script");
    expect(prompt).toContain("left-to-right (LTR)");
    expect(prompt).toContain("Mornings, perfected.");
    expect(prompt).toContain("Order now");
  });

  it("النص يحافظ على المعنى دون استبداله برسالة أخرى", () => {
    const prompt = buildPrompt("فكرة", "snap", "conceptual", "ig_post", biz, undefined, undefined, {
      lang: "en",
      visibleTexts: { headline: "Perfect morning" },
    });
    expect(prompt).toContain("do NOT replace it with a different message");
    expect(prompt).toContain("Perfect morning");
  });

  it("طبقة اللغة فرعية: تحمل سطر حماية يحافظ على التحوّل الفيزيائي بطلاً", () => {
    const prompt = buildPrompt("فكرة", "snap", "inqilab", "ig_post", biz, undefined, undefined, {
      lang: "en",
      visibleTexts: { headline: "Bold morning" },
    });
    expect(prompt).toContain("SUBORDINATE TO THE VISUAL CONCEPT");
    expect(prompt).toContain("PRIORITY GUARD");
    expect(prompt).toContain("REMAIN THE HERO");
  });

  it("لا يغيّر التوجيه الفني: ألوان الهوية تبقى حاضرة مع طبقة اللغة", () => {
    const prompt = buildPrompt("فكرة", "snap", "conceptual", "ig_post", biz, undefined, undefined, {
      lang: "en",
      visibleTexts: { headline: "Morning, sublime." },
    });
    expect(prompt).toContain("#6F4E37");
    expect(prompt).toContain("Morning, sublime.");
  });

  it("بدون نصوص مرئية: يطلب كتابة المحتوى أصلياً بالإنجليزية", () => {
    const prompt = buildPrompt("فكرة", "snap", "conceptual", "ig_post", biz, undefined, undefined, {
      lang: "en",
    });
    expect(prompt).toContain("written natively in English");
  });
});

describe("مساواة الإنجليزية بالعربية: لا زر CTA عند غيابه", () => {
  it("غياب cta ⇒ توجيه صريح بعدم رسم أي زر call-to-action", () => {
    const prompt = buildPrompt("فكرة", "snap", "conceptual", "ig_post", biz, undefined, undefined, {
      lang: "en",
      visibleTexts: { headline: "Mornings, perfected.", subheadline: "Fresh every day." },
    });
    expect(prompt).toContain("Do NOT add, invent, or render any call-to-action button");
    expect(prompt).toContain("There is no CTA button in this design");
    // وجود العنوان/الفرعي لا يزال مطلوباً
    expect(prompt).toContain("Mornings, perfected.");
    expect(prompt).toContain("Fresh every day.");
  });

  it("غياب badge ⇒ توجيه صريح بعدم رسم شارة/وسم", () => {
    const prompt = buildPrompt("فكرة", "snap", "conceptual", "ig_post", biz, undefined, undefined, {
      lang: "en",
      visibleTexts: { headline: "Mornings, perfected." },
    });
    expect(prompt).toContain("Do NOT add any badge, tag, sticker, or discount label");
  });

  it("وجود cta ⇒ يُسمح برسم الزر ولا يظهر سطر المنع", () => {
    const prompt = buildPrompt("فكرة", "snap", "conceptual", "ig_post", biz, undefined, undefined, {
      lang: "en",
      visibleTexts: { headline: "Mornings, perfected.", cta: "Order now" },
    });
    expect(prompt).toContain("CALL-TO-ACTION button (render exactly, verbatim)");
    expect(prompt).not.toContain("There is no CTA button in this design");
  });
});

describe("ترتيب الطبقات: التحوّل آخر ما يقرأه النموذج", () => {
  // عند اختيار منتج من المكتبة تُحقن طبقة المنتج/التحوّل في نهاية البرومبت.
  // يجب أن تأتي طبقة اللغة (النص) قبلها، فيبقى التحوّل آخر كتلة (أعلى وزن دلالي).
  const bizWithProduct: Biz = {
    ...biz,
    selectedProduct: "Signature Latte",
  };

  it("طبقة اللغة تسبق طبقة المنتج/التحوّل في الترتيب", () => {
    const prompt = buildPrompt("فكرة", "snap", "inqilab", "ig_post", bizWithProduct, undefined, undefined, {
      lang: "en",
      visibleTexts: { headline: "Bold morning" },
    });
    const langIdx = prompt.indexOf("TEXT RENDERING SUB-LAYER");
    const showcaseIdx = prompt.indexOf("PRODUCT SHOWCASE — SHARED BOUNDARIES ONLY");
    expect(langIdx).toBeGreaterThan(-1);
    expect(showcaseIdx).toBeGreaterThan(-1);
    // طبقة اللغة قبل طبقة الحدود (التحوّل) ⇒ التحوّل أقرب لنهاية البرومبت
    expect(langIdx).toBeLessThan(showcaseIdx);
  });

  it("العربية مع منتج: لا طبقة لغة، والتحوّل حاضر", () => {
    const prompt = buildPrompt("فكرة", "snap", "inqilab", "ig_post", bizWithProduct, undefined, undefined, {
      lang: "ar",
      visibleTexts: { headline: "صباح" },
    });
    expect(prompt).not.toContain("TEXT RENDERING SUB-LAYER");
    expect(prompt).toContain("PRODUCT SHOWCASE — SHARED BOUNDARIES ONLY");
  });
});
