import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { ENV } from "./_core/env";
import { deleteUserCascade, countAdmins } from "./adminDb";
import { businessRouter } from "./routers/business";
import { contentRouter } from "./routers/content";
import { uploadsRouter } from "./routers/uploads";
import { accountRouter } from "./routers/account";
import { galleryRouter } from "./routers/gallery";
import { contactRouter } from "./routers/contact";
import { socialRouter } from "./routers/social";
import { pushRouter } from "./routers/push";
import { paymentsRouter } from "./routers/payments";
import { productsRouter } from "./routers/products";
import { adminRouter } from "./routers/admin";
import { emailAuthRouter } from "./routers/emailAuth";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
    // حذف الحساب الذاتي — مطلب إلزامي من App Store (Guideline 5.1.1(v)).
    // يحذف المستخدم كل بياناته نهائياً ثم تُمحى الجلسة.
    deleteAccount: protectedProcedure.mutation(async ({ ctx }) => {
      // 1) لا يمكن لمالك الموقع حذف حسابه (حماية تشغيلية).
      if (ENV.ownerOpenId && ctx.user.openId === ENV.ownerOpenId) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "لا يمكن حذف حساب مالك الموقع",
        });
      }
      // 2) لا يمكن حذف آخر أدمن في النظام.
      if (ctx.user.role === "admin") {
        const admins = await countAdmins();
        if (admins <= 1) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "لا يمكن حذف آخر أدمن في النظام",
          });
        }
      }
      await deleteUserCascade(ctx.user.id);
      // مسح كوكي الجلسة بعد الحذف.
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  business: businessRouter,
  content: contentRouter,
  uploads: uploadsRouter,
  account: accountRouter,
  gallery: galleryRouter,
  contact: contactRouter,
  social: socialRouter,
  push: pushRouter,
  payments: paymentsRouter,
  products: productsRouter,
  admin: adminRouter,
  authEmail: emailAuthRouter,
});

export type AppRouter = typeof appRouter;
