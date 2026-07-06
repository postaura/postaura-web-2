import { useState, useEffect, useRef } from "react";
/**
 * نظام اختيار ألوان العلامة — نسخة "لوحة واحدة مشتركة".
 *
 * بدل تكرار لوحة الدرجات الكبيرة تحت كل حقل، صار هناك:
 *  - حقول لون مُصغّرة (ColorField): معاينة + كود HEX + منتقٍ بصري، تُبرز عند تنشيطها.
 *  - لوحة واحدة (SharedSwatchPalette) تظهر مرة واحدة وتطبّق الاختيار على الحقل النشط.
 *
 * يُستخدم عبر المكوّن الجامع BrandColors الذي يدير الحقل النشط.
 * value/onChange يعملان دائماً بصيغة "#RRGGBB".
 */

// ----- توليد الدرجات برمجياً -----
type Family = { name: string; h: number; s: number };

const FAMILIES: Family[] = [
  { name: "أحمر", h: 4, s: 78 },
  { name: "برتقالي", h: 24, s: 90 },
  { name: "كهرماني", h: 38, s: 92 },
  { name: "أصفر", h: 48, s: 92 },
  { name: "أخضر ليموني", h: 84, s: 64 },
  { name: "أخضر", h: 142, s: 64 },
  { name: "فيروزي", h: 168, s: 64 },
  { name: "سماوي", h: 196, s: 78 },
  { name: "أزرق", h: 214, s: 80 },
  { name: "كحلي", h: 226, s: 64 },
  { name: "بنفسجي", h: 270, s: 64 },
  { name: "أرجواني", h: 290, s: 60 },
  { name: "وردي", h: 330, s: 72 },
  { name: "بني", h: 28, s: 38 },
];

const LIGHTNESS = [95, 88, 78, 67, 57, 48, 40, 32, 25, 17];

function hslToHex(h: number, s: number, l: number): string {
  const sN = s / 100;
  const lN = l / 100;
  const c = (1 - Math.abs(2 * lN - 1)) * sN;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lN - c / 2;
  let r = 0,
    g = 0,
    b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, "0");
  return ("#" + toHex(r) + toHex(g) + toHex(b)).toUpperCase();
}

const COLOR_ROWS: { name: string; shades: string[] }[] = FAMILIES.map((f) => ({
  name: f.name,
  shades: LIGHTNESS.map((l) => {
    const s = l >= 88 ? Math.max(30, f.s - 30) : f.s;
    return hslToHex(f.h, s, l);
  }),
}));

const NEUTRAL_ROW: { name: string; shades: string[] } = {
  name: "محايد",
  shades: [
    "#FFFFFF",
    "#F5F5F5",
    "#E5E7EB",
    "#D1D5DB",
    "#9CA3AF",
    "#6B7280",
    "#4B5563",
    "#374151",
    "#1F2937",
    "#000000",
  ],
};

const ALL_ROWS = [NEUTRAL_ROW, ...COLOR_ROWS];

function normalizeHex(input: string): string | null {
  let v = input.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(v)) {
    v = v.split("").map((c) => c + c).join("");
  }
  if (/^[0-9a-fA-F]{6}$/.test(v)) {
    return "#" + v.toUpperCase();
  }
  return null;
}

/* =============================================================================
 * حقل لون مُصغّر (بدون لوحة). يُبرز عند التنشيط.
 * ========================================================================== */
