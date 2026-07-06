import { useEffect, useMemo, useRef, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { formatDateTimeSafe } from "@/lib/format";
import { Streamdown } from "streamdown";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  Loader2,
  Trash2,
  Eye,
  Copy,
  Check,
  Download,
  ImageOff,
  Layers,
  Sparkles,
  Wand2,
  RefreshCw,
} from "lucide-react";
import { saveOrShareImage } from "@/lib/saveImage";
import { modeLabelT, typeLabelT, platLabelT } from "@/lib/catalog";
import { useLocation } from "wouter";
import { toast } from "sonner";
import SocialStrip from "@/components/SocialStrip";
import PublishPanel from "@/components/PublishPanel";
import { useT } from "@/contexts/I18nContext";
import { getDeviceFingerprint } from "@/lib/deviceFingerprint";
import { SmartImage } from "@/components/SmartImage";
import {
  FaInstagram,
  FaTiktok,
  FaXTwitter,
  FaFacebookF,
  FaSnapchat,
  FaLinkedinIn,
} from "react-icons/fa6";
import { CheckCircle2, Clock, UploadCloud, CircleDashed } from "lucide-react";
import { cn } from "@/lib/utils";

// ===== حالة النشر المشتقّة (تأتي من الخادم) =====
type PublishState = "published" | "scheduled" | "queued" | "unpublished";

// وصف مرئي لكل حالة نشر — لون النقطة، خلفية الشارة، والأيقونة.
const STATE_UI: Record<
  PublishState,
  { dot: string; badge: string; Icon: typeof CheckCircle2; labelKey: string }
> = {
  published: {
    dot: "bg-emerald-500",
    badge: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/30",
    Icon: CheckCircle2,
    labelKey: "studio.badge.published",
  },
  scheduled: {
    dot: "bg-amber-500",
    badge: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:ring-amber-500/30",
    Icon: Clock,
    labelKey: "studio.badge.scheduled",
  },
  queued: {
    dot: "bg-sky-500",
    badge: "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200 dark:bg-sky-500/15 dark:text-sky-400 dark:ring-sky-500/30",
    Icon: UploadCloud,
    labelKey: "studio.badge.queued",
  },
  unpublished: {
    dot: "bg-slate-400",
    badge: "bg-slate-50 text-slate-600 ring-1 ring-inset ring-slate-200 dark:bg-slate-500/15 dark:text-slate-400 dark:ring-slate-500/30",
    Icon: CircleDashed,
    labelKey: "studio.badge.unpublished",
  },
};

// فلتر المنصات بقياساتها — يطابق معرّف منصة التوليد (item.platform) مثل ig_story / ig_post.
// مطابق لقائمة kStudioPlatFilters في تطبيق Flutter لإبقاء المنطق موحّداً.
export type GenPlatform =
  | "ig_story"
  | "ig_post"
  | "ig_reels"
  | "tiktok"
  | "twitter"
  | "facebook"
  | "snapchat"
  | "linkedin";
export const PLATFORM_FILTERS: { id: GenPlatform; Icon: typeof FaInstagram; color: string }[] = [
  { id: "ig_story", Icon: FaInstagram, color: "#d62976" },
  { id: "ig_post", Icon: FaInstagram, color: "#d62976" },
  { id: "ig_reels", Icon: FaInstagram, color: "#d62976" },
  { id: "tiktok", Icon: FaTiktok, color: "#010101" },
  { id: "twitter", Icon: FaXTwitter, color: "#1d1d1f" },
  { id: "facebook", Icon: FaFacebookF, color: "#1877F2" },
  { id: "snapchat", Icon: FaSnapchat, color: "#b8a900" },
  { id: "linkedin", Icon: FaLinkedinIn, color: "#0A66C2" },
];

// شارة حالة النشر على البطاقة (تعلو الصورة)
function StatusBadge({
  state,
  scheduledFor,
  t,
}: {
  state: PublishState;
  scheduledFor: number | null;
  t: (k: string, v?: Record<string, string | number>) => string;
}) {
  const ui = STATE_UI[state];
  const Icon = ui.Icon;
  const label =
    state === "scheduled" && scheduledFor
      ? t("studio.badge.scheduledAt", { time: formatDateTimeSafe(new Date(scheduledFor)) })
      : t(ui.labelKey);
  return (
    <span
      className={cn(
        "pointer-events-none inline-flex max-w-[calc(100%-1rem)] items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shadow-sm backdrop-blur",
        ui.badge,
      )}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span className="truncate">{label}</span>
    </span>
  );
}

