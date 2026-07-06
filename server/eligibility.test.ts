import { describe, it, expect } from "vitest";
import { evaluateEligibility } from "./routers/content";

// النموذج موحّد الآن: لا فرق بين أنواع الحساب.
// ترتيب الأهلية: 1) رصيد مجاني (عدا الترويجي/الكاروسيل) 2) رصيد مدفوع 3) حصة اشتراك.
const base = {
  accountType: null as null,
  planTier: "none" as const,
  quotaTotal: 0,
  quotaUsed: 0,
  extraImages: 0,
};

describe("evaluateEligibility — التجارب المجانية", () => {
  it("يسمح بالتوليد المجاني ضمن الحد (بلا علامة مائية — أُلغيت بالكامل)", () => {
    const a = evaluateEligibility({ ...base, freeUsed: 0, creditBalance: 0 });
    expect(a.allowed).toBe(true);
    expect(a.isFree).toBe(true);
    expect(a.willCharge).toBe(0);
    expect("watermark" in a).toBe(false);

    const b = evaluateEligibility({ ...base, freeUsed: 2, creditBalance: 0 });
    expect(b.allowed).toBe(true);
    expect("watermark" in b).toBe(false);
  });
});

describe("evaluateEligibility — بعد انتهاء التجارب (رصيد مدفوع)", () => {
  it("يسمح ويُخصم 1$ عند توفر رصيد كافٍ", () => {
    const e = evaluateEligibility({ ...base, freeUsed: 5, creditBalance: 5 });
    expect(e.allowed).toBe(true);
    expect(e.isFree).toBe(false);
    expect(e.willCharge).toBe(1);
  });

  it("يمنع التوليد ويطلب تعبئة الرصيد/الاشتراك عند نفاد كل شيء", () => {
    const e = evaluateEligibility({ ...base, freeUsed: 5, creditBalance: 0 });
    expect(e.allowed).toBe(false);
    expect(e.reason).toBe("NEED_CREDIT");
    expect(e.message).toContain("تعبئة الرصيد");
  });
});

describe("evaluateEligibility — حصة الاشتراك", () => {
  it("يسمح ويستهلك الحصة عند توفر رصيد صور في الباقة", () => {
    const e = evaluateEligibility({
      ...base,
      freeUsed: 5,
      creditBalance: 0,
      planTier: "pro",
      quotaTotal: 120,
      quotaUsed: 10,
    });
    expect(e.allowed).toBe(true);
    expect(e.willCharge).toBe(0);
    expect(e.useQuota).toBe(true);
  });

  it("يسمح بالاعتماد على الصور الإضافية عند نفاد الحصة الأساسية", () => {
    const e = evaluateEligibility({
      ...base,
      freeUsed: 5,
      creditBalance: 0,
      planTier: "starter",
      quotaTotal: 45,
      quotaUsed: 45,
      extraImages: 5,
    });
    expect(e.allowed).toBe(true);
    expect(e.useQuota).toBe(true);
  });

  it("يمنع عند نفاد الحصة والصور الإضافية والرصيد معاً", () => {
    const e = evaluateEligibility({
      ...base,
      freeUsed: 5,
      creditBalance: 0,
      planTier: "starter",
      quotaTotal: 45,
      quotaUsed: 45,
      extraImages: 0,
    });
    expect(e.allowed).toBe(false);
    expect(e.reason).toBe("NEED_CREDIT");
  });
});

describe("evaluateEligibility — منع الترويجي/الكاروسيل على المجاني", () => {
  it("يمنع النوع المقيّد على المجاني (FREE_TYPE_BLOCKED)", () => {
    const e = evaluateEligibility(
      { ...base, freeUsed: 0, creditBalance: 0 },
      3,
      "الإعلان الترويجي",
      true,
    );
    expect(e.allowed).toBe(false);
    expect(e.reason).toBe("FREE_TYPE_BLOCKED");
  });

  it("يسمح بالنوع المقيّد عند وجود رصيد مدفوع", () => {
    const e = evaluateEligibility(
      { ...base, freeUsed: 0, creditBalance: 5 },
      3,
      "الكاروسيل",
      true,
    );
    expect(e.allowed).toBe(true);
    expect(e.willCharge).toBe(3);
  });
});

