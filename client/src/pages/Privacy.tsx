import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";
import { getSiteUrl } from "@/lib/site";
import { useI18n } from "@/contexts/I18nContext";

export default function Privacy() {
  const { t } = useI18n();
  const SITE_URL = getSiteUrl();
  const updated = t("privacy.updatedValue");

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${SITE_URL}/privacy#webpage`,
        url: `${SITE_URL}/privacy`,
        name: t("privacy.seoTitle"),
        description: t("privacy.seoDesc"),
        isPartOf: { "@id": `${SITE_URL}/#website` },
        about: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: t("gallery.home"), item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: t("privacy.crumb"), item: `${SITE_URL}/privacy` },
        ],
      },
    ],
  };

  const sections = [
    { title: t("privacy.collect.title"), body: t("privacy.collect.body") },
    { title: t("privacy.use.title"), body: t("privacy.use.body") },
    { title: t("privacy.protect.title"), body: t("privacy.protect.body") },
    { title: t("privacy.gallery.title"), body: t("privacy.gallery.body") },
    { title: t("privacy.rights.title"), body: t("privacy.rights.body") },
    { title: t("privacy.update.title"), body: t("privacy.update.body") },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Seo
        title={t("privacy.seoTitle")}
        description={t("privacy.seoDesc")}
        path="/privacy"
        jsonLd={jsonLd}
      />
      <Navbar />

      <main className="container max-w-3xl py-16 md:py-20">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-secondary md:text-4xl">
          {t("privacy.title")}
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          {t("privacy.updated").replace("{date}", updated)}
        </p>

        <div className="prose-content mt-8 space-y-8 text-base leading-relaxed text-muted-foreground">
          <section>
            <p>{t("privacy.intro")}</p>
          </section>

          {sections.map((s) => (
            <section key={s.title}>
              <h2 className="font-display text-xl font-bold text-secondary">{s.title}</h2>
              <p className="mt-2">{s.body}</p>
            </section>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  );
}
