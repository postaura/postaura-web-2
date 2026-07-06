import { describe, it, expect } from "vitest";
import { buildPrompt, type Biz } from "@shared/promptEngine";

// نشاط اختباري بسيط (منتج مادي) لاختبار وسوم «قبل/بعد» حسب اللغة.
const biz: Biz = {
  name: "متجر تجريبي",
  field: "ملابس",
  desc: "متجر ملابس عصري",
  tone: "professional",
  heroType: "product",
  colors: { p: "#1f2937", s: "#f97316", a: "#10b981" },
};

// نمط conceptual هو الذي يمرّ على conceptualTypeLayer (كتلة قبل/بعد المعدّلة).
const MODE = "conceptual";

describe("BEFORE/AFTER state labels follow the selected language", () => {
  it("English (lang=en) → forces ENGLISH labels and forbids Arabic قبل/بعد on the design", () => {
    const prompt = buildPrompt(
      "تحوّل المظهر بعد استخدام المنتج",
      "beforeafter",
      MODE,
      "instagram",
      biz,
      undefined,
      undefined,
      { lang: "en" },
    );
    expect(prompt).toContain("ON-DESIGN STATE LABELS");
    expect(prompt).toContain("it MUST be written in ENGLISH");
    expect(prompt).toContain("NEVER write these labels in Arabic");
  });

  it("Arabic (no langOptions) → keeps the protected baseline (Arabic labels, no English label directive)", () => {
    const prompt = buildPrompt(
      "تحوّل المظهر بعد استخدام المنتج",
      "beforeafter",
      MODE,
      "instagram",
      biz,
      undefined,
      undefined,
      undefined,
    );
    expect(prompt).not.toContain("ON-DESIGN STATE LABELS");
    expect(prompt).not.toContain("NEVER write these labels in Arabic");
    expect(prompt).toContain("وسوم الحالتين على التصميم");
  });

  it("Arabic explicit (lang=ar) → also stays on the Arabic baseline for labels", () => {
    const prompt = buildPrompt(
      "تحوّل المظهر بعد استخدام المنتج",
      "beforeafter",
      MODE,
      "instagram",
      biz,
      undefined,
      undefined,
      { lang: "ar" },
    );
    expect(prompt).not.toContain("it MUST be written in ENGLISH");
    expect(prompt).toContain("وسوم الحالتين على التصميم");
  });
});
