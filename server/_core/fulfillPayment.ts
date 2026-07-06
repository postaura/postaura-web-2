/**
 * منطق الإيفاء المشترك لدفعات MyFatoorah.
 * يُستدعى من راوتر payments.verify (مسار العودة) ومن webhook (إشعار البوابة).
 * مصدر الحقيقة دائماً = GetPaymentStatus. الإيفاء ذرّي مرة واحدة عبر markPaymentFulfilled.
 */
import {
  getPaymentById,
  updatePayment,
  markPaymentFulfilled,
  activateSubscription,
  topupCredit,
  buyExtraImages,
  saveCardToken,
} from "../db";
import { getPaymentStatus } from "./myfatoorah";
import { getCustomerTokens, buildCustomerIdentifier } from "./myfatoorahV3";
import { PLANS, EXTRA_IMAGE_PRICE, type PlanTier, type BillingCycle } from "@shared/plans";

const PLAN_TIERS = new Set(PLANS.map((p) => p.tier));

export interface PaymentMeta {
  tier?: PlanTier;
  cycle?: BillingCycle;
  count?: number;
  /** معرّف التكرار لدى MyFatoorah (للشهري المتكرر) — يُستخرج من رد ExecutePayment. */
  recurringId?: string | null;
  /** نوع عملية الاشتراك: subscribe = جديد، upgrade = ترقية فورية مع ترحيل الصور. */
  action?: "subscribe" | "upgrade";
  /** عدد الصور المتبقية المراد ترحيلها عند الترقية (لقطة وقت إنشاء الدفعة). */
  carryOverImages?: number;
  /** نمط التكرار: vendor = نخصم نحن عبر التوكن المحفوظ (v3). */
  recurringMode?: "managed" | "vendor";
}

/**
 * بعد أول اشتراك شهري ناجح بنمط vendor: يلتقط البطاقة المحفوظة لدى MyFatoorah
 * (عبر InitiateSession بنفس CustomerIdentifier) ويخزّن التوكن للخصم الشهري الذاتي لاحقاً.
 */
async function captureVendorToken(userId: number): Promise<void> {
  const identifier = buildCustomerIdentifier(userId);
  const tokens = await getCustomerTokens(identifier);
  if (tokens.length === 0) {
    throw new Error("لم تُعد MyFatoorah أي بطاقة محفوظة بعد لهذا العميل");
  }
  // نأخذ أحدث بطاقة محفوظة (الأخيرة في القائمة عادةً).
  const card = tokens[tokens.length - 1];
  await saveCardToken(userId, {
    token: card.token,
    masked: card.maskedCard || null,
    brand: card.cardBrand || null,
    customerReference: identifier,
  });
}

export type FulfillResult =
  | { status: "paid"; alreadyFulfilled: boolean }
  | { status: "failed"; invoiceStatus?: string }
  | { status: "pending"; invoiceStatus?: string }
  | { status: "not_found" }
  | { status: "mismatch" };

/** ينفّذ الإيفاء الفعلي حسب نوع الدفعة (بعد تأكيد الدفع وضمان عدم التكرار). */
export async function applyFulfillment(
  userId: number,
  purpose: "subscription" | "subscription_recurring" | "topup" | "extra_images",
  amount: number,
  meta: PaymentMeta,
  payment?: { recurringId?: string | null }
): Promise<void> {
  if (purpose === "subscription" || purpose === "subscription_recurring") {
    if (!meta.tier || !meta.cycle || !PLAN_TIERS.has(meta.tier)) {
      throw new Error("بيانات الاشتراك ناقصة في الدفعة");
    }
    // اشتراك شهري بتكرار تلقائي (recurringId موجود) أو اشتراك عادي (سنوي/بلا تكرار).
    const recurringId = meta.recurringId ?? payment?.recurringId ?? null;
    await activateSubscription(userId, meta.tier, meta.cycle, {
      recurringId,
      action: meta.action,
      carryOverImages: meta.carryOverImages,
    });
  } else if (purpose === "topup") {
    await topupCredit(userId, amount, `تعبئة رصيد ${amount}$ عبر MyFatoorah`);
  } else if (purpose === "extra_images") {
    const count = meta.count ?? Math.round(amount / EXTRA_IMAGE_PRICE);
    await buyExtraImages(userId, count);
  }
}

