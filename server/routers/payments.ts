import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import {
  createPayment,
  updatePayment,
  getPaymentById,
  listPayments,
  getUserByOpenId,
  setAutoRenew,
  setPendingDowngrade,
  setRecurringStatus,
  getUserById,
  getSettingNumber,
  insertAppleTransaction,
  findAppleTransactionByTxId,
  markAppleTransactionFulfilled,
} from "../db";
import {
  sendPayment,
  initiatePayment,
  pickRecurringMethod,
  executeRecurringPayment,
  cancelRecurringPayment,
  getRecurringStatus,
} from "../_core/myfatoorah";
import {
  initiateSession,
  buildCustomerIdentifier,
  executeSessionPayment,
} from "../_core/myfatoorahV3";
import { ENV } from "../_core/env";
import { verifyAndFulfillPayment, applyFulfillment } from "../_core/fulfillPayment";
import { verifyAppleTransaction } from "../_core/appleIap";
import { parseAppleProductId } from "@shared/plans";
import {
  PLANS,
  priceForCycle,
  getPlan,
  EXTRA_IMAGE_PRICE,
  type PlanTier,
  type BillingCycle,
} from "@shared/plans";

const PLAN_TIERS = PLANS.map((p) => p.tier) as [PlanTier, ...PlanTier[]];
const TOPUP_PACKAGES = [10, 20, 30, 100] as const;

/** ترتيب الباقات لتحديد الترقية مقابل التخفيض. */
const TIER_ORDER: Record<PlanTier, number> = {
  starter: 0,
  growth: 1,
  pro: 2,
  business: 3,
  advanced: 4,
};

/** بيانات الدفعة المخزّنة في meta (JSON) لتنفيذ الإيفاء بعد التأكيد. */
interface PaymentMeta {
  tier?: PlanTier;
  cycle?: BillingCycle;
  count?: number;
  action?: "subscribe" | "upgrade";
  carryOverImages?: number;
  recurringId?: string | null;
  recurringMode?: "managed" | "vendor";
}

