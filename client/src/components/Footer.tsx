import Logo from "./Logo";
import { useT } from "@/contexts/I18nContext";
import { CONTACT_EMAIL, CONTACT_MAILTO, SOCIAL_LINKS } from "@/lib/site";
import { Mail, Instagram } from "lucide-react";

// أيقونتا TikTok و X غير متوفرتين في lucide؛ نستخدم SVG رسمي مبسّط.
function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M16.5 3c.3 2 1.5 3.6 3.5 4v2.5c-1.3 0-2.5-.4-3.5-1v6.3a5.8 5.8 0 1 1-5.8-5.8c.3 0 .6 0 .9.1v2.6a3.2 3.2 0 1 0 2.3 3.1V3h2.6Z" />
    </svg>
  );
}
function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24h-6.66l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
    </svg>
  );
}

export default function Footer() {
  const t = useT();
  return (
    <footer className="border-t border-border bg-muted/40">
      <div className="container py-12">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              {t("footer.tagline")}
            </p>
            <a
              href={CONTACT_MAILTO}
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-secondary transition-colors hover:text-primary"
              dir="ltr"
            >
              <Mail className="h-4 w-4 text-primary" />
              {CONTACT_EMAIL}
            </a>
            <div className="mt-4 flex items-center gap-3">
              {SOCIAL_LINKS.instagram && (
                <a
                  href={SOCIAL_LINKS.instagram}
                  target="_blank"
                  rel="me noopener noreferrer"
                  aria-label="Postaura على Instagram"
                  title="Postaura على Instagram"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-secondary transition-colors hover:border-primary hover:text-primary soft-shadow"
                >
                  <Instagram className="h-4 w-4" />
                </a>
              )}
              {SOCIAL_LINKS.tiktok && (
                <a
                  href={SOCIAL_LINKS.tiktok}
                  target="_blank"
                  rel="me noopener noreferrer"
                  aria-label="Postaura على TikTok"
                  title="Postaura على TikTok"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-secondary transition-colors hover:border-primary hover:text-primary soft-shadow"
                >
                  <TikTokIcon className="h-4 w-4" />
                </a>
              )}
              {SOCIAL_LINKS.twitter && (
                <a
                  href={SOCIAL_LINKS.twitter}
                  target="_blank"
                  rel="me noopener noreferrer"
                  aria-label="Postaura على X"
                  title="Postaura على X"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-secondary transition-colors hover:border-primary hover:text-primary soft-shadow"
                >
                  <XIcon className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-12 text-sm sm:grid-cols-3">
            <div>
              <h4 className="mb-3 font-bold text-secondary">{t("footer.product")}</h4>
              <ul className="space-y-2 text-muted-foreground">
                <li><a href="/#features" className="hover:text-primary">{t("footer.styles")}</a></li>
                <li><a href="/#how" className="hover:text-primary">{t("footer.how")}</a></li>
                <li><a href="/#pricing" className="hover:text-primary">{t("footer.pricing")}</a></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-3 font-bold text-secondary">{t("footer.company")}</h4>
              <ul className="space-y-2 text-muted-foreground">
                <li><a href="/about" className="hover:text-primary">{t("footer.about")}</a></li>
                <li><a href="/faq" className="hover:text-primary">{t("footer.faq")}</a></li>
                <li><a href="/contact" className="hover:text-primary">{t("footer.contact")}</a></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-3 font-bold text-secondary">{t("footer.legal")}</h4>
              <ul className="space-y-2 text-muted-foreground">
                <li><a href="/privacy" className="hover:text-primary">{t("footer.privacy")}</a></li>
                <li><a href="/terms" className="hover:text-primary">{t("footer.terms")}</a></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="mt-10 border-t border-border pt-6 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} Postaura. {t("footer.rights")}
        </div>
      </div>
    </footer>
  );
}
