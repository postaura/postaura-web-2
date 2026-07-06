import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  FaInstagram,
  FaTiktok,
  FaXTwitter,
  FaFacebookF,
  FaSnapchat,
  FaLinkedinIn,
} from "react-icons/fa6";
import { Check, Loader2, Lock, Link2, Clock, Crown, BellRing, Send, Plus, X, Sparkles } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useT } from "@/contexts/I18nContext";

type PlatformId = "instagram" | "tiktok" | "twitter" | "facebook" | "snapchat" | "linkedin";

// بيانات العرض لكل منصة: مفتاح الاسم (مترجم)، الأيقونة الرسمية، ولونها الأصلي للتدرّج.
const PLATFORM_UI: Record<PlatformId, { labelKey: string; Icon: typeof FaInstagram; from: string; to: string }> = {
  instagram: { labelKey: "social.plat.instagram", Icon: FaInstagram, from: "#feda75", to: "#d62976" },
  tiktok: { labelKey: "social.plat.tiktok", Icon: FaTiktok, from: "#25F4EE", to: "#000000" },
  twitter: { labelKey: "social.plat.twitter", Icon: FaXTwitter, from: "#1d1d1f", to: "#000000" },
  facebook: { labelKey: "social.plat.facebook", Icon: FaFacebookF, from: "#1877F2", to: "#0a52c4" },
  snapchat: { labelKey: "social.plat.snapchat", Icon: FaSnapchat, from: "#FFFC00", to: "#f5d000" },
  linkedin: { labelKey: "social.plat.linkedin", Icon: FaLinkedinIn, from: "#0A66C2", to: "#004182" },
};

const ORDER: PlatformId[] = ["instagram", "tiktok", "twitter", "facebook", "snapchat", "linkedin"];

interface NotifyToggleProps {
  enabled: boolean;
  onToggle: (next: boolean) => void;
  pending: boolean;
  subLabel: string;
  onTest?: () => void;
  testBusy?: boolean;
  showTest?: boolean;
}

function NotifyToggle({ enabled, onToggle, pending, subLabel, onTest, testBusy, showTest }: NotifyToggleProps) {
  const t = useT();
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-2.5 soft-shadow">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-primary">
        <BellRing className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold leading-tight text-secondary">{t("social.notifyMe")}</p>
        <p className="text-[10px] leading-tight text-muted-foreground">{subLabel}</p>
      </div>
      {showTest && onTest && (
        <button
          type="button"
          onClick={onTest}
          disabled={testBusy}
          title={t("social.testNotif")}
          className="press-scale flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-muted text-secondary transition-colors hover:bg-muted"
        >
          {testBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
        </button>
      )}
      <Switch className="mr-1" checked={enabled} disabled={pending} onCheckedChange={onToggle} />
    </div>
  );
}

