import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { useLogin } from "@/contexts/LoginDialogContext";
import { Link, useLocation } from "wouter";
import { ArrowLeft, ArrowRight, Sparkles, Wand2, LayoutGrid, Zap, Check, Wallet, Images, Eye, Layers } from "lucide-react";
import { useI18n, useT } from "@/contexts/I18nContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";
import { trpc } from "@/lib/trpc";
import { MODES, modeLabelT, modeDescT, modeDetailT } from "@/lib/catalog";
import { getFaqs } from "@/lib/faq";
import { siteName, getSiteUrl, siteDescription, getOgImage, socialProfiles, CONTACT_EMAIL } from "@/lib/site";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { PLANS as BIZ_PLANS, priceForCycle, quotaForCycle, yearlySavings, planNameT, planTaglineT } from "@shared/plans";

// تحليل آمن لغلاف الكاروسيل (أول شريحة لها رابط)
function galleryCover(item: { type: string; resultImageUrl?: string | null; carouselSlides?: unknown }) {
  if (item.type === "carousel" && typeof item.carouselSlides === "string") {
    try {
      const arr = JSON.parse(item.carouselSlides);
      if (Array.isArray(arr)) {
        const s = arr.find((x: { url?: string | null }) => x?.url);
        if (s?.url) return s.url as string;
      }
    } catch {
      /* تجاهل */
    }
  }
  return item.resultImageUrl ?? null;
}

const CLIENT_LOGOS = ["Instagram", "TikTok", "Snapchat", "X", "LinkedIn", "YouTube"];

const STEP_ICONS = [LayoutGrid, Wand2, Zap];



