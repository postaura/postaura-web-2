import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Menu, X, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/_core/hooks/useAuth";
import Logo from "./Logo";
import LanguageSwitcher from "./LanguageSwitcher";
import LoginDialog from "./LoginDialog";
import { useT } from "@/contexts/I18nContext";
import type { TKey } from "@/lib/i18n/translations";
import { useTheme } from "@/contexts/ThemeContext";

const NAV_LINKS: { href: string; key: TKey }[] = [
  { href: "/#features", key: "nav.styles" },
  { href: "/gallery", key: "nav.gallery" },
  { href: "/#how", key: "nav.how" },
  { href: "/#pricing", key: "nav.pricing" },
  { href: "/faq", key: "nav.faq" },
];

export default function Navbar() {
  const { isAuthenticated, loading } = useAuth();
  const [open, setOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [, navigate] = useLocation();
  const t = useT();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/70 bg-background/80 backdrop-blur-xl transition-colors duration-200">
      <nav className="container flex h-16 items-center justify-between">
        <Link href="/">
          <Logo />
        </Link>

        <div className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-secondary"
            >
              {t(l.key)}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-2 md:flex">
          <LanguageSwitcher />
          {toggleTheme && (
            <button
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الليلي'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-transparent text-muted-foreground transition-all duration-200 hover:bg-muted hover:text-foreground press-scale"
            >
              {theme === 'dark'
                ? <Sun className="h-[18px] w-[18px]" />
                : <Moon className="h-[18px] w-[18px]" />}
            </button>
          )}
          {!loading && isAuthenticated ? (
            <Button className="press-scale" onClick={() => navigate("/app")}>
              {t("nav.dashboard")}
            </Button>
          ) : (
            <>
              <Button variant="ghost" className="press-scale text-secondary" onClick={() => setLoginOpen(true)}>
                {t("nav.login")}
              </Button>
              <Button className="press-scale" onClick={() => setLoginOpen(true)}>{t("nav.startFree")}</Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 md:hidden">
          <LanguageSwitcher />
          {toggleTheme && (
            <button
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الليلي'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-transparent text-muted-foreground transition-all duration-200 hover:bg-muted hover:text-foreground"
            >
              {theme === 'dark'
                ? <Sun className="h-[18px] w-[18px]" />
                : <Moon className="h-[18px] w-[18px]" />}
            </button>
          )}
          <button
            className="flex h-10 w-10 items-center justify-center rounded-lg text-secondary"
            onClick={() => setOpen((v) => !v)}
            aria-label={t("nav.menu")}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      <LoginDialog open={loginOpen} onClose={() => setLoginOpen(false)} />

      {open && (
        <div className="border-t border-border bg-background md:hidden transition-colors duration-200">
          <div className="container flex flex-col gap-1 py-4">
            {NAV_LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted"
              >
                {t(l.key)}
              </a>
            ))}
            <div className="mt-2 flex flex-col gap-2">
              {!loading && isAuthenticated ? (
                <Button onClick={() => navigate("/app")}>{t("nav.dashboard")}</Button>
              ) : (
                <>
                  <Button variant="outline" className="w-full bg-background" onClick={() => { setOpen(false); setLoginOpen(true); }}>
                    {t("nav.login")}
                  </Button>
                  <Button className="w-full" onClick={() => { setOpen(false); setLoginOpen(true); }}>{t("nav.startFree")}</Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
