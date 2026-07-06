import { Label } from "@/components/ui/label";
import { ARABIC_FONTS, LATIN_FONTS, type FontItem } from "@shared/fonts";
import { useT, useI18n } from "@/contexts/I18nContext";
import { Type, RotateCcw } from "lucide-react";

/**
 * مكوّن اختيار خطوط الهوية (اختياري بالكامل).
 * - وضعان: "افتراضي" (معلّم تلقائياً، بلا قيمة = لا حقن طباعي) و"تحديد نوع الخط".
 * - عند التحديد تظهر قائمتان منسدلتان: خط العناوين + خط النصوص.
 * - كل قائمة تعرض مجموعتين: خطوط عربية + خطوط لاتينية عالمية، بأسماء تتبع لغة الواجهة.
 * - زر "العودة للافتراضي" يمسح الاختيارين.
 *
 * القيم تُدار من المكوّن الأب عبر headlineFont/bodyFont (string فارغ = افتراضي).
 */
export type FontSelectorProps = {
  headlineFont: string;
  bodyFont: string;
  onChange: (next: { headlineFont: string; bodyFont: string }) => void;
};

export default function FontSelector({ headlineFont, bodyFont, onChange }: FontSelectorProps) {
  const t = useT();
  const { lang } = useI18n();
  // "تحديد نوع الخط" مفعّل إذا اختار العميل أي خط.
  const custom = !!(headlineFont || bodyFont);

  const label = (f: FontItem) => (lang === "en" ? f.labelEn : f.labelAr);

  const enableCustom = () => {
    // عند التفعيل لأول مرة: اقترح أول خط مناسب للغة الواجهة كبداية معقولة، يبقى للعميل تغييرها.
    if (!custom) {
      const first = lang === "en" ? LATIN_FONTS[0]?.id : ARABIC_FONTS[0]?.id;
      const fallback = first ?? ARABIC_FONTS[0]?.id ?? "";
      onChange({ headlineFont: fallback, bodyFont: fallback });
    }
  };

  const resetDefault = () => onChange({ headlineFont: "", bodyFont: "" });

  // مجموعتا الخطوط مع عنوان كل مجموعة (optgroup) ثنائي اللغة.
  const groups: { labelKey: "biz.fonts.groupArabic" | "biz.fonts.groupLatin"; fonts: FontItem[] }[] = [
    { labelKey: "biz.fonts.groupArabic", fonts: ARABIC_FONTS },
    { labelKey: "biz.fonts.groupLatin", fonts: LATIN_FONTS },
  ];

  const renderOptions = () =>
    groups.map((g) => (
      <optgroup key={g.labelKey} label={t(g.labelKey)}>
        {g.fonts.map((f) => (
          <option key={f.id} value={f.id}>
            {label(f)}
          </option>
        ))}
      </optgroup>
    ));

  return (
    <div className="rounded-xl border border-border bg-accent/40 p-4">
      <div className="mb-3 flex items-start gap-2">
        <Type className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <div className="min-w-0">
          <Label className="block text-sm font-semibold text-secondary">{t("biz.fonts.title")}</Label>
          <p className="mt-1 text-xs text-muted-foreground">{t("biz.fonts.hint")}</p>
        </div>
      </div>

      {/* اختيار الوضع: افتراضي / تحديد */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={resetDefault}
          className={`press-scale rounded-lg border-2 px-3 py-2 text-sm font-semibold transition-colors ${
            !custom
              ? "border-primary bg-accent text-primary"
              : "border-border bg-card text-muted-foreground hover:border-primary/40"
          }`}
        >
          {t("biz.fonts.default")}
        </button>
        <button
          type="button"
          onClick={enableCustom}
          className={`press-scale rounded-lg border-2 px-3 py-2 text-sm font-semibold transition-colors ${
            custom
              ? "border-primary bg-accent text-primary"
              : "border-border bg-card text-muted-foreground hover:border-primary/40"
          }`}
        >
          {t("biz.fonts.custom")}
        </button>
      </div>

      {custom && (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="headlineFont" className="mb-2 block text-xs font-medium text-secondary">
                {t("biz.fonts.headline")}
              </Label>
              <select
                id="headlineFont"
                value={headlineFont}
                onChange={(e) => onChange({ headlineFont: e.target.value, bodyFont })}
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm shadow-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {renderOptions()}
              </select>
            </div>
            <div>
              <Label htmlFor="bodyFont" className="mb-2 block text-xs font-medium text-secondary">
                {t("biz.fonts.body")}
              </Label>
              <select
                id="bodyFont"
                value={bodyFont}
                onChange={(e) => onChange({ headlineFont, bodyFont: e.target.value })}
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm shadow-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                {renderOptions()}
              </select>
            </div>
          </div>
          <button
            type="button"
            onClick={resetDefault}
            className="press-scale inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t("biz.fonts.reset")}
          </button>
        </div>
      )}
    </div>
  );
}
