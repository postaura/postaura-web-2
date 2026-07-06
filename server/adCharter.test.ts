import { describe, it, expect } from "vitest";
import { professionalAdCharter } from "./_core/adCharter";
import type { Biz } from "@shared/promptEngine";

const BIZ: Biz = {
  name: "مناسبة",
  field: "صالون تجميل",
  desc: "منصة خدمات المرأة الخليجية",
  tone: "ودّية خليجية",
  heroType: "product",
  colors: { p: "#E8503A", s: "#1B2559", a: "#FFB800" },
};

const BIZ_WITH_LOGO: Biz = { ...BIZ, logo: "https://example.com/logo.png" };

describe("ميثاق الإعلان الاحترافي — قفل ألوان الهوية", () => {
  it("يحقن ألوان الهوية الثلاثة حرفياً كلوحة سائدة", () => {
    const charter = professionalAdCharter(BIZ);
    expect(charter).toContain("#E8503A");
    expect(charter).toContain("#1B2559");
    expect(charter).toContain("#FFB800");
    expect(charter).toContain("BRAND COLOR LOCK");
  });

  it("يمنع صراحةً التقاط لون المنتج/العبوة المرجعي لبناء المشهد", () => {
    const charter = professionalAdCharter(BIZ);
    expect(charter).toContain("Do NOT sample or borrow the color of the product");
    expect(charter).toContain("SHAPE and SUBJECT ONLY");
  });

  it("يحدّد اللون الأساسي كلون مهيمن واللوحة كاملة من الهوية", () => {
    const charter = professionalAdCharter(BIZ);
    expect(charter).toContain("dominant");
    expect(charter).toContain("EXCLUSIVELY from the brand identity");
  });

  it("يُعلن أن القفل اللوني يغلب على ألوان الصور المرجعية", () => {
    const charter = professionalAdCharter(BIZ);
    expect(charter).toContain("OVERRIDES any color implied by reference photos");
  });
});

describe("ميثاق الإعلان الاحترافي — البساطة ومنع الازدحام", () => {
  it("يفرض بطلاً واحداً ومساحة فارغة", () => {
    const charter = professionalAdCharter(BIZ);
    expect(charter).toContain("ONE clear hero subject");
    expect(charter).toContain("negative space");
  });

  it("يضع حداً أقصى للعناصر ويمنع الازدحام", () => {
    const charter = professionalAdCharter(BIZ);
    expect(charter).toContain("2–3 deliberate visual elements");
    expect(charter.toLowerCase()).toContain("do not crowd");
  });

  it("يعلن أنه أعلى أولوية ليغلب على أي اقتراح سابق", () => {
    const charter = professionalAdCharter(BIZ);
    expect(charter).toContain("HIGHEST PRIORITY");
  });
});

describe("ميثاق الإعلان الاحترافي — تثبيت الشعار", () => {
  it("بلا شعار: يمنع اختراع أي شعار/أيقونة ولا يذكر استثناء لون الشعار", () => {
    const charter = professionalAdCharter(BIZ);
    expect(charter).toContain("No logo asset is provided");
    expect(charter).toContain("Do NOT invent or draw any logo");
    expect(charter).not.toContain("keeps its own original colors");
  });

  it("مع شعار: يفرض إعادة إنتاجه حرفياً ويمنع إعادة رسمه", () => {
    const charter = professionalAdCharter(BIZ_WITH_LOGO);
    expect(charter).toContain("LOGO STABILITY");
    expect(charter).toContain("Reproduce the provided logo EXACTLY");
    expect(charter).toContain("Do NOT invent, redesign, restyle, or substitute the logo");
  });

  it("مع شعار: يحصر ألوان الشعار داخله ويمنع انتشارها للخلفية", () => {
    const charter = professionalAdCharter(BIZ_WITH_LOGO);
    expect(charter).toContain("keeps its own original colors");
    expect(charter).toContain("INSIDE the logo footprint");
  });
});

describe("ميثاق الإعلان الاحترافي — الطباعة والنبرة", () => {
  it("يفرض طباعة عربية منضبطة ووزناً موحّداً ومنع الاقتطاع", () => {
    const charter = professionalAdCharter(BIZ);
    expect(charter).toContain("ARABIC TYPOGRAPHY");
    expect(charter).toContain("ONE consistent");
    expect(charter).toContain("NEVER clip, crop, overlap, or cut");
  });

  it("يفرض نبرة عنوان واثقة هادئة بلا صراخ تسويقي", () => {
    const charter = professionalAdCharter(BIZ);
    expect(charter).toContain("quietly confident");
    expect(charter.toLowerCase()).toContain("avoid loud hype");
  });
});

describe("ميثاق الإعلان الاحترافي — العزل عن المحرك", () => {
  it("الميثاق نص لاحق مستقل لا يحتوي مفردات أنماط المحرك", () => {
    const charter = professionalAdCharter(BIZ);
    expect(charter).not.toContain("IDEA GROUNDING");
    expect(charter.startsWith("\n\n")).toBe(true);
  });
});
