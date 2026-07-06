import { ReactNode, useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLogin } from "@/contexts/LoginDialogContext";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Wand2,
  History as HistoryIcon,
  Building2,
  LogOut,
  Menu,
  X,
  Link2,
  ShieldCheck,
  Sparkles,
  Wallet,
  Crown,
  Briefcase,
  Package,
  ChevronsUpDown,
  Check,
  Loader2,
  Mail,
  CalendarDays,
  Moon,
  Sun,
  Trash2,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useTheme } from "@/contexts/ThemeContext";
import Logo from "./Logo";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/site";
import ServiceCatalogNotice from "./ServiceCatalogNotice";
import { toast } from "sonner";
import { planNameT, type PlanTier } from "@shared/plans";
import { useT } from "@/contexts/I18nContext";
import LanguageSwitcher from "./LanguageSwitcher";

export default function AppLayout({ children }: { children: ReactNode }) {
  const t = useT();
  const { user, loading, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { openLogin } = useLogin();
  const [location, navigate] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showServiceCatalogNotice, setShowServiceCatalogNotice] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const { data: status, isLoading: statusLoading } = trpc.account.status.useQuery(undefined, {
    enabled: !!user,
  });
  const { data: brands } = trpc.business.list.useQuery(undefined, {
    enabled: !!user,
  });
  const utils = trpc.useUtils();

  const deleteAccountMutation = trpc.auth.deleteAccount.useMutation({
    onSuccess: () => {
      toast.success(t("app.deleteAccountSuccess"));
      window.location.href = "/";
    },
    onError: (err) => {
      toast.error(err.message || "تعذّر حذف الحساب");
    },
  });
  const setActive = trpc.business.setActive.useMutation({
    onSuccess: async () => {
      await Promise.all([
        utils.account.status.invalidate(),
        utils.business.get.invalidate(),
        utils.business.list.invalidate(),
        utils.content.eligibility.invalidate(),
        // السجل وربط التواصل يتبعان العلامة النشطة — أعد جلبهما بعد التبديل.
        utils.content.list.invalidate(),
        utils.social.list.invalidate(),
        utils.social.listPosts.invalidate(),
      ]);
      toast.success(t("app.brandSwitched"));
    },
    onError: (e) => toast.error(e.message || t("app.switchFailed")),
  });

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 p-6">
        <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 text-center soft-shadow">
          <Logo className="justify-center" />
          <h1 className="mt-6 font-display text-xl font-bold text-secondary">{t("app.loginToContinue")}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("app.loginDesc")}
          </p>
          <Button className="press-scale mt-6 w-full" onClick={openLogin}>
            {t("app.login")}
          </Button>
          <p className="mt-4 rounded-lg bg-muted/60 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
            {t("app.inAppHint")}
          </p>
          <div className="mt-4 flex justify-center">
            <LanguageSwitcher />
          </div>
        </div>
      </div>
    );
  }

  // تنقل موحّد لكل المستخدمين (أُلغي التفريق بين أنواع الحساب)
  const NAV: Array<{ path: string; label: string; icon: typeof Wand2 }> = [
    { path: "/app", label: t("app.nav.generator"), icon: Wand2 },
    { path: "/app/studio", label: t("app.nav.studio"), icon: Sparkles },
    { path: "/app/brands", label: t("app.nav.brands"), icon: Briefcase },
    { path: "/app/products", label: t("app.nav.products"), icon: Package },
    { path: "/app/subscription", label: t("app.nav.subscription"), icon: Crown },
    { path: "/app/credits", label: t("app.nav.credits"), icon: Wallet },
    { path: "/app/posts", label: t("app.nav.posts"), icon: CalendarDays },
    { path: "/app/history", label: t("app.nav.history"), icon: HistoryIcon },
    { path: "/app/social", label: t("app.nav.social"), icon: Link2 },
  ];

  const activeBrand = (brands ?? []).find((b) => b.id === status?.activeBrandId) ?? (brands ?? [])[0];

  const BrandSwitcher = () => {
    if ((brands ?? []).length === 0) return null;
    return (
      <div className="px-3 pb-1 pt-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex w-full items-center gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2 text-right transition-colors hover:bg-muted">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                {activeBrand?.logoUrl ? (
                  <img src={activeBrand.logoUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] text-muted-foreground">{t("app.activeBrand")}</p>
                <p className="truncate text-xs font-semibold text-secondary">
                  {activeBrand?.name ?? t("app.noBrand")}
                </p>
              </div>
              <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuLabel>{t("app.switchBrand")}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {(brands ?? []).map((b) => (
              <DropdownMenuItem
                key={b.id}
                className="cursor-pointer"
                onClick={() => {
                  if (b.id !== status?.activeBrandId) setActive.mutate({ id: b.id });
                }}
              >
                <span className="flex-1 truncate">{b.name}</span>
                {b.id === status?.activeBrandId && <Check className="h-4 w-4 text-primary" />}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem className="cursor-pointer" onClick={() => navigate("/app/brands")}>
              {t("app.manageBrands")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  };

  const SidebarInner = () => (
    <>
      <div className="flex h-16 items-center px-5">
        <Link href="/">
          <Logo />
        </Link>
      </div>

      <BrandSwitcher />

      <nav className="flex flex-1 flex-col gap-1 px-3 py-2">
        {NAV.map((item) => {
          const active = location === item.path;
          // كتالوج المنتجات: لعلامة من نوع خدمة نُظهر تنبيهاً تشويقياً بدل التنقّل (لا نُخفي المدخل).
          const isCatalog = item.path === "/app/products";
          const blockedForService = isCatalog && activeBrand?.heroType === "service";
          return (
            <button
              key={item.path}
              onClick={() => {
                if (blockedForService) {
                  setShowServiceCatalogNotice(true);
                  setMobileOpen(false);
                  return;
                }
                navigate(item.path);
                setMobileOpen(false);
              }}
              className={`press-scale flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-primary text-white"
                  : "text-muted-foreground hover:bg-muted hover:text-secondary"
              }`}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* بطاقة حالة الاشتراك + الرصيد (معاً للجميع) */}
      {status && (
        <div className="mx-3 mb-2 space-y-2">
          {/* الاشتراك */}
          <button onClick={() => navigate("/app/subscription")} className="block w-full rounded-xl bg-accent px-3 py-2.5 text-right text-xs">
            <p className="text-muted-foreground">{t("app.subscription")}</p>
            {status.planTier && status.planTier !== "none" ? (
              <>
                <p className="font-semibold text-secondary">
                  {planNameT(t, status.planTier as PlanTier)}
                  <span className="mr-1 text-[10px] text-muted-foreground">
                    ({status.billingCycle === "yearly" ? t("app.yearly") : t("app.monthly")})
                  </span>
                </p>
                <p className="text-[10px] text-primary">
                  {t("app.quotaRemaining", { remaining: status.quotaRemaining, total: status.quotaTotal })}
                  {status.extraImages > 0 ? t("app.extraSuffix", { n: status.extraImages }) : ""}
                </p>
              </>
            ) : (
              <p className="font-semibold text-secondary">{t("app.freeTrial")}</p>
            )}
          </button>
          {/* الرصيد — إجمالي موحّد (ترحيبي + مدفوع) */}
          <button onClick={() => navigate("/app/credits")} className="block w-full rounded-xl bg-accent px-3 py-2.5 text-right text-xs">
            <p className="text-muted-foreground">{t("app.balance")}</p>
            <p className="font-display text-base font-bold text-secondary">
              ${status.totalBalance.toFixed(2)}
            </p>
            {status.freeBalance > 0 && (
              <p className="text-[10px] text-primary">
                {t("app.freeIncluded", { amount: status.freeBalance.toFixed(2), count: status.freeRemaining })}
              </p>
            )}
          </button>
        </div>
      )}

      <div className="border-t border-border p-3 space-y-1">
        {toggleTheme && (
          <button
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الليلي'}
            className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-right text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-secondary"
          >
            {theme === 'dark'
              ? <Sun className="h-5 w-5" />
              : <Moon className="h-5 w-5" />}
            <span>{theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الليلي'}</span>
          </button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-right transition-colors hover:bg-muted">
              <Avatar className="h-9 w-9 border">
                <AvatarFallback className="bg-secondary text-xs font-bold text-white">
                  {user.name?.charAt(0).toUpperCase() ?? "؟"}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-secondary">{user.name || t("app.user")}</p>
                <p className="truncate text-xs text-muted-foreground">{user.email || ""}</p>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <div className="px-2 py-1.5">
              <LanguageSwitcher />
            </div>
            <DropdownMenuSeparator />
            {user.role === "admin" && (
              <>
                <DropdownMenuItem onClick={() => navigate("/admin")} className="cursor-pointer">
                  <ShieldCheck className="ml-2 h-4 w-4" />
                  {t("admin.nav.dashboard")}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuItem asChild className="cursor-pointer">
              <a href={CONTACT_MAILTO}>
                <Mail className="ml-2 h-4 w-4" />
                {t("app.support")}
              </a>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => setShowDeleteDialog(true)}
              className="cursor-pointer text-destructive/70 focus:text-destructive/70"
            >
              <Trash2 className="ml-2 h-4 w-4" />
              {t("app.deleteAccount")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={logout} className="cursor-pointer text-destructive focus:text-destructive">
              <LogOut className="ml-2 h-4 w-4" />
              {t("app.logout")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-muted/20 transition-colors duration-200">
      {/* ديالوج تأكيد حذف الحساب */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive">
              {t("app.deleteAccountTitle")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("app.deleteAccountDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteAccountMutation.mutate()}
              disabled={deleteAccountMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteAccountMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                t("app.deleteAccountConfirm")
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <ServiceCatalogNotice
        open={showServiceCatalogNotice}
        onOpenChange={setShowServiceCatalogNotice}
        brandName={activeBrand?.name}
      />
      {/* Sidebar - desktop */}
      <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col border-l border-border bg-background md:flex">
        <SidebarInner />
      </aside>

      {/* Sidebar - mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute right-0 top-0 flex h-full w-72 flex-col bg-background">
            <SidebarInner />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile topbar */}
        <div className="flex h-14 items-center justify-between border-b border-border bg-background px-4 md:hidden transition-colors duration-200">
          <Logo showText={false} />
          <div className="flex items-center gap-1">
            <LanguageSwitcher variant="outline" />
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
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={t("app.menu")}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        <main className="flex-1 p-4 md:p-8">
          {statusLoading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
