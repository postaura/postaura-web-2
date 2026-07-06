import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { publicProcedure, router } from "../_core/trpc";
import {
  hashPassword,
  verifyPassword,
  emailOpenId,
  generateResetToken,
  setSessionCookie,
  sendResetEmail,
  sendWelcomeEmail,
} from "../_core/emailAuth";
import {
  getUserByOpenId,
  upsertEmailUser,
  setResetToken,
  getUserByResetToken,
  clearResetToken,
} from "../db";

/**
 * راوتر المصادقة بالبريد + كلمة المرور.
 * يتكامل مع نظام الجلسة الحالي (كوكي app_session_id + JWT).
 * تأكيد البريد اختياري: الدخول فوري بعد التسجيل.
 */
export const emailAuthRouter = router({
  /** تسجيل حساب جديد بالبريد وكلمة المرور، ثم دخول فوري. */
  register: publicProcedure
    .input(
      z.object({
        name: z.string().trim().min(2, "الاسم قصير جداً").max(80),
        email: z.string().trim().toLowerCase().email("بريد إلكتروني غير صالح").max(160),
        password: z.string().min(8, "كلمة المرور يجب أن تكون 8 أحرف على الأقل").max(200),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const openId = emailOpenId(input.email);
      const existing = await getUserByOpenId(openId);
      if (existing && existing.passwordHash) {
        throw new TRPCError({ code: "CONFLICT", message: "هذا البريد مسجّل مسبقاً" });
      }
      const passwordHash = await hashPassword(input.password);
      await upsertEmailUser({
        openId,
        name: input.name,
        email: input.email,
        passwordHash,
      });
      await setSessionCookie(ctx.req, ctx.res, openId, input.name);
      // ترحيب اختياري (fire-and-forget، لا يكسر التدفق).
      void sendWelcomeEmail(input.email, input.name);
      return { success: true } as const;
    }),

  /** تسجيل الدخول بالبريد وكلمة المرور. */
  loginEmail: publicProcedure
    .input(
      z.object({
        email: z.string().trim().toLowerCase().email("بريد إلكتروني غير صالح").max(160),
        password: z.string().min(1, "كلمة المرور مطلوبة").max(200),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const openId = emailOpenId(input.email);
      const user = await getUserByOpenId(openId);
      if (!user || !user.passwordHash) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "البريد أو كلمة المرور غير صحيحة" });
      }
      const ok = await verifyPassword(input.password, user.passwordHash);
      if (!ok) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "البريد أو كلمة المرور غير صحيحة" });
      }
      await setSessionCookie(ctx.req, ctx.res, openId, user.name ?? input.email);
      return { success: true } as const;
    }),

  /** طلب رابط إعادة تعيين كلمة المرور. يُعيد نجاحاً دائماً (لمنع تخمين البريد). */
  forgotPassword: publicProcedure
    .input(z.object({ email: z.string().trim().toLowerCase().email("بريد إلكتروني غير صالح").max(160) }))
    .mutation(async ({ input }) => {
      const openId = emailOpenId(input.email);
      const user = await getUserByOpenId(openId);
      if (user && user.passwordHash) {
        const token = generateResetToken();
        const expiry = new Date(Date.now() + 60 * 60 * 1000); // ساعة واحدة
        await setResetToken(user.id, token, expiry);
        void sendResetEmail(input.email, token);
      }
      return { success: true } as const;
    }),

  /** إعادة تعيين كلمة المرور برمز صالح، ثم دخول فوري. */
  resetPassword: publicProcedure
    .input(
      z.object({
        token: z.string().min(10, "رمز غير صالح"),
        password: z.string().min(8, "كلمة المرور يجب أن تكون 8 أحرف على الأقل").max(200),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const user = await getUserByResetToken(input.token);
      if (!user || !user.resetTokenExpiry || new Date() > new Date(user.resetTokenExpiry)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "الرابط منتهي الصلاحية أو غير صالح" });
      }
      const passwordHash = await hashPassword(input.password);
      await clearResetToken(user.id, passwordHash);
      await setSessionCookie(ctx.req, ctx.res, user.openId, user.name ?? "");
      return { success: true } as const;
    }),
});