export function ColorField({
  label,
  value,
  onChange,
  active = false,
  onActivate,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  active?: boolean;
  onActivate?: () => void;
}) {
  const [draft, setDraft] = useState(value.replace(/^#/, ""));
  useEffect(() => {
    setDraft(value.replace(/^#/, "").toUpperCase());
  }, [value]);
  function commitDraft(raw: string) {
    const norm = normalizeHex(raw);
    if (norm) onChange(norm);
    else setDraft(value.replace(/^#/, "").toUpperCase());
  }
  return (
    <button
      type="button"
      onClick={onActivate}
      className={`press-scale w-full rounded-xl border bg-card p-3 text-start transition-all ${
        active
          ? "border-primary ring-2 ring-primary/30 shadow-sm"
          : "border-border hover:border-primary/40"
      }`}
    >
      <p className="mb-2 text-xs text-muted-foreground">{label}</p>
      <div className="flex items-center gap-2">
        {/* معاينة اللون فقط — الضغط يفتح الشبكة المخصّصة (بلا منتقي نظام أصلي) */}
        <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-border">
          <span
            className="absolute inset-0"
            style={{ backgroundColor: value }}
          />
        </span>
        <div className="flex min-w-0 flex-1 items-center rounded-lg border border-border bg-background px-2">
          <span className="select-none text-sm font-mono text-muted-foreground">#</span>
          <input
            type="text"
            inputMode="text"
            maxLength={7}
            value={draft}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => setDraft(e.target.value.replace(/[^0-9a-fA-F]/g, "").toUpperCase())}
            onBlur={(e) => commitDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitDraft((e.target as HTMLInputElement).value);
              }
            }}
            placeholder="87CEEB"
            className="w-full bg-transparent py-1.5 text-sm font-mono text-secondary outline-none placeholder:text-muted-foreground/50"
            aria-label={`${label} HEX`}
          />
        </div>
      </div>
    </button>
  );
}

/* =============================================================================
 * اللوحة الواحدة المشتركة. تطبّق الاختيار على القيمة النشطة الممرّرة.
 * ========================================================================== */
export function SharedSwatchPalette({
  title,
  value,
  onChange,
}: {
  title: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  const current = value.toUpperCase();
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-secondary">
        <span
          className="inline-block h-3.5 w-3.5 rounded-full border border-black/10"
          style={{ backgroundColor: value }}
        />
        {title}
      </p>
      <div className="rounded-lg border border-border/60 bg-background p-2">
        <div className="flex flex-col gap-1.5">
          {ALL_ROWS.map((row) => (
            <div key={row.name} className="grid grid-cols-10 gap-1.5">
              {row.shades.map((sw) => {
                const isActive = current === sw.toUpperCase();
                return (
                  <button
                    key={sw}
                    type="button"
                    onClick={() => onChange(sw.toUpperCase())}
                    title={`${row.name} ${sw}`}
                    aria-label={`${row.name} ${sw}`}
                    className={`press-scale aspect-square w-full rounded-md border transition-transform hover:scale-110 ${
                      isActive
                        ? "ring-2 ring-offset-1 ring-secondary border-secondary z-10"
                        : sw.toUpperCase() === "#FFFFFF"
                          ? "border-border"
                          : "border-black/10"
                    }`}
                    style={{ backgroundColor: sw }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* =============================================================================
 * المكوّن الجامع: حقول الألوان + لوحة واحدة مشتركة تتبع الحقل النشط.
 * ========================================================================== */
export type BrandColorSlot = {
  key: string;
  label: string;
  value: string;
  onChange: (hex: string) => void;
};

export function BrandColors({
  slots,
  paletteTitlePrefix,
}: {
  slots: BrandColorSlot[];
  /** نص يسبق اسم الحقل في عنوان اللوحة، مثل "تلوين" → "تلوين: أساسي" */
  paletteTitlePrefix: string;
}) {
  const [activeKey, setActiveKey] = useState<string>(slots[0]?.key ?? "");
  const paletteRef = useRef<HTMLDivElement>(null);

  // ضمان بقاء مفتاح نشط صالح إذا تغيّرت الحقول
  useEffect(() => {
    if (!slots.some((s) => s.key === activeKey) && slots[0]) {
      setActiveKey(slots[0].key);
    }
  }, [slots, activeKey]);

  const active = slots.find((s) => s.key === activeKey) ?? slots[0];
  if (!active) return null;

  return (
    <div className="space-y-3">
      <div
        className={`grid grid-cols-1 gap-3 ${slots.length >= 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
      >
        {slots.map((s) => (
          <ColorField
            key={s.key}
            label={s.label}
            value={s.value}
            onChange={s.onChange}
            active={s.key === activeKey}
            onActivate={() => {
              setActiveKey(s.key);
              // تمرير سلس نحو اللوحة على الشاشات الصغيرة
              requestAnimationFrame(() =>
                paletteRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
              );
            }}
          />
        ))}
      </div>
      <div ref={paletteRef}>
        <SharedSwatchPalette
          title={`${paletteTitlePrefix}: ${active.label}`}
          value={active.value}
          onChange={active.onChange}
        />
      </div>
    </div>
  );
}

export default ColorField;
