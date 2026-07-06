import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, Loader2, Clock, AlertTriangle } from "lucide-react";
import { useT } from "@/contexts/I18nContext";

type View = "verifying" | "success" | "failed" | "pending" | "error";

/**
 * صفحة العودة من بوابة الدفع MyFatoorah.
 * الرابط: /payment/result?pid=<internalPaymentId>&paymentId=<gatewayPaymentId>
 * تستدعي payments.verify الذي يتحقق عبر GetPaymentStatus (مصدر الحقيقة) ثم يُنفّذ الإيفاء.
 */
export default function PaymentResult() {
  const t = useT();
  const [, navigate] = useLocation();

  // قراءة المعرّفات من رابط العودة
  const { pid, gatewayPaymentId } = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const pidRaw = params.get("pid");
    // MyFatoorah يُعيد paymentId في رابط الـ callback
    const gw = params.get("paymentId") || params.get("PaymentId") || undefined;
    return {
      pid: pidRaw ? Number(pidRaw) : null,
      gatewayPaymentId: gw || undefined,
    };
  }, []);

  const [view, setView] = useState<View>(pid ? "verifying" : "error");
  const [message, setMessage] = useState<string | null>(pid ? null : t("pay.missingId"));
  const [alreadyFulfilled, setAlreadyFulfilled] = useState(false);

  const verify = trpc.payments.verify.useMutation();
  const startedRef = useRef(false);

  const runVerify = () => {
    if (pid == null) return;
    setView("verifying");
    setMessage(null);
    verify.mutate(
      { paymentId: pid, gatewayPaymentId },
      {
        onSuccess: (res) => {
          if (res.status === "paid") {
            setAlreadyFulfilled(Boolean(res.alreadyFulfilled));
            setView("success");
          } else if (res.status === "failed") {
            setView("failed");
          } else {
            setView("pending");
          }
        },
        onError: (e) => {
          setView("error");
          setMessage(e.message || t("pay.errorTitle"));
        },
      }
    );
  };

  // التحقق التلقائي مرة واحدة عند فتح الصفحة
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    if (pid != null) runVerify();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const config: Record<
    View,
    { icon: React.ReactNode; title: string; sub: string; iconWrap: string }
  > = {
    verifying: {
      icon: <Loader2 className="h-8 w-8 animate-spin" />,
      title: t("pay.verifying"),
      sub: t("pay.verifyingHint"),
      iconWrap: "bg-accent text-primary",
    },
    success: {
      icon: <CheckCircle2 className="h-8 w-8" />,
      title: t("pay.successTitle"),
      sub: alreadyFulfilled ? t("pay.successSubFulfilled") : t("pay.successSub"),
      iconWrap: "bg-emerald-100 text-emerald-600",
    },
    failed: {
      icon: <XCircle className="h-8 w-8" />,
      title: t("pay.failedTitle"),
      sub: t("pay.failedSub"),
      iconWrap: "bg-red-100 text-red-600",
    },
    pending: {
      icon: <Clock className="h-8 w-8" />,
      title: t("pay.pendingTitle"),
      sub: t("pay.pendingSub"),
      iconWrap: "bg-amber-100 text-amber-600",
    },
    error: {
      icon: <AlertTriangle className="h-8 w-8" />,
      title: t("pay.errorTitle"),
      sub: message || t("pay.failedSub"),
      iconWrap: "bg-red-100 text-red-600",
    },
  };

  const c = config[view];

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-accent/40 to-white px-4">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 text-center soft-shadow-lg">
        <div
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${c.iconWrap}`}
        >
          {c.icon}
        </div>
        <h1 className="mt-6 font-display text-2xl font-extrabold text-secondary">{c.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{c.sub}</p>

        <div className="mt-8 flex flex-col gap-2.5">
          {view === "success" && (
            <>
              <Button className="press-scale w-full" onClick={() => navigate("/app")}>
                {t("pay.goStudio")}
              </Button>
              <Button
                variant="outline"
                className="press-scale w-full bg-card"
                onClick={() => navigate("/app/subscription")}
              >
                {t("pay.goAccount")}
              </Button>
            </>
          )}

          {(view === "failed" || view === "pending" || view === "error") && (
            <>
              {pid != null && (
                <Button
                  className="press-scale w-full"
                  disabled={verify.isPending}
                  onClick={runVerify}
                >
                  {verify.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    t("pay.retryVerify")
                  )}
                </Button>
              )}
              <Button
                variant="outline"
                className="press-scale w-full bg-card"
                onClick={() => navigate("/app/subscription")}
              >
                {t("pay.goSubscription")}
              </Button>
              <Button
                variant="ghost"
                className="press-scale w-full"
                onClick={() => navigate("/app/credits")}
              >
                {t("pay.goCredits")}
              </Button>
            </>
          )}

          {view === "verifying" && (
            <Button
              variant="ghost"
              className="press-scale w-full"
              onClick={() => navigate("/")}
            >
              {t("pay.backHome")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
