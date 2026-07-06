import { useMemo, useState } from "react";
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
import { Lock, Send, CalendarClock, Crown, Loader2, Check, Info, CircleCheck, Clock, CircleX, RotateCw, Images } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useT } from "@/contexts/I18nContext";
import type { TKey } from "@/lib/i18n/translations";
import {
  getImageSizeFromGenerationPlatform,
  isPlatformCompatible,
  suggestedGenerationPlatformsFor,
  getDefaultPostFormat,
  getDisplayPostFormats,
  hasDisplayPostFormats,
  isMultiImageContentType,
  type ImageSize,
  type PostFormatId,
} from "@shared/platformCompat";
import { PLATS } from "@shared/promptEngine";
import { platLabelT } from "@/lib/catalog";

type PlatformId =
  | "instagram"
  | "tiktok"
  | "twitter"
  | "facebook"
  | "snapchat"
  | "linkedin";

const PLATFORM_UI: Record<PlatformId, { labelKey: string; Icon: typeof FaInstagram; from: string; to: string }> = {
  instagram: { labelKey: "social.plat.instagram", Icon: FaInstagram, from: "#feda75", to: "#d62976" },
  tiktok: { labelKey: "social.plat.tiktok", Icon: FaTiktok, from: "#25F4EE", to: "#000000" },
  twitter: { labelKey: "social.plat.twitter", Icon: FaXTwitter, from: "#1d1d1f", to: "#000000" },
  facebook: { labelKey: "social.plat.facebook", Icon: FaFacebookF, from: "#1877F2", to: "#0a52c4" },
  snapchat: { labelKey: "social.plat.snapchat", Icon: FaSnapchat, from: "#FFFC00", to: "#f5d000" },
  linkedin: { labelKey: "social.plat.linkedin", Icon: FaLinkedinIn, from: "#0A66C2", to: "#004182" },
};

const ORDER: PlatformId[] = [
  "instagram",
  "tiktok",
  "twitter",
  "facebook",
  "snapchat",
  "linkedin",
];

const SIZE_KEY: Record<ImageSize, TKey> = {
  portrait_16_9: "size.portrait_16_9",
  portrait_4_5: "size.portrait_4_5",
  landscape_16_9: "size.landscape_16_9",
};

/** مفاتيح ترجمة اسم شكل النشر. */
const FORMAT_LABEL_KEY: Record<PostFormatId, TKey> = {
  post: "publish.format.post",
  story: "publish.format.story",
  reel: "publish.format.reel",
  video: "publish.format.video",
  carousel: "publish.format.carousel",
};

interface PublishPanelProps {
  contentId: number;
  /** نص افتراضي للكابشن (مثلاً المحتوى النصي المولّد). */
  defaultCaption?: string;
  /** معرّف منصة التوليد (مثل "ig_story") لتحديد قياس الصورة وتصفية منصات النشر المتوافقة. */
  generationPlatform?: string | null;
  /** نوع المحتوى (carousel/...) — يحدّد إن كان شكل «كاروسيل» متاحاً وافتراضياً. */
  contentType?: string | null;
}

/**
 * لوحة النشر/الجدولة لكل صورة مولّدة.
 * مربع caption يكتبه العميل + اختيار منصات + اختيار شكل النشر + نشر الآن أو جدولة.
 * متاح للمشتركين شهرياً فقط؛ غير المشتركين يرون اللوحة مع قفل ورسالة "يجب الاشتراك".
 *
 * توافق القياس: تُعرض المنصات المتوافقة مع قياس الصورة المولّدة فقط قابلة للاختيار،
 * وغير المتوافقة تظهر معطّلة مع تلميح تعليمي يشرح السبب والقياس المناسب.
 *
 * شكل النشر: يظهر صف اختيار «شكل النشر» (منشور/ستوري/...) فقط للمنصات المختارة التي
 * تدعم أكثر من شكل مفعّل (مثل إنستقرام). الأشكال غير المتاحة (ريلز/فيديو) تظهر بشارة «قريباً» معطّلة.
 */