export default function Home() {
  const { isAuthenticated } = useAuth();
  const { openLogin } = useLogin();
  const [, navigate] = useLocation();
  const t = useT();
  const { dir, lang } = useI18n();
  const Arrow = dir === "rtl" ? ArrowLeft : ArrowRight;
  const faqs = getFaqs(lang);
  const arrowMargin = dir === "rtl" ? "mr-1" : "ml-1";
  const STEPS = [
    { icon: STEP_ICONS[0], title: t("home.how.step1.title"), desc: t("home.how.step1.desc") },
    { icon: STEP_ICONS[1], title: t("home.how.step2.title"), desc: t("home.how.step2.desc") },
    { icon: STEP_ICONS[2], title: t("home.how.step3.title"), desc: t("home.how.step3.desc") },
  ];

  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");

  // أحدث التصاميم المنشورة في المجتمع (لقسم «استوحِ»)
  const galleryFilters = useState({ limit: 8 })[0];
  const { data: inspoData } = trpc.gallery.list.useQuery(galleryFilters);
  const inspo = inspoData?.items;

  const goStart = () => {
    if (isAuthenticated) navigate("/app");
    else openLogin();
  };

  const SITE_URL = getSiteUrl();
  const SITE_OG_IMAGE = getOgImage();
  const SITE_NAME = siteName(lang);
  const SITE_DESCRIPTION = siteDescription(lang);
  const ld_lang = lang === "en" ? "en" : "ar";
  const ld_area = lang === "en" ? "Worldwide" : "العالم العربي";
  const ld_appName =
    lang === "en"
      ? "Postaura — AI marketing content generator"
      : "Postaura — مولّد المحتوى التسويقي بالذكاء الاصطناعي";
  const ld_offerDesc =
    lang === "en"
      ? "Free trial: 5 designs with no credit card, then subscription plans or a pay-as-you-go balance at $1 per design."
      : "تجربة مجانية: 5 تصاميم دون بطاقة ائتمان، ثم باقات اشتراك أو محفظة رصيد بسعر 1$ لكل تصميم.";
  // شبكة كيانات مترابطة (@graph) بمعرّفات @id ثابتة، تربط Organization↔WebSite↔WebPage↔
  // Service↔SoftwareApplication↔FAQPage↔BreadcrumbList. الربط بـ @id يجعل Google ونماذج
  // الذكاء تفهم أنها كيان واحد متسق (GEO) بدل كيانات مكررة منفصلة.
  const ORG_ID = `${SITE_URL}/#organization`;
  const SITE_ID = `${SITE_URL}/#website`;
  const WEBPAGE_ID = `${SITE_URL}/#webpage`;
  const ld_sameAs = socialProfiles();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORG_ID,
        name: SITE_NAME,
        url: `${SITE_URL}/`,
        logo: { "@type": "ImageObject", url: SITE_OG_IMAGE },
        image: SITE_OG_IMAGE,
        description: SITE_DESCRIPTION,
        ...(ld_sameAs.length > 0 ? { sameAs: ld_sameAs } : {}),
        contactPoint: {
          "@type": "ContactPoint",
          contactType: lang === "en" ? "customer support" : "دعم العملاء",
          email: CONTACT_EMAIL,
          url: `${SITE_URL}/contact`,
          availableLanguage: ["ar", "en"],
        },
      },
      {
        "@type": "WebSite",
        "@id": SITE_ID,
        name: SITE_NAME,
        url: `${SITE_URL}/`,
        inLanguage: ld_lang,
        description: SITE_DESCRIPTION,
        publisher: { "@id": ORG_ID },
      },
      {
        "@type": "WebPage",
        "@id": WEBPAGE_ID,
        url: `${SITE_URL}/`,
        name: SITE_NAME,
        inLanguage: ld_lang,
        description: SITE_DESCRIPTION,
        isPartOf: { "@id": SITE_ID },
        about: { "@id": ORG_ID },
        primaryImageOfPage: { "@type": "ImageObject", url: SITE_OG_IMAGE },
      },
      {
        "@type": "Service",
        "@id": `${SITE_URL}/#service`,
        name: ld_appName,
        serviceType:
          lang === "en"
            ? "AI marketing content & ad design generation"
            : "توليد المحتوى التسويقي وتصميم الإعلانات بالذكاء الاصطناعي",
        provider: { "@id": ORG_ID },
        areaServed: ld_area,
        url: `${SITE_URL}/`,
        description: SITE_DESCRIPTION,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
          description: ld_offerDesc,
        },
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE_URL}/#software`,
        name: ld_appName,
        applicationCategory: "DesignApplication",
        operatingSystem: "Web",
        url: `${SITE_URL}/`,
        inLanguage: ld_lang,
        description: SITE_DESCRIPTION,
        publisher: { "@id": ORG_ID },
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
          description: ld_offerDesc,
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${SITE_URL}/#faq`,
        inLanguage: ld_lang,
        isPartOf: { "@id": WEBPAGE_ID },
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };

  return (
    <div dir={dir} className="flex min-h-screen flex-col bg-background">
      <Seo
        title={
          lang === "en"
            ? "Postaura | AI marketing content & ad design platform"
            : "Postaura | منصة الذكاء الاصطناعي لتوليد المحتوى التسويقي"
        }
        description={SITE_DESCRIPTION}
        path="/"
        jsonLd={jsonLd}
      />
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-[-10%] h-[480px] w-[480px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />
          <div className="absolute right-[10%] top-[20%] h-72 w-72 rounded-full bg-secondary/10 blur-[100px]" />
        </div>
        <div className="container py-20 text-center md:py-28">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-sm font-medium text-secondary soft-shadow">
            <Sparkles className="h-4 w-4 text-primary" />
            {t("home.hero.badge")}
          </div>
          <h1 className="mx-auto max-w-4xl font-display text-4xl font-extrabold leading-[1.2] tracking-tight text-secondary md:text-6xl">
            <span>{t("home.hero.title1")}</span>{" "}
            <span className="text-primary">{t("home.hero.title2")}</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            {t("home.hero.subtitle")}
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button size="lg" className="press-scale h-12 px-8 text-base" onClick={goStart}>
              {t("home.hero.cta")}
              <Arrow className={`${arrowMargin} h-4 w-4`} />
            </Button>
            <a href="/#features">
              <Button size="lg" variant="outline" className="press-scale h-12 bg-card px-8 text-base text-secondary">
                {t("home.hero.ctaSecondary")}
              </Button>
            </a>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">{t("home.hero.freeNote")}</p>
        </div>
      </section>

      {/* Logos strip */}
      <section className="border-y border-border bg-muted/30">
        <div className="container py-8">
          <p className="mb-5 text-center text-sm font-medium text-muted-foreground">{t("home.logos.title")}</p>
          <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
            {CLIENT_LOGOS.map((c) => (
              <span key={c} className="text-base font-bold text-secondary/40">{c}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Features / Modes */}
      <section id="features" className="container scroll-mt-20 py-20 md:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-secondary md:text-4xl">
            {t("home.features.title")}
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            {t("home.features.subtitle")}
          </p>
        </div>
        <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {MODES.map((m) => (
            <div
              key={m.id}
              className="hover-lift group rounded-2xl border border-border bg-card p-6 soft-shadow"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-secondary">{modeLabelT(t, m.id)}</h3>
                <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-primary">
                  {m.for === "all" ? t("home.features.for.all") : m.for === "service" ? t("home.features.for.service") : t("home.features.for.product")}
                </span>
              </div>
              <p className="mt-1 text-sm font-medium text-primary">{modeDescT(t, m.id)}</p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{modeDetailT(t, m.id)}</p>
            </div>
          ))}
        </div>
      </section>

      {/* استوحِ من المجتمع */}
      {inspo && inspo.length > 0 && (
        <section id="inspire" className="scroll-mt-20 bg-muted/30 py-20 md:py-28">
          <div className="container">
            <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-sm font-medium text-secondary soft-shadow">
                  <Images className="h-4 w-4 text-primary" />
                  {t("home.inspire.badge")}
                </div>
                <h2 className="font-display text-3xl font-extrabold tracking-tight text-secondary md:text-4xl">
                  {t("home.inspire.title")}
                </h2>
                <p className="mt-4 text-lg text-muted-foreground">
                  {t("home.inspire.subtitle")}
                </p>
              </div>
              <Link href="/gallery">
                <Button variant="outline" className="press-scale shrink-0 bg-card">
                  {t("home.inspire.viewAll")}
                  <Arrow className={`${arrowMargin} h-4 w-4`} />
                </Button>
              </Link>
            </div>

            <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {inspo.slice(0, 8).map((item) => {
                const img = galleryCover(item);
                return (
                  <Link
                    key={item.id}
                    href="/gallery"
                    className="hover-lift group flex flex-col overflow-hidden rounded-2xl border border-border bg-card soft-shadow"
                  >
                    <div className="relative aspect-square w-full overflow-hidden bg-muted/40">
                      {img ? (
                        <img
                          src={img}
                          alt={item.idea}
                          loading="lazy"
                          draggable={false}
                          onContextMenu={(e) => e.preventDefault()}
                          className="h-full w-full select-none object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                          <Images className="h-7 w-7" />
                        </div>
                      )}
                      {item.type === "carousel" && (
                        <span className="absolute end-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white">
                          <Layers className="h-3 w-3" />
                          {t("home.inspire.carousel")}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-3">
                      <p className="line-clamp-2 text-sm font-semibold leading-snug text-secondary">
                        {item.idea}
                      </p>
                      <div className="mt-auto flex items-center justify-between text-[11px] text-muted-foreground">
                        <span className="rounded-full bg-accent px-2 py-0.5 font-semibold text-primary">
                          {modeLabelT(t, item.mode)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Eye className="h-3 w-3" />
                          {item.views ?? 0}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* How it works */}
      <section id="how" className="scroll-mt-20 bg-background py-20 md:py-28">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-secondary md:text-4xl">
              {t("home.how.title")}
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">{t("home.how.subtitle")}</p>
          </div>
          <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <div key={s.title} className="relative overflow-hidden rounded-2xl border border-border bg-card p-8 soft-shadow">
                <span className="pointer-events-none absolute top-4 font-display text-5xl font-extrabold leading-none text-muted/25 ltr:right-5 rtl:left-5">
                  0{i + 1}
                </span>
                <div className="relative mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-white">
                  <s.icon className="h-6 w-6" />
                </div>
                <h3 className="font-display text-xl font-bold text-secondary">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="container scroll-mt-20 py-20 md:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-secondary md:text-4xl">
            {t("pricing.title")}
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            {t("pricing.subtitle")}
          </p>
        </div>

        {/* مبدّل شهري / سنوي */}
        <div className="mt-8 flex items-center justify-center">
          <div className="inline-flex items-center rounded-full border border-border bg-card p-1 soft-shadow">
            <button
              onClick={() => setCycle("monthly")}
              className={`press-scale rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
                cycle === "monthly" ? "bg-primary text-white" : "text-secondary"
              }`}
            >
              {t("pricing.monthly")}
            </button>
            <button
              onClick={() => setCycle("yearly")}
              className={`press-scale rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
                cycle === "yearly" ? "bg-primary text-white" : "text-secondary"
              }`}
            >
              {t("pricing.yearly")}
              <span className="mx-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                {t("pricing.yearlysave")}
              </span>
            </button>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {BIZ_PLANS.map((p) => {
            const price = priceForCycle(p.tier, cycle);
            const images = quotaForCycle(p.tier, cycle);
            const savings = yearlySavings(p.tier);
            return (
              <div
                key={p.tier}
                className={`relative flex flex-col rounded-2xl border p-6 ${
                  p.highlight
                    ? "border-primary bg-card soft-shadow-lg ring-1 ring-primary/30"
                    : "border-border bg-card soft-shadow"
                }`}
              >
                {p.highlight && (
                  <span className="absolute -top-3 rounded-full bg-primary px-3 py-1 text-xs font-bold text-white ltr:right-6 rtl:left-6">
                    {t("pricing.popular")}
                  </span>
                )}
                <h3 className="font-display text-lg font-bold text-secondary">{planNameT(t, p.tier)}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{planTaglineT(t, p.tier)}</p>
                <div className="mt-4 flex items-end gap-1">
                  <span className="font-display text-3xl font-extrabold text-secondary">{price}$</span>
                  <span className="mb-1 text-xs text-muted-foreground">
                    / {cycle === "monthly" ? t("pricing.perMonth") : t("pricing.perYear")}
                  </span>
                </div>
                {cycle === "yearly" && (
                  <p className="mt-1 text-xs font-semibold text-emerald-600">{t("pricing.save", { amount: savings })}</p>
                )}
                <div className="mt-4 rounded-xl bg-accent/60 px-4 py-3 text-center">
                  <span className="font-display text-2xl font-extrabold text-primary">{images}</span>
                  <span className="mx-1 text-sm font-medium text-secondary">{t("pricing.images")}</span>
                  <p className="text-[11px] text-muted-foreground">
                    {cycle === "monthly" ? t("pricing.perMonth") : t("pricing.imagesYearly")}
                  </p>
                </div>
                <ul className="mt-5 flex-1 space-y-2.5">
                  <li className="flex items-center gap-2 text-sm text-secondary">
                    <Check className="h-4 w-4 shrink-0 text-primary" /> {t("pricing.feat.noWatermark")}
                  </li>
                  <li className="flex items-center gap-2 text-sm text-secondary">
                    <Check className="h-4 w-4 shrink-0 text-primary" /> {t("pricing.feat.allStyles")}
                  </li>
                  <li className="flex items-center gap-2 text-sm text-secondary">
                    <Check className="h-4 w-4 shrink-0 text-primary" /> {t("pricing.feat.extra")}
                  </li>
                  <li className="flex items-center gap-2 text-sm text-secondary">
                    <Check className="h-4 w-4 shrink-0 text-primary" /> {t("sub.feat6Brands")}
                  </li>
                  <li className="flex items-center gap-2 text-sm text-secondary">
                    <Check className="h-4 w-4 shrink-0 text-primary" /> {t("sub.featSocial")}
                  </li>
                </ul>
                <Button
                  className="press-scale mt-6 w-full"
                  variant={p.highlight ? "default" : "outline"}
                  onClick={goStart}
                >
                  {t("pricing.start")}
                </Button>
              </div>
            );
          })}
        </div>

        {/* مسار الرصيد الموحّد (متاح للجميع) */}
        <div className="mx-auto mt-10 max-w-3xl rounded-2xl border border-border bg-card p-6 md:p-8">
          <div className="flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-white">
                <Wallet className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-secondary">{t("pricing.payg.title")}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("pricing.payg.desc")}
                </p>
              </div>
            </div>
            <Button variant="outline" className="press-scale shrink-0 bg-card" onClick={goStart}>
              {t("pricing.payg.cta")}
            </Button>
          </div>
        </div>

        <p className="mt-8 text-center text-xs text-muted-foreground">
          {t("pricing.freeNote")}
        </p>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 bg-muted/30 py-20 md:py-28">
        <div className="container max-w-3xl">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-secondary md:text-4xl">
              {t("home.faq.title")}
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              {t("home.faq.subtitle")}
            </p>
          </div>
          <Accordion type="single" collapsible className="mt-10 w-full">
            {faqs.slice(0, 6).map((f, i) => (
              <AccordionItem key={i} value={`home-faq-${i}`}>
                <AccordionTrigger className="text-start text-base font-bold text-secondary">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="text-base leading-relaxed text-muted-foreground">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <div className="mt-8 text-center">
            <Link href="/faq">
              <Button variant="outline" className="press-scale bg-card">
                {t("home.faq.viewAll")}
                <Arrow className={`${arrowMargin} h-4 w-4`} />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container pb-24">
        <div className="relative overflow-hidden rounded-3xl bg-card px-8 py-16 text-center soft-shadow">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute left-1/4 top-[-20%] h-80 w-80 rounded-full bg-primary/20 blur-[120px]" />
            <div className="absolute right-1/4 bottom-[-20%] h-64 w-64 rounded-full bg-primary/10 blur-[100px]" />
          </div>
          <h2 className="relative font-display text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">
            {t("home.cta.title")}
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
            {t("home.cta.subtitle")}
          </p>
          <Button
            size="lg"
            className="press-scale relative mt-8 h-12 px-8 text-base"
            onClick={goStart}
          >
            {t("home.hero.cta")}
            <Arrow className={`${arrowMargin} h-4 w-4`} />
          </Button>
        </div>
      </section>

      <Footer />
    </div>
  );
}
