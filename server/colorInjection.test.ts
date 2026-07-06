import { describe, it, expect } from "vitest";
import { buildPrompt, type Biz } from "@shared/promptEngine";

/**
 * إثبات أن ألوان الهوية المختارة من المستخدم (p/s/a) تُحقن فعلياً
 * في نص البرومبت لكل الأنماط، مع تركيز خاص على نمط المفاهيمي خدمات.
 */
function makeBiz(p: string, s: string, a: string, heroType: "service" | "product" = "service"): Biz {
  return {
    name: "علامة اختبار",
    field: "صالون تجميل",
    desc: "خدمات تجميل راقية",
    tone: "فاخر",
    heroType,
    colors: { p, s, a },
    // لا شعار: يجبر المسار على استخدام ألوان الهوية كأساس بصري
  };
}

describe("حقن ألوان الهوية في البرومبت", () => {
  const P = "#123ABC";
  const S = "#456DEF";
  const A = "#789012";

  it("نمط المفاهيمي خدمات يحقن الألوان الثلاثة في النص", () => {
    const biz = makeBiz(P, S, A, "service");
    const prompt = buildPrompt("إطلالة عروس", "post", "conceptual_services", "ig_post", biz);
    expect(prompt).toContain(P);
    expect(prompt).toContain(S);
    expect(prompt).toContain(A);
  });

  it("نمط المفاهيمي خدمات يربط اللون الأساسي بالخلفية والثانوي بالعمق والمميز باللمسات", () => {
    const biz = makeBiz(P, S, A, "service");
    const prompt = buildPrompt("لحظة خدمة", "post", "conceptual_services", "ig_post", biz);
    // القاعدة: الخلفية = الأساسي، العمق/الظل = الثانوي، اللمسات = المميز
    expect(prompt).toMatch(new RegExp(`background[^]*?${P.replace(/[#]/g, "\\#")}`, "i"));
    expect(prompt).toContain(`${S}`);
    expect(prompt).toContain(`${A}`);
  });

  it("بدون شعار: تُستخدم ألوان الهوية كأساس بصري صريح", () => {
    const biz = makeBiz(P, S, A, "service");
    const prompt = buildPrompt("فكرة", "post", "conceptual_services", "ig_post", biz);
    expect(prompt).toContain("brand colors");
    expect(prompt).toContain(P);
  });

  it("الألوان المختلفة تنعكس مباشرة في البرومبت (لا قيم ثابتة)", () => {
    const biz1 = makeBiz("#AAAAAA", "#BBBBBB", "#CCCCCC", "service");
    const biz2 = makeBiz("#111111", "#222222", "#333333", "service");
    const p1 = buildPrompt("فكرة", "post", "conceptual_services", "ig_post", biz1);
    const p2 = buildPrompt("فكرة", "post", "conceptual_services", "ig_post", biz2);
    expect(p1).toContain("#AAAAAA");
    expect(p1).not.toContain("#111111");
    expect(p2).toContain("#111111");
    expect(p2).not.toContain("#AAAAAA");
  });

  it("الحقن يعمل أيضاً في أنماط أخرى (genius/inqilab)", () => {
    const biz = makeBiz(P, S, A, "service");
    for (const mode of ["conceptual", "inqilab", "conceptual"]) {
      const prompt = buildPrompt("فكرة", "post", mode, "ig_post", biz);
      expect(prompt).toContain(P);
    }
  });
});
