/**
 * طبقة تكامل MyFatoorah — Vendor-Managed Recurring (التوكنة والخصم الذاتي).
 *
 * بخلاف الطبقة القديمة (myfatoorah.ts) التي اعتمدت على "Managed Recurring" حيث
 * تخصم MyFatoorah تلقائياً (وهي ميزة غير مفعّلة على الحساب)، تعتمد هذه الطبقة على
 * "Vendor-Managed Recurring": نحفظ بطاقة العميل (Tokenization) في أول اشتراك،
 * ثم نخصم نحن شهرياً بأنفسنا عبر المهمة الدورية باستخدام التوكن المحفوظ.
 *
 * المتطلبات المُفعّلة على الحساب: Tokenization + Bypass3DS/FastPay + BypassCvv.
 *
 * العرض والتحصيل بالدولار (USD) عبر DisplayCurrencyIso.
 *
 * مراجع التوثيق:
 * - Tokenized Embedded Payments: InitiateSession(SaveToken) → CardView → الدفع يحفظ التوكن.
 * - الخصم اللاحق (MIT): InitiateSession(same CustomerIdentifier) → UpdateSession(Token,mftoken)
 *   → ExecutePayment(SessionId) بلا تدخّل العميل (Bypass3DS/Cvv).
 */
import { ENV } from "./env";

const TIMEOUT_MS = 20_000;

/** يبني CustomerIdentifier ثابتاً ومستقراً لكل مستخدم (لربط بطاقاته المحفوظة). */
export function buildCustomerIdentifier(userId: number): string {
  return `postaura-user-${userId}`;
}

function assertConfigured(): void {
  if (!ENV.myfatoorahApiKey) {
    throw new Error("MyFatoorah API key is not configured (MYFATOORAH_API_KEY).");
  }
}

function baseUrl(): string {
  return ENV.myfatoorahBaseUrl.replace(/\/$/, "");
}

/** نداء POST عام لـ MyFatoorah مع معالجة الأخطاء ورسائل ValidationErrors الواضحة. */
async function mfPost(path: string, body: unknown): Promise<any> {
  assertConfigured();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${baseUrl()}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ENV.myfatoorahApiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const text = await res.text();
    let json: any;
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      throw new Error(`MyFatoorah returned non-JSON response (${res.status}): ${text.slice(0, 300)}`);
    }
    if (!res.ok || json?.IsSuccess === false) {
      const msg =
        json?.Message ||
        json?.ValidationErrors?.map((e: any) => `${e.Name}: ${e.Error}`).join("; ") ||
        `HTTP ${res.status}`;
      throw new Error(`MyFatoorah error: ${msg}`);
    }
    return json;
  } finally {
    clearTimeout(timer);
  }
}

// ============================================================
// بطاقة محفوظة (Token)
// ============================================================

export interface SavedCardToken {
  /** التوكن المستخدم في الخصم اللاحق. */
  token: string;
  /** رقم البطاقة المُقنّع للعرض (مثل 545454xxxxxx5454). */
  maskedCard: string;
  /** العلامة (Visa/Master/...). */
  cardBrand: string;
  is3DSVerified: boolean | null;
}

export interface InitiateSessionResult {
  sessionId: string;
  countryCode: string;
  /** البطاقات المحفوظة لهذا العميل (فارغة لأول دفعة). */
  customerTokens: SavedCardToken[];
}

/**
 * InitiateSession — يُنشئ جلسة دفع ويرجع SessionId + البطاقات المحفوظة لهذا العميل.
 *
 * - أول اشتراك: نمرّر SaveToken=true و CustomerIdentifier لحفظ البطاقة الجديدة.
 * - الخصم اللاحق: نمرّر نفس CustomerIdentifier لاسترجاع التوكنات المحفوظة.
 */
export async function initiateSession(args: {
  customerIdentifier: string;
  saveToken?: boolean;
}): Promise<InitiateSessionResult> {
  const body: Record<string, unknown> = {
    CustomerIdentifier: args.customerIdentifier,
  };
  if (args.saveToken) body.SaveToken = true;
  const json = await mfPost("/v2/InitiateSession", body);
  const data = json?.Data ?? {};
  if (!data.SessionId) {
    throw new Error("MyFatoorah InitiateSession: missing SessionId in response.");
  }
  const tokens: SavedCardToken[] = (data.CustomerTokens ?? []).map((t: any) => ({
    token: String(t.Token ?? ""),
    maskedCard: String(t.CardNumber ?? ""),
    cardBrand: String(t.CardBrand ?? ""),
    is3DSVerified: t.Is3DSVerified == null ? null : Boolean(t.Is3DSVerified),
  }));
  return {
    sessionId: String(data.SessionId),
    countryCode: String(data.CountryCode ?? ""),
    customerTokens: tokens,
  };
}

