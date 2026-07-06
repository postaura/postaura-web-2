import { describe, expect, it } from "vitest";
import { buildPrompt, MODES, TYPES, PLATS, type Biz } from "../shared/promptEngine";

const serviceBiz: Biz = {
  name: "عيادة الابتسامة",
  field: "عيادة طبية",
  desc: "عيادة أسنان متخصصة في تجميل وزراعة الأسنان",
  tone: "احترافي",
  heroType: "service",
  colors: { p: "#E8503A", s: "#1B2559", a: "#1B2559" },
};

const productBiz: Biz = {
  name: "متجر الأناقة",
  field: "متجر ملابس",
  desc: "ملابس عصرية فاخرة",
  tone: "راقٍ",
  heroType: "product",
  colors: { p: "#E8503A", s: "#1B2559", a: "#1B2559" },
  logo: "https://example.com/logo.png",
  productImage: "https://example.com/product.png",
};

describe("promptEngine — البيانات الأصلية", () => {
  it("يحتوي على 6 أنماط (الأربعة + بلا قيود + ملكي)", () => {
    expect(MODES).toHaveLength(6);
  });

  it("جميع الأنماط المعروضة تعمل للمنتجات والخدمات (for=all)", () => {
    for (const m of MODES) {
      expect(m.for).toBe("all");
    }
  });

  it("يضم الأنماط المطلوبة ولا يضم المحذوفة", () => {
    const ids = MODES.map((m) => m.id);
    for (const id of ["conceptual", "conceptual_services", "inqilab", "dawaran", "hurr", "king"]) {
      expect(ids).toContain(id);
    }
    for (const id of ["peak", "genius", "creative", "special", "world_designer", "product_world", "monfat"]) {
      expect(ids).not.toContain(id);
    }
  });

  it("الأسماء: conceptual_services=إبداعي، dawaran=بلا حدود، inqilab=الانقلاب", () => {
    expect(MODES.find((m) => m.id === "conceptual_services")?.label).toBe("إبداعي");
    expect(MODES.find((m) => m.id === "dawaran")?.label).toBe("بلا حدود");
    expect(MODES.find((m) => m.id === "inqilab")?.label).toBe("الانقلاب");
    expect(MODES.find((m) => m.id === "conceptual")?.label).toBe("المفاهيمي");
    expect(MODES.find((m) => m.id === "hurr")?.label).toBe("بلا قيود");
  });

  it("النمط الإبداعي (conceptual_services) هو أول خيار", () => {
    expect(MODES[0].id).toBe("conceptual_services");
  });

  it("لا تحتوي أسماء الأنماط على إيموجي", () => {
    const emoji = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
    for (const m of MODES) {
      expect(emoji.test(m.label)).toBe(false);
    }
  });

  it("يحتوي على 6 أنواع محتوى", () => {
    expect(TYPES).toHaveLength(6);
  });

  it("يحتوي على أنواع المحتوى الجديدة (ستوري، كاروسيل، عرض، شهادة، قبل/بعد، سؤال)", () => {
    const ids = TYPES.map((t) => t.id);
    expect(ids).toContain("snap");
    expect(ids).toContain("carousel");
    expect(ids).toContain("offer");
    expect(ids).toContain("testimonial");
    expect(ids).toContain("beforeafter");
    expect(ids).toContain("faq");
  });

  it("يحتوي على 8 منصات (بعد إزالة يوتيوب شورتس)", () => {
    expect(PLATS).toHaveLength(8);
    expect(PLATS.some((p) => p.id === "yt_shorts")).toBe(false);
  });

  it("يحتوي على معرّفات الأنماط المطلوبة (inqilab, dawaran, conceptual, conceptual_services)", () => {
    const ids = MODES.map((m) => m.id);
    expect(ids).toContain("inqilab");
    expect(ids).toContain("dawaran");
    expect(ids).toContain("conceptual");
    expect(ids).toContain("conceptual_services");
  });
});

