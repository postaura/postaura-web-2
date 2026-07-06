import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * اختبارات منطق دفع المنشور إلى Zernio (socialDispatch).
 * نعزل الوحدة بـ mock لطبقة db وعميل zernio، ونثبت:
 * - القفل الذرّي يمنع الدفع المزدوج (claim فاشل → خطأ).
 * - بناء targets من الحسابات المربوطة وتجاهل غير المربوط.
 * - النشر الفوري → posted، والمجدول → scheduled.
 * - الفشل يحدّث الحالة failed مع رسالة الخطأ.
 */

// حالة قابلة للضبط لكل اختبار
const state: {
  post: Record<string, unknown> | null;
  connections: Array<Record<string, unknown>>;
  claimResult: boolean;
  createPostImpl: () => Promise<{ _id: string }>;
  statusUpdates: Array<Record<string, unknown>>;
} = {
  post: null,
  connections: [],
  claimResult: true,
  createPostImpl: async () => ({ _id: "zpost_1" }),
  statusUpdates: [],
};

vi.mock("./db", () => ({
  getScheduledPostById: vi.fn(async () => state.post),
  listSocialConnections: vi.fn(async () => state.connections),
  claimScheduledPost: vi.fn(async () => state.claimResult),
  updateScheduledPostStatus: vi.fn(async (_id: number, data: Record<string, unknown>) => {
    state.statusUpdates.push(data);
  }),
}));

vi.mock("./_core/zernio", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./_core/zernio")>();
  return {
    ...actual,
    isZernioConfigured: () => true,
    createPost: vi.fn(() => state.createPostImpl()),
  };
});

import { dispatchPostToZernio, DispatchError } from "./_core/socialDispatch";

function baseConn(platform: string, accountId: string) {
  return { platform, status: "connected", zernioAccountId: accountId };
}

beforeEach(() => {
  state.post = {
    id: 1,
    userId: 10,
    businessId: 5,
    status: "queued",
    postType: "now",
    platforms: JSON.stringify(["instagram", "twitter"]),
    caption: "تجربة",
    imageUrl: "https://s3.test/x.png",
    scheduledAt: null,
    zernioPostId: null,
  };
  state.connections = [baseConn("instagram", "acc_ig"), baseConn("twitter", "acc_x")];
  state.claimResult = true;
  state.createPostImpl = async () => ({ _id: "zpost_1" });
  state.statusUpdates = [];
});

describe("dispatchPostToZernio", () => {
  it("النشر الفوري الناجح يحدّث الحالة إلى posted مع zernioPostId", async () => {
    const id = await dispatchPostToZernio(1);
    expect(id).toBe("zpost_1");
    const last = state.statusUpdates.at(-1)!;
    expect(last.status).toBe("posted");
    expect(last.zernioPostId).toBe("zpost_1");
    expect(last.postedAt).toBeInstanceOf(Date);
  });

  it("المجدول الناجح يبقى scheduled بلا postedAt", async () => {
    state.post!.postType = "scheduled";
    state.post!.scheduledAt = new Date("2030-05-01T12:00:00.000Z");
    const id = await dispatchPostToZernio(1);
    expect(id).toBe("zpost_1");
    const last = state.statusUpdates.at(-1)!;
    expect(last.status).toBe("scheduled");
    expect(last.postedAt).toBeNull();
  });

  it("فشل القفل الذرّي يمنع الدفع (مُعالَج من عملية أخرى)", async () => {
    state.claimResult = false;
    await expect(dispatchPostToZernio(1)).rejects.toBeInstanceOf(DispatchError);
    // لم تُحدَّث أي حالة لأن القفل فشل قبل النداء
    expect(state.statusUpdates.length).toBe(0);
  });

  it("منشور غير موجود يرمي DispatchError", async () => {
    state.post = null;
    await expect(dispatchPostToZernio(1)).rejects.toBeInstanceOf(DispatchError);
  });

  it("منشور posted مسبقاً يعيد معرّفه دون إعادة نشر", async () => {
    state.post!.status = "posted";
    state.post!.zernioPostId = "already";
    const id = await dispatchPostToZernio(1);
    expect(id).toBe("already");
    expect(state.statusUpdates.length).toBe(0);
  });

  it("غياب حسابات مربوطة للمنصات المطلوبة → فشل وتحديث failed", async () => {
    state.connections = []; // لا حسابات
    await expect(dispatchPostToZernio(1)).rejects.toBeTruthy();
    const last = state.statusUpdates.at(-1)!;
    expect(last.status).toBe("failed");
    expect(String(last.errorMessage)).toContain("حسابات مربوطة");
  });

  it("ينشر فقط للمنصات المربوطة ويتجاهل غير المربوط", async () => {
    state.connections = [baseConn("instagram", "acc_ig")]; // twitter غير مربوط
    const id = await dispatchPostToZernio(1);
    expect(id).toBe("zpost_1");
    // نجح لأن instagram مربوط (target واحد على الأقل)
    expect(state.statusUpdates.at(-1)!.status).toBe("posted");
  });

  it("خطأ من Zernio أثناء النشر يحدّث الحالة failed مع الرسالة", async () => {
    state.createPostImpl = async () => {
      throw new Error("Zernio rejected media");
    };
    await expect(dispatchPostToZernio(1)).rejects.toThrow("Zernio rejected media");
    const last = state.statusUpdates.at(-1)!;
    expect(last.status).toBe("failed");
    expect(String(last.errorMessage)).toContain("Zernio rejected media");
  });

  it("منشور بلا صورة يفشل بتحديث failed", async () => {
    state.post!.imageUrl = null;
    await expect(dispatchPostToZernio(1)).rejects.toBeTruthy();
    expect(state.statusUpdates.at(-1)!.status).toBe("failed");
  });
});
