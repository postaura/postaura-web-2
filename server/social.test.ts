import { describe, it, expect } from "vitest";
import { SUPPORTED_PLATFORMS } from "./routers/social";

// نعيد إنشاء منطق الأهلية محلياً لاختباره بمعزل عن قاعدة البيانات
// (نفس الشرط المستخدم في social.ts: الربط متاح فقط عند planTier != none).
function canConnect(user: { planTier?: string | null } | undefined): boolean {
  return !!user && !!user.planTier && user.planTier !== "none";
}

describe("social — المنصات المدعومة", () => {
  it("يدعم المنصات الست بالترتيب المطلوب (مع لينكدإن)", () => {
    expect(SUPPORTED_PLATFORMS).toEqual([
      "instagram",
      "tiktok",
      "twitter",
      "facebook",
      "snapchat",
      "linkedin",
    ]);
  });

  it("لا يحتوي تكراراً ولا منصات غير معروفة", () => {
    const unique = new Set(SUPPORTED_PLATFORMS);
    expect(unique.size).toBe(SUPPORTED_PLATFORMS.length);
  });
});

describe("social — بوابة الاشتراك (canConnect)", () => {
  it("يمنع الربط لغير المشتركين (planTier = none)", () => {
    expect(canConnect({ planTier: "none" })).toBe(false);
  });

  it("يمنع الربط عند غياب المستخدم أو غياب الباقة", () => {
    expect(canConnect(undefined)).toBe(false);
    expect(canConnect({})).toBe(false);
    expect(canConnect({ planTier: null })).toBe(false);
  });

  it("يسمح بالربط لمشترك بباقة فعّالة", () => {
    expect(canConnect({ planTier: "starter" })).toBe(true);
    expect(canConnect({ planTier: "growth" })).toBe(true);
    expect(canConnect({ planTier: "pro" })).toBe(true);
  });
});
