// حفظ/مشاركة الصورة بأعلى جودة (الملف الأصلي) — مع دعم استوديو الهاتف
// على iPhone/Android: تُفتح ورقة المشاركة الأصلية (خيار "حفظ الصورة" مباشرة للاستوديو/الألبوم).
// على سطح المكتب أو عند عدم الدعم: تنزيل عادي. وكاحتياط أخير: فتح في تبويب جديد.

export type SaveImageResult = "shared" | "downloaded" | "opened";

function isProbablyIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const iOS = /iPad|iPhone|iPod/.test(ua);
  // iPadOS 13+ يتنكر كـ Mac مع لمس
  const iPadOS = navigator.platform === "MacIntel" && (navigator as unknown as { maxTouchPoints?: number }).maxTouchPoints! > 1;
  return iOS || iPadOS;
}

/**
 * يجلب الصورة الأصلية كـ blob ثم يحاول مشاركتها (للحفظ في الاستوديو)، ثم التنزيل، ثم الفتح.
 * @returns الطريقة التي نجحت فعلياً
 */
export async function saveOrShareImage(url: string, fileName = "design.png"): Promise<SaveImageResult> {
  // 1) جلب الملف الأصلي بكامل جودته
  let blob: Blob;
  try {
    const res = await fetch(url, { credentials: "include" });
    if (!res.ok) throw new Error("fetch failed");
    blob = await res.blob();
  } catch {
    // تعذّر الجلب (CORS/شبكة) → افتح في تبويب ليحفظها المستخدم يدوياً
    window.open(url, "_blank");
    return "opened";
  }

  const type = blob.type || "image/png";
  const file = new File([blob], fileName, { type });

  // 2) المشاركة الأصلية (الأفضل على الجوال — تتيح "حفظ الصورة" مباشرة)
  try {
    const navAny = navigator as Navigator & {
      canShare?: (data?: ShareData) => boolean;
      share?: (data?: ShareData) => Promise<void>;
    };
    const canShareFiles =
      typeof navAny.canShare === "function" && navAny.canShare({ files: [file] });
    // نفضّل المشاركة على iOS دائماً (التنزيل غير موثوق في Safari)
    if (typeof navAny.share === "function" && (canShareFiles || isProbablyIOS())) {
      await navAny.share({ files: [file] });
      return "shared";
    }
  } catch (err) {
    // إلغاء المستخدم لورقة المشاركة → لا نكمل للتنزيل (تصرّف مقصود منه)
    if (err instanceof DOMException && err.name === "AbortError") {
      return "shared";
    }
    // غير ذلك: نكمل لمحاولة التنزيل
  }

  // 3) تنزيل عادي (سطح المكتب وأندرويد القديم)
  try {
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
    return "downloaded";
  } catch {
    window.open(url, "_blank");
    return "opened";
  }
}
