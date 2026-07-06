import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useT } from "@/contexts/I18nContext";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import ImageUpload from "@/components/ImageUpload";
import { CURRENCY_OPTIONS } from "@shared/promptEngine";
import { Package, Plus, Pencil, Trash2, Loader2, Lightbulb, Phone, Globe, Tag, Settings } from "lucide-react";
import { useLocation } from "wouter";
import { toast } from "sonner";

type EditState = {
  id?: number;
  name: string;
  description: string;
  imageUrl: string | null;
  imageKey: string | null;
  price: string;
  currency: string;
  phone: string;
  website: string;
  saveContactDefaults: boolean;
};

const DEFAULT_CURRENCY = "SAR";

const emptyForm: EditState = {
  name: "",
  description: "",
  imageUrl: null,
  imageKey: null,
  price: "",
  currency: DEFAULT_CURRENCY,
  phone: "",
  website: "",
  saveContactDefaults: false,
};

export default function Products() {
  const t = useT();
  const utils = trpc.useUtils();
  const [, navigate] = useLocation();
  const { data: products, isLoading } = trpc.products.list.useQuery();
  const { data: brand } = trpc.business.get.useQuery();
  // لعلامة من نوع خدمة: الكتالوج غير مفعّل — نعرض بطاقة تشويقية بدل واجهة الإضافة.
  const isServiceBrand = brand?.heroType === "service";
  // معلومات التواصل الافتراضية المحفوظة على العلامة (للملء التلقائي في منتج جديد).
  const { data: contactDefaults } = trpc.products.contactDefaults.useQuery();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<EditState>(emptyForm);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const createMutation = trpc.products.create.useMutation({
    onSuccess: async () => {
      await Promise.all([
        utils.products.list.invalidate(),
        utils.products.contactDefaults.invalidate(),
      ]);
      toast.success(t("products.saved"));
      setDialogOpen(false);
    },
    onError: (e) => toast.error(e.message || t("products.saveFailed")),
  });
  const updateMutation = trpc.products.update.useMutation({
    onSuccess: async () => {
      await Promise.all([
        utils.products.list.invalidate(),
        utils.products.contactDefaults.invalidate(),
      ]);
      toast.success(t("products.saved"));
      setDialogOpen(false);
    },
    onError: (e) => toast.error(e.message || t("products.saveFailed")),
  });
  const deleteMutation = trpc.products.delete.useMutation({
    onSuccess: async () => {
      await utils.products.list.invalidate();
      toast.success(t("products.deleted"));
      setDeleteId(null);
    },
    onError: (e) => toast.error(e.message || t("products.saveFailed")),
  });

  const saving = createMutation.isPending || updateMutation.isPending;

  const openCreate = () => {
    // منتج جديد: نملأ الهاتف/الموقع تلقائياً من الافتراضي الدائم للعلامة إن وُجد،
    // ونفعّل خانة الحفظ الدائم تلقائياً حتى تبقى محفوظة كما اختار العميل سابقاً.
    const hasDefaults = !!(contactDefaults?.defaultPhone || contactDefaults?.defaultWebsite);
    setForm({
      ...emptyForm,
      phone: contactDefaults?.defaultPhone ?? "",
      website: contactDefaults?.defaultWebsite ?? "",
      saveContactDefaults: hasDefaults,
    });
    setDialogOpen(true);
  };
  const openEdit = (p: NonNullable<typeof products>[number]) => {
    setForm({
      id: p.id,
      name: p.name,
      description: p.description ?? "",
      imageUrl: p.imageUrl ?? null,
      imageKey: p.imageKey ?? null,
      price: p.price ?? "",
      currency: p.currency ?? DEFAULT_CURRENCY,
      phone: p.phone ?? "",
      website: p.website ?? "",
      // عند التعديل: تُفعَّل الخانة إن كانت قيم المنتج مطابقة للافتراضي الدائم للعلامة.
      saveContactDefaults:
        !!(contactDefaults?.defaultPhone || contactDefaults?.defaultWebsite) &&
        (p.phone ?? "") === (contactDefaults?.defaultPhone ?? "") &&
        (p.website ?? "") === (contactDefaults?.defaultWebsite ?? ""),
    });
    setDialogOpen(true);
  };

  const submit = () => {
    if (!form.name.trim()) {
      toast.error(t("products.nameRequired"));
      return;
    }
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      imageUrl: form.imageUrl,
      imageKey: form.imageKey,
      price: form.price.trim() || null,
      currency: form.price.trim() ? form.currency : null,
      phone: form.phone.trim() || null,
      website: form.website.trim() || null,
      saveContactDefaults: form.saveContactDefaults,
    };
    if (form.id) {
      updateMutation.mutate({ id: form.id, ...payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const currencyLabel = (id: string) => {
    const c = CURRENCY_OPTIONS.find((x) => x.id === id);
    return c ? `${c.symbol} ${c.ar}` : id;
  };
  const currencySymbol = (id?: string | null) =>
    CURRENCY_OPTIONS.find((x) => x.id === id)?.symbol ?? "";

  return (
    <div className="mx-auto max-w-5xl">
      {/* الرأس */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-secondary">{t("products.title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("products.subtitle")}
            {brand?.name ? ` — ${brand.name}` : ""}
          </p>
        </div>
        {!isServiceBrand && (
          <Button className="press-scale" onClick={openCreate} disabled={!brand}>
            <Plus className="ml-1.5 h-4 w-4" />
            {t("products.add")}
          </Button>
        )}
      </div>

      {/* تنبيه تحفيزي */}
      <div className="mb-6 flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
        <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <p className="text-sm leading-relaxed text-secondary">{t("products.whyHint")}</p>
      </div>

      {!brand ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/20 p-10 text-center">
          <p className="text-sm text-muted-foreground">{t("products.noBrand")}</p>
        </div>
      ) : isServiceBrand ? (
        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-10 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
            <Package className="h-7 w-7 text-primary" />
          </div>
          <h2 className="font-display text-lg font-bold text-secondary">{t("serviceCatalog.title")}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            {t("serviceCatalog.body", { brand: brand?.name || t("app.noBrand") })}
          </p>
          <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-muted-foreground">
            {t("serviceCatalog.hint")}
          </p>
          <Button className="press-scale mt-5" onClick={() => navigate("/app/business")}>
            <Settings className="ml-1.5 h-4 w-4" />
            {t("serviceCatalog.goSettings")}
          </Button>
        </div>
      ) : isLoading ? (
        <div className="flex h-40 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : (products ?? []).length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/20 p-10 text-center">
          <Package className="mx-auto h-10 w-10 text-muted-foreground/50" />
          <p className="mt-3 text-sm font-medium text-secondary">{t("products.emptyTitle")}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t("products.emptyDesc")}</p>
          <Button className="press-scale mt-4" variant="outline" onClick={openCreate}>
            <Plus className="ml-1.5 h-4 w-4" />
            {t("products.addFirst")}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(products ?? []).map((p) => (
            <div key={p.id} className="hover-lift group flex flex-col overflow-hidden rounded-2xl border border-border bg-card soft-shadow">
              <div className="relative aspect-video bg-muted/40">
                {p.imageUrl ? (
                  <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Package className="h-8 w-8 text-muted-foreground/40" />
                  </div>
                )}
                {p.price ? (
                  <span className="absolute right-2 top-2 rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground shadow">
                    {p.price} {currencySymbol(p.currency)}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h3 className="font-semibold text-secondary">{p.name}</h3>
                {p.description && (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{p.description}</p>
                )}
                {/* شارات معلومات التواصل */}
                {(p.phone || p.website) && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {p.phone && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-2 py-0.5 text-[11px] text-muted-foreground">
                        <Phone className="h-3 w-3" />
                        {p.phone}
                      </span>
                    )}
                    {p.website && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-2 py-0.5 text-[11px] text-muted-foreground">
                        <Globe className="h-3 w-3" />
                        {p.website}
                      </span>
                    )}
                  </div>
                )}
                <div className="mt-3 flex items-center gap-2 pt-1">
                  <Button size="sm" variant="outline" className="press-scale flex-1 bg-muted/40" onClick={() => openEdit(p)}>
                    <Pencil className="ml-1 h-3.5 w-3.5" />
                    {t("common.edit")}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="press-scale bg-muted/40 text-destructive hover:bg-destructive/10"
                    onClick={() => setDeleteId(p.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ديالوج الإضافة/التعديل */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[85vh] max-w-lg overflow-auto">
          <DialogHeader>
            <DialogTitle className="text-right font-display">
              {form.id ? t("products.editTitle") : t("products.addTitle")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* الاسم */}
            <div>
              <label className="mb-2 block text-sm font-medium text-secondary">{t("products.nameLabel")}</label>
              <Input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder={t("products.namePlaceholder")}
                maxLength={255}
              />
            </div>
            {/* الوصف */}
            <div>
              <label className="mb-2 block text-sm font-medium text-secondary">{t("products.descLabel")}</label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder={t("products.descPlaceholder")}
                rows={3}
                maxLength={5000}
              />
              <p className="mt-1 text-xs text-muted-foreground">{t("products.descHint")}</p>
            </div>

            {/* ── معلومات التواصل الاختيارية (تظهر أسفل يسار التصميم عند تعبئتها) ── */}
            <div className="rounded-xl border border-border bg-muted/20 p-4">
              <div className="mb-3 flex items-center gap-2">
                <Tag className="h-4 w-4 text-primary" />
                <h4 className="text-sm font-semibold text-secondary">{t("products.contactSection")}</h4>
              </div>
              <p className="mb-4 text-xs leading-relaxed text-muted-foreground">{t("products.contactHint")}</p>

              {/* السعر + العملة */}
              <div>
                <label className="mb-2 block text-sm font-medium text-secondary">{t("products.priceLabel")}</label>
                <div className="flex gap-2">
                  <Input
                    value={form.price}
                    onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                    placeholder={t("products.pricePlaceholder")}
                    inputMode="decimal"
                    maxLength={64}
                    className="flex-1"
                  />
                  <Select
                    value={form.currency}
                    onValueChange={(v) => setForm((f) => ({ ...f, currency: v }))}
                  >
                    <SelectTrigger className="w-36 shrink-0 bg-card">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCY_OPTIONS.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {currencyLabel(c.id)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* الهاتف */}
              <div className="mt-3">
                <label className="mb-2 block text-sm font-medium text-secondary">{t("products.phoneLabel")}</label>
                <Input
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder={t("products.phonePlaceholder")}
                  inputMode="tel"
                  maxLength={64}
                  dir="ltr"
                  className="text-right"
                />
              </div>

              {/* الموقع */}
              <div className="mt-3">
                <label className="mb-2 block text-sm font-medium text-secondary">{t("products.websiteLabel")}</label>
                <Input
                  value={form.website}
                  onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
                  placeholder={t("products.websitePlaceholder")}
                  maxLength={255}
                  dir="ltr"
                  className="text-right"
                />
              </div>

              {/* خانة الحفظ الدائم (الهاتف والموقع فقط) */}
              <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-card p-3">
                <Checkbox
                  checked={form.saveContactDefaults}
                  onCheckedChange={(v) => setForm((f) => ({ ...f, saveContactDefaults: v === true }))}
                  className="mt-0.5"
                />
                <span className="text-xs leading-relaxed text-secondary">{t("products.saveDefaultsLabel")}</span>
              </label>
            </div>

            {/* الصورة (المرجع البصري للمنتج) */}
            <ImageUpload
              kind="product"
              value={form.imageUrl}
              onChange={(data) =>
                setForm((f) => ({ ...f, imageUrl: data?.url ?? null, imageKey: data?.key ?? null }))
              }
              label={t("products.imageLabel")}
              hint={t("products.imageHint")}
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" className="bg-muted/40" onClick={() => setDialogOpen(false)} disabled={saving}>
              {t("common.cancel")}
            </Button>
            <Button className="press-scale" onClick={submit} disabled={saving}>
              {saving ? <Loader2 className="ml-1.5 h-4 w-4 animate-spin" /> : null}
              {t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* تأكيد الحذف */}
      <AlertDialog open={deleteId !== null} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-right">{t("products.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription className="text-right">{t("products.deleteDesc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (deleteId !== null) deleteMutation.mutate({ id: deleteId });
              }}
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
