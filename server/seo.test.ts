import { describe, it, expect, vi, beforeEach } from "vitest";
import { buildSitemapXml, buildRobotsTxt, buildLlmsTxt, originFromRequest, SITEMAP_ROUTES } from "./_core/sitemap";

describe("sitemap.xml", () => {
  it("يولّد XML صالحاً بترويسة urlset", () => {
    const xml = buildSitemapXml("https://example.com", "2026-01-01");
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml).toContain("</urlset>");
  });

  it("يبني الروابط من النطاق المُعطى (ديناميكي)", () => {
    const xml = buildSitemapXml("https://my-new-domain.com", "2026-01-01");
    for (const r of SITEMAP_ROUTES) {
      expect(xml).toContain(`<loc>https://my-new-domain.com${r.path}</loc>`);
    }
    expect(xml).toContain("<lastmod>2026-01-01</lastmod>");
    expect(xml).not.toContain("almosaem-mzyw2vtb");
  });

  it("لا يدرج المسارات الخاصة (/app, /onboarding)", () => {
    const paths = SITEMAP_ROUTES.map((r) => r.path);
    expect(paths).not.toContain("/app");
    expect(paths).not.toContain("/onboarding");
    expect(paths).toContain("/");
    expect(paths).toContain("/faq");
  });
});

describe("originFromRequest", () => {
  it("يستنتج الأصل من ترويسة host", () => {
    const req = { headers: { host: "foo.example.com" }, protocol: "https" } as never;
    expect(originFromRequest(req)).toBe("https://foo.example.com");
  });

  it("يحترم ترويسات الوكيل x-forwarded", () => {
    const req = {
      headers: { "x-forwarded-proto": "https", "x-forwarded-host": "bar.example.com" },
      protocol: "http",
    } as never;
    expect(originFromRequest(req)).toBe("https://bar.example.com");
  });
});

describe("robots.txt", () => {
  it("يسمح للزواحف ويحجب المسارات الخاصة ويضمّن sitemap بالنطاق المُعطى", () => {
    const txt = buildRobotsTxt("https://my-new-domain.com");
    expect(txt).toContain("User-agent: *");
    expect(txt).toContain("Disallow: /app");
    expect(txt).toContain("Disallow: /onboarding");
    expect(txt).toContain("User-agent: GPTBot");
    expect(txt).toContain("User-agent: PerplexityBot");
    expect(txt).toContain("User-agent: ClaudeBot");
    expect(txt).toContain("User-agent: Applebot-Extended");
    expect(txt).toContain("User-agent: Google-Extended");
    expect(txt).toContain("Sitemap: https://my-new-domain.com/sitemap.xml");
  });
});

describe("llms.txt", () => {
  it("يولّد ملف GEO ثنائي اللغة بالنطاق المُعطى", () => {
    const txt = buildLlmsTxt("https://my-new-domain.com");
    expect(txt).toContain("# Postaura");
    expect(txt).toContain("Postaura منصة ذكاء اصطناعي");
    expect(txt).toContain("https://my-new-domain.com/");
    expect(txt).toContain("https://my-new-domain.com/gallery");
    expect(txt).toContain("https://my-new-domain.com/faq");
    expect(txt).not.toContain("almosaem-mzyw2vtb");
  });

  it("يذكر صراحةً عدم تلفيق المراجعات (سياسة المحتوى)", () => {
    const txt = buildLlmsTxt("https://example.com");
    expect(txt.toLowerCase()).toContain("never fabricates");
  });

  it("يتضمّن أقسام GEO المثراة (كيف تعمل، الأنواع، المنصات)", () => {
    const txt = buildLlmsTxt("https://example.com");
    expect(txt).toContain("## How it works");
    expect(txt).toContain("## Content types");
    expect(txt).toContain("## Supported platforms");
    expect(txt).toContain("## Who it serves");
  });
});

// محاكاة notifyOwner للتحقق من راوتر التواصل دون استدعاء خدمة خارجية.
const notifyMock = vi.fn();
vi.mock("./_core/notification", () => ({
  notifyOwner: (payload: { title: string; content: string }) => notifyMock(payload),
}));

import { appRouter } from "./routers";

function makeCaller() {
  const ctx = {
    user: null,
    req: { headers: {} },
    res: { clearCookie: vi.fn() },
  } as never;
  return appRouter.createCaller(ctx);
}

describe("contact.submit", () => {
  beforeEach(() => {
    notifyMock.mockReset();
    notifyMock.mockResolvedValue(true);
  });

  it("يرسل إشعاراً للمالك عند مدخلات صحيحة ويعيد success", async () => {
    const caller = makeCaller();
    const res = await caller.contact.submit({
      name: "أحمد",
      email: "ahmed@example.com",
      subject: "استفسار عن الباقات",
      message: "أريد معرفة تفاصيل الباقة السنوية من فضلكم.",
    });
    expect(res.success).toBe(true);
    expect(notifyMock).toHaveBeenCalledTimes(1);
    const payload = notifyMock.mock.calls[0][0];
    expect(payload.title).toContain("استفسار عن الباقات");
    expect(payload.content).toContain("ahmed@example.com");
  });

  it("يرفض بريداً غير صالح", async () => {
    const caller = makeCaller();
    await expect(
      caller.contact.submit({
        name: "سارة",
        email: "not-an-email",
        subject: "مرحبا",
        message: "رسالة كافية الطول للتحقق.",
      }),
    ).rejects.toBeTruthy();
    expect(notifyMock).not.toHaveBeenCalled();
  });

  it("يرفض رسالة قصيرة جداً", async () => {
    const caller = makeCaller();
    await expect(
      caller.contact.submit({
        name: "خالد",
        email: "k@example.com",
        subject: "سؤال",
        message: "قصير",
      }),
    ).rejects.toBeTruthy();
  });
});
