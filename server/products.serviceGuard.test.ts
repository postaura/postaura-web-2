import { describe, expect, it, vi, beforeEach } from "vitest";
import { TRPCError } from "@trpc/server";
import type { TrpcContext } from "./_core/context";

// نحاكي طبقة db لاختبار حارس الكتالوج (منع علامات الخدمة) دون قاعدة بيانات حيّة.
const listProducts = vi.fn();
const getProductById = vi.fn();
const createProduct = vi.fn();
const updateProduct = vi.fn();
const deleteProduct = vi.fn();
const getBusinessById = vi.fn();
const getBusinessByUser = vi.fn();
const setBusinessContactDefaults = vi.fn();

vi.mock("./db", () => ({
  listProducts: (...a: unknown[]) => listProducts(...a),
  getProductById: (...a: unknown[]) => getProductById(...a),
  createProduct: (...a: unknown[]) => createProduct(...a),
  updateProduct: (...a: unknown[]) => updateProduct(...a),
  deleteProduct: (...a: unknown[]) => deleteProduct(...a),
  getBusinessById: (...a: unknown[]) => getBusinessById(...a),
  getBusinessByUser: (...a: unknown[]) => getBusinessByUser(...a),
  setBusinessContactDefaults: (...a: unknown[]) => setBusinessContactDefaults(...a),
}));

import { productsRouter } from "./routers/products";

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

const serviceBrand = { id: 10, userId: 1, heroType: "service", name: "عيادة" };
const productBrand = { id: 20, userId: 1, heroType: "product", name: "عصير تايم" };

describe("حارس الكتالوج: علامات الخدمة لا كتالوج لها", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("list: يُرجع قائمة فارغة لعلامة من نوع خدمة دون استدعاء listProducts", async () => {
    getBusinessById.mockResolvedValue(serviceBrand);
    const caller = productsRouter.createCaller(authContext());

    const res = await caller.list({ brandId: 10 });
    expect(res).toEqual([]);
    expect(listProducts).not.toHaveBeenCalled();
  });

  it("list: يُرجع عناصر العلامة من نوع منتج بشكل طبيعي", async () => {
    getBusinessById.mockResolvedValue(productBrand);
    listProducts.mockResolvedValue([{ id: 1, name: "عصير برتقال" }]);
    const caller = productsRouter.createCaller(authContext());

    const res = await caller.list({ brandId: 20 });
    expect(res).toHaveLength(1);
    expect(listProducts).toHaveBeenCalledWith(1, 20);
  });

  it("create: يرفض الإنشاء لعلامة خدمة بـ FORBIDDEN دون استدعاء createProduct", async () => {
    getBusinessById.mockResolvedValue(serviceBrand);
    const caller = productsRouter.createCaller(authContext());

    await expect(
      caller.create({ brandId: 10, name: "عنصر" } as never),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(createProduct).not.toHaveBeenCalled();
  });

  it("create: يسمح بالإنشاء لعلامة منتج", async () => {
    getBusinessById.mockResolvedValue(productBrand);
    listProducts.mockResolvedValue([]);
    createProduct.mockResolvedValue({ id: 99, name: "عصير برتقال" });
    const caller = productsRouter.createCaller(authContext());

    const res = await caller.create({ brandId: 20, name: "عصير برتقال" } as never);
    expect(res).toMatchObject({ id: 99 });
    expect(createProduct).toHaveBeenCalledTimes(1);
  });

  it("create: رسالة الرفض ترشد لتغيير نوع العلامة من الإعدادات", async () => {
    getBusinessById.mockResolvedValue(serviceBrand);
    const caller = productsRouter.createCaller(authContext());

    try {
      await caller.create({ brandId: 10, name: "عنصر" } as never);
      throw new Error("should have thrown");
    } catch (e) {
      expect(e).toBeInstanceOf(TRPCError);
      expect((e as TRPCError).message).toContain("علامات المنتجات");
    }
  });
});
