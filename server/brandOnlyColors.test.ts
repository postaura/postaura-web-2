import { describe, it, expect } from "vitest";
import { buildPrompt, type Biz } from "@shared/promptEngine";

/**
 * طبقة "ألوان الهوية فقط" (BRAND-ONLY COLOR OVERRIDE):
 * - عند useLogoColors === false ووجود شعار: تُلحق تعليمة قاطعة تمنع استخراج/استلهام ألوان الشعار،
 *   وتفرض اشتقاق كل ألوان التصميم من لوحة الهوية الثلاثة فقط.
 * - الوضع الافتراضي (useLogoColors غير محدد أو true): لا تُلحق التعليمة (السلوك القديم يبقى كما هو).
 * - بدون شعار: التعليمة لا تُلحق إطلاقاً (لا معنى لعزل ألوان شعار غير موجود).
 */
function makeBiz(opts: { logo?: boolean; useLogoColors?: boolean }): Biz {
  return {
    name: "علامة اختبار",
    field: "صالون تجميل",
    desc: "خدمات تجميل راقية",
    tone: "فاخر",
    heroType: "service",
    colors: { p: "#123ABC", s: "#456DEF", a: "#789012" },
    ...(opts.logo ? { logo: "https://example.com/logo.png" } : {}),
    ...(opts.useLogoColors !== undefined ? { useLogoColors: opts.useLogoColors } : {}),
  };
}

const ALL_MODES = ["conceptual_services", "inqilab", "dawaran", "conceptual"];

describe("BRAND-ONLY COLOR OVERRIDE — ألوان الهوية فقط", () => {
  for (const mode of ALL_MODES) {
    it(`[${mode}] useLogoColors=false مع شعار: تُلحق تعليمة العزل القاطعة`, () => {
      const prompt = buildPrompt("فكرة", "post", mode, "ig_post", makeBiz({ logo: true, useLogoColors: false }));
      expect(prompt).toContain("BRAND-ONLY COLOR OVERRIDE");
      expect(prompt).toContain("Do NOT extract, sample, derive, or echo ANY color from the logo");
      // لوحة الهوية الثلاثة مذكورة صراحةً كمصدر وحيد
      expect(prompt).toContain("#123ABC");
      expect(prompt).toContain("#456DEF");
      expect(prompt).toContain("#789012");
    });

    it(`[${mode}] الافتراضي (useLogoColors غير محدد): لا تُلحق تعليمة العزل`, () => {
      const prompt = buildPrompt("فكرة", "post", mode, "ig_post", makeBiz({ logo: true }));
      expect(prompt).not.toContain("BRAND-ONLY COLOR OVERRIDE");
    });

    it(`[${mode}] useLogoColors=true صراحةً: لا تُلحق تعليمة العزل`, () => {
      const prompt = buildPrompt("فكرة", "post", mode, "ig_post", makeBiz({ logo: true, useLogoColors: true }));
      expect(prompt).not.toContain("BRAND-ONLY COLOR OVERRIDE");
    });
  }

  it("بدون شعار + useLogoColors=false: لا تُلحق التعليمة (لا شعار يُعزل)", () => {
    const prompt = buildPrompt("فكرة", "post", "conceptual_services", "ig_post", makeBiz({ useLogoColors: false }));
    expect(prompt).not.toContain("BRAND-ONLY COLOR OVERRIDE");
  });

  it("التعليمة تأتي في نهاية البرومبت (أعلى أولوية تَجُبّ ما قبلها)", () => {
    const prompt = buildPrompt("فكرة", "post", "conceptual_services", "ig_post", makeBiz({ logo: true, useLogoColors: false }));
    const idx = prompt.indexOf("BRAND-ONLY COLOR OVERRIDE");
    expect(idx).toBeGreaterThan(0);
    // لا يوجد محتوى جوهري بعدها سوى تفاصيل التعليمة نفسها
    expect(prompt.trim().endsWith("this override wins.")).toBe(true);
  });
});
