import { describe, it, expect } from "vitest";
import { decideRecurringAction, parseMfDate } from "./_core/recurringMaintenance";
import { pickRecurringMethod, type MfPaymentMethod } from "./_core/myfatoorah";

/**
 * اختبارات منطق الاشتراك التكراري المحض (بلا شبكة/قاعدة بيانات).
 * تغطّي:
 * - parseMfDate: تحليل تواريخ MyFatoorah.
 * - decideRecurringAction: قرار التجديد/التخفيض/الفشل/الإلغاء.
 * - pickRecurringMethod: اختيار طريقة فيزا/ماستر الداعمة للتكرار.
 * - منطق ترحيل الصور عند الترقية + ضبط quotaUsed السالب.
 */

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date("2026-06-11T00:00:00Z");

// ----- parseMfDate -----
describe("parseMfDate", () => {
  it("returns null for empty/invalid", () => {
    expect(parseMfDate(null)).toBeNull();
    expect(parseMfDate(undefined)).toBeNull();
    expect(parseMfDate("")).toBeNull();
    expect(parseMfDate("not-a-date")).toBeNull();
  });

  it("parses an ISO date", () => {
    const d = parseMfDate("2026-07-01T10:00:00Z");
    expect(d).toBeInstanceOf(Date);
    expect(d?.getUTCFullYear()).toBe(2026);
    expect(d?.getUTCMonth()).toBe(6); // July
  });
});

// ----- decideRecurringAction -----
describe("decideRecurringAction", () => {
  const base = {
    remoteStatus: "Active",
    nextPayDate: null as Date | null,
    lastChargeAt: null as Date | null,
    renewsAt: null as Date | null,
    pendingDowngradeTier: "none" as const,
    now: NOW,
  };

  it("Uncompleted -> fail (immediate)", () => {
    expect(decideRecurringAction({ ...base, remoteStatus: "Uncompleted" })).toBe("fail");
  });

  it("Canceled before period end -> none", () => {
    expect(
      decideRecurringAction({
        ...base,
        remoteStatus: "Canceled",
        renewsAt: new Date(NOW.getTime() + 5 * DAY),
      })
    ).toBe("none");
  });

  it("Canceled after period end -> canceled (downgrade)", () => {
    expect(
      decideRecurringAction({
        ...base,
        remoteStatus: "Canceled",
        renewsAt: new Date(NOW.getTime() - 1 * DAY),
      })
    ).toBe("canceled");
  });

  it("Active + renewsAt passed -> renew", () => {
    expect(
      decideRecurringAction({
        ...base,
        remoteStatus: "Active",
        renewsAt: new Date(NOW.getTime() - 1 * DAY),
      })
    ).toBe("renew");
  });

  it("Active + renewsAt passed + pending downgrade -> downgrade", () => {
    expect(
      decideRecurringAction({
        ...base,
        remoteStatus: "Active",
        renewsAt: new Date(NOW.getTime() - 1 * DAY),
        pendingDowngradeTier: "starter",
      })
    ).toBe("downgrade");
  });

  it("Active + nextPayDate advanced beyond lastCharge -> renew (charge detected)", () => {
    expect(
      decideRecurringAction({
        ...base,
        remoteStatus: "Active",
        lastChargeAt: new Date(NOW.getTime() - 30 * DAY),
        nextPayDate: new Date(NOW.getTime() + 5 * DAY),
      })
    ).toBe("renew");
  });

  it("Active but renewal not due yet -> none", () => {
    expect(
      decideRecurringAction({
        ...base,
        remoteStatus: "Active",
        renewsAt: new Date(NOW.getTime() + 10 * DAY),
      })
    ).toBe("none");
  });

  it("Draft status never triggers a charge action", () => {
    expect(
      decideRecurringAction({
        ...base,
        remoteStatus: "Draft",
        renewsAt: new Date(NOW.getTime() - 1 * DAY),
      })
    ).toBe("none");
  });
});

// ----- pickRecurringMethod -----
function method(p: Partial<MfPaymentMethod>): MfPaymentMethod {
  return {
    paymentMethodId: p.paymentMethodId ?? 1,
    paymentMethodEn: p.paymentMethodEn ?? "",
    paymentMethodAr: p.paymentMethodAr ?? "",
    paymentMethodCode: p.paymentMethodCode ?? "",
    isDirectPayment: p.isDirectPayment ?? false,
    serviceCharge: p.serviceCharge ?? 0,
    totalAmount: p.totalAmount ?? 0,
    currencyIso: p.currencyIso ?? "USD",
  };
}

