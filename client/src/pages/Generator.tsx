import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MODES, TYPES, PLATS, TONES, MULTI_OUTPUT_TYPES, HURR_COLORS, modeLabelT, modeDetailT, typeLabelT, platLabelT, toneLabelT } from "@/lib/catalog";
import { LANGUAGES as DESIGN_LANGS } from "@shared/languages";
import { useT, useI18n } from "@/contexts/I18nContext";
import {
  Wand2,
  Loader2,
  Sparkles,
  ImageIcon,
  AlertCircle,
  Lightbulb,
  Download,
  CreditCard,
  Upload,
  X,
  Package,
  RefreshCw,
  Library,
  Camera,
  Check,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { saveOrShareImage } from "@/lib/saveImage";
import ServiceCatalogNotice from "@/components/ServiceCatalogNotice";
import { toast } from "sonner";
import { formatDateSafe } from "@/lib/format";
import { buildOfferText } from "@/lib/buildOfferText";
import { StudioIcon } from "@/components/StudioIcon";
import { getDeviceFingerprint } from "@/lib/deviceFingerprint";

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// شكل شريحة الكاروسيل/الإعلان الترويجي كما تصل من الخادم (JSON مخزّن في السجل)
type SlideLite = { index: number; status: string; url?: string | null; angle?: string | null };

// تحليل آمن لحقل carouselSlides (قد يكون null أو نص JSON)
function parseSlides(raw: unknown): SlideLite[] {
  if (!raw || typeof raw !== "string") return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .map((s) => ({
        index: Number(s.index ?? 0),
        status: String(s.status ?? "pending"),
        url: s.url ?? null,
        angle: typeof s.angle === "string" ? s.angle : null,
      }))
      .sort((a, b) => a.index - b.index);
  } catch {
    return [];
  }
}

// قائمة العملات (دول الخليج + الدولار) + خيار "أخرى". labelKey مفتاح ترجمة العرض فقط.
const CURRENCIES: { value: string; labelKey: string }[] = [
  { value: "USD", labelKey: "gen.cur.USD" },
  { value: "SAR", labelKey: "gen.cur.SAR" },
  { value: "AED", labelKey: "gen.cur.AED" },
  { value: "KWD", labelKey: "gen.cur.KWD" },
  { value: "QAR", labelKey: "gen.cur.QAR" },
  { value: "BHD", labelKey: "gen.cur.BHD" },
  { value: "OMR", labelKey: "gen.cur.OMR" },
  { value: "OTHER", labelKey: "gen.cur.OTHER" },
];

