import { useState } from "react";
import { Link } from "wouter";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import AdminLayout from "@/components/AdminLayout";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/_core/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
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

type StatusFilter = "all" | "done" | "failed" | "pending";

const statusVariant: Record<string, "default" | "secondary" | "destructive"> = {
  done: "default",
  pending: "secondary",
  failed: "destructive",
  partial: "secondary",
  posted: "default",
};

/** يحاول قراءة مصفوفة نتائج المنصات (JSON) وبناء سطر «منصة: سبب» مقروء. */
function platformReasons(raw: string | null | undefined): string {
  if (!raw) return "";
  try {
    const arr = JSON.parse(raw) as Array<{ platform?: string; status?: string; error?: string }>;
    if (!Array.isArray(arr)) return "";
    return arr
      .filter((r) => r && (r.status === "failed" || r.error))
      .map((r) => `${r.platform ?? "?"}: ${r.error ?? "—"}`)
      .join(" — ");
  } catch {
    return "";
  }
}

function parsePlatforms(raw: string | null | undefined): string {
  if (!raw) return "—";
  try {
    const arr = JSON.parse(raw);
    if (Array.isArray(arr)) return arr.join(", ");
  } catch {
    /* ignore */
  }
  return "—";
}

export default function AdminGenerations() {
  const t = useT();
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [preview, setPreview] = useState<string | null>(null);
  const gens = trpc.admin.generations.useQuery({
    status: filter === "all" ? undefined : filter,
    limit: 150,
  });
  const failedPosts = trpc.admin.failedPosts.useQuery({ limit: 150 });

  const failedCount = (gens.data ?? []).filter((g) => g.status === "failed").length;

  const deleteFailed = trpc.admin.deleteFailedContents.useMutation({
    onSuccess: ({ deleted }) => {
      utils.admin.generations.invalidate();
      utils.admin.overview.invalidate();
      toast.success(t("admin.gen.deletedFailed").replace("{n}", String(deleted)));
    },
    onError: (e) => toast.error(e.message),
  });

  const filters: { key: StatusFilter; label: string }[] = [
    { key: "all", label: t("admin.gen.filterAll") },
    { key: "done", label: t("admin.gen.filterDone") },
    { key: "pending", label: t("admin.gen.filterPending") },
    { key: "failed", label: t("admin.gen.filterFailed") },
  ];

  return (
    <AdminLayout active="generations">
      <Card>
        <CardContent className="p-4 md:p-6">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {filters.map((f) => (
              <Button
                key={f.key}
                size="sm"
                variant={filter === f.key ? "default" : "outline"}
                onClick={() => setFilter(f.key)}
              >
                {f.label}
              </Button>
            ))}
            {user?.role === "admin" && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    size="sm"
                    variant="destructive"
                    className="ms-auto gap-1.5"
                    disabled={failedCount === 0 || deleteFailed.isPending}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t("admin.gen.deleteAllFailed")}
                    {failedCount > 0 ? ` (${failedCount})` : ""}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t("admin.gen.deleteAllFailed")}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {t("admin.gen.deleteAllFailedConfirm").replace("{n}", String(failedCount))}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t("admin.common.cancel")}</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => deleteFailed.mutate()}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {t("admin.gen.confirmDelete")}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>

          {gens.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (gens.data?.length ?? 0) === 0 ? (
            <p className="py-12 text-center text-muted-foreground">{t("admin.gen.empty")}</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("admin.gen.col.id")}</TableHead>
                    <TableHead>{t("admin.gen.preview")}</TableHead>
                    <TableHead>{t("admin.gen.col.user")}</TableHead>
                    <TableHead>{t("admin.gen.col.type")}</TableHead>
                    <TableHead>{t("admin.gen.col.status")}</TableHead>
                    <TableHead>{t("admin.gen.col.reason")}</TableHead>
                    <TableHead>{t("admin.gen.col.date")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {gens.data!.map((g) => (
                    <TableRow key={g.id}>
                      <TableCell className="font-mono text-xs">#{g.id}</TableCell>
                      <TableCell>
                        {g.resultImageUrl ? (
                          <button
                            type="button"
                            onClick={() => setPreview(g.resultImageUrl)}
                            className="block h-12 w-12 overflow-hidden rounded-md border transition-transform hover:scale-105"
                          >
                            <img src={g.resultImageUrl} alt={`#${g.id}`} className="h-full w-full object-cover" loading="lazy" />
                          </button>
                        ) : (
                          <span className="text-xs text-muted-foreground">{t("admin.gen.noImage")}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Link href={`/admin/users/${g.userId}`} className="text-primary hover:underline">
                          {g.userName ?? `#${g.userId}`}
                        </Link>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {g.type ?? "—"} {g.platform ? `· ${g.platform}` : ""}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusVariant[g.status] ?? "secondary"}>{g.status}</Badge>
                      </TableCell>
                      <TableCell className="max-w-[280px]">
                        {g.status === "failed" ? (
                          <span className="text-xs text-destructive whitespace-pre-wrap break-words" title={g.errorMessage ?? undefined}>
                            {g.errorMessage || t("admin.gen.noReason")}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {g.createdAt ? new Date(g.createdAt).toLocaleString() : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* قسم منشورات النشر الفاشلة (جدول scheduled_posts) — يعرض سبب فشل النشر لكل منصة */}
      <Card className="mt-6">
        <CardContent className="p-4 md:p-6">
          <h2 className="mb-4 text-lg font-semibold">{t("admin.posts.title")}</h2>
          {failedPosts.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (failedPosts.data?.length ?? 0) === 0 ? (
            <p className="py-10 text-center text-muted-foreground">{t("admin.posts.empty")}</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("admin.posts.col.id")}</TableHead>
                    <TableHead>{t("admin.posts.col.user")}</TableHead>
                    <TableHead>{t("admin.posts.col.platforms")}</TableHead>
                    <TableHead>{t("admin.posts.col.status")}</TableHead>
                    <TableHead>{t("admin.posts.col.reason")}</TableHead>
                    <TableHead>{t("admin.posts.col.date")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {failedPosts.data!.map((p) => {
                    const perPlatform = platformReasons(p.platformResults);
                    const reason = perPlatform || p.errorMessage || t("admin.gen.noReason");
                    return (
                      <TableRow key={p.id}>
                        <TableCell className="font-mono text-xs">#{p.id}</TableCell>
                        <TableCell>
                          <Link href={`/admin/users/${p.userId}`} className="text-primary hover:underline">
                            {p.userName ?? `#${p.userId}`}
                          </Link>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-xs">
                          {parsePlatforms(p.platforms)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={statusVariant[p.status] ?? "secondary"}>{p.status}</Badge>
                        </TableCell>
                        <TableCell className="max-w-[320px]">
                          <span className="text-xs text-destructive whitespace-pre-wrap break-words" title={reason}>
                            {reason}
                          </span>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {p.createdAt ? new Date(p.createdAt).toLocaleString() : "—"}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-w-3xl p-2">
          <DialogTitle className="sr-only">{t("admin.gen.preview")}</DialogTitle>
          {preview && (
            <img src={preview} alt="preview" className="max-h-[80vh] w-full rounded-md object-contain" />
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
