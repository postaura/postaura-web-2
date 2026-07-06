import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Home, Compass, Images } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";
import { useI18n, useT } from "@/contexts/I18nContext";

export default function NotFound() {
  const t = useT();
  const { lang } = useI18n();
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Seo
        title={lang === "en" ? "Page not found (404)" : "الصفحة غير موجودة (404)"}
        description={
          lang === "en"
            ? "Sorry, the page you are looking for does not exist. Go back home or browse the Postaura community gallery."
            : "عذراً، الصفحة التي تبحث عنها غير موجودة. عُد إلى الصفحة الرئيسية أو تصفّح معرض التصاميم."
        }
        path="/404"
        noindex
      />
      <Navbar />

      <main className="container flex flex-1 flex-col items-center justify-center py-24 text-center">
        <span className="font-display text-7xl font-extrabold text-primary md:text-8xl">404</span>
        <h1 className="mt-4 font-display text-2xl font-bold text-secondary md:text-3xl">
          {t("notfound.title")}
        </h1>
        <p className="mt-3 max-w-md text-base leading-relaxed text-muted-foreground">
          {t("notfound.desc")}
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/">
            <Button className="press-scale">
              <Home className="ml-1 h-4 w-4" />
              {t("notfound.home")}
            </Button>
          </Link>
          <Link href="/gallery">
            <Button variant="outline" className="press-scale bg-card">
              <Images className="ml-1 h-4 w-4" />
              {t("notfound.gallery")}
            </Button>
          </Link>
          <Link href="/faq">
            <Button variant="ghost" className="press-scale text-secondary">
              <Compass className="ml-1 h-4 w-4" />
              {t("notfound.faq")}
            </Button>
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
