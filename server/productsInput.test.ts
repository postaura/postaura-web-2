import { describe, it, expect } from "vitest";
import { z } from "zod";

// نفس مخطط الإدخال المستخدم في server/routers/products.ts (مُعاد هنا للتحقق المعزول).
// ملاحظة: مفهوم "النوع" (kind: منتج/خدمة) أُزيل نهائياً من الكتالوج — الكتالوج للمنتجات فقط.
const productInput = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(5000).optional().nullable(),
  imageUrl: z.string().max(2000).optional().nullable(),
  imageKey: z.string().max(512).optional().nullable(),
});

describe("مخطط إدخال المنتجات (productInput)", () => {
  it("يقبل عنصراً صحيحاً بالحد الأدنى (الاسم فقط)", () => {
    const r = productInput.safeParse({ name: "مكواة بخار" });
    expect(r.success).toBe(true);
  });

  it("يقبل عنصراً كاملاً (اسم + وصف + صورة)", () => {
    const r = productInput.safeParse({
      name: "خلاط كهربائي",
      description: "خلاط 600 واط بثلاث سرعات",
      imageUrl: "/manus-storage/abc.png",
      imageKey: "u1-products/abc.png",
    });
    expect(r.success).toBe(true);
  });

  it("يرفض الاسم الفارغ", () => {
    const r = productInput.safeParse({ name: "" });
    expect(r.success).toBe(false);
  });

  it("يرفض الاسم الأطول من 255 حرفاً", () => {
    const r = productInput.safeParse({ name: "م".repeat(256) });
    expect(r.success).toBe(false);
  });

  it("يتجاهل حقل kind إن وُرد (لم يعد جزءاً من المخطط)", () => {
    const r = productInput.safeParse({ name: "منتج", kind: "service" } as unknown as { name: string });
    expect(r.success).toBe(true);
    // التأكد أن المخطط لا يُخرج حقل kind إطلاقاً
    if (r.success) expect("kind" in r.data).toBe(false);
  });

  it("يقبل description = null (إزالة الوصف)", () => {
    const r = productInput.safeParse({ name: "منتج", description: null });
    expect(r.success).toBe(true);
  });

  it("يرفض الوصف الأطول من 5000 حرف", () => {
    const r = productInput.safeParse({ name: "منتج", description: "أ".repeat(5001) });
    expect(r.success).toBe(false);
  });
});
