import { describe, it, expect } from "vitest";

/**
 * اختبارات منطق استخراج المعرّفات من حمولات webhook المتنوعة لـ MyFatoorah.
 * نُعيد إنتاج نفس منطق pick المستخدم في paymentWebhook.ts كدالة نقية قابلة للاختبار،
 * لأن المعالج نفسه يعتمد على شبكة + قاعدة بيانات.
 */
function pick(obj: any, keys: string[]): string | undefined {
  if (!obj || typeof obj !== "object") return undefined;
  const lowerMap: Record<string, unknown> = {};
  for (const key of Object.keys(obj)) lowerMap[key.toLowerCase()] = obj[key];
  for (const k of keys) {
    const v = lowerMap[k.toLowerCase()];
    if (v != null && v !== "") return String(v);
  }
  return undefined;
}

function extractRefs(body: any): { paymentId: number; gatewayPaymentId?: string } {
  const data = body?.Data ?? body?.data ?? body;
  const refRaw = pick(data, ["CustomerReference"]) ?? pick(body, ["CustomerReference"]);
  const paymentId = refRaw ? parseInt(refRaw, 10) : NaN;
  const gatewayPaymentId = pick(data, ["PaymentId"]) ?? pick(body, ["PaymentId"]) ?? undefined;
  return { paymentId, gatewayPaymentId };
}

describe("paymentWebhook — استخراج المعرّفات", () => {
  it("يستخرج CustomerReference و PaymentId من حمولة مسطّحة", () => {
    const r = extractRefs({ CustomerReference: "1024", PaymentId: "999888" });
    expect(r.paymentId).toBe(1024);
    expect(r.gatewayPaymentId).toBe("999888");
  });

  it("يستخرج من داخل كائن Data المتداخل", () => {
    const r = extractRefs({ Data: { CustomerReference: "55", PaymentId: "abc123" } });
    expect(r.paymentId).toBe(55);
    expect(r.gatewayPaymentId).toBe("abc123");
  });

  it("يتعامل مع أحرف صغيرة (data/customerReference)", () => {
    const r = extractRefs({ data: { customerReference: "7", paymentId: "p7" } });
    expect(r.paymentId).toBe(7);
    expect(r.gatewayPaymentId).toBe("p7");
  });

  it("يُرجع NaN عند غياب CustomerReference", () => {
    const r = extractRefs({ PaymentId: "x" });
    expect(Number.isNaN(r.paymentId)).toBe(true);
  });

  it("يتجاهل القيم الفارغة", () => {
    const r = extractRefs({ CustomerReference: "", PaymentId: "" });
    expect(Number.isNaN(r.paymentId)).toBe(true);
    expect(r.gatewayPaymentId).toBeUndefined();
  });

  it("PaymentId اختياري — قد يأتي المرجع وحده", () => {
    const r = extractRefs({ CustomerReference: "300" });
    expect(r.paymentId).toBe(300);
    expect(r.gatewayPaymentId).toBeUndefined();
  });
});
