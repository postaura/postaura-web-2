import { useState } from "react";
import { useRoute, Link, useLocation } from "wouter";
import { ArrowRight, ArrowLeft, User, Wallet, CreditCard, Sparkles, Briefcase, ShieldCheck, Trash2, Loader2 } from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { trpc } from "@/lib/trpc";
import { useT, useI18n } from "@/contexts/I18nContext";

function StatBox({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border bg-muted/20 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-semibold tabular-nums">{value}</p>
    </div>
  );
}

export default function AdminUserDetail() {
  const t = useT();
  const { dir } = useI18n();
  const Back = dir === "rtl" ? ArrowRight : ArrowLeft;
  const [, params] = useRoute("/admin/users/:id");
  const [, navigate] = useLocation();
  const { user: me } = useAuth();
  const userId = Number(params?.id ?? 0);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const detail = trpc.admin.userDetail.useQuery({ userId }, { enabled: userId > 0 });
  const deleteUser = trpc.admin.deleteUser.useMutation({
    onSuccess: () => {
      toast.success("تم حذف الحساب وكل بياناته نهائياً");
      setConfirmOpen(false);
      navigate("/admin/users");
    },
    onError: (err) => {
      toast.error(err.message || "تعذّر حذف الحساب");
    },
  });

  const fmtDate = (d: unknown) => (d ? new Date(d as string).toLocaleString() : "—");
  const fmtMoney = (v: unknown) => `$${Number(v ?? 0).toFixed(2)}`;

  return (
    <AdminLayout active="users">
      <div className="mb-4">
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <Back className="h-4 w-4" />
          {t("admin.userDetail.back")}
        </Link>
      </div>

      {detail.isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      ) : !detail.data ? (
        <p className="py-12 text-center text-muted-foreground">{t("admin.userDetail.notFound")}</p>
      ) : (
        (() => {
          const { user, brands, recentContents, transactions, payments } = detail.data;
          const quotaStr = `${user.quotaUsed ?? 0} / ${user.quotaTotal ?? 0}`;
          return (
            <div className="space-y-6">
              {/* رأس البطاقة */}
              <Card>
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <User className="h-7 w-7" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-xl font-bold">{user.name ?? `#${user.id}`}</h2>
                        <Badge variant={user.role === "admin" ? "default" : "secondary"} className="gap-1">
                          {user.role === "admin" && <ShieldCheck className="h-3 w-3" />}
                          {user.role}
                        </Badge>
                      </div>
                      <p className="truncate text-sm text-muted-foreground" dir="ltr">{user.email ?? "—"}</p>
                    </div>
                    <div className="text-end">
                      <p className="text-xs text-muted-foreground">{t("admin.userDetail.balance")}</p>
                      <p className="text-2xl font-bold tabular-nums">{fmtMoney(user.creditBalance)}</p>
                    </div>
                    {me?.id !== user.id && (
                      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                        <AlertDialogTrigger asChild>
                          <Button variant="outline" className="gap-2 border-destructive/40 text-destructive hover:bg-destructive hover:text-destructive-foreground">
                            <Trash2 className="h-4 w-4" />
                            حذف الحساب
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>حذف حساب المستخدم نهائياً؟</AlertDialogTitle>
                            <AlertDialogDescription>
                              سيُحذف حساب «{user.name ?? user.email ?? `#${user.id}`}» وكل بياناته (العلامات، المنتجات، التصاميم، الرصيد، المدفوعات، والربط بالمنصات) بشكل نهائي. لا يمكن التراجع عن هذا الإجراء.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel disabled={deleteUser.isPending}>إلغاء</AlertDialogCancel>
                            <AlertDialogAction
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              disabled={deleteUser.isPending}
                              onClick={(e) => {
                                e.preventDefault();
                                deleteUser.mutate({ userId: user.id });
                              }}
                            >
                              {deleteUser.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "حذف نهائي"}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <StatBox label={t("admin.userDetail.plan")} value={user.planTier && user.planTier !== "none" ? user.planTier : "—"} />
                    <StatBox label={t("admin.userDetail.quota")} value={quotaStr} />
                    <StatBox label={t("admin.userDetail.extraImages")} value={user.extraImages ?? 0} />
                    <StatBox label={t("admin.userDetail.recurring")} value={user.recurringStatus ?? "none"} />
                    <StatBox label={t("admin.userDetail.joined")} value={fmtDate(user.createdAt)} />
                    <StatBox label={t("admin.userDetail.lastSeen")} value={fmtDate(user.lastSignedIn)} />
                  </div>
                </CardContent>
              </Card>

              {/* العلامات التجارية */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Briefcase className="h-4 w-4" /> {t("admin.userDetail.brands")} ({brands.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {brands.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">{t("admin.userDetail.brandsEmpty")}</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {brands.map((b) => (
                        <Badge key={b.id} variant="outline" className="text-sm">
                          {b.name} <span className="ms-1 text-muted-foreground">· {b.heroType === "product" ? t("brands.product") : t("brands.service")}</span>
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <div className="grid gap-6 lg:grid-cols-2">
                {/* المعاملات المالية */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Wallet className="h-4 w-4" /> {t("admin.userDetail.transactions")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {transactions.length === 0 ? (
                      <p className="py-6 text-center text-sm text-muted-foreground">{t("admin.userDetail.transactionsEmpty")}</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>{t("admin.fin.col.type")}</TableHead>
                              <TableHead>{t("admin.fin.col.amount")}</TableHead>
                              <TableHead>{t("admin.fin.col.date")}</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {transactions.map((tx) => (
                              <TableRow key={tx.id}>
                                <TableCell>
                                  <Badge variant={tx.kind === "refund" ? "outline" : tx.kind === "topup" ? "default" : "secondary"}>
                                    {tx.kind}
                                  </Badge>
                                </TableCell>
                                <TableCell className="tabular-nums" dir="ltr">{fmtMoney(tx.amount)}</TableCell>
                                <TableCell className="text-muted-foreground">{fmtDate(tx.createdAt)}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* المدفوعات */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <CreditCard className="h-4 w-4" /> {t("admin.userDetail.payments")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {payments.length === 0 ? (
                      <p className="py-6 text-center text-sm text-muted-foreground">{t("admin.userDetail.paymentsEmpty")}</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>{t("admin.fin.col.amount")}</TableHead>
                              <TableHead>{t("admin.fin.col.type")}</TableHead>
                              <TableHead>{t("admin.fin.col.status")}</TableHead>
                              <TableHead>{t("admin.fin.col.date")}</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {payments.map((p) => (
                              <TableRow key={p.id}>
                                <TableCell className="tabular-nums" dir="ltr">{fmtMoney(p.amount)}</TableCell>
                                <TableCell className="text-muted-foreground">{p.purpose ?? "—"}</TableCell>
                                <TableCell><Badge variant="secondary">{p.status}</Badge></TableCell>
                                <TableCell className="text-muted-foreground">{fmtDate(p.createdAt)}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* آخر التصاميم */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Sparkles className="h-4 w-4" /> {t("admin.userDetail.contents")}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {recentContents.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">{t("admin.userDetail.contentsEmpty")}</p>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                      {recentContents.map((c) => (
                        <div key={c.id} className="overflow-hidden rounded-lg border bg-muted/20">
                          {c.resultImageUrl ? (
                            <img src={c.resultImageUrl} alt={`#${c.id}`} className="aspect-square w-full object-cover" loading="lazy" />
                          ) : (
                            <div className="flex aspect-square w-full items-center justify-center text-xs text-muted-foreground">
                              {c.status}
                            </div>
                          )}
                          <div className="p-1.5 text-center text-[10px] text-muted-foreground">#{c.id}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          );
        })()
      )}
    </AdminLayout>
  );
}
