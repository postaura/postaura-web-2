import AdminLayout from "@/components/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { trpc } from "@/lib/trpc";
import { useT } from "@/contexts/I18nContext";

const statusVariant: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  paid: "default",
  pending: "secondary",
  failed: "destructive",
  canceled: "outline",
};

export default function AdminFinance() {
  const t = useT();
  const payments = trpc.admin.payments.useQuery({ limit: 100 });

  return (
    <AdminLayout active="finance">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("admin.fin.title")}</CardTitle>
        </CardHeader>
        <CardContent>
          {payments.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (payments.data?.length ?? 0) === 0 ? (
            <p className="py-12 text-center text-muted-foreground">{t("admin.fin.empty")}</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("admin.fin.col.user")}</TableHead>
                    <TableHead>{t("admin.fin.col.amount")}</TableHead>
                    <TableHead>{t("admin.fin.col.type")}</TableHead>
                    <TableHead>{t("admin.fin.col.status")}</TableHead>
                    <TableHead>{t("admin.fin.col.date")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.data!.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">
                        <div className="flex flex-col">
                          <span>{p.userName ?? `#${p.userId}`}</span>
                          {p.userEmail ? (
                            <span className="text-xs font-normal text-muted-foreground" dir="ltr">
                              {p.userEmail}
                            </span>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="tabular-nums" dir="ltr">
                        ${Number(p.amount ?? 0).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{p.purpose ?? "—"}</TableCell>
                      <TableCell>
                        <Badge variant={statusVariant[p.status] ?? "secondary"}>{p.status}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {p.createdAt ? new Date(p.createdAt).toLocaleString() : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </AdminLayout>
  );
}