export default function SocialStrip() {
  const t = useT();
  const utils = trpc.useUtils();
  const [, navigate] = useLocation();
  const { data, isLoading } = trpc.social.list.useQuery();
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [busyPlatform, setBusyPlatform] = useState<PlatformId | null>(null);

  const syncMutation = trpc.social.syncAccounts.useMutation({
    onSuccess: (res) => {
      if (res.synced > 0) toast.success(t("social.connected"));
      utils.social.list.invalidate();
    },
    onError: (e) => toast.error(e.message || t("social.connectFailed")),
    onSettled: () => setBusyPlatform(null),
  });

  const connectMutation = trpc.social.connect.useMutation({
    onSuccess: (res) => {
      // فتح تدفّق OAuth لـ Zernio في نافذة منبثقة؛ بعد العودة تُستدعى المزامنة.
      if (res.authUrl) {
        window.location.href = res.authUrl;
      } else {
        utils.social.list.invalidate();
        setBusyPlatform(null);
      }
    },
    onError: (e) => {
      if (e.data?.code === "FORBIDDEN") {
        setPaywallOpen(true);
      } else {
        toast.error(e.message || t("social.connectFailed"));
      }
      setBusyPlatform(null);
    },
  });

  const disconnectMutation = trpc.social.disconnect.useMutation({
    onMutate: ({ platform }) => setBusyPlatform(platform as PlatformId),
    onSuccess: () => {
      toast.success(t("social.disconnected"));
      utils.social.list.invalidate();
    },
    onError: () => toast.error(t("social.disconnectFailed")),
    onSettled: () => setBusyPlatform(null),
  });

  const push = usePushNotifications();
  const testMutation = trpc.push.sendTest.useMutation({
    onSuccess: (res) => {
      if (res.delivered > 0) toast.success(t("social.notifReached", { n: res.delivered }));
      else toast.message(t("social.noDevices"));
    },
    onError: () => toast.error(t("social.testFailed")),
  });

  const notifyMutation = trpc.social.setNotify.useMutation({
    onMutate: async ({ enabled }) => {
      await utils.social.list.cancel();
      const prev = utils.social.list.getData();
      utils.social.list.setData(undefined, (old) => (old ? { ...old, notifyOnComplete: enabled } : old));
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) utils.social.list.setData(undefined, ctx.prev);
      toast.error(t("social.prefFailed"));
    },
    onSettled: () => utils.social.list.invalidate(),
  });

  // تفعيل/إيقاف الإشعار: يربط تفضيل الخادم باشتراك Push الحقيقي.
  async function handleNotifyToggle(next: boolean) {
    if (next) {
      // أنشئ اشتراك Push الحقيقي (داخل نقرة المستخدم لطلب الإذن).
      if (!push.supported) {
        toast.message(t("social.noPushSupport"));
        return;
      }
      const ok = await push.subscribe();
      if (!ok) {
        toast.error(push.error || t("social.pushFailed"));
        return;
      }
      notifyMutation.mutate({ enabled: true });
      toast.success(t("social.notifEnabled"));
    } else {
      await push.unsubscribe();
      notifyMutation.mutate({ enabled: false });
    }
  }

  const pushSubLabel =
    push.state === "unsupported"
      ? t("social.subAddHome")
      : push.state === "denied"
      ? t("social.subDenied")
      : t("social.subDefault");

  // state لاختيار صفحة Facebook أو بروفايل Snapchat
  const [fbSelection, setFbSelection] = useState<{
    pages: Array<{ id: string; name: string; category?: string }>;
    tempToken: string;
    connectToken?: string;
  } | null>(null);
  const [snapSelection, setSnapSelection] = useState<{
    profiles: Array<{ id: string; name?: string; username?: string }>;
    tempToken: string;
    connectToken?: string;
  } | null>(null);

  const completeFbPageMutation = trpc.social.completeFacebookPage.useMutation({
    onSuccess: () => {
      toast.success(t("social.connected"));
      setFbSelection(null);
      utils.social.list.invalidate();
      setBusyPlatform(null);
    },
    onError: (e) => {
      toast.error(e.message || t("social.connectFailed"));
      setBusyPlatform(null);
    },
  });

  const completeSnapProfileMutation = trpc.social.completeSnapchatProfile.useMutation({
    onSuccess: () => {
      toast.success(t("social.connected"));
      setSnapSelection(null);
      utils.social.list.invalidate();
      setBusyPlatform(null);
    },
    onError: (e) => {
      toast.error(e.message || t("social.connectFailed"));
      setBusyPlatform(null);
    },
  });

  const cancelConnectMutation = trpc.social.cancelConnect.useMutation({
    onSettled: () => {
      utils.social.list.invalidate();
      setBusyPlatform(null);
    },
  });
  const completeOAuthMutation = trpc.social.completeOAuth.useMutation({
    onSuccess: (res) => {
      if (res.status === "needs_page_selection" && "pages" in res) {
        // Facebook — اعرض نافذة اختيار الصفحة
        setFbSelection({
          pages: res.pages as Array<{ id: string; name: string; category?: string }>,
          tempToken: oauthParamsRef.current.token ?? "",
          connectToken: oauthParamsRef.current.connectToken,
        });
        return;
      }
      if (res.status === "needs_profile_selection" && "profiles" in res) {
        // Snapchat — اعرض نافذة اختيار البروفايل
        setSnapSelection({
          profiles: res.profiles as Array<{ id: string; name?: string; username?: string }>,
          tempToken: oauthParamsRef.current.token ?? "",
          connectToken: oauthParamsRef.current.connectToken,
        });
        return;
      }
      toast.success(t("social.connected"));
      utils.social.list.invalidate();
      setBusyPlatform(null);
    },
    onError: (e) => {
      toast.error(e.message || t("social.connectFailed"));
      const failedPlatform = lastConnectPlatformRef.current;
      if (failedPlatform) {
        cancelConnectMutation.mutate({ platform: failedPlatform as PlatformId });
      } else {
        setBusyPlatform(null);
      }
    },
  });

  // المسار العام (Safari-safe): يكمل الربط عبر رمز موقّع بدل كوكي الجلسة
  const completeOAuthPublicMutation = trpc.social.completeOAuthPublic.useMutation({
    onSuccess: (res) => {
      if (res.status === "needs_page_selection" && "pages" in res) {
        setFbSelection({
          pages: res.pages as Array<{ id: string; name: string; category?: string }>,
          tempToken: oauthParamsRef.current.token ?? "",
          connectToken: oauthParamsRef.current.connectToken,
        });
        return;
      }
      if (res.status === "needs_profile_selection" && "profiles" in res) {
        setSnapSelection({
          profiles: res.profiles as Array<{ id: string; name?: string; username?: string }>,
          tempToken: oauthParamsRef.current.token ?? "",
          connectToken: oauthParamsRef.current.connectToken,
        });
        return;
      }
      toast.success(t("social.connected"));
      utils.social.list.invalidate();
      setBusyPlatform(null);
    },
    onError: (e) => {
      toast.error(e.message || t("social.connectFailed"));
      setBusyPlatform(null);
      utils.social.list.invalidate();
    },
  });

  // نحفظ params الـ OAuth لاستخدامها في مرحلة الاختيار (Facebook/Snapchat)
  const oauthParamsRef = useRef<{ token?: string; connectToken?: string }>({});
  const lastConnectPlatformRef = useRef<string | null>(null);
  // رمز الربط الموقّع الحالي (Safari-safe) — يستخدم في مراحل Facebook/Snapchat الثانية
  const csRef = useRef<string | undefined>(undefined);

  // استقبال عودة OAuth من Zernio (headless flow): ?oauth=1&platform=XXX&token=YYY
  // Zernio قد يُرسل: token أو pendingDataToken أو tempToken (للمنصات التي تحتاج مرحلة ثانية)
  const oauthHandledRef = useRef(false);
  useEffect(() => {
    if (oauthHandledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const isHeadless = params.get("oauth") === "1";
    // قراءة الـ token بجميع الأسماء المحتملة التي قد يُرسلها Zernio
    const token =
      params.get("token") ??
      params.get("pendingDataToken") ??
      params.get("tempToken") ??
      params.get("code") ??
      null;
    const connectToken = params.get("connectToken") ?? undefined;
    const platform = params.get("platform");
    const connected = params.get("connected");
    // رمز الربط الموقّع (Safari-safe) — إن وُجد نكمل عبر المسار العام دون الاعتماد على الكوكي
    const cs = params.get("cs") ?? undefined;

    if (isHeadless && platform && cs) {
      // المسار المفضّل: يعمل على Safari وكل المتصفّحات.
      // ملاحظة: وضع headless في Zernio لا يعيد token في الرابط — cs وحده يكفي.
      oauthHandledRef.current = true;
      oauthParamsRef.current = { token: token ?? undefined, connectToken };
      lastConnectPlatformRef.current = platform;
      csRef.current = cs;
      window.history.replaceState({}, "", window.location.pathname);
      setBusyPlatform(platform as PlatformId);
      completeOAuthPublicMutation.mutate({
        cs,
        token: token ?? undefined,
        platform: platform as PlatformId,
        connectToken,
      });
    } else if (isHeadless && token && platform) {
      // احتياط: السلوك القديم (يعتمد على الكوكي) للروابط القديمة دون cs
      oauthHandledRef.current = true;
      oauthParamsRef.current = { token, connectToken };
      lastConnectPlatformRef.current = platform;
      window.history.replaceState({}, "", window.location.pathname);
      setBusyPlatform(platform as PlatformId);
      completeOAuthMutation.mutate({
        token,
        platform: platform as PlatformId,
        connectToken,
      });
    } else if (isHeadless && platform && !token) {
      oauthHandledRef.current = true;
      window.history.replaceState({}, "", window.location.pathname);
      cancelConnectMutation.mutate({ platform: platform as PlatformId });
    } else if (connected) {
      oauthHandledRef.current = true;
      window.history.replaceState({}, "", window.location.pathname);
      setBusyPlatform(connected as PlatformId);
      syncMutation.mutate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const eligible = data?.eligible ?? false;
  const connectedCount = data?.platforms.filter((p) => p.connected).length ?? 0;
  const totalCount = data?.platforms.length ?? 0;

  return (
    <div className="mb-8 rounded-2xl border border-border bg-card p-5 soft-shadow">

      {/* نافذة اختيار صفحة Facebook */}
      {fbSelection && (
        <Dialog open onOpenChange={() => { setFbSelection(null); setBusyPlatform(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("social.fbSelectPage")}</DialogTitle>
              <DialogDescription>{t("social.fbSelectPageDesc")}</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
              {fbSelection.pages.map((page) => (
                <Button
                  key={page.id}
                  variant="outline"
                  className="justify-start gap-2 text-sm"
                  disabled={completeFbPageMutation.isPending}
                  onClick={() =>
                    completeFbPageMutation.mutate({
                      pageId: page.id,
                      tempToken: fbSelection.tempToken,
                      connectToken: fbSelection.connectToken,
                    })
                  }
                >
                  {completeFbPageMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span className="font-medium">{page.name}</span>
                  {page.category && <span className="text-muted-foreground text-[10px]">({page.category})</span>}
                </Button>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* نافذة اختيار بروفايل Snapchat */}
      {snapSelection && (
        <Dialog open onOpenChange={() => { setSnapSelection(null); setBusyPlatform(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t("social.snapSelectProfile")}</DialogTitle>
              <DialogDescription>{t("social.snapSelectProfileDesc")}</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-2 max-h-64 overflow-y-auto">
              {snapSelection.profiles.map((profile) => (
                <Button
                  key={profile.id}
                  variant="outline"
                  className="justify-start gap-2 text-sm"
                  disabled={completeSnapProfileMutation.isPending}
                  onClick={() =>
                    completeSnapProfileMutation.mutate({
                      selectedProfile: profile,
                      tempToken: snapSelection.tempToken,
                      connectToken: snapSelection.connectToken,
                    })
                  }
                >
                  {completeSnapProfileMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span className="font-medium">{profile.name ?? profile.username ?? profile.id}</span>
                </Button>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* ترتيب جديد: بطاقة الإشعارات أولاً، ثم بطاقة النشر المباشر */}
      {data && (
        <div className="mb-3">
          <NotifyToggle
            enabled={data.notifyOnComplete && push.state === "subscribed"}
            pending={notifyMutation.isPending || push.isBusy}
            onToggle={handleNotifyToggle}
            subLabel={pushSubLabel}
            showTest={push.state === "subscribed"}
            onTest={() => testMutation.mutate()}
            testBusy={testMutation.isPending}
          />
        </div>
      )}
      <div className="mb-4 flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-white">
          <Link2 className="h-4.5 w-4.5" />
        </div>
        <div>
          <h2 className="font-display text-base font-bold text-secondary">{t("social.title")}</h2>
          <p className="text-xs text-muted-foreground">{t("social.headerDesc")}</p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-20 items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        </div>
      ) : (
        <>
          {/* شريط إرشادي + عدّاد الحسابات المربوطة */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card/80 px-3.5 py-2.5">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-secondary">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              {eligible ? t("social.tapToConnect") : t("social.tapLocked")}
            </p>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                connectedCount > 0
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {t("social.connectedCount", { n: connectedCount, total: totalCount })}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {ORDER.map((id) => {
              const ui = PLATFORM_UI[id];
              const state = data?.platforms.find((p) => p.platform === id);
              const connected = state?.connected ?? false;
              const pendingConn = state?.status === "pending";
              const busy = busyPlatform === id;
              const Icon = ui.Icon;
              const platformName = t(ui.labelKey as Parameters<typeof t>[0]);

              // نص الحالة ولونها
              const statusText = busy
                ? t("social.stBusy")
                : connected
                  ? state?.accountName || t("social.stConnected")
                  : pendingConn
                    ? t("social.stPending")
                    : !eligible
                      ? t("social.stLocked")
                      : t("social.stTapToConnect");

              const onCardClick = () => {
                if (busy) return;
                if (connected || pendingConn) {
                  disconnectMutation.mutate({ platform: id });
                  return;
                }
                if (!eligible) {
                  setPaywallOpen(true);
                  return;
                }
                setBusyPlatform(id);
                connectMutation.mutate({ platform: id, origin: window.location.origin });
              };

              return (
                <button
                  key={id}
                  type="button"
                  disabled={busy}
                  onClick={onCardClick}
                  className={`group press-scale relative flex items-center gap-3 rounded-xl border bg-card p-3 text-right transition-all duration-200 hover:shadow-md ${
                    connected
                      ? "border-emerald-300 ring-1 ring-emerald-200"
                      : pendingConn
                        ? "border-amber-300"
                        : eligible
                          ? "border-dashed border-primary/40 hover:border-primary"
                          : "border-border opacity-90"
                  }`}
                  title={connected ? t("social.tDisconnectHint", { name: platformName }) : pendingConn ? t("social.tPending", { name: platformName }) : t("social.tConnect", { name: platformName })}
                >
                  {/* أيقونة المنصة (باهتة إذا لم تتصل) */}
                  <span
                    className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-sm transition-transform duration-200 group-hover:scale-105 ${
                      connected || pendingConn ? "" : "opacity-60 grayscale group-hover:opacity-100 group-hover:grayscale-0"
                    }`}
                    style={{ background: `linear-gradient(135deg, ${ui.from}, ${ui.to})` }}
                  >
                    <Icon className="h-5 w-5" style={id === "snapchat" ? { color: "#1d1d1f" } : undefined} />
                    {/* شارة حالة صغيرة على الأيقونة */}
                    {busy ? (
                      <span className="absolute -top-1.5 -left-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-muted shadow">
                        <Loader2 className="h-3 w-3 animate-spin text-primary" />
                      </span>
                    ) : connected ? (
                      <span className="absolute -top-1.5 -left-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow">
                        <Check className="h-3 w-3" />
                      </span>
                    ) : pendingConn ? (
                      <span className="absolute -top-1.5 -left-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-white shadow">
                        <Clock className="h-3 w-3" />
                      </span>
                    ) : !eligible ? (
                      <span className="absolute -top-1.5 -left-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-muted text-muted-foreground shadow">
                        <Lock className="h-2.5 w-2.5" />
                      </span>
                    ) : (
                      <span className="absolute -top-1.5 -left-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white shadow">
                        <Plus className="h-3 w-3" />
                      </span>
                    )}
                  </span>

                  {/* الاسم + الحالة النصية */}
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12px] font-semibold text-secondary">{platformName}</span>
                    <span
                      className={`block truncate text-[10px] font-medium leading-tight ${
                        connected
                          ? "text-emerald-600"
                          : pendingConn
                            ? "text-amber-600"
                            : !eligible
                              ? "text-muted-foreground"
                              : "text-primary"
                      }`}
                    >
                      {statusText}
                    </span>
                  </span>

                  {/* أيقونة إجراء على اليسار: فصل (X) للمتصل، أو سهم ربط */}
                  {!busy && (connected || pendingConn) ? (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-border bg-muted text-muted-foreground transition-colors group-hover:border-red-300 group-hover:text-red-500">
                      <X className="h-3 w-3" />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          {!eligible && (
            <p className="mt-3 text-center text-[11px] text-muted-foreground">
              {t("social.eligibleNote")}{" "}
              <button onClick={() => navigate("/app/subscription")} className="font-semibold text-primary underline-offset-2 hover:underline">
                {t("social.subscribeNow")}
              </button>
            </p>
          )}
        </>
      )}

      {/* بوابة الاشتراك */}
      <Dialog open={paywallOpen} onOpenChange={setPaywallOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-primary">
              <Crown className="h-6 w-6" />
            </div>
            <DialogTitle className="text-center font-display">{t("social.paywallTitle")}</DialogTitle>
            <DialogDescription className="text-center leading-relaxed">
              {t("social.connectDesc")}
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1 bg-card" onClick={() => setPaywallOpen(false)}>
              {t("social.later")}
            </Button>
            <Button className="flex-1" onClick={() => navigate("/app/subscription")}>
              <Crown className="ml-1.5 h-4 w-4" />
              {t("social.viewPlans")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
