import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Wallet, Plus, Loader2, ArrowUpCircle, ArrowDownCircle, Info, Ticket } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import { formatDateTimeSafe } from "@/lib/format";
import { useT } from "@/contexts/I18nContext";

export default function Credits() {
  const t = useT();
  const utils = trpc.useUtils();
  const [couponCode, setCouponCode] = useState("");

  const { data: status, isLoading: statusLoading } = trpc.account.status.useQuery();
  const { data: packages } = trpc.account.topupPackages.useQuery();
  const { data: transactions, isLoading: txLoading } = trpc.account.transactions.useQuery();

  const redeem = trpc.account.redeemCoupon.useMutation({
    onSuccess: ({ amount }) => {
      toast.success(t("credits.coupon.success", { amount: Number(amount).toFixed(2) }));
      setCouponCode("");
      utils.account.status.invalidate();
      utils.account.transactions.invalidate();
    },
    onError: (e) => toast.error(e.message || t("credits.checkoutFailed")),
  });

  const applyCoupon = () => {
    const code = couponCode.trim();
    if (code.length < 3) {
      toast.error(t("credits.coupon.empty"));
      return;
    }
    redeem.mutate({ code });
  };

  const checkout = trpc.payments.createCheckout.useMutation({
    onSuccess: ({ paymentUrl }) => {
      toast.success(t("credits.redirecting"));
      window.location.href = paymentUrl;
    },
    onError: (e) => toast.error(e.message || t("credits.checkoutFailed")),
  });

  const startTopup = (amount: number) =>
    checkout.mutate({ purpose: "topup", amount, origin: window.location.origin });

  if (statusLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const balance = status?.creditBalance ?? 0;
  const charge = status?.chargePerGeneration ?? 1;
  const freeRemaining = status?.freeRemaining ?? 0;
  const freeBalance = status?.freeBalance ?? 0;
  const totalBalance = status?.totalBalance ?? balance;
  const remainingGenerations = Math.floor(balance / charge) + freeRemaining;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
          <Wallet className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-extrabold text-secondary">{t("credits.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("credits.subtitle", { charge })}</p>
        </div>
      </div>

      {/* Balance card — إجمالي موحّد (ترحيبي + مدفوع) */}
      <div className="rounded-2xl border border-border bg-gradient-to-l from-[#1b2559] to-[#0d1540] p-7 text-white soft-shadow">
        <p className="text-sm text-white/90">{t("credits.currentBalance")}</p>
        <p className="mt-1 font-display text-4xl font-extrabold">${totalBalance.toFixed(2)}</p>
        {freeBalance > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs text-white/90">
              {t("credits.breakdownFree", { amount: freeBalance.toFixed(2) })}
            </span>
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs text-white/90">
              {t("credits.breakdownPaid", { amount: balance.toFixed(2) })}
            </span>
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white">
          <span>{t("credits.remainingGen", { n: remainingGenerations })}</span>
          {freeRemaining > 0 && <span>{t("credits.freeOf", { n: freeRemaining })}</span>}
        </div>
      </div>

      {/* Discount code — above top-up packs */}
      <div className="mt-8 rounded-2xl border border-border bg-card p-5 soft-shadow">
        <div className="mb-3 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-primary">
            <Ticket className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-secondary">{t("credits.coupon.title")}</h3>
            <p className="text-xs text-muted-foreground">{t("credits.coupon.hint")}</p>
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
            onKeyDown={(e) => { if (e.key === "Enter") applyCoupon(); }}
            placeholder={t("credits.coupon.placeholder")}
            disabled={redeem.isPending}
            className="flex h-11 flex-1 rounded-xl border border-input bg-transparent px-4 text-sm font-medium tracking-wide outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-60"
          />
          <Button onClick={applyCoupon} disabled={redeem.isPending} className="press-scale h-11 px-6">
            {redeem.isPending ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> {t("credits.coupon.applying")}</>
            ) : (
              t("credits.coupon.apply")
            )}
          </Button>
        </div>
      </div>

      {/* Packages */}
      <div className="mt-8">
        <h2 className="mb-4 font-display text-lg font-bold text-secondary">{t("credits.topupPacks")}</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {(packages ?? []).map((p) => (
            <button
              key={p.amount}
              onClick={() => startTopup(p.amount)}
              disabled={checkout.isPending}
              className="press-scale group flex flex-col items-center rounded-2xl border-2 border-border bg-card p-5 transition-colors hover:border-primary disabled:opacity-60"
            >
              <span className="font-display text-2xl font-extrabold text-secondary">${p.amount}</span>
              <span className="mt-1 text-xs text-muted-foreground">{t("credits.approxDesigns", { n: Math.floor(p.amount / charge) })}</span>
              <span className="mt-3 flex items-center gap-1 text-xs font-semibold text-primary">
                {checkout.isPending && checkout.variables?.purpose === "topup" && checkout.variables.amount === p.amount ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <><Plus className="h-3.5 w-3.5" /> {t("credits.topup")}</>
                )}
              </span>
            </button>
          ))}
        </div>
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {t("credits.paymentNote")}
          </span>
        </div>
      </div>

      {/* Transactions */}
      <div className="mt-8">
        <h2 className="mb-4 font-display text-lg font-bold text-secondary">{t("credits.txHistory")}</h2>
        {txLoading ? (
          <div className="flex h-24 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        ) : (transactions ?? []).length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
            {t("credits.noTx")}
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            {(transactions ?? []).map((tx, i) => {
              const isTopup = tx.kind === "topup";
              return (
                <div
                  key={tx.id}
                  className={`flex items-center gap-3 px-5 py-3.5 ${i > 0 ? "border-t border-border" : ""}`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                      isTopup ? "bg-green-50 text-green-600" : "bg-orange-50 text-primary"
                    }`}
                  >
                    {isTopup ? <ArrowUpCircle className="h-5 w-5" /> : <ArrowDownCircle className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-secondary">{tx.note}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTimeSafe(tx.createdAt)}
                    </p>
                  </div>
                  <div className="text-left">
                    <p className={`text-sm font-bold ${isTopup ? "text-green-600" : "text-primary"}`}>
                      {isTopup ? "+" : "−"}${Number(tx.amount).toFixed(2)}
                    </p>
                    <p className="text-xs text-muted-foreground">{t("credits.balanceAfter", { amount: Number(tx.balanceAfter).toFixed(2) })}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
