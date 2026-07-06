import { useState } from "react";
import { Plus, Ticket, Printer, Power, PowerOff, Users } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import AdminLayout from "@/components/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useT } from "@/contexts/I18nContext";
import { printCoupon } from "@/lib/printCoupon";

export default function AdminCoupons() {
  const t = useT();
  const utils = trpc.useUtils();
  const coupons = trpc.admin.coupons.useQuery();

  const [code, setCode] = useState("");
  const [amount, setAmount] = useState("");
  const [desc, setDesc] = useState("");
  const [maxR, setMaxR] = useState("0");
  const [oncePerUser, setOncePerUser] = useState(true);
  const [expires, setExpires] = useState("");

  const create = trpc.admin.createCoupon.useMutation({
    onSuccess: () => {
      utils.admin.coupons.invalidate();
      toast.success(t("admin.coupon.created"));
      setCode("");
      setAmount("");
      setDesc("");
      setMaxR("0");
      setExpires("");
    },
    onError: (e) => toast.error(e.message),
  });

  const toggle = trpc.admin.toggleCoupon.useMutation({
    onSuccess: () => utils.admin.coupons.invalidate(),
    onError: (e) => toast.error(e.message),
  });

  const [redeemFor, setRedeemFor] = useState<{ id: number; code: string } | null>(null);
  const redemptions = trpc.admin.couponRedemptions.useQuery(
    { couponId: redeemFor?.id ?? 0 },
    { enabled: !!redeemFor },
  );

  const amt = parseFloat(amount);
  const valid = code.trim().length >= 3 && !isNaN(amt) && amt > 0;

  return (
    <AdminLayout active="coupons">
      <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
        {/* نموذج الإنشاء */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Plus className="h-4 w-4" />
              {t("admin.coupon.create")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>{t("admin.coupon.code")}</Label>
              <Input
                dir="ltr"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="WELCOME10"
              />
              <p className="text-xs text-muted-foreground">{t("admin.coupon.codeHint")}</p>
            </div>
            <div className="space-y-2">
              <Label>{t("admin.coupon.amount")}</Label>
              <Input type="number" min="0" step="0.01" dir="ltr" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{t("admin.coupon.desc")}</Label>
              <Input value={desc} onChange={(e) => setDesc(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{t("admin.coupon.maxRedemptions")}</Label>
              <Input type="number" min="0" dir="ltr" value={maxR} onChange={(e) => setMaxR(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{t("admin.coupon.expires")}</Label>
              <Input type="date" dir="ltr" value={expires} onChange={(e) => setExpires(e.target.value)} />
            </div>
            <div className="flex items-center justify-between rounded-lg border p-3">
              <Label className="cursor-pointer">{t("admin.coupon.oncePerUser")}</Label>
              <Switch checked={oncePerUser} onCheckedChange={setOncePerUser} />
            </div>
            <Button
              className="w-full gap-1.5"
              disabled={!valid || create.isPending}
              onClick={() =>
                create.mutate({
                  code: code.trim(),
                  creditAmount: amt,
                  description: desc || undefined,
                  maxRedemptions: parseInt(maxR) || 0,
                  oncePerUser,
                  expiresAt: expires ? new Date(expires).getTime() : undefined,
                })
              }
            >
              <Ticket className="h-4 w-4" />
              {t("admin.coupon.submit")}
            </Button>
          </CardContent>
        </Card>

        {/* جدول الأكواد */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("admin.coupon.title")}</CardTitle>
          </CardHeader>
          <CardContent>
            {coupons.isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (coupons.data?.length ?? 0) === 0 ? (
              <p className="py-12 text-center text-muted-foreground">{t("admin.coupon.empty")}</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t("admin.coupon.col.code")}</TableHead>
                      <TableHead>{t("admin.coupon.col.amount")}</TableHead>
                      <TableHead>{t("admin.coupon.col.used")}</TableHead>
                      <TableHead>{t("admin.coupon.col.status")}</TableHead>
                      <TableHead className="text-end">{t("admin.coupon.col.actions")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {coupons.data!.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-mono font-semibold" dir="ltr">{c.code}</TableCell>
                        <TableCell className="tabular-nums" dir="ltr">${Number(c.creditAmount).toFixed(2)}</TableCell>
                        <TableCell className="tabular-nums">
                          {c.redeemedCount}
                          {c.maxRedemptions > 0 ? ` / ${c.maxRedemptions}` : ` / ${t("admin.coupon.unlimited")}`}
                        </TableCell>
                        <TableCell>
                          <Badge variant={c.active ? "default" : "secondary"}>
                            {c.active ? t("admin.coupon.activeLabel") : t("admin.coupon.inactive")}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              className="gap-1.5"
                              onClick={() =>
                                printCoupon({
                                  code: c.code,
                                  amount: Number(c.creditAmount),
                                  description: c.description,
                                })
                              }
                            >
                              <Printer className="h-3.5 w-3.5" />
                              {t("admin.coupon.print")}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="gap-1.5"
                              onClick={() => setRedeemFor({ id: c.id, code: c.code })}
                            >
                              <Users className="h-3.5 w-3.5" />
                              {t("admin.coupon.redemptions")}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="gap-1.5"
                              disabled={toggle.isPending}
                              onClick={() => toggle.mutate({ id: c.id, active: !c.active })}
                            >
                              {c.active ? <PowerOff className="h-3.5 w-3.5" /> : <Power className="h-3.5 w-3.5" />}
                              {c.active ? t("admin.coupon.disable") : t("admin.coupon.enable")}
                            </Button>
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
      </div>

      <Dialog open={!!redeemFor} onOpenChange={(o) => !o && setRedeemFor(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {t("admin.coupon.redemptionsTitle")}
              <span className="font-mono text-primary" dir="ltr">{redeemFor?.code}</span>
            </DialogTitle>
          </DialogHeader>
          {redemptions.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (redemptions.data?.length ?? 0) === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">{t("admin.coupon.redeemEmpty")}</p>
          ) : (
            <div className="max-h-[60vh] overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("admin.coupon.redeemUser")}</TableHead>
                    <TableHead>{t("admin.coupon.redeemAmount")}</TableHead>
                    <TableHead>{t("admin.coupon.redeemDate")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {redemptions.data!.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{r.userName ?? `#${r.userId}`}</span>
                          {r.userEmail && (
                            <span className="text-xs text-muted-foreground" dir="ltr">{r.userEmail}</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="tabular-nums" dir="ltr">${Number(r.creditAmount).toFixed(2)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {r.createdAt ? new Date(r.createdAt).toLocaleString() : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
