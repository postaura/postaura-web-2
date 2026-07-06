import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import EmbeddedCardDialog, { type EmbeddedCheckout } from "@/components/EmbeddedCardDialog";
import {
  Crown,
  Loader2,
  Check,
  Sparkles,
  Plus,
  Minus,
  ShoppingCart,
  Info,
  CalendarClock,
  RefreshCw,
  XCircle,
  ArrowUpCircle,
  ArrowDownCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  PLANS,
  priceForCycle,
  quotaForCycle,
  yearlySavings,
  planNameT,
  planTaglineT,
  type PlanTier,
  type BillingCycle,
} from "@shared/plans";
import { formatDateSafe } from "@/lib/format";
import { useT } from "@/contexts/I18nContext";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/** ترتيب الباقات (يطابق الخادم) لتحديد الترقية مقابل التخفيض. */
const TIER_ORDER: Record<string, number> = {
  none: -1,
  starter: 0,
  growth: 1,
  pro: 2,
  business: 3,
  advanced: 4,
};

export default function Subscription() {
  const t = useT();
  const utils = trpc.useUtils();
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const [extraCount, setExtraCount] = useState(10);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [embedded, setEmbedded] = useState<EmbeddedCheckout | null>(null);

  const { data: status, isLoading } = trpc.account.status.useQuery();

  const checkout = trpc.payments.createCheckout.useMutation({
    onSuccess: (res: any) => {
      // الاشتراك الشهري (Vendor-Managed) يرجع mode=embedded: نفتح نافذة إدخال البطاقة داخل الصفحة.
      if (res?.mode === "embedded") {
        setEmbedded({
          paymentId: res.paymentId,
          sessionId: res.sessionId,
          countryCode: res.countryCode,
          amount: res.amount,
          currency: res.currency,
          callbackUrl: res.callbackUrl,
          errorUrl: res.errorUrl,
          planLabel: t("sub.title"),
        });
        return;
      }
      // غير ذلك (سنوي / صور إضافية): تحويل لبوابة الدفع المستضافة.
      toast.success(t("sub.redirecting"));
      window.location.href = res.paymentUrl;
    },
    onError: (e) => toast.error(e.message || t("sub.checkoutFailed")),
  });

  const cancelAutoRenew = trpc.payments.cancelAutoRenew.useMutation({
    onSuccess: () => {
      toast.success(t("sub.autoRenewCanceled"));
      utils.account.status.invalidate();
    },
    onError: (e) => toast.error(e.message),
    onSettled: () => setConfirmCancelOpen(false),
  });

  const requestDowngrade = trpc.payments.requestDowngrade.useMutation({
    onSuccess: (res) => {
      toast.success(t("sub.downgradeScheduled", { plan: res.plan }));
      utils.account.status.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const cancelDowngrade = trpc.payments.cancelPendingDowngrade.useMutation({
    onSuccess: () => {
      toast.success(t("sub.pendingDowngradeCanceled"));
      utils.account.status.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const pendingKey =
    checkout.isPending && checkout.variables
      ? checkout.variables.purpose === "subscription"
        ? `sub:${checkout.variables.tier}`
        : "extra"
      : null;

  const subscribeTier = (tier: PlanTier) =>
    checkout.mutate({ purpose: "subscription", tier, cycle, origin: window.location.origin });

  const buyExtraImages = (count: number) =>
    checkout.mutate({ purpose: "extra_images", count, origin: window.location.origin });

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const currentTier = status?.planTier ?? "none";
  const currentCycle = status?.billingCycle ?? "none";
  const quotaTotal = status?.quotaTotal ?? 0;
  const quotaRemaining = status?.quotaRemaining ?? 0;
  const extraImages = status?.extraImages ?? 0;
  const renewsAt = status?.renewsAt ? new Date(status.renewsAt) : null;
  const isSubscribed = currentTier !== "none";
  const autoRenew = status?.autoRenew ?? false;
  const hasRecurring = status?.hasRecurring ?? false;
  const pendingDowngradeTier = status?.pendingDowngradeTier ?? null;
  const isMonthlyActive = isSubscribed && currentCycle === "monthly";

  /** نص ودلالة الزر لكل باقة حسب علاقتها بالباقة الحالية. */
  const tierAction = (
    tier: PlanTier
  ): { label: string; variant: "default" | "outline"; disabled: boolean; onClick: () => void } => {
    const isCurrent = currentTier === tier && currentCycle === cycle;
    if (isCurrent) {
      return { label: t("sub.currentBtn"), variant: "outline", disabled: true, onClick: () => {} };
    }
    // ضمن الشهري النشط: ميّز الترقية الفورية عن التخفيض المجدول.
    if (isMonthlyActive && cycle === "monthly") {
      const cmp = TIER_ORDER[tier] - TIER_ORDER[currentTier];
      if (cmp > 0) {
        return {
          label: t("sub.upgradeBtn"),
          variant: "default",
          disabled: checkout.isPending,
          onClick: () => subscribeTier(tier),
        };
      }
      if (cmp < 0) {
        return {
          label: t("sub.downgradeBtn"),
          variant: "outline",
          disabled: requestDowngrade.isPending || pendingDowngradeTier === tier,
          onClick: () => requestDowngrade.mutate({ tier }),
        };
      }
    }
    return {
      label: isSubscribed ? t("sub.switchBtn") : t("sub.subscribeBtn"),
      variant: "default",
      disabled: checkout.isPending,
      onClick: () => subscribeTier(tier),
    };
  };

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
          <Crown className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-extrabold text-secondary">{t("sub.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("sub.subtitle")}</p>
        </div>
      </div>

      {/* بطاقة الحالة الحالية */}
      {isSubscribed && (
        <div className="mb-8 rounded-2xl border border-border bg-gradient-to-l from-[#1b2559] to-[#0d1540] p-7 text-white soft-shadow">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-white/90">{t("sub.currentPlan")}</p>
              <p className="mt-1 font-display text-3xl font-extrabold">
                {currentTier ? planNameT(t, currentTier as PlanTier) : currentTier}
                <span className="mr-2 text-base font-medium text-white/90">
                  ({currentCycle === "yearly" ? t("sub.yearly") : t("sub.monthly")})
                </span>
              </p>
            </div>
            <div className="text-left">
              <p className="font-display text-3xl font-extrabold">{quotaRemaining}</p>
              <p className="text-sm text-white/90">{t("sub.imagesLeftOf", { total: quotaTotal })}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white">
            {renewsAt && (
              <span className="flex items-center gap-1.5">
                <CalendarClock className="h-4 w-4" />
                {t("sub.renewsNext", { date: formatDateSafe(renewsAt) })}
              </span>
            )}
            {extraImages > 0 && <span>{t("sub.extraBought", { n: extraImages })}</span>}
          </div>

          {/* حالة التجديد التلقائي (للاشتراك الشهري المتكرر) */}
          {isMonthlyActive && hasRecurring && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white/10 p-4">
              <div className="flex items-start gap-2.5">
                {autoRenew ? (
                  <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                )}
                <div>
                  <p className="text-sm font-semibold">
                    {autoRenew ? t("sub.autoRenewOn") : t("sub.autoRenewOff")}
                  </p>
                  <p className="text-xs text-white/70">
                    {autoRenew ? t("sub.autoRenewDescOn") : t("sub.autoRenewDescOff")}
                  </p>
                </div>
              </div>
              {autoRenew && (
                <Button
                  variant="outline"
                  size="sm"
                  className="press-scale border-white/30 bg-transparent text-white hover:bg-white/15"
                  disabled={cancelAutoRenew.isPending}
                  onClick={() => setConfirmCancelOpen(true)}
                >
                  {cancelAutoRenew.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    t("sub.cancelAutoRenew")
                  )}
                </Button>
              )}
            </div>
          )}

          {/* التخفيض المجدول */}
          {pendingDowngradeTier && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-400/15 p-4">
              <span className="flex items-center gap-2 text-sm text-amber-100">
                <ArrowDownCircle className="h-4 w-4 shrink-0" />
                {t("sub.pendingDowngrade", { plan: planNameT(t, pendingDowngradeTier as PlanTier) })}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="press-scale border-white/30 bg-transparent text-white hover:bg-white/15"
                disabled={cancelDowngrade.isPending}
                onClick={() => cancelDowngrade.mutate()}
              >
                {cancelDowngrade.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  t("sub.cancelPendingDowngrade")
                )}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* مبدّل شهري / سنوي */}
      <div className="flex items-center justify-center">
        <div className="inline-flex items-center rounded-full border border-border bg-card p-1 soft-shadow">
          <button
            onClick={() => setCycle("monthly")}
            className={`press-scale rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
              cycle === "monthly" ? "bg-primary text-white" : "text-secondary"
            }`}
          >
            {t("sub.perMonth")}
          </button>
          <button
            onClick={() => setCycle("yearly")}
            className={`press-scale rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
              cycle === "yearly" ? "bg-primary text-white" : "text-secondary"
            }`}
          >
            {t("sub.perYear")}
            <span className="mr-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
              {t("sub.discount20")}
            </span>
          </button>
        </div>
      </div>

      {/* الباقات */}
      <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {PLANS.map((p) => {
          const price = priceForCycle(p.tier as PlanTier, cycle);
          const images = quotaForCycle(p.tier as PlanTier, cycle);
          const savings = yearlySavings(p.tier as PlanTier);
          const action = tierAction(p.tier as PlanTier);
          const isUpgradeBtn = action.label === t("sub.upgradeBtn");
          return (
            <div
              key={p.tier}
              className={`relative flex flex-col rounded-2xl border p-5 ${
                p.highlight
                  ? "border-primary bg-card soft-shadow-lg ring-1 ring-primary/30"
                  : "border-border bg-card soft-shadow"
              }`}
            >
              {p.highlight && (
                <span className="absolute -top-3 right-5 flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-bold text-white">
                  <Sparkles className="h-3 w-3" /> {t("sub.mostPopular")}
                </span>
              )}
              <h3 className="font-display text-base font-bold text-secondary">
                {planNameT(t, p.tier as PlanTier)}
              </h3>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                {planTaglineT(t, p.tier as PlanTier)}
              </p>
              <div className="mt-3 flex items-end gap-1">
                <span className="font-display text-2xl font-extrabold text-secondary">{price}$</span>
                <span className="mb-1 text-[11px] text-muted-foreground">
                  / {cycle === "monthly" ? t("sub.month") : t("sub.year")}
                </span>
              </div>
              {cycle === "yearly" && (
                <p className="mt-0.5 text-[11px] font-semibold text-emerald-600">
                  {t("sub.saves", { n: savings })}
                </p>
              )}
              <div className="mt-3 rounded-xl bg-accent/60 px-3 py-2 text-center">
                <span className="font-display text-xl font-extrabold text-primary">{images}</span>
                <span className="mr-1 text-xs font-medium text-secondary">{t("sub.imageUnit")}</span>
              </div>
              <ul className="mt-4 flex-1 space-y-2 text-[13px] text-secondary">
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 shrink-0 text-primary" /> {t("sub.noWatermark")}
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 shrink-0 text-primary" /> {t("sub.allStylesPlatforms")}
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 shrink-0 text-primary" /> {t("sub.feat6Brands")}
                </li>
                <li className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 shrink-0 text-primary" /> {t("sub.featSocial")}
                </li>
              </ul>
              <Button
                className="press-scale mt-5 w-full"
                variant={action.variant}
                disabled={action.disabled}
                onClick={action.onClick}
              >
                {pendingKey === `sub:${p.tier}` ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    {isUpgradeBtn && <ArrowUpCircle className="ml-1 h-4 w-4" />}
                    {action.label}
                  </>
                )}
              </Button>
            </div>
          );
        })}
      </div>

      {/* ملاحظة التجديد التلقائي للشهري */}
      {cycle === "monthly" && (
        <div className="mt-6 flex items-start gap-2 rounded-xl bg-primary/5 p-3 text-xs text-secondary">
          <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <span>{t("sub.monthlyRecurringNote")}</span>
        </div>
      )}

      {/* شراء صور إضافية */}
      {isSubscribed && (
        <div className="mt-6 rounded-2xl border border-border bg-card p-6 soft-shadow md:p-8">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
              <ShoppingCart className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <h2 className="font-display text-lg font-bold text-secondary">{t("sub.buyExtraTitle")}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{t("sub.buyExtraDesc")}</p>
              <div className="mt-5 flex flex-wrap items-center gap-4">
                <div className="inline-flex items-center rounded-xl border border-border">
                  <button
                    className="press-scale flex h-10 w-10 items-center justify-center text-secondary disabled:opacity-40"
                    onClick={() => setExtraCount((c) => Math.max(1, c - 5))}
                    disabled={extraCount <= 1}
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-16 text-center font-display text-lg font-bold text-secondary">
                    {extraCount}
                  </span>
                  <button
                    className="press-scale flex h-10 w-10 items-center justify-center text-secondary"
                    onClick={() => setExtraCount((c) => Math.min(1000, c + 5))}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <span className="text-sm text-muted-foreground">
                  {t("sub.total")}: <span className="font-bold text-secondary">{extraCount}$</span>
                </span>
                <Button
                  className="press-scale"
                  disabled={checkout.isPending}
                  onClick={() => buyExtraImages(extraCount)}
                >
                  {pendingKey === "extra" ? <Loader2 className="h-4 w-4 animate-spin" /> : t("sub.buyNow")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="mt-6 flex items-start gap-2 rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{t("sub.paymentNote")}</span>
      </div>

      {/* نافذة إدخال البطاقة المضمّنة (الاشتراك الشهري Vendor-Managed) */}
      <EmbeddedCardDialog
        checkout={embedded}
        onClose={() => setEmbedded(null)}
        onSuccess={() => utils.account.status.invalidate()}
      />

      {/* تأكيد إيقاف التجديد التلقائي */}
      <AlertDialog open={confirmCancelOpen} onOpenChange={setConfirmCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("sub.cancelAutoRenew")}</AlertDialogTitle>
            <AlertDialogDescription>{t("sub.cancelAutoRenewConfirm")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelAutoRenew.isPending}>
              {t("common.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                cancelAutoRenew.mutate();
              }}
              disabled={cancelAutoRenew.isPending}
            >
              {cancelAutoRenew.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                t("sub.cancelAutoRenew")
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