describe("promptEngine — buildPrompt لكل الأنماط", () => {
  it("ينتج أمراً نصياً غير فارغ لكل نمط (خدمة)", () => {
    for (const mode of MODES) {
      const prompt = buildPrompt("عرض خاص لنهاية الأسبوع", "offer", mode.id, "ig_post", serviceBiz);
      expect(typeof prompt).toBe("string");
      expect(prompt.length).toBeGreaterThan(10);
    }
  });

  it("ينتج أمراً نصياً غير فارغ لكل نمط (منتج)", () => {
    for (const mode of MODES) {
      const prompt = buildPrompt("إطلاق تشكيلة جديدة", "post", mode.id, "ig_story", productBiz);
      expect(typeof prompt).toBe("string");
      expect(prompt.length).toBeGreaterThan(10);
    }
  });

  it("يدمج اسم النشاط داخل الأمر", () => {
    const prompt = buildPrompt("فكرة", "offer", "conceptual", "ig_post", serviceBiz);
    expect(prompt).toContain("عيادة الابتسامة");
  });

  it("ينتج أوامر مختلفة لأنماط مختلفة", () => {
    const p1 = buildPrompt("نفس الفكرة", "offer", "conceptual", "ig_post", productBiz);
    const p2 = buildPrompt("نفس الفكرة", "offer", "inqilab", "ig_post", productBiz);
    expect(p1).not.toBe(p2);
  });

  it("يعمل مع كل أنواع المحتوى دون أخطاء", () => {
    for (const t of TYPES) {
      const prompt = buildPrompt("فكرة تسويقية", t.id, "inqilab", "twitter", serviceBiz);
      expect(prompt.length).toBeGreaterThan(10);
    }
  });

  it("يعمل مع كل المنصات دون أخطاء", () => {
    for (const p of PLATS) {
      const prompt = buildPrompt("فكرة تسويقية", "post", "inqilab", p.id, productBiz);
      expect(prompt.length).toBeGreaterThan(10);
    }
  });
});


describe("inqilab و dawaran — آليات Cannes وحماية المنتج وفلتر الثلج", () => {
  const withProduct: Biz = {
    name: "مطعم برجر",
    field: "مطعم",
    desc: "برجر لحم فاخر",
    tone: "ودي",
    heroType: "product",
    colors: { p: "#E8503A", s: "#1B2559", a: "#F5A623" },
    productImage: "https://example.com/burger.png",
  };
  const noProduct: Biz = { ...withProduct, productImage: undefined };

  for (const mode of ["inqilab", "dawaran"]) {
    it(`نمط ${mode}: يحقن بروتوكول حماية صورة المنتج عند رفع صورة`, () => {
      const p = buildPrompt("تشيز برجر", "shot", mode, "instagram", withProduct);
      expect(p).toContain("SACRED PRODUCT IMAGE PROTOCOL");
      // البروتوكول الموحّد: القيد الوحيد = عدم تغيير جسم المنتج؛ كل الإبداع مسموح ON/AROUND
      expect(p).toContain("THE ONLY THING THAT IS FORBIDDEN");
      expect(p).toContain("ON, ATTACHED TO, EMERGING FROM, or AROUND the product");
      // بعد إصلاح التكرار: تمت إزالة مثال "السحّاب" الحرفي وإضافة توجيه تدوير الآليات
      expect(p).not.toContain("a real zipper");
      expect(p).toContain("Pick a DIFFERENT creative device each time");
    });

    it(`نمط ${mode}: لا يحقن بروتوكول الحماية عند عدم رفع صورة منتج`, () => {
      const p = buildPrompt("تشيز برجر", "shot", mode, "instagram", noProduct);
      expect(p).not.toContain("SACRED PRODUCT IMAGE PROTOCOL");
      expect(p).toContain("No product image uploaded");
    });

    it(`نمط ${mode}: يحتوي على آليات Cannes البصرية`, () => {
      const p = buildPrompt("عرض جديد", "shot", mode, "instagram", noProduct);
      expect(p).toContain("VISUAL FUSION");
      expect(p).toContain("NEGATIVE SPACE");
      expect(p).toContain("SHADOW PLAY");
      expect(p).toContain("TYPOGRAPHIC FUSION");
    });

    it(`نمط ${mode}: يتكيّف مع شهادة العميل ويحقن النص حرفياً دون اختلاق`, () => {
      const quote = "أفضل برجر جرّبته في حياتي";
      const p = buildPrompt("تجربة العميل", "testimonial", mode, "instagram", withProduct, quote);
      expect(p).toContain("CONTENT-TYPE LAYER — TESTIMONIAL");
      expect(p).toContain(quote);
      expect(p).toContain("ABSOLUTELY FORBIDDEN: inventing");
      // يبقى المحرك المفاهيمي قائماً
      expect(p).toContain("VISUAL FUSION");
    });

    it(`نمط ${mode}: لا يختلق شهادة عند عدم تمرير نص`, () => {
      const p = buildPrompt("تجربة العميل", "testimonial", mode, "instagram", withProduct);
      expect(p).toContain("CONTENT-TYPE LAYER — TESTIMONIAL");
      expect(p).toContain("No quote text was provided");
    });

    it(`نمط ${mode}: يتكيّف مع قبل/بعد دون فقدان الإبداع`, () => {
      const p = buildPrompt("الفرق واضح", "beforeafter", mode, "instagram", withProduct);
      expect(p).toContain("CONTENT-TYPE LAYER — BEFORE / AFTER");
      expect(p).toContain("before↔after");
      expect(p).toContain("VISUAL FUSION");
    });

    it(`نمط ${mode}: لا يضيف طبقة نوع المحتوى للقطة العادية`, () => {
      const p = buildPrompt("عرض جديد", "shot", mode, "instagram", withProduct);
      expect(p).not.toContain("CONTENT-TYPE LAYER");
    });

    it(`نمط ${mode}: يحتوي على فلتر منع الثلج/التجميد`, () => {
      const p = buildPrompt("عرض جديد", "shot", mode, "instagram", noProduct);
      expect(p).toContain("ANTI-CLICHÉ FILTER");
      expect(p).toContain("ICE CUBE");
    });
  }
});


