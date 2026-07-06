import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import {
  getUserByOpenId,
  setAccountType,
  topupCredit,
  listCreditTransactions,
  activateSubscription,
  ensureQuotaFresh,
  buyExtraImages,
  FREE_LIMIT,
  getFreeConfig,
  CHARGE_PER_GENERATION,
  isMonthlySubscriber,
  maxBrandsFor,
  countBusinesses,
} from "../db";
import { getCouponByCode, hasUserRedeemed, recordRedemption } from "../adminDb";
import {
  PLANS,
  priceForCycle,
  fullYearlyPrice,
  quotaForCycle,
  yearlySavings,
  EXTRA_IMAGE_PRICE,
  type PlanTier,
} from "@shared/plans";

// باقات تعبئة الرصيد المسموح بها (للحر/الوكالة فقط) — مثبتة حسب اتفاق المستخدم
const TOPUP_PACKAGES = [10, 20, 30, 100] as const;

const PLAN_TIERS = PLANS.map((p) => p.tier) as [PlanTier, ...PlanTier[]];

export const accountRouter = router({
  // حالة الحساب الكاملة: النوع، الرصيد، المتبقي مجاناً، الاشتراك والحصة
  status: protectedProcedure.query(async ({ ctx }) => {
    // تأكد من تجديد الحصة الشهرية إن حان موعدها
    await ensureQuotaFresh(ctx.user.id);
    const user = await getUserByOpenId(ctx.user.openId);
    const freeUsed = user?.freeUsed ?? 0;
    const creditBalance = Number(user?.creditBalance ?? 0);
    const freeCfg = await getFreeConfig();
    const freeRemaining = Math.max(0, freeCfg.effectiveLimit - freeUsed);
    const quotaTotal = user?.quotaTotal ?? 0;
    const quotaUsed = user?.quotaUsed ?? 0;
    const extraImages = user?.extraImages ?? 0;
    const subscriber = isMonthlySubscriber(user);
    const brandCount = await countBusinesses(ctx.user.id);
    return {
      accountType: user?.accountType ?? null,
      isMonthlySubscriber: subscriber,
      brandLimit: maxBrandsFor(user),
      brandCount,
      subscriptionPlan: user?.subscriptionPlan ?? "free",
      freeUsed,
      freeRemaining,
      freeLimit: freeCfg.effectiveLimit,
      freeTrialEnabled: freeCfg.enabled,
      creditBalance,
      chargePerGeneration: CHARGE_PER_GENERATION,
      // حقول العرض النقدي الموحّد (اشتقاق فقط — لا تغيّر منطق الخصم/القيود):
      // freeBalance = القيمة النقدية للرصيد الترحيبي المتبقّي (عدد التصاميم × سعر التصميم).
      // totalBalance = الإجمالي الظاهر للمستخدم في المحفظة (ترحيبي + مدفوع).
      freeBalance: freeRemaining * CHARGE_PER_GENERATION,
      totalBalance: creditBalance + freeRemaining * CHARGE_PER_GENERATION,
      activeBrandId: user?.activeBrandId ?? null,
      // باقات أصحاب الأعمال
      planTier: user?.planTier ?? "none",
      billingCycle: user?.billingCycle ?? "none",
      quotaTotal,
      quotaUsed,
      quotaRemaining: Math.max(0, quotaTotal - quotaUsed),
      extraImages,
      renewsAt: user?.renewsAt ?? null,
      subscriptionEndsAt: user?.subscriptionEndsAt ?? null,
      extraImagePrice: EXTRA_IMAGE_PRICE,
      // حالة التكرار (التجديد التلقائي)
      autoRenew: user?.autoRenew ?? false,
      recurringStatus: user?.recurringStatus ?? "none",
      // اشتراك متكرر فعّال إمّا عبر معرّف تكرار البوابة (النمط القديم)
      // أو عبر توكن بطاقة محفوظ في نمط vendor (التجديد الذاتي الحالي).
      hasRecurring: Boolean(
        user?.recurringId ||
          (user?.recurringMode === "vendor" && user?.cardToken)
      ),
      pendingDowngradeTier:
        user?.pendingDowngradeTier && user.pendingDowngradeTier !== "none"
          ? user.pendingDowngradeTier
          : null,
    };
  }),

  // اختيار نوع الحساب (Onboarding) — يُسمح بتعيينه مرة واحدة فقط
  chooseType: protectedProcedure
    .input(z.object({ accountType: z.enum(["brand_owner", "freelancer"]) }))
    .mutation(async ({ ctx, input }) => {
      const user = await getUserByOpenId(ctx.user.openId);
      if (user?.accountType) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "نوع الحساب محدد مسبقاً ولا يمكن تغييره",
        });
      }
      await setAccountType(ctx.user.id, input.accountType);
      return { success: true, accountType: input.accountType } as const;
    }),

  // كتالوج باقات أصحاب الأعمال (سعر شهري/سنوي + الحصة + التوفير)
  plans: protectedProcedure.query(() => {
    return PLANS.map((p) => ({
      tier: p.tier,
      name: p.name,
      tagline: p.tagline,
      highlight: p.highlight ?? false,
      monthlyPrice: p.monthlyPrice,
      monthlyImages: p.monthlyImages,
      yearlyPrice: priceForCycle(p.tier, "yearly"),
      yearlyFullPrice: fullYearlyPrice(p.tier),
      yearlyImages: quotaForCycle(p.tier, "yearly"),
      yearlySavings: yearlySavings(p.tier),
    }));
  }),

  // تفعيل/تغيير باقة صاحب الأعمال (الدفع الفعلي يُربط لاحقاً)
  subscribe: protectedProcedure
    .input(z.object({ tier: z.enum(PLAN_TIERS), cycle: z.enum(["monthly", "yearly"]) }))
    .mutation(async ({ ctx, input }) => {
      // نوع حساب موحّد: الاشتراك متاح للجميع.
      const updated = await activateSubscription(ctx.user.id, input.tier, input.cycle);
      return {
        success: true,
        planTier: updated?.planTier,
        billingCycle: updated?.billingCycle,
        quotaTotal: updated?.quotaTotal ?? 0,
      } as const;
    }),

  // شراء صور إضافية بـ 1$ للصورة (لأصحاب الأعمال عند نفاد الحصة) — الدفع لاحقاً
  buyExtraImages: protectedProcedure
    .input(z.object({ count: z.number().int().min(1).max(1000) }))
    .mutation(async ({ ctx, input }) => {
      const user = await getUserByOpenId(ctx.user.openId);
      // شراء الصور الإضافية يتطلّب اشتراكاً نشطاً (الصور الإضافية تكمّل الحصة).
      if (!user || user.planTier === "none") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "يجب الاشتراك بباقة أولاً قبل شراء صور إضافية",
        });
      }
      const total = await buyExtraImages(ctx.user.id, input.count);
      return { success: true, extraImages: total, cost: input.count * EXTRA_IMAGE_PRICE } as const;
    }),

  // باقات التعبئة المتاحة (للحر/الوكالة)
  topupPackages: protectedProcedure.query(() => {
    return TOPUP_PACKAGES.map((amount) => ({ amount }));
  }),

  // تعبئة الرصيد (للحر/الوكالة فقط) — الدفع الفعلي يُربط لاحقاً
  topup: protectedProcedure
    .input(z.object({ amount: z.number() }))
    .mutation(async ({ ctx, input }) => {
      // تعبئة الرصيد متاحة للجميع (نوع حساب موحّد).
      if (!TOPUP_PACKAGES.includes(input.amount as (typeof TOPUP_PACKAGES)[number])) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "باقة غير صالحة" });
      }
      const balance = await topupCredit(ctx.user.id, input.amount);
      return { success: true, balance } as const;
    }),

  // سجل معاملات الرصيد
  transactions: protectedProcedure.query(async ({ ctx }) => {
    return listCreditTransactions(ctx.user.id);
  }),

  // استبدال كود خصم (رصيد مجاني) — يضيف الرصيد للمحفظة
  redeemCoupon: protectedProcedure
    .input(z.object({ code: z.string().trim().min(3).max(64) }))
    .mutation(async ({ ctx, input }) => {
      const code = input.code.trim().toUpperCase();
      const coupon = await getCouponByCode(code);
      if (!coupon || !coupon.active) {
        throw new TRPCError({ code: "NOT_FOUND", message: "كود غير صالح أو معطّل" });
      }
      if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "انتهت صلاحية هذا الكود" });
      }
      if (coupon.maxRedemptions > 0 && coupon.redeemedCount >= coupon.maxRedemptions) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "بلغ هذا الكود الحد الأقصى للاستخدام" });
      }
      if (coupon.oncePerUser) {
        const already = await hasUserRedeemed(coupon.id, ctx.user.id);
        if (already) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "لقد استخدمت هذا الكود مسبقاً" });
        }
      }
      const amount = Number(coupon.creditAmount);
      // سجّل الاستبدال أولاً (يزيد العدّاد) ثم أضف الرصيد.
      await recordRedemption({ couponId: coupon.id, userId: ctx.user.id, code, creditAmount: amount });
      const balance = await topupCredit(ctx.user.id, amount, `استبدال كود خصم ${code} (+${amount}$)`);
      return { success: true, balance, amount } as const;
    }),
});