export default function PublishPanel({ contentId, defaultCaption, generationPlatform, contentType }: PublishPanelProps) {
  const t = useT();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.social.list.useQuery();
  const eligible = data?.eligible ?? false;

  // حالة منشورات هذا التصميم (للمشتركين فقط)
  const postsInput = useMemo(() => ({ contentId }), [contentId]);
  const { data: posts } = trpc.social.listPosts.useQuery(postsInput, { enabled: eligible });

  const [caption, setCaption] = useState(defaultCaption ?? "");
  const [selected, setSelected] = useState<PlatformId[]>([]);
  // الشكل المختار لكل منصة (الافتراضي = أول شكل مفعّل عند أول اختيار للمنصة).
  const [formats, setFormats] = useState<Partial<Record<PlatformId, PostFormatId>>>({});
  const [showSchedule, setShowSchedule] = useState(false);
  const [scheduleAt, setScheduleAt] = useState("");

  // قياس الصورة المُستنتج من منصة التوليد
  const imageSize = useMemo(
    () => getImageSizeFromGenerationPlatform(generationPlatform),
    [generationPlatform],
  );
  const sizeLabel = t(SIZE_KEY[imageSize]);

  // تيك توك يحدّ عنوان الشرائح بـ 90 حرفاً بصرف النظر عن القياس (9:16 أو 4:5).
  // ستوري انستقرام لا يعرض النص أصلاً.
  const isStorySize = imageSize === "portrait_16_9";
  const isTiktokPost =
    (imageSize === "portrait_16_9" || imageSize === "portrait_4_5");
  const captionMax = isTiktokPost ? 90 : 2200;
  const captionTooLong = caption.length > captionMax;

  // عدد المنصات المتوافقة (لإظهار رسالة عند عدم وجود أي متوافقة)
  const compatibleCount = useMemo(
    () => ORDER.filter((id) => isPlatformCompatible(id, imageSize)).length,
    [imageSize],
  );

  // المنصات المختارة التي لها أكثر من شكل نشر معروض (تحتاج إظهار صف اختيار الشكل)
  const formatSelectablePlatforms = useMemo(
    () => selected.filter((id) => hasDisplayPostFormats(id, contentType, imageSize)),
    [selected, contentType, imageSize],
  );

  // اقتراح أول منصة توليد مناسبة لمنصة نشر معيّنة (لرسالة التلميح)
  function neededSizeLabelFor(platform: PlatformId): string {
    const suggested = suggestedGenerationPlatformsFor(platform);
    const first = suggested[0];
    const plat = PLATS.find((p) => p.id === first);
    // نُظهر اسم منصة التوليد المقترحة (مثل "انستقرام ستوري")
    return plat ? platLabelT(t, plat.id) : sizeLabel;
  }

  const publishMutation = trpc.social.publish.useMutation({
    onSuccess: (res) => {
      toast.success(res.message ?? t("publish.queued"));
      setSelected([]);
      setFormats({});
      setShowSchedule(false);
      setScheduleAt("");
      utils.social.listPosts.invalidate();
      // توجيه العميل تلقائياً إلى صفحة المنشورات والجدولة ليرى منشوره مباشرة.
      navigate("/app/posts");
    },
    onError: (e) => {
      if (e.data?.code === "FORBIDDEN") {
        toast.error(t("publish.subRequired"));
      } else {
        toast.error(e.message || t("publish.failed"));
      }
    },
  });

  const [retryingId, setRetryingId] = useState<number | null>(null);
  const retryMutation = trpc.social.retryPost.useMutation({
    onMutate: ({ postId }) => setRetryingId(postId),
    onSuccess: (res) => {
      if (res.dispatched) toast.success(res.message);
      else toast.message(res.message);
      utils.social.listPosts.invalidate();
    },
    onError: (e) => toast.error(e.message || t("publish.failed")),
    onSettled: () => setRetryingId(null),
  });

  function togglePlatform(id: PlatformId) {
    // حماية إضافية: لا نسمح باختيار منصة غير متوافقة
    if (!isPlatformCompatible(id, imageSize)) return;
    setSelected((prev) => {
      if (prev.includes(id)) {
        // إلغاء اختيار المنصة: نزيل أيضاً شكلها المختار
        setFormats((f) => {
          const next = { ...f };
          delete next[id];
          return next;
        });
        return prev.filter((p) => p !== id);
      }
      // اختيار المنصة: نثبّت الشكل الافتراضي (كاروسيل للأنواع متعددة الصور) إن وُجد
      const def = getDefaultPostFormat(id, contentType, imageSize);
      if (def) setFormats((f) => ({ ...f, [id]: def }));
      return [...prev, id];
    });
  }

  function selectFormat(platform: PlatformId, format: PostFormatId) {
    setFormats((f) => ({ ...f, [platform]: format }));
  }

  /** بناء خريطة أشكال النشر للإرسال: Record<platform, PostFormatId[]> للمنصات المختارة فقط. */
  function buildPostFormats(platforms: PlatformId[]): Record<string, string[]> {
    const out: Record<string, string[]> = {};
    for (const id of platforms) {
      const chosen = formats[id] ?? getDefaultPostFormat(id, contentType, imageSize);
      if (chosen) out[id] = [chosen];
    }
    return out;
  }

  function handlePublish(postType: "now" | "scheduled") {
    if (!eligible) {
      toast.error(t("publish.subRequired"));
      return;
    }
    // حارس حدّ النص لقياس 9:16 (مطابق لحارس الخادم)
    if (captionTooLong) {
      toast.error(t("publish.storyCaptionLimit"));
      return;
    }
    // إزالة أي منصة غير متوافقة احتياطاً قبل الإرسال
    const finalPlatforms = selected.filter((id) => isPlatformCompatible(id, imageSize));
    if (finalPlatforms.length === 0) {
      toast.message(t("publish.pickPlatform"));
      return;
    }
    const postFormats = buildPostFormats(finalPlatforms);
    if (postType === "scheduled") {
      if (!scheduleAt) {
        toast.message(t("publish.pickTime"));
        return;
      }
      const ts = new Date(scheduleAt).getTime();
      if (Number.isNaN(ts) || ts < Date.now()) {
        toast.error(t("publish.timeInPast"));
        return;
      }
      publishMutation.mutate({ contentId, caption, platforms: finalPlatforms, postFormats, postType: "scheduled", scheduledAt: ts });
    } else {
      publishMutation.mutate({ contentId, caption, platforms: finalPlatforms, postFormats, postType: "now" });
    }
  }

  const busy = publishMutation.isPending;

  // بيانات عرض كل حالة: أيقونة + لون + مفتاح الترجمة.
  const STATUS_UI: Record<string, { Icon: typeof CircleCheck; cls: string; key: TKey }> = {
    posted: { Icon: CircleCheck, cls: "text-emerald-600 bg-emerald-50 border-emerald-200", key: "publish.st.posted" },
    scheduled: { Icon: CalendarClock, cls: "text-blue-600 bg-blue-50 border-blue-200", key: "publish.st.scheduled" },
    queued: { Icon: Clock, cls: "text-amber-600 bg-amber-50 border-amber-200", key: "publish.st.queued" },
    posting: { Icon: Loader2, cls: "text-amber-600 bg-amber-50 border-amber-200", key: "publish.st.posting" },
    failed: { Icon: CircleX, cls: "text-red-600 bg-red-50 border-red-200", key: "publish.st.failed" },
  };

  return (
    <div className="mt-4 rounded-xl border border-border bg-card p-4 soft-shadow">
      <div className="mb-3 flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-secondary text-white">
          <Send className="h-3.5 w-3.5" />
        </div>
        <h3 className="font-display text-sm font-bold text-secondary">{t("publish.title")}</h3>
      </div>

      {/* مربع الكابشن — يظهر للجميع */}
      <label className="mb-1.5 block text-xs font-medium text-secondary">{t("publish.captionLabel")}</label>
      <textarea
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        placeholder={t("publish.captionPlaceholder")}
        rows={3}
        className={`mb-1 w-full resize-y rounded-lg border bg-card px-3 py-2 text-sm text-secondary outline-none transition-colors focus:ring-2 ${
          captionTooLong
            ? "border-red-400 focus:border-red-500 focus:ring-red-200"
            : "border-border focus:border-primary/50 focus:ring-primary/20"
        }`}
      />
      <p
        className={`mb-1 text-left text-[10px] ${captionTooLong ? "text-red-600 font-semibold" : "text-muted-foreground"}`}
      >
        {caption.length}/{captionMax}
      </p>
      {isTiktokPost && captionTooLong && (
        <p className="mb-3 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] leading-relaxed text-red-700">
          {t("publish.storyCaptionLimit")}
        </p>
      )}
      {!captionTooLong && <div className="mb-3" />}

      {/* اختيار المنصات */}
      <div className="mb-1.5 flex items-center gap-1.5">
        <label className="block text-xs font-medium text-secondary">{t("publish.platformsLabel")}</label>
        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">{sizeLabel}</span>
      </div>
      <p className="mb-2 flex items-start gap-1 text-[10px] leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 h-3 w-3 shrink-0" />
        <span>{t("publish.compatNote")}</span>
      </p>

      {compatibleCount === 0 ? (
        <div className="mb-3 rounded-lg border border-dashed border-border bg-muted/30 p-3 text-[11px] leading-relaxed text-muted-foreground">
          {t("publish.noCompatible").replace("{size}", sizeLabel)}
        </div>
      ) : (
        <div className="mb-3 flex flex-wrap gap-2">
          {ORDER.map((id) => {
            const ui = PLATFORM_UI[id];
            const Icon = ui.Icon;
            const compatible = isPlatformCompatible(id, imageSize);
            const active = selected.includes(id);
            // هل هذه المنصة مربوطة فعلاً؟ (لإظهار مؤشّر «غير متصل»)
            const platConnected = data?.platforms.find((p) => p.platform === id)?.connected ?? false;
            const hint = t("publish.compatHint")
              .replace("{size}", sizeLabel)
              .replace("{platform}", t(ui.labelKey as Parameters<typeof t>[0]))
              .replace("{needed}", neededSizeLabelFor(id));

            const chip = (
              <button
                key={id}
                type="button"
                disabled={!eligible || busy || !compatible}
                aria-disabled={!compatible}
                onClick={() => togglePlatform(id)}
                className={`press-scale relative flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-all duration-200 ${
                  !compatible
                    ? "cursor-not-allowed border-dashed border-border bg-muted/40 text-muted-foreground opacity-60"
                    : active
                      ? "border-primary bg-accent text-primary"
                      : "border-border bg-card text-secondary hover:border-primary/40"
                } ${!eligible && compatible ? "opacity-60" : ""}`}
              >
                <span
                  className={`relative flex h-5 w-5 items-center justify-center rounded text-white ${!compatible ? "grayscale" : ""}`}
                  style={{ background: `linear-gradient(135deg, ${ui.from}, ${ui.to})` }}
                >
                  <Icon className="h-2.5 w-2.5" style={id === "snapchat" ? { color: "#1d1d1f" } : undefined} />
                  {/* نقطة حالة الربط: خضراء = متصل، رمادية = غير متصل */}
                  {eligible && compatible && (
                    <span
                      className={`absolute -top-1 -left-1 h-2 w-2 rounded-full ring-1 ring-white ${platConnected ? "bg-emerald-500" : "bg-muted-foreground/40"}`}
                    />
                  )}
                </span>
                {t(ui.labelKey as Parameters<typeof t>[0])}
                {compatible && active && <Check className="h-3 w-3" />}
                {compatible && eligible && !platConnected && (
                  <span className="rounded-full bg-muted px-1.5 py-px text-[9px] font-medium text-muted-foreground">{t("publish.notConnected")}</span>
                )}
                {!compatible && <Lock className="h-2.5 w-2.5" />}
              </button>
            );

            if (compatible) return chip;

            // غير متوافقة: نلفّها بتلميح تعليمي (يعمل بالـ hover والتركيز)
            return (
              <Tooltip key={id}>
                <TooltipTrigger asChild>
                  {/* span حول الزر المعطّل لضمان عمل التلميح حتى مع disabled */}
                  <span tabIndex={0} className="inline-flex">{chip}</span>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-[240px] text-center leading-relaxed">
                  {hint}
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      )}

      {/* ملاحظة الكاروسيل: يظهر للأنواع متعددة الصور (كاروسيل/ترويجي) ليفهم العميل أن المنشور يُرسل كمجموعة صور */}
      {eligible && isMultiImageContentType(contentType) && selected.length > 0 && (
        <div className="mb-3 flex items-start gap-2 rounded-lg border border-primary/30 bg-accent/60 p-3 text-[11px] leading-relaxed text-secondary">
          <Images className="mt-px h-4 w-4 shrink-0 text-primary" />
          <span>{t("publish.carouselNote")}</span>
        </div>
      )}

      {/* اختيار شكل النشر — يظهر للمنصات المختارة التي لها أكثر من شكل معروض (إنستقرام/تيك توك).
          كل الأشكال تُعرض دائماً: القابل للنشر بالمقاس الحالي قابل للنقر، والباقي مطفأ («قريباً» للفيديو أو «لا يناسب المقاس»). */}
      {eligible && formatSelectablePlatforms.length > 0 && (
        <div className="mb-3 space-y-2 rounded-lg border border-border bg-card p-3">
          <label className="block text-xs font-medium text-secondary">{t("publish.formatLabel")}</label>
          {formatSelectablePlatforms.map((id) => {
            const ui = PLATFORM_UI[id];
            const display = getDisplayPostFormats(id, contentType, imageSize);
            const chosen = formats[id] ?? getDefaultPostFormat(id, contentType, imageSize);
            return (
              <div key={id} className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-medium text-muted-foreground">
                  {t(ui.labelKey as Parameters<typeof t>[0])}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {display.map((opt) => {
                    const label = t(FORMAT_LABEL_KEY[opt.id]);
                    if (!opt.selectable) {
                      // شكل مطفأ: «قريباً» (فيديو) أو «لا يناسب المقاس» — يُعرض مع شارة توضّح السبب.
                      const badge = opt.reason === "soon" ? t("publish.format.soon") : t("publish.format.sizeNA");
                      const tip =
                        opt.reason === "soon"
                          ? t("publish.format.soonHint")
                          : t("publish.format.sizeHint");
                      return (
                        <Tooltip key={opt.id}>
                          <TooltipTrigger asChild>
                            <span
                              tabIndex={0}
                              className="inline-flex cursor-not-allowed items-center gap-1 rounded-md border border-dashed border-border bg-muted/40 px-2 py-1 text-[10px] font-medium text-muted-foreground opacity-70"
                              aria-disabled
                            >
                              {label}
                              <span className="rounded-full bg-amber-100 px-1.5 py-px text-[9px] font-semibold text-amber-700">
                                {badge}
                              </span>
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side="top" className="max-w-[220px] text-center leading-relaxed">
                            {tip}
                          </TooltipContent>
                        </Tooltip>
                      );
                    }
                    const isActive = chosen === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={busy}
                        onClick={() => selectFormat(id, opt.id)}
                        className={`press-scale rounded-md border px-2.5 py-1 text-[10px] font-medium transition-all duration-200 ${
                          isActive
                            ? "border-primary bg-accent text-primary"
                            : "border-border bg-card text-secondary hover:border-primary/40"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* منتقي وقت الجدولة */}
      {showSchedule && eligible && (
        <div className="mb-3">
          <label className="mb-1.5 block text-xs font-medium text-secondary">{t("publish.scheduleLabel")}</label>
          <input
            type="datetime-local"
            value={scheduleAt}
            onChange={(e) => setScheduleAt(e.target.value)}
            className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-secondary outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20"
          />
        </div>
      )}

      {/* الأزرار */}
      {eligible ? (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" className="flex-1" disabled={busy || compatibleCount === 0 || captionTooLong} onClick={() => handlePublish("now")}>
            {busy && !showSchedule ? <Loader2 className="ml-1.5 h-3.5 w-3.5 animate-spin" /> : <Send className="ml-1.5 h-3.5 w-3.5" />}
            {t("publish.postNow")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="flex-1 bg-card"
            disabled={busy || compatibleCount === 0 || captionTooLong}
            onClick={() => {
              if (!showSchedule) {
                setShowSchedule(true);
              } else {
                handlePublish("scheduled");
              }
            }}
          >
            <CalendarClock className="ml-1.5 h-3.5 w-3.5" />
            {showSchedule ? t("publish.confirmSchedule") : t("publish.schedule")}
          </Button>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-amber-300 bg-amber-50/60 p-3">
          <div className="mb-2 flex items-center gap-2 text-amber-700">
            <Lock className="h-3.5 w-3.5" />
            <p className="text-xs font-semibold">{t("publish.lockedTitle")}</p>
          </div>
          <p className="mb-2.5 text-[11px] leading-relaxed text-amber-700/90">{t("publish.lockedDesc")}</p>
          <Button size="sm" className="w-full" disabled={isLoading} onClick={() => navigate("/app/subscription")}>
            <Crown className="ml-1.5 h-3.5 w-3.5" />
            {t("publish.subscribeNow")}
          </Button>
        </div>
      )}

      {/* لوحة حالة منشورات هذا التصميم — للمشتركين وعند وجود منشورات */}
      {eligible && posts && posts.length > 0 && (
        <div className="mt-4 border-t border-border pt-3">
          <p className="mb-2 text-xs font-medium text-secondary">{t("publish.statusTitle")}</p>
          <div className="space-y-1.5">
            {posts.map((p) => {
              const ui = STATUS_UI[p.status] ?? STATUS_UI.queued;
              const StIcon = ui.Icon;
              const plats: string[] = (() => {
                try {
                  return p.platforms ? (JSON.parse(p.platforms) as string[]) : [];
                } catch {
                  return [];
                }
              })();
              const isRetrying = retryingId === p.id;
              return (
                <div
                  key={p.id}
                  className="flex items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-2 text-[11px]"
                >
                  <span className={`flex shrink-0 items-center gap-1 rounded-md border px-1.5 py-0.5 font-medium ${ui.cls}`}>
                    <StIcon className={`h-3 w-3 ${p.status === "posting" ? "animate-spin" : ""}`} />
                    {t(ui.key)}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">
                    {plats.map((pl) => t(`social.plat.${pl}` as Parameters<typeof t>[0])).join("، ")}
                    {p.status === "scheduled" && p.scheduledAt && (
                      <span className="block text-[10px] text-blue-600">
                        {t("publish.scheduledFor").replace("{time}", new Date(p.scheduledAt).toLocaleString())}
                      </span>
                    )}
                    {p.status === "failed" && p.errorMessage && (
                      <span className="block truncate text-[10px] text-red-500" title={p.errorMessage}>
                        {p.errorMessage}
                      </span>
                    )}
                  </span>
                  {p.status === "failed" && (
                    <button
                      type="button"
                      disabled={isRetrying}
                      onClick={() => retryMutation.mutate({ postId: p.id })}
                      className="press-scale flex shrink-0 items-center gap-1 rounded-md border border-border bg-card px-2 py-1 font-medium text-secondary transition-colors hover:bg-muted disabled:opacity-60"
                    >
                      {isRetrying ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <RotateCw className="h-3 w-3" />
                      )}
                      {isRetrying ? t("publish.retrying") : t("publish.retry")}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
