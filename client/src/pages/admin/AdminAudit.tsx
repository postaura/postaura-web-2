import AdminLayout from "@/components/AdminLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollText } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useT } from "@/contexts/I18nContext";

export default function AdminAudit() {
  const t = useT();
  const log = trpc.admin.auditLog.useQuery({ limit: 250 });

  return (
    <AdminLayout active="audit">
      <Card>
        <CardContent className="p-4 md:p-6">
          {log.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : (log.data?.length ?? 0) === 0 ? (
            <p className="py-12 text-center text-muted-foreground">{t("admin.audit.empty")}</p>
          ) : (
            <div className="space-y-2">
              {log.data!.map((a) => (
                <div key={a.id} className="flex items-start gap-3 rounded-lg border p-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
                    <ScrollText className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="font-mono text-xs">{a.action}</Badge>
                      <span className="text-sm font-medium">{a.adminName}</span>
                    </div>
                    {a.detail && <p className="mt-1 text-sm text-muted-foreground">{a.detail}</p>}
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {a.createdAt ? new Date(a.createdAt).toLocaleString() : ""}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </AdminLayout>
  );
}
