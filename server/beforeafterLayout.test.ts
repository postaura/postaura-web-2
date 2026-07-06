import { describe, it, expect } from "vitest";
import { buildPrompt, type Biz } from "@shared/promptEngine";

const foodBiz: Biz = {
  name: "عصير تايم",
  field: "محل عصائر طازجة",
  desc: "عصائر طبيعية طازجة",
  heroType: "product",
  selectedProduct: "عصير برتقال",
  productImage: "https://example.com/juice.jpg",
  logo: "",
  useLogoColors: true,
  colors: { p: "#E2563E", s: "#1F2937", a: "#F59E0B" },
  headlineFont: "",
  bodyFont: "",
  contactPrice: "",
} as unknown as Biz;

const MODES = ["conceptual", "hurr", "conceptual_services", "inqilab", "dawaran"];

describe("قبل/بعد: الاتجاه أفقي (فوق/تحت) لا عمودي", () => {
  for (const mode of MODES) {
    it(`mode=${mode}: يفرض تكديساً أفقياً ويمنع التقسيم العمودي`, () => {
      const p = buildPrompt("", "beforeafter", mode, "instagram", foodBiz, undefined, undefined, { seed: 11 });
      // يفرض التكديس الأفقي
      expect(p.includes("HORIZONTAL STACK")).toBe(true);
      // AFTER في الأعلى و BEFORE في الأسفل
      expect(p.includes("TOP half") && p.includes("BOTTOM half")).toBe(true);
      // يمنع التقسيم العمودي/الجانبي صراحةً
      expect(p.toLowerCase().includes("vertical left-vs-right split")).toBe(true);
      expect(p.toLowerCase().includes("side-by-side")).toBe(true);
    });
  }
});
