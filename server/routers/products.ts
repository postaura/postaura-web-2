import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getBusinessById,
  getBusinessByUser,
  setBusinessContactDefaults,
} from "../db";

// الحد الأقصى لعدد عناصر المكتبة لكل علامة (يمنع الإساءة، وفير جداً للاستخدام الطبيعي).
const MAX_PRODUCTS_PER_BRAND = 100;

const productInput = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(5000).optional().nullable(),
  imageUrl: z.string().max(2000).optional().nullable(),
  imageKey: z.string().max(512).optional().nullable(),
  // حقول التواصل الاختيارية التي تظهر أسفل يسار التصميم عند تعبئتها.
  price: z.string().max(64).optional().nullable(),
  currency: z.string().max(8).optional().nullable(),
  phone: z.string().max(64).optional().nullable(),
  website: z.string().max(255).optional().nullable(),
  // عند true: يُحفظ الهاتف/الموقع كافتراضي دائم على العلامة (ويُملأ تلقائياً في أي منتج جديد).
  saveContactDefaults: z.boolean().optional(),
});

export const productsRouter = router({
  // سرد عناصر مكتبة علامة محددة (أو العلامة النشطة عند غياب brandId).
  list: protectedProcedure
    .input(z.object({ brandId: z.number().optional() }).optional())
    .query(async ({ ctx, input }) => {
      let brandId = input?.brandId;
      if (!brandId) {
        const active = await getBusinessByUser(ctx.user.id);
        brandId = active?.id;
      }
      if (!brandId) return [];
      // تحقق ملكية العلامة
      const owned = await getBusinessById(ctx.user.id, brandId);
      if (!owned) return [];
      // حارس: الكتالوج خاص بعلامات المنتجات فقط — علامات الخدمة لا كتالوج لها.
      if (owned.heroType === "service") return [];
      return listProducts(ctx.user.id, brandId);
    }),

  // جلب معلومات التواصل الافتراضية المحفوظة على العلامة (للملء التلقائي في نموذج منتج جديد).
  contactDefaults: protectedProcedure
    .input(z.object({ brandId: z.number().optional() }).optional())
    .query(async ({ ctx, input }) => {
      let brandId = input?.brandId;
      if (!brandId) {
        const active = await getBusinessByUser(ctx.user.id);
        brandId = active?.id;
      }
      if (!brandId) return { defaultPhone: null, defaultWebsite: null };
      const owned = await getBusinessById(ctx.user.id, brandId);
      if (!owned) return { defaultPhone: null, defaultWebsite: null };
      return {
        defaultPhone: owned.defaultPhone ?? null,
        defaultWebsite: owned.defaultWebsite ?? null,
      };
    }),

  // إنشاء عنصر جديد مرتبط بعلامة (النشطة افتراضياً).
  create: protectedProcedure
    .input(productInput.extend({ brandId: z.number().optional() }))
    .mutation(async ({ ctx, input }) => {
      const { brandId: inputBrandId, saveContactDefaults, ...data } = input;
      let brandId = inputBrandId;
      if (!brandId) {
        const active = await getBusinessByUser(ctx.user.id);
        brandId = active?.id;
      }
      if (!brandId) throw new TRPCError({ code: "BAD_REQUEST", message: "لا توجد علامة تجارية. أنشئ علامة أولاً." });
      const owned = await getBusinessById(ctx.user.id, brandId);
      if (!owned) throw new TRPCError({ code: "NOT_FOUND", message: "العلامة غير موجودة" });
      // حارس خادمي: لا يُسمح بإنشاء عناصر كتالوج لعلامة من نوع خدمة.
      // الكتالوج ميزة خاصة بعلامات المنتجات؛ يمكن للمستخدم تحويل نوع علامته من الإعدادات.
      if (owned.heroType === "service") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "كتالوج المنتجات متاح لعلامات المنتجات فقط. علامتك الحالية من نوع (خدمات). يمكنك تغيير نوع نشاط العلامة من إعداداتها إن كنت تبيع منتجات.",
        });
      }

      const existing = await listProducts(ctx.user.id, brandId);
      if (existing.length >= MAX_PRODUCTS_PER_BRAND) {
        throw new TRPCError({ code: "FORBIDDEN", message: `الحد الأقصى ${MAX_PRODUCTS_PER_BRAND} عنصراً لكل علامة.` });
      }
      const created = await createProduct(ctx.user.id, {
        businessId: brandId,
        name: data.name,
        description: data.description ?? null,
        imageUrl: data.imageUrl ?? null,
        imageKey: data.imageKey ?? null,
        price: data.price ?? null,
        currency: data.currency ?? null,
        phone: data.phone ?? null,
        website: data.website ?? null,
      });
      // الحفظ الدائم للهاتف/الموقع على العلامة (الهاتف والموقع فقط، لا السعر).
      await applyContactDefaults(ctx.user.id, brandId, saveContactDefaults, data.phone, data.website);
      return created;
    }),

  // تحديث عنصر محدد (مع تحقق الملكية).
  update: protectedProcedure
    .input(productInput.partial().extend({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const { id, saveContactDefaults, ...data } = input;
      const owned = await getProductById(ctx.user.id, id);
      if (!owned) throw new TRPCError({ code: "NOT_FOUND", message: "العنصر غير موجود" });
      const updated = await updateProduct(ctx.user.id, id, {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.description !== undefined ? { description: data.description ?? null } : {}),
        ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl ?? null } : {}),
        ...(data.imageKey !== undefined ? { imageKey: data.imageKey ?? null } : {}),
        ...(data.price !== undefined ? { price: data.price ?? null } : {}),
        ...(data.currency !== undefined ? { currency: data.currency ?? null } : {}),
        ...(data.phone !== undefined ? { phone: data.phone ?? null } : {}),
        ...(data.website !== undefined ? { website: data.website ?? null } : {}),
      });
      await applyContactDefaults(ctx.user.id, owned.businessId, saveContactDefaults, data.phone, data.website);
      return updated;
    }),

  // حذف عنصر (مع تحقق الملكية).
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const owned = await getProductById(ctx.user.id, input.id);
      if (!owned) throw new TRPCError({ code: "NOT_FOUND", message: "العنصر غير موجود" });
      await deleteProduct(ctx.user.id, input.id);
      return { success: true } as const;
    }),
});

/**
 * منطق الحفظ الدائم لمعلومات التواصل (الهاتف/الموقع) على العلامة.
 * - عند تفعيل saveContactDefaults: يُخزَّن الهاتف/الموقع كافتراضي دائم (القيم الفارغة تُمسح).
 * - عند إيقافه صراحةً (false): يُمسح الافتراضي الدائم من العلامة.
 * - عند undefined: لا تغيير على الافتراضي الدائم.
 */
async function applyContactDefaults(
  userId: number,
  businessId: number,
  saveContactDefaults: boolean | undefined,
  phone: string | null | undefined,
  website: string | null | undefined,
) {
  if (saveContactDefaults === undefined) return;
  if (saveContactDefaults) {
    const p = (phone ?? "").trim();
    const w = (website ?? "").trim();
    await setBusinessContactDefaults(userId, businessId, {
      defaultPhone: p.length > 0 ? p : null,
      defaultWebsite: w.length > 0 ? w : null,
    });
  } else {
    // إزالة التعليم → مسح الافتراضي الدائم
    await setBusinessContactDefaults(userId, businessId, { defaultPhone: null, defaultWebsite: null });
  }
}
