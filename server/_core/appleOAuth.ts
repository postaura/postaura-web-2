import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import type { Express, Request, Response } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import * as db from "../db";
import { getSessionCookieOptions } from "./cookies";
import { ENV } from "./env";
import { sdk } from "./sdk";

const APPLE_AUTH_URL = "https://appleid.apple.com/auth/authorize";
const APPLE_TOKEN_URL = "https://appleid.apple.com/auth/token";
const APPLE_ISSUER = "https://appleid.apple.com";
const APPLE_JWKS_URL = "https://appleid.apple.com/auth/keys";

const appleJwks = createRemoteJWKSet(new URL(APPLE_JWKS_URL));

function appleConfigured(): boolean {
  return !!(
    ENV.appleSignInClientId &&
    ENV.appleSignInTeamId &&
    ENV.appleSignInKeyId &&
    ENV.appleSignInPrivateKey &&
    ENV.appleSignInRedirectUri
  );
}

/**
 * ينشئ client_secret لـ Apple Sign-in (JWT موقّع بمفتاح ES256 الخاص).
 * صلاحيته 6 أشهر كحد أقصى (Apple تفرض ذلك).
 */
async function generateAppleClientSecret(): Promise<string> {
  const { SignJWT, importPKCS8 } = await import("jose");
  const pemKey = ENV.appleSignInPrivateKey.replace(/\\n/g, "\n");
  const privateKey = await importPKCS8(pemKey, "ES256");
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: "ES256", kid: ENV.appleSignInKeyId })
    .setIssuer(ENV.appleSignInTeamId)
    .setIssuedAt(now)
    .setExpirationTime(now + 15777000) // ~6 أشهر
    .setAudience(APPLE_ISSUER)
    .setSubject(ENV.appleSignInClientId)
    .sign(privateKey);
}

