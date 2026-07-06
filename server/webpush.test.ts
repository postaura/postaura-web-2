import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * اختبارات مساعد Web Push.
 * نتحقق من السلوك الآمن دون اشتراكات (لا انهيار، يعيد 0)،
 * ومن أن الحمولة تُمرَّر بشكل صحيح عند وجود اشتراك.
 */

// محاكاة مكتبة web-push وطبقة db قبل استيراد المساعد.
// hoisted mocks: vi.hoisted يضمن إنشاء الـspies قبل رفع vi.mock.
const { sendNotification, setVapidDetails } = vi.hoisted(() => ({
  sendNotification: vi.fn(),
  setVapidDetails: vi.fn(),
}));
const { listPushSubscriptionsForUser, deletePushSubscription } = vi.hoisted(() => ({
  listPushSubscriptionsForUser: vi.fn(),
  deletePushSubscription: vi.fn(),
}));

// web-push يستخدم module.exports (CJS) فيحلّ default إلى الكائن نفسه.
vi.mock("web-push", () => {
  const mod = { setVapidDetails, sendNotification };
  return { default: mod, ...mod };
});

// المساعد في server/_core يستورد "../db" أي server/db — نموك بالمسار المطلق للوحدة.
vi.mock("./db", () => ({
  listPushSubscriptionsForUser,
  deletePushSubscription,
}));

import { sendPushToUser } from "./_core/webpush";

beforeEach(() => {
  vi.clearAllMocks();
  process.env.VAPID_PUBLIC_KEY = "test-public-key";
  process.env.VAPID_PRIVATE_KEY = "test-private-key";
});

describe("sendPushToUser", () => {
  it("يعيد 0 عند عدم وجود اشتراكات للمستخدم", async () => {
    listPushSubscriptionsForUser.mockResolvedValue([]);
    const delivered = await sendPushToUser(1, { title: "ت", body: "ب" });
    expect(delivered).toBe(0);
    expect(sendNotification).not.toHaveBeenCalled();
  });

  it("يرسل الإشعار لكل أجهزة المستخدم ويعيد عددها", async () => {
    listPushSubscriptionsForUser.mockResolvedValue([
      { id: 1, endpoint: "https://push/1", p256dh: "k1", auth: "a1" },
      { id: 2, endpoint: "https://push/2", p256dh: "k2", auth: "a2" },
    ]);
    sendNotification.mockResolvedValue({});
    const delivered = await sendPushToUser(7, {
      title: "تصميمك جاهز",
      body: "اكتمل التوليد",
      url: "/app/studio",
      tag: "design-7",
    });
    expect(delivered).toBe(2);
    expect(sendNotification).toHaveBeenCalledTimes(2);
    // التأكد أن الحمولة JSON صحيحة وتحوي العنوان.
    const [, payloadStr] = sendNotification.mock.calls[0];
    const payload = JSON.parse(payloadStr as string);
    expect(payload.title).toBe("تصميمك جاهز");
    expect(payload.url).toBe("/app/studio");
  });

  it("يحذف الاشتراك المنتهي (410) ولا يحتسبه ضمن الموصَّل", async () => {
    listPushSubscriptionsForUser.mockResolvedValue([
      { id: 1, endpoint: "https://push/expired", p256dh: "k1", auth: "a1" },
    ]);
    sendNotification.mockRejectedValue({ statusCode: 410 });
    const delivered = await sendPushToUser(3, { title: "ت", body: "ب" });
    expect(delivered).toBe(0);
    expect(deletePushSubscription).toHaveBeenCalledWith("https://push/expired");
  });

  it("لا يحذف الاشتراك عند خطأ مؤقت (500)", async () => {
    listPushSubscriptionsForUser.mockResolvedValue([
      { id: 1, endpoint: "https://push/temp", p256dh: "k1", auth: "a1" },
    ]);
    sendNotification.mockRejectedValue({ statusCode: 500 });
    const delivered = await sendPushToUser(3, { title: "ت", body: "ب" });
    expect(delivered).toBe(0);
    expect(deletePushSubscription).not.toHaveBeenCalled();
  });
});
