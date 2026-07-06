export const ENV = {
  appId: process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.JWT_SECRET ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",

  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "",
  falKey: process.env.FAL_KEY ?? "",
  // LLM default model when using fal.ai OpenRouter endpoint
  llmDefaultModel: process.env.LLM_DEFAULT_MODEL ?? "google/gemini-2.5-flash",
  // MyFatoorah payment gateway
  myfatoorahApiKey: process.env.MYFATOORAH_API_KEY ?? "",
  // قاعدة API: الإنتاج الكويتي https://api.myfatoorah.com ، الاختبار https://apitest.myfatoorah.com
  myfatoorahBaseUrl: process.env.MYFATOORAH_BASE_URL ?? "https://api.myfatoorah.com",
  // عنوان الموقع العام — يُستخدم لبناء callbackUrl في OAuth (لا يعتمد على window.location)
  appUrl: process.env.APP_URL ?? "",
  // Zernio social publishing API
  zernioApiKey: process.env.ZERNIO_API_KEY ?? "",
  zernioBaseUrl: process.env.ZERNIO_BASE_URL ?? "https://zernio.com/api/v1",
  // سر توقيع Zernio Webhook (HMAC-SHA256). يُشتق من JWT_SECRET إن لم يُضبط صراحةً.
  zernioWebhookSecret:
    process.env.ZERNIO_WEBHOOK_SECRET ??
    (process.env.JWT_SECRET ? `zwh_${process.env.JWT_SECRET}` : ""),
  // بريد SMTP (Microsoft 365)
  smtpHost: process.env.SMTP_HOST ?? "smtp.office365.com",
  smtpPort: Number(process.env.SMTP_PORT ?? "587"),
  smtpUser: process.env.SMTP_USER ?? "",
  smtpPassword: process.env.SMTP_PASSWORD ?? "",
  // عنوان المُرسِل الظاهر (افتراضياً نفس SMTP_USER)
  mailFrom: process.env.MAIL_FROM ?? process.env.SMTP_USER ?? "info@postaura.ai",
  // Cloudflare R2 Storage
  r2AccountId: process.env.R2_ACCOUNT_ID ?? "",
  r2AccessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
  r2SecretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
  r2BucketName: process.env.R2_BUCKET_NAME ?? "",
  r2PublicUrl: process.env.R2_PUBLIC_URL ?? "",
  // Google OAuth (Sign in with Google)
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? "",
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
  // Apple In-App Purchase (App Store Server API — للتحقق من إيصالات StoreKit على iOS)
  // مفتاح In-App Purchase الخاص (.p8) من App Store Connect → Users and Access → Integrations → In-App Purchase.
  appleIapIssuerId: process.env.APPLE_IAP_ISSUER_ID ?? "",
  appleIapKeyId: process.env.APPLE_IAP_KEY_ID ?? "",
  // محتوى مفتاح .p8 (PEM) — قد يحوي \n مُهرّبة فتُستبدل بأسطر فعلية عند الاستخدام.
  appleIapPrivateKey: process.env.APPLE_IAP_PRIVATE_KEY ?? "",
  // معرّف الحزمة (يجب أن يطابق ما يأتي في الإيصال). افتراضياً bundle id للتطبيق.
  appleBundleId: process.env.APPLE_BUNDLE_ID ?? "ai.postaura.postaura",
  // Sign in with Apple (تسجيل الدخول على الويب — منفصل تماماً عن APPLE_IAP أعلاه)
  // Service ID المسجّل في Apple Developer (هو client_id لتدفق الويب).
  appleSignInClientId: process.env.APPLE_SIGNIN_CLIENT_ID ?? "",
  appleSignInTeamId: process.env.APPLE_SIGNIN_TEAM_ID ?? "",
  appleSignInKeyId: process.env.APPLE_SIGNIN_KEY_ID ?? "",
  // محتوى مفتاح .p8 (PEM) — قد يحوي \n مُهرّبة فتُستبدل بأسطر فعلية عند الاستخدام.
  appleSignInPrivateKey: process.env.APPLE_SIGNIN_PRIVATE_KEY ?? "",
  // عنوان العودة المسجّل في Apple (Return URL). يجب أن يطابق تماماً.
  appleSignInRedirectUri: process.env.APPLE_SIGNIN_REDIRECT_URI ?? "",
};
