// =============================================================================
// صفحة «المنشورات والجدولة» (/app/posts)
// تجمع كل المنشورات عبر التصاميم والمنصات في مكان واحد:
//   • تبويبات: مجدول / منشور / غير منشور
//   • عرضان: قائمة (بطاقات) + تقويم شهري
//   • فلترة بالمنصة
//   • تحديث لحظي عبر Webhook من Zernio (نعيد الجلب دورياً كاحتياط)
// =============================================================================
import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useT, useI18n } from "@/contexts/I18nContext";
import { getOrigin } from "@/lib/site";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CalendarDays,
  List as ListIcon,
  Loader2,
  Send,
  Inbox,
} from "lucide-react";
import { toast } from "sonner";
import { PLATFORM_META, PLATFORM_ORDER, isPlatformId, type PlatformId } from "@/lib/platforms";
import PostCard, { type PostRow } from "@/components/posts/PostCard";
import MonthCalendar from "@/components/posts/MonthCalendar";
import { formatDateTimeSafe } from "@/lib/format";

type TabKey = "scheduled" | "posted" | "unpublished";
type ViewMode = "list" | "calendar";

const TAB_KEYS: TabKey[] = ["scheduled", "posted", "unpublished"];

/** تصنيف المنشور إلى تبويب. */
function classify(p: PostRow): TabKey {
  if (p.status === "posted") return "posted";
  if (p.status === "partial") return "posted"; // نُشر جزئياً → يظهر ضمن المنشور مع تنبيه
  if (p.status === "scheduled") return "scheduled";
  // queued / posting / failed → لم يُنشر بعد
  return "unpublished";
}

function postPlatforms(json: string | null): PlatformId[] {
  if (!json) return [];
  try {
    const arr = JSON.parse(json);
    if (!Array.isArray(arr)) return [];
    return arr.filter((p): p is PlatformId => typeof p === "string" && isPlatformId(p));
  } catch {
    return [];
  }
}

