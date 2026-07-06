// =============================================================================
// التقويم الشهري لصفحة «المنشورات والجدولة».
// شبكة شهرية (7 أعمدة) تعرض المنشورات داخل أيامها كشرائح مصغّرة.
// تنقّل بين الأشهر + زر «اليوم». الضغط على شريحة يفتح تفاصيل المنشور.
// يعمل في الاتجاهين (RTL/LTR) لأن CSS Grid يتبع اتجاه المستند تلقائياً.
// =============================================================================
import { useMemo, useState } from "react";
import { ChevronRight, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/contexts/I18nContext";
import { PLATFORM_META, isPlatformId, type PlatformId } from "@/lib/platforms";
import type { PostRow } from "./PostCard";

function toDate(value: Date | string | number | null): Date | null {
  if (value === null || value === undefined) return null;
  const d = value instanceof Date ? value : new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

/** التاريخ المرجعي للمنشور في التقويم: المجدول=scheduledAt، المنشور=postedAt، غيره=createdAt. */
function postDate(p: PostRow): Date | null {
  if (p.status === "posted" || p.status === "partial") return toDate(p.postedAt) ?? toDate(p.scheduledAt) ?? toDate(p.createdAt);
  if (p.postType === "scheduled") return toDate(p.scheduledAt) ?? toDate(p.createdAt);
  return toDate(p.createdAt);
}

function firstPlatform(json: string | null): PlatformId | null {
  if (!json) return null;
  try {
    const arr = JSON.parse(json);
    if (Array.isArray(arr)) {
      const found = arr.find((x) => typeof x === "string" && isPlatformId(x));
      return (found as PlatformId) ?? null;
    }
  } catch {
    /* تجاهل */
  }
  return null;
}

const STATUS_DOT: Record<PostRow["status"], string> = {
  queued: "#f59e0b",
  scheduled: "#3b82f6",
  posting: "#6366f1",
  posted: "#10b981",
  partial: "#f97316",
  failed: "#f43f5e",
};

export default function MonthCalendar({
  posts,
  locale,
  onSelect,
}: {
  posts: PostRow[];
  locale: string;
  onSelect: (post: PostRow) => void;
}) {
  const t = useT();
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`;

  // تجميع المنشورات حسب اليوم (مفتاح y-m-d).
  const byDay = useMemo(() => {
    const map = new Map<string, PostRow[]>();
    for (const p of posts) {
      const d = postDate(p);
      if (!d) continue;
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const arr = map.get(key) ?? [];
      arr.push(p);
      map.set(key, arr);
    }
    return map;
  }, [posts]);

  // بناء خلايا الشبكة (تشمل أيام التعبئة من بداية الأسبوع).
  const cells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay(); // 0=الأحد
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const out: Array<{ date: Date | null }> = [];
    for (let i = 0; i < startWeekday; i++) out.push({ date: null });
    for (let d = 1; d <= daysInMonth; d++) out.push({ date: new Date(year, month, d) });
    while (out.length % 7 !== 0) out.push({ date: null });
    return out;
  }, [cursor]);

  const monthLabel = (() => {
    try {
      return cursor.toLocaleDateString(locale, { month: "long", year: "numeric" });
    } catch {
      return `${cursor.getMonth() + 1}/${cursor.getFullYear()}`;
    }
  })();

  const weekdays = useMemo(() => {
    // أسماء أيام الأسبوع المختصرة حسب اللغة، تبدأ بالأحد.
    const base = new Date(2023, 0, 1); // الأحد
    const out: string[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      try {
        out.push(d.toLocaleDateString(locale, { weekday: "short" }));
      } catch {
        out.push(["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"][i]);
      }
    }
    return out;
  }, [locale]);

  const goToday = () => setCursor(new Date(today.getFullYear(), today.getMonth(), 1));
  const prevMonth = () => setCursor((c) => new Date(c.getFullYear(), c.getMonth() - 1, 1));
  const nextMonth = () => setCursor((c) => new Date(c.getFullYear(), c.getMonth() + 1, 1));

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      {/* رأس التقويم */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button size="icon" variant="outline" className="h-8 w-8 bg-background" onClick={prevMonth} aria-label={t("posts.cal.prev")}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="outline" className="h-8 w-8 bg-background" onClick={nextMonth} aria-label={t("posts.cal.next")}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="outline" className="h-8 bg-background text-xs" onClick={goToday}>
            {t("posts.cal.today")}
          </Button>
        </div>
        <h3 className="font-display text-lg font-bold text-secondary">{monthLabel}</h3>
      </div>

      {/* أسماء الأيام */}
      <div className="grid grid-cols-7 gap-1 pb-1 text-center text-[11px] font-semibold text-muted-foreground">
        {weekdays.map((w, i) => (
          <div key={i}>{w}</div>
        ))}
      </div>

      {/* خلايا الأيام */}
      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, idx) => {
          if (!cell.date) return <div key={idx} className="min-h-[84px] rounded-lg bg-muted/20" />;
          const d = cell.date;
          const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
          const dayPosts = byDay.get(key) ?? [];
          const isToday = key === todayKey;
          return (
            <div
              key={idx}
              className={`min-h-[84px] rounded-lg border p-1 transition-colors ${
                isToday ? "border-primary bg-primary/5" : "border-border bg-background"
              }`}
            >
              <div className={`mb-1 text-center text-[11px] font-bold ${isToday ? "text-primary" : "text-muted-foreground"}`}>
                {d.getDate()}
              </div>
              <div className="flex flex-col gap-1">
                {dayPosts.slice(0, 3).map((p) => {
                  const plat = firstPlatform(p.platforms);
                  const meta = plat ? PLATFORM_META[plat] : null;
                  const Icon = meta?.Icon;
                  const dt = postDate(p);
                  const timeLabel = dt
                    ? (() => {
                        try {
                          return dt.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
                        } catch {
                          return `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
                        }
                      })()
                    : "";
                  return (
                    <button
                      key={p.id}
                      onClick={() => onSelect(p)}
                      className="press-scale flex items-center gap-1 overflow-hidden rounded-md px-1 py-0.5 text-[10px] text-white"
                      style={{ background: meta ? `linear-gradient(135deg, ${meta.from}, ${meta.to})` : "#64748b" }}
                      title={p.caption ?? ""}
                    >
                      <span
                        className="inline-block h-1.5 w-1.5 shrink-0 rounded-full ring-1 ring-white/70"
                        style={{ background: STATUS_DOT[p.status] }}
                      />
                      {Icon && <Icon className="h-3 w-3 shrink-0" style={meta?.iconOverride ? { color: meta.iconOverride } : undefined} />}
                      <span className="truncate">{timeLabel}</span>
                    </button>
                  );
                })}
                {dayPosts.length > 3 && (
                  <button
                    onClick={() => onSelect(dayPosts[0])}
                    className="rounded-md bg-muted px-1 py-0.5 text-center text-[10px] font-semibold text-muted-foreground"
                  >
                    +{dayPosts.length - 3}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
