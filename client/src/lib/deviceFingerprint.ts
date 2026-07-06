/**
 * بصمة جهاز خفيفة ومستقرة — تُستخدم فقط لمكافحة استغلال الرصيد المجاني.
 *
 * المبدأ: نجمع مجموعة من خصائص المتصفح/الجهاز شبه الثابتة (لا تتغيّر بين الجلسات
 * على نفس الجهاز/المتصفح)، ثم نُولّد منها تجزئة (hash) قصيرة. النتيجة تُخزّن أيضاً
 * في localStorage كي تبقى ثابتة حتى لو تغيّرت بعض الإشارات الطفيفة.
 *
 * ملاحظات الخصوصية:
 * - لا نجمع أي معلومات شخصية (اسم/بريد/موقع دقيق).
 * - الإشارات هنا عامة ومتاحة لأي موقع، وتُستخدم حصراً لمنع إنشاء حسابات مجانية متعددة.
 * - البصمة ليست مُعرّفاً مؤكداً 100%؛ هي طبقة ردع تجعل الاستغلال الجماعي مكلفاً.
 */

const STORAGE_KEY = "pa_device_id";

// تجزئة FNV-1a بسيطة (32-bit) ثم تحويلها إلى base36 — كافية كبصمة قصيرة مستقرة.
function fnv1aHash(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  // ضمان قيمة موجبة ثم base36
  return (h >>> 0).toString(36);
}

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

function collectSignals(): string {
  const nav = typeof navigator !== "undefined" ? navigator : ({} as Navigator);
  const scr = typeof screen !== "undefined" ? screen : ({} as Screen);

  const signals: Array<string | number> = [
    safe(() => nav.userAgent || "", ""),
    safe(() => nav.language || "", ""),
    safe(() => (nav.languages || []).join(","), ""),
    safe(() => nav.platform || "", ""),
    safe(() => (nav as Navigator & { hardwareConcurrency?: number }).hardwareConcurrency ?? 0, 0),
    safe(() => (nav as Navigator & { deviceMemory?: number }).deviceMemory ?? 0, 0),
    safe(() => (nav as Navigator & { maxTouchPoints?: number }).maxTouchPoints ?? 0, 0),
    safe(() => scr.width || 0, 0),
    safe(() => scr.height || 0, 0),
    safe(() => scr.colorDepth || 0, 0),
    safe(() => (scr as Screen & { pixelDepth?: number }).pixelDepth ?? 0, 0),
    safe(() => window.devicePixelRatio || 0, 0),
    safe(() => new Date().getTimezoneOffset(), 0),
    safe(() => Intl.DateTimeFormat().resolvedOptions().timeZone || "", ""),
  ];

  return signals.join("|");
}

/**
 * يُعيد بصمة جهاز مستقرة. يخزّنها في localStorage لتبقى ثابتة عبر الجلسات.
 * في حال عدم توفّر localStorage (تصفّح خاص)، يُعيد البصمة المحسوبة لحظياً.
 */
export function getDeviceFingerprint(): string {
  // أولوية: قيمة مخزّنة سابقاً (الأكثر استقراراً)
  const stored = safe(() => window.localStorage.getItem(STORAGE_KEY), null);
  if (stored && stored.length > 0) return stored;

  const fp = fnv1aHash(collectSignals());

  // محاولة التخزين (تتجاهل الفشل بصمت في التصفّح الخاص)
  safe(() => window.localStorage.setItem(STORAGE_KEY, fp), undefined);

  return fp;
}