// شكل شريحة الكاروسيل/الإعلان كما تصل مخزّنة (JSON)
type SlideLite = { index: number; role?: string; angle?: string; status: string; url?: string | null };

function parseSlides(raw: unknown): SlideLite[] {
  if (!raw || typeof raw !== "string") return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .map((s) => ({
        index: Number(s.index ?? 0),
        role: typeof s.role === "string" ? s.role : undefined,
        angle: typeof s.angle === "string" ? s.angle : undefined,
        status: String(s.status ?? "pending"),
        url: s.url ?? null,
      }))
      .sort((a, b) => a.index - b.index);
  } catch {
    return [];
  }
}

// مؤشر نقاط متحركة لطيف يدل على أن التوليد جارٍ (بلا أرقام زمنية)
function DotsLoader() {
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden="true">
      <span className="h-1 w-1 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]" />
      <span className="h-1 w-1 animate-bounce rounded-full bg-primary [animation-delay:-0.15s]" />
      <span className="h-1 w-1 animate-bounce rounded-full bg-primary" />
    </span>
  );
}

export default function Studio() {
  const t = useT();
  const utils = trpc.useUtils();
  // خطوات تقديرية تتغير مع مرور الوقت
  const progressStage = (since: number): string => {
    const sec = (Date.now() - since) / 1000;
    if (sec < 12) return t("studio.prep");
    if (sec < 45) return t("studio.drawing");
    return t("studio.finishing");
  };
  const [, navigate] = useLocation();
  const {
    data: pages,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = trpc.content.list.useInfiniteQuery(
    {},
    { getNextPageParam: (last) => last.nextCursor ?? undefined },
  );
  const items = useMemo(() => pages?.pages.flatMap((p) => p.items) ?? [], [pages]);

  // ===== حالة الفلاتر (المنصات بقياساتها فقط) =====
  const [platformFilter, setPlatformFilter] = useState<Set<GenPlatform>>(() => new Set());

  const togglePlatform = (id: GenPlatform) => {
    setPlatformFilter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // حالة النشر لعنصر (مع تراجع آمن للسجلات القديمة).
  const stateOf = (i: (typeof items)[number]): PublishState =>
    ((i as { publishState?: PublishState }).publishState ?? "unpublished");

  // الاستوديو = التصاميم غير المنشورة فقط (لم تُنشر ولم تُجدول)
  // + عناصر التوليد الجارية (pending). بمجرد النشر/الجدولة ينتقل التصميم
  // إلى صفحة «المنشورات والجدولة» ويبقى في «الأرشيف» لإعادة الاستخدام.
  const baseItems = useMemo(
    () => items.filter((i) => i.status === "pending" || stateOf(i) === "unpublished"),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items],
  );

  // عدّاد العناصر (غير عناصر التوليد) لمنصة-بقياس معيّنة داخل baseItems.
  const platformCount = (id: GenPlatform): number => {
    let n = 0;
    for (const i of baseItems) {
      if (i.status === "pending") continue;
      if (i.platform === id) n++;
    }
    return n;
  };

  // العناصر المعروضة بعد تطبيق فلتر المنصة-بقياس.
  const filterActive = platformFilter.size > 0;
  const visibleItems = useMemo(() => {
    if (!filterActive) return baseItems;
    return baseItems.filter((i) => {
      if (i.status === "pending") return false;
      return platformFilter.has(i.platform as GenPlatform);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseItems, platformFilter, filterActive]);

  const [viewId, setViewId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);

  // تفضيل الإشعار (لإطلاق إشعار المتصفح عند الاكتمال)

  async function downloadImage(url: string, name: string) {
    try {
      setDownloading(url);
      const how = await saveOrShareImage(url, name);
      if (how === "downloaded") toast.success(t("design.saved"));
      else if (how === "opened") toast.message(t("design.longPressSave"));
    } catch {
      window.open(url, "_blank");
      toast.message(t("design.longPressSave"));
    } finally {
      setDownloading(null);
    }
  }

  const pollMutation = trpc.content.pollStatus.useMutation();

  // إعادة التوليد المباشر (بدل الرجوع للمولّد): يعيد الإرسال بنفس الوصفة المخزّنة
  // وينشئ تصميماً جديداً pending يبدأ الاستطلاع تلقائياً. نعطّل الزر أثناء التنفيذ لمنع التكرار.
  const [regeneratingId, setRegeneratingId] = useState<number | null>(null);
  const regenerateMutation = trpc.content.regenerate.useMutation({
    onSuccess: () => {
      utils.content.list.invalidate();
      utils.content.eligibility.invalidate();
      utils.account.status.invalidate();
      toast.success(t("gen.toast.started"));
    },
    onError: (err) => {
      toast.error(err.message || t("gen.toast.genFail"));
    },
    onSettled: () => {
      setRegeneratingId(null);
    },
  });

  const handleRegenerate = (id: number) => {
    if (regenerateMutation.isPending) return;
    setRegeneratingId(id);
    regenerateMutation.mutate({ id, fingerprint: getDeviceFingerprint() });
  };

  // مؤقّت خفيف يعيد الرندر كل 5 ثوانٍ أثناء وجود عنصر معلّق، ليتقدّم نصّ المرحلة (تجهيز ← رسم ← لمسات).
  const [, setStageTick] = useState(0);

  // تتبّع المعرّفات التي كانت pending سابقاً لإطلاق إشعار عند انتقالها لـ done
  // ملاحظة: إشعار الاكتمال أصبح يُرسَل خادمياً عبر Web Push (المهمة الدورية)
  // فيصل للجهاز حتى لو كان الموقع مغلقاً — لا حاجة لإشعار داخل الصفحة هنا.

  const hasPending = items.some((i) => i.status === "pending");
  useEffect(() => {
    if (!hasPending) return;
    const id = setInterval(() => setStageTick((n) => n + 1), 5000);
    return () => clearInterval(id);
  }, [hasPending]);

  // استطلاع تلقائي لأي عناصر pending حتى تكتمل أو تفشل (يستأنف عند فتح الصفحة).
  // جوهري: نعتمد على مفتاح مستقر (سلسلة معرّفات pending) بدل كائن items المتغيّر
  // مرجعياً كل رندر — وإلا أُعيد تركيب الـ effect قبل أن يطلق أول مؤقّت فلا يكتمل
  // الاستطلاع إلا حين تستقر الصفحة. كما نقرأ المعلّقات حيّاً من ref داخل كل دورة.
  const pollingRef = useRef(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  // مفتاح مستقر: معرّفات العناصر المعلّقة مرتّبة كنص. لا يتغيّر إلا عند تغيّر
  // مجموعة المعلّقات فعلاً (إضافة/اكتمال/فشل) — لا مع كل إعادة رندر.
  const pendingKey = items
    .filter((i) => i.status === "pending")
    .map((i) => i.id)
    .sort((a, b) => a - b)
    .join(",");

  useEffect(() => {
    if (pendingKey.length === 0) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    const tick = async () => {
      if (cancelled) return;
      if (pollingRef.current) {
        timer = setTimeout(tick, 4000);
        return;
      }
      pollingRef.current = true;
      let anyChanged = false;
      try {
        // اقرأ المعلّقات حيّاً من أحدث items (لا لقطة قديمة مجمّدة).
        const pendingIds = itemsRef.current
          .filter((i) => i.status === "pending")
          .map((i) => i.id);
        for (const id of pendingIds) {
          if (cancelled) break;
          try {
            const res = await pollMutation.mutateAsync({ id });
            if (res.status === "done" || res.status === "failed") anyChanged = true;
          } catch {
            /* خطأ عابر */
          }
        }
      } finally {
        pollingRef.current = false;
      }
      if (cancelled) return;
      if (anyChanged) utils.content.list.invalidate();
      timer = setTimeout(tick, 4000);
    };

    // أول استطلاع شبه فوري (لا انتظار 4s) حتى يكتمل التوليد تلقائياً بمجرّد بدئه.
    timer = setTimeout(tick, 250);

    // استئناف فوري عند عودة الصفحة للواجهة (iOS يجمّد المؤقتات في الخلفية).
    const onResume = () => {
      if (document.visibilityState === "visible" && !cancelled) {
        clearTimeout(timer);
        timer = setTimeout(tick, 200);
      }
    };
    document.addEventListener("visibilitychange", onResume);
    window.addEventListener("focus", onResume);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onResume);
      window.removeEventListener("focus", onResume);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingKey]);

  const deleteMutation = trpc.content.delete.useMutation({
    onMutate: async ({ id }) => {
      await utils.content.list.cancel();
      const prev = utils.content.list.getInfiniteData({});
      utils.content.list.setInfiniteData({}, (old) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((p) => ({ ...p, items: p.items.filter((i) => i.id !== id) })),
        };
      });
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) utils.content.list.setInfiniteData({}, ctx.prev);
      toast.error(t("design.deleteFailed"));
    },
    onSettled: () => utils.content.list.invalidate(),
    onSuccess: () => toast.success(t("design.deleted")),
  });

  const viewing = items?.find((i) => i.id === viewId);
  const pendingCount = (items ?? []).filter((i) => i.status === "pending").length;

  return (
    <div className="mx-auto max-w-5xl">
      {/* الترويسة */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-secondary">{t("studio.title")}</h1>
            <p className="text-sm text-muted-foreground">
              {pendingCount > 0
                ? t("studio.busy", { count: pendingCount, unit: pendingCount === 1 ? t("studio.designOne") : t("studio.designMany") })
                : t("studio.idle")}
            </p>
          </div>
        </div>
        <Button className="press-scale" onClick={() => navigate("/app")}>
          <Wand2 className="ml-1.5 h-4 w-4" />
          {t("studio.newGen")}
        </Button>
      </div>

      {/* شريط المنصات + الإشعار */}
      <SocialStrip />

      {/* شريط فلتر المنصات بقياساتها (لا يظهر إلا عند وجود تصاميم غير منشورة) */}
      {!isLoading && baseItems.some((i) => i.status !== "pending") && (
        <div className="mb-5 rounded-2xl border border-border bg-card/80 p-3 soft-shadow backdrop-blur">
          <div className="flex items-center gap-2">
            <span className="hidden shrink-0 text-xs font-semibold text-muted-foreground sm:inline">
              {t("studio.filter.platform")}
            </span>
            <div className="-mx-1 flex flex-1 items-center gap-1.5 overflow-x-auto px-1 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {PLATFORM_FILTERS.filter((p) => platformCount(p.id) > 0).map((p) => {
                const active = platformFilter.has(p.id);
                const Icon = p.Icon;
                const count = platformCount(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => togglePlatform(p.id)}
                    aria-pressed={active}
                    className={cn(
                      "press-scale flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-150",
                      active
                        ? "border-transparent text-white shadow-sm"
                        : "border-border bg-card text-secondary hover:border-secondary/40",
                    )}
                    style={active ? { backgroundColor: p.color } : undefined}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t(`plat.${p.id}` as string)}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 text-[10px] font-bold tabular-nums",
                        active ? "bg-white/20 text-white" : "bg-muted text-muted-foreground",
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
              {filterActive && (
                <button
                  type="button"
                  onClick={() => setPlatformFilter(new Set())}
                  className="press-scale mr-1 shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium text-muted-foreground underline-offset-2 hover:text-secondary hover:underline"
                >
                  {t("studio.filter.clear")}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* شبكة المنشورات */}
      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : !items || items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <Sparkles className="h-6 w-6" />
          </div>
          <p className="mb-4 text-sm text-muted-foreground">{t("studio.empty")}</p>
          <Button className="press-scale" onClick={() => navigate("/app")}>
            <Wand2 className="ml-1.5 h-4 w-4" />
            {t("studio.startGen")}
          </Button>
        </div>
      ) : baseItems.length === 0 ? (
        // كل التصاميم نُشرت أو جُدولت — لا يوجد غير منشور في الاستوديو
        <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="mb-1 text-sm font-semibold text-secondary">{t("studio.allClear")}</p>
          <p className="mb-4 text-xs text-muted-foreground">{t("studio.allClearHint")}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button className="press-scale" onClick={() => navigate("/app")}>
              <Wand2 className="ml-1.5 h-4 w-4" />
              {t("studio.startGen")}
            </Button>
            <Button variant="outline" className="press-scale bg-card" onClick={() => navigate("/app/posts")}>
              {t("studio.goPosts")}
            </Button>
            <Button variant="outline" className="press-scale bg-card" onClick={() => navigate("/app/history")}>
              {t("studio.goArchive")}
            </Button>
          </div>
        </div>
      ) : visibleItems.length === 0 ? (
        // لا توجد عناصر تطابق فلتر المنصة الحالي
        <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <CircleDashed className="h-6 w-6" />
          </div>
          <p className="mb-4 text-sm text-muted-foreground">{t("studio.filter.empty")}</p>
          <Button
            variant="outline"
            className="press-scale bg-card"
            onClick={() => setPlatformFilter(new Set())}
          >
            {t("studio.filter.clear")}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => {
            const isMultiType = item.type === "carousel";
            const slides = isMultiType ? parseSlides(item.carouselSlides) : [];
            const slideUrls = slides.filter((s) => s.url).map((s) => s.url as string);
            const isMultiOutput = isMultiType && (slides.length > 0 || (item.slideCount ?? 0) > 0);
            const multiLabel = t("design.slides");
            const since = new Date(item.createdAt).getTime();

            return (
              <div
                key={item.id}
                className="hover-lift flex flex-col rounded-2xl border border-border bg-card p-4 soft-shadow"
              >
                {item.status === "pending" ? (
                  // بطاقة قيد التوليد: مؤشر حالة تقدّم نصّي (بلا أرقام) + حلقة نابضة
                  <div className="mb-3 flex aspect-square w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-xl border border-border bg-gradient-to-br from-accent/40 to-muted/40">
                    <div className="relative flex h-14 w-14 items-center justify-center">
                      <span className="absolute inset-0 animate-ping rounded-full bg-primary/20" />
                      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-card shadow-sm">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      </span>
                    </div>
                    <div className="text-center">
                      <p className="flex items-center justify-center gap-1.5 text-sm font-semibold text-secondary">
                        <Sparkles className="h-3.5 w-3.5 text-primary" />
                        <span>{t("studio.generating")}</span>
                        <DotsLoader />
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">{progressStage(since)}</p>
                    </div>
                  </div>
                ) : isMultiOutput && slideUrls.length > 0 ? (
                  <div className="relative mb-3">
                    <span className="absolute left-2 top-2 z-10">
                      <StatusBadge state={stateOf(item)} scheduledFor={(item as { scheduledFor?: number | null }).scheduledFor ?? null} t={t} />
                    </span>
                    <span className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white">
                      <Layers className="h-3 w-3" /> {slideUrls.length} {multiLabel}
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {slides.filter((s) => s.url).map((s, i) => (
                        <div key={i} className="relative aspect-square overflow-hidden rounded-lg border border-border bg-muted/40">
                          <SmartImage src={s.url as string} alt={`${multiLabel} ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="relative mb-3 flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/40">
                    {item.status === "done" && (
                      <span className="absolute left-2 top-2 z-10">
                        <StatusBadge state={stateOf(item)} scheduledFor={(item as { scheduledFor?: number | null }).scheduledFor ?? null} t={t} />
                      </span>
                    )}
                    {item.resultImageUrl ? (
                      <SmartImage src={item.resultImageUrl} alt={item.idea} loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <ImageOff className="h-6 w-6" />
                        <span className="text-xs">{item.status === "failed" ? t("design.genFailed") : t("design.noImage")}</span>
                        {item.status === "failed" && (
                          <button
                            type="button"
                            disabled={regeneratingId === item.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRegenerate(item.id);
                            }}
                            className="press-scale mt-1 flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-medium text-primary-foreground disabled:opacity-60"
                          >
                            {regeneratingId === item.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <RefreshCw className="h-3 w-3" />
                            )}
                            {t("history.retry")}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="mb-2 flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-primary">{modeLabelT(t, item.mode)}</span>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-secondary">{typeLabelT(t, item.type)}</span>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-secondary">{platLabelT(t, item.platform)}</span>
                </div>
                <p className="line-clamp-2 flex-1 text-sm font-medium text-secondary">{item.idea}</p>
                <p className="mt-1.5 text-[11px] text-muted-foreground">{formatDateTimeSafe(item.createdAt)}</p>

                <div className="mt-3 flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="press-scale flex-1 bg-card"
                    disabled={item.status === "pending"}
                    onClick={() => { setViewId(item.id); setCopied(false); }}
                  >
                    <Eye className="ml-1.5 h-4 w-4" />
                    {item.status === "pending" ? t("studio.pending") : t("design.view")}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="press-scale bg-card text-destructive hover:text-destructive"
                    onClick={() => setDeleteId(item.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {hasNextPage && (
        <div className="mt-8 flex justify-center">
          <Button variant="outline" className="press-scale bg-card" disabled={isFetchingNextPage} onClick={() => fetchNextPage()}>
            {isFetchingNextPage ? <Loader2 className="ml-1.5 h-4 w-4 animate-spin" /> : null}
            {t("design.loadMore")}
          </Button>
        </div>
      )}

      {/* نافذة العرض */}
      <Dialog open={viewId !== null} onOpenChange={(o) => !o && setViewId(null)}>
        <DialogContent className="max-h-[80vh] max-w-2xl overflow-auto">
          <DialogHeader>
            <DialogTitle className="text-right font-display">{viewing && modeLabelT(t, viewing.mode)}</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div>
              <p className="mb-4 rounded-lg bg-muted/50 p-3 text-sm text-secondary">{viewing.idea}</p>
              {(() => {
                const isMultiType = viewing.type === "carousel";
                const slideItems = isMultiType ? parseSlides(viewing.carouselSlides).filter((s) => s.url) : [];
                return slideItems.length > 0;
              })() ? (
                <div className="mb-4">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-secondary">
                    <Layers className="h-4 w-4 text-primary" />
                    {parseSlides(viewing.carouselSlides).filter((s) => s.url).length}{" "}
                    {t("design.slidesSameIdentity")}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {parseSlides(viewing.carouselSlides).filter((s) => s.url).map((s, i) => {
                      const badge = `${i + 1}`;
                      return (
                        <div key={i} className="group relative overflow-hidden rounded-xl border border-border bg-muted/40">
                          <SmartImage src={s.url as string} alt={t("design.slideN", { n: i + 1 })} loading="eager" className="w-full object-contain" />
                          <span className="absolute right-2 top-2 rounded-md bg-black/55 px-2 py-0.5 text-[10px] font-bold text-white">{badge}</span>
                          <button
                            type="button"
                            onClick={() => downloadImage(s.url as string, `slide-${i + 1}.png`)}
                            disabled={downloading === s.url}
                            className="press-scale absolute bottom-2 left-2 flex items-center gap-1 rounded-md bg-background/90 px-2 py-1 text-[11px] font-medium text-secondary shadow-sm"
                          >
                            {downloading === s.url ? <Loader2 className="h-3 w-3 animate-spin" /> : <Download className="h-3 w-3" />} {t("design.download")}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : viewing.resultImageUrl ? (
                <div className="mb-4">
                  <div className="overflow-hidden rounded-xl border border-border bg-muted/40">
                    <SmartImage src={viewing.resultImageUrl} alt={viewing.idea} loading="eager" className="mx-auto max-h-[75vh] w-full object-contain" />
                  </div>
                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() => downloadImage(viewing.resultImageUrl as string, "design.png")}
                      disabled={downloading === viewing.resultImageUrl}
                      className="press-scale flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      {downloading === viewing.resultImageUrl ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                      {t("design.downloadImage")}
                    </button>
                  </div>
                </div>
              ) : null}
              {viewing.result ? (
                <>
                  <div className="mb-3 flex justify-end">
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(viewing.result!);
                        setCopied(true);
                        toast.success(t("design.copied"));
                        setTimeout(() => setCopied(false), 1500);
                      }}
                      className="press-scale flex items-center gap-1 rounded-lg bg-muted px-3 py-1.5 text-xs font-medium text-secondary"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {t("design.copyContent")}
                    </button>
                  </div>
                  <div className="prose-content text-sm leading-relaxed text-secondary">
                    <Streamdown>{viewing.result}</Streamdown>
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">{t("studio.noTextOutput")}</p>
              )}
              {viewing.resultImageUrl && viewing.status === "done" && (
                <PublishPanel contentId={viewing.id} defaultCaption={viewing.result ?? ""} generationPlatform={viewing.platform} contentType={viewing.type} />
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* تأكيد الحذف */}
      <AlertDialog open={deleteId !== null} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-right">{t("design.deleteTitleDesign")}</AlertDialogTitle>
            <AlertDialogDescription className="text-right">{t("design.deleteIrreversible")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (deleteId !== null) deleteMutation.mutate({ id: deleteId });
                setDeleteId(null);
              }}
            >
              {t("design.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
