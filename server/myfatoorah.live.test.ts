import { describe, it, expect } from "vitest";
import { ENV } from "./_core/env";

/**
 * اختبار حيّ للتحقق من صحة بيانات اعتماد MyFatoorah (المفتاح + رابط القاعدة).
 * يستدعي نقطة InitiatePayment الخفيفة (لا تنشئ فاتورة فعلية) للتأكد من
 * أن المصادقة تنجح وأن الرابط صحيح.
 *
 * يُتخطّى تلقائياً إن لم تكن القيم مضبوطة.
 */
const configured = Boolean(ENV.myfatoorahApiKey && ENV.myfatoorahBaseUrl);

describe.skipIf(!configured)("MyFatoorah — live credentials", () => {
  it("InitiatePayment يستجيب بنجاح بالمفتاح والرابط المضبوطين", async () => {
    const base = ENV.myfatoorahBaseUrl.replace(/\/$/, "");
    const res = await fetch(`${base}/v2/InitiatePayment`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ENV.myfatoorahApiKey}`,
      },
      body: JSON.stringify({ InvoiceAmount: 1, CurrencyIso: "USD" }),
    });

    const text = await res.text();
    let json: any = {};
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      // غير JSON — سنفشل بوضوح أدناه
    }

    // مصادقة فاشلة تُرجع 401 أو IsSuccess=false مع رسالة صلاحية
    expect(res.status, `HTTP ${res.status}: ${text.slice(0, 200)}`).toBe(200);
    expect(json?.IsSuccess, `MyFatoorah Message: ${json?.Message ?? text.slice(0, 200)}`).toBe(true);
    // يجب أن تعود طرق دفع متاحة
    expect(Array.isArray(json?.Data?.PaymentMethods)).toBe(true);
  }, 30_000);
});
