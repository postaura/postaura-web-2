import { useT } from "@/contexts/I18nContext";

type LogoProps = { className?: string; showText?: boolean };

/** رابط أيقونة Postaura المعتمدة (دائرة مرجانية + P أبيض بداخله مثلث A صاعد). */
export const LOGO_ICON_URL = "/r2-storage/postaura_icon_ae49dd61.png";

/** الأيقونة فقط (دون النص) — تُستخدم في الهيدر والفوتر وأماكن أخرى. */
export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <img
      src={LOGO_ICON_URL}
      alt="Postaura"
      className={className}
      width={36}
      height={36}
      loading="eager"
      decoding="async"
    />
  );
}

export default function Logo({ className = "", showText = true }: LogoProps) {
  const t = useT();
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <LogoMark className="h-9 w-9 shrink-0 rounded-full" />
      {showText && (
        <span className="font-display text-xl font-extrabold tracking-tight text-secondary">
          {t("brand.name")}
        </span>
      )}
    </div>
  );
}
