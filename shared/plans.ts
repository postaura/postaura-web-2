/**
 * كتالوج باقات أصحاب الأعمال (brand_owner) — مصدر واحد للحقيقة بين الخادم والواجهة.
 *
 * القواعد المتفق عليها:
 * - 5 باقات بحصة صور شهرية محددة.
 * - السعر السنوي = السعر الشهري × 12 مع خصم 20% (الدفع كاملاً).
 * - الحصة السنوية = الصور الشهرية × 12.
 * - الحصة تتجدد في نفس تاريخ الاشتراك من الشهر القادم.
 * - عند نفاد الحصة: انتظار التجديد أو شراء صور إضافية بـ 1$ للصورة.
 */

export type PlanTier = "starter" | "growth" | "pro" | "business" | "advanced";
export type BillingCycle = "monthly" | "yearly";

export interface PlanDef {
  tier: PlanTier;
  name: string;
  /** السعر الشهري بالدولار. */
  monthlyPrice: number;
  /** عدد الصور في الحصة الشهرية. */
  monthlyImages: number;
  /** وصف تسويقي قصير. */
  tagline: string;
  /** هل تُبرز كباقة موصى بها. */
  highlight?: boolean;
}

/** نسبة خصم الاشتراك السنوي (الدفع كاملاً). */
export const YEARLY_DISCOUNT = 0.2;

/** سعر الصورة الإضافية بالدولار (بعد نفاد الحصة). */
export const EXTRA_IMAGE_PRICE = 1;

export const PLANS: PlanDef[] = [
  { tier: "starter", name: "المبتدئة", monthlyPrice: 40, monthlyImages: 45, tagline: "انطلاقة مثالية للمشاريع الناشئة" },
  { tier: "growth", name: "النمو", monthlyPrice: 80, monthlyImages: 90, tagline: "لنشاط ينمو ويحتاج حضوراً أكبر" },
  { tier: "pro", name: "الاحترافية", monthlyPrice: 99, monthlyImages: 120, tagline: "الأكثر طلباً للأعمال النشطة", highlight: true },
  { tier: "business", name: "الأعمال", monthlyPrice: 150, monthlyImages: 200, tagline: "حضور تسويقي مكثّف ومتعدد المنصات" },
  { tier: "advanced", name: "المتقدمة", monthlyPrice: 199, monthlyImages: 250, tagline: "أقصى إنتاجية للعلامات الكبيرة" },
];

// ===== ترجمة أسماء/أوصاف الباقات للعرض (المعرّف tier يبقى ثابتاً) =====
type PlanTFn = (key: string, vars?: Record<string, string | number>) => string;
export function planNameT(t: PlanTFn, tier: PlanTier): string { return t(`plan.${tier}.name`); }
export function planTaglineT(t: PlanTFn, tier: PlanTier): string { return t(`plan.${tier}.tagline`); }

export function getPlan(tier: PlanTier): PlanDef {
  const p = PLANS.find((x) => x.tier === tier);
  if (!p) throw new Error(`باقة غير معروفة: ${tier}`);
  return p;
}

/** السعر النهائي للدورة المختارة (شهري كما هو، سنوي = ×12×0.8). */
export function priceForCycle(tier: PlanTier, cycle: BillingCycle): number {
  const p = getPlan(tier);
  if (cycle === "monthly") return p.monthlyPrice;
  return Math.round(p.monthlyPrice * 12 * (1 - YEARLY_DISCOUNT));
}

/** السعر الأصلي قبل الخصم للدورة السنوية (لعرض التوفير). */
export function fullYearlyPrice(tier: PlanTier): number {
  return getPlan(tier).monthlyPrice * 12;
}

/** الحصة الممنوحة عند تفعيل الباقة لهذه الدورة. */
export function quotaForCycle(tier: PlanTier, cycle: BillingCycle): number {
  const p = getPlan(tier);
  return cycle === "monthly" ? p.monthlyImages : p.monthlyImages * 12;
}

/** مبلغ التوفير السنوي بالدولار. */
export function yearlySavings(tier: PlanTier): number {
  return fullYearlyPrice(tier) - priceForCycle(tier, "yearly");
}

// ============================================================
// منطق التجديد وخصم الحصة (دوال محضة قابلة للاختبار)
// ============================================================

/** إضافة عدد أشهر إلى تاريخ (نسخة نقية بلا تأثير جانبي). */
export function addMonthsPure(base: Date, months: number): Date {
  const d = new Date(base.getTime());
  d.setMonth(d.getMonth() + months);
  return d;
}

/**
 * يحسب تاريخ التجديد القادم للاشتراك الشهري بدفع renewsAt للأمام
 * بمقدار الأشهر المنقضية حتى يتجاوز اللحظة الحالية.
 * يُعيد أيضاً ما إذا كان يلزم تصفير الاستهلاك (حدث تجديد فعلي).
 */
export function computeMonthlyRenewal(
  renewsAt: Date,
  now: Date
): { renewed: boolean; nextRenewsAt: Date } {
  if (now < renewsAt) {
    return { renewed: false, nextRenewsAt: renewsAt };
  }
  let next = new Date(renewsAt.getTime());
  while (now >= next) {
    next = addMonthsPure(next, 1);
  }
  return { renewed: true, nextRenewsAt: next };
}