describe("المفاهيمي (conceptual) — الفكرة تمر عبر المنتج بشكله الحقيقي", () => {
  const conceptProduct: Biz = {
    name: "مطعم برجر",
    field: "مطعم",
    desc: "برجر لحم فاخر",
    tone: "ودي",
    heroType: "product",
    colors: { p: "#E8503A", s: "#1B2559", a: "#F5A623" },
    productImage: "https://example.com/burger.png",
  };
  const conceptNoProduct: Biz = { ...conceptProduct, productImage: undefined };

  it("يحقن بروتوكول حماية صورة المنتج عند رفع صورة", () => {
    const p = buildPrompt("تشيز برجر", "shot", "conceptual", "instagram", conceptProduct);
    expect(p).toContain("SACRED PRODUCT IMAGE PROTOCOL");
  });

  it("يبقي فلسفة الاستعارة عبر المنتج مع منع تشويه شكله", () => {
    const p = buildPrompt("تشيز برجر", "shot", "conceptual", "instagram", conceptProduct);
    // البروتوكول الموحّد: حرية إبداع كاملة عدا تغيير جسم المنتج
    expect(p).toContain("THE ONLY THING THAT IS FORBIDDEN");
    expect(p).toContain("ON, ATTACHED TO, EMERGING FROM, or AROUND the product");
  });

  it("لا يحقن بروتوكول الحماية عند عدم رفع صورة منتج لكن يبقي فلسفة الاستعارة عبر المنتج", () => {
    const p = buildPrompt("تشيز برجر", "shot", "conceptual", "instagram", conceptNoProduct);
    expect(p).not.toContain("SACRED PRODUCT IMAGE PROTOCOL");
    expect(p).toContain("The metaphor must happen THROUGH the product");
    expect(p).toContain("the product BODY itself stays REAL and UNCHANGED");
  });
});

import { isWeakIdea, normalizeAr } from "../shared/promptEngine";

