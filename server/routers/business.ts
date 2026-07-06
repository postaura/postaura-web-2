import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import {
  getBusinessByUser,
  getBusinessById,
  listBusinesses,
  createBusiness,
  updateBusiness,
  deleteBusiness,
  setActiveBrand,
  getUserByOpenId,
  countBusinesses,
  maxBrandsFor,
  isMonthlySubscriber,
} from "../db";

const businessInput = z.object({
  name: z.string().min(1).max(255),
  field: z.string().min(1).max(255),
  heroType: z.enum(["service", "product"]),
  // الوصف إجباري بحدّ أدنى 60 حرفًا (سطران تقريبًا) لإعطاء المحرّك سياقًا كافيًا.
  description: z.string().trim().min(40).max(5000),
  tone: z.string().max(120).optional().nullable(),
  colorPrimary: z.string().max(32).optional().nullable(),
  colorSecondary: z.string().max(32).optional().nullable(),
  colorAccent: z.string().max(32).optional().nullable(),
  logoUrl: z.string().optional().nullable(),
  logoKey: z.string().max(512).optional().nullable(),
  productImageUrl: z.string().optional().nullable(),
  productImageKey: z.string().max(512).optional().nullable(),
  useLogoColors: z.boolean().optional(),
  // وسم صريح من الواجهة: هل لمس المستخدم مفتاح ألوان الشعار يدوياً؟
  logoColorsUserSet: z.boolean().optional(),
  // خطوط الهوية (اختيارية): null = الافتراضي (لا حقن طباعي).
  headlineFont: z.string().max(64).optional().nullable(),
  bodyFont: z.string().max(64).optional().nullable(),
});

export const businessRouter = router({
  // العلامة النشطة حالياً (للمولّد وإعداد النشاط)
  get: protectedProcedure.query(async ({ ctx }) => {
    const biz = await getBusinessByUser(ctx.user.id);
    return biz ?? null;
  }),

  // كل العلامات التجارية للمستخدم (للوكالة)
  list: protectedProcedure.query(async ({ ctx }) => {
    return listBusinesses(ctx.user.id);
  }),

  // حفظ: نوع حساب موحّد — تعديل علامة محددة أو إنشاء جديدة، مع حد أقصى للعدد حسب الاشتراك.
  // المشترك شهرياً: حتى 6 علامات و غير المشترك: حتى 3 علامات.
  save: protectedProcedure
    .input(businessInput.extend({ id: z.number().optional() }))
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      const user = await getUserByOpenId(ctx.user.openId);

      // ============================================================
      // الافتراضي الذكي لألوان الشعار حسب نوع النشاط:
      //   منتج → useLogoColors=false (ألوان الهوية فقط، المنتج هو البطل).
      //   خدمة → useLogoColors=true (الشعار يتداخل بالألوان ويغني الهوية البصرية).
      // نحترم اللمسة اليدوية: إن ضبطه المستخدم (logoColorsUserSet=true) لا نعيد اشتقاقه.
      // ============================================================
      const smartDefault = data.heroType === "service";
      const userTouched = data.logoColorsUserSet === true;
      // إذا لم يلمس المستخدم المفتاح: نفرض الافتراضي الذكي (حتى عند تبديل نوع النشاط).
      if (!userTouched) {
        data.useLogoColors = smartDefault;
      }

      // تعديل علامة قائمة (لا يتأثر بالحد)
      if (id) {
        const owned = await getBusinessById(ctx.user.id, id);
        if (!owned) throw new TRPCError({ code: "NOT_FOUND", message: "العلامة غير موجودة" });
        // عند التعديل: إن سبق للمستخدم أن لمس المفتاح سابقاً، نحترم ذلك دائماً.
        if (owned.logoColorsUserSet && !userTouched) {
          // الواجهة لم ترسل لمسة جديدة لكن العلامة مضبوطة يدوياً مسبقاً → أبقِ قيمة المستخدم ووسمها.
          data.useLogoColors = owned.useLogoColors;
          data.logoColorsUserSet = true;
        }
        return updateBusiness(ctx.user.id, id, data);
      }

      // إنشاء جديد: فرض حد العلامات (6 للمشترك / 3 لغير المشترك)
      const current = await countBusinesses(ctx.user.id);
      const max = maxBrandsFor(user);
      if (current >= max) {
        const subscriber = isMonthlySubscriber(user);
        throw new TRPCError({
          code: "FORBIDDEN",
          // رمز مميّز في بداية الرسالة تلتقطه الواجهة لعرض نافذة الترقية بدل toast عادي.
          message: subscriber
            ? `وصلت للحد الأقصى للعلامات التجارية (${max}). احذف علامة لإضافة أخرى.`
            : `BRAND_LIMIT_UPGRADE:تسجيل أكثر من علامة تجارية متاح للمشتركين فقط (حتى 6 علامات). اشترك الآن لتفعيل تعدد العلامات.`,
        });
      }
      const created = await createBusiness(ctx.user.id, data);
      // اجعل العلامة المنشأة حديثاً هي النشطة (سلوك متوقع بعد الإنشاء)
      await setActiveBrand(ctx.user.id, created.id);
      return created;
    }),

  // تبديل العلامة النشطة (للوكالة)
  setActive: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const owned = await getBusinessById(ctx.user.id, input.id);
      if (!owned) throw new TRPCError({ code: "NOT_FOUND", message: "العلامة غير موجودة" });
      await setActiveBrand(ctx.user.id, input.id);
      return { success: true } as const;
    }),

  // حذف علامة (للوكالة)
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const owned = await getBusinessById(ctx.user.id, input.id);
      if (!owned) throw new TRPCError({ code: "NOT_FOUND", message: "العلامة غير موجودة" });
      await deleteBusiness(ctx.user.id, input.id);
      // إذا كانت هي النشطة، أعد التعيين
      const user = await getUserByOpenId(ctx.user.openId);
      if (user?.activeBrandId === input.id) {
        const remaining = await listBusinesses(ctx.user.id);
        await setActiveBrand(ctx.user.id, remaining[0]?.id ?? null);
      }
      return { success: true } as const;
    }),
});
