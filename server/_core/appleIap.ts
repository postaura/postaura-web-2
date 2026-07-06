/**
 * التحقق من معاملات Apple In-App Purchase (StoreKit 2) على الخادم.
 *
 * التطبيق (iOS) يرسل `signedTransaction` (JWS) الناتج من StoreKit بعد الشراء.
 * هنا نتحقق من توقيع آبل عبر App Store Server Library (سلسلة الشهادات الجذرية)
 * ونستخرج بيانات المعاملة (productId, transactionId, ...) لاستخدامها في الإيفاء.
 *
 * مرجع: https://developer.apple.com/documentation/appstoreserverlibrary
 */
import {
  SignedDataVerifier,
  Environment,
  type JWSTransactionDecodedPayload,
} from "@apple/app-store-server-library";
import { ENV } from "./env";
import { APPLE_ROOT_CA_BASE64 } from "./appleRootCerts";

/** بيانات المعاملة المُتحقَّق منها التي يستهلكها الخادم للإيفاء. */
export interface AppleTransactionInfo {
  transactionId: string;
  originalTransactionId: string | null;
  productId: string;
  bundleId: string;
  environment: string;
  /** تاريخ انتهاء الاشتراك (ms) إن كان منتجاً اشتراكياً. */
  expiresDate: number | null;
}

/** شهادات آبل الجذرية المطلوبة للتحقق من سلسلة التوقيع (تُحمَّل مرة واحدة). */
let _rootCAs: Buffer[] | null = null;
function loadAppleRootCAs(): Buffer[] {
  if (_rootCAs) return _rootCAs;
  _rootCAs = APPLE_ROOT_CA_BASE64.map((b64) => Buffer.from(b64, "base64"));
  return _rootCAs;
}

/**
 * هل تهيئة Apple IAP مكتملة؟ (للتحقق المبكر وإرجاع خطأ واضح بدل سقوط غامض).
 * نحتاج فقط bundleId للتحقق من التوقيع — مفاتيح API (issuer/key) مطلوبة فقط
 * لو أردنا استدعاء App Store Server API لاحقاً (تاريخ المعاملات/الاستردادات).
 */
export function isAppleIapConfigured(): boolean {
  return Boolean(ENV.appleBundleId);
}

/** يبني مُتحقِّقاً لبيئة محددة. */
function buildVerifier(environment: Environment): SignedDataVerifier {
  const rootCAs = loadAppleRootCAs();
  // enableOnlineChecks=false: لا نتحقق من إبطال الشهادات عبر الإنترنت (يكفي التحقق من السلسلة).
  return new SignedDataVerifier(
    rootCAs,
    /* enableOnlineChecks */ false,
    environment,
    ENV.appleBundleId
  );
}

function toInfo(payload: JWSTransactionDecodedPayload): AppleTransactionInfo {
  if (!payload.transactionId || !payload.productId) {
    throw new Error("إيصال آبل ناقص: transactionId أو productId مفقود");
  }
  return {
    transactionId: payload.transactionId,
    originalTransactionId: payload.originalTransactionId ?? null,
    productId: payload.productId,
    bundleId: payload.bundleId ?? ENV.appleBundleId,
    environment: String(payload.environment ?? Environment.PRODUCTION),
    expiresDate: typeof payload.expiresDate === "number" ? payload.expiresDate : null,
  };
}

/**
 * يتحقق من JWS لمعاملة آبل ويُعيد بياناتها بعد نجاح التحقق.
 *
 * لا نعرف مسبقاً بيئة المعاملة (Production أو Sandbox)، وآبل توصي بتجربة
 * Production أولاً ثم Sandbox عند فشلها — نطبّق ذلك هنا.
 *
 * @throws Error إذا فشل التحقق في كلتا البيئتين (توقيع غير صالح/حزمة غير مطابقة).
 */
export async function verifyAppleTransaction(
  signedTransaction: string
): Promise<AppleTransactionInfo> {
  if (!signedTransaction || typeof signedTransaction !== "string") {
    throw new Error("signedTransaction مطلوب");
  }
  if (!isAppleIapConfigured()) {
    throw new Error("Apple IAP غير مُهيّأ: APPLE_BUNDLE_ID مفقود");
  }

  // 1) Production أولاً.
  try {
    const verifier = buildVerifier(Environment.PRODUCTION);
    const payload = await verifier.verifyAndDecodeTransaction(signedTransaction);
    return toInfo(payload);
  } catch (prodErr) {
    // 2) Sandbox (شائع أثناء المراجعة من فريق آبل والاختبار).
    try {
      const verifier = buildVerifier(Environment.SANDBOX);
      const payload = await verifier.verifyAndDecodeTransaction(signedTransaction);
      return toInfo(payload);
    } catch (sandboxErr) {
      const pe = prodErr instanceof Error ? prodErr.message : String(prodErr);
      const se = sandboxErr instanceof Error ? sandboxErr.message : String(sandboxErr);
      throw new Error(`فشل التحقق من إيصال آبل (prod: ${pe} | sandbox: ${se})`);
    }
  }
}
