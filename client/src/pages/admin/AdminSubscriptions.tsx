import { useState } from "react";
import { Link } from "wouter";
import { RefreshCw, XCircle, CheckCircle2, ExternalLink, CreditCard, Activity, RotateCw, History } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import AdminLayout from "@/components/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useT } from "@/contexts/I18nContext";

type Row = {
  id: number;
  name: string | null;
  email: string | null;
  planTier: string;
  billingCycle: string;
  recurringId: string | null;
  recurringStatus: "none" | "active" | "canceled" | "failed";
  recurringMode?: "managed" | "vendor" | "none" | null;
  cardMasked?: string | null;
  cardBrand?: string | null;
  recurringFailedAttempts?: number | null;
  autoRenew: boolean;
  renewsAt: Date | null;
  lastRecurringChargeAt: Date | null;
  pendingDowngradeTier: string;
};

type ChargeLogRow = {
  id: number;
  userId: number;
  userName: string | null;
  amount: string;
  status: string;
  invoiceId: string | null;
  createdAt: Date | null;
};

function fmtDate(d: Date | null): string {
  if (!d) return "—";
  return new Date(d).toLocaleString();
}

export default function AdminSubscriptions() {
  const t = useT();
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.admin.recurring.useQuery();
  const { data: cronHealth } = trpc.admin.recurringCronHealth.useQuery();
  const { data: chargeLog, isLoading: logLoading } = trpc.admin.recurringChargeLog.useQuery({ limit: 100 });
  const [cancelTarget, setCancelTarget] = useState<Row | null>(null);
  const [retryTarget, setRetryTarget] = useState<Row | null>(null);

  const cancelMut = trpc.admin.cancelUserRecurring.useMutation({
    onSuccess: (res) => {
      toast.success(res.remoteOk ? t("admin.subs.cancelDone") : t("admin.subs.cancelRemoteFail"));
      utils.admin.recurring.invalidate();
      setCancelTarget(null);
    },
    onError: (e) => toast.error(e.message),
  });

  const stateMut = trpc.admin.setRecurringState.useMutation({
    onSuccess: () => {
      toast.success(t("admin.subs.stateUpdated"));
      utils.admin.recurring.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const retryMut = trpc.admin.retryVendorCharge.useMutation({
    onSuccess: () => {
      toast.success(t("admin.subs.retryDone"));
      utils.admin.recurring.invalidate();
      utils.admin.recurringChargeLog.invalidate();
      setRetryTarget(null);
    },
    onError: (e) => {
      toast.error(e.message);
      setRetryTarget(null);
    },
  });

  const statusBadge = (s: Row["recurringStatus"]) => {
    const map: Record<Row["recurringStatus"], { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
      active: { label: t("admin.subs.statusActive"), variant: "default" },
      canceled: { label: t("admin.subs.statusCanceled"), variant: "secondary" },
      failed: { label: t("admin.subs.statusFailed"), variant: "destructive" },
      none: { label: t("admin.subs.statusNone"), variant: "outline" },
    };
    const it = map[s];
    return <Badge variant={it.variant}>{it.label}</Badge>;
  };

  const modeBadge = (m: Row["recurringMode"]) => {
    if (m === "vendor") return <Badge variant="default">{t("admin.subs.modeVendor")}</Badge>;
    if (m === "managed") return <Badge variant="secondary">{t("admin.subs.modeManaged")}</Badge>;
    return <span className="text-muted-foreground">—</span>;
  };

  const chargeStatusBadge = (s: string) => {
    const variant = s === "paid" ? "default" : s === "failed" ? "destructive" : s === "pending" ? "outline" : "secondary";
    return <Badge variant={variant as "default" | "secondary" | "destructive" | "outline"}>{s}</Badge>;
  };

  const rows = (data ?? []) as Row[];
  const logs = (chargeLog ?? []) as ChargeLogRow[];
  const lastRun = (cronHealth?.lastRun ?? null) as
    | { ok: boolean; scanned: number; renewed: number; failed: number; timestamp: string; vendorScanned?: number; vendorCharged?: number }
    | null;

  // مؤشر صحة الـ cron: أخضر إن آخر تشغيل خلال آخر 26 ساعة.
  const cronFresh = lastRun?.timestamp
    ? (Date.now() - new Date(lastRun.timestamp).getTime()) < 26 * 60 * 60 * 1000
    : false;

  return (
    <AdminLayout active="subscriptions">
      {/* مؤشر صحة المهمة الدورية */}
      <Card className="mb-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className={`h-5 w-5 ${cronFresh ? "text-green-600" : "text-destructive"}`} />
            {t("admin.subs.cronTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!lastRun ? (
            <p className="text-sm text-muted-foreground">{t("admin.subs.cronNever")}</p>
          ) : (
            <div className="flex flex-wrap gap-4 text-sm">
              <div className="flex items-center gap-2">
                <span className={`inline-block h-2.5 w-2.5 rounded-full ${cronFresh ? "bg-green-500" : "bg-red-500"}`} />
                <span className="font-medium">{cronFresh ? t("admin.subs.cronHealthy") : t("admin.subs.cronStale")}</span>
              </div>
              <div className="text-muted-foreground">{t("admin.subs.cronLastRun")}: <span className="font-mono">{fmtDate(lastRun.timestamp ? new Date(lastRun.timestamp) : null)}</span></div>
              <div className="text-muted-foreground">{t("admin.subs.cronScanned")}: <b>{(lastRun.vendorScanned ?? 0) + (lastRun.scanned ?? 0)}</b></div>
              <div className="text-muted-foreground">{t("admin.subs.cronRenewed")}: <b className="text-green-600">{lastRun.renewed ?? 0}</b></div>
              <div className="text-muted-foreground">{t("admin.subs.cronFailed")}: <b className="text-destructive">{lastRun.failed ?? 0}</b></div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5 text-primary" />
            {t("admin.subs.title")}
          </CardTitle>
          <p className="text-sm text-muted-foreground">{t("admin.subs.desc")}</p>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-12"><Spinner /></div>
          ) : rows.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">{t("admin.subs.empty")}</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("admin.subs.user")}</TableHead>
                    <TableHead>{t("admin.subs.plan")}</TableHead>
                    <TableHead>{t("admin.subs.mode")}</TableHead>
                    <TableHead>{t("admin.subs.card")}</TableHead>
                    <TableHead>{t("admin.subs.status")}</TableHead>
                    <TableHead>{t("admin.subs.autoRenew")}</TableHead>
                    <TableHead>{t("admin.subs.renewsAt")}</TableHead>
                    <TableHead>{t("admin.subs.lastCharge")}</TableHead>
                    <TableHead>{t("admin.subs.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>
                        <Link
                          href={`/admin/users/${r.id}`}
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        >
                          {r.name || `#${r.id}`}
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                        <div className="text-xs text-muted-foreground">{r.email || "—"}</div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {r.planTier}
                        <div className="text-xs text-muted-foreground">{r.billingCycle}</div>
                      </TableCell>
                      <TableCell>{modeBadge(r.recurringMode)}</TableCell>
                      <TableCell className="whitespace-nowrap text-xs">
                        {r.cardMasked ? (
                          <span className="inline-flex items-center gap-1">
                            <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />
                            {r.cardBrand ? `${r.cardBrand} ` : ""}{r.cardMasked}
                          </span>
                        ) : "—"}
                      </TableCell>
                      <TableCell>
                        {statusBadge(r.recurringStatus)}
                        {(r.recurringFailedAttempts ?? 0) > 0 && (
                          <div className="text-xs text-destructive mt-0.5">{t("admin.subs.failedAttempts")}: {r.recurringFailedAttempts}</div>
                        )}
                      </TableCell>
                      <TableCell>{r.autoRenew ? t("admin.subs.yes") : t("admin.subs.no")}</TableCell>
                      <TableCell className="whitespace-nowrap text-xs">{fmtDate(r.renewsAt)}</TableCell>
                      <TableCell className="whitespace-nowrap text-xs">{fmtDate(r.lastRecurringChargeAt)}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {/* إعادة محاولة الخصم — لمشتركي vendor فقط */}
                          {r.recurringMode === "vendor" && r.recurringStatus !== "canceled" && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8"
                              disabled={!r.cardMasked || retryMut.isPending}
                              onClick={() => setRetryTarget(r)}
                            >
                              <RotateCw className="me-1 h-3.5 w-3.5" />
                              {t("admin.subs.retryCharge")}
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 border-destructive/40 text-destructive hover:bg-destructive/10"
                            disabled={r.recurringStatus === "canceled" || cancelMut.isPending}
                            onClick={() => setCancelTarget(r)}
                          >
                            <XCircle className="me-1 h-3.5 w-3.5" />
                            {t("admin.subs.cancel")}
                          </Button>
                          {r.recurringStatus === "failed" && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8"
                                disabled={stateMut.isPending}
                                onClick={() => stateMut.mutate({ userId: r.id, status: "active" })}
                              >
                                <CheckCircle2 className="me-1 h-3.5 w-3.5" />
                                {t("admin.subs.markActive")}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8"
                                disabled={stateMut.isPending}
                                onClick={() => stateMut.mutate({ userId: r.id, status: "canceled" })}
                              >
                                {t("admin.subs.markCanceled")}
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* سجل محاولات الخصم الشهري */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5 text-primary" />
            {t("admin.subs.logTitle")}
          </CardTitle>
          <p className="text-sm text-muted-foreground">{t("admin.subs.logDesc")}</p>
        </CardHeader>
        <CardContent>
          {logLoading ? (
            <div className="flex justify-center py-8"><Spinner /></div>
          ) : logs.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">{t("admin.subs.logEmpty")}</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("admin.subs.logDate")}</TableHead>
                    <TableHead>{t("admin.subs.user")}</TableHead>
                    <TableHead>{t("admin.subs.logAmount")}</TableHead>
                    <TableHead>{t("admin.subs.status")}</TableHead>
                    <TableHead>{t("admin.subs.logInvoice")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((l) => (
                    <TableRow key={l.id}>
                      <TableCell className="whitespace-nowrap text-xs">{fmtDate(l.createdAt)}</TableCell>
                      <TableCell>
                        <Link href={`/admin/users/${l.userId}`} className="text-primary hover:underline">
                          {l.userName || `#${l.userId}`}
                        </Link>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">${l.amount}</TableCell>
                      <TableCell>{chargeStatusBadge(l.status)}</TableCell>
                      <TableCell className="font-mono text-xs">{l.invoiceId || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* تأكيد الإلغاء */}
      <AlertDialog open={!!cancelTarget} onOpenChange={(o) => !o && setCancelTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("admin.subs.cancel")}</AlertDialogTitle>
            <AlertDialogDescription>{t("admin.subs.cancelConfirm")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("admin.subs.no")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => cancelTarget && cancelMut.mutate({ userId: cancelTarget.id })}
            >
              {t("admin.subs.cancel")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* تأكيد إعادة محاولة الخصم */}
      <AlertDialog open={!!retryTarget} onOpenChange={(o) => !o && setRetryTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("admin.subs.retryCharge")}</AlertDialogTitle>
            <AlertDialogDescription>{t("admin.subs.retryConfirm")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("admin.subs.no")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => retryTarget && retryMut.mutate({ userId: retryTarget.id })}
            >
              {t("admin.subs.retryCharge")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
