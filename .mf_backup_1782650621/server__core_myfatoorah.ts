/**
 * طبقة تكامل بوابة الدفع MyFatoorah.
 *
 * نستخدم تدفّق SendPayment الذي يعرض صفحة دفع موحّدة بكل طرق الدفع المتاحة
 * في الحساب (نقصرها على فيزا/ماستر/Apple Pay/Google Pay عبر إعدادات الحساب)،
 * ثم نتحقّق من النتيجة عبر GetPaymentStatus باعتباره مصدر الحقيقة الوحيد.
 *
 * العرض والتحصيل بالدولار (USD) عبر DisplayCurrencyIso.
 */
import { ENV } from "./env";

const TIMEOUT_MS = 20_000;

export interface SendPaymentArgs {
  /** المبلغ بالدولار. */
  amount: number;
  /** اسم العميل (للفاتورة). */
  customerName: string;
  /** بريد العميل (اختياري). */
  customerEmail?: string;
  /** معرّف الدفعة الداخلي — يُربط عبر CustomerReference. */
  customerReference: string;
  /** حقل حر نحفظ فيه نوع الدفعة وبياناتها. */
  userDefinedField?: string;
  /** رابط العودة بعد الدفع (نجاح). */
  callbackUrl: string;
  /** رابط العودة عند الخطأ. */
  errorUrl: string;
  /** لغة صفحة الدفع. */
  language?: "AR" | "EN";
}

export interface SendPaymentResult {
  invoiceId: string;
  paymentUrl: string;
}

export type InvoiceStatus = "Pending" | "Paid" | "Canceled" | "Failed" | string;

export interface PaymentStatusResult {
  invoiceId: string;
  invoiceStatus: InvoiceStatus;
  /** true فقط عند نجاح الدفع فعلياً. */
  isPaid: boolean;
  invoiceValue: number;
  displayCurrency: string;
  customerReference: string | null;
  userDefinedField: string | null;
  /** معرّف التكرار إن كانت الفاتورة ضمن اشتراك متكرر. */
  recurringId: string | null;
  raw: unknown;
}

function assertConfigured(): void {
  if (!ENV.myfatoorahApiKey) {
    throw new Error("MyFatoorah API key is not configured (MYFATOORAH_API_KEY).");
  }
}

