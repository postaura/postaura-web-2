// منطق عرض المعرض المشترك (قابل للاختبار): تحديد الأنواع متعددة الصور،
// تحليل الشرائح، واختيار صورة الغلاف. مستخرج من Gallery.tsx لتمكين اختبار vitest.

// شكل شريحة الكاروسيل/الإعلان كما تصل من الخادم (JSON مخزّن)
export type SlideLite = { index: number; status: string; url?: string | null };

export function parseSlides(raw: unknown): SlideLite[] {
  if (!raw || typeof raw !== "string") return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .map((s) => ({
        index: Number(s.index ?? 0),
        status: String(s.status ?? "pending"),
        url: s.url ?? null,
      }))
      .sort((a, b) => a.index - b.index);
  } catch {
    return [];
  }
}

// الأنواع متعددة الصور (تخزّن نواتجها في carouselSlides): الكاروسيل
export function isMultiImageType(type: string): boolean {
  return type === "carousel";
}

// الصورة المعروضة لبطاقة المعرض (غلاف أول ناتج، أو الصورة المفردة)
export function coverImage(item: {
  type: string;
  resultImageUrl?: string | null;
  carouselSlides?: unknown;
}): string | null {
  if (isMultiImageType(item.type)) {
    const s = parseSlides(item.carouselSlides).find((x) => x.url);
    return s?.url ?? item.resultImageUrl ?? null;
  }
  return item.resultImageUrl ?? null;
}
