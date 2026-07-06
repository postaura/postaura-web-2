import { describe, it, expect } from "vitest";

/**
 * منطق الاشتقاق النقدي للرصيد الموحّد كما في account.status.
 * عرض فقط — لا يغيّر الخصم. نتحقق من الثبات الحسابي.
 */
function deriveBalances(args: {
  freeRemaining: number;
  creditBalance: number;
  chargePerGeneration: number;
}) {
  const freeBalance = args.freeRemaining * args.chargePerGeneration;
  const totalBalance = args.creditBalance + freeBalance;
  return { freeBalance, totalBalance };
}

describe("الرصيد النقدي الموحّد (عرض)", () => {
  it("مستخدم جديد: 5 تصاميم مجانية × 1$ = رصيد ترحيبي 5$ وإجمالي 5$", () => {
    const r = deriveBalances({ freeRemaining: 5, creditBalance: 0, chargePerGeneration: 1 });
    expect(r.freeBalance).toBe(5);
    expect(r.totalBalance).toBe(5);
  });

  it("الإجمالي = الترحيبي + المدفوع", () => {
    const r = deriveBalances({ freeRemaining: 3, creditBalance: 10, chargePerGeneration: 1 });
    expect(r.freeBalance).toBe(3);
    expect(r.totalBalance).toBe(13);
  });

  it("بعد استهلاك كل الرصيد المجاني يبقى المدفوع فقط", () => {
    const r = deriveBalances({ freeRemaining: 0, creditBalance: 7.5, chargePerGeneration: 1 });
    expect(r.freeBalance).toBe(0);
    expect(r.totalBalance).toBe(7.5);
  });

  it("يحترم سعر التصميم عند احتساب القيمة النقدية الترحيبية", () => {
    const r = deriveBalances({ freeRemaining: 5, creditBalance: 0, chargePerGeneration: 2 });
    expect(r.freeBalance).toBe(10);
    expect(r.totalBalance).toBe(10);
  });

  it("إيقاف التجربة المجانية (freeRemaining=0) لا يضيف رصيداً ترحيبياً", () => {
    const r = deriveBalances({ freeRemaining: 0, creditBalance: 0, chargePerGeneration: 1 });
    expect(r.freeBalance).toBe(0);
    expect(r.totalBalance).toBe(0);
  });
});
