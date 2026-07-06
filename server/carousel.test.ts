import { describe, it, expect } from "vitest";
import {
  slideRoleLayer,
  fallbackSlidePlan,
  CAROUSEL_ROLES,
  type SlideRole,
  type SlidePlan,
  type VisualIdentity,
} from "./_core/carousel";
import {
  CAROUSEL_SLIDE_COUNT,
  CAROUSEL_CHARGE,
  CHARGE_PER_GENERATION,
  parseCarouselSlides,
  type CarouselSlide,
} from "./db";

// خطة شريحة تجريبية للاختبارات
function plan(role: SlideRole, headline = "", scene = "test scene"): SlidePlan {
  return { role, headline, scene };
}

const IDENTITY: VisualIdentity = {
  palette: "primary #E8503A, secondary #1B2559, accent #1B2559",
  mood: "clean premium look",
  logoNote: "keep the same logo style and placement",
};

describe("الكاروسيل — الأدوار السردية (طبقة فوق البرومبت)", () => {
  it("يوجد 3 أدوار بالترتيب: hook ثم core ثم cta", () => {
    expect(CAROUSEL_ROLES).toEqual(["hook", "core", "cta"]);
    expect(CAROUSEL_SLIDE_COUNT).toBe(3);
  });

  it("كل دور يضيف سطر توجيه يلتزم وحدة الهوية + تنوّع المشهد", () => {
    for (let i = 0; i < CAROUSEL_ROLES.length; i++) {
      const layer = slideRoleLayer(plan(CAROUSEL_ROLES[i]), i, 3, IDENTITY);
      // المبدأ الذهبي: وحدة الهوية مع تنوّع المشهد
      expect(layer).toContain("GOLDEN RULE");
      expect(layer).toContain("VISUAL IDENTITY TO MATCH");
      expect(layer).toContain("VISUALLY DISTINCT");
      // لا أرقام شرائح داخل الصورة
      expect(layer).toContain("Do NOT draw slide numbers");
      // يذكر رقم الشريحة من المجموع
      expect(layer).toContain(`SLIDE ${i + 1} OF 3`);
    }
  });

  it("الشريحة الأولى تؤسّس الهوية (بدون identity ممرّرة)", () => {
    const layer = slideRoleLayer(plan("hook"), 0, 3);
    expect(layer).toContain("ESTABLISHES the visual identity");
    expect(layer).not.toContain("VISUAL IDENTITY TO MATCH");
  });

  it("الدور hook = غلاف يوقف التمرير", () => {
    const layer = slideRoleLayer(plan("hook"), 0, 3);
    expect(layer).toContain("COVER / HOOK");
    expect(layer).toContain("stop the scroll");
  });

  it("الدور core = القيمة/التفصيل بتخطيط مختلف عن الغلاف", () => {
    const layer = slideRoleLayer(plan("core"), 1, 3, IDENTITY);
    expect(layer).toContain("VALUE / SUBSTANCE");
    expect(layer).toContain("COMPLETELY DIFFERENT composition");
  });

  it("الدور cta = الحسم والدعوة للفعل", () => {
    const layer = slideRoleLayer(plan("cta"), 2, 3, IDENTITY);
    expect(layer).toContain("CALL TO ACTION");
    expect(layer).toContain("closing message");
  });

  it("الأدوار الثلاثة مختلفة فعلياً عن بعضها (تنويع سردي)", () => {
    const hook = slideRoleLayer(plan("hook"), 0, 3);
    const core = slideRoleLayer(plan("core"), 1, 3, IDENTITY);
    const cta = slideRoleLayer(plan("cta"), 2, 3, IDENTITY);
    expect(hook).not.toEqual(core);
    expect(core).not.toEqual(cta);
    expect(hook).not.toEqual(cta);
  });

  it("نص الشريحة (headline) يُحقن حرفياً ليُرسم على الصورة", () => {
    const layer = slideRoleLayer(plan("hook", "خصم ٣٠٪ هذا الأسبوع"), 0, 3);
    expect(layer).toContain("خصم ٣٠٪ هذا الأسبوع");
    expect(layer).toContain("SLIDE TEXT");
  });

  it("بطاقة الهوية تُحقن نصياً في الشرائح اللاحقة (لا اعتماد على صورة مرجعية)", () => {
    const layer = slideRoleLayer(plan("core"), 1, 3, IDENTITY);
    expect(layer).toContain(IDENTITY.palette);
    expect(layer).toContain(IDENTITY.mood);
    // يمنع نسخ تخطيط الشريحة السابقة
    expect(layer).toContain("do NOT copy the previous slide");
  });
});

describe("الكاروسيل — الخطة الاحتياطية (fallbackSlidePlan)", () => {
  it("كل دور يُنتج خطة احتياطية صالحة بمشهد غير فارغ", () => {
    for (const role of CAROUSEL_ROLES) {
      const sp = fallbackSlidePlan(role);
      expect(sp.role).toBe(role);
      expect(typeof sp.scene).toBe("string");
      expect(sp.scene.length).toBeGreaterThan(5);
    }
  });
});

describe("الكاروسيل — التسعير (3 توليدات)", () => {
  it("تكلفة الكاروسيل = 3 أضعاف التوليد الواحد", () => {
    expect(CAROUSEL_CHARGE).toBe(CHARGE_PER_GENERATION * 3);
  });

  it("عدد الشرائح ثابت = 3", () => {
    expect(CAROUSEL_SLIDE_COUNT).toBe(3);
  });
});

