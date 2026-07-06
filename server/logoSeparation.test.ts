import { describe, it, expect } from "vitest";
import { buildPrompt, type Biz } from "@shared/promptEngine";

/**
 * يختبر سلوك التعامل مع الشعار في الأنماط الأربعة المعتمدة.
 *
 * السلوك الفعلي (تم التحقق منه مباشرة من المحرك):
 * - كل الأنماط الأربعة بوجود شعار تستخدم "SACRED LOGO PROTOCOL".
 * - عزل ألوان الشعار "LOGO COLOR ISOLATION" يُحقن فقط عندما يطلب العميل
 *   ألوان الهوية فقط (useLogoColors === false) مع وجود شعار.
 * - بدون شعار: تظهر عبارة "No logo uploaded" وألوان الهوية الثلاثة.
 */
function makeBiz(opts: { logo?: boolean; useLogoColors?: boolean; service?: boolean } = {}): Biz {
  const service = opts.service ?? true;
  return {
    name: "علامة اختبار",
    field: service ? "صالون تجميل" : "مطعم وجبات سريعة",
    desc: "وصف تجريبي للنشاط",
    tone: "فاخر",
    heroType: service ? "service" : "product",
    colors: { p: "#123ABC", s: "#456DEF", a: "#789012" },
    ...(opts.logo ? { logo: "https://example.com/logo.png" } : {}),
    ...(opts.useLogoColors === false ? { useLogoColors: false } : {}),
    ...(!service ? { productImage: "https://example.com/product.png" } : {}),
  };
}

const ALL_MODES = ["conceptual", "conceptual_services", "inqilab", "dawaran"];

describe("الشعار في الأنماط الأربعة: SACRED LOGO PROTOCOL", () => {
  for (const mode of ALL_MODES) {
    it(`[${mode}] مع شعار: يستخدم SACRED LOGO PROTOCOL`, () => {
      const prompt = buildPrompt("فكرة اختبار", "post", mode, "ig_post", makeBiz({ logo: true }));
      expect(prompt).toContain("SACRED LOGO PROTOCOL");
    });

    it(`[${mode}] بدون شعار: يستخدم No logo uploaded مع ألوان الهوية`, () => {
      const prompt = buildPrompt("فكرة اختبار", "post", mode, "ig_post", makeBiz({ logo: false }));
      expect(prompt).toContain("No logo uploaded");
      expect(prompt).toContain("#123ABC");
    });
  }
});

describe("عزل ألوان الشعار: يظهر فقط عند طلب ألوان الهوية فقط (useLogoColors=false)", () => {
  for (const mode of ALL_MODES) {
    it(`[${mode}] مع شعار + useLogoColors=false: يحقن LOGO COLOR ISOLATION`, () => {
      const prompt = buildPrompt(
        "فكرة اختبار",
        "post",
        mode,
        "ig_post",
        makeBiz({ logo: true, useLogoColors: false }),
      );
      expect(prompt).toContain("BRAND-ONLY COLOR OVERRIDE");
      expect(prompt).toContain("Do NOT extract, sample, derive, or echo ANY color from the logo");
    });

    it(`[${mode}] مع شعار + useLogoColors=false: ألوان الهوية الثلاثة حاضرة`, () => {
      const prompt = buildPrompt(
        "فكرة اختبار",
        "post",
        mode,
        "ig_post",
        makeBiz({ logo: true, useLogoColors: false }),
      );
      expect(prompt).toContain("#123ABC");
      expect(prompt).toContain("#456DEF");
      expect(prompt).toContain("#789012");
    });
  }
});

describe("استخراج ألوان الشعار (السلوك الافتراضي مع الشعار، بلا عزل)", () => {
  // هذه الأنماط تستخرج ألوان اللوقو وتستخدمها عبر التصميم عند وجود شعار دون طلب عزل.
  for (const mode of ["conceptual_services", "inqilab", "dawaran"]) {
    it(`[${mode}] مع شعار (افتراضي): يستخرج ألوان اللوقو بلا عزل`, () => {
      const prompt = buildPrompt("فكرة اختبار", "post", mode, "ig_post", makeBiz({ logo: true }));
      expect(prompt).toContain("Extract the visual color palette and emotional identity from the logo");
      expect(prompt).not.toContain("LOGO COLOR ISOLATION");
    });
  }

  // الانقلاب وبلا حدود يضيفان سطر الاستخدام الطبيعي لألوان اللوقو.
  for (const mode of ["inqilab", "dawaran"]) {
    it(`[${mode}] مع شعار: يستخدم ألوان اللوقو طبيعياً عبر التصميم`, () => {
      const prompt = buildPrompt("فكرة اختبار", "post", mode, "ig_post", makeBiz({ logo: true }));
      expect(prompt).toContain("Use the logo colors naturally across");
    });
  }
});
