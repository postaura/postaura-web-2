import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

/**
 * اختبارات لوحة التحكم الإدارية:
 * 1) الحماية: غير المسجّل والمستخدم العادي يُمنعان من كل إجراءات admin.
 * 2) الأدمن: يمرّ، ويُمنع من إزالة الإشراف عن نفسه.
 * 3) منطق الكوبون: الكود يتحوّل لأحرف كبيرة، والمكرر يرفض.
 */

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function makeUser(overrides: Partial<AuthenticatedUser> = {}): AuthenticatedUser {
  return {
    id: 1,
    openId: "u-1",
    email: "u1@example.com",
    name: "User One",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
    ...overrides,
  };
}

function makeCtx(user: AuthenticatedUser | null): TrpcContext {
  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => {}, cookie: () => {} } as unknown as TrpcContext["res"],
  };
}

// عزل قاعدة البيانات: نُموّه adminDb و db بالكامل حتى تختبر المنطق لا الاتصال.
vi.mock("./adminDb", () => ({
  logAdminAction: vi.fn(async () => {}),
  listAuditLog: vi.fn(async () => []),
  getOverviewStats: vi.fn(async () => ({ totalUsers: 0 })),
  getTimeseries: vi.fn(async () => []),
  listUsers: vi.fn(async () => []),
  getUserDetail: vi.fn(async () => null),
  findUserByEmail: vi.fn(async () => null),
  setUserRole: vi.fn(async () => {}),
  countAdmins: vi.fn(async () => 2),
  grantExtraImages: vi.fn(async () => {}),
  listPayments: vi.fn(async () => []),
  listRecurring: vi.fn(async () => []),
  listGenerations: vi.fn(async () => []),
  getContentById: vi.fn(async () => null),
  markContentStatus: vi.fn(async () => {}),
  listGalleryItems: vi.fn(async () => []),
  setGalleryVisibility: vi.fn(async () => {}),
  createCoupon: vi.fn(async (c: { code: string }) => ({ id: 1, ...c })),
  listCoupons: vi.fn(async () => []),
  getCouponByCode: vi.fn(async () => null),
  setCouponActive: vi.fn(async () => {}),
  getCouponRedemptions: vi.fn(async () => []),
  recordBroadcast: vi.fn(async () => {}),
  listBroadcasts: vi.fn(async () => []),
  listSocialConnections: vi.fn(async () => []),
  listContactMessages: vi.fn(async () => []),
  markContactRead: vi.fn(async () => {}),
  countUnreadContact: vi.fn(async () => 0),
}));

vi.mock("./db", () => ({
  topupCredit: vi.fn(async () => "15.00"),
  refundCredit: vi.fn(async () => "5.00"),
  setRecurringStatus: vi.fn(async () => {}),
  getUserById: vi.fn(async () => ({ id: 99, role: "user", recurringId: null })),
  getAllSettings: vi.fn(async () => ({ freeLimit: "5", extraImagePrice: "1" })),
  setSetting: vi.fn(async () => {}),
  SETTING_DEFAULTS: { freeLimit: "5", extraImagePrice: "1" },
}));

import * as adminDb from "./adminDb";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("admin access control", () => {
  it("rejects anonymous callers", async () => {
    const caller = appRouter.createCaller(makeCtx(null));
    // adminProcedure يحرس بدور admin، فيرفض المجهول بـ FORBIDDEN (حماية موحّدة).
    await expect(caller.admin.overview()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("rejects normal users", async () => {
    const caller = appRouter.createCaller(makeCtx(makeUser({ role: "user" })));
    await expect(caller.admin.overview()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.admin.listUsers({ limit: 10, offset: 0 })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      caller.admin.grantCredit({ userId: 2, amount: 10 }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("allows admin users", async () => {
    const caller = appRouter.createCaller(makeCtx(makeUser({ role: "admin" })));
    await expect(caller.admin.overview()).resolves.toMatchObject({ totalUsers: 0 });
  });

  it("allows mediator on general (staff) procedures", async () => {
    const caller = appRouter.createCaller(makeCtx(makeUser({ role: "mediator" })));
    await expect(caller.admin.overview()).resolves.toMatchObject({ totalUsers: 0 });
    await expect(caller.admin.listUsers({ limit: 10, offset: 0 })).resolves.toEqual([]);
  });

  it("blocks mediator from financial (admin-only) procedures", async () => {
    const caller = appRouter.createCaller(makeCtx(makeUser({ role: "mediator" })));
    await expect(
      caller.admin.grantCredit({ userId: 2, amount: 10 }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      caller.admin.updateSetting({ key: "freeLimit", value: "5" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.admin.settings()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

describe("admin business logic", () => {
  it("prevents an admin from demoting themselves", async () => {
    const admin = makeUser({ id: 7, role: "admin" });
    const caller = appRouter.createCaller(makeCtx(admin));
    await expect(
      caller.admin.setRole({ userId: 7, role: "user" }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("allows demoting a different user", async () => {
    const admin = makeUser({ id: 7, role: "admin" });
    const caller = appRouter.createCaller(makeCtx(admin));
    await expect(caller.admin.setRole({ userId: 99, role: "user" })).resolves.toEqual({ success: true });
    expect(adminDb.setUserRole).toHaveBeenCalledWith(99, "user");
  });

  it("prevents demoting the last remaining admin", async () => {
    const admin = makeUser({ id: 7, role: "admin" });
    const caller = appRouter.createCaller(makeCtx(admin));
    const db = await import("./db");
    (db.getUserById as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ id: 50, role: "admin", recurringId: null });
    (adminDb.countAdmins as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce(1);
    await expect(
      caller.admin.setRole({ userId: 50, role: "user" }),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("uppercases coupon codes and grants credit", async () => {
    const admin = makeUser({ id: 7, role: "admin" });
    const caller = appRouter.createCaller(makeCtx(admin));
    const coupon = await caller.admin.createCoupon({ code: "welcome-5", creditAmount: 5, maxRedemptions: 0, oncePerUser: true });
    expect(coupon).toMatchObject({ code: "WELCOME-5" });
    expect(adminDb.createCoupon).toHaveBeenCalledWith(
      expect.objectContaining({ code: "WELCOME-5", creditAmount: "5.00" }),
    );
  });

  it("rejects duplicate coupon codes", async () => {
    (adminDb.getCouponByCode as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ id: 1, code: "DUP" });
    const admin = makeUser({ id: 7, role: "admin" });
    const caller = appRouter.createCaller(makeCtx(admin));
    await expect(
      caller.admin.createCoupon({ code: "dup", creditAmount: 5, maxRedemptions: 0, oncePerUser: true }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("grantCredit returns the new balance and logs the action", async () => {
    const admin = makeUser({ id: 7, role: "admin" });
    const caller = appRouter.createCaller(makeCtx(admin));
    const res = await caller.admin.grantCredit({ userId: 42, amount: 10, note: "تعويض" });
    expect(res).toEqual({ success: true, balance: "15.00" });
    expect(adminDb.logAdminAction).toHaveBeenCalled();
  });
});
