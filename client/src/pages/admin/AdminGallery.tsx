import { useState } from "react";
import AdminLayout from "@/components/AdminLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Eye, EyeOff, Maximize2 } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useT } from "@/contexts/I18nContext";

export default function AdminGallery() {
  const t = useT();
  const utils = trpc.useUtils();
  const [onlyPublic, setOnlyPublic] = useState(false);
  const [preview, setPreview] = useState<{ url: string; idea: string } | null>(null);
  const items = trpc.admin.gallery.useQuery({ onlyPublic, limit: 120 });

  const toggle = trpc.admin.setGalleryVisibility.useMutation({
    onSuccess: () => {
      utils.admin.gallery.invalidate();
      toast.success(t("admin.common.save"));
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <AdminLayout active="gallery">
      <div className="mb-4 flex items-center gap-2">
        <Button
          size="sm"
          variant={onlyPublic ? "outline" : "default"}
          onClick={() => setOnlyPublic(false)}
        >
          {t("admin.gallery.filterAll")}
        </Button>
        <Button
          size="sm"
          variant={onlyPublic ? "default" : "outline"}
          onClick={() => setOnlyPublic(true)}
        >
          {t("admin.gallery.filterPublic")}
        </Button>
        {!items.isLoading ? (
          <span className="ms-auto text-xs text-muted-foreground">
            {items.data?.length ?? 0}
          </span>
        ) : null}
      </div>
      <Card>
        <CardContent className="p-4 md:p-6">
          {items.isLoading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="aspect-square rounded-xl" />
              ))}
            </div>
          ) : (items.data?.length ?? 0) === 0 ? (
            <p className="py-12 text-center text-muted-foreground">{t("admin.gallery.empty")}</p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {items.data!.map((g) => (
                <div key={g.id} className="group overflow-hidden rounded-xl border bg-card">
                  <button
                    type="button"
                    className="relative block aspect-square w-full overflow-hidden bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() =>
                      g.resultImageUrl
                        ? setPreview({ url: g.resultImageUrl, idea: g.idea ?? "" })
                        : undefined
                    }
                    aria-label={t("admin.gallery.openFull")}
                  >
                    {g.resultImageUrl ? (
                      <img
                        src={g.resultImageUrl}
                        alt={g.idea ?? ""}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                      />
                    ) : null}
                    <Badge
                      className="absolute end-2 top-2"
                      variant={g.isPublic ? "default" : "secondary"}
                    >
                      {g.isPublic ? t("admin.gallery.public") : t("admin.gallery.hidden")}
                    </Badge>
                    {g.resultImageUrl ? (
                      <span className="absolute bottom-2 start-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                        <Maximize2 className="h-3.5 w-3.5" />
                      </span>
                    ) : null}
                  </button>
                  <div className="p-3">
                    <p className="line-clamp-1 text-xs text-muted-foreground">{g.idea ?? "—"}</p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-2 w-full gap-1.5"
                      disabled={toggle.isPending}
                      onClick={() =>
                        toggle.mutate({ id: g.id, isPublic: g.isPublic ? 0 : 1 })
                      }
                    >
                      {g.isPublic ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          {t("admin.gallery.hide")}
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          {t("admin.gallery.show")}
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-w-3xl border-none bg-transparent p-0 shadow-none">
          {preview ? (
            <div className="flex flex-col items-center gap-3">
              <img
                src={preview.url}
                alt={preview.idea}
                className="max-h-[80vh] w-auto rounded-xl object-contain"
              />
              {preview.idea ? (
                <p className="max-w-2xl text-center text-sm text-white/90">{preview.idea}</p>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
