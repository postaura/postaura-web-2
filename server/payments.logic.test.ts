import { describe, it, expect } from "vitest";
import { priceForCycle, EXTRA_IMAGE_PRICE } from "@shared/plans";

/**
 * اختبارات منطق الدفع المحض (بلا شبكة/قاعدة بيانات).
 * تغطّي القواعد التي يعتمد عليها راوتر payments:
 * - حساب المبالغ حسب نوع الدفعة.
 * - تعيين حالة فاتورة MyFatoorah إلى حالة داخلية.
 * - صلاحية باقات التعبئة.
 */

// ----- دوال محضة تحاكي قرارات الراوتر (نسخة قابلة للاختبار) -----

const TOPUP_PACKAGES = [10, 20, 30, 100] as const;

function isValidTopup(amount: number): boolean {
  return (TOPUP_PACKAGES as readonly number[]).includes(amount);
}

function extraImagesAmount(count: number): number {
  return count * EXTRA_IMAGE_PRICE;
}

/** تعيين حالة فاتورة MyFatoorah إلى الحالة الداخلية المعروضة للمستخدم. */
function mapInvoiceStatus(
  isPaid: boolean,
  invoiceStatus: string
): "paid" | "failed" | "pending" {
  if (isPaid) return "paid";
  if (invoiceStatus === "Canceled" || invoiceStatus === "Failed") return "failed";
  return "pending";
}

describe("payments — amount calculation", () => {
  it("subscription amount matches plan price for monthly", () => {
    expect(priceForCycle("pro", "monthly")).toBe(99);
    expect(priceForCycle("starter", "monthly")).toBe(40);
  });

  it("subscription amount applies 20% yearly discount", () => {
    // 99 * 12 * 0.8 = 950.4 → round = 950
    expect(priceForCycle("pro", "yearly")).toBe(950);
    // 40 * 12 * 0.8 = 384
    expect(priceForCycle("starter", "yearly")).toBe(384);
  });

  it("extra images amount = count * 1$", () => {
    expect(extraImagesAmount(10)).toBe(10);
    expect(extraImagesAmount(1)).toBe(1);
    expect(extraImagesAmount(250)).toBe(250);
  });
});

describe("payments — topup package validation", () => {
  it("accepts valid topup packages", () => {
    for (const a of [10, 20, 30, 100]) expect(isValidTopup(a)).toBe(true);
  });

  it("rejects invalid topup amounts", () => {
    for (const a of [0, 5, 15, 99, 1000, -10]) expect(isValidTopup(a)).toBe(false);
  });
});

describe("payments — invoice status mapping", () => {
  it("maps paid invoice to 'paid'", () => {
    expect(mapInvoiceStatus(true, "Paid")).toBe("paid");
  });

  it("maps Canceled/Failed (not paid) to 'failed'", () => {
    expect(mapInvoiceStatus(false, "Canceled")).toBe("failed");
    expect(mapInvoiceStatus(false, "Failed")).toBe("failed");
  });

  it("maps Pending/unknown (not paid) to 'pending'", () => {
    expect(mapInvoiceStatus(false, "Pending")).toBe("pending");
    expect(mapInvoiceStatus(false, "InProgress")).toBe("pending");
    expect(mapInvoiceStatus(false, "")).toBe("pending");
  });

  it("paid takes precedence regardless of textual status", () => {
    expect(mapInvoiceStatus(true, "Pending")).toBe("paid");
  });
});

describe("payments — idempotent fulfillment guard", () => {
  // يحاكي markPaymentFulfilled الذرّي: أول استدعاء true، اللاحق false
  function makeFulfillGuard() {
    let fulfilled = false;
    return () => {
      if (fulfilled) return false;
      fulfilled = true;
      return true;
    };
  }

  it("fulfills only once even if verify is called repeatedly", () => {
    const guard = makeFulfillGuard();
    let fulfillCount = 0;
    for (let i = 0; i < 5; i++) {
      if (guard()) fulfillCount++;
    }
    expect(fulfillCount).toBe(1);
  });
});