export default function Generator() {
  const { data: biz, isLoading: bizLoading } = trpc.business.get.useQuery();
  const { data: eligibility } = trpc.content.eligibility.useQuery();
  const { data: status } = trpc.account.status.useQuery();
  const utils = trpc.useUtils();
  const [, navigate] = useLocation();

  // قد تصل «وصفة» جاهزة من المعرض العام عبر sessionStorage (زر «جرّب هذه الوصفة»)
  // نقرأها مرة واحدة عند التهيئة ثم نمسحها. المنصة/المقاس يبقيان حرّين للمستخدم.
  const prefill = (() => {
    try {
      const raw = sessionStorage.getItem("almosaem.recipePrefill");
      if (!raw) return null;
      sessionStorage.removeItem("almosaem.recipePrefill");
      const p = JSON.parse(raw) as { mode?: string; type?: string; tone?: string; idea?: string; platform?: string; retry?: boolean };
      return p && typeof p === "object" ? p : null;
    } catch {
      return null;
    }
  })();

  const [idea, setIdea] = useState(prefill?.idea ?? "");
  const [type, setType] = useState(prefill?.type ?? "snap");
  const [mode, setMode] = useState(prefill?.mode ?? "inqilab");
  // المنصة لا تُحدَّد تلقائياً — يجب على العميل اختيارها يدوياً في كل مرة ("" = لا اختيار).
  const [platform, setPlatform] = useState(prefill?.platform ?? "");
  const [tone, setTone] = useState(prefill?.tone ?? "مضحكة وخفيفة");
  // نمط "بلا قيود": اللون الفاخر المختار (إجباري)
  const [colorHint, setColorHint] = useState<string>("");
  // ترجمة عرض خيارات الإعلان الترويجي (القيمة العربية تبقى معرّفاً منطقياً)
  const t = useT();
  const { lang: uiLang } = useI18n();
  // لغة النص المرئي على التصميم. الاختيار التلقائي يتبع لغة الواجهة: العميل الإنجليزي ← en، العربي ← ar.
  const [designLang, setDesignLang] = useState<string>(uiLang === "en" ? "en" : "ar");
  // نص شهادة العميل الحقيقية (يدخله المستخدم بنفسه — لأن نوع شهادة العميل فقط)
  const [testimonialText, setTestimonialText] = useState("");
  // تفاصيل العرض السعري (يدخلها المستخدم — لأن نوع عرض سعري فقط)
  // حقول منفصلة بدل المربع النصي الحر
  const [offerProductName, setOfferProductName] = useState("");
  const [offerExtras, setOfferExtras] = useState("");
  const [offerOldPrice, setOfferOldPrice] = useState("");
  const [offerNewPrice, setOfferNewPrice] = useState("");
  // تُهيّأ من آخر عملة استخدمها العميل (محفوظة في المتصفح) لتظهر مختارة في المرة القادمة
  const [offerCurrency, setOfferCurrency] = useState<string>(() => {
    try {
      return localStorage.getItem("almosaem.offerCurrency") || "";
    } catch {
      return "";
    }
  });
  const [offerCurrencyOther, setOfferCurrencyOther] = useState<string>(() => {
    try {
      return localStorage.getItem("almosaem.offerCurrencyOther") || "";
    } catch {
      return "";
    }
  });

  // صورة المنتج لهذا التوليد (تتغير في كل مرة لنشاطات المنتجات)
  const [productImageUrl, setProductImageUrl] = useState<string | null>(null);
  const [uploadingProduct, setUploadingProduct] = useState(false);
  const productInputRef = useRef<HTMLInputElement>(null);
  // الالتقاط بالكاميرا (الجوال): input منفصل بسمة capture
  const productCameraRef = useRef<HTMLInputElement>(null);
  // منتقي مكتبة المنتجات/الخدمات
  const [libOpen, setLibOpen] = useState(false);
  // تنبيه تشويقي لعلامات الخدمة عند محاولة استخدام كتالوج/رفع منتج
  const [showServiceCatalogNotice, setShowServiceCatalogNotice] = useState(false);
  // اسم العنصر المختار من المكتبة (لعرضه ولإرساله للخادم كحقن دقيق)
  const [selectedProductName, setSelectedProductName] = useState<string | null>(null);
  // معلومات التواصل المرتبطة بالعنصر المختار (تُعرض أسفل يسار التصميم عند وجودها).
  const [selectedContact, setSelectedContact] = useState<{
    price?: string | null;
    currency?: string | null;
    phone?: string | null;
    website?: string | null;
  } | null>(null);
  const { data: libraryProducts } = trpc.products.list.useQuery(undefined, {
    enabled: !!biz,
  });

  const uploadMutation = trpc.uploads.uploadImage.useMutation();

  // حالة التوليد غير المتزامن: نحتفظ بمعرّف السجل الجاري والصورة الناتجة.
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [resultImageUrl, setResultImageUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [downloading, setDownloading] = useState<string | null>(null);

  // حفظ/مشاركة الصورة بأعلى جودة — على الجوال يفتح ورقة المشاركة (حفظ مباشر للاستوديو)
  async function downloadImage(url: string, name: string) {
    try {
      setDownloading(url);
      const how = await saveOrShareImage(url, name);
      if (how === "downloaded") toast.success(t("gen.toast.saved"));
      else if (how === "opened") toast.message(t("gen.toast.longPress"));
    } catch {
      window.open(url, "_blank");
      toast.message(t("gen.toast.longPress"));
    } finally {
      setDownloading(null);
    }
  }
  // حالة النواتج المتعددة (كاروسيل): روابط النواتج المكتملة + مؤشر التقدّم
  const [carouselUrls, setCarouselUrls] = useState<string[]>([]);
  const [carouselDone, setCarouselDone] = useState(0);
  const isCarousel = type === "carousel";
  // قاعدة: انستقرام لا يقبل الكاروسيل بقياس الستوري — يُمنع ig_story مع الكاروسيل ويُحوّل تلقائياً إلى ig_post.
  // اختيار نوع المحتوى: عند التحويل إلى كاروسيل والمنصة ستوري انستقرام، نحوّلها تلقائياً إلى بوست انستقرام.
  const handleSelectType = (typeId: string) => {
    setType(typeId);
    if (typeId === "carousel" && platform === "ig_story") {
      setPlatform("ig_post");
      toast.message(t("gen.carousel.storyBlocked"));
    }
  };
  // اختيار المنصة: يُمنع اختيار ستوري انستقرام أثناء نوع الكاروسيل (يبقى الاختيار على بوست).
  const handleSelectPlatform = (platformId: string) => {
    if (isCarousel && platformId === "ig_story") {
      toast.message(t("gen.carousel.storyBlocked"));
      return;
    }
    setPlatform(platformId);
  };
  // الأنواع متعددة النواتج (تولّد 3 تصاميم تسلسلياً)
  const isMultiOutput = !!MULTI_OUTPUT_TYPES[type];
  const multiInfo = MULTI_OUTPUT_TYPES[type];

  const pollMutation = trpc.content.pollStatus.useMutation();

  // عند الوصول من زر «إعادة التوليد» (الاستوديو/السجل): الحقول المتاحة مُعبّأة مسبقاً.
  // نُظهر تذكيراً لطيفاً لإكمال أي تفاصيل ناقصة (صورة المنتج/نص الشهادة/تفاصيل العرض) قبل التوليد.
  useEffect(() => {
    if (prefill?.retry) {
      toast.message(t("gen.retry.prefilled"));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleProductFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      toast.error(t("gen.toast.sizeExceed"));
      return;
    }
    setUploadingProduct(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const { url } = await uploadMutation.mutateAsync({ dataUrl, kind: "product", fileName: file.name });
      setProductImageUrl(url);
      toast.success(t("gen.toast.uploaded"));
    } catch (e) {
      // نعرض رسالة مترجمة موحّدة بدل رسالة الخادم العربية الخام (تجاوز الحجم/الصيغة)
      toast.error(t("gen.toast.uploadFail"));
    } finally {
      setUploadingProduct(false);
    }
  };

  // اختيار عنصر من مكتبة المنتجات/الخدمات: يملأ الصورة والاسم، ويُكمل المربع الكتابي إن كان فارغاً.
  const handlePickFromLibrary = (p: {
    name: string;
    description?: string | null;
    imageUrl?: string | null;
    price?: string | null;
    currency?: string | null;
    phone?: string | null;
    website?: string | null;
  }) => {
    if (p.imageUrl) setProductImageUrl(p.imageUrl);
    setSelectedProductName(p.name);
    // تخزين معلومات التواصل (إن وُجدت) لتُمرّر إلى التوليد.
    setSelectedContact({
      price: p.price ?? null,
      currency: p.currency ?? null,
      phone: p.phone ?? null,
      website: p.website ?? null,
    });
    // ملء المربع الكتابي تلقائياً إذا كان فارغاً (لا ندوس على نص المستخدم)
    if (!idea.trim()) {
      const composed = p.description?.trim()
        ? `${p.name} — ${p.description.trim()}`
        : p.name;
      setIdea(composed);
    }
    setLibOpen(false);
    toast.success(t("gen.product.pickedFromLibrary"));
  };

  const generateMutation = trpc.content.generate.useMutation({
    onSuccess: (data) => {
      utils.content.list.invalidate();
      utils.content.eligibility.invalidate();
      utils.account.status.invalidate();
      // بدأ الإرسال بنجاح — لا ننتظر هنا، ننقل المستخدم إلى الاستوديو
      // حيث يكمل التوليد في الخلفية مع عدّاد لكل عنصر واستئناف تلقائي من قاعدة البيانات.
      setResultImageUrl(null);
      setPendingId(null);
      setIsGenerating(false);
      toast.success(t("gen.toast.started"));
      navigate("/app/studio");
    },
    onError: (e) => {
      setIsGenerating(false);
      toast.error(e.message || t("gen.toast.genFail"));
    },
  });

  // استطلاع دوري لحالة التوليد حتى تكتمل الصورة أو يفشل.
  useEffect(() => {
    if (pendingId == null) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    const tick = async () => {
      try {
        const res = await pollMutation.mutateAsync({ id: pendingId });
        if (cancelled) return;
        // تحديث تقدّم النواتج المتعددة (عدد المكتمل + روابطها + زواياها) أثناء التوليد
        {
          const slides = parseSlides(res.content.carouselSlides);
          if (slides.length > 0) {
            const doneSlides = slides.filter((s) => s.status === "done" && s.url);
            setCarouselDone(doneSlides.length);
            setCarouselUrls(doneSlides.map((s) => s.url as string));
          }
        }
        if (res.status === "done") {
          const slides = parseSlides(res.content.carouselSlides);
          if (slides.length > 0) {
            const completed = slides.filter((s) => s.url);
            setCarouselUrls(completed.map((s) => s.url as string));
            setCarouselDone(completed.length);
          }
          setResultImageUrl(res.content.resultImageUrl ?? null);
          setIsGenerating(false);
          setPendingId(null);
          utils.content.list.invalidate();
          toast.success(t("gen.toast.ready"));
          return;
        }
        if (res.status === "failed") {
          setIsGenerating(false);
          setPendingId(null);
          utils.content.list.invalidate();
          toast.error(res.error || t("gen.toast.completeFail"));
          return;
        }
        // pending — استطلع مرة أخرى
        timer = setTimeout(tick, 4000);
      } catch {
        if (cancelled) return;
        // خطأ عابر — أعد المحاولة
        timer = setTimeout(tick, 5000);
      }
    };

    timer = setTimeout(tick, 3000);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingId]);

  // تصفية الأنماط حسب نوع النشاط (مطابق لمنطق الأداة الأصلية: all/service/product)
  const availableModes = useMemo(() => {
    if (!biz) return MODES;
    return MODES.filter((m) => m.for === "all" || m.for === biz.heroType);
  }, [biz]);

  const handleGenerate = () => {
    // عند رأي العميل: نص الرأي هو المحتوى الأساسي، والفكرة اختيارية
    const isTestimonial = type === "testimonial";
    if (isTestimonial && !testimonialText.trim()) {
      toast.error(t("gen.toast.needTestimonial"));
      return;
    }
    if (!isTestimonial && !idea.trim()) {
      toast.error(t("gen.toast.needIdea"));
      return;
    }
    if (!availableModes.some((m) => m.id === mode)) {
      toast.error(t("gen.toast.needMode"));
      return;
    }
    if (!platform) {
      toast.error(t("gen.toast.needPlatform"));
      return;
    }
    // لرأي العميل: إن تُركت الفكرة فارغة نستخدم نص الرأي كأساس للتوليد
    const effectiveIdea =
      isTestimonial && !idea.trim() ? testimonialText.trim() : idea.trim();
    // بناء نص العرض المدمج من الحقول المنفصلة
    const resolvedCurrency =
      offerCurrency === "OTHER" ? offerCurrencyOther.trim() : offerCurrency;
    // حفظ آخر عملة مستخدمة لتظهر مختارة لاحقاً (فقط عند اختيار فعلي)
    if (type === "offer" && offerCurrency) {
      try {
        localStorage.setItem("almosaem.offerCurrency", offerCurrency);
        if (offerCurrency === "OTHER") {
          localStorage.setItem("almosaem.offerCurrencyOther", offerCurrencyOther.trim());
        }
      } catch {
        // تجاهل فشل التخزين (وضع خاص/حظر الكوكيز)
      }
    }
    const composedOfferText = buildOfferText({
      product: offerProductName,
      extras: offerExtras,
      oldPrice: offerOldPrice,
      newPrice: offerNewPrice,
      currency: resolvedCurrency,
    });
    setIsGenerating(true);
    setResultImageUrl(null);
    setPendingId(null);
    setCarouselUrls([]);
    setCarouselDone(0);
    generateMutation.mutate({
      idea: effectiveIdea,
      type,
      mode,
      platform,
      tone: tone || undefined,
      lang: designLang || undefined,
      colorHint: mode === "hurr" ? (colorHint || undefined) : undefined,
      productImageUrl: productImageUrl || undefined,
      selectedProductName: selectedProductName || undefined,
      contactPrice: selectedContact?.price || undefined,
      contactCurrency: selectedContact?.currency || undefined,
      contactPhone: selectedContact?.phone || undefined,
      contactWebsite: selectedContact?.website || undefined,
      testimonialText: isTestimonial ? testimonialText.trim() : undefined,
      offerText: type === "offer" && composedOfferText ? composedOfferText : undefined,
      fingerprint: getDeviceFingerprint(),
    });
  };

  // إعادة التوليد بنفس المدخلات الحالية لإنتاج نتيجة مختلفة
  const handleRegenerate = () => {
    if (isGenerating || generateMutation.isPending || blocked) return;
    handleGenerate();
  };

  const isProduct = biz?.heroType === "product";
  const isService = biz?.heroType === "service";
  // لعلامات الخدمة: لا نُخفي أزرار المنتج، بل نعترض النقر ونُظهر تنبيهاً تشويقياً.
  // تعيد true إذا اعتُرض (أي يجب إيقاف الإجراء الأصلي).
  const guardServiceCatalog = (): boolean => {
    if (isService) {
      setShowServiceCatalogNotice(true);
      return true;
    }
    return false;
  };

  if (bizLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!biz) {
    return (
      <div className="mx-auto max-w-xl">
        <div className="rounded-2xl border border-border bg-card p-8 text-center soft-shadow">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-primary">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-secondary">{t("gen.setup.title")}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("gen.setup.desc")}
          </p>
          <Link href="/app/business">
            <Button className="press-scale mt-6">{t("gen.setup.cta")}</Button>
          </Link>
        </div>
      </div>
    );
  }

  // شريط حالة الأهلية
  const eligibilityBanner = () => {
    if (!eligibility) return null;
    if (eligibility.allowed) {
      if (eligibility.isFree) {
        // بناءً على طلب المالك: لا نعرض بانر «وضع التجربة المجانية».
        return null;
      }
      if (eligibility.willCharge && eligibility.willCharge > 0) {
        // بناءً على طلب المالك: لا نعرض رسالة خصم لكل تصميم قبل التوليد
        // (تجنّب إرباك المستخدم في البداية). الخصم يظهر فعلياً عند أول توليد.
        return null;
      }
      // صاحب أعمال مشترك (حصة)
      return (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm text-secondary">
          <CreditCard className="h-4 w-4 text-primary" />
          {status && status.planTier !== "none"
            ? t("gen.elig.planActive", {
                count: String(status.quotaRemaining),
                extra: status.extraImages > 0 ? t("gen.elig.extraSuffix", { count: String(status.extraImages) }) : "",
                renew: status.renewsAt ? t("gen.elig.renewSuffix", { date: formatDateSafe(status.renewsAt) }) : "",
              })
            : t("gen.elig.subActive")}
        </div>
      );
    }
    // غير مسموح — تُبنى الرسالة محلياً عبر t() لتُترجم بالعربية والإنجليزية
    // (رسالة الخادم العربية تبقى للاختبارات؛ الواجهة لا تعتمد عليها للعرض)
    const isCredit = eligibility.reason === "NEED_CREDIT";
    const isBlockedFree = eligibility.reason === "FREE_TYPE_BLOCKED";
    const eligMsg = isBlockedFree
      ? t("gen.elig.freeBlocked")
      : isMultiOutput
        ? t("gen.elig.needCreditMulti", { amount: String((multiInfo?.count ?? 3)), count: String(multiInfo?.count ?? 3) })
        : t("gen.elig.needCredit");
    return (
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-accent px-4 py-3 text-sm">
        <span className="flex items-center gap-2 text-secondary">
          <AlertCircle className="h-4 w-4 text-primary" />
          {eligMsg}
        </span>
        {(isCredit || isBlockedFree) && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" className="press-scale" onClick={() => navigate("/app/credits")}>
              {t("gen.elig.topup")}
            </Button>
            <Button size="sm" variant="outline" className="press-scale bg-card" onClick={() => navigate("/app/subscription")}>
              {t("gen.elig.viewPlans")}
            </Button>
          </div>
        )}
      </div>
    );
  };

  const blocked = eligibility ? !eligibility.allowed : false;

  return (
    <div className="mx-auto max-w-6xl">
      <ServiceCatalogNotice
        open={showServiceCatalogNotice}
        onOpenChange={setShowServiceCatalogNotice}
        brandName={biz?.name}
      />
      {/* شعار الرصيد الترحيبي: يظهر فقط طالما بقي رصيد ترحيبي (غير مشترك)، ويختفي عند نفاده */}
      {status && status.planTier === "none" && status.freeRemaining > 0 && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-gradient-to-l from-accent to-accent/40 px-5 py-4 soft-shadow">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-secondary">
                {t("gen.welcomeBanner.title", { amount: status.freeBalance.toFixed(2) })}
              </p>
              <p className="text-xs text-muted-foreground">
                {t("gen.welcomeBanner.sub", { count: String(status.freeRemaining) })}
              </p>
            </div>
          </div>
        </div>
      )}
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white">
          <Wand2 className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <h1 className="font-display text-2xl font-extrabold text-secondary">{t("gen.title")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("gen.forBusiness")} <span className="font-semibold text-primary">{biz.name}</span> · {biz.heroType === "product" ? t("brands.product") : t("brands.service")}
          </p>
        </div>
        {status && (
          <div className="hidden rounded-xl border border-border bg-card px-4 py-2 text-center sm:block">
            {status.planTier !== "none" ? (
              <>
                <p className="text-[10px] text-muted-foreground">{t("gen.stat.quota")}</p>
                <p className="font-display text-lg font-bold text-secondary">
                  {status.quotaRemaining}
                  <span className="text-[10px] font-medium text-muted-foreground">/{status.quotaTotal}</span>
                </p>
                {status.extraImages > 0 && (
                  <p className="mt-0.5 text-[10px] text-muted-foreground">{t("gen.stat.extra", { count: String(status.extraImages) })}</p>
                )}
              </>
            ) : (
              <>
                <p className="text-[10px] text-muted-foreground">{t("gen.stat.credit")}</p>
                <p className="font-display text-lg font-bold text-secondary">${status.totalBalance.toFixed(2)}</p>
              </>
            )}
            {status.planTier === "none" && status.freeBalance > 0 && (
              <p className="mt-0.5 text-[10px] font-semibold text-primary">{t("gen.stat.freeIncluded", { amount: status.freeBalance.toFixed(2), count: String(status.freeRemaining) })}</p>
            )}
            {status.planTier !== "none" && status.freeRemaining > 0 && (
              <p className="mt-0.5 text-[10px] font-semibold text-primary">{t("gen.stat.freeRemaining", { count: String(status.freeRemaining) })}</p>
            )}
          </div>
        )}
      </div>

      {eligibilityBanner()}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Controls */}
        <div className="space-y-6 lg:col-span-3">
          {/* Type */}
          <div className="rounded-2xl border border-border bg-card p-6 soft-shadow">
            <label className="mb-3 block text-sm font-semibold text-secondary">{t("gen.type.label")}</label>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-3">
              {TYPES.map((typ) => (
                <button
                  key={typ.id}
                  onClick={() => handleSelectType(typ.id)}
                  className={`press-scale flex flex-col items-center gap-1 rounded-xl border-2 py-3 text-xs font-semibold transition-colors ${
                    type === typ.id
                      ? "border-primary bg-accent text-primary"
                      : "border-border bg-card text-muted-foreground hover:border-primary/40"
                  }`}
                >
                  <StudioIcon name={typ.id} active={type === typ.id} />
                  {typeLabelT(t, typ.id)}
                </button>
              ))}
            </div>

            {multiInfo && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-amber-800">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
                <p className="text-xs font-medium leading-relaxed">{multiInfo.note}</p>
              </div>
            )}

            {/* تحذير: الكاروسيل غير متاح على الرصيد المجاني */}
            {isCarousel &&
              status &&
              status.planTier === "none" &&
              status.creditBalance <= 0 && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-primary/30 bg-accent p-3 text-secondary">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <p className="text-xs font-medium leading-relaxed">{t("gen.freeTypeBlocked")}</p>
                </div>
              )}

            {type === "testimonial" && (
              <div className="mt-4 rounded-xl border border-primary/30 bg-accent/40 p-4">
                <label className="mb-2 block text-sm font-semibold text-secondary">
                  {t("gen.testimonial.label")}
                </label>
                <Textarea
                  value={testimonialText}
                  onChange={(e) => setTestimonialText(e.target.value)}
                  maxLength={1000}
                  rows={3}
                  placeholder={t("gen.testimonial.placeholder")}
                />
                <p className="mt-2 text-xs text-muted-foreground">
                  {t("gen.testimonial.note")}
                </p>
              </div>
            )}

          </div>

          {/* Platform */}
          <div className="rounded-2xl border border-border bg-card p-6 soft-shadow">
            <label className="mb-3 block text-sm font-semibold text-secondary">{t("gen.platform.label")}</label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {PLATS.map((p) => {
                const isDisabled = (isCarousel && p.id === "ig_story") || !!p.disabled;
                const label = platLabelT(t, p.id);
                const parts = label.includes("—") ? label.split("—") : null;

                // أيقونات SVG بحجم ثابت
                const icons: Record<string, React.ReactNode> = {
                  instagram: (
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                      <defs>
                        <radialGradient id="ig-g" cx="30%" cy="107%" r="150%">
                          <stop offset="0%" stopColor="#fdf497"/>
                          <stop offset="5%" stopColor="#fdf497"/>
                          <stop offset="45%" stopColor="#fd5949"/>
                          <stop offset="60%" stopColor="#d6249f"/>
                          <stop offset="90%" stopColor="#285AEB"/>
                        </radialGradient>
                      </defs>
                      <rect width="24" height="24" rx="12" fill="url(#ig-g)"/>
                      <circle cx="12" cy="12" r="4.5" stroke="white" strokeWidth="1.8" fill="none"/>
                      <circle cx="17.5" cy="6.5" r="1.2" fill="white"/>
                    </svg>
                  ),
                  tiktok: (
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                      <rect width="24" height="24" rx="12" fill="#010101"/>
                      <rect width="24" height="24" rx="12" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1"/>
                      <path d="M15.5 4h-2v8.5a2 2 0 11-2-2v-2a4 4 0 104 4V8.5a6 6 0 003.5 1.1V7.1A3.5 3.5 0 0115.5 4z" fill="white"/>
                      <path d="M15.5 4h-2v8.5a2 2 0 11-2-2v-2a4 4 0 104 4V8.5a6 6 0 003.5 1.1V7.1A3.5 3.5 0 0115.5 4z" fill="#69C9D0" opacity="0.5"/>
                    </svg>
                  ),
                  twitter: (
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                      <rect width="24" height="24" rx="12" fill="#000"/>
                      <rect width="24" height="24" rx="12" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="1"/>
                      <path d="M6 6l4.8 6.4L6 18h1.5l3.6-4.2L14.5 18H18l-5-6.7L17.8 6h-1.5l-3.3 3.8L9.5 6H6z" fill="white"/>
                    </svg>
                  ),
                  facebook: (
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                      <rect width="24" height="24" rx="12" fill="#1877F2"/>
                      <path d="M13.5 8.5H15V6h-1.5C11.6 6 10.5 7.1 10.5 9v1H9v2.5h1.5V18h2.5v-5.5H15l.5-2.5h-2.5V9c0-.3.2-.5.5-.5z" fill="white"/>
                    </svg>
                  ),
                  linkedin: (
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                      <rect width="24" height="24" rx="12" fill="#0A66C2"/>
                      <rect x="6" y="9" width="2.5" height="9" fill="white"/>
                      <circle cx="7.25" cy="6.75" r="1.5" fill="white"/>
                      <path d="M11 9h2.5v1.3C14 9.5 14.8 9 16 9c2 0 3 1.2 3 3.5V18h-2.5v-5c0-1.2-.5-1.8-1.5-1.8s-1.5.6-1.5 1.8V18H11V9z" fill="white"/>
                    </svg>
                  ),
                  snapchat: (
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                      <rect width="24" height="24" rx="12" fill="#FFFC00"/>
                      <path d="M12 5c-2.2 0-4 1.8-4 4v1.5c-.4.1-.8.4-.8.8 0 .5.5.8 1 .9-.3.7-.9 1.3-1.7 1.6-.2.1-.3.3-.1.5.5.4 1.2.5 1.8.6.1.3.3.5.6.5.4 0 .8-.1 1.2-.1.5 0 1 .3 1.5.5.1 0 .2.1.3.1.1 0 .2 0 .3-.1.5-.2 1-.5 1.5-.5.4 0 .8.1 1.2.1.3 0 .5-.2.6-.5.6-.1 1.3-.2 1.8-.6.2-.2.1-.4-.1-.5-.8-.3-1.4-.9-1.7-1.6.5-.1 1-.4 1-.9 0-.4-.4-.7-.8-.8V9c0-2.2-1.8-4-4-4z" fill="#000"/>
                    </svg>
                  ),
                };

                const baseBtn = `press-scale rounded-xl border-2 transition-colors flex flex-col items-center justify-center gap-1.5 py-3 px-2 min-h-[68px] text-[11px] font-semibold`;
                const activeClass = `border-primary bg-accent text-primary`;
                const normalClass = `border-border bg-card text-muted-foreground hover:border-primary/40`;
                const disabledClass = `cursor-not-allowed border-border bg-muted/40 text-muted-foreground/40 opacity-50`;
                const stateClass = isDisabled ? disabledClass : platform === p.id ? activeClass : normalClass;

                // ستوري وبوست: اسم القياس + أيقونتا انستقرام وتيك توك جنباً
                if (parts && (p.id === "ig_story" || p.id === "ig_post")) {
                  return (
                    <button key={p.id} onClick={() => !isDisabled && handleSelectPlatform(p.id)} disabled={isDisabled}
                      title={isCarousel && p.id === "ig_story" ? t("gen.carousel.storyBlocked") : undefined}
                      className={`${baseBtn} ${stateClass}`}>
                      <span className="text-[15px] font-bold tracking-tight">{parts[0].trim()}</span>
                      <span className="flex items-center gap-2">
                        {icons.instagram}
                        {icons.tiktok}
                      </span>
                    </button>
                  );
                }

                // منصات بأيقونة + اسم
                const iconMap: Record<string, keyof typeof icons> = {
                  twitter: "twitter",
                  facebook: "facebook",
                  linkedin: "linkedin",
                  snapchat: "snapchat",
                };

                if (iconMap[p.id]) {
                  return (
                    <button key={p.id} onClick={() => !isDisabled && handleSelectPlatform(p.id)} disabled={isDisabled}
                      className={`${baseBtn} ${stateClass}`}>
                      {icons[iconMap[p.id]]}
                      <span>{label}</span>
                    </button>
                  );
                }

                // تيك توك فيديو + ريلز: نص فقط
                return (
                  <button key={p.id} onClick={() => !isDisabled && handleSelectPlatform(p.id)} disabled={isDisabled}
                    className={`${baseBtn} ${stateClass}`}>
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tone */}
          <div className="rounded-2xl border border-border bg-card p-6 soft-shadow">
            <label className="mb-3 block text-sm font-semibold text-secondary">{t("gen.tone.label")}</label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {TONES.map((tone2) => (
                <button
                  key={tone2.id || "default"}
                  onClick={() => setTone(tone2.id)}
                  className={`press-scale flex flex-col items-center gap-1 rounded-xl border-2 py-3 text-xs font-semibold transition-colors ${
                    tone === tone2.id
                      ? "border-primary bg-accent text-primary"
                      : "border-border bg-card text-muted-foreground hover:border-primary/40"
                  }`}
                >
                  <StudioIcon name={tone2.id} active={tone === tone2.id} />
                  {toneLabelT(t, tone2.id)}
                </button>
              ))}
            </div>
          </div>

          {/* Modes */}
          <div className="rounded-2xl border border-border bg-card p-6 soft-shadow">
            <label className="mb-1 block text-sm font-semibold text-secondary">
              {t("gen.mode.label")}
            </label>
            <p className="mb-3 text-xs text-muted-foreground">
              {t("gen.mode.hint", { count: String(availableModes.length) })}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {availableModes.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  className={`press-scale rounded-xl border-2 p-3 text-right transition-colors ${
                    mode === m.id
                      ? "border-primary bg-accent"
                      : "border-border bg-card hover:border-primary/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-secondary">{modeLabelT(t, m.id)}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{modeDetailT(t, m.id)}</p>
                </button>
              ))}
            </div>

            {/* نمط "بلا قيود": اختيار اللون الفاخر إجباري */}
            {mode === "hurr" && (
              <div className="mt-5 border-t border-border pt-5">
                <label className="mb-1 block text-sm font-semibold text-secondary">
                  {t("gen.color.label")} <span className="text-primary">*</span>
                </label>
                <p className="mb-3 text-xs text-muted-foreground">{t("gen.color.hint")}</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {HURR_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setColorHint(c.id)}
                      className={`press-scale flex items-center gap-2 rounded-xl border-2 p-2 text-right transition-colors ${
                        colorHint === c.id
                          ? "border-primary bg-accent"
                          : "border-border bg-card hover:border-primary/40"
                      }`}
                    >
                      <span
                        className="h-6 w-6 shrink-0 rounded-full border border-black/10 shadow-sm"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span className="text-xs font-medium text-secondary">{c.ar}</span>
                    </button>
                  ))}
                </div>
                {!colorHint && (
                  <p className="mt-2 text-xs font-medium text-primary">{t("gen.color.required")}</p>
                )}
              </div>
            )}
          </div>

          {/* Product image upload (اختياري للجميع — تتغير في كل توليد) */}
          {(
            <div className="rounded-2xl border border-border bg-card p-6 soft-shadow">
              <label className="mb-3 flex items-center gap-2 text-sm font-semibold text-secondary">
                <Package className="h-4 w-4 text-primary" />
                {t("gen.product.label")} <span className="text-xs font-normal text-muted-foreground">{t("gen.optional")}</span>
              </label>
              <p className="mb-3 text-xs text-muted-foreground">
                {isProduct
                  ? t("gen.product.hintProduct")
                  : t("gen.product.hintService")}
              </p>
              <input
                ref={productInputRef}
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp"
                className="hidden"
                onChange={(e) => {
                  handleProductFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <input
                ref={productCameraRef}
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  handleProductFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              {productImageUrl ? (
                <div className="relative overflow-hidden rounded-xl border border-border">
                  <img src={productImageUrl} alt={t("gen.product.alt")} className="max-h-56 w-full object-contain bg-muted" />
                  <button
                    type="button"
                    onClick={() => { setProductImageUrl(null); setSelectedProductName(null); setSelectedContact(null); }}
                    className="press-scale absolute left-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-secondary/80 text-white hover:bg-secondary"
                    aria-label={t("gen.product.remove")}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => { if (guardServiceCatalog()) return; setLibOpen(true); }}
                    disabled={uploadingProduct}
                    className="press-scale flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/40 py-7 text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                  >
                    <Library className="h-6 w-6" />
                    <span className="text-xs font-semibold">{t("gen.product.fromLibrary")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { if (guardServiceCatalog()) return; productInputRef.current?.click(); }}
                    disabled={uploadingProduct}
                    className="press-scale flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/40 py-7 text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                  >
                    {uploadingProduct ? (
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    ) : (
                      <Upload className="h-6 w-6" />
                    )}
                    <span className="text-xs font-semibold">{uploadingProduct ? t("gen.product.uploading") : t("gen.product.upload")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { if (guardServiceCatalog()) return; productCameraRef.current?.click(); }}
                    disabled={uploadingProduct}
                    className="press-scale flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/40 py-7 text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                  >
                    <Camera className="h-6 w-6" />
                    <span className="text-xs font-semibold">{t("gen.product.capture")}</span>
                  </button>
                </div>
              )}
              {selectedProductName && (
                <div className="mt-3 flex items-center gap-2 rounded-lg bg-accent/50 px-3 py-2 text-xs text-secondary">
                  <Check className="h-3.5 w-3.5 text-primary" />
                  <span>{t("gen.product.selectedItem")}: <span className="font-semibold">{selectedProductName}</span></span>
                </div>
              )}
            </div>
          )}

          {/* تفاصيل العرض السعري — تظهر أسفل صورة المنتج وفوق المربع الكتابي (ليرى العميل المنتج أثناء الكتابة) */}
          {type === "offer" && (
            <div className="space-y-3 rounded-2xl border border-primary/30 bg-accent/40 p-6 soft-shadow">
              <label className="block text-sm font-semibold text-secondary">
                {t("gen.offer.label")} <span className="text-xs font-normal text-muted-foreground">{t("gen.offer.allOptional")}</span>
              </label>

              <div>
                <label className="mb-1 block text-xs font-medium text-secondary">{t("gen.offer.productName")}</label>
                <Input
                  value={offerProductName}
                  onChange={(e) => setOfferProductName(e.target.value)}
                  maxLength={120}
                  placeholder={t("gen.offer.productNamePlaceholder")}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-secondary">{t("gen.offer.extras")}</label>
                <Input
                  value={offerExtras}
                  onChange={(e) => setOfferExtras(e.target.value)}
                  maxLength={200}
                  placeholder={t("gen.offer.extrasPlaceholder")}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-secondary">{t("gen.offer.oldPrice")}</label>
                  <Input
                    value={offerOldPrice}
                    onChange={(e) => setOfferOldPrice(e.target.value)}
                    maxLength={20}
                    inputMode="decimal"
                    placeholder="1200"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-secondary">{t("gen.offer.newPrice")}</label>
                  <Input
                    value={offerNewPrice}
                    onChange={(e) => setOfferNewPrice(e.target.value)}
                    maxLength={20}
                    inputMode="decimal"
                    placeholder="900"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-secondary">{t("gen.offer.currency")}</label>
                <Select value={offerCurrency} onValueChange={setOfferCurrency}>
                  <SelectTrigger>
                    <SelectValue placeholder={t("gen.offer.currencyPlaceholder")} />
                  </SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {t(c.labelKey as Parameters<typeof t>[0])}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {offerCurrency === "OTHER" && (
                  <Input
                    className="mt-2"
                    value={offerCurrencyOther}
                    onChange={(e) => setOfferCurrencyOther(e.target.value)}
                    maxLength={20}
                    placeholder={t("gen.offer.currencyOtherPlaceholder")}
                  />
                )}
              </div>

              <p className="text-xs text-muted-foreground">
                {t("gen.offer.note")}
              </p>
            </div>
          )}

          {/* Idea (أسفل فوق زر التوليد مباشرة) */}
          <div className="rounded-2xl border border-border bg-card p-6 soft-shadow">
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-secondary">
              <Lightbulb className="h-4 w-4 text-primary" />
              {t("gen.idea.title")}
              {type === "testimonial" && (
                <span className="text-xs font-normal text-muted-foreground">{t("gen.idea.hintTestimonial")}</span>
              )}
              {isCarousel && (
                <span className="text-xs font-normal text-muted-foreground">{t("gen.idea.hintCarousel")}</span>
              )}
            </label>
            <Textarea
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder={
                type === "testimonial"
                  ? t("gen.idea.placeholderTestimonial")
                  : isCarousel
                    ? t("gen.idea.placeholderCarousel")
                    : type === "snap"
                      ? t("gen.idea.placeholderSnap")
                      : type === "beforeafter"
                        ? t("gen.idea.placeholderBeforeAfter")
                        : type === "faq"
                          ? t("gen.idea.placeholderFaq")
                          : type === "launch"
                            ? t("gen.idea.placeholderLaunch")
                              : type === "myth"
                                ? t("gen.idea.placeholderMyth")
                                : type === "occasion"
                                  ? t("gen.idea.placeholderOccasion")
                                  : t("gen.idea.placeholderDefault")
              }
              rows={3}
            />
          </div>

          {/* Design Language — لغة النص على التصميم (أسفل المربع الكتابي مباشرة قبل زر التوليد) */}
          <div className="rounded-2xl border border-border bg-card p-6 soft-shadow">
            <label className="mb-1 block text-sm font-semibold text-secondary">{t("gen.designLang.label")}</label>
            <p className="mb-3 text-xs text-muted-foreground">
              {t("gen.designLang.hint")}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {DESIGN_LANGS.map((l) => (
                <button
                  key={l.code}
                  onClick={() => setDesignLang(l.code)}
                  className={`press-scale flex flex-col items-center gap-1 rounded-xl border-2 py-2.5 text-xs font-semibold transition-colors ${
                    designLang === l.code
                      ? "border-primary bg-accent text-primary"
                      : "border-border bg-card text-muted-foreground hover:border-primary/40"
                  }`}
                >
                  <span className="text-lg">{l.flag}</span>
                  {uiLang === "ar" ? l.arabicName : l.nativeName}
                </button>
              ))}
            </div>
          </div>

          {/* Action */}
          <Button
            className="press-scale h-12 w-full text-base"
            onClick={handleGenerate}
            disabled={isGenerating || generateMutation.isPending || blocked || (mode === "hurr" && !colorHint)}
          >
            {isGenerating || generateMutation.isPending ? (
              <Loader2 className="ml-2 h-5 w-5 animate-spin" />
            ) : (
              <ImageIcon className="ml-2 h-5 w-5" />
            )}
            {isGenerating ? t("gen.generating") : resultImageUrl ? t("gen.regenerate") : t("gen.generate")}
          </Button>
        </div>
      </div>

      {/* منتقي كتالوج المنتجات */}
      <Dialog open={libOpen} onOpenChange={setLibOpen}>
        <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Library className="h-5 w-5 text-primary" />
              {t("gen.product.libraryTitle")}
            </DialogTitle>
          </DialogHeader>
          {(!libraryProducts || libraryProducts.length === 0) ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center text-muted-foreground">
              <Package className="h-10 w-10 opacity-40" />
              <p className="text-sm">{t("gen.product.libraryEmpty")}</p>
              <Link href="/app/products">
                <Button variant="outline" size="sm" className="border-primary/40 bg-accent text-primary" onClick={() => setLibOpen(false)}>
                  {t("gen.product.libraryManage")}
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {libraryProducts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handlePickFromLibrary(p)}
                  className="press-scale group flex flex-col overflow-hidden rounded-xl border border-border bg-card text-right transition-colors hover:border-primary/50"
                >
                  <div className="aspect-square w-full overflow-hidden bg-muted">
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                        <Package className="h-7 w-7" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-0.5 p-2">
                    <span className="truncate text-xs font-semibold text-secondary">{p.name}</span>
                    {p.description && (
                      <span className="truncate text-[11px] text-muted-foreground">{p.description}</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