/**
 * يتحقّق من حالة دفعة داخلية وينفّذ الإيفاء إن كانت مدفوعة.
 * @param paymentId المعرّف الداخلي للدفعة.
 * @param gatewayPaymentId معرّف الدفع من البوابة (من callback/webhook) — اختياري.
 * @param expectedUserId إن مُرّر، يُتحقّق أن الدفعة تخصّ هذا المستخدم (لمسار verify).
 */
export async function verifyAndFulfillPayment(
  paymentId: number,
  gatewayPaymentId?: string,
  expectedUserId?: number
): Promise<FulfillResult> {
  const payment = await getPaymentById(paymentId);
  if (!payment) return { status: "not_found" };
  if (expectedUserId != null && payment.userId !== expectedUserId) {
    return { status: "not_found" };
  }

  // موفّاة سلفاً → idempotent
  if (payment.fulfilled) return { status: "paid", alreadyFulfilled: true };

  // التحقّق عبر MyFatoorah
  let statusRes;
  if (gatewayPaymentId) {
    statusRes = await getPaymentStatus(gatewayPaymentId, "PaymentId");
  } else if (payment.invoiceId) {
    statusRes = await getPaymentStatus(payment.invoiceId, "InvoiceId");
  } else {
    throw new Error("لا يوجد معرّف للتحقق");
  }

  if (gatewayPaymentId && !payment.gatewayPaymentId) {
    await updatePayment(payment.id, { gatewayPaymentId });
  }

  if (!statusRes.isPaid) {
    const failed =
      statusRes.invoiceStatus === "Canceled" || statusRes.invoiceStatus === "Failed";
    if (failed && payment.status === "pending") {
      await updatePayment(payment.id, { status: "failed" });
    }
    return failed
      ? { status: "failed", invoiceStatus: statusRes.invoiceStatus }
      : { status: "pending", invoiceStatus: statusRes.invoiceStatus };
  }

  // حماية: تطابق مرجع الدفعة
  if (statusRes.customerReference && statusRes.customerReference !== String(payment.id)) {
    return { status: "mismatch" };
  }

  const firstTime = await markPaymentFulfilled(payment.id);
  if (firstTime) {
    const meta: PaymentMeta = payment.meta ? JSON.parse(payment.meta) : {};
    // للاشتراك المتكرر: RecurringId يأتي من GetPaymentStatus (أوثق مصدر) ثم meta ثم سجل الدفعة.
    const resolvedRecurringId =
      statusRes.recurringId ?? meta.recurringId ?? payment.recurringId ?? null;
    if (resolvedRecurringId && !payment.recurringId) {
      await updatePayment(payment.id, { recurringId: resolvedRecurringId });
    }
    await applyFulfillment(payment.userId, payment.purpose, Number(payment.amount), meta, {
      recurringId: resolvedRecurringId,
    });

    // نمط vendor: بعد أول اشتراك شهري ناجح، التقط البطاقة المحفوظة وخزّن التوكن.
    // التوكن يظهر عبر InitiateSession بنفس CustomerIdentifier بعد نجاح الدفعة.
    if (payment.purpose === "subscription_recurring" && meta.recurringMode === "vendor") {
      try {
        await captureVendorToken(payment.userId);
      } catch (err) {
        // لا نفشل الإيفاء بسبب التوكن؛ المهمة اليومية ستعيد المحاولة.
        console.error(`[fulfill] captureVendorToken failed for user ${payment.userId}:`, (err as Error).message);
      }
    }
  }
  return { status: "paid", alreadyFulfilled: !firstTime };
}
