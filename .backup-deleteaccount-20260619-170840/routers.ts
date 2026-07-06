import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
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
});

export type AppRouter = typeof appRouter;
