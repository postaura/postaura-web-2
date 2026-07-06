import { z } from "zod";
import { notifyOwner } from "../_core/notification";
import { publicProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { contactMessages } from "../../drizzle/schema";

/**
 * راوتر التواصل العام: يستقبل رسائل الزوار من صفحة «تواصل معنا»
 * ويرسلها كإشعار لمالك المشروع. متاح للجميع (publicProcedure).
 */
export const contactRouter = router({
  submit: publicProcedure
    .input(
      z.object({
        name: z.string().trim().min(2, "الاسم مطلوب").max(80),
        email: z.string().trim().email("بريد إلكتروني غير صالح").max(160),
        subject: z.string().trim().min(2, "الموضوع مطلوب").max(120),
        message: z.string().trim().min(10, "الرسالة قصيرة جداً").max(4000),
      }),
    )
    .mutation(async ({ input }) => {
      const title = `رسالة جديدة من نموذج التواصل: ${input.subject}`;
      const content = [
        `الاسم: ${input.name}`,
        `البريد: ${input.email}`,
        `الموضوع: ${input.subject}`,
        "",
        input.message,
      ].join("\n");

      // خزّن الرسالة في صندوق الوارد (للعرض في لوحة التحكم) ثم أشعر المالك.
      try {
        const db = await getDb();
        if (db) {
          await db.insert(contactMessages).values({
            name: input.name,
            email: input.email,
            subject: input.subject,
            message: input.message,
          });
        }
      } catch (err) {
        console.error("[contact] فشل تخزين رسالة التواصل:", err);
      }
      const delivered = await notifyOwner({ title, content });
      return { success: delivered } as const;
    }),
});