export const paymentsRouter = router({
  /**
   * إنشاء دفعة وإرجاع رابط الدفع (PaymentURL).
   * - الاشتراك الشهري → تكرار تلقائي (Recurring with Redirection): InitiatePayment + ExecutePayment + RecurringModel.
   * - السنوي/topup/extra_images → دفعة واحدة (SendPayment) بكل طرق الدفع.
   * origin يُمرَّر من الواجهة لبناء روابط العودة بشكل صحيح.
   */
  createCheckout: protectedProcedure
    .input(
      z.discriminatedUnion("purpose", [
        z.object({
          purpose: z.literal("subscription"),
          tier: z.enum(PLAN_TIERS),
          cycle: z.enum(["monthly", "yearly"]),
          origin: z.string().url(),
        }),
        z.object({
          purpose: z.literal("topup"),
          amount: z.number(),
          origin: z.string().url(),
        }),
        z.object({
          purpose: z.literal("extra_images"),
          count: z.number().int().min(1).max(1000),
          origin: z.string().url(),
        }),
      ])
    )
    .mutation(async ({ ctx, input }) => {
      const user = await getUserByOpenId(ctx.user.openId);
      if (!user) throw new TRPCError({ code: "UNAUTHORIZED" });

      const base = input.origin.replace(/\/$/, "");

      // ===== مسار الاشتراك =====
      if (input.purpose === "subscription") {
        const amount = priceForCycle(input.tier, input.cycle);
        if (amount <= 0) throw new TRPCError({ code: "BAD_REQUEST", message: "مبلغ غير صالح" });

        // هل هي ترقية فورية؟ (مشترك شهرياً حالياً ويختار باقة أعلى بدورة شهرية)
        const isCurrentMonthly =
          user.planTier !== "none" && user.billingCycle === "monthly";
        const isUpgrade =
          input.cycle === "monthly" &&
          isCurrentMonthly &&
          TIER_ORDER[input.tier] > TIER_ORDER[user.planTier as PlanTier];

        // الصور المتبقية للترحيل عند الترقية (الحصة + الإضافية).
        const carryOverImages = isUpgrade
          ? Math.max(0, (user.quotaTotal ?? 0) - (user.quotaUsed ?? 0)) + (user.extraImages ?? 0)
          : 0;

        // الاشتراك الشهري = توكنة بطاقة (Vendor-Managed v3) ثم خصم ذاتي شهري. السنوي = دفعة واحدة.
        if (input.cycle === "monthly") {
          const meta: PaymentMeta = {
            tier: input.tier,
            cycle: "monthly",
            action: isUpgrade ? "upgrade" : "subscribe",
            carryOverImages,
            recurringMode: "vendor",
          };
          const paymentId = await createPayment({
            userId: user.id,
            purpose: "subscription_recurring",
            amount: amount.toFixed(2),
            status: "pending",
            meta: JSON.stringify(meta),
          });
          if (!paymentId) {
            throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "تعذّر إنشاء الدفعة" });
          }
          try {
            // إنشاء جلسة توكنة: نحفظ البطاقة (SaveToken) بربطها بهوية العميل الثابتة.
            const identifier = buildCustomerIdentifier(user.id);
            const session = await initiateSession({ customerIdentifier: identifier, saveToken: true });
            // نخزّن هوية العميل في الدفعة للربط لاحقاً.
            await updatePayment(paymentId, { invoiceId: session.sessionId });
            // الواجهة ستعرض مكوّن إدخال البطاقة (Embedded) باستخدام هذه الجلسة.
            return {
              paymentId,
              mode: "embedded" as const,
              sessionId: session.sessionId,
              countryCode: session.countryCode,
              amount: Number(amount.toFixed(2)),
              currency: "USD",
              callbackUrl: `${base}/payment/result?pid=${paymentId}`,
              errorUrl: `${base}/payment/result?pid=${paymentId}`,
            } as const;
          } catch (err) {
            await updatePayment(paymentId, { status: "failed" });
            throw new TRPCError({
              code: "INTERNAL_SERVER_ERROR",
              message: `تعذّر بدء الاشتراك: ${(err as Error).message}`,
            });
          }
        }

        // السنوي → دفعة واحدة عادية.
        const meta: PaymentMeta = { tier: input.tier, cycle: "yearly", action: "subscribe" };
        const paymentId = await createPayment({
          userId: user.id,
          purpose: "subscription",
          amount: amount.toFixed(2),
          status: "pending",
          meta: JSON.stringify(meta),
        });
        if (!paymentId) {
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "تعذّر إنشاء الدفعة" });
        }
        try {
          const { invoiceId, paymentUrl } = await sendPayment({
            amount,
            customerName: user.name || ctx.user.name || "Customer",
            customerEmail: user.email || undefined,
            customerReference: String(paymentId),
            userDefinedField: "subscription",
            callbackUrl: `${base}/payment/result?pid=${paymentId}`,
            errorUrl: `${base}/payment/result?pid=${paymentId}`,
            language: "AR",
          });
          await updatePayment(paymentId, { invoiceId, paymentUrl });
          return { paymentId, paymentUrl } as const;
        } catch (err) {
          await updatePayment(paymentId, { status: "failed" });
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: `تعذّر بدء الدفع: ${(err as Error).message}`,
          });
        }
      }

      // ===== topup / extra_images (دفعة واحدة) =====
      let amount: number;
      let meta: PaymentMeta = {};
      if (input.purpose === "topup") {
        if (!TOPUP_PACKAGES.includes(input.amount as (typeof TOPUP_PACKAGES)[number])) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "باقة تعبئة غير صالحة" });
        }
        amount = input.amount;
      } else {
        if (!user.planTier || user.planTier === "none") {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "يجب الاشتراك بباقة أولاً قبل شراء صور إضافية",
          });
        }
        const unitPrice = await getSettingNumber("extraImagePrice", EXTRA_IMAGE_PRICE);
        amount = input.count * unitPrice;
        meta = { count: input.count };
      }

      if (amount <= 0) throw new TRPCError({ code: "BAD_REQUEST", message: "مبلغ غير صالح" });

      const paymentId = await createPayment({
        userId: user.id,
        purpose: input.purpose,
        amount: amount.toFixed(2),
        status: "pending",
        meta: JSON.stringify(meta),
      });
      if (!paymentId) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "تعذّر إنشاء الدفعة" });
      }
      try {
        const { invoiceId, paymentUrl } = await sendPayment({
          amount,
          customerName: user.name || ctx.user.name || "Customer",
          customerEmail: user.email || undefined,
          customerReference: String(paymentId),
          userDefinedField: input.purpose,
          callbackUrl: `${base}/payment/result?pid=${paymentId}`,
          errorUrl: `${base}/payment/result?pid=${paymentId}`,
          language: "AR",
        });
        await updatePayment(paymentId, { invoiceId, paymentUrl });
        return { paymentId, paymentUrl } as const;
      } catch (err) {
        await updatePayment(paymentId, { status: "failed" });
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `تعذّر بدء الدفع: ${(err as Error).message}`,
        });
      }
    }),

  /**
   * التحقّق من حالة الدفع وتنفيذ الإيفاء.
   * مصدر الحقيقة = GetPaymentStatus. يُستدعى عند العودة لصفحة النتيجة.
   */
  verify: protectedProcedure
    .input(z.object({ paymentId: z.number().int().positive(), gatewayPaymentId: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const user = await getUserByOpenId(ctx.user.openId);
      if (!user) throw new TRPCError({ code: "UNAUTHORIZED" });

      let result;
      try {
        result = await verifyAndFulfillPayment(input.paymentId, input.gatewayPaymentId, user.id);
      } catch (err) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `تعذّر التحقق من الدفع: ${(err as Error).message}`,
        });
      }

      if (result.status === "not_found") {
        throw new TRPCError({ code: "NOT_FOUND", message: "الدفعة غير موجودة" });
      }
      if (result.status === "mismatch") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "عدم تطابق مرجع الدفعة" });
      }
      return result;
    }),

  /**
   * تأكيد دفعة Embedded (نمط vendor) — Tokenized Embedded (session.js v1).
   *
   * التدفّق الصحيح: الواجهة تجمع البطاقة عبر مكوّن MyFatoorah (submitCardPayment)
   * فتُنشئ جلسة موثّقة بالبطاقة، ثم تُعيد إلينا الـ SessionId. هنا ننفّذ
   * ExecutePayment على الخادم بالـ SessionId والمبلغ بالدولار لإتمام أول دفعة
   * وحفظ التوكن، ثم نتحقّق عبر GetPaymentStatus وننفّذ الإيفاء (الذي يلتقط التوكن).
   *
   * نقبل sessionId (الجلسة بعد إدخال البطاقة). إن لم يُرسَل، نسقط على الجلسة
   * المخزّنة في الدفعة (payment.invoiceId) المُهيّأة وقت إنشاء الجلسة.
   */
  confirmEmbedded: protectedProcedure
    .input(
      z.object({
        paymentId: z.number().int().positive(),
        // معرّف الجلسة بعد إدخال البطاقة (قد يساوي الجلسة المُهيّأة وقت الإنشاء).
        sessionId: z.string().min(1).optional(),
        // توافقاً للخلف: بعض الإصدارات ترسل gatewayPaymentId بدلاً من ذلك.
        gatewayPaymentId: z.string().min(1).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await getUserByOpenId(ctx.user.openId);
      if (!user) throw new TRPCError({ code: "UNAUTHORIZED" });

      const payment = await getPaymentById(input.paymentId);
      if (!payment || payment.userId !== user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "الدفعة غير موجودة" });
      }
      // إن كانت موفّاة سلفاً، لا نُعيد التنفيذ (idempotent).
      if (payment.fulfilled) {
        return { status: "paid", alreadyFulfilled: true } as const;
      }

      // الجلسة لتنفيذ الدفع: المُرسلة من الواجهة أو المخزّنة في الدفعة.
      const sessionId = input.sessionId || payment.invoiceId || null;
      if (!sessionId) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "لا توجد جلسة دفع صالحة" });
      }

      const base = (ENV.appUrl || "").replace(/\/$/, "");
      let invoiceId: string;
      let paymentUrl: string | null = null;
      try {
        // ننفّذ الدفع الفعلي بالدولار بالـ SessionId الموثّق بالبطاقة.
        const exec = await executeSessionPayment({
          sessionId,
          amount: Number(payment.amount),
          customerName: user.name || ctx.user.name || "Customer",
          customerEmail: user.email || undefined,
          customerReference: String(payment.id),
          userDefinedField: "subscription",
          callbackUrl: `${base}/payment/result?pid=${payment.id}`,
          errorUrl: `${base}/payment/result?pid=${payment.id}`,
          language: "AR",
        });
        invoiceId = exec.invoiceId;
        paymentUrl = exec.paymentUrl;
        // نخزّن InvoiceId الناتج للتحقّق والربط.
        await updatePayment(payment.id, { invoiceId });
      } catch (err) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `تعذّر تنفيذ الدفع: ${(err as Error).message}`,
        });
      }

      // نتحقّق من حالة الدفع وننفّذ الإيفاء + التقاط التوكن.
      // ملاحظة: ما نملكه هو InvoiceId (ليس PaymentId). لا نمرّره كـ gatewayPaymentId
      // لأن verifyAndFulfillPayment يُفسّر gatewayPaymentId على أنه KeyType="PaymentId".
      // خزّنّا invoiceId في الدفعة أعلاه، فيتحقّق المسار عبر payment.invoiceId بـ KeyType="InvoiceId".
      let result;
      try {
        result = await verifyAndFulfillPayment(payment.id, undefined, user.id);
      } catch (err) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `تعذّر تأكيد الاشتراك: ${(err as Error).message}`,
        });
      }
      if (result.status === "not_found") {
        throw new TRPCError({ code: "NOT_FOUND", message: "الدفعة غير موجودة" });
      }
      if (result.status === "mismatch") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "عدم تطابق مرجع الدفعة" });
      }
      // إن كانت الحالة ما تزال معلّقة ولدينا رابط مصادقة (3D Secure / OTP)،
      // نُرجعه للواجهة لتوجيه المستخدم لإكمال المصادقة، ثم يُتحقّق مجدداً عند العودة.
      if (result.status === "pending" && paymentUrl) {
        return {
          status: "requires_action" as const,
          paymentUrl,
          paymentId: payment.id,
          invoiceId,
        };
      }
      return result;
    }),

  /**
   * إلغاء التجديد التلقائي (يبقى الاشتراك فعّالاً حتى نهاية الدورة المدفوعة).
   * يُلغى التكرار لدى MyFatoorah ثم يُحدَّث محلياً؛ الوصول يبقى حتى renewsAt.
   */
  cancelAutoRenew: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    if (!user) throw new TRPCError({ code: "UNAUTHORIZED" });
    const isVendor = user.recurringMode === "vendor";
    // نمط vendor يعتمد على توكن محفوظ؛ النمط القديم يعتمد recurringId.
    if (isVendor) {
      if (!user.cardToken && !user.autoRenew) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "لا يوجد اشتراك شهري نشط" });
      }
    } else {
      if (!user.recurringId) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "لا يوجد اشتراك تكراري نشط" });
      }
      try {
        await cancelRecurringPayment(user.recurringId);
      } catch (err) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `تعذّر إلغاء التجديد: ${(err as Error).message}`,
        });
      }
    }
    // إيقاف التجديد محلياً مع إبقاء الوصول حتى نهاية الدورة الحالية.
    // في vendor لا نخصم بعد اليوم لأن listDueVendorRecurringUsers تشترط autoRenew=true.
    await setAutoRenew(user.id, false);
    await setRecurringStatus(user.id, "canceled");
    await setPendingDowngrade(user.id, "none");
    return { success: true, accessUntil: user.renewsAt ?? null } as const;
  }),

  /**
   * إعادة تفعيل التجديد التلقائي بعد إلغائه (إن كان لا يزال ضمن الدورة المدفوعة).
   * يتطلّب إنشاء تكرار جديد عبر دفعة جديدة (يُوجَّه عبر createCheckout)، لذا هنا
   * نكتفي بإرجاع توجيه للواجهة لإعادة الاشتراك بنفس الباقة الشهرية.
   */
  requestDowngrade: protectedProcedure
    .input(z.object({ tier: z.enum(PLAN_TIERS) }))
    .mutation(async ({ ctx, input }) => {
      const user = await getUserByOpenId(ctx.user.openId);
      if (!user) throw new TRPCError({ code: "UNAUTHORIZED" });
      if (user.planTier === "none" || user.billingCycle !== "monthly") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "التخفيض متاح للاشتراك الشهري النشط فقط" });
      }
      // التخفيض = اختيار باقة أدنى من الحالية.
      if (TIER_ORDER[input.tier] >= TIER_ORDER[user.planTier as PlanTier]) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "اختر باقة أدنى من باقتك الحالية للتخفيض" });
      }
      // يُسجَّل كطلب مؤجّل يُطبَّق عند بداية الدورة القادمة (المهمة اليومية تتولّى ذلك).
      await setPendingDowngrade(user.id, input.tier);
      return {
        success: true,
        pendingDowngradeTier: input.tier,
        effectiveAt: user.renewsAt ?? null,
        plan: getPlan(input.tier).name,
      } as const;
    }),

  /** إلغاء طلب التخفيض المعلّق (العودة لإبقاء الباقة الحالية). */
  cancelPendingDowngrade: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    if (!user) throw new TRPCError({ code: "UNAUTHORIZED" });
    await setPendingDowngrade(user.id, "none");
    return { success: true } as const;
  }),

  /**
   * مزامنة حالة التكرار من MyFatoorah (للعرض الفوري في الواجهة عند الطلب).
   * مصدر الحقيقة لحالة التكرار = GetRecurringPayment.
   */
  recurringStatus: protectedProcedure.query(async ({ ctx }) => {
    const user = await getUserById(ctx.user.id);
    if (!user || !user.recurringId) {
      return { hasRecurring: false } as const;
    }
    let remote = null;
    try {
      remote = await getRecurringStatus(user.recurringId);
    } catch {
      // عند تعذّر الاتصال نُرجع الحالة المحلية فقط.
    }
    return {
      hasRecurring: true,
      recurringId: user.recurringId,
      autoRenew: user.autoRenew,
      localStatus: user.recurringStatus,
      pendingDowngradeTier:
        user.pendingDowngradeTier === "none" ? null : user.pendingDowngradeTier,
      remoteStatus: remote?.recurringStatus ?? null,
      nextPayDate: remote?.nextPayDate ?? null,
      renewsAt: user.renewsAt ?? null,
    } as const;
  }),

  /**
   * iOS فقط: التحقّق من معاملة Apple In-App Purchase (StoreKit) والإيفاء.
   *
   * التطبيق يرسل `signedTransaction` (JWS) بعد إتمام الشراء عبر StoreKit.
   * الخطوات: (1) تحقّق توقيع آبل واستخرج productId/transactionId.
   * (2) idempotency: إن سُجّلت المعاملة وأُوفيت سابقاً نُرجع success بلا تكرار.
   * (3) حلّل productId إلى نيّة إيفاء، استدعِ applyFulfillment المشتركة، ثم علّمها مُوفّاة.
   *
   * ملاحظة: المنتجات الاستهلاكية (topup/extra_images) لها transactionId فريد لكل شراء،
   * أما الاشتراكات فلكل تجديد transactionId جديد أيضاً — ما يجعل الجدول مفتاحاً سليماً للـ idempotency.
   */
  verifyApple: protectedProcedure
    .input(z.object({ signedTransaction: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const user = await getUserByOpenId(ctx.user.openId);
      if (!user) throw new TRPCError({ code: "UNAUTHORIZED" });

      // (1) التحقّق من توقيع آبل واستخراج بيانات المعاملة.
      let info;
      try {
        info = await verifyAppleTransaction(input.signedTransaction);
      } catch (err) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `تعذّر التحقّق من إيصال آبل: ${(err as Error).message}`,
        });
      }

      // (2) idempotency: هل أُوفيت هذه المعاملة من قبل؟
      const existing = await findAppleTransactionByTxId(info.transactionId);
      if (existing) {
        if (existing.fulfilled) {
          return { status: "paid", alreadyFulfilled: true, productId: info.productId } as const;
        }
        // سُجّلت سابقاً دون إيفاء (فشل بينيّ) — نُكمل الإيفاء أدناه عبر صفّها الموجود.
      }

      // (3) تحليل المنتج إلى نيّة إيفاء معروفة (حماية ضد منتجات مزيّفة).
      const intent = parseAppleProductId(info.productId);
      if (!intent) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `منتج آبل غير معروف: ${info.productId}`,
        });
      }

      // تسجيل المعاملة (إن لم تكن مسجّلة) لضمان عدم التكرار حتى لو فشل ما بعدها.
      let rowId = existing?.id ?? 0;
      if (!existing) {
        try {
          rowId = await insertAppleTransaction({
            userId: user.id,
            transactionId: info.transactionId,
            originalTransactionId: info.originalTransactionId,
            productId: info.productId,
            purpose: intent.purpose,
            environment: info.environment,
            fulfilled: false,
          });
        } catch (err) {
          // سباق: أُدرجت بين الفحص والإدراج (UNIQUE) → نعدّها مُوفّاة سلفاً.
          const again = await findAppleTransactionByTxId(info.transactionId);
          if (again?.fulfilled) {
            return { status: "paid", alreadyFulfilled: true, productId: info.productId } as const;
          }
          rowId = again?.id ?? 0;
          if (!rowId) {
            throw new TRPCError({
              code: "INTERNAL_SERVER_ERROR",
              message: `تعذّر تسجيل معاملة آبل: ${(err as Error).message}`,
            });
          }
        }
      }

      // (4) الإيفاء عبر الدالة المشتركة (نفس مسار MyFatoorah).
      try {
        if (intent.purpose === "subscription") {
          await applyFulfillment(
            user.id,
            "subscription",
            priceForCycle(intent.tier, intent.cycle),
            { tier: intent.tier, cycle: intent.cycle, action: "subscribe" }
          );
        } else if (intent.purpose === "topup") {
          await applyFulfillment(user.id, "topup", intent.amount, {});
        } else {
          // extra_images
          await applyFulfillment(user.id, "extra_images", intent.count, { count: intent.count });
        }
      } catch (err) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: `تعذّر إتمام الإيفاء: ${(err as Error).message}`,
        });
      }

      // (5) تعليم المعاملة مُوفّاة.
      if (rowId) await markAppleTransactionFulfilled(rowId);

      return { status: "paid", alreadyFulfilled: false, productId: info.productId } as const;
    }),

  /** سجل المدفوعات للمستخدم. */
  history: protectedProcedure.query(async ({ ctx }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    if (!user) return [];
    return listPayments(user.id);
  }),
});
