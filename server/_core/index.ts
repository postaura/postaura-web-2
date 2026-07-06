import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerGoogleOAuthRoutes } from "./googleOAuth";
import { registerAppleOAuthRoutes } from "./appleOAuth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { registerSitemap } from "./sitemap";
import { advanceGenerationsHandler } from "./scheduledAdvance";
import { recurringMaintenanceHandler } from "./recurringMaintenance";
import { startCronJobs } from "./cron";
import { paymentWebhookHandler } from "./paymentWebhook";
import { zernioWebhookHandler } from "./zernioWebhook";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  // خلف Nginx/Reverse Proxy في الإنتاج: نثق بهيدرات الـ proxy حتى يضبط Express
  // req.protocol="https" و req.secure بشكل صحيح. حاسم لكوكي الجلسة (Secure/SameSite)
  // خصوصاً في تدفق Apple form_post العابر للموقع. يقرأ X-Forwarded-Proto من Nginx.
  app.set("trust proxy", true);
  const server = createServer(app);
  // Webhook Zernio: يجب أن يصل الجسم خاماً للتحقق من توقيع HMAC.
  // لذلك نسجّله بـ express.raw قبل express.json (الذي يحلّل الجسم).
  app.post(
    "/api/webhooks/zernio",
    express.raw({ type: "*/*", limit: "5mb" }),
    zernioWebhookHandler,
  );
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  registerStorageProxy(app);
  registerGoogleOAuthRoutes(app);
  registerAppleOAuthRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // المهمة الدورية (Heartbeat): إكمال التوليد وإرسال الإشعار خادمياً بلا متصفح.
  // يجب أن تُسجّل قبل Vite/serveStatic — مسارات /api/scheduled/* لا تُسجّل تلقائياً.
  app.post("/api/scheduled/advanceGenerations", advanceGenerationsHandler);
  // المهمة اليومية: صيانة الاشتراكات التكرارية (تجديد/تخفيض/خفض المتعثرين/تذكير).
  app.post("/api/scheduled/recurringMaintenance", recurringMaintenanceHandler);
  // Webhook دفع MyFatoorah (تأكيد ثانوي تلقائي) — مسار عام يجب تسجيله قبل Vite/serveStatic
  app.post("/api/payments/webhook", paymentWebhookHandler);
  // خريطة الموقع (يجب أن تُسجّل قبل Vite/serveStatic لتفادي fallback الـSPA)
  registerSitemap(app);
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
    startCronJobs();
  });
}

startServer().catch(console.error);
