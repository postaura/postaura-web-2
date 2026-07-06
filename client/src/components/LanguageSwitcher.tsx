import { Globe, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LANGUAGES } from "@shared/languages";
import { useI18n } from "@/contexts/I18nContext";

/**
 * مبدّل لغة واجهة الموقع. يعرض الأعلام والأسماء الأصلية،
 * ويغيّر لغة الواجهة فوراً (مع ضبط الاتجاه تلقائياً عبر المزوّد).
 */
export default function LanguageSwitcher({
  variant = "ghost",
}: {
  variant?: "ghost" | "outline";
}) {
  const { lang, setLang } = useI18n();
  const current = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={variant}
          size="sm"
          className="press-scale gap-1.5 text-secondary"
          aria-label="Language"
        >
          <Globe className="h-4 w-4" />
          <span className="text-base leading-none">{current.flag}</span>
          <span className="hidden text-xs font-medium sm:inline">
            {current.code.toUpperCase()}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-80 overflow-y-auto">
        {LANGUAGES.map((l) => (
          <DropdownMenuItem
            key={l.code}
            onClick={() => setLang(l.code)}
            className="flex items-center gap-2.5"
          >
            <span className="text-base leading-none">{l.flag}</span>
            <span className="flex-1">{l.nativeName}</span>
            {l.code === lang && <Check className="h-3.5 w-3.5 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
