import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";
import { getSiteUrl } from "@/lib/site";
import { Link } from "wouter";
import { ArrowLeft, ArrowRight, Target, Users, Layers, ShieldCheck, Zap, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/contexts/I18nContext";

export default function About() {
  const { t, dir } = useI18n();
  const SITE_URL = getSiteUrl();
  const Arrow = dir === "rtl" ? ArrowLeft : ArrowRight;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        "@id": `${SITE_URL}/about#webpage`,
        url: `${SITE_URL}/about`,
        name: t("about.seoTitle"),
        description: t("about.seoDesc"),
        isPartOf: { "@id": `${SITE_URL}/#website` },
        about: { "@id": `${SITE_URL}/#organization` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: t("gallery.home"), item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: t("about.crumb"), item: `${SITE_URL}/about` },
        ],
      },
    ],
  };

  const values = [
    { icon: Globe, title: t("about.value.authentic.title"), desc: t("about.value.authentic.desc") },
    { icon: Zap, title: t("about.value.speed.title"), desc: t("about.value.speed.desc") },
    { icon: ShieldCheck, title: t("about.value.identity.title"), desc: t("about.value.identity.desc") },
    { icon: Layers, title: t("about.value.variety.title"), desc: t("about.value.variety.desc") },
  ];

  const steps = [t("about.how.step1"), t("about.how.step2"), t("about.how.step3")];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Seo
        title={t("about.seoTitle")}
        description={t("about.seoDesc")}
        path="/about"
        jsonLd={jsonLd}
      />
      <Navbar />

      <main className="container max-w-4xl py-16 md:py-20">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-sm font-medium text-secondary soft-shadow">
          <Users className="h-4 w-4 text-primary" />
          {t("about.badge")}
        </div>
        <h1 className="font-display text-3xl font-extrabold leading-snug tracking-tight text-secondary md:text-4xl">
          {t("about.title")}
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{t("about.intro")}</p>

        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold text-secondary">{t("about.problem.title")}</h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">{t("about.problem.body")}</p>
        </section>

        <section className="mt-10">
          <h2 className="font-display text-2xl font-bold text-secondary">{t("about.who.title")}</h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">{t("about.who.body")}</p>
        </section>

        <section className="mt-10">
          <h2 className="font-display text-2xl font-bold text-secondary">{t("about.how.title")}</h2>
          <ol className="mt-4 space-y-3">
            {steps.map((step, i) => (
              <li key={i} className="flex gap-3 text-base leading-relaxed text-muted-foreground">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold text-secondary">{t("about.trust.title")}</h2>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {values.map((v) => (
              <div key={v.title} className="rounded-2xl border border-border bg-card p-6 soft-shadow">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
                  <v.icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-secondary">{v.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{v.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-14 flex items-center gap-2 rounded-2xl bg-secondary px-6 py-5">
          <Target className="h-6 w-6 shrink-0 text-primary" />
          <p className="text-sm font-medium leading-relaxed text-white">{t("about.mission")}</p>
        </div>

        <div className="mt-10 text-center">
          <Link href="/">
            <Button className="press-scale">
              {t("about.cta")}
              <Arrow className="mx-1 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
