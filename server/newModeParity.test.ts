import { describe, it, expect } from "vitest";
import { MODES as SHARED_MODES, buildPrompt, type Biz } from "../shared/promptEngine";
import { MODES as CATALOG_MODES } from "../client/src/lib/catalog";
import { ar, en } from "../client/src/lib/i18n/base";

// ============================================================
// اختبار حارس: يضمن أن أي نمط جديد يُضاف يبقى متوافقاً 100% مع البنية الحالية.
// مرجع التوثيق: references/adding-a-new-mode.md
// إن أضفت نمطاً في مكان ونسيت الآخر، أحد هذه الاختبارات سيفشل قبل النشر.
// ============================================================

const VALID_FOR = new Set(["all", "product", "service"]);

describe("تطابق قائمتي MODES بين shared و catalog (حارس إضافة نمط جديد)", () => {
  it("نفس عدد الأنماط في shared و catalog", () => {
    expect(CATALOG_MODES.length).toBe(SHARED_MODES.length);
  });

  it("نفس مجموعة المعرّفات (id) في الجهتين", () => {
    const sharedIds = SHARED_MODES.map((m) => m.id).sort();
    const catalogIds = CATALOG_MODES.map((m) => m.id).sort();
    expect(catalogIds).toEqual(sharedIds);
  });

  it("حقل for متطابق لكل نمط بين shared و catalog، وقيمته صالحة", () => {
    for (const sm of SHARED_MODES) {
      const cm = CATALOG_MODES.find((m) => m.id === sm.id);
      expect(cm, `النمط ${sm.id} مفقود في catalog`).toBeTruthy();
      expect(VALID_FOR.has(sm.for), `for غير صالح للنمط ${sm.id}: ${sm.for}`).toBe(true);
      expect(cm!.for).toBe(sm.for);
    }
  });

  it("معرّفات الأنماط بحروف صغيرة لاتينية/أرقام/شرطة سفلية فقط (تصلح للحقن والترجمة)", () => {
    for (const sm of SHARED_MODES) {
      expect(sm.id).toMatch(/^[a-z0-9_]+$/);
    }
  });
});

describe("اكتمال ترجمة كل نمط (عربي + إنجليزي) — لا مفتاح خام", () => {
  it("لكل نمط مفاتيح mode.<id>.label/d/dt موجودة في ar و en", () => {
    for (const sm of SHARED_MODES) {
      for (const suffix of ["label", "d", "dt"]) {
        const key = `mode.${sm.id}.${suffix}`;
        expect(ar[key], `مفتاح عربي مفقود: ${key}`).toBeTruthy();
        expect(en[key], `مفتاح إنجليزي مفقود: ${key}`).toBeTruthy();
        expect((ar[key] || "").trim().length).toBeGreaterThan(0);
        expect((en[key] || "").trim().length).toBeGreaterThan(0);
      }
      // اسم النمط يجب أن يختلف بين اللغتين (لا نسخ حرفي للعربية في الإنجليزية)
      expect(ar[`mode.${sm.id}.label`]).not.toBe(en[`mode.${sm.id}.label`]);
    }
  });
});

describe("كل نمط يُنتج برومبتاً غير فارغ عبر buildPrompt (يرث الجذع والذيل المشترك)", () => {
  const biz: Biz = {
    name: "متجر تجريبي",
    field: "مطعم",
    colors: { p: "#C0392B", s: "#2C3E50", a: "#F1C40F" },
    heroType: "product",
  } as Biz;

  it("لكل نمط: prompt نصّي غير فارغ ويتجاوز حداً أدنى معقولاً", () => {
    for (const sm of SHARED_MODES) {
      const prompt = buildPrompt("فكرة اختبار", "snap", sm.id, "instagram", biz);
      expect(typeof prompt).toBe("string");
      expect(prompt.trim().length, `النمط ${sm.id} أنتج برومبتاً قصيراً/فارغاً`).toBeGreaterThan(200);
    }
  });

  it("المسار العربي (بلا langOptions) لا يحقن طبقة لغة لأي نمط", () => {
    for (const sm of SHARED_MODES) {
      const prompt = buildPrompt("فكرة اختبار", "snap", sm.id, "instagram", biz);
      // طبقة اللغة الإنجليزية تحقن نظام كتابة لاتيني؛ يجب ألا تظهر في المسار العربي
      expect(prompt).not.toContain("TEXT RENDERING SUB-LAYER");
    }
  });
});