/**
 * UpdateSession — يربط الجلسة بتوكن بطاقة محفوظة قبل الخصم اللاحق (MIT).
 * TokenType=mftoken. نتخطّى SecurityCode (CVV) بفضل ميزة BypassCvv المُفعّلة.
 */
export async function updateSessionWithToken(args: {
  sessionId: string;
  token: string;
  securityCode?: string;
}): Promise<void> {
  const body: Record<string, unknown> = {
    SessionId: args.sessionId,
    Token: args.token,
    TokenType: "mftoken",
  };
  // عادةً نتخطّى CVV (BypassCvv). نمرّره فقط إن توفّر (مثل أول تحقّق).
  if (args.securityCode) body.SecurityCode = args.securityCode;
  await mfPost("/v2/UpdateSession", body);
}

export interface ExecuteSessionPaymentResult {
  invoiceId: string;
  /** رابط الدفع — في الخصم الصامت (MIT) قد لا يحتاج العميل لزيارته. */
  paymentUrl: string | null;
  recurringId: string | null;
}

/**
 * ExecutePayment باستخدام SessionId فقط (بعد UpdateSession بالتوكن).
 * يُستخدم للخصم الشهري الذاتي. المبلغ بالدولار.
 */
export async function executeSessionPayment(args: {
  sessionId: string;
  amount: number;
  customerName: string;
  customerEmail?: string;
  customerReference: string;
  userDefinedField?: string;
  callbackUrl: string;
  errorUrl: string;
  language?: "AR" | "EN";
}): Promise<ExecuteSessionPaymentResult> {
  const body: Record<string, unknown> = {
    SessionId: args.sessionId,
    InvoiceValue: Number(args.amount.toFixed(2)),
    DisplayCurrencyIso: "USD",
    CustomerName: args.customerName.slice(0, 100) || "Customer",
    CustomerReference: args.customerReference,
    UserDefinedField: args.userDefinedField ?? "",
    CallBackUrl: args.callbackUrl,
    ErrorUrl: args.errorUrl,
    Language: args.language ?? "AR",
    ...(args.customerEmail ? { CustomerEmail: args.customerEmail } : {}),
  };
  const json = await mfPost("/v2/ExecutePayment", body);
  const data = json?.Data ?? {};
  if (!data.InvoiceId) {
    throw new Error("MyFatoorah ExecutePayment(session): missing InvoiceId in response.");
  }
  return {
    invoiceId: String(data.InvoiceId),
    paymentUrl: data.PaymentURL != null ? String(data.PaymentURL) : null,
    recurringId: data.RecurringId != null ? String(data.RecurringId) : null,
  };
}

/**
 * استرجاع التوكنات المحفوظة لعميل عبر CustomerIdentifier.
 * يستدعي InitiateSession ويرجع التوكنات فقط (مع تجاهل SessionId الناتج).
 */
export async function getCustomerTokens(customerIdentifier: string): Promise<SavedCardToken[]> {
  const r = await initiateSession({ customerIdentifier });
  return r.customerTokens;
}

/**
 * الخصم الشهري الذاتي الكامل (MIT) باستخدام توكن محفوظ.
 *
 * الخطوات: InitiateSession(same identifier) → UpdateSession(token,mftoken)
 * → ExecutePayment(sessionId). يُرجع InvoiceId للتحقّق لاحقاً عبر GetPaymentStatus.
 *
 * ملاحظة: نتخطّى CVV و3DS بفضل الميزات المُفعّلة (BypassCvv/Bypass3DS-FastPay).
 */
export async function chargeSavedCard(args: {
  customerIdentifier: string;
  token: string;
  amount: number;
  customerName: string;
  customerEmail?: string;
  customerReference: string;
  userDefinedField?: string;
  callbackUrl: string;
  errorUrl: string;
  language?: "AR" | "EN";
}): Promise<ExecuteSessionPaymentResult> {
  // 1) جلسة جديدة بنفس هوية العميل.
  const session = await initiateSession({ customerIdentifier: args.customerIdentifier });
  // 2) ربط الجلسة بالتوكن (بلا CVV — BypassCvv).
  await updateSessionWithToken({ sessionId: session.sessionId, token: args.token });
  // 3) تنفيذ الخصم.
  return executeSessionPayment({
    sessionId: session.sessionId,
    amount: args.amount,
    customerName: args.customerName,
    customerEmail: args.customerEmail,
    customerReference: args.customerReference,
    userDefinedField: args.userDefinedField,
    callbackUrl: args.callbackUrl,
    errorUrl: args.errorUrl,
    language: args.language,
  });
}
