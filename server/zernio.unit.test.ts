import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  ZERNIO_PLATFORM_MAP,
  ZERNIO_PLATFORM_REVERSE,
  getConnectAuthUrl,
  accountDisplayName,
  createPost,
  ensureProfile,
  ZernioError,
  type DesignerPlatform,
} from "./_core/zernio";

/**
 * اختبارات وحدوية نقية لعميل Zernio دون أي نداء شبكي حقيقي.
 * النداءات الخارجية تُحقن عبر mock لـ global.fetch.
 */

describe("Zernio: خرائط المنصات", () => {
  it("twitter يُخرَّط إلى x وبالعكس", () => {
    expect(ZERNIO_PLATFORM_MAP.twitter).toBe("x");
    expect(ZERNIO_PLATFORM_REVERSE.x).toBe("twitter");
    expect(ZERNIO_PLATFORM_REVERSE.twitter).toBe("twitter");
  });

  it("بقية المنصات مطابقة في الاتجاهين", () => {
    const same: DesignerPlatform[] = ["instagram", "tiktok", "facebook", "snapchat", "linkedin"];
    for (const p of same) {
      expect(ZERNIO_PLATFORM_MAP[p]).toBe(p);
      expect(ZERNIO_PLATFORM_REVERSE[p]).toBe(p);
    }
  });
});

describe("Zernio: getConnectAuthUrl", () => {
  let fetchSpy: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("يستدعي GET /connect/{platform} مع profileId وcallbackUrl ويعيد url العائد", async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ url: "https://instagram.com/oauth/authorize?x=1" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    const url = await getConnectAuthUrl({
      platform: "instagram",
      profileId: "prof_123",
      callbackUrl: "https://postaura.ai/app/social?connected=instagram",
    });
    expect(url).toBe("https://instagram.com/oauth/authorize?x=1");
    // تحقق من المسار والمعاملات المُرسلة
    const calledUrl = String(fetchSpy.mock.calls[0][0]);
    expect(calledUrl).toContain("/connect/instagram?");
    expect(calledUrl).toContain("profileId=prof_123");
    expect(calledUrl).toContain("callbackUrl=https%3A%2F%2Fpostaura.ai");
    // ترويسة المصادقة موجودة
    const headers = (fetchSpy.mock.calls[0][1] as RequestInit).headers as Record<string, string>;
    expect(headers.Authorization).toMatch(/^Bearer /);
  });

  it("يقبل authUrl كبديل لـ url في الاستجابة", async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ authUrl: "https://x.com/oauth" }), { status: 200 }),
    );
    const url = await getConnectAuthUrl({
      platform: "twitter",
      profileId: "p1",
      callbackUrl: "https://x.test/cb",
    });
    expect(url).toBe("https://x.com/oauth");
    // twitter يستخدم مسار x
    expect(String(fetchSpy.mock.calls[0][0])).toContain("/connect/x?");
  });

  it("يرمي ZernioError إذا لم تعد الاستجابة رابطاً", async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    await expect(
      getConnectAuthUrl({ platform: "facebook", profileId: "p", callbackUrl: "https://t.test/cb" }),
    ).rejects.toMatchObject({ name: "ZernioError" });
  });

  it("خطأ HTTP يُترجَم إلى ZernioError", async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "profile not found" }), { status: 404 }),
    );
    await expect(
      getConnectAuthUrl({ platform: "linkedin", profileId: "bad", callbackUrl: "https://t.test/cb" }),
    ).rejects.toMatchObject({ name: "ZernioError", status: 404, message: "profile not found" });
  });
});

describe("Zernio: accountDisplayName", () => {
  it("يفضّل displayName ثم name ثم @username ثم platform", () => {
    expect(accountDisplayName({ _id: "1", platform: "instagram", displayName: "متجري", name: "x", username: "y" })).toBe("متجري");
    expect(accountDisplayName({ _id: "1", platform: "instagram", name: "اسم", username: "y" })).toBe("اسم");
    expect(accountDisplayName({ _id: "1", platform: "instagram", username: "handle" })).toBe("@handle");
    expect(accountDisplayName({ _id: "1", platform: "tiktok" })).toBe("tiktok");
  });
});

