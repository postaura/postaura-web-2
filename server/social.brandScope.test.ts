import { describe, expect, it, vi, beforeEach } from "vitest";
import type { TrpcContext } from "./_core/context";

// نحاكي طبقة db لاختبار عزل ربط/نشر وسائل التواصل لكل علامة.
const getUserByOpenId = vi.fn();
const listSocialConnections = vi.fn();
const upsertSocialConnection = vi.fn();
const removeSocialConnection = vi.fn();
const setNotifyOnComplete = vi.fn();
const getContent = vi.fn();
const createScheduledPost = vi.fn();
const listScheduledPosts = vi.fn();
const getBusinessByUser = vi.fn();
const setBusinessZernioProfile = vi.fn();
const updateScheduledPostStatus = vi.fn();
const getScheduledPostById = vi.fn();

vi.mock("./db", () => ({
  getUserByOpenId: (...a: unknown[]) => getUserByOpenId(...a),
  listSocialConnections: (...a: unknown[]) => listSocialConnections(...a),
  upsertSocialConnection: (...a: unknown[]) => upsertSocialConnection(...a),
  removeSocialConnection: (...a: unknown[]) => removeSocialConnection(...a),
  setNotifyOnComplete: (...a: unknown[]) => setNotifyOnComplete(...a),
  getContent: (...a: unknown[]) => getContent(...a),
  createScheduledPost: (...a: unknown[]) => createScheduledPost(...a),
  listScheduledPosts: (...a: unknown[]) => listScheduledPosts(...a),
  getBusinessByUser: (...a: unknown[]) => getBusinessByUser(...a),
  setBusinessZernioProfile: (...a: unknown[]) => setBusinessZernioProfile(...a),
  updateScheduledPostStatus: (...a: unknown[]) => updateScheduledPostStatus(...a),
  getScheduledPostById: (...a: unknown[]) => getScheduledPostById(...a),
  isMonthlySubscriber: (u: { planTier?: string | null } | undefined) =>
    !!u && !!u.planTier && u.planTier !== "none",
}));

// نعزل عميل Zernio حتى لا يجري نداءً شبكياً حقيقياً.
const ensureProfile = vi.fn(async () => ({ profileId: "prof_xyz", replaced: false }));
const getConnectAuthUrl = vi.fn(
  async (a: { platform: string }) =>
    `https://instagram.com/oauth/authorize?platform=${a.platform}`,
);
vi.mock("./_core/zernio", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./_core/zernio")>();
  return {
    ...actual,
    isZernioConfigured: () => true,
    ensureProfile: (...a: unknown[]) => ensureProfile(...a),
    getConnectAuthUrl: (...a: unknown[]) => getConnectAuthUrl(...(a as [{ platform: string }])),
  };
});

// نعزل منطق الدفع (يُختبَر مستقلاً في socialDispatch.test.ts).
vi.mock("./_core/socialDispatch", () => ({
  dispatchPostToZernio: vi.fn(async () => "zpost_1"),
}));

import { socialRouter } from "./routers/social";