describe("الكاروسيل — تحليل الشرائح المخزّنة (parseCarouselSlides)", () => {
  it("يُعيد مصفوفة فارغة لقيمة null/فارغة/تالفة", () => {
    expect(parseCarouselSlides(null)).toEqual([]);
    expect(parseCarouselSlides(undefined)).toEqual([]);
    expect(parseCarouselSlides("")).toEqual([]);
    expect(parseCarouselSlides("not-json{")).toEqual([]);
  });

  it("يحلّل مصفوفة شرائح صحيحة (تتضمّن حقول الخطة السردية)", () => {
    const slides: CarouselSlide[] = [
      { index: 0, role: "hook", headline: "ابدأ هنا", scene: "cover", prompt: "p0", status: "done", url: "/a.png" },
      { index: 1, role: "core", headline: "القيمة", scene: "grid", prompt: "p1", status: "pending" },
      { index: 2, role: "cta", headline: "اطلب الآن", scene: "close", prompt: "p2", status: "pending" },
    ];
    const parsed = parseCarouselSlides(JSON.stringify(slides));
    expect(parsed).toHaveLength(3);
    expect(parsed[0].role).toBe("hook");
    expect(parsed[0].status).toBe("done");
    expect(parsed[0].headline).toBe("ابدأ هنا");
    expect(parsed[2].role).toBe("cta");
  });
});

describe("الكاروسيل — الأدوار مغطّاة بالكامل (لا حالة undefined)", () => {
  it("كل دور من SlideRole يُنتج نصاً غير فارغ", () => {
    const roles: SlideRole[] = ["hook", "core", "cta"];
    for (let i = 0; i < roles.length; i++) {
      const layer = slideRoleLayer(plan(roles[i]), i, 3);
      expect(typeof layer).toBe("string");
      expect(layer.length).toBeGreaterThan(50);
    }
  });
});

import { carouselSlideRefs } from "./_core/carousel";

describe("الكاروسيل — مراجع صور الشرائح (carouselSlideRefs) — الحل أ: ثبات المنتج", () => {
  const productAndLogo = ["/manus-storage/product.png", "/manus-storage/logo.png"];
  const logoOnly = ["/manus-storage/logo.png"];

  it("الشريحة الأولى لا تخزّن مراجع (تُرسل مباشرة عبر imageUrls)", () => {
    expect(carouselSlideRefs(0, true, productAndLogo, logoOnly)).toBeUndefined();
    expect(carouselSlideRefs(0, false, [], logoOnly)).toBeUndefined();
  });

  it("عند وجود منتج: الشرائح 2 و3 تأخذ المنتج+الشعار (تثبيت شكل المنتج)", () => {
    expect(carouselSlideRefs(1, true, productAndLogo, logoOnly)).toEqual(productAndLogo);
    expect(carouselSlideRefs(2, true, productAndLogo, logoOnly)).toEqual(productAndLogo);
  });

  it("عند عدم وجود منتج: الشرائح 2 و3 تأخذ الشعار فقط (تنوّع سردي كما كان)", () => {
    expect(carouselSlideRefs(1, false, [], logoOnly)).toEqual(logoOnly);
    expect(carouselSlideRefs(2, false, [], logoOnly)).toEqual(logoOnly);
  });

  it("وجود منتج لكن مرجع المنتج+الشعار فارغ: يسقط للشعار فقط بأمان", () => {
    expect(carouselSlideRefs(1, true, [], logoOnly)).toEqual(logoOnly);
  });

  it("بلا شعار ولا منتج: الشرائح التالية بلا مراجع (undefined)", () => {
    expect(carouselSlideRefs(1, false, [], undefined)).toBeUndefined();
  });
});

describe("الكاروسيل — أمانة المنتج (PRODUCT FIDELITY) عند وجود منتج حقيقي", () => {
  const planCore: SlidePlan = { role: "core", headline: "مزيج يرضي حواسك", scene: "value scene" };
  const planHook: SlidePlan = { role: "hook", headline: "هل تذوقت الجمال؟", scene: "cover scene" };

  it("الدور core: عند وجود منتج حقيقي يظهر قيد أمانة المنتج ويمنع التقطيع", () => {
    const layer = slideRoleLayer(planCore, 1, 3, IDENTITY, true);
    expect(layer).toContain("PRODUCT FIDELITY");
    expect(layer).toContain("whole and intact");
    expect(layer).toContain("Do NOT cut it open");
    // يستبدل اقتراح "close-up detail shot" بصياغة تُبقي المنتج كاملاً
    expect(layer).toContain("keep the product whole");
    expect(layer).not.toContain("close-up product/detail shot");
  });

  it("الدور core: بدون منتج حقيقي لا يظهر قيد الأمانة (السلوك القديم محفوظ)", () => {
    const layer = slideRoleLayer(planCore, 1, 3, IDENTITY, false);
    expect(layer).not.toContain("PRODUCT FIDELITY");
    expect(layer).toContain("close-up product/detail shot");
  });

  it("الدور hook: عند وجود منتج حقيقي يظهر قيد أمانة المنتج أيضاً", () => {
    const layer = slideRoleLayer(planHook, 0, 3, undefined, true);
    expect(layer).toContain("PRODUCT FIDELITY");
    expect(layer).toContain("never the product itself");
  });

  it("القيمة الافتراضية لـ hasRealProduct = false لا تكسر التوقيع القديم", () => {
    const layer = slideRoleLayer(planCore, 1, 3, IDENTITY);
    expect(layer).not.toContain("PRODUCT FIDELITY");
  });
});