describe("Zernio: createPost (payload)", () => {
  let fetchSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchSpy = vi.fn(async () =>
      new Response(JSON.stringify({ post: { _id: "post_1", status: "scheduled" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchSpy);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function lastBody() {
    const call = fetchSpy.mock.calls[0];
    return JSON.parse((call[1] as RequestInit).body as string);
  }

  it("النشر الفوري يضع publishNow=true ولا scheduledFor", async () => {
    const res = await createPost({
      content: "مرحباً",
      mediaUrls: ["https://s3.test/a.png"],
      targets: [{ platform: "twitter", accountId: "acc_1" }],
      publishNow: true,
    });
    expect(res._id).toBe("post_1");
    const body = lastBody();
    expect(body.publishNow).toBe(true);
    expect(body.scheduledFor).toBeUndefined();
    // المنصة المخرَّطة x
    expect(body.platforms[0]).toEqual({ platform: "x", accountId: "acc_1" });
    // الوسائط تُمرَّر كروابط مباشرة (image)
    expect(body.mediaItems[0]).toEqual({ type: "image", url: "https://s3.test/a.png" });
  });

  it("الجدولة تضع scheduledFor وtimezone ولا publishNow", async () => {
    const iso = "2030-01-01T10:00:00.000Z";
    await createPost({
      content: "مجدول",
      targets: [{ platform: "instagram", accountId: "acc_2" }],
      scheduledForIso: iso,
    });
    const body = lastBody();
    expect(body.scheduledFor).toBe(iso);
    expect(body.timezone).toBe("UTC");
    expect(body.publishNow).toBeUndefined();
  });

  it("بلا وسائط لا يُرسل mediaItems", async () => {
    await createPost({
      content: "نص فقط",
      targets: [{ platform: "facebook", accountId: "a" }],
      publishNow: true,
    });
    const body = lastBody();
    expect(body.mediaItems).toBeUndefined();
  });

  it("خطأ HTTP يُترجَم إلى ZernioError برسالة الخادم", async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "Invalid account" }), { status: 422 }),
    );
    await expect(
      createPost({ content: "x", targets: [{ platform: "tiktok", accountId: "a" }], publishNow: true }),
    ).rejects.toMatchObject({ name: "ZernioError", status: 422, message: "Invalid account" });
  });
});

describe("Zernio: ensureProfile", () => {
  let fetchSpy: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("يعيد المعرّف القائم إن كان ما زال موجوداً (لا إنشاء)", async () => {
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ profiles: [{ _id: "existing", name: "n" }] }), { status: 200 }),
    );
    const id = await ensureProfile({ existingProfileId: "existing", name: "علامة" });
    expect(id).toBe("existing");
    // نداء واحد فقط (listProfiles) بلا POST
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("ينشئ ملفاً جديداً عند غياب المعرّف القائم", async () => {
    // لا profile قائم → POST /profiles
    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ profile: { _id: "new_id", name: "علامة" } }), { status: 200 }),
    );
    const id = await ensureProfile({ name: "علامة" });
    expect(id).toBe("new_id");
    const call = fetchSpy.mock.calls[0];
    expect((call[1] as RequestInit).method).toBe("POST");
  });

  it("ينشئ ملفاً جديداً إن لم يعد المعرّف القائم موجوداً في القائمة", async () => {
    fetchSpy
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ profiles: [{ _id: "other", name: "x" }] }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ profile: { _id: "created", name: "علامة" } }), { status: 200 }),
      );
    const id = await ensureProfile({ existingProfileId: "stale", name: "علامة" });
    expect(id).toBe("created");
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});

describe("ZernioError", () => {
  it("يحمل status وbody", () => {
    const e = new ZernioError("فشل", 500, { x: 1 });
    expect(e.name).toBe("ZernioError");
    expect(e.status).toBe(500);
    expect(e.body).toEqual({ x: 1 });
  });
});
