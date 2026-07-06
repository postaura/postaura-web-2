import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import type { Express, Request, Response } from "express";
import { OAuth2Client } from "google-auth-library";
import * as db from "../db";
import { getSessionCookieOptions } from "./cookies";
import { ENV } from "./env";
import { sdk } from "./sdk";

function getRedirectUri(req: Request): string {
  const proto = req.headers["x-forwarded-proto"] || req.protocol || "http";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost:3000";
  return `${proto}://${host}/api/auth/google/callback`;
}

function getGoogleClient(redirectUri: string) {
  return new OAuth2Client(
    ENV.googleClientId,
    ENV.googleClientSecret,
    redirectUri
  );
}

/**
 * يُشفّر returnTo (عنوان العودة بعد الدخول) ضمن الـ state بجانب redirectUri.
 * الصيغة: base64(JSON { redirectUri, returnTo? })
 * - redirectUri: عنوان callback الـ OAuth (دائماً على نفس الخادم).
 * - returnTo: عنوان الصفحة التي يجب إرسال المستخدم إليها بعد نجاح الدخول.
 *   يُستخدم عندما يأتي الطلب من app.postaura.ai أو أي نطاق فرعي آخر.
 */
function encodeState(redirectUri: string, returnTo?: string): string {
  return Buffer.from(JSON.stringify({ redirectUri, returnTo: returnTo ?? null })).toString("base64");
}

function decodeState(state: string): { redirectUri: string; returnTo: string | null } {
  try {
    const parsed = JSON.parse(Buffer.from(state, "base64").toString());
    if (parsed && typeof parsed === "object" && typeof parsed.redirectUri === "string") {
      return {
        redirectUri: parsed.redirectUri,
        returnTo: typeof parsed.returnTo === "string" ? parsed.returnTo : null,
      };
    }
  } catch {
    // تنسيق قديم: base64 مباشر لـ redirectUri فقط (للتوافق مع الجلسات القديمة)
    try {
      const legacyUri = Buffer.from(state, "base64").toString();
      if (legacyUri.startsWith("http")) {
        return { redirectUri: legacyUri, returnTo: null };
      }
    } catch {
      /* تجاهل */
    }
  }
  return { redirectUri: "", returnTo: null };
}

export function registerGoogleOAuthRoutes(app: Express) {
  // Step 1: Redirect to Google consent screen
  app.get("/api/auth/google", (req: Request, res: Response) => {
    if (!ENV.googleClientId || !ENV.googleClientSecret) {
      res.status(503).json({ error: "Google OAuth is not configured" });
      return;
    }
    const redirectUri = getRedirectUri(req);
    const client = getGoogleClient(redirectUri);

    // returnTo: يُرسله التطبيق (app.postaura.ai) كـ query param ليُعاد إليه بعد الدخول.
    const returnTo = typeof req.query.returnTo === "string" ? req.query.returnTo : undefined;

    const url = client.generateAuthUrl({
      access_type: "offline",
      scope: ["openid", "email", "profile"],
      prompt: "select_account",
      state: encodeState(redirectUri, returnTo),
    });
    res.redirect(302, url);
  });

  // Step 2: Handle Google callback
  app.get("/api/auth/google/callback", async (req: Request, res: Response) => {
    const code = typeof req.query.code === "string" ? req.query.code : undefined;
    const error = typeof req.query.error === "string" ? req.query.error : undefined;

    if (error) {
      console.error("[Google OAuth] User denied access:", error);
      res.redirect(302, "/?auth_error=google_denied");
      return;
    }
    if (!code) {
      res.status(400).json({ error: "Missing authorization code" });
      return;
    }

    try {
      const stateRaw = typeof req.query.state === "string" ? req.query.state : "";
      const { redirectUri, returnTo } = stateRaw
        ? decodeState(stateRaw)
        : { redirectUri: getRedirectUri(req), returnTo: null };

      const finalRedirectUri = redirectUri || getRedirectUri(req);
      const client = getGoogleClient(finalRedirectUri);
      const { tokens } = await client.getToken(code);
      client.setCredentials(tokens);

      // Verify ID token and extract user info
      const ticket = await client.verifyIdToken({
        idToken: tokens.id_token!,
        audience: ENV.googleClientId,
      });
      const payload = ticket.getPayload();
      if (!payload || !payload.sub) {
        res.status(400).json({ error: "Invalid Google token payload" });
        return;
      }

      // Use Google sub (unique user ID) as openId with a prefix to avoid collisions
      const openId = `google_${payload.sub}`;
      const name = payload.name || payload.email?.split("@")[0] || "مستخدم";
      const email = payload.email ?? null;

      await db.upsertUser({
        openId,
        name,
        email,
        loginMethod: "google",
        lastSignedIn: new Date(),
      });

      const sessionToken = await sdk.createSessionToken(openId, {
        name,
        expiresInMs: ONE_YEAR_MS,
      });

      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });

      // إذا طلب المُرسِل العودة إلى نطاق آخر (مثل app.postaura.ai)، أرسله إليه.
      // وإلا أرسله إلى /app على نفس الخادم (السلوك الافتراضي القديم).
      const destination = returnTo && returnTo.startsWith("https://") ? returnTo : "/app";
      res.redirect(302, destination);
    } catch (err) {
      console.error("[Google OAuth] Callback failed:", err);
      res.redirect(302, "/?auth_error=google_failed");
    }
  });
}
