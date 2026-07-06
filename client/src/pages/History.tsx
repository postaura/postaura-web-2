import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { retryFromContent } from "@/lib/retryRecipe";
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
import { History as HistoryIcon, Loader2, Trash2, Eye, Copy, Check, Download, ImageOff, Layers, Globe, Lock, RefreshCw, Sparkles } from "lucide-react";
import { saveOrShareImage } from "@/lib/saveImage";
import { modeLabelT, typeLabelT, platLabelT } from "@/lib/catalog";
import { Switch } from "@/components/ui/switch";
import PublishPanel from "@/components/PublishPanel";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import { useT } from "@/contexts/I18nContext";
import { SmartImage } from "@/components/SmartImage";
import type { TKey } from "@/lib/i18n/translations";
import { PLATFORM_FILTERS, type GenPlatform } from "@/pages/Studio";
import { cn } from "@/lib/utils";

// خرائط دور الشريحة إلى مفاتيح الترجمة
const ROLE_KEY: Record<string, TKey> = {
  hook: "slide.cover",
  core: "slide.value",
  cta: "slide.cta",
};

// شكل شريحة الكاروسيل كما تصل مخزّنة في السجل (JSON)
type SlideLite = { index: number; role?: string; angle?: string; status: string; url?: string | null };

// تحليل آمن لحقل carouselSlides (قد يكون null أو نص JSON) مع ترتيب حسب الفهرس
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

// نقاط متحرّكة صغيرة بجانب نصّ التوليد
function DotsLoader() {
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden="true">
      <span className="h-1 w-1 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]" />
      <span className="h-1 w-1 animate-bounce rounded-full bg-primary [animation-delay:-0.15s]" />
      <span className="h-1 w-1 animate-bounce rounded-full bg-primary" />
    </span>
  );
}

