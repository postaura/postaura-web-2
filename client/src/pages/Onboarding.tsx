import { useEffect } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLogin } from "@/contexts/LoginDialogContext";
import { Button } from "@/components/ui/button";
import Logo from "@/components/Logo";
import { Loader2 } from "lucide-react";
import { useT } from "@/contexts/I18nContext";

// بعد إلغاء التفريق بين أنواع الحساب لم تعد هناك حاجة لاختيار نوع الحساب.
// تبقى هذه الصفحة لإعادة التوجيه فقط: المستخدم المسجّل يُنقل للتطبيق،
// ومن ليس لديه علامة يُنقل لإنشاء علامته الأولى.
export default function Onboarding() {
  const t = useT();
  const { user, loading } = useAuth();
  const { openLogin } = useLogin();
  const [, navigate] = useLocation();

  const { data: brands, isLoading: brandsLoading } = trpc.business.list.useQuery(undefined, {
    enabled: !!user,
  });

  useEffect(() => {
    if (!user || brandsLoading) return;
    if ((brands ?? []).length === 0) {
      navigate("/app/business?new=1");
    } else {
      navigate("/app");
    }
  }, [user, brands, brandsLoading, navigate]);

  if (!loading && !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 p-6">
        <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 text-center soft-shadow">
          <Logo className="justify-center" />
          <h1 className="mt-6 font-display text-xl font-bold text-secondary">{t("onb.loginTitle")}</h1>
          <Button className="press-scale mt-6 w-full" onClick={openLogin}>
            {t("onb.login")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center">
      <Loader2 className="h-7 w-7 animate-spin text-primary" />
    </div>
  );
}
