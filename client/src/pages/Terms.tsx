import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";
import { getSiteUrl } from "@/lib/site";
import { useI18n } from "@/contexts/I18nContext";

export default function Terms() {
  const { t } = useI18n();
  const SITE_URL = getSiteUrl();
  const updated = t("terms.updatedValue");

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${SITE_URL}/terms#webpage`,
        url: `${SITE_URL}/terms`,
        name: t("terms.seoTitle"),
        description: t("terms.seoDesc"),
        isPartOf: { "@id": `${SITE_URL}/#website` },
        about: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: t("gallery.home"), item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: t("terms.crumb"), item: `${SITE_URL}/terms` },
        ],
      },
    ],
  };

  const sections = [
    { title: t("terms.account.title"), body: t("terms.account.body") },
    { title: t("terms.subs.title"), body: t("terms.subs.body") },
    { title: t("terms.ip.title"), body: t("terms.ip.body") },
    { title: t("terms.acceptable.title"), body: t("terms.acceptable.body") },
    { title: t("terms.disclaimer.title"), body: t("terms.disclaimer.body") },
    { title: t("terms.change.title"), body: t("terms.change.body") },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Seo
        title={t("terms.seoTitle")}
        description={t("terms.seoDesc")}
        path="/terms"
        jsonLd={jsonLd}
      />
      <Navbar />

      <main className="container max-w-3xl py-16 md:py-20">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-secondary md:text-4xl">
          {t("terms.title")}
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          {t("terms.updated").replace("{date}", updated)}
        </p>

        <div className="mt-8 space-y-8 text-base leading-relaxed text-muted-foreground">
          <section>
            <p>{t("terms.intro")}</p>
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
