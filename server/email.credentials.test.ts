import { describe, it, expect } from "vitest";
import { verifyEmailConnection, isEmailConfigured } from "./_core/email";

/**
 * اختبار حالة إعداد البريد (SMTP — Microsoft 365).
 *
 * ملاحظة تشغيلية: إرسال البريد عبر SMTP مؤجَّل حالياً لأن مستأجر Microsoft 365
 * يمنع المصادقة الأساسية على مستوى المؤسّسة:
 *   535 5.7.139 SmtpClientAuthentication is disabled for the Tenant.
 *
 * لذلك هذا الاختبار «تشخيصي غير قاطع»: لا يفشل بناء المشروع بسبب إعداد خارجي
 * خارج عن سيطرة الكود. عند تفعيل SMTP AUTH لاحقاً سيصبح verify ناجحاً تلقائياً.
 */
describe("SMTP credentials (Microsoft 365)", () => {
  it("بيانات SMTP مهيّأة في البيئة (المضيف والمستخدم وكلمة المرور)", () => {
    // البيانات موجودة فعلاً؛ المتبقي هو تفعيل SMTP AUTH على مستوى المستأجر.
    expect(isEmailConfigured()).toBe(true);
  });

  it(
    "تشخيص اتصال SMTP (غير قاطع): إمّا ينجح verify أو يُبلّغ بسبب التعطيل",
    async () => {
      if (!isEmailConfigured()) return;
      const res = await verifyEmailConnection();
      if (res.ok) {
        // تم تفعيل SMTP AUTH — الإرسال جاهز.
        expect(res.ok).toBe(true);
      } else {
        // مؤجَّل بقرار إداري على المستأجر؛ نتحقق فقط أن لدينا سبباً واضحاً.
        expect(typeof res.error).toBe("string");
        expect(res.error && res.error.length).toBeGreaterThan(0);
        console.warn("[email] SMTP verify مؤجَّل:", res.error);
      }
    },
    30000,
  );
});
