import { describe, it, expect } from "vitest";
import { evaluateEligibility } from "./routers/content";
import { isMonthlySubscriber, maxBrandsFor, MAX_BRANDS_SUBSCRIBER, MAX_BRANDS_FREE } from "./db";

// مستخدم أساسي للاختبار (نوع موحّد — لا فرق بين أنواع الحساب)
function baseUser(overrides: Partial<Parameters<typeof evaluateEligibility>[0]> = {}) {
  return {
    accountType: null,
    freeUsed: 0,
    creditBalance: 0,
    planTier: "none" as const,
    quotaTotal: 0,
    quotaUsed: 0,
    extraImages: 0,
    ...overrides,
  };
}

describe("الرصيد الترحيبي المجاني (5 توليدات = 5$)", () => {
  it("يسمح بالأنماط العادية على الرصيد المجاني", () => {
    const r = evaluateEligibility(baseUser({ freeUsed: 0 }), 1, "العملية", false);
    expect(r.allowed).toBe(true);
    expect(r.isFree).toBe(true);
    expect(r.willCharge).toBe(0);
  });

  it("ينفد بعد 5 توليدات مجانية", () => {
    const r = evaluateEligibility(baseUser({ freeUsed: 5 }), 1, "العملية", false);
    expect(r.allowed).toBe(false);
    expect(r.reason).toBe("NEED_CREDIT");
  });
});

describe("منع المحتوى الترويجي/الكاروسيل على الرصيد المجاني", () => {
  it("يمنع النوع المقيّد على المستخدم المجاني (لا رصيد ولا اشتراك)", () => {
    const r = evaluateEligibility(baseUser({ freeUsed: 0 }), 3, "الكاروسيل", true);
    expect(r.allowed).toBe(false);
    expect(r.reason).toBe("FREE_TYPE_BLOCKED");
  });

  it("يسمح بالنوع المقيّد عند وجود رصيد مدفوع كافٍ (بدون اشتراك)", () => {
    const r = evaluateEligibility(baseUser({ freeUsed: 0, creditBalance: 5 }), 3, "الكاروسيل", true);
    expect(r.allowed).toBe(true);
    expect(r.isFree).toBe(false);
    expect(r.willCharge).toBe(3);
  });

  it("يسمح بالنوع المقيّد للمشترك الشهري عبر الحصة", () => {
    const r = evaluateEligibility(
      baseUser({ freeUsed: 0, planTier: "growth", quotaTotal: 100, quotaUsed: 0 }),
      3,
      "المحتوى الترويجي",
      true,
    );
    expect(r.allowed).toBe(true);
    expect(r.useQuota).toBe(true);
  });
});

describe("الرصيد المدفوع متاح للجميع", () => {
  it("يخصم من الرصيد المدفوع بعد نفاد المجاني لأي مستخدم", () => {
    const r = evaluateEligibility(baseUser({ freeUsed: 5, creditBalance: 2 }), 1, "العملية", false);
    expect(r.allowed).toBe(true);
    expect(r.willCharge).toBe(1);
    expect(r.useQuota).toBe(false);
  });
});

describe("حالة الاشتراك الشهري", () => {
  it("planTier=none يعني غير مشترك", () => {
    expect(isMonthlySubscriber({ planTier: "none" })).toBe(false);
    expect(isMonthlySubscriber({ planTier: null })).toBe(false);
    expect(isMonthlySubscriber(null)).toBe(false);
  });

  it("أي باقة فعّالة تعني مشترك", () => {
    expect(isMonthlySubscriber({ planTier: "starter" })).toBe(true);
    expect(isMonthlySubscriber({ planTier: "advanced" })).toBe(true);
  });
});

describe("حد العلامات التجارية 6/1", () => {
  it("المشترك الشهري حتى 6 علامات", () => {
    expect(maxBrandsFor({ planTier: "pro" })).toBe(MAX_BRANDS_SUBSCRIBER);
    expect(maxBrandsFor({ planTier: "pro" })).toBe(6);
  });

  it("غير المشترك علامة واحدة فقط", () => {
    expect(maxBrandsFor({ planTier: "none" })).toBe(MAX_BRANDS_FREE);
    expect(maxBrandsFor(null)).toBe(1);
  });
});
