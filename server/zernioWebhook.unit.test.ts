import { describe, it, expect, vi, beforeEach } from "vitest";
import crypto from "crypto";

// ===== Mock ENV =====
vi.mock("./_core/env", () => ({
  ENV: {
    zernioWebhookSecret: "test_webhook_secret_123",
    zernioApiKey: "test_api_key",
    zernioBaseUrl: "https://zernio.com/api",
  },
}));

// ===== Mock db =====
const applyWebhookToPost = vi.fn();
const getScheduledPostByZernioId = vi.fn();
const markSocialConnectionStatus = vi.fn();
vi.mock("./db", () => ({
  applyWebhookToPost: (...a: unknown[]) => applyWebhookToPost(...a),
  getScheduledPostByZernioId: (...a: unknown[]) => getScheduledPostByZernioId(...a),
  markSocialConnectionStatus: (...a: unknown[]) => markSocialConnectionStatus(...a),
}));

import { verifyWebhookSignature } from "./_core/zernio";
import { zernioWebhookHandler } from "./_core/zernioWebhook";

const SECRET = "test_webhook_secret_123";

function sign(body: string): string {
  return crypto.createHmac("sha256", SECRET).update(body).digest("hex");
}

function makeReqRes(rawBody: string, signature?: string) {
  const req = {
    body: Buffer.from(rawBody, "utf8"),
    headers: signature ? { "x-zernio-signature": signature } : {},
  } as any;
  const res = {
    statusCode: 0,
    jsonBody: null as any,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: any) {
      this.jsonBody = payload;
      return this;
    },
  } as any;
  return { req, res };
}

describe("verifyWebhookSignature", () => {
  it("يقبل التوقيع الصحيح", () => {
    const body = JSON.stringify({ event: "post.published" });
    expect(verifyWebhookSignature(body, sign(body), SECRET)).toBe(true);
  });

  it("يرفض التوقيع الخاطئ", () => {
    const body = JSON.stringify({ event: "post.published" });
    expect(verifyWebhookSignature(body, "deadbeef", SECRET)).toBe(false);
  });

  it("يرفض عند غياب التوقيع أو السر", () => {
    const body = "{}";
    expect(verifyWebhookSignature(body, undefined, SECRET)).toBe(false);
    expect(verifyWebhookSignature(body, sign(body), "")).toBe(false);
  });

  it("يرفض إذا عُبث بالجسم بعد التوقيع", () => {
    const body = JSON.stringify({ event: "post.published" });
    const sig = sign(body);
    const tampered = JSON.stringify({ event: "post.failed" });
    expect(verifyWebhookSignature(tampered, sig, SECRET)).toBe(false);
  });
});

