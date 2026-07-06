import { useLocation } from "wouter";
import { Package, Settings } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useT } from "@/contexts/I18nContext";

/**
 * تنبيه تشويقي موحّد يظهر لعلامات «مقدّم الخدمات» عند محاولة استخدام كتالوج المنتجات.
 * لا نُخفي مدخل الكتالوج في أي مكان؛ بل نُظهر هذا التنبيه عند الضغط — تشويقاً وإعلاماً
 * بأن الكتالوج خاص بأصحاب المنتجات، مع إرشاد لتغيير نوع نشاط العلامة من الإعدادات.
 *
 * السلوك يعتمد على نوع «العلامة النشطة» لا على الحساب — فالوكالة قد تملك علامات
 * منتجات وأخرى خدمات، ويتبدّل السلوك بتبديل العلامة النشطة.
 */
export default function ServiceCatalogNotice({
  open,
  onOpenChange,
  brandName,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  brandName?: string;
}) {
  const t = useT();
  const [, navigate] = useLocation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
            <Package className="h-6 w-6 text-primary" />
          </div>
          <DialogTitle className="text-center">{t("serviceCatalog.title")}</DialogTitle>
          <DialogDescription className="text-center leading-relaxed">
            {t("serviceCatalog.body", { brand: brandName || t("app.noBrand") })}
          </DialogDescription>
        </DialogHeader>

        <p className="rounded-xl bg-muted/60 px-4 py-3 text-center text-xs leading-relaxed text-muted-foreground">
          {t("serviceCatalog.hint")}
        </p>

        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button
            className="press-scale w-full"
            onClick={() => {
              onOpenChange(false);
              navigate("/app/business");
            }}
          >
            <Settings className="ml-2 h-4 w-4" />
            {t("serviceCatalog.goSettings")}
          </Button>
          <Button
            variant="ghost"
            className="press-scale w-full"
            onClick={() => onOpenChange(false)}
          >
            {t("serviceCatalog.ok")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
