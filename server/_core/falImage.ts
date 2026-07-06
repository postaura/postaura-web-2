import { ENV } from "./env";

/**
 * fal.ai image helper — نمط غير متزامن (async queue).
 *
 * نموذج التوليد المستخدم حصراً هو openai/gpt-image-2 (وإصدار edit عند وجود صور مرجعية).
 * بسبب أن gpt-image-2 قد يستغرق أكثر من 150 ثانية للاكتمال — وهو ما يتجاوز مهلة
 * Cloud Run البالغة 180 ثانية للطلب الواحد — نقسّم العملية إلى مرحلتين:
 *
 *  1) submitFalImage:     يُرسل الطلب إلى طابور fal.ai ويعيد request_id فوراً (لا انتظار).
 *  2) fetchFalImageResult: يستطلع حالة الطلب؛ يعيد pending إن لم يكتمل بعد،
 *                          أو النتيجة (الصورة) عند COMPLETED، أو خطأ عند FAILED.
 *
 * الواجهة تستطلع عبر tRPC كل بضع ثوانٍ حتى تكتمل الصورة، فلا نصطدم بأي مهلة طلب.
 *
 * Node-only، بلا اعتماديات إضافية — يعتمد على fetch العام.
 */

const QUEUE_BASE = "https://queue.fal.run";

/** المسار الأساسي الثابت الذي تُبنى منه روابط الاستطلاع (status/response) لأي إصدار. */
const BASE_MODEL = "openai/gpt-image-2";

export const FAL_EDIT_MODEL = "openai/gpt-image-2/edit";
export const FAL_TEXT_MODEL = "openai/gpt-image-2";

export type FalImageResult = {
  url: string;
  width?: number;
  height?: number;
  contentType?: string;
};

/** أبعاد مخصّصة بالبكسل — كل بُعد يجب أن يكون من مضاعفات 16 (دعم fal gpt-image-2). */
export type FalCustomSize = { width: number; height: number };

export type FalImageSize =
  | "auto"
  | "square_hd"
  | "square"
  | "portrait_4_3"
  | "portrait_16_9"
  | "landscape_4_3"
  | "landscape_16_9"
  | FalCustomSize;

export type FalQuality = "low" | "medium" | "high";

export type SubmitFalImageInput = {
  prompt: string;
  /** Reference image URLs (publicly fetchable). When present, the EDIT model is used. */
  imageUrls?: string[];
  /** Optional explicit model id override. */
  model?: string;
  imageSize?: FalImageSize;
  quality?: FalQuality;
  numImages?: number;
  outputFormat?: "png" | "jpeg" | "webp";
  /** extra raw arguments merged into the request body */
  extra?: Record<string, unknown>;
};

export type SubmitFalImageResult = {
  /** معرّف الطلب في طابور fal.ai — يُحفظ في قاعدة البيانات للاستطلاع لاحقاً. */
  requestId: string;
  /** النموذج المستخدم فعلاً (للسجل/التشخيص فقط). */
  model: string;
};

/** نتيجة الاستطلاع: إمّا قيد المعالجة، أو مكتملة (مع الصورة)، أو فاشلة (مع السبب). */
export type FalPollResult =
  | { status: "pending" }
  | { status: "completed"; image: FalImageResult }
  | { status: "failed"; error: string };

/**
 * رموز الرفض المؤقت من fal.ai التي تستحق إعادة محاولة تلقائية:
 * 429 (تجاوز معدّل)، و5xx (أخطاء خادم مؤقتة)، و403 الذي يظهر أحياناً كرفض حماية
 * متقطّع (نفس المفتاح والطلب ينجح فوراً عند الإعادة). لا نعيد المحاولة على 401
 * (مفتاح غير صالح فعلاً) لأنه فشل دائم.
 */
function isTransientStatus(status: number): boolean {
  return status === 403 || status === 429 || (status >= 500 && status <= 599);
}

