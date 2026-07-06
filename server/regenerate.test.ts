import { describe, it, expect } from "vitest";
import { evaluateEligibility } from "./routers/content";

/**
 * اختبار عقد «إعادة التوليد» (content.regenerate).
 *
 * الإجراء regenerate يعيد استخدام نفس منطق الأهلية/المحاسبة المستخدم في generate،
 * مع اشتقاق الوحدات والقيود من نوع التصميم الأصلي:
 *   - الأنواع المفردة (post/testimonial/offer/...): units = 1، غير مقيّدة عن الرصيد المجاني.
 *   - الكاروسيل: units = 3، مقيّدة عن الرصيد المجاني (restrictedFromFree = true).
 *
 * هذه الاختبارات تثبّت أن إعادة التوليد تُحاسَب تماماً كالتوليد الأصلي لكل نوع،
 * فلا يُخصم خطأً ولا يُسمح بنوع متعدد النواتج على الرصيد المجاني.
 */
const base = {
  accountType: null as null,
  planTier: "none" as const,
  quotaTotal: 0,
  quotaUsed: 0,
  extraImages: 0,
};

// محاكاة اشتقاق المعاملات داخل regenerate من نوع السجل الأصلي.
function regenParams(type: string) {
  const isCarousel = type === "carousel";
  const isMulti = isCarousel;
  const units = isMulti ? 3 : 1;
  const multiLabel = isCarousel ? "الكاروسيل" : "العملية";
  return { units, multiLabel, restricted: isMulti };
}

describe("regenerate — اشتقاق وحدات/قيود من نوع الأصل", () => {
  it("النوع المفرد: وحدة واحدة غير مقيّدة عن المجاني", () => {
    const p = regenParams("testimonial");
    expect(p.units).toBe(1);
    expect(p.restricted).toBe(false);
  });

  it("الكاروسيل: 3 وحدات مقيّدة عن المجاني", () => {
    const p = regenParams("carousel");
    expect(p.units).toBe(3);
    expect(p.restricted).toBe(true);
    expect(p.multiLabel).toBe("الكاروسيل");
  });

  it("النوع الترويجي المحذوف يُعامَل كنوع مفرد (وحدة واحدة غير مقيّدة)", () => {
    const p = regenParams("promotional");
    expect(p.units).toBe(1);
    expect(p.restricted).toBe(false);
  });
});

describe("regenerate — محاسبة إعادة توليد نوع مفرد", () => {
  it("يستخدم الرصيد المجاني ضمن الحد", () => {
    const p = regenParams("offer");
    const e = evaluateEligibility(
      { ...base, freeUsed: 0, creditBalance: 0 },
      p.units,
      p.multiLabel,
      p.restricted,
    );
    expect(e.allowed).toBe(true);
    expect(e.isFree).toBe(true);
    expect(e.willCharge).toBe(0);
  });

  it("يخصم 1$ بعد نفاد المجاني عند توفر رصيد", () => {
    const p = regenParams("post");
    const e = evaluateEligibility(
      { ...base, freeUsed: 5, creditBalance: 5 },
      p.units,
      p.multiLabel,
      p.restricted,
    );
    expect(e.allowed).toBe(true);
    expect(e.willCharge).toBe(1);
  });
});

describe("regenerate — محاسبة إعادة توليد كاروسيل (3 وحدات)", () => {
  it("يمنع إعادة توليد كاروسيل على الرصيد المجاني (FREE_TYPE_BLOCKED)", () => {
    const p = regenParams("carousel");
    const e = evaluateEligibility(
      { ...base, freeUsed: 0, creditBalance: 0 },
      p.units,
      p.multiLabel,
      p.restricted,
    );
    expect(e.allowed).toBe(false);
    expect(e.reason).toBe("FREE_TYPE_BLOCKED");
  });

  it("يخصم 3$ لإعادة توليد كاروسيل عند توفر رصيد مدفوع", () => {
    const p = regenParams("carousel");
    const e = evaluateEligibility(
      { ...base, freeUsed: 0, creditBalance: 10 },
      p.units,
      p.multiLabel,
      p.restricted,
    );
    expect(e.allowed).toBe(true);
    expect(e.willCharge).toBe(3);
  });

  it("يستهلك حصة الاشتراك (3) لإعادة توليد كاروسيل للمشترك", () => {
    const p = regenParams("carousel");
    const e = evaluateEligibility(
      {
        ...base,
        freeUsed: 5,
        creditBalance: 0,
        planTier: "growth",
        quotaTotal: 120,
        quotaUsed: 10,
      },
      p.units,
      p.multiLabel,
      p.restricted,
    );
    expect(e.allowed).toBe(true);
    expect(e.useQuota).toBe(true);
    expect(e.units).toBe(3);
  });
});
