import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "../_core/trpc";
import {
  savePushSubscription,
  deletePushSubscription,
  listPushSubscriptionsForUser,
} from "../db";
import { sendPushToUser } from "../_core/webpush";

/**
 * راوتر اشتراكات Web Push.
 * - publicKey: يعيد مفتاح VAPID العام للواجهة لإنشاء الاشتراك.
 * - subscribe / unsubscribe: حفظ/حذف اشتراك الجهاز.
 * - sendTest: إرسال إشعار تجريبي لأجهزة المستخدم للتأكد من وصوله.
 */
export const pushRouter = router({
  // المفتاح العام متاح للجميع (غير سرّي).
  publicKey: publicProcedure.query(() => {
    return { publicKey: process.env.VAPID_PUBLIC_KEY ?? "" };
  }),

  subscribe: protectedProcedure
    .input(
      z.object({
        endpoint: z.string().min(1),
        p256dh: z.string().min(1),
        auth: z.string().min(1),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await savePushSubscription({
        userId: ctx.user.id,
        endpoint: input.endpoint,
        p256dh: input.p256dh,
        auth: input.auth,
      });
      return { success: true };
    }),

  unsubscribe: protectedProcedure
    .input(z.object({ endpoint: z.string().min(1) }))
    .mutation(async ({ input }) => {
      await deletePushSubscription(input.endpoint);
      return { success: true };
    }),

  // حالة الاشتراك على الخادم (عدد الأجهزة المسجّلة لهذا المستخدم).
  status: protectedProcedure.query(async ({ ctx }) => {
    const subs = await listPushSubscriptionsForUser(ctx.user.id);
    return { deviceCount: subs.length };
  }),

  // إشعار تجريبي للتأكد من وصول Push للجهاز.
  sendTest: protectedProcedure.mutation(async ({ ctx }) => {
    const delivered = await sendPushToUser(ctx.user.id, {
      title: "تجربة الإشعارات",
      body: "وصلك هذا الإشعار بنجاح — ستصلك إشعارات اكتمال تصاميمك هكذا.",
      url: "/app/studio",
      tag: "test",
    });
    return { delivered };
  }),
});
