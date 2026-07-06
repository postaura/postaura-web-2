import { useRef, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Upload, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/contexts/I18nContext";

type Props = {
  kind: "logo" | "product";
  value?: string | null;
  onChange: (data: { url: string; key: string } | null) => void;
  label: string;
  hint?: string;
};

export default function ImageUpload({ kind, value, onChange, label, hint }: Props) {
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const uploadMutation = trpc.uploads.uploadImage.useMutation();

  const handleFile = async (file: File) => {
    if (file.size > 6 * 1024 * 1024) {
      toast.error(t("upload.tooLarge"));
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const res = await uploadMutation.mutateAsync({ dataUrl, kind, fileName: file.name });
      onChange(res);
      toast.success(t("upload.success"));
    } catch (e) {
      toast.error(t("upload.failed"));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-secondary">{label}</label>
      {value ? (
        <div className="relative inline-block">
          <img
            src={value}
            alt={label}
            className="h-28 w-28 rounded-xl border border-border object-cover soft-shadow"
          />
          <button
            type="button"
            onClick={() => onChange(null)}
            className="absolute -left-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-destructive text-white shadow-md"
            aria-label={t("upload.remove")}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="hover-lift flex h-28 w-full max-w-xs flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/30 text-muted-foreground transition-colors hover:border-primary hover:text-primary"
        >
          {uploading ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <>
              <Upload className="h-6 w-6" />
              <span className="text-xs font-medium">{t("upload.click")}</span>
            </>
          )}
        </button>
      )}
      {hint && <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/webp,image/gif,image/svg+xml"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}
