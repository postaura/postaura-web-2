/**
 * نظام التدويل (i18n) لواجهة الموقع.
 * - يكشف لغة المتصفح تلقائياً عند أول زيارة، ويحفظ اختيار المستخدم في localStorage.
 * - يضبط اتجاه الصفحة (RTL/LTR) و lang على عنصر <html> تلقائياً حسب اللغة.
 * - يوفّر الهوك useT() لجلب النصوص المترجمة عبر مفتاح، مع رجوع آمن للعربية ثم الإنجليزية.
 *
 * ملاحظة معمارية: هذا التدويل يخص واجهة الموقع فقط، ولا علاقة له بلغة التصميم
 * الناتج من المولّد (designLang) — وهما منفصلان تماماً بقرار التصميم.
 */
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getLang, normalizeLang, DEFAULT_LANG } from "@shared/languages";
import { translations, type TKey } from "@/lib/i18n/translations";

const STORAGE_KEY = "postaura_ui_lang";

type I18nContextValue = {
  lang: string;
  dir: "rtl" | "ltr";
  setLang: (code: string) => void;
  t: (key: TKey, vars?: Record<string, string | number>) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

function detectInitialLang(): string {
  if (typeof window === "undefined") return DEFAULT_LANG;
  // 1) اختيار المستخدم المحفوظ له الأولوية
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) return normalizeLang(saved);
  } catch {
    /* تجاهل أخطاء localStorage (وضع التصفح الخاص) */
  }
  // 2) كشف لغة المتصفح
  const nav = window.navigator;
  const candidates = [
    ...(Array.isArray(nav.languages) ? nav.languages : []),
    nav.language,
  ].filter(Boolean) as string[];
  for (const c of candidates) {
    const norm = normalizeLang(c);
    // normalizeLang يرجع DEFAULT_LANG عند عدم الدعم؛ نقبل فقط تطابقاً فعلياً
    if (norm === normalizeLang(c) && getLang(norm).code === norm && norm !== DEFAULT_LANG) {
      return norm;
    }
    if (norm !== DEFAULT_LANG) return norm;
  }
  return DEFAULT_LANG;
}

function interpolate(text: string, vars?: Record<string, string | number>): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (m, k) =>
    Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m,
  );
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<string>(() => detectInitialLang());

  const dir = getLang(lang).direction;

  // مزامنة اتجاه ولغة المستند مع اللغة الحالية
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  const setLang = (code: string) => {
    const norm = normalizeLang(code);
    setLangState(norm);
    try {
      window.localStorage.setItem(STORAGE_KEY, norm);
    } catch {
      /* تجاهل */
    }
  };

  const t = useMemo(() => {
    return (key: TKey, vars?: Record<string, string | number>): string => {
      const dict = translations[lang] ?? {};
      const arDict = translations[DEFAULT_LANG] ?? {};
      const enDict = translations["en"] ?? {};
      const val =
        dict[key] ?? arDict[key] ?? enDict[key] ?? (key as string);
      return interpolate(val, vars);
    };
  }, [lang]);

  const value = useMemo<I18nContextValue>(
    () => ({ lang, dir, setLang, t }),
    [lang, dir, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return ctx;
}

/** اختصار شائع: const t = useT(); ثم t("nav.home") */
export function useT() {
  return useI18n().t;
}
