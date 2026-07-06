import bcrypt from "bcryptjs";
import crypto from "crypto";
import type { Request, Response } from "express";
import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { getSessionCookieOptions } from "./cookies";
import { sdk } from "./sdk";
import { sendEmail, isEmailConfigured } from "./email";

/**
 * مساعدات مصادقة البريد + كلمة المرور.
 * تُستخدم من راوتر auth (tRPC) لتسجيل/دخول/استعادة كلمة المرور.
 * تتكامل مع نظام الجلسة الحالي (نفس كوكي app_session_id وتوكن JWT).
 */

const BCRYPT_ROUNDS = 10;

/** تجزئة كلمة المرور بـ bcrypt. لا تُخزَّن كلمة المرور الخام أبداً. */
export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

/** التحقق من تطابق كلمة المرور مع التجزئة المخزّنة. */
export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(plain, hash);
  } catch {
    return false;
  }
}

/**
 * openId لمستخدمي البريد: مشتق من البريد بشكل ثابت (email_<sha1>) ليبقى فريداً
 * ولا يتعارض مع google_/apple_. الطول ضمن حد العمود (64).
 */
export function emailOpenId(email: string): string {
  const norm = email.trim().toLowerCase();
  const hash = crypto.createHash("sha1").update(norm).digest("hex");
  return `email_${hash}`;
}

/** توليد رمز عشوائي آمن لإعادة تعيين كلمة المرور. */
export function generateResetToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

/** ضبط كوكي الجلسة في الرد (نفس آلية OAuth). */
export async function setSessionCookie(
  req: Request,
  res: Response,
  openId: string,
  name: string,
): Promise<void> {
  const sessionToken = await sdk.createSessionToken(openId, {
    name,
    expiresInMs: ONE_YEAR_MS,
  });
  const cookieOptions = getSessionCookieOptions(req);
  res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });
}

/** تحقق بسيط من صيغة البريد. */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * إرسال بريد إعادة تعيين كلمة المرور مع رابط يحوي الرمز.
 * الرابط يفتح صفحة إعادة التعيين في التطبيق على app.postaura.ai.
 */
export async function sendResetEmail(
  to: string,
  token: string,
): Promise<{ success: boolean; error?: string }> {
  if (!isEmailConfigured()) {
    return { success: false, error: "SMTP غير مهيّأ" };
  }
  const resetUrl = `https://app.postaura.ai/#/reset-password?token=${encodeURIComponent(token)}`;
  const html = `
  <div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1a1a1a">
    <h2 style="color:#EA5C3D;margin-bottom:8px">إعادة تعيين كلمة المرور</h2>
    <p style="line-height:1.8;color:#444">
      تلقّينا طلباً لإعادة تعيين كلمة مرور حسابك في <strong>Postaura</strong>.
      اضغط الزر أدناه لاختيار كلمة مرور جديدة. الرابط صالح لمدة ساعة واحدة.
    </p>
    <p style="text-align:center;margin:28px 0">
      <a href="${resetUrl}" style="background:#EA5C3D;color:#fff;text-decoration:none;padding:14px 28px;border-radius:12px;font-weight:bold;display:inline-block">
        إعادة تعيين كلمة المرور
      </a>
    </p>
    <p style="color:#888;font-size:13px;line-height:1.7">
      إن لم تطلب هذا، تجاهل هذه الرسالة وستبقى كلمة مرورك كما هي.<br>
      أو انسخ هذا الرابط في المتصفح:<br>
      <span style="color:#EA5C3D;word-break:break-all">${resetUrl}</span>
    </p>
  </div>`;
  const text = `إعادة تعيين كلمة المرور لحساب Postaura\n\nافتح الرابط التالي لاختيار كلمة مرور جديدة (صالح ساعة واحدة):\n${resetUrl}\n\nإن لم تطلب هذا، تجاهل الرسالة.`;
  const r = await sendEmail({
    to,
    subject: "إعادة تعيين كلمة المرور — Postaura",
    html,
    text,
  });
  return { success: r.success, error: r.error };
}

/** رسالة ترحيب اختيارية بعد التسجيل (لا تكسر التدفق إن فشلت). */
export async function sendWelcomeEmail(to: string, name: string): Promise<void> {
  if (!isEmailConfigured()) return;
  const html = `
  <div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1a1a1a">
    <h2 style="color:#EA5C3D">مرحباً ${name} 👋</h2>
    <p style="line-height:1.8;color:#444">
      أهلاً بك في <strong>Postaura</strong>. حسابك جاهز الآن — يمكنك البدء بإنشاء تصاميمك
      الذكية وإدارة علامتك التجارية من مكان واحد.
    </p>
    <p style="text-align:center;margin:24px 0">
      <a href="https://app.postaura.ai" style="background:#EA5C3D;color:#fff;text-decoration:none;padding:12px 24px;border-radius:12px;font-weight:bold;display:inline-block">
        افتح Postaura
      </a>
    </p>
  </div>`;
  try {
    await sendEmail({ to, subject: "مرحباً بك في Postaura", html, text: `مرحباً ${name}، حسابك في Postaura جاهز الآن.` });
  } catch {
    // تجاهل — الترحيب ليس حرجاً
  }
}