/**
 * يحدد كيفية استهلاك صورة واحدة من حصة صاحب الأعمال:
 * - "quota" إن كانت الحصة الأساسية متاحة.
 * - "extra" إن نفدت الحصة وتوافرت صور إضافية.
 * - "none" إن لم يتوافر أي مصدر (يجب منع التوليد).
 */
export function consumeQuotaSource(
  quotaTotal: number,
  quotaUsed: number,
  extraImages: number
): "quota" | "extra" | "none" {
  if (quotaUsed < quotaTotal) return "quota";
  if (extraImages > 0) return "extra";
  return "none";
}

// ============================================================
// Apple In-App Purchase — كتالوج معرّفات المنتجات (Product IDs)
// مصدر الحقيقة المشترك بين تطبيق iOS والخادم للتحقق من الإيصالات.
// نمط التسمية: ai.postaura.<purpose>.<key>
//  - اشتراك:   ai.postaura.sub.<tier>.<monthly|yearly>   (Auto-Renewable Subscription)
//  - رصيد:     ai.postaura.topup.<amount>                 (Consumable)
//  - صور:      ai.postaura.images.<count>                 (Consumable)
// ملاحظة: هذه المعرّفات يجب إنشاؤها حرفياً في App Store Connect بنفس الصياغة.
// ============================================================

/** بادئة معرّفات منتجات آبل (مطابقة لـ bundle id: ai.postaura.postaura). */
export const APPLE_PRODUCT_PREFIX = "ai.postaura";

/** حزم الرصيد المتاحة للشراء (بالدولار) — يجب أن تطابق منطق الخادم TOPUP_PACKAGES. */
export const TOPUP_PACKAGES = [10, 20, 30, 100] as const;
export type TopupAmount = (typeof TOPUP_PACKAGES)[number];

/** حزم الصور الإضافية المتاحة كمنتجات IAP ثابتة (آبل لا تسمح بمبالغ حرّة). */
export const EXTRA_IMAGE_PACKAGES = [10, 25, 50, 100] as const;
export type ExtraImageCount = (typeof EXTRA_IMAGE_PACKAGES)[number];

/** معرّف منتج آبل لاشتراك باقة بدورة محددة. */
export function appleSubProductId(tier: PlanTier, cycle: BillingCycle): string {
  return `${APPLE_PRODUCT_PREFIX}.sub.${tier}.${cycle}`;
}

/** معرّف منتج آبل لحزمة تعبئة رصيد. */
export function appleTopupProductId(amount: TopupAmount): string {
  return `${APPLE_PRODUCT_PREFIX}.topup.${amount}`;
}

/** معرّف منتج آبل لحزمة صور إضافية. */
export function appleExtraImagesProductId(count: ExtraImageCount): string {
  return `${APPLE_PRODUCT_PREFIX}.images.${count}`;
}

/** نتيجة تحليل معرّف منتج آبل إلى نيّة إيفاء يفهمها الخادم. */
export type AppleProductIntent =
  | { purpose: "subscription"; tier: PlanTier; cycle: BillingCycle }
  | { purpose: "topup"; amount: number }
  | { purpose: "extra_images"; count: number };

/**
 * يحلّل معرّف منتج آبل إلى نيّة الإيفاء (عكس الدوال أعلاه).
 * يُستخدم في الخادم بعد التحقق من الإيصال لتحديد ماذا يُمنح للمستخدم.
 * يُعيد null إذا كان المعرّف غير معروف (حماية ضد منتجات مزيّفة).
 */
export function parseAppleProductId(productId: string): AppleProductIntent | null {
  const parts = productId.split(".");
  // ai . postaura . <kind> . ...
  if (parts.length < 4 || parts[0] !== "ai" || parts[1] !== "postaura") return null;
  const kind = parts[2];

  if (kind === "sub") {
    // ai.postaura.sub.<tier>.<cycle>
    const tier = parts[3] as PlanTier;
    const cycle = parts[4] as BillingCycle;
    if (!PLANS.some((p) => p.tier === tier)) return null;
    if (cycle !== "monthly" && cycle !== "yearly") return null;
    return { purpose: "subscription", tier, cycle };
  }

  if (kind === "topup") {
    const amount = Number(parts[3]);
    if (!TOPUP_PACKAGES.includes(amount as TopupAmount)) return null;
    return { purpose: "topup", amount };
  }

  if (kind === "images") {
    const count = Number(parts[3]);
    if (!EXTRA_IMAGE_PACKAGES.includes(count as ExtraImageCount)) return null;
    return { purpose: "extra_images", count };
  }

  return null;
}

/** كل معرّفات منتجات آبل (لتسهيل تحميلها دفعة واحدة في التطبيق). */
export function allAppleProductIds(): string[] {
  const ids: string[] = [];
  for (const p of PLANS) {
    ids.push(appleSubProductId(p.tier, "monthly"));
    ids.push(appleSubProductId(p.tier, "yearly"));
  }
  for (const a of TOPUP_PACKAGES) ids.push(appleTopupProductId(a));
  for (const c of EXTRA_IMAGE_PACKAGES) ids.push(appleExtraImagesProductId(c));
  return ids;
}