describe("pickRecurringMethod", () => {
  it("prefers hosted vm (IsDirectPayment=false)", () => {
    const methods = [
      method({ paymentMethodId: 1, paymentMethodCode: "kn" }),
      method({ paymentMethodId: 2, paymentMethodCode: "vm", isDirectPayment: true }),
      method({ paymentMethodId: 3, paymentMethodCode: "vm", isDirectPayment: false }),
    ];
    expect(pickRecurringMethod(methods)?.paymentMethodId).toBe(3);
  });

  it("falls back to any vm when no hosted variant", () => {
    const methods = [
      method({ paymentMethodId: 5, paymentMethodCode: "vm", isDirectPayment: true }),
      method({ paymentMethodId: 6, paymentMethodCode: "ap" }),
    ];
    expect(pickRecurringMethod(methods)?.paymentMethodId).toBe(5);
  });

  it("is case-insensitive on the method code", () => {
    const methods = [method({ paymentMethodId: 9, paymentMethodCode: "VM", isDirectPayment: false })];
    expect(pickRecurringMethod(methods)?.paymentMethodId).toBe(9);
  });

  it("returns undefined when no vm method exists", () => {
    const methods = [method({ paymentMethodCode: "kn" }), method({ paymentMethodCode: "ap" })];
    expect(pickRecurringMethod(methods)).toBeUndefined();
  });
});

// ----- منطق ترحيل الصور عند الترقية (يطابق راوتر createCheckout + activateSubscription) -----

const TIER_ORDER: Record<string, number> = {
  none: -1,
  starter: 0,
  growth: 1,
  pro: 2,
  business: 3,
  advanced: 4,
};

/** يحاكي قرار "هل هي ترقية فورية؟" في الراوتر. */
function isUpgrade(args: {
  targetTier: string;
  currentTier: string;
  currentCycle: string;
  targetCycle: string;
}): boolean {
  const isCurrentMonthly = args.currentTier !== "none" && args.currentCycle === "monthly";
  return (
    args.targetCycle === "monthly" &&
    isCurrentMonthly &&
    TIER_ORDER[args.targetTier] > TIER_ORDER[args.currentTier]
  );
}

/** يحاكي حساب الصور المرحّلة في الراوتر. */
function carryOver(args: {
  isUpgrade: boolean;
  quotaTotal: number;
  quotaUsed: number;
  extraImages: number;
}): number {
  if (!args.isUpgrade) return 0;
  return Math.max(0, args.quotaTotal - args.quotaUsed) + args.extraImages;
}

/** يحاكي ضبط quotaUsed عند التفعيل (سالب = رصيد إضافي فوق الحصة). */
function quotaUsedOnActivate(action: "subscribe" | "upgrade", carryOverImages: number): number {
  const carry = action === "upgrade" ? Math.max(0, Math.floor(carryOverImages)) : 0;
  return carry > 0 ? -carry : 0;
}

describe("upgrade carry-over logic", () => {
  it("detects a same-cycle higher-tier monthly switch as upgrade", () => {
    expect(
      isUpgrade({ targetTier: "pro", currentTier: "growth", currentCycle: "monthly", targetCycle: "monthly" })
    ).toBe(true);
  });

  it("a lower tier is NOT an upgrade", () => {
    expect(
      isUpgrade({ targetTier: "starter", currentTier: "pro", currentCycle: "monthly", targetCycle: "monthly" })
    ).toBe(false);
  });

  it("switching to yearly is not treated as an immediate upgrade", () => {
    expect(
      isUpgrade({ targetTier: "pro", currentTier: "growth", currentCycle: "monthly", targetCycle: "yearly" })
    ).toBe(false);
  });

  it("a brand-new subscriber (none) is not an upgrade", () => {
    expect(
      isUpgrade({ targetTier: "pro", currentTier: "none", currentCycle: "none", targetCycle: "monthly" })
    ).toBe(false);
  });

  it("carries over remaining quota + extra images", () => {
    const carry = carryOver({ isUpgrade: true, quotaTotal: 100, quotaUsed: 30, extraImages: 12 });
    expect(carry).toBe(82); // (100-30) + 12
  });

  it("carry-over is zero when not an upgrade", () => {
    expect(carryOver({ isUpgrade: false, quotaTotal: 100, quotaUsed: 30, extraImages: 12 })).toBe(0);
  });

  it("never produces negative carry-over even if quotaUsed exceeds total", () => {
    expect(carryOver({ isUpgrade: true, quotaTotal: 50, quotaUsed: 80, extraImages: 5 })).toBe(5);
  });

  it("activate sets quotaUsed negative to grant carried images on top of new quota", () => {
    expect(quotaUsedOnActivate("upgrade", 82)).toBe(-82);
  });

  it("activate sets quotaUsed=0 for a normal subscribe", () => {
    expect(quotaUsedOnActivate("subscribe", 0)).toBe(0);
  });
});
