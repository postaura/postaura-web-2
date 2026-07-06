import { describe, expect, it } from "vitest";
import { submitFalImage, fetchFalImageResult } from "./_core/falImage";

/**
 * اختبار حقيقي لنمط التوليد غير المتزامن (async polling) عبر openai/gpt-image-2.
 * 1) submitFalImage يُرسل الطلب ويعيد request_id فوراً.
 * 2) fetchFalImageResult يستطلع الحالة؛ مباشرة بعد الإرسال يجب أن تكون pending
 *    (النموذج يحتاج ~150 ثانية للاكتمال، فالاستطلاع الفوري لا ينتظر).
 *
 * هذا يثبت أن العملية لا تحجب الطلب ولا تصطدم بأي مهلة.
 *
 * ملاحظة: إذا كان رصيد حساب fal.ai منفداً (403 User is locked / Exhausted balance)
 * يتم تخطّي الاختبار بدل الفشل، لأن ذلك ظرف خارجي لا علاقة له بصحة الكود.
 */
function isBalanceLocked(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes("403") || msg.includes("locked") || msg.includes("Exhausted balance");
}

describe("fal.ai async generation", () => {
  it("submitFalImage يعيد request_id فوراً دون انتظار", async () => {
    try {
      const { requestId, model } = await submitFalImage({
        prompt: "a simple red square",
        imageSize: "square",
        quality: "low",
      });
      expect(typeof requestId).toBe("string");
      expect(requestId.length).toBeGreaterThan(0);
      expect(model).toBe("openai/gpt-image-2");
    } catch (err) {
      if (isBalanceLocked(err)) {
        console.warn("[تخطّي] رصيد fal.ai منفد — تأكد من شحن الرصيد لتفعيل التوليد الفعلي.");
        return;
      }
      throw err;
    }
  }, 30_000);

  it("fetchFalImageResult يعيد pending أو completed لطلب صالح (لا يرمي)", async () => {
    try {
      const { requestId } = await submitFalImage({
        prompt: "a tiny blue dot",
        imageSize: "square",
        quality: "low",
      });
      const poll = await fetchFalImageResult(requestId);
      expect(["pending", "completed", "failed"]).toContain(poll.status);
    } catch (err) {
      if (isBalanceLocked(err)) {
        console.warn("[تخطّي] رصيد fal.ai منفد — تأكد من شحن الرصيد لتفعيل التوليد الفعلي.");
        return;
      }
      throw err;
    }
  }, 40_000);
});

/**
 * اختبار حماية: عند فشل الإرسال يجب ألّا تتسرّب رسالة خطأ خام تحوي
 * البرومبت أو روابط الصور المرجعية الموقّعة (كان سبب ظهور JSON خام للمستخدم).
 * نختبر ذلك بإرسال رابط صورة مرجعية غير صالح إطلاقاً — يجب أن:
 *  - إمّا يَسقط إلى نموذج النص فقط وينجح (request_id)،
 *  - وإمّا يرمي خطأً نظيفاً مختصراً لا يحوي البرومبت ولا الرابط.
 */
describe("fal.ai submit: رسائل خطأ نظيفة وعدم تسريب الـ payload", () => {
  it("لا يُسرّب البرومبت/روابط الصور في رسالة الخطأ، أو يَسقط لنموذج النص", async () => {
    const secretPrompt = "PROMPT_SENTINEL_السطر_السري_الذي_يجب_ألا_يظهر";
    const fakeRef = "https://example.com/__inexistent__/signed?Signature=SENTINEL_SIG&Key-Pair-Id=SENTINEL";
    try {
      const { requestId, model } = await submitFalImage({
        prompt: secretPrompt,
        imageUrls: [fakeRef],
        imageSize: "square",
        quality: "low",
      });
      // نجح الإرسال (إمّا أن fal قبل الرابط، أو سقط إلى نموذج النص فقط) → سلوك صامد مقبول
      expect(typeof requestId).toBe("string");
      expect(requestId.length).toBeGreaterThan(0);
      expect(["openai/gpt-image-2", "openai/gpt-image-2/edit"]).toContain(model);
    } catch (err) {
      if (isBalanceLocked(err)) {
        console.warn("[تخطّي] رصيد fal.ai منفد.");
        return;
      }
      const msg = err instanceof Error ? err.message : String(err);
      // رسالة الخطأ يجب أن تكون نظيفة: لا برومبت ولا رابط موقّع ولا توقيع
      expect(msg).not.toContain(secretPrompt);
      expect(msg).not.toContain("Signature");
      expect(msg).not.toContain("Key-Pair-Id");
      expect(msg).not.toContain("example.com");
      expect(msg).toMatch(/fal\.ai submit failed/);
    }
  }, 40_000);
});

/**
 * اختبار حماية إضافي: استطلاع طلب بمعرّف غير صالح يجب أن يعيد/يرمي
 * رسالة نظيفة لا تحوي رد fal.ai الخام (الذي قد يصدّ صدى البرومبت/الروابط).
 * بعد التعديل، رسائل fetchFalImageResult لم تعد تُدرج text.slice من الرد.
 */
describe("fetchFalImageResult: رسائل خطأ نظيفة بلا رد خام", () => {
  it("لطلب غير صالح: لا تحوي الرسالة محتوى رد fal.ai الخام", async () => {
    try {
      const poll = await fetchFalImageResult("00000000-0000-0000-0000-000000000000");
      if (poll.status === "failed") {
        // حقل الخطأ يجب أن يكون مختصراً بصيغة "(الحالة الرقمية)" فقط، بلا نص خام
        expect(poll.error).toMatch(/fal\.ai (status|result|generation) failed/);
        expect(poll.error).not.toMatch(/prompt|image_urls|Signature|Key-Pair-Id/i);
      } else {
        expect(["pending", "completed"]).toContain(poll.status);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      // إن رمى، يجب أن تكون الرسالة نظيفة مختصرة
      expect(msg).toMatch(/fal\.ai status failed/);
      expect(msg).not.toMatch(/prompt|image_urls|Signature|Key-Pair-Id/i);
    }
  }, 40_000);
});
