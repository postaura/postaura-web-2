// =============================================================================
// بطاقة منشور واحد في صفحة «المنشورات والجدولة».
// تعرض: الصورة المصغّرة، الكابشن، أيقونات المنصات وحالة كل منصة، الموعد/تاريخ
// النشر، روابط المنشورات المنشورة، وإجراء إعادة المحاولة عند الفشل.
// =============================================================================
import { useMemo } from "react";
import { Clock, CheckCircle2, AlertCircle, Loader2, ExternalLink, CalendarClock, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/contexts/I18nContext";
import { formatDateTimeSafe } from "@/lib/format";
import { PLATFORM_META, isPlatformId, type PlatformId } from "@/lib/platforms";

/** الشكل المتوقّع لكل عنصر في platformResults (JSON). */
export interface PlatformResult {
  platform: string;
  status: "published" | "failed" | "pending";
  url?: string;
  error?: string;
}

/** الشكل المبسّط للمنشور كما يصل من الخادم (scheduled_posts). */
export interface PostRow {
  id: number;
  contentId: number;
  caption: string | null;
  imageUrl: string | null;
  platforms: string | null; // JSON array
  postType: "now" | "scheduled";
  scheduledAt: Date | string | number | null;
  status: "queued" | "scheduled" | "posting" | "posted" | "partial" | "failed";
  platformResults: string | null; // JSON
  errorMessage: string | null;
  postedAt: Date | string | number | null;
  createdAt: Date | string | number;
}

function parsePlatforms(json: string | null): PlatformId[] {
  if (!json) return [];
  try {
    const arr = JSON.parse(json);
    if (!Array.isArray(arr)) return [];
    return arr.filter((p): p is PlatformId => typeof p === "string" && isPlatformId(p));
  } catch {
    return [];
  }
}

function parseResults(json: string | null): Record<string, PlatformResult> {
  const map: Record<string, PlatformResult> = {};
  if (!json) return map;
  try {
    const arr = JSON.parse(json);
    if (Array.isArray(arr)) {
      for (const r of arr) {
        if (r && typeof r.platform === "string") map[r.platform] = r;
      }
    }
  } catch {
    /* تجاهل */
  }
  return map;
}

interface StatusVisual {
  labelKey: string;
  className: string;
  Icon: typeof Clock;
}

// لغة لونية موحّدة مع صفحة الاستوديو:
// منشور=أخضر · مجدول=كهرماني · قيد النشر(queued/posting)=أزرق · فشل=أحمر · جزئي=برتقالي
const STATUS_VISUALS: Record<PostRow["status"], StatusVisual> = {
  queued: { labelKey: "posts.status.queued", className: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30", Icon: Loader2 },
  scheduled: { labelKey: "posts.status.scheduled", className: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30", Icon: CalendarClock },
  posting: { labelKey: "posts.status.posting", className: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30", Icon: Loader2 },
  posted: { labelKey: "posts.status.posted", className: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30", Icon: CheckCircle2 },
  partial: { labelKey: "posts.status.partial", className: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-400 dark:border-orange-500/30", Icon: AlertCircle },
  failed: { labelKey: "posts.status.failed", className: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/30", Icon: AlertCircle },
};

export default function PostCard({
  post,
  locale,
  onRetry,
  retrying,
}: {
  post: PostRow;
  locale: string;
  onRetry?: (postId: number) => void;
  retrying?: boolean;
}) {
  const t = useT();
  const platforms = useMemo(() => parsePlatforms(post.platforms), [post.platforms]);
  const results = useMemo(() => parseResults(post.platformResults), [post.platformResults]);
  const visual = STATUS_VISUALS[post.status] ?? STATUS_VISUALS.queued;
  const StatusIcon = visual.Icon;
  const spinning = post.status === "queued" || post.status === "posting";

  // الموعد/التاريخ المعروض: المنشور = postedAt، المجدول = scheduledAt، غيره = createdAt.
  const timeValue =
    post.status === "posted" || post.status === "partial"
      ? post.postedAt ?? post.scheduledAt ?? post.createdAt
      : post.postType === "scheduled"
        ? post.scheduledAt ?? post.createdAt
        : post.createdAt;

  const canRetry = (post.status === "failed" || post.status === "partial" || post.status === "queued") && !!onRetry;

  return (
    <div className="group flex gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md">
      {/* الصورة المصغّرة */}
      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-muted">
        {post.imageUrl ? (
          <img src={post.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
            <CalendarClock className="h-6 w-6" />
          </div>
        )}
      </div>

      {/* المحتوى */}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          {/* شارة الحالة */}
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${visual.className}`}
          >
            <StatusIcon className={`h-3.5 w-3.5 ${spinning ? "animate-spin" : ""}`} />
            {t(visual.labelKey)}
          </span>
          {/* الوقت */}
          <span className="flex items-center gap-1 whitespace-nowrap text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            {formatDateTimeSafe(timeValue, locale)}
          </span>
        </div>

        {/* الكابشن */}
        <p className="line-clamp-2 text-sm text-secondary">
          {post.caption?.trim() || <span className="text-muted-foreground">{t("posts.noCaption")}</span>}
        </p>

        {/* أيقونات المنصات + حالة كل منصة */}
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
          {platforms.map((id) => {
            const meta = PLATFORM_META[id];
            const Icon = meta.Icon;
            const res = results[id];
            const pubUrl = res?.status === "published" ? res.url : undefined;
            const failed = res?.status === "failed";
            const inner = (
              <span
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg text-white"
                style={{ background: `linear-gradient(135deg, ${meta.from}, ${meta.to})` }}
                title={t(meta.labelKey) + (res ? ` — ${res.status}` : "")}
              >
                <Icon className="h-4 w-4" style={meta.iconOverride ? { color: meta.iconOverride } : undefined} />
                {res?.status === "published" && (
                  <CheckCircle2 className="absolute -bottom-1 -left-1 h-3.5 w-3.5 rounded-full bg-card text-emerald-600" />
                )}
                {failed && (
                  <AlertCircle className="absolute -bottom-1 -left-1 h-3.5 w-3.5 rounded-full bg-card text-rose-600" />
                )}
              </span>
            );
            return pubUrl ? (
              <a key={id} href={pubUrl} target="_blank" rel="noopener noreferrer" className="press-scale inline-flex items-center gap-1">
                {inner}
                <ExternalLink className="h-3 w-3 text-muted-foreground" />
              </a>
            ) : (
              <span key={id}>{inner}</span>
            );
          })}

          {canRetry && (
            <Button
              size="sm"
              variant="outline"
              className="ms-auto h-8 gap-1 bg-background text-xs"
              disabled={retrying}
              onClick={() => onRetry?.(post.id)}
            >
              {retrying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCw className="h-3.5 w-3.5" />}
              {t("posts.retry")}
            </Button>
          )}
        </div>

        {/* رسالة خطأ مختصرة */}
        {(post.status === "failed" || post.status === "partial") && post.errorMessage && (
          <p className="line-clamp-1 text-xs text-rose-600">{post.errorMessage}</p>
        )}
      </div>
    </div>
  );
}
