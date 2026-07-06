import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Building2, Plus, Pencil, Trash2, Check, Loader2, Star, Sparkles, Crown } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/contexts/I18nContext";

export default function Brands() {
  const t = useT();
  const [, navigate] = useLocation();
  const utils = trpc.useUtils();
  // نافذة الترقية عند محاولة غير المشترك إضافة علامة ثانية (الخيار أ).
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const { data: status, isLoading: statusLoading } = trpc.account.status.useQuery();
  const { data: brands, isLoading: brandsLoading } = trpc.business.list.useQuery();

  const setActive = trpc.business.setActive.useMutation({
    onSuccess: async () => {
      await Promise.all([
        utils.account.status.invalidate(),
        utils.business.get.invalidate(),
        utils.business.list.invalidate(),
        utils.content.list.invalidate(),
        utils.social.list.invalidate(),
        utils.social.listPosts.invalidate(),
      ]);
      toast.success(t("brands.activated"));
    },
    onError: (e) => toast.error(e.message || t("brands.activateFailed")),
  });

  const deleteBrand = trpc.business.delete.useMutation({
    onSuccess: async () => {
      await Promise.all([
        utils.business.list.invalidate(),
        utils.business.get.invalidate(),
        utils.account.status.invalidate(),
      ]);
      toast.success(t("brands.deleted"));
    },
    onError: (e) => toast.error(e.message || t("brands.deleteFailed")),
  });

  if (statusLoading || brandsLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const activeId = status?.activeBrandId ?? null;
  const list = brands ?? [];
  const brandCount = status?.brandCount ?? list.length;
  const brandLimit = status?.brandLimit ?? 1;
  const isSubscriber = !!status?.isMonthlySubscriber;
  const atLimit = brandCount >= brandLimit;

  /**
   * عند طلب إضافة علامة جديدة:
   * - إن لم يبلغ الحد → ننتقل لإنشاء علامة.
   * - إن بلغ الحد وهو غير مشترك → نفتح نافذة الترقية (الخيار أ).
   * - إن بلغ الحد وهو مشترك → تنبيه بحذف علامة (الحد 6).
   */
  function handleNewBrand() {
    if (!atLimit) {
      navigate("/app/business?new=1");
      return;
    }
    if (!isSubscriber) {
      setUpgradeOpen(true);
    } else {
      toast.message(t("brands.limitReachedSub", { limit: brandLimit }));
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-secondary">{t("brands.title")}</h1>
            <p className="text-sm text-muted-foreground">
              {t("brands.subtitle")}
            </p>
            {status && (
              <p className="mt-1 text-xs font-semibold text-primary">
                {t("brands.limitInfo", { count: brandCount, limit: brandLimit })}
                {!isSubscriber && <span className="text-muted-foreground"> · {t("brands.upgradeHint")}</span>}
              </p>
            )}
          </div>
        </div>
        {/* الخيار أ: الزر يبقى ظاهراً وفعّالاً دائماً؛ المنطق داخل handleNewBrand. */}
        <Button className="press-scale" onClick={handleNewBrand}>
          <Plus className="ml-2 h-4 w-4" />
          {t("brands.newBrand")}
        </Button>
      </div>

      {list.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
          <p className="text-muted-foreground">{t("brands.empty")}</p>
          <Button className="press-scale mt-5" onClick={handleNewBrand}>
            <Plus className="ml-2 h-4 w-4" />
            {t("brands.createBrand")}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {list.map((b) => {
            const isActive = b.id === activeId;
            return (
              <div
                key={b.id}
                className={`rounded-2xl border-2 bg-card p-5 transition-all ${
                  isActive ? "border-primary soft-shadow" : "border-border"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">
                    {b.logoUrl ? (
                      <img src={b.logoUrl} alt={b.name} className="h-full w-full object-cover" />
                    ) : (
                      <Building2 className="h-5 w-5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate font-bold text-secondary">{b.name}</h3>
                      {isActive && (
                        <span className="flex shrink-0 items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white">
                          <Star className="h-2.5 w-2.5" /> {t("brands.active")}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {b.heroType === "product" ? t("brands.product") : t("brands.service")}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  {!isActive && (
                    <Button
                      size="sm"
                      className="press-scale flex-1"
                      onClick={() => setActive.mutate({ id: b.id })}
                      disabled={setActive.isPending}
                    >
                      <Check className="ml-1 h-3.5 w-3.5" />
                      {t("brands.activate")}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="press-scale bg-card"
                    onClick={async () => {
                      try {
                        if (b.id !== activeId) {
                          await setActive.mutateAsync({ id: b.id });
                        }
                        navigate("/app/business");
                      } catch {
                        // رسالة الخطأ تُعرض عبر onError
                      }
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="sm" variant="outline" className="press-scale bg-card text-destructive">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent dir="rtl">
                      <AlertDialogHeader>
                        <AlertDialogTitle>{t("brands.deleteTitle", { name: b.name })}</AlertDialogTitle>
                        <AlertDialogDescription>
                          {t("brands.deleteDesc")}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                        <AlertDialogAction
                          className="bg-destructive text-white hover:bg-destructive/90"
                          onClick={() => deleteBrand.mutate({ id: b.id })}
                        >
                          {t("brands.delete")}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* نافذة الترقية الأنيقة — تظهر لغير المشترك عند محاولة إضافة علامة ثانية */}
      <Dialog open={upgradeOpen} onOpenChange={setUpgradeOpen}>
        <DialogContent dir="rtl" className="max-w-md overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-primary/15 to-transparent" />
          <DialogHeader className="relative">
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/70 text-white soft-shadow">
              <Crown className="h-8 w-8" />
            </div>
            <DialogTitle className="text-center font-display text-xl font-extrabold text-secondary">
              {t("brands.upgradeTitle")}
            </DialogTitle>
            <DialogDescription className="text-center text-sm leading-relaxed text-muted-foreground">
              {t("brands.upgradeBody")}
            </DialogDescription>
          </DialogHeader>
          <div className="relative my-2 flex items-center justify-center gap-2 rounded-xl border border-primary/20 bg-accent/40 px-4 py-3 text-sm font-semibold text-primary">
            <Sparkles className="h-4 w-4" />
            {t("brands.upgradeBadge")}
          </div>
          <DialogFooter className="relative flex-col gap-2 sm:flex-col">
            <Button
              className="press-scale w-full"
              onClick={() => {
                setUpgradeOpen(false);
                navigate("/app/subscription");
              }}
            >
              <Crown className="ml-2 h-4 w-4" />
              {t("brands.upgradeCta")}
            </Button>
            <Button
              variant="outline"
              className="press-scale w-full bg-card"
              onClick={() => setUpgradeOpen(false)}
            >
              {t("common.cancel")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
