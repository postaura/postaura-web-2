import { describe, expect, it, vi, beforeEach } from "vitest";
import type { TrpcContext } from "./_core/context";

// نحاكي طبقة db بالكامل حتى نختبر راوتر المعرض دون قاعدة بيانات حيّة.
const listPublicContents = vi.fn();
const getPublicContent = vi.fn();
const incrementContentViews = vi.fn();

vi.mock("./db", () => ({
  listPublicContents: (...args: unknown[]) => listPublicContents(...args),
  getPublicContent: (...args: unknown[]) => getPublicContent(...args),
  incrementContentViews: (...args: unknown[]) => incrementContentViews(...args),
}));

// نستورد بعد التهيئة كي يلتقط الـ mock.
import { galleryRouter } from "./routers/gallery";

// سياق زائر (بلا تسجيل دخول) — المعرض عامّ تماماً.
function guestContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  } as TrpcContext;
}

const sampleItem = {
  id: 7,
  idea: "إطلاق عطر فاخر",
  type: "snap",
  mode: "inqilab",
  platform: "ig_post",
  bizField: "عطور",
  bizHeroType: "منتج",
  bizTone: "فاخرة وراقية",
  resultImageUrl: "https://example.com/a.png",
  carouselSlides: null,
  slideCount: 0,
  showCreator: 1,
  creatorName: "متجر العود",
  views: 12,
  publishedAt: new Date(),
};

describe("راوتر المعرض العام (gallery) — وصول الزوار", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("list: يُرجع التصاميم المنشورة لأي زائر (بلا تسجيل دخول)", async () => {
    listPublicContents.mockResolvedValue([sampleItem]);
    const caller = galleryRouter.createCaller(guestContext());

    const res = await caller.list({});
    expect(res.items).toHaveLength(1);
    expect(res.items[0]?.id).toBe(7);
    // لا تُرجع بيانات حسّاسة كمعرّف المالك أو الأمر النهائي
    expect(res.items[0]).not.toHaveProperty("userId");
    expect(res.items[0]).not.toHaveProperty("prompt");
  });

  it("list: يمرّر الفلاتر (mode/type/platform) والمؤشر إلى طبقة db", async () => {
    listPublicContents.mockResolvedValue([]);
    const caller = galleryRouter.createCaller(guestContext());

    await caller.list({ mode: "dawaran", type: "carousel", platform: "tiktok" });
    // يطلب الراوتر (limit+1) لمعرفة وجود المزيد (الافتراضي 24 → 25)
    expect(listPublicContents).toHaveBeenCalledWith({
      mode: "dawaran",
      type: "carousel",
      platform: "tiktok",
      cursor: null,
      limit: 25,
    });
  });

  it("list: التحميل التدريجي — nextCursor عند وجود المزيد", async () => {
    // limit=2 تعني أن الراوتر يطلب 3؛ نرجع 3 لإثبات hasMore
    const rows = [
      { ...sampleItem, id: 30 },
      { ...sampleItem, id: 20 },
      { ...sampleItem, id: 10 },
    ];
    listPublicContents.mockResolvedValue(rows);
    const caller = galleryRouter.createCaller(guestContext());

    const res = await caller.list({ limit: 2 });
    expect(res.items).toHaveLength(2);
    expect(res.items.map((r) => r.id)).toEqual([30, 20]);
    // nextCursor = معرّف آخر عنصر معروض
    expect(res.nextCursor).toBe(20);
  });

  it("list: nextCursor = null عند انتهاء النتائج", async () => {
    // أرجعنا عنصرين فقط وlimit=2 → لا مزيد
    listPublicContents.mockResolvedValue([
      { ...sampleItem, id: 30 },
      { ...sampleItem, id: 20 },
    ]);
    const caller = galleryRouter.createCaller(guestContext());

    const res = await caller.list({ limit: 2 });
    expect(res.items).toHaveLength(2);
    expect(res.nextCursor).toBeNull();
  });

  it("list: يمرّر cursor الوارد إلى طبقة db لجلب الصفحة التالية", async () => {
    listPublicContents.mockResolvedValue([]);
    const caller = galleryRouter.createCaller(guestContext());

    await caller.list({ cursor: 100, limit: 10 });
    expect(listPublicContents).toHaveBeenCalledWith({
      mode: undefined,
      type: undefined,
      platform: undefined,
      cursor: 100,
      limit: 11,
    });
  });

  it("item: يُرجع الوصفة الكاملة (النمط/النوع/النبرة/الفكرة + نوع/مجال النشاط)", async () => {
    getPublicContent.mockResolvedValue(sampleItem);
    const caller = galleryRouter.createCaller(guestContext());

    const item = await caller.item({ id: 7 });
    expect(item?.mode).toBe("inqilab");
    expect(item?.type).toBe("snap");
    expect(item?.bizTone).toBe("فاخرة وراقية");
    expect(item?.bizField).toBe("عطور");
    expect(item?.bizHeroType).toBe("منتج");
    expect(item?.idea).toBe("إطلاق عطر فاخر");
  });

  it("item: يُرجع null عندما لا يوجد تصميم منشور بهذا المعرّف", async () => {
    getPublicContent.mockResolvedValue(undefined);
    const caller = galleryRouter.createCaller(guestContext());

    const item = await caller.item({ id: 999 });
    expect(item).toBeNull();
  });

  it("view: يزيد عدّاد المشاهدات عبر طبقة db ويُرجع success", async () => {
    incrementContentViews.mockResolvedValue(undefined);
    const caller = galleryRouter.createCaller(guestContext());

    const res = await caller.view({ id: 7 });
    expect(res).toEqual({ success: true });
    expect(incrementContentViews).toHaveBeenCalledWith(7);
  });
});
