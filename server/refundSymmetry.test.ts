import { describe, expect, it } from "vitest";
import { evaluateEligibility } from "./routers/content";

// يثبت أن منطق الاسترداد عند فشل الإرسال يعكس الخصم تماماً:
// - مجاني: عدد decrementFreeUsed = chargeUnits
// - حصة: عدد refundQuota = chargeUnits
// - رصيد: مبلغ refundCredit = willCharge
// نحاكي نفس الفرع المستخدم في catch بالاعتماد على نتيجة evaluateEligibility.

type Eligibility = ReturnType<typeof evaluateEligibility>;

function plannedRefund(e: Eligibility, isMulti: boolean) {
  const chargeUnits = (e as { units?: number }).units ?? 1;
  if (!("allowed" in e) || !e.allowed) {
    return { freeDecrements: 0, quotaRefunds: 0, creditRefund: 0 };
  }
  if (e.isFree) {
    return { freeDecrements: chargeUnits, quotaRefunds: 0, creditRefund: 0 };
  }
  if (e.useQuota) {
    return { freeDecrements: 0, quotaRefunds: chargeUnits, creditRefund: 0 };
  }
  if (e.willCharge && e.willCharge > 0) {
    return { freeDecrements: 0, quotaRefunds: 0, creditRefund: e.willCharge };
  }
  void isMulti;
  return { freeDecrements: 0, quotaRefunds: 0, creditRefund: 0 };
}

describe("تماثل الاسترداد العكسي مع الخصم", () => {
  it("حر/مجاني (صورة مفردة): يسترد وحدة مجانية واحدة، بلا رصيد", () => {
    const e = evaluateEligibility(
      { accountType: "freelancer", freeUsed: 0, creditBalance: 0, planTier: "none", quotaTotal: 0, quotaUsed: 0, extraImages: 0 },
      1,
    );
    expect(e.allowed).toBe(true);
    const r = plannedRefund(e, false);
    expect(r).toEqual({ freeDecrements: 1, quotaRefunds: 0, creditRefund: 0 });
  });

  it("حر/مجاني (ترويجي 3 وحدات ضمن المجاني): يسترد 3 وحدات مجانية", () => {
    const e = evaluateEligibility(
      { accountType: "freelancer", freeUsed: 0, creditBalance: 0, planTier: "none", quotaTotal: 0, quotaUsed: 0, extraImages: 0 },
      3,
    );
    expect(e.isFree).toBe(true);
    const r = plannedRefund(e, true);
    expect(r.freeDecrements).toBe(3);
  });

  it("حر/مدفوع بالرصيد (ترويجي): يسترد مبلغ willCharge كاملاً (3$)", () => {
    const e = evaluateEligibility(
      { accountType: "freelancer", freeUsed: 3, creditBalance: 10, planTier: "none", quotaTotal: 0, quotaUsed: 0, extraImages: 0 },
      3,
    );
    expect(e.allowed).toBe(true);
    expect(e.willCharge).toBe(3);
    const r = plannedRefund(e, true);
    expect(r).toEqual({ freeDecrements: 0, quotaRefunds: 0, creditRefund: 3 });
  });

  it("صاحب أعمال/حصة (ترويجي): يسترد 3 وحدات حصة، بلا رصيد", () => {
    const e = evaluateEligibility(
      { accountType: "brand_owner", freeUsed: 3, creditBalance: 0, planTier: "growth", quotaTotal: 100, quotaUsed: 0, extraImages: 0 },
      3,
    );
    expect(e.allowed).toBe(true);
    expect(e.useQuota).toBe(true);
    const r = plannedRefund(e, true);
    expect(r).toEqual({ freeDecrements: 0, quotaRefunds: 3, creditRefund: 0 });
  });

  it("غير مؤهّل (لا اشتراك): لا استرداد إطلاقاً (لم يُخصم شيء)", () => {
    const e = evaluateEligibility(
      { accountType: "brand_owner", freeUsed: 5, creditBalance: 0, planTier: "none", quotaTotal: 0, quotaUsed: 0, extraImages: 0 },
      1,
    );
    expect(e.allowed).toBe(false);
    const r = plannedRefund(e, false);
    expect(r).toEqual({ freeDecrements: 0, quotaRefunds: 0, creditRefund: 0 });
  });
});
