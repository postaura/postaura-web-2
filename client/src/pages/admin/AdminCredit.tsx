import { useState } from "react";
import { Link } from "wouter";
import { Search, PlusCircle, RotateCcw, User, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import AdminLayout from "@/components/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useT } from "@/contexts/I18nContext";

type FoundUser = { id: number; name: string; email: string | null; creditBalance: string | null };

export default function AdminCredit() {
  const t = useT();
  const utils = trpc.useUtils();
  const [email, setEmail] = useState("");
  const [found, setFound] = useState<FoundUser | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  const lookup = trpc.admin.lookupByEmail.useQuery(
    { email: email.trim() },
    { enabled: false, retry: false },
  );

  const detail = trpc.admin.userDetail.useQuery(
    { userId: found?.id ?? 0 },
    { enabled: !!found },
  );
  const recentTx = detail.data?.transactions ?? [];

  const refetchUser = async () => {
    const r = await utils.admin.lookupByEmail.fetch({ email: email.trim() });
    setFound(r as FoundUser);
  };

  const grant = trpc.admin.grantCredit.useMutation({
    onSuccess: async (r) => {
      toast.success(t("admin.credit.granted") + `$${(r.balance ?? 0).toFixed(2)}`);
      setAmount("");
      setNote("");
      await refetchUser();
    },
    onError: (e) => toast.error(e.message),
  });

  const refund = trpc.admin.refund.useMutation({
    onSuccess: async (r) => {
      toast.success(t("admin.credit.granted") + `$${(r.balance ?? 0).toFixed(2)}`);
      setAmount("");
      setNote("");
      await refetchUser();
    },
    onError: (e) => toast.error(e.message),
  });

  const doLookup = async () => {
    if (!email.trim()) return;
    try {
      const r = await lookup.refetch();
      if (r.data) setFound(r.data as FoundUser);
      else setFound(null);
    } catch {
      setFound(null);
      toast.error(t("admin.credit.notFound"));
    }
  };

  const amt = parseFloat(amount);
  const valid = found && !isNaN(amt) && amt > 0;

  return (
    <AdminLayout active="credit">
      <div className="mx-auto max-w-2xl space-y-5">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("admin.credit.title")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>{t("admin.credit.emailLabel")}</Label>
              <div className="flex gap-2">
                <Input
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && doLookup()}
                  placeholder="customer@email.com"
                />
                <Button onClick={doLookup} disabled={lookup.isFetching} className="gap-1.5 shrink-0">
                  <Search className="h-4 w-4" />
                  {t("admin.credit.lookup")}
                </Button>
              </div>
            </div>

            {found && (
              <div className="rounded-xl border bg-muted/30 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <User className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{found.name}</p>
                    <p className="truncate text-sm text-muted-foreground" dir="ltr">{found.email}</p>
                  </div>
                  <div className="text-end">
                    <p className="text-xs text-muted-foreground">{t("admin.credit.currentBalance")}</p>
                    <p className="text-lg font-bold tabular-nums">
                      ${Number(found.creditBalance ?? 0).toFixed(2)}
                    </p>
                  </div>
                </div>
                <div className="mt-3 border-t pt-3">
                  <Link
                    href={`/admin/users/${found.id}`}
                    className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    {t("admin.credit.viewFullProfile")}
                  </Link>
                </div>
              </div>
            )}

            {found && (
              <div className="rounded-xl border p-4">
                <p className="mb-3 text-sm font-semibold">{t("admin.credit.recentTx")}</p>
                {recentTx.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">{t("admin.credit.recentTxEmpty")}</p>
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
                        {recentTx.slice(0, 8).map((tx) => (
                          <TableRow key={tx.id}>
                            <TableCell>
                              <Badge variant={tx.kind === "refund" ? "outline" : tx.kind === "topup" ? "default" : "secondary"}>
                                {tx.kind}
                              </Badge>
                            </TableCell>
                            <TableCell className="tabular-nums" dir="ltr">${Number(tx.amount ?? 0).toFixed(2)}</TableCell>
                            <TableCell className="text-muted-foreground">
                              {tx.createdAt ? new Date(tx.createdAt).toLocaleString() : "—"}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            )}

            {found && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>{t("admin.credit.amount")}</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      dir="ltr"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("admin.credit.note")}</Label>
                    <Input value={note} onChange={(e) => setNote(e.target.value)} />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    className="gap-1.5"
                    disabled={!valid || grant.isPending}
                    onClick={() => grant.mutate({ userId: found.id, amount: amt, note: note || undefined })}
                  >
                    <PlusCircle className="h-4 w-4" />
                    {t("admin.credit.grant")}
                  </Button>
                  <Button
                    variant="outline"
                    className="gap-1.5"
                    disabled={!valid || refund.isPending}
                    onClick={() => refund.mutate({ userId: found.id, amount: amt, note: note || undefined })}
                  >
                    <RotateCcw className="h-4 w-4" />
                    {t("admin.credit.refund")}
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
