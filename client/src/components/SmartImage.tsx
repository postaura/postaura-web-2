import { useEffect, useRef, useState } from "react";

/**
 * صورة ذكية تعالج «الصورة المكسورة» التي تظهر عند أول طلب لرابط /r2-storage/
 * مباشرة بعد اكتمال التوليد: أحياناً يتأخّر أول جلب من R2 عبر البروكسي أو يفشل
 * لحظياً، فيخزّن المتصفح حالة broken ولا يعيد المحاولة إلا برِفرش يدوي.
 *
 * هذا المكوّن يعيد محاولة التحميل تلقائياً (بفواصل تصاعدية + cache-buster)
 * حتى ينجح، فيظهر التصميم دون أي تدخّل من المستخدم.
 */
type SmartImageProps = {
  src: string;
  alt?: string;
  className?: string;
  /** أقصى عدد محاولات إعادة تحميل عند الفشل (الافتراضي 5). */
  maxRetries?: number;
  loading?: "lazy" | "eager";
  /** عنصر بديل يُعرض أثناء فشل كل المحاولات (اختياري). */
  fallback?: React.ReactNode;
  onClick?: () => void;
};

export function SmartImage({
  src,
  alt,
  className,
  maxRetries = 5,
  loading = "lazy",
  fallback,
  onClick,
}: SmartImageProps) {
  // مفتاح إعادة التحميل: نضيف ?r=n لكسر الكاش وإجبار طلب جديد.
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // عند تغيّر المصدر الأساسي، نصفّر الحالة بالكامل.
  useEffect(() => {
    setAttempt(0);
    setFailed(false);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [src]);

  const buildSrc = () => {
    if (attempt === 0) return src;
    const sep = src.includes("?") ? "&" : "?";
    return `${src}${sep}_retry=${attempt}`;
  };

  const handleError = () => {
    if (attempt >= maxRetries) {
      setFailed(true);
      return;
    }
    // فواصل تصاعدية: 0.6s, 1.2s, 2s, 3s, 4s ... لإعطاء البروكسي/R2 وقتاً.
    const delay = Math.min(600 + attempt * 800, 4000);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setAttempt((n) => n + 1);
    }, delay);
  };

  if (failed && fallback) return <>{fallback}</>;

  return (
    <img
      key={attempt}
      src={buildSrc()}
      alt={alt}
      loading={loading}
      className={className}
      onClick={onClick}
      onError={handleError}
      onLoad={() => setFailed(false)}
    />
  );
}

export default SmartImage;
