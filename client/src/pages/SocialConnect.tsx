import { Link2 } from "lucide-react";
import SocialStrip from "@/components/SocialStrip";
import { useT } from "@/contexts/I18nContext";

export default function SocialConnect() {
  const t = useT();
  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
          <Link2 className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-extrabold text-secondary">{t("app.nav.social")}</h1>
          <p className="text-sm text-muted-foreground">{t("social.headerDesc")}</p>
        </div>
      </div>

      <SocialStrip />
    </div>
  );
}
