import nodemailer, { type Transporter } from "nodemailer";
import { ENV } from "./env";

/**
 * مساعد إرسال البريد عبر SMTP (Microsoft 365 — smtp.office365.com:587 STARTTLS).
 *
 * يعتمد على المتغيرات: SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASSWORD / MAIL_FROM.
 * إن لم تُضبط بيانات الاعتماد لا نرسل (نعيد success=false) بدل رمي خطأ يكسر التطبيق.
 */

export function isEmailConfigured(): boolean {
  return !!ENV.smtpUser && !!ENV.smtpPassword && !!ENV.smtpHost;
}

let cachedTransporter: Transporter | null = null;

/** ينشئ (أو يعيد) ناقل SMTP المهيّأ. لا تستدعِه إن لم تكن البيانات مضبوطة. */
export function getTransporter(): Transporter {
  if (cachedTransporter) return cachedTransporter;
  cachedTransporter = nodemailer.createTransport({
    host: ENV.smtpHost,
    port: ENV.smtpPort,
    // 465 = SMTPS مباشر، غيره (587) = STARTTLS عبر secure:false + requireTLS.
    secure: ENV.smtpPort === 465,
    requireTLS: ENV.smtpPort !== 465,
    auth: {
      user: ENV.smtpUser,
      pass: ENV.smtpPassword,
    },
  });
  return cachedTransporter;
}

/**
 * يتحقق من صحة الاتصال والمصادقة مع خادم SMTP دون إرسال بريد فعلي.
 * يُستخدم في الاختبار الحيّ للتأكد من أن بيانات الاعتماد صحيحة.
 */
export async function verifyEmailConnection(): Promise<{ ok: boolean; error?: string }> {
  if (!isEmailConfigured()) {
    return { ok: false, error: "SMTP غير مهيّأ (بيانات اعتماد ناقصة)" };
  }
  try {
    await getTransporter().verify();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export type SendEmailInput = {
  to: string | string[];
  subject: string;
  /** نص عادي (احتياطي لعملاء البريد الذين لا يعرضون HTML). */
  text?: string;
  /** محتوى HTML اختياري. */
  html?: string;
  /** عنوان «رد إلى» اختياري (مثلاً بريد الزائر في نموذج التواصل). */
  replyTo?: string;
};

/**
 * يرسل بريداً عبر SMTP. يعيد { success, messageId?, error? }.
 * لا يرمي عند فشل الإرسال؛ يعيد success=false ليتمكن المنادي من التعامل مع الفشل.
 */
export async function sendEmail(
  input: SendEmailInput,
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  if (!isEmailConfigured()) {
    return { success: false, error: "SMTP غير مهيّأ" };
  }
  try {
    const info = await getTransporter().sendMail({
      from: ENV.mailFrom,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
      replyTo: input.replyTo,
    });
    return { success: true, messageId: info.messageId };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    console.error("[email] فشل إرسال البريد:", error);
    return { success: false, error };
  }
}
