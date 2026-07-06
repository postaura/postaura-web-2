/**
 * تنسيق التاريخ بأمان عبر المتصفحات.
 * بعض إصدارات iOS/Safari ترمي DOMException ("The string did not match the expected pattern")
 * عند تمرير وسم لغة معيّن أو قيمة تاريخ غير صالحة إلى toLocaleDateString.
 * هذه الدالة تغلّف العملية بـ try/catch وتعيد قيمة بديلة آمنة بدلاً من كسر الواجهة.
 */
export function formatDateSafe(
  value: Date | number | string | null | undefined,
  locale = "ar",
): string {
  if (value === null || value === undefined) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (isNaN(date.getTime())) return "";
  // محاولة التنسيق المحلي، مع تدرّج آمن عند الفشل على iOS
  try {
    return date.toLocaleDateString(locale);
  } catch {
    try {
      return date.toLocaleDateString("en-US");
    } catch {
      // أخيراً: تنسيق يدوي ثابت لا يعتمد على Intl إطلاقاً
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, "0");
      const d = String(date.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }
  }
}

/**
 * تنسيق التاريخ والوقت معاً بأمان عبر المتصفحات (نفس منطق الحماية أعلاه).
 */
export function formatDateTimeSafe(
  value: Date | number | string | null | undefined,
  locale = "ar",
): string {
  if (value === null || value === undefined) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (isNaN(date.getTime())) return "";
  try {
    return date.toLocaleString(locale);
  } catch {
    try {
      return date.toLocaleString("en-US");
    } catch {
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, "0");
      const d = String(date.getDate()).padStart(2, "0");
      const hh = String(date.getHours()).padStart(2, "0");
      const mm = String(date.getMinutes()).padStart(2, "0");
      return `${y}-${m}-${d} ${hh}:${mm}`;
    }
  }
}