/**
 * fetch مع إعادة محاولة تلقائية عند الرفض المؤقت (403/429/5xx) بفاصل تصاعدي قصير.
 * يُستخدم لإرسال الطلبات إلى طابور fal.ai لتقليل الفشل الظاهر للمستخدم بسبب
 * الرفض المتقطّع. الردود الناجحة أو الفشل الدائم (401/4xx غير المؤقتة) تُعاد كما هي.
 */
async function fetchWithRetry(
  url: string,
  init: RequestInit,
  maxAttempts = 3,
): Promise<Response> {
  let lastRes: Response | null = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(url, init);
      if (res.ok || !isTransientStatus(res.status) || attempt === maxAttempts) {
        return res;
      }
      lastRes = res;
    } catch (err) {
      // خطأ شبكي عابر — نعيد المحاولة ما لم نكن في المحاولة الأخيرة.
      if (attempt === maxAttempts) throw err;
    }
    // فاصل تصاعدي: 600ms ثم 1200ms ...
    await new Promise((r) => setTimeout(r, 600 * attempt));
  }
  // نظرياً لا نصل هنا، لكن نعيد آخر استجابة احتياطاً.
  return lastRes as Response;
}

function authHeaders(): Record<string, string> {
  if (!ENV.falKey) {
    throw new Error("FAL_KEY is not configured");
  }
  return {
    Authorization: `Key ${ENV.falKey}`,
    "Content-Type": "application/json",
  };
}

/**
 * Lightweight credential check: validates the FAL_KEY by submitting a tiny
 * text-to-image request and confirming the queue accepts it.
 * Returns true if the key is accepted (request queued), false on auth failure.
 */
export async function verifyFalKey(): Promise<boolean> {
  if (!ENV.falKey) return false;
  try {
    const res = await fetchWithRetry(`${QUEUE_BASE}/${FAL_TEXT_MODEL}`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ prompt: "a simple test square", image_size: "square" }),
    });
    // 401 = مفتاح غير صالح فعلاً (فشل صلب). 403 بعد إعادة المحاولة نعتبره رفضاً
    // مؤقتاً (المفتاح صالح) فلا نُسقطه كفشل صلب طالما لم يكن 401.
    if (res.status === 401) return false;
    if (res.ok) return true;
    // رفض مؤقت متبقٍّ (403/429/5xx) → المفتاح صالح، الرفض عابر.
    return isTransientStatus(res.status);
  } catch {
    return false;
  }
}

type QueueSubmitResponse = {
  request_id?: string;
  status_url?: string;
  response_url?: string;
};

/**
 * المرحلة 1: إرسال طلب التوليد إلى طابور fal.ai. يعود فوراً بـ request_id دون انتظار النتيجة.
 * إن وُجدت صور مرجعية (imageUrls) يُستخدم نموذج edit، وإلا النموذج النصي.
 */
export async function submitFalImage(
  input: SubmitFalImageInput,
): Promise<SubmitFalImageResult> {
  const hasRefs = Array.isArray(input.imageUrls) && input.imageUrls.length > 0;
  const model = input.model ?? (hasRefs ? FAL_EDIT_MODEL : FAL_TEXT_MODEL);

  const body: Record<string, unknown> = {
    prompt: input.prompt,
    num_images: input.numImages ?? 1,
    quality: input.quality ?? "high",
    output_format: input.outputFormat ?? "png",
    ...(input.extra ?? {}),
  };

  if (hasRefs) {
    body.image_urls = input.imageUrls;
    if (input.imageSize) body.image_size = input.imageSize;
  } else {
    body.image_size =
      input.imageSize && input.imageSize !== "auto" ? input.imageSize : "square_hd";
  }

  const submitRes = await fetchWithRetry(`${QUEUE_BASE}/${model}`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(body),
  });

  if (!submitRes.ok) {

    // إن فشل الطلب بوجود صور مرجعية (رابط موقّع غير مقبول/منتهٍ أو نموذج edit رفضه)،
    // نُعيد المحاولة مرّة واحدة بنموذج النص فقط دون أي صور — حتى لا يفشل التوليد كلياً
    // ولا تتسرّب رسالة خطأ خام تحوي الـ payload (البرومبت + روابط الصور الموقّعة).
    if (hasRefs && !input.model) {
      const textBody: Record<string, unknown> = {
        prompt: input.prompt,
        num_images: input.numImages ?? 1,
        quality: input.quality ?? "high",
        output_format: input.outputFormat ?? "png",
        image_size:
          input.imageSize && input.imageSize !== "auto" ? input.imageSize : "square_hd",
        ...(input.extra ?? {}),
      };
      const retryRes = await fetchWithRetry(`${QUEUE_BASE}/${FAL_TEXT_MODEL}`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(textBody),
      });
      if (retryRes.ok) {
        const retry = (await retryRes.json()) as QueueSubmitResponse;
        if (retry.request_id) {
          return { requestId: retry.request_id, model: FAL_TEXT_MODEL };
        }
      }
    }

    // رسالة خطأ نظيفة مختصرة لا تحوي البرومبت ولا روابط الصور الموقّعة.
    throw new Error(`fal.ai submit failed (${submitRes.status})`);
  }

  const submit = (await submitRes.json()) as QueueSubmitResponse;
  if (!submit.request_id) {
    throw new Error("fal.ai did not return a request_id");
  }

  return { requestId: submit.request_id, model };
}

