/**
 * معالج Webhook لإشعارات MyFatoorah.
 *
 * تأكيد ثانوي تلقائي للدفع لا يعتمد على عودة المستخدم لصفحة النتيجة.
 * لا نثق بحمولة الإشعار كمصدر للحقيقة؛ نستخرج منها المعرّفات فقط ثم نتحقّق
 * عبر GetPaymentStatus (داخل verifyAndFulfillPayment).
 *
 * MyFatoorah ترسل حقولاً متعددة حسب نوع الإشعار؛ نلتقط:
 * - CustomerReference → معرّف الدفعة الداخلي (paymentId).
 * - PaymentId / InvoiceId → معرّف البوابة للتحقّق.
 * الحقول قد تكون بأحرف كبيرة أو ضمن Data، فنبحث بمرونة.
 */
import type { Request, Response } from "express";
import { verifyAndFulfillPayment } from "./fulfillPayment";

function pick(obj: any, keys: string[]): string | undefined {
  if (!obj || typeof obj !== "object") return undefined;
  // خريطة غير حسّاسة لحالة الأحرف لمفاتيح الكائن
  const lowerMap: Record<string, unknown> = {};
  for (const key of Object.keys(obj)) lowerMap[key.toLowerCase()] = obj[key];
  for (const k of keys) {
    const v = lowerMap[k.toLowerCase()];
    if (v != null && v !== "") return String(v);
  }
  return undefined;
}

export async function paymentWebhookHandler(req: Request, res: Response): Promise<void> {
  try {
    const body: any = req.body ?? {};
    const data = body.Data ?? body.data ?? body;

    // معرّف الدفعة الداخلي عبر CustomerReference
    const refRaw =
      pick(data, ["CustomerReference"]) ??
      pick(body, ["CustomerReference"]);
    const paymentId = refRaw ? parseInt(refRaw, 10) : NaN;

    // معرّف البوابة للتحقّق (أفضل من InvoiceId إن توفّر)
    const gatewayPaymentId =
      pick(data, ["PaymentId"]) ?? pick(body, ["PaymentId"]) ?? undefined;

    if (!Number.isFinite(paymentId) || paymentId <= 0) {
      // لا نملك مرجعاً داخلياً صالحاً — نردّ 200 لتفادي إعادة المحاولة اللانهائية
      res.status(200).json({ ok: false, reason: "missing_reference" });
      return;
    }

    const result = await verifyAndFulfillPayment(paymentId, gatewayPaymentId);
    // نردّ دائماً 200 لإشعارات تمّت معالجتها (حتى pending/failed) كي لا تُعاد بلا داعٍ
    res.status(200).json({ ok: true, status: result.status });
  } catch (err) {
    // خطأ فعلي في المعالجة — نردّ 500 ليُعيد MyFatoorah المحاولة لاحقاً
    res.status(500).json({ ok: false, error: (err as Error).message });
  }
}