async function exchangeCodeForTokens(code: string): Promise<{ id_token?: string }> {
  const clientSecret = await generateAppleClientSecret();
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: ENV.appleSignInRedirectUri,
    client_id: ENV.appleSignInClientId,
    client_secret: clientSecret,
  });
  const response = await fetch(APPLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Apple token exchange failed (${response.status}): ${text}`);
  }
  return (await response.json()) as { id_token?: string };
}

type AppleNamePayload = { name?: { firstName?: string; lastName?: string } };

/**
 * يستخرج الاسم من حقل user الذي يرسله Apple مرة واحدة فقط (أول تسجيل دخول).
 */
function extractNameFromUserField(userRaw: unknown): string | null {
  if (typeof userRaw !== "string" || userRaw.length === 0) return null;
  try {
    const parsed = JSON.parse(userRaw) as AppleNamePayload;
    const first = parsed.name?.firstName?.trim() ?? "";
    const last = parsed.name?.lastName?.trim() ?? "";
    const full = `${first} ${last}`.trim();
    return full.length > 0 ? full : null;
  } catch {
    return null;
  }
}

/**
 * يُشفّر returnTo ضمن state بجانب قيمة ثابتة للتعرف على Apple.
 * الصيغة: base64(JSON { provider: "apple", returnTo? })
 */
function encodeAppleState(returnTo?: string): string {
  return Buffer.from(JSON.stringify({ provider: "apple", returnTo: returnTo ?? null })).toString("base64");
}

function decodeAppleState(state: string): { returnTo: string | null } {
  try {
    const parsed = JSON.parse(Buffer.from(state, "base64").toString());
    if (parsed && typeof parsed === "object") {
      return { returnTo: typeof parsed.returnTo === "string" ? parsed.returnTo : null };
    }
  } catch {
    /* تنسيق قديم "apple_signin" — لا returnTo */
  }
  return { returnTo: null };
}

export function registerAppleOAuthRoutes(app: Express) {
  // Step 1: توجيه المستخدم إلى شاشة موافقة Apple.
  app.get("/api/auth/apple", (req: Request, res: Response) => {
    if (!appleConfigured()) {
      res.status(503).json({ error: "Apple Sign-in is not configured" });
      return;
    }

    // returnTo: يُرسله التطبيق (app.postaura.ai) كـ query param ليُعاد إليه بعد الدخول.
    const returnTo = typeof req.query.returnTo === "string" ? req.query.returnTo : undefined;

    const params = new URLSearchParams({
      response_type: "code",
      response_mode: "form_post", // مع scope=name email يردّ Apple بـ POST لا GET.
      client_id: ENV.appleSignInClientId,
      redirect_uri: ENV.appleSignInRedirectUri,
      scope: "name email",
      state: encodeAppleState(returnTo),
    });
    res.redirect(302, `${APPLE_AUTH_URL}?${params.toString()}`);
  });

  // Step 2: استقبال رد Apple. ملاحظة: Apple يرسله POST (form_post) لا GET.
  app.post("/api/auth/apple/callback", async (req: Request, res: Response) => {
    const code = typeof req.body?.code === "string" ? req.body.code : undefined;
    const error = typeof req.body?.error === "string" ? req.body.error : undefined;

    if (error) {
      console.error("[Apple OAuth] User denied access:", error);
      res.redirect(302, "/?auth_error=apple_denied");
      return;
    }
    if (!code) {
      res.redirect(302, "/?auth_error=apple_failed");
      return;
    }

    // استخراج returnTo من state (إن وُجد)
    const stateRaw = typeof req.body?.state === "string" ? req.body.state : "";
    const { returnTo } = stateRaw ? decodeAppleState(stateRaw) : { returnTo: null };

    try {
      const { id_token } = await exchangeCodeForTokens(code);
      if (!id_token) {
        throw new Error("Apple response missing id_token");
      }

      // تحقّق من توقيع id_token وصحّة الـ issuer/audience.
      const { payload } = await jwtVerify(id_token, appleJwks, {
        issuer: APPLE_ISSUER,
        audience: ENV.appleSignInClientId,
      });

      const sub = typeof payload.sub === "string" ? payload.sub : "";
      if (!sub) {
        throw new Error("Apple id_token missing sub");
      }

      const email = typeof payload.email === "string" ? payload.email : null;
      // الاسم يأتي مرة واحدة فقط عند أول تسجيل (في حقل user من form_post).
      const nameFromApple = extractNameFromUserField(req.body?.user);
      const fallbackName = email?.split("@")[0] || "مستخدم";

      // نفس نمط Google: بادئة لتفادي تصادم المعرّفات. sdk.ts يتعرّف على apple_ كمزوّد مباشر.
      const openId = `apple_${sub}`;

      // إن لم يرسل Apple الاسم (تسجيل لاحق)، نحافظ على الاسم المخزّن سابقاً ولا نكتب fallback فوقه.
      let name = nameFromApple;
      if (!name) {
        const existing = await db.getUserByOpenId(openId);
        name = existing?.name || fallbackName;
      }

      await db.upsertUser({
        openId,
        name,
        email,
        loginMethod: "apple",
        lastSignedIn: new Date(),
      });

      const sessionToken = await sdk.createSessionToken(openId, {
        name,
        expiresInMs: ONE_YEAR_MS,
      });

      // رد Apple يصل كـ POST عابر للموقع (response_mode=form_post من appleid.apple.com).
      // المتصفح لا يرسل كوكي SameSite=Lax في تنقّل عابر للموقع، فلو ضُبط lax تضيع الجلسة
      // عند التوجيه إلى /app ويرتد المستخدم لتسجيل الدخول رغم نجاح Apple. لذا في الإنتاج
      // نفرض SameSite=None; Secure صراحةً (متطلب إلزامي لتدفق form_post) بدل الاعتماد على
      // كشف البروتوكول وحده. محلياً (http) نُبقي الافتراضي القادم من getSessionCookieOptions.
      const cookieOptions = getSessionCookieOptions(req);
      const finalCookieOptions = ENV.isProduction
        ? { ...cookieOptions, sameSite: "none" as const, secure: true }
        : cookieOptions;
      res.cookie(COOKIE_NAME, sessionToken, { ...finalCookieOptions, maxAge: ONE_YEAR_MS });

      // إذا طلب المُرسِل العودة إلى نطاق آخر (مثل app.postaura.ai)، أرسله إليه.
      // وإلا أرسله إلى /app على نفس الخادم (السلوك الافتراضي القديم).
      const destination = returnTo && returnTo.startsWith("https://") ? returnTo : "/app";
      res.redirect(302, destination);
    } catch (err) {
      console.error("[Apple OAuth] Callback failed:", err);
      res.redirect(302, "/?auth_error=apple_failed");
    }
  });
}
