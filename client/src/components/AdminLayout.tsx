import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Users,
  Wallet,
  CreditCard,
  ImageIcon,
  Sparkles,
  Ticket,
  Bell,
  ScrollText,
  RefreshCw,
  Settings,
  ArrowLeft,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useAuth } from "@/_core/hooks/useAuth";
import { useT, useI18n } from "@/contexts/I18nContext";
import { getLoginUrl } from "@/const";

type AdminTabKey =
  | "overview"
  | "users"
  | "credit"
  | "finance"
  | "generations"
  | "gallery"
  | "coupons"
  | "broadcast"
  | "subscriptions"
  | "settings"
  | "fraud"
  | "audit";

/** adminOnly: وحدات مالية/حسّاسة لا يراها الوسيط (mediator). */
const NAV: { key: AdminTabKey; path: string; icon: typeof LayoutDashboard; labelKey: string; adminOnly?: boolean }[] = [
  { key: "overview", path: "/admin", icon: LayoutDashboard, labelKey: "admin.nav.overview" },
  { key: "users", path: "/admin/users", icon: Users, labelKey: "admin.nav.users" },
  { key: "credit", path: "/admin/credit", icon: Wallet, labelKey: "admin.nav.credit", adminOnly: true },
  { key: "finance", path: "/admin/finance", icon: CreditCard, labelKey: "admin.nav.finance", adminOnly: true },
  { key: "subscriptions", path: "/admin/subscriptions", icon: RefreshCw, labelKey: "admin.nav.subscriptions", adminOnly: true },
  { key: "generations", path: "/admin/generations", icon: Sparkles, labelKey: "admin.nav.generations" },
  { key: "gallery", path: "/admin/gallery", icon: ImageIcon, labelKey: "admin.nav.gallery" },
  { key: "coupons", path: "/admin/coupons", icon: Ticket, labelKey: "admin.nav.coupons" },
  { key: "broadcast", path: "/admin/broadcast", icon: Bell, labelKey: "admin.nav.broadcast" },
  { key: "fraud", path: "/admin/fraud", icon: ShieldAlert, labelKey: "admin.nav.fraud", adminOnly: true },
  { key: "audit", path: "/admin/audit", icon: ScrollText, labelKey: "admin.nav.audit" },
  { key: "settings", path: "/admin/settings", icon: Settings, labelKey: "admin.nav.settings", adminOnly: true },
];

export default function AdminLayout({
  active,
  children,
}: {
  active: AdminTabKey;
  children: ReactNode;
}) {
  const t = useT();
  const { dir } = useI18n();
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const Arrow = dir === "rtl" ? ArrowRight : ArrowLeft;

  // أثناء تحميل حالة المصادقة: لا تومض بشاشة رفض.
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30">
        <p className="text-sm text-muted-foreground">{t("admin.common.loading")}</p>
      </div>
    );
  }

  // حماية على مستوى الواجهة (الحماية الحقيقية في الخادم عبر adminProcedure).
  if (!user) {
    if (typeof window !== "undefined") window.location.href = getLoginUrl();
    return null;
  }
  const isAdmin = user.role === "admin";
  const isMediator = user.role === "mediator";
  if (!isAdmin && !isMediator) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-muted/30 px-6 text-center">
        <ShieldAlert className="h-14 w-14 text-destructive" />
        <h1 className="text-2xl font-bold">{t("admin.denied.title")}</h1>
        <p className="max-w-md text-muted-foreground">{t("admin.denied.desc")}</p>
        <Button onClick={() => navigate("/")}>{t("admin.denied.home")}</Button>
      </div>
    );
  }

  // الوسيط ممنوع من الوحدات المالية/الحسّاسة: نخفيها من التنقّل ونمنع عرض صفحاتها.
  const navItems = NAV.filter((item) => isAdmin || !item.adminOnly);
  const activeIsBlocked = isMediator && NAV.find((n) => n.key === active)?.adminOnly;
  if (activeIsBlocked) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-muted/30 px-6 text-center">
        <ShieldAlert className="h-14 w-14 text-destructive" />
        <h1 className="text-2xl font-bold">{t("admin.denied.title")}</h1>
        <p className="max-w-md text-muted-foreground">{t("admin.mediator.financeBlocked")}</p>
        <Button onClick={() => navigate("/admin")}>{t("admin.nav.overview")}</Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-muted/20">
      {/* الشريط الجانبي */}
      <aside className="hidden w-64 shrink-0 flex-col border-e bg-card md:flex">
        <div className="border-b px-5 py-5">
          <h2 className="text-lg font-bold text-primary">{t("admin.title")}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{t("admin.subtitle")}</p>
        </div>
        {isMediator && (
          <div className="mx-3 mt-3 rounded-md bg-amber-100 px-3 py-2 text-xs font-medium text-amber-800">
            {t("admin.mediator.badge")}
          </div>
        )}
        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.key === active;
            return (
              <Link
                key={item.key}
                href={item.path}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground/70 hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{t(item.labelKey as Parameters<typeof t>[0])}</span>
              </Link>
            );
          })}
        </nav>
        <div className="border-t p-3">
          <Link
            href="/app"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Arrow className="h-4 w-4" />
            <span>{t("admin.backToApp")}</span>
          </Link>
        </div>
      </aside>

      {/* المحتوى */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-card/80 px-4 py-3 backdrop-blur md:px-6">
          {/* تنقّل أفقي للجوال */}
          <div className="flex items-center gap-1 overflow-x-auto md:hidden">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.key === active;
              return (
                <Link
                  key={item.key}
                  href={item.path}
                  className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium ${
                    isActive ? "bg-primary text-primary-foreground" : "text-foreground/70"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t(item.labelKey as Parameters<typeof t>[0])}</span>
                </Link>
              );
            })}
          </div>
          <h1 className="hidden text-lg font-semibold md:block">
            {t(NAV.find((n) => n.key === active)!.labelKey as Parameters<typeof t>[0])}
          </h1>
          <div className="flex items-center gap-2">
            <LanguageSwitcher variant="outline" />
            <span className="hidden text-sm text-muted-foreground sm:inline">{user.name}</span>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
