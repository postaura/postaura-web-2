import { useEffect, useRef, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Loader2, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/contexts/I18nContext";

/**
 * سكربت MyFatoorah المضمّن (Embedded session.js).
 * الواجهة الرسمية تعرّف الكائن العام `myfatoorah` (أحرف صغيرة) على window.
 * نطاق الإنتاج الموصى به في التوثيق الرسمي: sessions/v1/session.js.
 * يُحقن مرة واحدة ويُعاد استخدامه عبر الصفحة.
 */
const MF_SCRIPT_PROD = "https://portal.myfatoorah.com/payment/v1/session.js";

declare global {
  interface Window {
    // الكائن الصحيح الذي يصدّره session.js
    myfatoorah?: any;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadMyFatoorahScript(): Promise<void> {
  if (typeof window !== "undefined" && window.myfatoorah) return Promise.resolve();
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise<void>((resolve, reject) => {
    // إن كان السكربت محقوناً مسبقاً بانتظار التحميل، نعيد استخدامه.
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${MF_SCRIPT_PROD}"]`
    );
    if (existing) {
      if (window.myfatoorah) return resolve();
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => {
        scriptPromise = null;
        reject(new Error("تعذّر تحميل مكوّن الدفع الآمن"));
      });
      return;
    }
    const s = document.createElement("script");
    s.src = MF_SCRIPT_PROD;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error("تعذّر تحميل مكوّن الدفع الآمن"));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

/**
 * ينتظر حتى يصبح window.myfatoorah معرّفاً فعلياً بعد تحميل السكربت
 * (بعض الإصدارات تُعرّف الكائن بعد onload بقليل عبر تهيئة داخلية).
 */
function waitForMyFatoorah(timeoutMs = 8000): Promise<any> {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = () => {
      if (typeof window !== "undefined" && window.myfatoorah) {
        return resolve(window.myfatoorah);
      }
      if (Date.now() - start > timeoutMs) {
        return reject(new Error("لم يُهيّأ مكوّن الدفع في الوقت المتوقّع"));
      }
      setTimeout(tick, 100);
    };
    tick();
  });
}

export interface EmbeddedCheckout {
  paymentId: number;
  sessionId: string;
  countryCode: string;
  amount: number;
  currency: string;
  callbackUrl: string;
  errorUrl: string;
  planLabel: string;
}

const MF_CONTAINER_ID = "mf-card-container";

/**
 * نافذة إدخال البطاقة المضمّنة (Tokenized Embedded Payment) — نمط vendor.
 * - تُحمّل session.js ثم تُهيّئ الكائن `myfatoorah` بالـ sessionId و containerId.
 * - زرّنا الخاص يستدعي `myfatoorah.submitCardPayment({ currency: "USD" })`.
 * - عند اكتمال الدفع يُستدعى `callback(response)` فنؤكّد عبر confirmEmbedded ونلتقط التوكن.
 * - تُخفى تماماً على تطبيق iOS الأصلي (حارس وقائي).
 */
export default function EmbeddedCardDialog({
  checkout,
  onClose,
  onSuccess,
}: {
  checkout: EmbeddedCheckout | null;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const t = useT();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(false);
  const confirmingRef = useRef(false);
  const confirm = trpc.payments.confirmEmbedded.useMutation();

  // حارس iOS: إخفاء المكوّن داخل تطبيق iOS الأصلي (WebView)، لأن الاشتراكات
  // داخل التطبيق تمرّ عبر Apple IAP وليس عبر بطاقة MyFatoorah.
  const isIOSNativeApp =
    typeof navigator !== "undefined" &&
    /Postaura(iOS)?|PostauraApp|Capacitor|Median|GoNative/i.test(navigator.userAgent || "");

  /**
   * معالج اكتمال الدفع: يُستدعى من قِبل MyFatoorah بعد إتمام البطاقة/التوكنة.
   * نستخرج مرجع الدفعة من الاستجابة ونؤكّد عبر الخادم (مصدر الحقيقة = GetPaymentStatus).
   */
  const handlePaymentCallback = async (response: any) => {
    if (confirmingRef.current) return;
    confirmingRef.current = true;
    try {
      // بعد توثيق البطاقة عبر المكوّن، نحصل على SessionId لتنفيذ ExecutePayment على الخادم.
      // الاستجابة قد تحوي sessionId/SessionId؛ نسقط على الجلسة المُهيّأة وقت الإنشاء.
      const sid =
        response?.sessionId ||
        response?.SessionId ||
        response?.Data?.SessionId ||
        (checkout ? checkout.sessionId : "");
      const result = await confirm.mutateAsync({
        paymentId: checkout!.paymentId,
        sessionId: String(sid),
      });
      if (result.status === "paid") {
        toast.success(t("sub.subscribeSuccess"));
        onSuccess();
        onClose();
      } else if (
        (result as any).status === "requires_action" &&
        (result as any).paymentUrl
      ) {
        // البطاقة تتطلّب مصادقة 3D Secure / رمز OTP من البنك.
        // نوجّه المتصفّح إلى صفحة المصادقة؛ وبعد الإتمام تعود إلى
        // /payment/result?pid=... التي تتحقّق وتُفعّل الاشتراك وتحفظ التوكن.
        window.location.assign(String((result as any).paymentUrl));
        return;
      } else {
        setError(t("sub.paymentNotConfirmed"));
        confirmingRef.current = false;
      }
    } catch (e) {
      setError((e as Error).message || t("sub.checkoutFailed"));
      confirmingRef.current = false;
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (!checkout || isIOSNativeApp) return;
    mountedRef.current = true;
    confirmingRef.current = false;
    setLoading(true);
    setError(null);

    loadMyFatoorahScript()
      .then(() => waitForMyFatoorah())
      .then((mf) => {
        if (!mountedRef.current) return;
        const config = {
          sessionId: checkout.sessionId,
          countryCode: checkout.countryCode || "KWT",
          containerId: MF_CONTAINER_ID,
          // نُدير زرّ الدفع بأنفسنا عبر submitCardPayment.
          callback: handlePaymentCallback,
          shouldHandlePaymentUrl: true,
          subscribedEvents: [
            "VIEW_READY",
            "CARD_IDENTIFIED",
            "PAYMENT_STARTED",
            "PAYMENT_COMPLETED",
            "3DS_CHALLENGE_INITIATED",
          ],
          eventListener: (event: any) => {
            try {
              const name = typeof event === "string" ? event : event?.name;
              if (name === "VIEW_READY") {
                if (mountedRef.current) setLoading(false);
              } else if (name === "PAYMENT_STARTED") {
                if (mountedRef.current) setSubmitting(true);
              }
            } catch {
              /* تجاهل أخطاء التحليل */
            }
          },
          // النسخة payment/v1 تقرأ التخصيص من config.style على المستوى الأعلى.
          // الافتراضي cardHeight:155px يقصّ الإطار قبل صفّ التاريخ/رمز الأمان؛ نوسّعه.
          style: {
            cardHeight: "260px",
            hideCardIcons: false,
            input: {
              color: "#1b2559",
              fontFamily: "inherit",
              fontSize: "15px",
              inputHeight: "44px",
              inputMargin: "8px",
              borderRadius: "10px",
              borderColor: "#d6dae5",
              outerRadius: "12px",
            },
            label: {
              display: true,
              color: "#1b2559",
              fontSize: "13px",
              fontWeight: "600",
            },
            text: { saveCard: "" },
            // نعطّل زرّ MyFatoorah الافتراضي ونستخدم زرّنا.
            button: { useCustomButton: true },
          },
          settings: {
            loader: { display: "none" },
            card: {
              style: {
                showCardholderName: true,
                hideCardIcons: false,
                cardHeight: "260px",
                input: {
                  color: "#1b2559",
                  fontSize: "15px",
                  inputHeight: "44px",
                  borderRadius: "10px",
                },
                label: { display: true, color: "#1b2559", fontSize: "13px" },
                button: { useCustomButton: true },
              },
            },
          },
        };
        try {
          mf.init(config);
          // احتياط: إن لم يصل VIEW_READY سريعاً، نُخفي اللودر بعد مهلة قصيرة.
          setTimeout(() => {
            if (mountedRef.current) setLoading(false);
          }, 1500);
        } catch (e) {
          setError((e as Error).message || "تعذّر تهيئة مكوّن الدفع");
          setLoading(false);
        }
      })
      .catch((e) => {
        if (!mountedRef.current) return;
        setError((e as Error).message);
        setLoading(false);
      });

    return () => {
      mountedRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkout]);

  if (!checkout || isIOSNativeApp) return null;

  /**
   * الضغط على زرّ التأكيد الخاص بنا: نستدعي submitCardPayment بالدولار
   * (يُحقّق الدفع + يحفظ التوكن لأن الجلسة أُنشئت بـ SaveToken). النتيجة تصل عبر callback.
   */
  const handlePay = () => {
    setSubmitting(true);
    setError(null);
    try {
      const mf = window.myfatoorah;
      if (!mf || typeof mf.submitCardPayment !== "function") {
        throw new Error(t("sub.checkoutFailed"));
      }
      // التوقيع الصحيح: submitCardPayment(currency, skipTokenSave).
      // نمرّر العملة كسلسلة مباشرة ونُبقي حفظ التوكن مُفعّلاً (skipTokenSave=false).
      mf.submitCardPayment("USD", false);
    } catch (e) {
      setError((e as Error).message || t("sub.checkoutFailed"));
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-card p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-display text-lg font-bold text-secondary">{t("sub.cardTitle")}</h3>
            <p className="text-sm text-muted-foreground">
              {checkout.planLabel} — {checkout.amount}
              {checkout.currency === "USD" ? "$" : ` ${checkout.currency}`} / {t("sub.month")}
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={submitting}
            className="press-scale flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* حاوية حقول البطاقة المُدارة من MyFatoorah — ارتفاع كافٍ لإظهار التاريخ ورمز الأمان */}
        <div className="max-h-[60vh] min-h-[320px] overflow-y-auto rounded-xl border border-border bg-background p-3">
          {loading && (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            </div>
          )}
          <div id={MF_CONTAINER_ID} className={loading ? "hidden" : ""} />
        </div>

        {error && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>
        )}

        <div className="mt-4 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
          {t("sub.cardSecureNote")}
        </div>

        <Button
          className="press-scale mt-4 w-full"
          disabled={loading || submitting}
          onClick={handlePay}
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            t("sub.confirmSubscribe")
          )}
        </Button>
      </div>
    </div>
  );
}
