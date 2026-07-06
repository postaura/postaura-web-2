import { useState, useMemo, useEffect } from "react";
import { Link, useLocation } from "wouter";
import Seo from "@/components/Seo";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MODES, TYPES, PLATS, modeLabelT, typeLabelT, platLabelT, toneLabelT } from "@/lib/catalog";
import {
  Sparkles,
  Wand2,
  Eye,
  Layers,
  User,
  ArrowLeft,
  ImageIcon,
  Loader2,
} from "lucide-react";
import { parseSlides, coverImage } from "@/lib/galleryDisplay";
import { useT, useI18n } from "@/contexts/I18nContext";
import { SmartImage } from "@/components/SmartImage";
import { getSiteUrl } from "@/lib/site";

const ALL = "all";

export default function Gallery() {
  const t = useT();
  const { dir, lang } = useI18n();
  const [, navigate] = useLocation();
  const [mode, setMode] = useState<string>(ALL);
  const [type, setType] = useState<string>(ALL);
  const [platform, setPlatform] = useState<string>(ALL);
  const [openId, setOpenId] = useState<number | null>(null);

  const filters = useMemo(
    () => ({
      mode: mode === ALL ? undefined : mode,
      type: type === ALL ? undefined : type,
      platform: platform === ALL ? undefined : platform,
    }),
    [mode, type, platform],
  );

  const {
    data: pages,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = trpc.gallery.list.useInfiniteQuery(filters, {
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
  // تسطيح صفحات التحميل التدريجي.
  const items = pages?.pages.flatMap((p) => p.items);

  return (
    <div dir={dir} className="min-h-screen bg-background text-foreground">
      <Seo
        title={
          lang === "en"
            ? "Community gallery — AI-generated designs by Postaura users"
            : "معرض المجتمع — تصاميم أنشأها المستخدمون بالذكاء الاصطناعي"
        }
        description={
          lang === "en"
            ? "Browse the community gallery: real marketing designs and posts created by Postaura users. Discover the recipe behind each design and try it on your business."
            : "تصفّح معرض المجتمع: تصاميم ومنشورات تسويقية حقيقية أنشأها مستخدمو المنصة، اكتشف وصفة كل تصميم وجرّبها على نشاطك."
        }
        path="/gallery"
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            "@id": `${getSiteUrl()}/gallery#webpage`,
            name:
              lang === "en"
                ? "Postaura community gallery"
                : "معرض مجتمع Postaura",
            url: `${getSiteUrl()}/gallery`,
            inLanguage: lang === "en" ? "en" : "ar",
            isPartOf: { "@id": `${getSiteUrl()}/#website` },
            about:
              lang === "en"
                ? "Real AI-generated marketing designs created by Postaura users, with the recipe behind each design."
                : "تصاميم تسويقية حقيقية وُلّدت بالذكاء الاصطناعي بواسطة مستخدمي Postaura، مع وصفة كل تصميم.",
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: lang === "en" ? "Home" : "الرئيسية", item: `${getSiteUrl()}/` },
              { "@type": "ListItem", position: 2, name: lang === "en" ? "Community gallery" : "معرض المجتمع", item: `${getSiteUrl()}/gallery` },
            ],
          },
        ]}
      />
      {/* شريط علوي بسيط */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold">
            <Sparkles className="h-5 w-5 text-primary" />
            <span>{t("gallery.brand")}</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/">
              <Button variant="ghost" size="sm" className="gap-1">
                <ArrowLeft className="h-4 w-4" />
                {t("gallery.home")}
              </Button>
            </Link>
            <Link href="/app">
              <Button size="sm" className="gap-1">
                <Wand2 className="h-4 w-4" />
                {t("gallery.createYours")}
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="container py-8">
        {/* العنوان */}
        <div className="mb-6 text-center">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t("gallery.title")}</h1>
          <p className="mx-auto mt-2 max-w-2xl text-muted-foreground">
            {t("gallery.subtitle")}
          </p>
        </div>

        {/* الفلاتر */}
        <div className="mb-8 flex flex-wrap items-center justify-center gap-3">
          <Select value={mode} onValueChange={setMode}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder={t("gallery.filterStyle")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t("gallery.allStyles")}</SelectItem>
              {MODES.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {modeLabelT(t, m.id)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder={t("gallery.filterType")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t("gallery.allTypes")}</SelectItem>
              {TYPES.map((ty) => (
                <SelectItem key={ty.id} value={ty.id}>
                  {ty.em} {typeLabelT(t, ty.id)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={platform} onValueChange={setPlatform}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder={t("gallery.filterPlatform")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t("gallery.allPlatforms")}</SelectItem>
              {PLATS.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {platLabelT(t, p.id)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* المحتوى */}
        {isLoading ? (
          <div className="flex items-center justify-center py-24 text-muted-foreground">
            <Loader2 className="me-2 h-6 w-6 animate-spin" />
            {t("common.loading")}
          </div>
        ) : !items || items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-24 text-center">
            <ImageIcon className="mb-3 h-10 w-10 text-muted-foreground" />
            <p className="text-lg font-semibold">{t("gallery.emptyTitle")}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("gallery.emptyDesc")}
            </p>
            <Link href="/app" className="mt-4">
              <Button className="gap-1">
                <Wand2 className="h-4 w-4" />
                {t("gallery.startCreating")}
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((item) => {
              const img = coverImage(item);
              const isCarousel = item.type === "carousel";
              return (
                <button
                  key={item.id}
                  onClick={() => setOpenId(item.id)}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-start shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-muted/40">
                    {img ? (
                      // عرض كامل بلا علامة مائية — لكن بحماية ضد التحميل (لا زر تحميل)
                      <SmartImage
                        src={img}
                        alt={
                          lang === "en"
                            ? `AI-generated marketing design by Postaura: ${item.idea}`
                            : `تصميم تسويقي وُلّد بالذكاء الاصطناعي عبر Postaura: ${item.idea}`
                        }
                        loading="lazy"
                        className="h-full w-full select-none object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                        <ImageIcon className="h-8 w-8" />
                      </div>
                    )}
                    {isCarousel && (
                      <Badge className="absolute end-2 top-2 gap-1 bg-black/60 text-white hover:bg-black/60">
                        <Layers className="h-3 w-3" />
                        {t("gallery.carousel")}
                      </Badge>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-3">
                    <p className="line-clamp-2 text-sm font-semibold leading-snug">{item.idea}</p>
                    <div className="mt-auto flex flex-wrap items-center gap-1.5">
                      <Badge variant="secondary" className="text-[11px]">
                        {modeLabelT(t, item.mode)}
                      </Badge>
                      <Badge variant="outline" className="text-[11px]">
                        {typeLabelT(t, item.type)}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="line-clamp-1">{item.bizField || t("gallery.business")}</span>
                      <span className="flex items-center gap-1">
                        <Eye className="h-3 w-3" />
                        {item.views ?? 0}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {hasNextPage && (
          <div className="mt-8 flex justify-center">
            <Button
              variant="outline"
              className="gap-1"
              disabled={isFetchingNextPage}
              onClick={() => fetchNextPage()}
            >
              {isFetchingNextPage ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {t("design.loadMore")}
            </Button>
          </div>
        )}
      </main>

      {/* نافذة تفاصيل التصميم + الوصفة */}
      <GalleryDetail
        id={openId}
        onClose={() => setOpenId(null)}
        onTryRecipe={(recipe) => {
          try {
            sessionStorage.setItem("almosaem.recipePrefill", JSON.stringify(recipe));
          } catch {
            /* تجاهل */
          }
          navigate("/app");
        }}
      />
    </div>
  );
}

// ---- نافذة التفاصيل (تُحمّل العنصر الكامل وتزيد المشاهدات عند الفتح) ----

type Recipe = { mode: string; type: string; tone: string; idea: string };

function GalleryDetail({
  id,
  onClose,
  onTryRecipe,
}: {
  id: number | null;
  onClose: () => void;
  onTryRecipe: (recipe: Recipe) => void;
}) {
  const t = useT();
  const { dir, lang } = useI18n();
  const open = id !== null;
  const { data: item, isLoading } = trpc.gallery.item.useQuery(
    { id: id as number },
    { enabled: open },
  );
  const viewMutation = trpc.gallery.view.useMutation();
  const utils = trpc.useUtils();

  // زيادة عدّاد المشاهدات مرة واحدة عند فتح بطاقة جديدة
  useEffect(() => {
    if (id !== null) {
      viewMutation.mutate(
        { id },
        {
          onSuccess: () => {
            // تحديث القائمة (infinite) لإظهار العدّاد الجديد عند الإغلاق
            utils.gallery.list.invalidate();
          },
        },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const isMulti = item ? item.type === "carousel" : false;
  const slides = item && isMulti ? parseSlides(item.carouselSlides).filter((s) => s.url) : [];

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent dir={dir} className="max-h-[92vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-start">{t("gallery.detailsTitle")}</DialogTitle>
        </DialogHeader>

        {isLoading || !item ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="me-2 h-5 w-5 animate-spin" />
            {t("common.loading")}
          </div>
        ) : (
          <div className="space-y-5">
            {/* الصورة / الشرائح — عرض كامل بلا تحميل */}
            {isMulti && slides.length > 0 ? (
              <div>
                <div className="mb-2 flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <Layers className="h-4 w-4 text-primary" />
                  {t("gallery.slidesCount", { n: slides.length })}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {slides.map((s) => (
                    <div
                      key={s.index}
                      className="overflow-hidden rounded-xl border border-border bg-muted/40"
                    >
                      <SmartImage
                        src={s.url as string}
                        alt={t("design.slideN", { n: s.index + 1 })}
                        loading="eager"
                        className="aspect-square w-full select-none object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : item.resultImageUrl ? (
              <div className="overflow-hidden rounded-xl border border-border bg-muted/40">
                <SmartImage
                  src={item.resultImageUrl}
                  alt={
                    lang === "en"
                      ? `AI-generated marketing design by Postaura: ${item.idea}`
                      : `تصميم تسويقي وُلّد بالذكاء الاصطناعي عبر Postaura: ${item.idea}`
                  }
                  loading="eager"
                  className="mx-auto max-h-[60vh] w-full select-none object-contain"
                />
              </div>
            ) : null}

            {/* بطاقة الوصفة */}
            <div className="rounded-2xl border border-border bg-muted/30 p-4">
              <h3 className="mb-3 flex items-center gap-2 text-base font-bold">
                <Sparkles className="h-4 w-4 text-primary" />
                {t("gallery.recipe")}
              </h3>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                <Field label={t("gallery.fStyle")} value={modeLabelT(t, item.mode)} />
                <Field label={t("gallery.fType")} value={typeLabelT(t, item.type)} />
                <Field label={t("gallery.fTone")} value={toneLabelT(t, item.bizTone ?? "")} />
                <Field label={t("gallery.fPlatform")} value={platLabelT(t, item.platform)} />
                <Field label={t("gallery.fBizField")} value={item.bizField || "—"} />
                <Field label={t("gallery.fBizType")} value={item.bizHeroType || "—"} />
              </dl>
              <div className="mt-3 border-t border-border pt-3">
                <dt className="mb-1 text-xs text-muted-foreground">{t("gallery.fIdea")}</dt>
                <dd className="text-sm leading-relaxed">{item.idea}</dd>
              </div>
            </div>

            {/* اسم الصانع (اختياري) + المشاهدات */}
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              {item.showCreator && item.creatorName ? (
                <span className="flex items-center gap-1.5">
                  <User className="h-4 w-4" />
                  {t("gallery.by")} <span className="font-medium text-foreground">{item.creatorName}</span>
                </span>
              ) : (
                <span className="flex items-center gap-1.5">
                  <User className="h-4 w-4" />
                  {t("gallery.anonymous")}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Eye className="h-4 w-4" />
                {item.views ?? 0} {t("gallery.viewsLabel")}
              </span>
            </div>

            {/* زر جرّب الوصفة — لا زر تحميل (محظور للزوار) */}
            <Button
              size="lg"
              className="w-full gap-2"
              onClick={() =>
                onTryRecipe({
                  mode: item.mode,
                  type: item.type,
                  tone: item.bizTone ?? "",
                  idea: item.idea,
                })
              }
            >
              <Wand2 className="h-5 w-5" />
              {t("gallery.tryRecipe")}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              {t("gallery.tryRecipeHint")}
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
