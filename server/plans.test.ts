import { describe, it, expect } from "vitest";
import {
  PLANS,
  getPlan,
  priceForCycle,
  quotaForCycle,
  fullYearlyPrice,
  yearlySavings,
  YEARLY_DISCOUNT,
  EXTRA_IMAGE_PRICE,
  type PlanTier,
} from "@shared/plans";

describe("كتالوج الباقات — الأسعار والحصص الشهرية", () => {
  const expected: Array<{ tier: PlanTier; price: number; images: number }> = [
    { tier: "starter", price: 40, images: 45 },
    { tier: "growth", price: 80, images: 90 },
    { tier: "pro", price: 99, images: 120 },
    { tier: "business", price: 150, images: 200 },
    { tier: "advanced", price: 199, images: 250 },
  ];

  it("يحتوي على خمس باقات بالترتيب الصحيح", () => {
    expect(PLANS.map((p) => p.tier)).toEqual([
      "starter",
      "growth",
      "pro",
      "business",
      "advanced",
    ]);
  });

  it.each(expected)("الباقة %s: السعر الشهري والحصة الشهرية صحيحان", ({ tier, price, images }) => {
    const p = getPlan(tier);
    expect(p.monthlyPrice).toBe(price);
    expect(p.monthlyImages).toBe(images);
    expect(priceForCycle(tier, "monthly")).toBe(price);
    expect(quotaForCycle(tier, "monthly")).toBe(images);
  });

  it("باقة الاحترافية فقط هي المميّزة (الأكثر طلباً)", () => {
    const highlighted = PLANS.filter((p) => p.highlight).map((p) => p.tier);
    expect(highlighted).toEqual(["pro"]);
  });
});

describe("الاشتراك السنوي — خصم 20% والحصة السنوية", () => {
  it("نسبة الخصم السنوي 20% وسعر الصورة الإضافية 1$", () => {
    expect(YEARLY_DISCOUNT).toBe(0.2);
    expect(EXTRA_IMAGE_PRICE).toBe(1);
  });

  it.each(PLANS.map((p) => p.tier))("الباقة %s: السعر السنوي = الشهري×12×0.8", (tier) => {
    const expectedYearly = Math.round(getPlan(tier).monthlyPrice * 12 * 0.8);
    expect(priceForCycle(tier, "yearly")).toBe(expectedYearly);
  });

  it("مثال starter: 40$ شهري → 384$ سنوي مع توفير 96$", () => {
    expect(fullYearlyPrice("starter")).toBe(480);
    expect(priceForCycle("starter", "yearly")).toBe(384);
    expect(yearlySavings("starter")).toBe(96);
  });

  it("الحصة السنوية = الحصة الشهرية × 12 لكل الباقات", () => {
    for (const p of PLANS) {
      expect(quotaForCycle(p.tier, "yearly")).toBe(p.monthlyImages * 12);
    }
  });

  it("التوفير السنوي موجب دائماً ويساوي 20% من السعر الكامل", () => {
    for (const p of PLANS) {
      const full = fullYearlyPrice(p.tier);
      const savings = yearlySavings(p.tier);
      expect(savings).toBeGreaterThan(0);
      // ضمن فرق التقريب
      expect(Math.abs(savings - full * 0.2)).toBeLessThanOrEqual(1);
    }
  });
});

describe("getPlan — التحقق من المدخلات", () => {
  it("يرمي خطأً لباقة غير معروفة", () => {
    expect(() => getPlan("ghost" as PlanTier)).toThrow();
  });
});

import { computeMonthlyRenewal, consumeQuotaSource, addMonthsPure } from "@shared/plans";

describe("منطق التجديد الشهري — computeMonthlyRenewal", () => {
  it("لا يجدّد قبل بلوغ تاريخ التجديد", () => {
    const renewsAt = new Date("2026-07-01T00:00:00Z");
    const now = new Date("2026-06-20T00:00:00Z");
    const r = computeMonthlyRenewal(renewsAt, now);
    expect(r.renewed).toBe(false);
    expect(r.nextRenewsAt.getTime()).toBe(renewsAt.getTime());
  });

  it("يجدّد مرة واحدة عند تجاوز شهر واحد", () => {
    const renewsAt = new Date("2026-06-01T00:00:00Z");
    const now = new Date("2026-06-10T00:00:00Z");
    const r = computeMonthlyRenewal(renewsAt, now);
    expect(r.renewed).toBe(true);
    expect(r.nextRenewsAt.getTime()).toBe(addMonthsPure(renewsAt, 1).getTime());
  });

  it("يدفع التاريخ للأمام عبر عدة أشهر فائتة حتى يتجاوز اللحظة الحالية", () => {
    const renewsAt = new Date("2026-01-01T00:00:00Z");
    const now = new Date("2026-04-15T00:00:00Z");
    const r = computeMonthlyRenewal(renewsAt, now);
    expect(r.renewed).toBe(true);
    // أول تاريخ تجديد يتجاوز 15 أبريل هو 1 مايو
    expect(r.nextRenewsAt.getTime()).toBeGreaterThan(now.getTime());
    expect(r.nextRenewsAt.getMonth()).toBe(4); // مايو (0-indexed)
  });
});

describe("مصدر استهلاك الصورة — consumeQuotaSource", () => {
  it("يستخدم الحصة الأساسية عند توفرها", () => {
    expect(consumeQuotaSource(120, 10, 0)).toBe("quota");
  });

  it("يستخدم الصور الإضافية عند نفاد الحصة الأساسية", () => {
    expect(consumeQuotaSource(45, 45, 5)).toBe("extra");
  });

  it("يمنع الاستهلاك عند نفاد الحصة والصور الإضافية معاً", () => {
    expect(consumeQuotaSource(45, 45, 0)).toBe("none");
  });
});
