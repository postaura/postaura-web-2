import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";
import { getSiteUrl } from "@/lib/site";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Mail, Send, CheckCircle2, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/contexts/I18nContext";
import { CONTACT_EMAIL, CONTACT_MAILTO, socialProfiles } from "@/lib/site";

export default function Contact() {
  const { t } = useI18n();
  const SITE_URL = getSiteUrl();
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [sent, setSent] = useState(false);

  const submit = trpc.contact.submit.useMutation({
    onSuccess: () => {
      setSent(true);
      toast.success(t("contact.success.toast"));
      setForm({ name: "", email: "", subject: "", message: "" });
    },
    onError: (e) => toast.error(e.message || t("contact.error.toast")),
  });

  const ld_sameAs = socialProfiles();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ContactPage",
        "@id": `${SITE_URL}/contact#webpage`,
        url: `${SITE_URL}/contact`,
        name: t("contact.seoTitle"),
        description: t("contact.seoDesc"),
        isPartOf: { "@id": `${SITE_URL}/#website` },
        about: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: "Postaura",
        url: `${SITE_URL}/`,
        email: CONTACT_EMAIL,
        ...(ld_sameAs.length > 0 ? { sameAs: ld_sameAs } : {}),
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer support",
          email: CONTACT_EMAIL,
          url: `${SITE_URL}/contact`,
          availableLanguage: ["ar", "en"],
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: t("gallery.home"), item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: t("contact.crumb"), item: `${SITE_URL}/contact` },
        ],
      },
    ],
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submit.mutate(form);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Seo
        title={t("contact.seoTitle")}
        description={t("contact.seoDesc")}
        path="/contact"
        jsonLd={jsonLd}
      />
      <Navbar />

      <main className="container max-w-2xl py-16 md:py-20">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-sm font-medium text-secondary soft-shadow">
          <MessageSquare className="h-4 w-4 text-primary" />
          {t("contact.badge")}
        </div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-secondary md:text-4xl">
          {t("contact.title")}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{t("contact.intro")}</p>

        {sent ? (
          <div className="mt-10 flex flex-col items-center rounded-2xl border border-border bg-card p-10 text-center soft-shadow">
            <CheckCircle2 className="h-12 w-12 text-emerald-500" />
            <h2 className="mt-4 font-display text-xl font-bold text-secondary">{t("contact.sent.title")}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{t("contact.sent.desc")}</p>
            <Button variant="outline" className="mt-6 bg-card" onClick={() => setSent(false)}>
              {t("contact.sent.again")}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-10 space-y-5 rounded-2xl border border-border bg-card p-6 soft-shadow md:p-8">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">{t("contact.field.name")}</Label>
                <Input id="name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t("contact.field.name.ph")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">{t("contact.field.email")}</Label>
                <Input id="email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" dir="ltr" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="subject">{t("contact.field.subject")}</Label>
              <Input id="subject" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder={t("contact.field.subject.ph")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="message">{t("contact.field.message")}</Label>
              <Textarea id="message" required rows={6} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder={t("contact.field.message.ph")} />
            </div>
            <Button type="submit" className="press-scale w-full" disabled={submit.isPending}>
              {submit.isPending ? t("contact.submitting") : (<>{t("contact.submit")} <Send className="mx-1 h-4 w-4" /></>)}
            </Button>
          </form>
        )}

        <div className="mt-8 flex flex-col items-center gap-2 text-sm text-muted-foreground">
          <p className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-primary" />
            {t("contact.note")}
          </p>
          <a
            href={CONTACT_MAILTO}
            dir="ltr"
            className="font-semibold text-secondary transition-colors hover:text-primary"
          >
            {CONTACT_EMAIL}
          </a>
        </div>
      </main>

      <Footer />
    </div>
  );
}
