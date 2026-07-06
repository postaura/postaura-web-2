import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import {
  listPublicContents,
  getPublicContent,
  incrementContentViews,
} from "../db";

/**
 * راوتر المعرض العام (Community Gallery).
 * كل الإجراءات عامّة (publicProcedure) فلا تتطلّب تسجيل دخول — يراها أي زائر.
 * لا تُرجع أي بيانات حساسة (لا userId ولا الأمر النهائي الكامل).
 */
export const galleryRouter = router({
  // سرد التصاميم المنشورة عامّةً مع فلاتر اختيارية (النمط/النوع/المنصة).
  list: publicProcedure
    .input(
      z
        .object({
          mode: z.string().max(64).optional(),
          type: z.string().max(64).optional(),
          platform: z.string().max(64).optional(),
          limit: z.number().min(1).max(120).optional(),
          // مؤشر التحميل التدريجي: معرّف آخر عنصر في الصفحة السابقة.
          cursor: z.number().nullish(),
        })
        .optional(),
    )
    .query(async ({ input }) => {
      const pageSize = input?.limit ?? 24;
      // نجلب عنصراً إضافياً لمعرفة وجود المزيد.
      const rows = await listPublicContents({
        mode: input?.mode,
        type: input?.type,
        platform: input?.platform,
        cursor: input?.cursor ?? null,
        limit: pageSize + 1,
      });
      const hasMore = rows.length > pageSize;
      const items = hasMore ? rows.slice(0, pageSize) : rows;
      const nextCursor = hasMore ? items[items.length - 1]!.id : null;
      return { items, nextCursor };
    }),

  // جلب تصميم منشور واحد (الوصفة الكاملة: النمط/النوع/النبرة/الفكرة).
  item: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const c = await getPublicContent(input.id);
      return c ?? null;
    }),

  // زيادة عدّاد المشاهدات (إجراء عام، يُستدعى عند فتح بطاقة التصميم).
  view: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      await incrementContentViews(input.id);
      return { success: true } as const;
    }),
});