describe("evaluateEligibility — صياغة رسالة النوع متعدد الوحدات (multiLabel)", () => {
  it("رسالة نقص الرصيد للترويجي تذكر «الإعلان الترويجي» لا «الكاروسيل»", () => {
    const e = evaluateEligibility(
      { ...base, freeUsed: 3, creditBalance: 0 },
      3,
      "الإعلان الترويجي",
    );
    expect(e.allowed).toBe(false);
    expect(e.reason).toBe("NEED_CREDIT");
    expect(e.message).toContain("الإعلان الترويجي");
    expect(e.message).not.toContain("الكاروسيل");
  });

  it("رسالة الكاروسيل تبقى تذكر «الكاروسيل»", () => {
    const e = evaluateEligibility(
      { ...base, freeUsed: 3, creditBalance: 0 },
      3,
      "الكاروسيل",
    );
    expect(e.message).toContain("الكاروسيل");
  });

  it("الوحدة الواحدة (n=1) لا تتأثر بـmultiLabel وتبقى رسالتها العامة", () => {
    const e = evaluateEligibility(
      { ...base, freeUsed: 5, creditBalance: 0 },
      1,
      "الإعلان الترويجي",
    );
    expect(e.message).toContain("تعبئة الرصيد");
    expect(e.message).not.toContain("الإعلان الترويجي");
  });
});

describe("evaluateEligibility — الحد المجاني الديناميكي (freeLimit)", () => {
  it("الافتراضي freeLimit=5 يسمح بالتوليد المجاني (freeUsed=2)", () => {
    const e = evaluateEligibility({ ...base, freeUsed: 2, creditBalance: 0 });
    expect(e.allowed).toBe(true);
    expect(e.isFree).toBe(true);
  });

  it("رفع الحد إلى 5 يسمح بالمجاني عند freeUsed=4", () => {
    const e = evaluateEligibility(
      { ...base, freeUsed: 4, creditBalance: 0 },
      1,
      "العملية",
      false,
      5,
    );
    expect(e.allowed).toBe(true);
    expect(e.isFree).toBe(true);
  });

  it("خفض الحد إلى 1 يمنع المجاني عند freeUsed=1 (لا رصيد)", () => {
    const e = evaluateEligibility(
      { ...base, freeUsed: 1, creditBalance: 0 },
      1,
      "العملية",
      false,
      1,
    );
    expect(e.allowed).toBe(false);
    expect(e.reason).toBe("NEED_CREDIT");
  });
});

describe("evaluateEligibility — إيقاف التجربة المجانية للجميع (freeLimit=0)", () => {
  it("مستخدم جديد (freeUsed=0) لا يحصل على مجاني عند الإيقاف ويُطلب منه الشراء", () => {
    const e = evaluateEligibility(
      { ...base, freeUsed: 0, creditBalance: 0 },
      1,
      "العملية",
      false,
      0,
    );
    expect(e.allowed).toBe(false);
    expect(e.reason).toBe("NEED_CREDIT");
  });

  it("مستخدم حالي لديه رصيد مدفوع يبقى قادراً على الشراء رغم إيقاف المجاني", () => {
    const e = evaluateEligibility(
      { ...base, freeUsed: 0, creditBalance: 5 },
      1,
      "العملية",
      false,
      0,
    );
    expect(e.allowed).toBe(true);
    expect(e.isFree).toBe(false);
    expect(e.willCharge).toBe(1);
  });

  it("مشترك بباقة يبقى قادراً على استهلاك حصته رغم إيقاف المجاني", () => {
    const e = evaluateEligibility(
      { ...base, freeUsed: 0, creditBalance: 0, planTier: "pro", quotaTotal: 120, quotaUsed: 0 },
      1,
      "العملية",
      false,
      0,
    );
    expect(e.allowed).toBe(true);
    expect(e.useQuota).toBe(true);
  });
});
