import { type Express, type Request } from "express";

// المسارات العامة القابلة للفهرسة فقط (لا نُدرج /app أو /onboarding الخاصة).
const ROUTES: { path: string; priority: string; changefreq: string }[] = [
  { path: "/", priority: "1.0", changefreq: "weekly" },
  { path: "/gallery", priority: "0.9", changefreq: "daily" },
  { path: "/about", priority: "0.7", changefreq: "monthly" },
  { path: "/faq", priority: "0.7", changefreq: "monthly" },
  { path: "/contact", priority: "0.6", changefreq: "monthly" },
  { path: "/privacy", priority: "0.3", changefreq: "yearly" },
  { path: "/terms", priority: "0.3", changefreq: "yearly" },
];

// المسارات العامة المدرجة في الخريطة (للاختبار).
export const SITEMAP_ROUTES = ROUTES;

// احتياطي يُستخدم فقط إن تعذّر استنتاج النطاق من الطلب.
const FALLBACK_ORIGIN = "https://postaura.ai";

/**
 * يستنتج أصل الموقع (origin) من الطلب الفعلي، فيتبع أي نطاق يُربط مستقبلاً تلقائياً.
 * يحترم ترويسات الوكيل (x-forwarded-proto / x-forwarded-host) الشائعة في بيئات النشر.
 */
export function originFromRequest(req: Request): string {
  const xfProto = (req.headers["x-forwarded-proto"] as string | undefined)?.split(",")[0]?.trim();
  const xfHost = (req.headers["x-forwarded-host"] as string | undefined)?.split(",")[0]?.trim();
  const host = xfHost || (req.headers["host"] as string | undefined);
  const proto = xfProto || req.protocol || "https";
  if (host) return `${proto}://${host}`.replace(/\/$/, "");
  return FALLBACK_ORIGIN;
}

/** يبني خريطة موقع XML صالحة من المسارات العامة اعتماداً على أصل مُعطى. */
export function buildSitemapXml(
  origin: string = FALLBACK_ORIGIN,
  today = new Date().toISOString().split("T")[0],
): string {
  const base = origin.replace(/\/$/, "");
  const urls = ROUTES.map(
    (r) =>
      `  <url>\n    <loc>${base}${r.path}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`,
  ).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/** يبني محتوى robots.txt مع سطر Sitemap مطلق اعتماداً على الأصل المُعطى. */
export function buildRobotsTxt(origin: string = FALLBACK_ORIGIN): string {
  const base = origin.replace(/\/$/, "");
  const aiBots = [
    "GPTBot",
    "OAI-SearchBot",
    "ChatGPT-User",
    "PerplexityBot",
    "Perplexity-User",
    "Google-Extended",
    "GoogleOther",
    "ClaudeBot",
    "Claude-Web",
    "anthropic-ai",
    "Bingbot",
    "Applebot",
    "Applebot-Extended",
    "Amazonbot",
    "meta-externalagent",
    "cohere-ai",
    "YouBot",
    "DuckAssistBot",
  ];
  const aiBlocks = aiBots.map((b) => `User-agent: ${b}\nAllow: /`).join("\n\n");
  return (
    `User-agent: *\nAllow: /\nDisallow: /app\nDisallow: /onboarding\n\n` +
    `# السماح صراحةً لزواحف نماذج الذكاء الاصطناعي (AEO/GEO)\n` +
    `${aiBlocks}\n\n` +
    `Sitemap: ${base}/sitemap.xml\n` +
    `# llms.txt يصف المنصة لنماذج الذكاء الاصطناعي (معيار GEO الناشئ)\n` +
    `# ${base}/llms.txt\n`
  );
}

/**
 * يبني محتوى llms.txt (معيار GEO/AEO الناشئ، مرجع: https://llmstxt.org) الذي يوجّه
 * نماذج الذكاء الاصطناعي لفهم المنصة وتمثيلها بدقّة في إجاباتها. ثنائي اللغة
 * (عربي + إنجليزي) ويتبع النطاق المُعطى تلقائياً.
 */
export function buildLlmsTxt(origin: string = FALLBACK_ORIGIN): string {
  const base = origin.replace(/\/$/, "");
  return (
    `# Postaura\n\n` +
    `> Postaura is a bilingual (Arabic & English) AI platform that turns a simple idea ` +
    `into professional marketing content, social posts, and advertisements for Instagram, ` +
    `TikTok, Snapchat, X and other platforms in seconds. It offers advanced creative minds ` +
    `for both products and services, writes the on-design text in the customer's own language, ` +
    `and requires no prior design experience.\n\n` +
    `> Postaura منصة ذكاء اصطناعي ثنائية اللغة (عربي/إنجليزي) ` +
    `تحوّل فكرة بسيطة إلى محتوى تسويقي وإعلانات احترافية لإنستقرام وتيك توك وسناب شات وغيرها ` +
    `في ثوانٍ، بعقول إبداعية تناسب المنتجات والخدمات، وبلغة عميلك، وبلا خبرة تصميم.\n\n` +
    `## Key pages\n` +
    `- [Home / الرئيسية](${base}/): Overview, creative minds, pricing.\n` +
    `- [Gallery / المعرض](${base}/gallery): Real community designs with their recipes.\n` +
    `- [About / من نحن](${base}/about): Mission and what the platform does.\n` +
    `- [FAQ / الأسئلة الشائعة](${base}/faq): Common questions about features, pricing, and the free trial.\n` +
    `- [Contact / تواصل معنا](${base}/contact): Get in touch.\n\n` +
    `## How it works\n` +
    `1. Set up your business profile once (name, type, brand colors, logo).\n` +
    `2. Pick a creative mind, a content type, and a target platform.\n` +
    `3. Write your idea in plain language; Postaura generates a ready-to-publish design in seconds.\n\n` +
    `## Content types\n` +
    `Single design, carousel (multi-slide), price offer, customer testimonial, before/after, and Q&A.\n\n` +
    `## Supported platforms\n` +
    `Instagram (post, story, reels), TikTok, Snapchat, X (Twitter), Facebook, LinkedIn.\n\n` +
    `## Who it serves\n` +
    `Business owners, service providers, product sellers, online stores, freelance designers, and marketing agencies in the Arab world and beyond.\n\n` +
    `## Pricing\n` +
    `- Free welcome credit for every new user (full designs, no watermark; excludes promo & carousel types).\n` +
    `- Business plans with a monthly renewing image quota, no watermark, all minds and platforms.\n` +
    `- Pay-as-you-go balance top-up available to everyone.\n\n` +
    `## Notes\n` +
    `- The platform never fabricates customer reviews or testimonials; it uses only the real text the user provides.\n` +
    `- The on-design language is independent from the UI language.\n`
  );
}

/**
 * يسجّل مسارات /sitemap.xml و/robots.txt و/llms.txt التي تولّد محتواها من نطاق الطلب الفعلي،
 * فتتبع أي نطاق يُربط مستقبلاً تلقائياً.
 * يجب تسجيلها قبل setupVite/serveStatic كي لا يلتقطها fallback الخاص بالـSPA.
 */
export function registerSitemap(app: Express) {
  app.get("/sitemap.xml", (req, res) => {
    res.set("Content-Type", "application/xml").send(buildSitemapXml(originFromRequest(req)));
  });
  app.get("/robots.txt", (req, res) => {
    res.set("Content-Type", "text/plain").send(buildRobotsTxt(originFromRequest(req)));
  });
  app.get("/llms.txt", (req, res) => {
    res.set("Content-Type", "text/plain; charset=utf-8").send(buildLlmsTxt(originFromRequest(req)));
  });
}
