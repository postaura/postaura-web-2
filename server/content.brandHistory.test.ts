import { describe, expect, it, vi, beforeEach } from "vitest";
import type { TrpcContext } from "./_core/context";

// نحاكي طبقة db لاختبار فلترة سجل المحتوى بالعلامة النشطة دون قاعدة بيانات حيّة.
const listContents = vi.fn();
const getBusinessByUser = vi.fn();

// نوكّل بقية دوال db المستوردة في content router إلى دوال صامتة (لا تُستدعى في list).
vi.mock("./db", () => ({
  listContents: (...a: unknown[]) => listContents(...a),
  getBusinessByUser: (...a: unknown[]) => getBusinessByUser(...a),
  getContentById: vi.fn(),
  resubmitContentFal: vi.fn(),
  createContent: vi.fn(),
  getContent: vi.fn(),
  deleteContent: vi.fn(),
  getUserByOpenId: vi.fn(),
  incrementFreeUsed: vi.fn(),
  decrementFreeUsed: vi.fn(),
  updateContentResult: vi.fn(),
  updateContentImage: vi.fn(),
  updateContentStatus: vi.fn(),
  chargeCreditForGeneration: vi.fn(),
  ensureQuotaFresh: vi.fn(),
  consumeQuota: vi.fn(),
  refundQuota: vi.fn(),
  getBusinessById: vi.fn(),
  setContentPublic: vi.fn(),
  listProducts: vi.fn(),
  CHARGE_PER_GENERATION: 1,
}));

// نحاكي وحدات أخرى يستوردها content router حتى لا تُحمّل تبعيات ثقيلة.
vi.mock("./_core/llm", () => ({ invokeLLM: vi.fn(), listLLMModels: vi.fn() }));
vi.mock("./falImage", () => ({
  submitFalImage: vi.fn(),
  pollFalImage: vi.fn(),
  generateFalImage: vi.fn(),
}));
vi.mock("./storage", () => ({ storagePut: vi.fn() }));
vi.mock("./_core/notification", () => ({ notifyOwner: vi.fn() }));

import { contentRouter } from "./routers/content";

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

describe("سجل المحتوى يتبع العلامة النشطة", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    listContents.mockResolvedValue({ items: [], nextCursor: null });
  });

  it("list: يمرّر معرّف العلامة النشطة إلى listContents", async () => {
    getBusinessByUser.mockResolvedValue({ id: 20, userId: 1, name: "عصير تايم" });
    const caller = contentRouter.createCaller(authContext());

    await caller.list({});
    expect(listContents).toHaveBeenCalledWith(1, {
      cursor: null,
      limit: undefined,
      businessId: 20,
    });
  });

  it("list: عند اختلاف العلامة النشطة يتغيّر businessId الممرَّر", async () => {
    getBusinessByUser.mockResolvedValue({ id: 10, userId: 1, name: "شركة وك" });
    const caller = contentRouter.createCaller(authContext());

    await caller.list({});
    expect(listContents).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ businessId: 10 }),
    );
  });

  it("list: بلا علامة نشطة يمرّر businessId = null (يعرض الكل/القديم)", async () => {
    getBusinessByUser.mockResolvedValue(undefined);
    const caller = contentRouter.createCaller(authContext());

    await caller.list({});
    expect(listContents).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ businessId: null }),
    );
  });
});