export default function PostsSchedule() {
  const t = useT();
  const { lang } = useI18n();
  const locale = lang === "en" ? "en-US" : "ar";
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();

  const [tab, setTab] = useState<TabKey>("scheduled");
  const [view, setView] = useState<ViewMode>("list");
  const [platformFilter, setPlatformFilter] = useState<PlatformId | "all">("all");
  const [selected, setSelected] = useState<PostRow | null>(null);

  // جلب المنشورات (إعادة جلب دورية كاحتياط للـ webhook).
  const { data: rawPosts, isLoading } = trpc.social.listPosts.useQuery(undefined, {
    refetchInterval: 30_000,
  });

  // تسجيل الـ webhook لدى Zernio عند فتح الصفحة (idempotent، فشله لا يكسر شيئاً).
  const [origin] = useState(() => getOrigin());
  const registerWebhook = trpc.social.registerWebhook.useMutation();
  useEffect(() => {
    registerWebhook.mutate({ origin });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [origin]);

  const retry = trpc.social.retryPost.useMutation({
    onSuccess: (res) => {
      if (res.dispatched) toast.success(res.message);
      else toast.message(res.message);
      utils.social.listPosts.invalidate();
    },
    onError: (e) => toast.error(e.message || t("posts.retryFailed")),
  });

  const posts = (rawPosts ?? []) as unknown as PostRow[];

  // الأعداد لكل تبويب (قبل فلترة المنصة، لتبقى الشارات ثابتة المعنى).
  const counts = useMemo(() => {
    const c: Record<TabKey, number> = { scheduled: 0, posted: 0, unpublished: 0 };
    for (const p of posts) c[classify(p)] += 1;
    return c;
  }, [posts]);

  // تطبيق فلتر المنصة + التبويب.
  const filtered = useMemo(() => {
    return posts.filter((p) => {
      if (classify(p) !== tab) return false;
      if (platformFilter === "all") return true;
      return postPlatforms(p.platforms).includes(platformFilter);
    });
  }, [posts, tab, platformFilter]);

  // الترتيب: المجدول تصاعدي بالوقت، الباقي تنازلي بالأحدث.
  const sorted = useMemo(() => {
    const arr = [...filtered];
    const val = (p: PostRow) => {
      const d = p.scheduledAt ? new Date(p.scheduledAt) : p.postedAt ? new Date(p.postedAt) : new Date(p.createdAt);
      return d.getTime();
    };
    arr.sort((a, b) => (tab === "scheduled" ? val(a) - val(b) : val(b) - val(a)));
    return arr;
  }, [filtered, tab]);

  // منشورات التقويم: كل المنشورات المفلترة بالمنصة (عبر كل التبويبات).
  const calendarPosts = useMemo(() => {
    if (platformFilter === "all") return posts;
    return posts.filter((p) => postPlatforms(p.platforms).includes(platformFilter));
  }, [posts, platformFilter]);

  const TAB_ICON: Record<TabKey, typeof CalendarDays> = {
    scheduled: CalendarDays,
    posted: Send,
    unpublished: Inbox,
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6">
      {/* الرأس */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-secondary">{t("posts.title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("posts.subtitle")}</p>
        </div>
        {/* مبدّل العرض */}
        <div className="inline-flex rounded-xl border border-border bg-muted/40 p-1">
          <button
            onClick={() => setView("list")}
            className={`press-scale inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              view === "list" ? "bg-card text-secondary shadow-sm" : "text-muted-foreground"
            }`}
          >
            <ListIcon className="h-4 w-4" />
            {t("posts.view.list")}
          </button>
          <button
            onClick={() => setView("calendar")}
            className={`press-scale inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              view === "calendar" ? "bg-card text-secondary shadow-sm" : "text-muted-foreground"
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            {t("posts.view.calendar")}
          </button>
        </div>
      </div>

      {/* فلترة المنصات */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button
          onClick={() => setPlatformFilter("all")}
          className={`press-scale rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
            platformFilter === "all"
              ? "border-primary bg-primary text-white"
              : "border-border bg-background text-muted-foreground hover:bg-muted"
          }`}
        >
          {t("posts.filter.all")}
        </button>
        {PLATFORM_ORDER.map((id) => {
          const meta = PLATFORM_META[id];
          const Icon = meta.Icon;
          const active = platformFilter === id;
          return (
            <button
              key={id}
              onClick={() => setPlatformFilter(id)}
              className={`press-scale inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                active ? "border-transparent text-white" : "border-border bg-background text-muted-foreground hover:bg-muted"
              }`}
              style={active ? { background: `linear-gradient(135deg, ${meta.from}, ${meta.to})` } : undefined}
            >
              <Icon className="h-3.5 w-3.5" style={meta.iconOverride && active ? { color: meta.iconOverride } : undefined} />
              {t(meta.labelKey)}
            </button>
          );
        })}
      </div>

      {/* التبويبات (تظهر في عرض القائمة فقط) */}
      {view === "list" && (
        <div className="mb-4 flex gap-1 rounded-xl border border-border bg-muted/40 p-1">
          {TAB_KEYS.map((k) => {
            const Icon = TAB_ICON[k];
            const active = tab === k;
            return (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`press-scale flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active ? "bg-card text-secondary shadow-sm" : "text-muted-foreground hover:text-secondary"
                }`}
              >
                <Icon className="h-4 w-4" />
                {t(`posts.tab.${k}`)}
                <span
                  className={`rounded-full px-1.5 text-[11px] font-bold ${
                    active ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {counts[k]}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* المحتوى */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : view === "calendar" ? (
        <MonthCalendar posts={calendarPosts} locale={locale} onSelect={(p) => setSelected(p)} />
      ) : sorted.length === 0 ? (
        <EmptyState tab={tab} onCreate={() => navigate("/app")} />
      ) : (
        <div className="flex flex-col gap-3">
          {sorted.map((p) => (
            <PostCard
              key={p.id}
              post={p}
              locale={locale}
              onRetry={(id) => retry.mutate({ postId: id })}
              retrying={retry.isPending && retry.variables?.postId === p.id}
            />
          ))}
        </div>
      )}

      {/* نافذة تفاصيل المنشور (من التقويم) */}
      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("posts.detail.title")}</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-3">
              {selected.imageUrl && (
                <img src={selected.imageUrl} alt="" className="max-h-64 w-full rounded-xl object-cover" />
              )}
              <PostCard
                post={selected}
                locale={locale}
                onRetry={(id) => {
                  retry.mutate({ postId: id });
                  setSelected(null);
                }}
                retrying={retry.isPending}
              />
              <p className="text-xs text-muted-foreground">
                {t("posts.detail.created")}: {formatDateTimeSafe(selected.createdAt, locale)}
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EmptyState({ tab, onCreate }: { tab: TabKey; onCreate: () => void }) {
  const t = useT();
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 py-16 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Inbox className="h-7 w-7" />
      </div>
      <p className="font-semibold text-secondary">{t(`posts.empty.${tab}`)}</p>
      <p className="mt-1 max-w-xs text-sm text-muted-foreground">{t("posts.empty.hint")}</p>
      <Button className="press-scale mt-4" onClick={onCreate}>
        {t("posts.empty.cta")}
      </Button>
    </div>
  );
}