describe("zernioWebhookHandler", () => {
  beforeEach(() => {
    applyWebhookToPost.mockReset();
    getScheduledPostByZernioId.mockReset();
    markSocialConnectionStatus.mockReset();
  });

  it("يرفض التوقيع غير الصالح بـ 401", async () => {
    const body = JSON.stringify({ event: "post.published", post: { id: "p1" } });
    const { req, res } = makeReqRes(body, "bad_sig");
    await zernioWebhookHandler(req, res);
    expect(res.statusCode).toBe(401);
    expect(applyWebhookToPost).not.toHaveBeenCalled();
  });

  it("يحدّث المنشور إلى posted عند post.published", async () => {
    getScheduledPostByZernioId.mockResolvedValue({ id: 10, zernioPostId: "post_123" });
    const body = JSON.stringify({
      event: "post.published",
      post: {
        id: "post_123",
        publishedAt: "2024-03-01T10:00:05Z",
        platforms: [
          { platform: "twitter", status: "published", publishedUrl: "https://x.com/u/1" },
          { platform: "instagram", status: "published", publishedUrl: "https://ig.com/p/2" },
        ],
      },
    });
    const { req, res } = makeReqRes(body, sign(body));
    await zernioWebhookHandler(req, res);
    expect(res.statusCode).toBe(200);
    expect(applyWebhookToPost).toHaveBeenCalledTimes(1);
    const [zid, patch] = applyWebhookToPost.mock.calls[0];
    expect(zid).toBe("post_123");
    expect(patch.status).toBe("posted");
    const results = JSON.parse(patch.platformResults);
    expect(results).toHaveLength(2);
    // x → twitter (تطبيع المنصة)
    expect(results.find((r: any) => r.platform === "twitter")).toBeTruthy();
    expect(patch.postedAt).toBeInstanceOf(Date);
  });

  it("يحدّث المنشور إلى partial ويجمع رسائل الأخطاء عند post.partial", async () => {
    getScheduledPostByZernioId.mockResolvedValue({ id: 11, zernioPostId: "post_partial" });
    const body = JSON.stringify({
      event: "post.partial",
      post: {
        id: "post_partial",
        platforms: [
          { platform: "twitter", status: "published", publishedUrl: "https://x.com/u/9" },
          { platform: "instagram", status: "failed", error: "Rate limit exceeded" },
        ],
      },
    });
    const { req, res } = makeReqRes(body, sign(body));
    await zernioWebhookHandler(req, res);
    expect(res.statusCode).toBe(200);
    const [, patch] = applyWebhookToPost.mock.calls[0];
    expect(patch.status).toBe("partial");
    expect(patch.errorMessage).toContain("instagram");
    expect(patch.errorMessage).toContain("Rate limit exceeded");
  });

  it("يحدّث المنشور إلى failed عند post.failed", async () => {
    getScheduledPostByZernioId.mockResolvedValue({ id: 12, zernioPostId: "post_fail" });
    const body = JSON.stringify({
      event: "post.failed",
      post: {
        id: "post_fail",
        platforms: [{ platform: "tiktok", status: "failed", error: "Auth error" }],
      },
    });
    const { req, res } = makeReqRes(body, sign(body));
    await zernioWebhookHandler(req, res);
    expect(res.statusCode).toBe(200);
    const [, patch] = applyWebhookToPost.mock.calls[0];
    expect(patch.status).toBe("failed");
    expect(patch.postedAt).toBeNull();
  });

  it("يتجاهل بهدوء منشوراً غير موجود عندنا", async () => {
    getScheduledPostByZernioId.mockResolvedValue(null);
    const body = JSON.stringify({ event: "post.published", post: { id: "unknown" } });
    const { req, res } = makeReqRes(body, sign(body));
    await zernioWebhookHandler(req, res);
    expect(res.statusCode).toBe(200);
    expect(res.jsonBody.reason).toBe("post_not_found");
    expect(applyWebhookToPost).not.toHaveBeenCalled();
  });

  it("يعالج account.disconnected ويحدّث حالة الربط", async () => {
    const body = JSON.stringify({
      event: "account.disconnected",
      account: { platform: "twitter", reason: "Token expired" },
    });
    const { req, res } = makeReqRes(body, sign(body));
    await zernioWebhookHandler(req, res);
    expect(res.statusCode).toBe(200);
    expect(markSocialConnectionStatus).toHaveBeenCalledWith("twitter", "disconnected");
  });

  it("يعالج account.connected", async () => {
    const body = JSON.stringify({
      event: "account.connected",
      account: { platform: "instagram" },
    });
    const { req, res } = makeReqRes(body, sign(body));
    await zernioWebhookHandler(req, res);
    expect(res.statusCode).toBe(200);
    expect(markSocialConnectionStatus).toHaveBeenCalledWith("instagram", "connected");
  });

  it("يتجاهل الأحداث غير المعروفة بـ 200", async () => {
    const body = JSON.stringify({ event: "message.received", data: {} });
    const { req, res } = makeReqRes(body, sign(body));
    await zernioWebhookHandler(req, res);
    expect(res.statusCode).toBe(200);
    expect(applyWebhookToPost).not.toHaveBeenCalled();
  });

  it("يرفض JSON غير الصالح بـ 400", async () => {
    const body = "{not valid json";
    const { req, res } = makeReqRes(body, sign(body));
    await zernioWebhookHandler(req, res);
    expect(res.statusCode).toBe(400);
  });
});
