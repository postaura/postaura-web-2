import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import type { Express, Request, Response } from "express";
import * as db from "../db";
import { getSessionCookieOptions } from "./cookies";
import { sdk } from "./sdk";

function getQueryParam(req: Request, key: string): string | undefined {
  const value = req.query[key];
  return typeof value === "string" ? value : undefined;
}

export function registerOAuthRoutes(app: Express) {
  app.get("/api/oauth/callback", async (req: Request, res: Response) => {
    const code = getQueryParam(req, "code");
    const state = getQueryParam(req, "state");

    if (!code || !state) {
      res.status(400).json({ error: "code and state are required" });
      return;
    }

    try {
      const tokenResponse = await sdk.exchangeCodeForToken(code, state);
      const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);

      if (!userInfo.openId) {
        res.status(400).json({ error: "openId missing from user info" });
        return;
      }

      await db.upsertUser({
        openId: userInfo.openId,
        name: userInfo.name || null,
        email: userInfo.email ?? null,
        loginMethod: userInfo.loginMethod ?? userInfo.platform ?? null,
        lastSignedIn: new Date(),
      });

      const sessionToken = await sdk.createSessionToken(userInfo.openId, {
        name: userInfo.name || "",
        expiresInMs: ONE_YEAR_MS,
      });

      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });

      // تحديد وجهة الـ redirect بعد تسجيل الدخول
      let returnTo = "/";
      try {
        // فك الـ state للحصول على redirectUri
        const decoded = Buffer.from(state, "base64").toString("utf-8");
        // إذا كان redirectUri يحتوي على returnTo كـ query param
        if (decoded.includes("returnTo=")) {
          const url = new URL(decoded);
          const rt = url.searchParams.get("returnTo");
          if (rt) returnTo = rt;
        }
        // إذا كان JSON يحتوي على returnTo
        else if (decoded.startsWith("{")) {
          const parsed = JSON.parse(decoded);
          if (parsed.returnTo) returnTo = parsed.returnTo;
        }
        // إذا كان الـ redirectUri يحتوي على app.postaura.ai
        else if (decoded.includes("app.postaura.ai")) {
          returnTo = "https://app.postaura.ai/app";
        }
      } catch (_) {}

      // fallback: فحص referer/origin
      if (returnTo === "/") {
        const referer = req.headers.referer || "";
        const origin = req.headers.origin || "";
        const isFromApp =
          referer.includes("app.postaura.ai") ||
          origin.includes("app.postaura.ai");
        if (isFromApp) {
          returnTo = "https://app.postaura.ai/app";
        }
      }

      res.redirect(302, returnTo);
    } catch (error) {
      console.error("[OAuth] Callback failed", error);
      res.status(500).json({ error: "OAuth callback failed" });
    }
  });
}