describe("الاستناد التلقائي لوصف النشاط عند ضعف الفكرة", () => {
  it("normalizeAr يوحّد الهمزات والتاء المربوطة ويزيل الرموز", () => {
    expect(normalizeAr("إعلان")).toBe(normalizeAr("اعلان"));
    expect(normalizeAr("قهوة☕")).toBe("قهوه");
  });

  it("الفكرة الفارغة تُعتبر ضعيفة", () => {
    expect(isWeakIdea("", "snap", productBiz)).toBe(true);
    expect(isWeakIdea("   ", "snap", productBiz)).toBe(true);
  });

  it("الفكرة التي تساوي اسم النوع تُعتبر ضعيفة", () => {
    expect(isWeakIdea("لقطة", "snap", productBiz)).toBe(true);
    expect(isWeakIdea("سؤال وجواب", "faq", productBiz)).toBe(true);
  });

  it("الفكرة التي تساوي اسم/نوع النشاط أو كلمة عامة تُعتبر ضعيفة", () => {
    expect(isWeakIdea("متجر ملابس", "snap", productBiz)).toBe(true);
    expect(isWeakIdea("تصميم", "snap", productBiz)).toBe(true);
    expect(isWeakIdea("اعلان", "snap", productBiz)).toBe(true);
  });

  it("الفكرة الحقيقية القوية لا تُعتبر ضعيفة", () => {
    expect(isWeakIdea("خصم 30% على الجاكيت الشتوي هذا الأسبوع", "offer", productBiz)).toBe(false);
    expect(isWeakIdea("لاتيه بنكهة الكراميل", "snap", productBiz)).toBe(false);
  });

  it("عند ضعف الفكرة يُحقن وصف النشاط وطبقة IDEA GROUNDING للمنتجات", () => {
    const p = buildPrompt("", "snap", "inqilab", "ig_post", productBiz);
    expect(p).toContain("IDEA GROUNDING");
    expect(p).toContain(productBiz.desc);
    expect(p).toContain("منتجاً واحداً");
  });

  it("عند ضعف الفكرة يُحقن وصف النشاط وطبقة IDEA GROUNDING للخدمات", () => {
    const p = buildPrompt("خدمة", "snap", "conceptual_services", "ig_post", serviceBiz);
    expect(p).toContain("IDEA GROUNDING");
    expect(p).toContain(serviceBiz.desc);
    expect(p).toContain("خدمةً واحدة");
  });

  it("الفكرة القوية لا تُفعّل طبقة IDEA GROUNDING", () => {
    const p = buildPrompt("خصم 30% على الجاكيت الشتوي", "offer", "inqilab", "ig_post", productBiz);
    expect(p).not.toContain("IDEA GROUNDING");
    expect(p).toContain("خصم 30%");
  });

  it("شهادة العميل لا تُفعّل الاستناد للوصف حتى لو كانت الفكرة فارغة", () => {
    const p = buildPrompt("", "testimonial", "inqilab", "ig_post", productBiz, "خدمة ممتازة وسريعة");
    expect(p).not.toContain("IDEA GROUNDING");
    expect(p).toContain("خدمة ممتازة وسريعة");
  });

  it("جميع الأنماط السبعة تستفيد من الاستناد التلقائي عند ضعف الفكرة", () => {
    for (const m of MODES) {
      const p = buildPrompt("", "snap", m.id, "ig_post", productBiz);
      expect(p).toContain("IDEA GROUNDING");
    }
  });
});

describe("التزام الأنماط الخمسة بنوع المحتوى (CONTENT-TYPE LAYER)", () => {
  const MODES4 = ["conceptual", "conceptual_services", "inqilab", "dawaran", "hurr"];

  it("كل الأنماط الخمسة تحقن طبقة سؤال وجواب عند type=faq", () => {
    for (const m of MODES4) {
      const p = buildPrompt("إنترنت الأشياء", "faq", m, "ig_post", serviceBiz);
      expect(p).toContain("CONTENT-TYPE LAYER — Q&A / OBJECTION BREAK");
    }
  });

  it("كل الأنماط الأربعة تحقن طبقة قبل/بعد عند type=beforeafter", () => {
    for (const m of MODES4) {
      const p = buildPrompt("إنترنت الأشياء", "beforeafter", m, "ig_post", productBiz);
      expect(p).toContain("CONTENT-TYPE LAYER — BEFORE / AFTER");
    }
  });

  it("كل الأنماط الأربعة تحقن طبقة عرض سعري عند type=offer", () => {
    for (const m of MODES4) {
      const p = buildPrompt("إنترنت الأشياء", "offer", m, "ig_post", productBiz);
      expect(p).toContain("CONTENT-TYPE LAYER — PRICE OFFER");
    }
  });

  it("النوع snap لا يضيف طبقة نوع محتوى (سلوك محايد)", () => {
    for (const m of MODES4) {
      const p = buildPrompt("إنترنت الأشياء", "snap", m, "ig_post", productBiz);
      expect(p).not.toContain("CONTENT-TYPE LAYER —");
    }
  });
});

describe("حقن تفاصيل العرض السعري الحقيقية (offerText)", () => {
  const MODES4 = ["conceptual", "conceptual_services", "inqilab", "dawaran", "hurr"];
  const offer = "اشتراك سنوي بريميوم، السعر السابق 1200 ريال، الآن 900 ريال فقط";

  it("تُحقن تفاصيل العرض حرفياً في كل الأنماط الأربعة عند type=offer", () => {
    for (const m of MODES4) {
      const p = buildPrompt("عرض", "offer", m, "ig_post", productBiz, undefined, offer);
      expect(p).toContain(offer);
    }
  });

  it("لا تُحقن تفاصيل العرض إن لم تُمرّر (لا اختلاق أسعار)", () => {
    const p = buildPrompt("عرض", "offer", "inqilab", "ig_post", productBiz);
    expect(p).not.toContain("1200 ريال");
    expect(p).toContain("do NOT fabricate concrete prices");
  });

  it("لا تُحقن تفاصيل العرض في أنواع المحتوى الأخرى", () => {
    const p = buildPrompt("فكرة", "faq", "inqilab", "ig_post", productBiz, undefined, offer);
    expect(p).not.toContain(offer);
  });
});
