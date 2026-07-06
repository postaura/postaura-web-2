import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";
import { getFaqs } from "@/lib/faq";
import { getSiteUrl } from "@/lib/site";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Link } from "wouter";
import { ArrowLeft, ArrowRight, HelpCircle, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/contexts/I18nContext";
import { CONTACT_EMAIL, CONTACT_MAILTO } from "@/lib/site";

export default function Faq() {
  const { t, lang, dir } = useI18n();
  const SITE_URL = getSiteUrl();
  const faqs = getFaqs(lang);
  const Arrow = dir === "rtl" ? ArrowLeft : ArrowRight;

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${SITE_URL}/faq#webpage`,
    url: `${SITE_URL}/faq`,
    name: t("faqpage.seoTitle"),
    description: t("faqpage.seoDesc"),
    inLanguage: lang === "en" ? "en" : "ar",
    isPartOf: { "@id": `${SITE_URL}/#website` },
    about: { "@id": `${SITE_URL}/#organization` },
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: t("gallery.home"), item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: t("faqpage.title"), item: `${SITE_URL}/faq` },
    ],
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Seo
        title={t("faqpage.seoTitle")}
        description={t("faqpage.seoDesc")}
        path="/faq"
        jsonLd={[faqJsonLd, breadcrumb]}
      />
      <Navbar />

      <main className="container max-w-3xl py-16 md:py-20">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-sm font-medium text-secondary soft-shadow">
          <HelpCircle className="h-4 w-4 text-primary" />
          {t("faqpage.badge")}
        </div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-secondary md:text-4xl">
          {t("faqpage.title")}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
          {t("faqpage.intro")}
          <Link href="/contact" className="mx-1 font-semibold text-primary hover:underline">
            {t("faqpage.contact")}
          </Link>
          .
        </p>

        <Accordion type="single" collapsible className="mt-10 w-full">
          {faqs.map((f, i) => (
            <AccordionItem key={i} value={`item-${i}`}>
              <AccordionTrigger className="text-start text-base font-bold text-secondary">
                {f.q}
              </AccordionTrigger>
              <AccordionContent className="text-base leading-relaxed text-muted-foreground">
                {f.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        <div className="mt-12 rounded-2xl border border-border bg-muted/30 p-8 text-center">
          <h2 className="font-display text-xl font-bold text-secondary">{t("faqpage.ctaTitle")}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("faqpage.ctaDesc")}
          </p>
          <Link href="/">
            <Button className="press-scale mt-5">
              {t("faqpage.ctaBtn")}
              <Arrow className="mx-1 h-4 w-4" />
            </Button>
          </Link>
          <a
            href={CONTACT_MAILTO}
            dir="ltr"
            className="mt-5 flex items-center justify-center gap-2 text-sm font-medium text-secondary transition-colors hover:text-primary"
          >
            <Mail className="h-4 w-4 text-primary" />
            {CONTACT_EMAIL}
          </a>
        </div>
      </main>

      <Footer />
    </div>
  );
}