function authContext(): TrpcContext {
  return {
    user: {
      id: 1,
      openId: "u-1",
      email: "u@example.com",
      name: "User",
      loginMethod: "manus",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  } as TrpcContext;
}

const subscriber = { id: 1, planTier: "starter" };
const ORIGIN = "https://postaura.ai";

describe("ربط وسائل التواصل معزول لكل علامة", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getUserByOpenId.mockResolvedValue(subscriber);
    listSocialConnections.mockResolvedValue([]);
    listScheduledPosts.mockResolvedValue([]);
    ensureProfile.mockResolvedValue({ profileId: "prof_xyz", replaced: false });
    getConnectAuthUrl.mockResolvedValue(
      "https://instagram.com/oauth/authorize?platform=instagram",
    );
  });

  it("list: يجلب ربط العلامة النشطة فقط (businessId الصحيح)", async () => {
    getBusinessByUser.mockResolvedValue({ id: 20, userId: 1, name: "عصير تايم" });
    const caller = socialRouter.createCaller(authContext());

    await caller.list();
    expect(listSocialConnections).toHaveBeenCalledWith(1, 20);
  });

  it("list: عند تبديل العلامة يتغيّر نطاق الربط", async () => {
    getBusinessByUser.mockResolvedValue({ id: 10, userId: 1, name: "شركة وك" });
    const caller = socialRouter.createCaller(authContext());

    await caller.list();
    expect(listSocialConnections).toHaveBeenCalledWith(1, 10);
  });

  it("connect: يربط المنصة بالعلامة النشطة (pending) ويعيد authUrl", async () => {
    // العلامة دون profile قائم → يُنشأ ويُحفَظ.
    getBusinessByUser.mockResolvedValue({ id: 20, userId: 1, name: "علامة", zernioProfileId: null });
    const caller = socialRouter.createCaller(authContext());

    const res = await caller.connect({ platform: "instagram", origin: ORIGIN });
    // الرابط العائد هو رابط OAuth الحقيقي المُجلَب من Zernio
    expect(res.authUrl).toContain("instagram.com/oauth/authorize");
    // تمّ جلب الرابط بـ callbackUrl الصحيح ومعرّف الملف
    expect(getConnectAuthUrl).toHaveBeenCalledWith({
      platform: "instagram",
      profileId: "prof_xyz",
      callbackUrl: `${ORIGIN}/app/social?oauth=1&platform=instagram`,
    });
    // حُفظ معرّف الملف الجديد
    expect(setBusinessZernioProfile).toHaveBeenCalledWith(1, 20, "prof_xyz");
    // سُجّل الربط بحالة pending للعلامة النشطة مع معرّف الملف
    expect(upsertSocialConnection).toHaveBeenCalledWith(1, "instagram", {
      status: "pending",
      businessId: 20,
      laterProfileId: "prof_xyz",
    });
  });

  it("connect: لا يعيد حفظ الملف إن كان موجوداً مسبقاً", async () => {
    getBusinessByUser.mockResolvedValue({ id: 20, userId: 1, name: "علامة", zernioProfileId: "prof_xyz" });
    ensureProfile.mockResolvedValue({ profileId: "prof_xyz", replaced: false });
    const caller = socialRouter.createCaller(authContext());

    await caller.connect({ platform: "tiktok", origin: ORIGIN });
    expect(setBusinessZernioProfile).not.toHaveBeenCalled();
  });

  it("disconnect: يفك ربط منصة العلامة النشطة فقط", async () => {
    getBusinessByUser.mockResolvedValue({ id: 10, userId: 1 });
    const caller = socialRouter.createCaller(authContext());

    await caller.disconnect({ platform: "instagram" });
    expect(removeSocialConnection).toHaveBeenCalledWith(1, "instagram", 10);
  });

  it("listPosts: يجلب منشورات العلامة النشطة فقط", async () => {
    getBusinessByUser.mockResolvedValue({ id: 20, userId: 1 });
    const caller = socialRouter.createCaller(authContext());

    await caller.listPosts();
    expect(listScheduledPosts).toHaveBeenCalledWith(1, 20);
  });

  it("listPosts: يفلتر بتصميم محدّد عند تمرير contentId", async () => {
    getBusinessByUser.mockResolvedValue({ id: 20, userId: 1 });
    listScheduledPosts.mockResolvedValue([
      { id: 1, contentId: 100, status: "posted" },
      { id: 2, contentId: 200, status: "queued" },
    ]);
    const caller = socialRouter.createCaller(authContext());

    const res = await caller.listPosts({ contentId: 100 });
    expect(res).toHaveLength(1);
    expect(res[0].contentId).toBe(100);
  });

  it("connect: يرفض غير المشترك بـ FORBIDDEN دون ربط", async () => {
    getUserByOpenId.mockResolvedValue({ id: 1, planTier: "none" });
    getBusinessByUser.mockResolvedValue({ id: 20, userId: 1 });
    const caller = socialRouter.createCaller(authContext());

    await expect(
      caller.connect({ platform: "instagram", origin: ORIGIN }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(upsertSocialConnection).not.toHaveBeenCalled();
  });

  it("retryPost: يرفض غير المشترك بـ FORBIDDEN", async () => {
    getUserByOpenId.mockResolvedValue({ id: 1, planTier: "none" });
    const caller = socialRouter.createCaller(authContext());

    await expect(caller.retryPost({ postId: 1 })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("retryPost: يعيد الحالة queued ثم يدفع المنشور المملوك", async () => {
    getScheduledPostById.mockResolvedValue({ id: 7, userId: 1, status: "failed" });
    const caller = socialRouter.createCaller(authContext());

    const res = await caller.retryPost({ postId: 7 });
    expect(getScheduledPostById).toHaveBeenCalledWith(7, 1);
    expect(updateScheduledPostStatus).toHaveBeenCalledWith(7, { status: "queued", errorMessage: null });
    expect(res.dispatched).toBe(true);
  });
});
