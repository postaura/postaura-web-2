import { useEffect, useRef, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import ImageUpload from "@/components/ImageUpload";
import FontSelector from "@/components/FontSelector";
import { BrandColors } from "@/components/ColorField";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Loader2, Save, Building2, Info } from "lucide-react";
import { useLogin } from "@/contexts/LoginDialogContext";
import { useT } from "@/contexts/I18nContext";
import { useLocation } from "wouter";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Sparkles, Package, Settings, ArrowLeft } from "lucide-react";

type HeroType = "service" | "product";

export default function BusinessSetup() {
  const t = useT();
  const { openLogin } = useLogin();
  const utils = trpc.useUtils();
  const [, navigate] = useLocation();
  // ديالوج تحفيزي اختياري بعد إنشاء العلامة لأول مرة (يمكن تخطّيه)
  const [showProductsPrompt, setShowProductsPrompt] = useState(false);
  // تنبيه يظهر بعد إنشاء علامة «خدمة» جديدة: الكتالوج غير متاح للخدمات
  const [showServiceNotice, setShowServiceNotice] = useState(false);
  const { data: brandList } = trpc.business.list.useQuery();
  // وضع الإنشاء يتحقّق في حالتين:
  //  1) فتح الصفحة صراحةً بـ ?new=1 (مسار «إضافة علامة جديدة»).
  //  2) أوّل تسجيل: المستخدم بلا أي علامة محفوظة (brandList فارغ) ووصل للصفحة عبر /app/business.
  // بهذا يظهر تنبيه الخدمة/دعوة المنتجات في كل مسارات الإنشاء الأول وليس فقط ?new=1.
  const hasNewParam = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("new") === "1";
  const isNew = hasNewParam || (Array.isArray(brandList) && brandList.length === 0);
  // مراجع حيّة تُحدَّث في كل render؛ نقرؤها داخل onSuccess لتفادي قراءة قيم closure قديمة
  // (stale closure) عند تحديد ما إذا كان يجب إظهار تنبيه الخدمة أو دعوة المنتجات بعد الحفظ.
  const isNewRef = useRef(isNew);
  isNewRef.current = isNew;
  const heroTypeRef = useRef<HeroType>("service");
  const { data: biz, isLoading } = trpc.business.get.useQuery();
  const { data: status } = trpc.account.status.useQuery();
  const saveMutation = trpc.business.save.useMutation({
    onSuccess: () => {
      utils.business.get.invalidate();
      utils.business.list.invalidate();
      toast.success(t("biz.saved"));
      // عند إنشاء علامة جديدة:
      //  - نوع «خدمة» → تنبيه أن الكتالوج غير متاح للخدمات (متابعة للمولّد / تغيير لمنتج).
      //  - نوع «منتج» → دعوة إضافة المنتجات.
      // في وضع التعديل → انتقال مباشر إلى المولّد.
      if (isNewRef.current) {
        if (heroTypeRef.current === "service") setShowServiceNotice(true);
        else setShowProductsPrompt(true);
      } else {
        navigate("/app");
      }
    },
    onError: (err) => {
      if (err.data?.code === "UNAUTHORIZED") {
        toast.error(t("biz.sessionExpired"), {
          action: { label: t("app.login"), onClick: openLogin },
          duration: 8000,
        });
        return;
      }
      toast.error(t("biz.saveFailed"));
    },
  });

  const [name, setName] = useState("");
  const [heroType, setHeroType] = useState<HeroType>("service");
  const [field, setField] = useState("");
  const [description, setDescription] = useState("");
  const [colorPrimary, setColorPrimary] = useState("#87CEEB");
  const [colorSecondary, setColorSecondary] = useState("#FFFFFF");
  const [colorAccent, setColorAccent] = useState("#FFFFFF");
  const [logo, setLogo] = useState<{ url: string; key: string } | null>(null);
  // الافتراضي الذكي: خدمة → الشعار يتداخل (true) ، منتج → ألوان الهوية فقط (false).
  // البداية "خدمة" فالافتراضي true. يتغيّر تلقائياً عند تبديل النوع ما لم يلمسه المستخدم.
  const [useLogoColors, setUseLogoColors] = useState(true);
  // هل لمس المستخدم مفتاح ألوان الشعار يدوياً؟ عند true نحترم اختياره ولا نعيد اشتقاقه من النوع.
  const [logoColorsUserSet, setLogoColorsUserSet] = useState(false);
  // خطوط الهوية (اختيارية): "" = افتراضي (لا حقن طباعي).
  const [headlineFont, setHeadlineFont] = useState("");
  const [bodyFont, setBodyFont] = useState("");

  useEffect(() => {
    if (isNew) return; // وضع الإنشاء: أبقِ الحقول فارغة
    if (biz) {
      setName(biz.name);
      setHeroType(biz.heroType as HeroType);
      setField(biz.field);
      setDescription(biz.description ?? "");
      setColorPrimary(biz.colorPrimary ?? "#E8503A");
      setColorSecondary(biz.colorSecondary ?? "#1B2559");
      setColorAccent(biz.colorAccent ?? "#1B2559");
      setUseLogoColors(biz.useLogoColors ?? true);
      setLogoColorsUserSet((biz as { logoColorsUserSet?: boolean }).logoColorsUserSet ?? false);
      setHeadlineFont(biz.headlineFont ?? "");
      setBodyFont(biz.bodyFont ?? "");
      if (biz.logoUrl) setLogo({ url: biz.logoUrl, key: biz.logoKey ?? "" });
    }
  }, [biz]);

  const handleSave = () => {
    if (!name.trim()) {
      toast.error(t("biz.errNameField"));
      return;
    }
    if (!description.trim()) {
      toast.error(t("biz.errDesc"));
      return;
    }
    if (description.trim().length < 60) {
      toast.error(t("biz.errDescMin"));
      return;
    }
    // المجال (field) لم يعد قائمة يختارها المستخدم؛ يُشتق تلقائياً من النوع
    // (منتجات/خدمات) كقيمة محايدة، والوصف هو المصدر الأساسي للتوليد.
    const derivedField = heroType === "product" ? t("brands.product") : t("brands.service");
    // ثبّت أحدث قيمة للنوع/وضع الإنشاء في المراجع لحظة الحفظ ليقرأها onSuccess بدقّة.
    heroTypeRef.current = heroType;
    isNewRef.current = isNew;
    // وضع الإنشاء (?new=1) ينشئ علامة جديدة؛ غير ذلك يُعدّل العلامة النشطة المحمّلة
    const editingId = isNew ? undefined : biz?.id;
    saveMutation.mutate({
      id: editingId,
      name: name.trim(),
      field: derivedField,
      heroType,
      description: description.trim(),
      colorPrimary,
      colorSecondary,
      colorAccent,
      useLogoColors,
      logoColorsUserSet,
      headlineFont: headlineFont || null,
      bodyFont: bodyFont || null,
      logoUrl: logo?.url ?? null,
      logoKey: logo?.key ?? null,
      // صورة المنتج لم تعد تُدار من الإعدادات؛ تُرفع وقت التوليد فقط.
      productImageUrl: null,
      productImageKey: null,
    });
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
          <Building2 className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-extrabold text-secondary">{t("biz.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("biz.subtitle")}</p>
        </div>
      </div>

      <div className="space-y-6 rounded-2xl border border-border bg-white p-6 soft-shadow md:p-8">
        {/* Hero type */}
        <div>
          <Label className="mb-2 block text-sm font-medium text-secondary">{t("biz.type")}</Label>
          <div className="grid grid-cols-2 gap-3">
            {(["service", "product"] as HeroType[]).map((ht) => (
              <button
                key={ht}
                type="button"
                onClick={() => {
                  setHeroType(ht);
                  // الافتراضي الذكي: ما لم يلمس المستخدم المفتاح، نعيد ضبطه حسب النوع
                  // (خدمة → الشعار يتداخل / منتج → ألوان الهوية فقط).
                  if (!logoColorsUserSet) setUseLogoColors(ht === "service");
                }}
                className={`press-scale rounded-xl border-2 px-4 py-3 text-sm font-semibold transition-colors ${
                  heroType === ht
                    ? "border-primary bg-accent text-primary"
                    : "border-border bg-white text-muted-foreground hover:border-primary/40"
                }`}
              >
                {ht === "service" ? t("brands.service") : t("brands.product")}
              </button>
            ))}
          </div>
          <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            <span>
              {heroType === "product"
                ? t("biz.typeHintProduct")
                : t("biz.typeHintService")}
            </span>
          </p>
        </div>

        <div>
          <Label htmlFor="name" className="mb-2 block text-sm font-medium text-secondary">{t("biz.name")}</Label>
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("biz.namePlaceholder")} />
        </div>

        <div>
          <Label htmlFor="desc" className="mb-2 block text-sm font-medium text-secondary">{t("biz.activityLabel")}</Label>
          <Textarea
            id="desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={heroType === "product" ? t("biz.descPlaceholderProduct") : t("biz.descPlaceholderService")}
            rows={5}
          />
          <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-accent/50 p-2.5 text-xs leading-relaxed text-secondary">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            <span>
              {heroType === "product"
                ? t("biz.activityHintProduct")
                : t("biz.activityHintService")}
            </span>
          </p>
        </div>

        {/* Colors */}
        <div>
          <Label className="mb-2 block text-sm font-medium text-secondary">{t("biz.colors")}</Label>
          <BrandColors
            paletteTitlePrefix={t("biz.palettePick")}
            slots={[
              { key: "primary", label: t("biz.primary"), value: colorPrimary, onChange: setColorPrimary },
              { key: "secondary", label: t("biz.secondary"), value: colorSecondary, onChange: setColorSecondary },
              { key: "accent", label: t("biz.accentColor"), value: colorAccent, onChange: setColorAccent },
            ]}
          />
        </div>

        {/* Uploads */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <ImageUpload
            kind="logo"
            value={logo?.url}
            onChange={setLogo}
            label={t("biz.logo")}
            hint={t("biz.logoHint")}
          />
          {/* صورة المنتج تُرفع عند التوليد في صفحة المولّد، وليس هنا. */}
        </div>

        {/* خيار فصل ألوان الشعار عن التصميم */}
        <div className="rounded-xl border border-border bg-accent/40 p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <Label htmlFor="useLogoColors" className="block text-sm font-semibold text-secondary">{t("biz.useLogoColors")}</Label>
              <p className="mt-1 text-xs text-muted-foreground">
                {t("biz.useLogoColorsHint")}
              </p>
            </div>
            <Switch
              id="useLogoColors"
              checked={!useLogoColors}
              onCheckedChange={(checked: boolean) => { setUseLogoColors(!checked); setLogoColorsUserSet(true); }}
            />
          </div>
          {/* سطر التوصية الديناميكي حسب نوع النشاط */}
          <p className="mt-3 flex items-start gap-1.5 border-t border-border/60 pt-3 text-xs leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            <span>
              {heroType === "product"
                ? t("biz.logoColorsRecoProduct")
                : t("biz.logoColorsRecoService")}
              {logoColorsUserSet ? ` · ${t("biz.logoColorsManual")}` : ""}
            </span>
          </p>
        </div>

        {/* خطوط الهوية (اختياري) */}
        <FontSelector
          headlineFont={headlineFont}
          bodyFont={bodyFont}
          onChange={({ headlineFont: h, bodyFont: b }) => { setHeadlineFont(h); setBodyFont(b); }}
        />

        <div className="flex justify-start pt-2">
          <Button className="press-scale" onClick={handleSave} disabled={saveMutation.isPending}>
            {saveMutation.isPending ? (
              <Loader2 className="ml-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="ml-2 h-4 w-4" />
            )}
            {t("biz.saveData")}
          </Button>
        </div>
      </div>

      {/* دعوة اختيارية بعد إنشاء العلامة: إضافة المنتجات/الخدمات (قابلة للتخطّي) */}
      <Dialog open={showProductsPrompt} onOpenChange={(o) => { if (!o) { setShowProductsPrompt(false); navigate("/app"); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-primary">
              <Sparkles className="h-7 w-7" />
            </div>
            <DialogTitle className="text-center">{t("biz.productsPrompt.title")}</DialogTitle>
            <DialogDescription className="text-center">{t("biz.productsPrompt.desc")}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Button
              className="press-scale w-full"
              onClick={() => { setShowProductsPrompt(false); navigate("/app/products"); }}
            >
              <Package className="ml-2 h-4 w-4" />
              {t("biz.productsPrompt.add")}
            </Button>
            <Button
              variant="ghost"
              className="press-scale w-full text-muted-foreground"
              onClick={() => { setShowProductsPrompt(false); navigate("/app"); }}
            >
              {t("biz.productsPrompt.later")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* تنبيه خاص بالخدمات: يظهر بعد إنشاء علامة خدمة جديدة — الكتالوج غير متاح للخدمات */}
      <Dialog open={showServiceNotice} onOpenChange={(o) => { if (!o) { setShowServiceNotice(false); navigate("/app"); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Package className="h-7 w-7" />
            </div>
            <DialogTitle className="text-center">{t("serviceCatalog.title")}</DialogTitle>
            <DialogDescription className="text-center leading-relaxed">
              {t("serviceCatalog.body", { brand: name || t("app.noBrand") })}
            </DialogDescription>
          </DialogHeader>
          <p className="rounded-xl bg-muted/60 px-4 py-3 text-center text-xs leading-relaxed text-muted-foreground">
            {t("serviceCatalog.hint")}
          </p>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Button
              className="press-scale w-full"
              onClick={() => { setShowServiceNotice(false); navigate("/app"); }}
            >
              <Sparkles className="ml-2 h-4 w-4" />
              {t("serviceNotice.continue")}
            </Button>
            <Button
              variant="ghost"
              className="press-scale w-full text-muted-foreground"
              onClick={() => { setShowServiceNotice(false); setHeroType("product"); }}
            >
              <ArrowLeft className="ml-2 h-4 w-4" />
              {t("serviceNotice.switchToProduct")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
