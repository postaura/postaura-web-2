import { useState } from "react";
import { ShieldAlert, Fingerprint, Network } from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

const MIN_OPTIONS = [2, 3, 4, 5, 10];

/** يختصر بصمة الجهاز الطويلة لعرض مقروء. */
function shortFp(fp: string): string {
  if (!fp) return "—";
  return fp.length > 16 ? `${fp.slice(0, 8)}…${fp.slice(-6)}` : fp;
}

export default function AdminFraudMonitor() {
  const t = useT();
  const [minAccounts, setMinAccounts] = useState(2);
  const groups = trpc.admin.suspiciousFree.useQuery({ minAccounts });

  return (
    <AdminLayout active="fraud">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-primary" />
            {t("admin.fraud.title")}
          </CardTitle>
          <p className="text-sm text-muted-foreground">{t("admin.fraud.desc")}</p>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">{t("admin.fraud.minAccounts")}:</span>
            {MIN_OPTIONS.map((n) => (
              <Button
                key={n}
                size="sm"
                variant={minAccounts === n ? "default" : "outline"}
                onClick={() => setMinAccounts(n)}
              >
                {n}+
              </Button>
            ))}
          </div>

          {groups.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (groups.data?.length ?? 0) === 0 ? (
            <p className="py-12 text-center text-muted-foreground">{t("admin.fraud.empty")}</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("admin.fraud.fingerprint")}</TableHead>
                    <TableHead>{t("admin.fraud.ipPrefix")}</TableHead>
                    <TableHead>{t("admin.fraud.accountCount")}</TableHead>
                    <TableHead>{t("admin.fraud.lastSeen")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {groups.data!.map((g, idx) => (
                    <TableRow key={`${g.fingerprint}-${g.ipPrefix}-${idx}`}>
                      <TableCell className="font-mono text-xs">
                        <span className="inline-flex items-center gap-1.5">
                          <Fingerprint className="h-3.5 w-3.5 text-muted-foreground" />
                          {shortFp(g.fingerprint)}
                        </span>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        <span className="inline-flex items-center gap-1.5">
                          <Network className="h-3.5 w-3.5 text-muted-foreground" />
                          {g.ipPrefix || "—"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={g.accountCount >= 5 ? "destructive" : "secondary"}>
                          {g.accountCount}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {g.lastSeen ? new Date(g.lastSeen).toLocaleString() : "—"}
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