export default function History() {
  const t = useT();
  // خطوات تقديرية لمرحلة التوليد (بلا أرقام)
  const progressStage = (since: number): string => {
    const sec = (Date.now() - since) / 1000;
    if (sec < 12) return t("studio.prep");
    if (sec < 45) return t("studio.drawing");
    return t("studio.finishing");
  };
  const utils = trpc.useUtils();
  const [, navigate] = useLocation();
  // تسمية دور الشريحة (مترجمة)
  const slideRoleLabel = (role?: string): string => (role && ROLE_KEY[role] ? t(ROLE_KEY[role]) : "");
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
  // تسطيح صفحات التحميل التدريجي في قائمة واحدة.
  const items = pages?.pages.flatMap((p) => p.items);
  const { user } = useAuth();

  // فلتر المنصات بقياساتها (مبني على معرّف منصة التوليد) — مطابق للاستوديو.
  const [platformFilter, setPlatformFilter] = useState<Set<GenPlatform>>(() => new Set());
  const togglePlatform = (id: GenPlatform) => {
    setPlatformFilter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const allItems = items ?? [];
  const platformCount = (id: GenPlatform): number => {
    let n = 0;
    for (const i of allItems) {
      if (i.status === "pending") continue;
      if (i.platform === id) n++;
    }
    return n;
  };
  const platformFilterActive = platformFilter.size > 0;
  const visibleItems = !platformFilterActive
    ? allItems
    : allItems.filter((i) => i.status !== "pending" && platformFilter.has(i.platform as GenPlatform));

  const [viewId, setViewId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);

  // حفظ/مشاركة الصورة بأعلى جودة — على الجوال يفتح ورقة المشاركة (حفظ مباشر للاستوديو)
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

  // حالة نافذة النشر
  const [publishId, setPublishId] = useState<number | null>(null);
  const [showCreator, setShowCreator] = useState(false);
  const [creatorName, setCreatorName] = useState("");

  const publishMutation = trpc.content.publish.useMutation({
    onSuccess: () => {
      toast.success(t("history.published"));
      utils.content.list.invalidate();
    },
    onError: (e) => toast.error(e.message || t("history.publishFailed")),
  });

  const unpublishMutation = trpc.content.unpublish.useMutation({
    onSuccess: () => {
      toast.success(t("history.unpublished"));
      utils.content.list.invalidate();
    },
    onError: () => toast.error(t("history.unpublishFailed")),
  });

  const pollMutation = trpc.content.pollStatus.useMutation();

  // مؤقّت خفيف يعيد الرندر كل 5 ثوانٍ أثناء وجود عنصر معلّق ليتقدّم نصّ المرحلة.
  const [, setStageTick] = useState(0);
  const hasPending = (items ?? []).some((i) => i.status === "pending");
  useEffect(() => {
    if (!hasPending) return;
    const id = setInterval(() => setStageTick((n) => n + 1), 5000);
    return () => clearInterval(id);
  }, [hasPending]);

  // استطلاع تلقائي لأي عناصر لا تزال pending حتى تكتمل أو تفشل.
  const pollingRef = useRef(false);
  useEffect(() => {
    const pendingIds = (items ?? []).filter((i) => i.status === "pending").map((i) => i.id);
    if (pendingIds.length === 0) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    const tick = async () => {
      if (pollingRef.current) {
        timer = setTimeout(tick, 4000);
        return;
      }
      pollingRef.current = true;
      let anyChanged = false;
      try {
        for (const id of pendingIds) {
          if (cancelled) break;
          try {
            const res = await pollMutation.mutateAsync({ id });
            if (res.status === "done" || res.status === "failed") anyChanged = true;
          } catch {
            // خطأ عابر — تجاهل واستمر
          }
        }
      } finally {
        pollingRef.current = false;
      }
      if (cancelled) return;
      if (anyChanged) utils.content.list.invalidate();
      timer = setTimeout(tick, 4000);
    };

    timer = setTimeout(tick, 4000);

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
  }, [items]);

  const deleteMutation = trpc.content.delete.useMutation({
    onMutate: async ({ id }) => {
      await utils.content.list.cancel();
      const prev = utils.content.list.getInfiniteData({});
      utils.content.list.setInfiniteData({}, (old) => {
        if (!old) return old;
        return {
          ...old,
          pages: old.pages.map((p) => ({
            ...p,
            items: p.items.filter((i) => i.id !== id),
          })),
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

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
          <HistoryIcon className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-extrabold text-secondary">{t("history.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("history.subtitle")}</p>
        </div>
      </div>

      {/* شريط فلتر المنصات بقياساتها */}
      {!isLoading && allItems.some((i) => i.status !== "pending") && (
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
              {platformFilterActive && (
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

      {!items || items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <HistoryIcon className="h-6 w-6" />
          </div>
          <p className="text-sm text-muted-foreground">{t("history.empty")}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {visibleItems.map((item) => (
            <div
              key={item.id}
              className="hover-lift flex flex-col rounded-2xl border border-border bg-card p-5 soft-shadow"
            >
              {/* صورة التصميم الناتجة — للكاروسيل نعرض كل الشرائح */}
              {(() => {
                const isMultiType = item.type === "carousel";
                const slides = isMultiType ? parseSlides(item.carouselSlides) : [];
                const slideUrls = slides.filter((s) => s.url).map((s) => s.url as string);
                const isMultiOutput = isMultiType && (slides.length > 0 || (item.slideCount ?? 0) > 0);
                const multiLabel = t("design.slides");

                if (item.status === "pending") {
                  const since = new Date(item.createdAt).getTime();
                  return (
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
                  );
                }

                if (isMultiOutput && slideUrls.length > 0) {
                  return (
                    <div className="relative mb-3">
                      <span className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white">
                        <Layers className="h-3 w-3" /> {slideUrls.length} {multiLabel}
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {slides.filter((s) => s.url).map((s, i) => (
                          <div
                            key={i}
                            className="relative aspect-square overflow-hidden rounded-lg border border-border bg-muted/40"
                          >
                            <SmartImage src={s.url as string} alt={`${multiLabel} ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
                            <span className="absolute bottom-1 left-1 rounded bg-black/55 px-1.5 text-[9px] font-bold text-white">
                              {i + 1}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="mb-3 flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/40">
                    {item.resultImageUrl ? (
                      <SmartImage
                        src={item.resultImageUrl}
                        alt={item.idea}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <ImageOff className="h-6 w-6" />
                        <span className="text-xs">{item.status === "failed" ? t("design.genFailed") : t("design.noImage")}</span>
                        {item.status === "failed" && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              retryFromContent(
                                { idea: item.idea, type: item.type, mode: item.mode, platform: item.platform },
                                navigate,
                              );
                            }}
                            className="press-scale mt-1 flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-medium text-primary-foreground"
                          >
                            <RefreshCw className="h-3 w-3" />
                            {t("history.retry")}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
              <div className="mb-3 flex flex-wrap gap-2">
                <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-primary">
                  {modeLabelT(t, item.mode)}
                </span>
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-secondary">
                  {typeLabelT(t, item.type)}
                </span>
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-secondary">
                  {platLabelT(t, item.platform)}
                </span>
              </div>
              <p className="line-clamp-2 flex-1 text-sm font-medium text-secondary">{item.idea}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                {formatDateTimeSafe(item.createdAt)}
              </p>
              <div className="mt-4 flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="press-scale flex-1 bg-card"
                  onClick={() => {
                    setViewId(item.id);
                    setCopied(false);
                  }}
                >
                  <Eye className="ml-1.5 h-4 w-4" />
                  {t("design.view")}
                </Button>
                {item.status === "done" && (
                  (item as { isPublic?: number }).isPublic ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="press-scale bg-card text-primary hover:text-primary"
                      title={t("history.unpublish")}
                      disabled={unpublishMutation.isPending}
                      onClick={() => unpublishMutation.mutate({ id: item.id })}
                    >
                      <Globe className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="press-scale bg-card"
                      title={t("history.publishToGallery")}
                      onClick={() => {
                        setPublishId(item.id);
                        setShowCreator(false);
                        setCreatorName(user?.name ?? "");
                      }}
                    >
                      <Lock className="h-4 w-4" />
                    </Button>
                  )
                )}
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
          ))}
        </div>
      )}

      {hasNextPage && (
        <div className="mt-8 flex justify-center">
          <Button
            variant="outline"
            className="press-scale bg-card"
            disabled={isFetchingNextPage}
            onClick={() => fetchNextPage()}
          >
            {isFetchingNextPage ? (
              <Loader2 className="ml-1.5 h-4 w-4 animate-spin" />
            ) : null}
            {t("design.loadMore")}
          </Button>
        </div>
      )}

      {/* View dialog */}
      <Dialog open={viewId !== null} onOpenChange={(o) => !o && setViewId(null)}>
        <DialogContent className="max-h-[80vh] max-w-2xl overflow-auto">
          <DialogHeader>
            <DialogTitle className="text-right font-display">
              {viewing && modeLabelT(t, viewing.mode)}
            </DialogTitle>
          </DialogHeader>
          {viewing && (
            <div>
              <p className="mb-4 rounded-lg bg-muted/50 p-3 text-sm text-secondary">{viewing.idea}</p>
              {/* صورة التصميم الناتجة — للكاروسيل نعرض كل الشرائح */}
              {(() => {
                const isMultiType = viewing.type === "carousel";
                const slides = isMultiType ? parseSlides(viewing.carouselSlides) : [];
                const slideItems = slides.filter((s) => s.url);
                return slideItems.length > 0;
              })() ? (
                <div className="mb-4">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-secondary">
                    <Layers className="h-4 w-4 text-primary" />
                    {parseSlides(viewing.carouselSlides).filter((s) => s.url).length}{" "}
                    {t("design.slidesSameIdentity")}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {parseSlides(viewing.carouselSlides)
                      .filter((s) => s.url)
                      .map((s, i) => {
                        const badge = `${i + 1}${slideRoleLabel(s.role) ? ` · ${slideRoleLabel(s.role)}` : ""}`;
                        return (
                        <div key={i} className="group relative overflow-hidden rounded-xl border border-border bg-muted/40">
                          <img
                            src={s.url as string}
                            alt={t("design.slideN", { n: i + 1 })}
                            className="w-full object-contain"
                          />
                          <span className="absolute right-2 top-2 rounded-md bg-black/55 px-2 py-0.5 text-[10px] font-bold text-white">
                            {badge}
                          </span>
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
                  <p className="mt-2 text-center text-[11px] text-muted-foreground">{t("design.downloadHint")}</p>
                </div>
              ) : viewing.resultImageUrl ? (
                <div className="mb-4">
                  <div className="overflow-hidden rounded-xl border border-border bg-muted/40">
                    <SmartImage
                      src={viewing.resultImageUrl}
                      alt={viewing.idea}
                      loading="eager"
                      className="mx-auto max-h-[75vh] w-full object-contain"
                    />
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
              ) : viewing.status === "pending" ? (
                <div className="mb-4 flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-gradient-to-br from-accent/40 to-muted/40 py-10">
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
                    <p className="mt-1 text-[11px] text-muted-foreground">{progressStage(new Date(viewing.createdAt).getTime())}</p>
                  </div>
                </div>
              ) : viewing.status === "failed" ? (
                <div className="mb-4 flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-muted/30 py-10 text-muted-foreground">
                  <ImageOff className="h-6 w-6" />
                  <span className="text-xs">{t("history.genFailedItem")}</span>
                  <Button
                    size="sm"
                    className="press-scale"
                    onClick={() =>
                      retryFromContent(
                        {
                          idea: viewing.idea,
                          type: viewing.type,
                          mode: viewing.mode,
                          platform: viewing.platform,
                        },
                        navigate,
                      )
                    }
                  >
                    <RefreshCw className="ml-2 h-4 w-4" />
                    {t("history.retry")}
                  </Button>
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
                <p className="text-sm text-muted-foreground">{t("history.noOutput")}</p>
              )}
              {viewing.resultImageUrl && viewing.status === "done" && (
                <PublishPanel contentId={viewing.id} defaultCaption={viewing.result ?? ""} generationPlatform={viewing.platform} contentType={viewing.type} />
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={deleteId !== null} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-right">{t("design.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription className="text-right">
              {t("design.deleteIrreversible")}
            </AlertDialogDescription>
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

      {/* Publish dialog */}
      <Dialog open={publishId !== null} onOpenChange={(o) => !o && setPublishId(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-right font-display">{t("history.publishToGallery")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 text-right">
            <p className="rounded-lg bg-accent/60 p-3 text-xs leading-relaxed text-secondary">
              {t("history.publishDesc")}
            </p>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
              <div>
                <Label className="text-sm font-semibold text-secondary">{t("history.showMeAsCreator")}</Label>
                <p className="text-[11px] text-muted-foreground">{t("history.anonIfOff")}</p>
              </div>
              <Switch checked={showCreator} onCheckedChange={setShowCreator} />
            </div>
            {showCreator && (
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">{t("history.displayName")}</Label>
                <Input
                  value={creatorName}
                  onChange={(e) => setCreatorName(e.target.value)}
                  placeholder={t("history.displayNamePlaceholder")}
                  maxLength={60}
                  className="text-right"
                />
              </div>
            )}
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1 bg-card"
                onClick={() => setPublishId(null)}
              >
                {t("common.cancel")}
              </Button>
              <Button
                className="flex-1"
                disabled={publishMutation.isPending || (showCreator && creatorName.trim().length === 0)}
                onClick={() => {
                  if (publishId === null) return;
                  publishMutation.mutate(
                    {
                      id: publishId,
                      showCreator,
                      creatorName: showCreator ? creatorName.trim() : undefined,
                    },
                    { onSuccess: () => setPublishId(null) },
                  );
                }}
              >
                {publishMutation.isPending ? <Loader2 className="ml-1.5 h-4 w-4 animate-spin" /> : <Globe className="ml-1.5 h-4 w-4" />}
                {t("history.publishNow")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