async function mfFetch(path: string, body: unknown): Promise<any> {
  assertConfigured();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${ENV.myfatoorahBaseUrl.replace(/\/$/, "")}${path}`, {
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

/**
 * إنشاء دفعة عبر SendPayment — يُرجع رابط صفحة الدفع الموحّدة.
 * المبلغ يُرسل بالدولار مع DisplayCurrencyIso=USD (لا تحويل).
 */
export async function sendPayment(args: SendPaymentArgs): Promise<SendPaymentResult> {
  const body = {
    CustomerName: args.customerName.slice(0, 100) || "Customer",
    NotificationOption: "LNK", // رابط الدفع (لا نرسل SMS/Email تلقائياً)
    InvoiceValue: Number(args.amount.toFixed(2)),
    DisplayCurrencyIso: "USD",
    CustomerReference: args.customerReference,
    UserDefinedField: args.userDefinedField ?? "",
    CallBackUrl: args.callbackUrl,
    ErrorUrl: args.errorUrl,
    Language: args.language ?? "AR",
    ...(args.customerEmail ? { CustomerEmail: args.customerEmail } : {}),
  };
  const json = await mfFetch("/v2/SendPayment", body);
  const data = json?.Data ?? {};
  if (!data.InvoiceId || !data.InvoiceURL) {
    throw new Error("MyFatoorah SendPayment: missing InvoiceId/InvoiceURL in response.");
  }
  return {
    invoiceId: String(data.InvoiceId),
    paymentUrl: String(data.InvoiceURL),
  };
}

/**
 * التحقّق من حالة الدفع — مصدر الحقيقة.
 * key يكون PaymentId (من CallBack) أو InvoiceId.
 */
export async function getPaymentStatus(
  key: string,
  keyType: "PaymentId" | "InvoiceId" = "PaymentId"
): Promise<PaymentStatusResult> {
  const json = await mfFetch("/v2/GetPaymentStatus", { Key: key, KeyType: keyType });
  const data = json?.Data ?? {};
  const status: InvoiceStatus = data.InvoiceStatus ?? "Pending";
  return {
    invoiceId: String(data.InvoiceId ?? ""),
    invoiceStatus: status,
    isPaid: status === "Paid",
    invoiceValue: Number(data.InvoiceValue ?? 0),
    displayCurrency: String(data.DisplayCurrencyIso ?? data.InvoiceDisplayValue ?? ""),
    customerReference: data.CustomerReference != null ? String(data.CustomerReference) : null,
    userDefinedField: data.UserDefinedField != null ? String(data.UserDefinedField) : null,
    recurringId: data.RecurringId != null ? String(data.RecurringId) : null,
    raw: data,
  };
}

// ============================================================
// التكرار الشهري التلقائي (Managed Recurring — Recurring with Redirection)
// ============================================================

/** طريقة دفع مُرجَعة من InitiatePayment. */
export interface MfPaymentMethod {
  paymentMethodId: number;
  paymentMethodEn: string;
  paymentMethodAr: string;
  /** رمز الطريقة: "vm" = فيزا/ماستر (يدعم التكرار). */
  paymentMethodCode: string;
  isDirectPayment: boolean;
  serviceCharge: number;
  totalAmount: number;
  currencyIso: string;
}

/**
 * جلب طرق الدفع المتاحة لمبلغ معيّن (InitiatePayment).
 * نستخدمه لاختيار طريقة فيزا/ماستر القياسية (PaymentMethodCode === "vm")
 * الداعمة للتكرار ديناميكياً بدل ترميز PaymentMethodId يدوياً.
 */
export async function initiatePayment(amount: number): Promise<MfPaymentMethod[]> {
  const json = await mfFetch("/v2/InitiatePayment", {
    InvoiceAmount: Number(amount.toFixed(2)),
    CurrencyIso: "USD",
  });
  const methods: any[] = json?.Data?.PaymentMethods ?? [];
  return methods.map((m) => ({
    paymentMethodId: Number(m.PaymentMethodId),
    paymentMethodEn: String(m.PaymentMethodEn ?? ""),
    paymentMethodAr: String(m.PaymentMethodAr ?? ""),
    paymentMethodCode: String(m.PaymentMethodCode ?? ""),
    isDirectPayment: Boolean(m.IsDirectPayment),
    serviceCharge: Number(m.ServiceCharge ?? 0),
    totalAmount: Number(m.TotalAmount ?? 0),
    currencyIso: String(m.CurrencyIso ?? "USD"),
  }));
}

/**
 * يختار طريقة فيزا/ماستر القياسية (المستضافة، تدعم التكرار) من قائمة الطرق.
 * المعيار: PaymentMethodCode === "vm" و IsDirectPayment === false (صفحة مستضافة PCI).
 * إن لم تتوفر، يرجع أول طريقة "vm" متاحة، وإلا undefined.
 */
export function pickRecurringMethod(methods: MfPaymentMethod[]): MfPaymentMethod | undefined {
  const vm = methods.filter((m) => m.paymentMethodCode.toLowerCase() === "vm");
  return vm.find((m) => !m.isDirectPayment) ?? vm[0];
}

export interface ExecuteRecurringArgs {
  amount: number;
  paymentMethodId: number;
  customerName: string;
  customerEmail?: string;
  customerReference: string;
  userDefinedField?: string;
  callbackUrl: string;
  errorUrl: string;
  language?: "AR" | "EN";
  /** عدد التكرارات: 0 = لا نهائي. */
  recurringIterations?: number;
  /** عدد محاولات إعادة الخصم عند الفشل قبل اعتبار التكرار فاشلاً. */
  recurringRetryCount?: number;
}

export interface ExecuteRecurringResult {
  invoiceId: string;
  paymentUrl: string;
  /** معرّف التكرار (RecurringId) — قد يصل في رد ExecutePayment أو لاحقاً عبر GetPaymentStatus. */
  recurringId: string | null;
}

/**
 * إنشاء اشتراك شهري متكرر عبر ExecutePayment + RecurringModel (Recurring with Redirection).
 * يُرجع رابط صفحة دفع مستضافة (PCI آمنة) ومعرّف التكرار إن توفّر فوراً.
 * RecurringModel = { RecurringType: "Monthly", Iteration, RetryCount }.
 */
export async function executeRecurringPayment(args: ExecuteRecurringArgs): Promise<ExecuteRecurringResult> {
  const body = {
    PaymentMethodId: args.paymentMethodId,
    InvoiceValue: Number(args.amount.toFixed(2)),
    DisplayCurrencyIso: "USD",
    CustomerName: args.customerName.slice(0, 100) || "Customer",
    CustomerReference: args.customerReference,
    UserDefinedField: args.userDefinedField ?? "",
    CallBackUrl: args.callbackUrl,
    ErrorUrl: args.errorUrl,
    Language: args.language ?? "AR",
    ...(args.customerEmail ? { CustomerEmail: args.customerEmail } : {}),
    RecurringModel: {
      RecurringType: "Monthly",
      Iteration: args.recurringIterations ?? 0,
      RetryCount: args.recurringRetryCount ?? 5,
    },
  };
  const json = await mfFetch("/v2/ExecutePayment", body);
  const data = json?.Data ?? {};
  if (!data.InvoiceId || !data.PaymentURL) {
    throw new Error("MyFatoorah ExecutePayment: missing InvoiceId/PaymentURL in response.");
  }
  return {
    invoiceId: String(data.InvoiceId),
    paymentUrl: String(data.PaymentURL),
    recurringId: data.RecurringId != null ? String(data.RecurringId) : null,
  };
}

export type RecurringStatusValue =
  | "Active"
  | "Uncompleted"
  | "Completed"
  | "Canceled"
  | "Draft"
  | string;

export interface RecurringPaymentInfo {
  recurringId: string;
  recurringStatus: RecurringStatusValue;
  isActive: boolean;
  executedTimes: number;
  lastPayDate: string | null;
  nextPayDate: string | null;
  raw: unknown;
}

/**
 * استعلام كل اشتراكات التكرار في الحساب (GetRecurringPayment).
 * نُطابق لاحقاً على RecurringId المخزّن لدينا.
 * GET بلا بارامترات (نرسل GET لأن الـendpoint لا يقبل body).
 */
export async function getRecurringPayments(): Promise<RecurringPaymentInfo[]> {
  assertConfigured();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${ENV.myfatoorahBaseUrl.replace(/\/$/, "")}/v2/GetRecurringPayment`, {
      method: "GET",
      headers: { Authorization: `Bearer ${ENV.myfatoorahApiKey}` },
      signal: controller.signal,
    });
    const text = await res.text();
    let json: any;
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      throw new Error(`MyFatoorah GetRecurringPayment non-JSON (${res.status}): ${text.slice(0, 300)}`);
    }
    if (!res.ok || json?.IsSuccess === false) {
      throw new Error(`MyFatoorah GetRecurringPayment error: ${json?.Message ?? `HTTP ${res.status}`}`);
    }
    const list: any[] = json?.Data?.RecurringPayment ?? json?.Data?.RecurringPayments ?? [];
    return list.map((r) => ({
      recurringId: String(r.RecurringId ?? ""),
      recurringStatus: String(r.RecurringStatus ?? r.Status ?? ""),
      isActive: Boolean(r.IsActive ?? (String(r.RecurringStatus ?? "") === "Active")),
      executedTimes: Number(r.ExecutedTimes ?? r.SuccessIterations ?? 0),
      lastPayDate: r.LastPayDate != null ? String(r.LastPayDate) : null,
      nextPayDate: r.NextPayDate != null ? String(r.NextPayDate) : null,
      raw: r,
    }));
  } finally {
    clearTimeout(timer);
  }
}

/** البحث عن حالة تكرار محددة بمعرّفها. */
export async function getRecurringStatus(recurringId: string): Promise<RecurringPaymentInfo | null> {
  const all = await getRecurringPayments();
  return all.find((r) => r.recurringId === recurringId) ?? null;
}

/**
 * إلغاء اشتراك تكراري (CancelRecurringPayment).
 * recurringId يُمرَّر في query string. يُرجع true عند النجاح.
 */
export async function cancelRecurringPayment(recurringId: string): Promise<boolean> {
  const json = await mfFetch(
    `/v2/CancelRecurringPayment?recurringId=${encodeURIComponent(recurringId)}`,
    {}
  );
  // الرد عادةً Data: true
  return json?.IsSuccess !== false;
}