/**
 * المرحلة 2: استطلاع حالة طلب سابق عبر request_id.
 * - يعيد { status: "pending" } إن كان لا يزال IN_QUEUE / IN_PROGRESS.
 * - يعيد { status: "completed", image } عند COMPLETED.
 * - يعيد { status: "failed", error } عند FAILED / ERROR.
 *
 * تُبنى روابط الحالة/النتيجة من المسار الأساسي الثابت (openai/gpt-image-2/requests/{id})
 * لأن fal.ai يستخدم هذا المسار للاستطلاع حتى عند إرسال الطلب لإصدار edit.
 */
export async function fetchFalImageResult(requestId: string): Promise<FalPollResult> {
  const statusUrl = `${QUEUE_BASE}/${BASE_MODEL}/requests/${requestId}/status`;
  const responseUrl = `${QUEUE_BASE}/${BASE_MODEL}/requests/${requestId}`;

  const statusRes = await fetch(statusUrl, { headers: authHeaders() });
  if (!statusRes.ok) {
    // لا ندرج رد fal.ai الخام في رسالة الخطأ — قد يحوي صدى البرومبت/الروابط.
    throw new Error(`fal.ai status failed (${statusRes.status})`);
  }
  const status = (await statusRes.json()) as { status?: string };

  if (status.status === "FAILED" || status.status === "ERROR") {
    return { status: "failed", error: `fal.ai generation failed: ${status.status}` };
  }
  if (status.status !== "COMPLETED") {
    // IN_QUEUE / IN_PROGRESS → لا يزال قيد المعالجة
    return { status: "pending" };
  }

  // مكتمل — اجلب النتيجة (مع إعادة محاولة محدودة لتأخر الاتساق البسيط)
  let resultRes = await fetch(responseUrl, { headers: authHeaders() });
  let retries = 0;
  while (!resultRes.ok && retries < 5) {
    const text = await resultRes.text().catch(() => "");
    const stillInProgress = resultRes.status === 400 && /still in progress/i.test(text);
    if (!stillInProgress) {
      return {
        status: "failed",
        error: `fal.ai result failed (${resultRes.status})`,
      };
    }
    retries += 1;
    await new Promise((r) => setTimeout(r, 1500));
    resultRes = await fetch(responseUrl, { headers: authHeaders() });
  }
  if (!resultRes.ok) {
    return {
      status: "failed",
      error: `fal.ai result failed (${resultRes.status})`,
    };
  }

  const result = (await resultRes.json()) as {
    images?: Array<{ url: string; width?: number; height?: number; content_type?: string }>;
  };
  const first = result.images?.[0];
  if (!first?.url) {
    return { status: "failed", error: "fal.ai returned no image" };
  }

  return {
    status: "completed",
    image: {
      url: first.url,
      width: first.width,
      height: first.height,
      contentType: first.content_type,
    },
  };
}
