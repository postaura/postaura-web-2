import { describe, it, expect } from "vitest";
import {
  appleSubProductId,
  appleTopupProductId,
  appleExtraImagesProductId,
  parseAppleProductId,
  allAppleProductIds,
  PLANS,
  TOPUP_PACKAGES,
  EXTRA_IMAGE_PACKAGES,
  priceForCycle,
} from "@shared/plans";

describe("Apple IAP — كتالوج معرّفات المنتجات", () => {
  it("يبني معرّف اشتراك بالنمط ai.postaura.sub.<tier>.<cycle>", () => {
    expect(appleSubProductId("pro", "monthly")).toBe("ai.postaura.sub.pro.monthly");
    expect(appleSubProductId("starter", "yearly")).toBe("ai.postaura.sub.starter.yearly");
  });

  it("يبني معرّف تعبئة وصور بالنمط الصحيح", () => {
    expect(appleTopupProductId(10)).toBe("ai.postaura.topup.10");
    expect(appleExtraImagesProductId(25)).toBe("ai.postaura.images.25");
  });

  it("allAppleProductIds يغطّي كل الباقات×الدورات + التعبئة + الصور", () => {
    const ids = allAppleProductIds();
    const expected = PLANS.length * 2 + TOPUP_PACKAGES.length + EXTRA_IMAGE_PACKAGES.length;
    expect(ids.length).toBe(expected);
    // لا تكرار
    expect(new Set(ids).size).toBe(ids.length);
    // عيّنات
    expect(ids).toContain("ai.postaura.sub.advanced.yearly");
    expect(ids).toContain("ai.postaura.topup.100");
    expect(ids).toContain("ai.postaura.images.50");
  });
});

describe("Apple IAP — parseAppleProductId (عكس البناء)", () => {
  it("يفكّ معرّف اشتراك صحيح", () => {
    const intent = parseAppleProductId("ai.postaura.sub.pro.monthly");
    expect(intent).toEqual({ purpose: "subscription", tier: "pro", cycle: "monthly" });
  });

  it("يفكّ معرّف تعبئة وصور", () => {
    expect(parseAppleProductId("ai.postaura.topup.20")).toEqual({ purpose: "topup", amount: 20 });
    expect(parseAppleProductId("ai.postaura.images.100")).toEqual({
      purpose: "extra_images",
      count: 100,
    });
  });

  it("دورة كاملة: كل معرّف يُبنى ثم يُفكّ لنفس النية", () => {
    for (const p of PLANS) {
      for (const cycle of ["monthly", "yearly"] as const) {
        const id = appleSubProductId(p.tier, cycle);
        expect(parseAppleProductId(id)).toEqual({
          purpose: "subscription",
          tier: p.tier,
          cycle,
        });
      }
    }
    for (const a of TOPUP_PACKAGES) {
      expect(parseAppleProductId(appleTopupProductId(a))).toEqual({ purpose: "topup", amount: a });
    }
    for (const c of EXTRA_IMAGE_PACKAGES) {
      expect(parseAppleProductId(appleExtraImagesProductId(c))).toEqual({
        purpose: "extra_images",
        count: c,
      });
    }
  });

  it("يرفض المعرّفات غير المعروفة/المزيّفة (يُرجع null)", () => {
    expect(parseAppleProductId("ai.postaura.sub.nonexistent.monthly")).toBeNull();
    expect(parseAppleProductId("ai.postaura.sub.pro.weekly")).toBeNull();
    expect(parseAppleProductId("ai.postaura.topup.999")).toBeNull();
    expect(parseAppleProductId("ai.postaura.images.7")).toBeNull();
    expect(parseAppleProductId("com.evil.fake.product")).toBeNull();
    expect(parseAppleProductId("ai.postaura.unknown.1")).toBeNull();
    expect(parseAppleProductId("")).toBeNull();
  });

  it("سعر الاشتراك المُحلّل يطابق priceForCycle (تماسك الإيفاء)", () => {
    const intent = parseAppleProductId("ai.postaura.sub.pro.yearly");
    expect(intent?.purpose).toBe("subscription");
    if (intent?.purpose === "subscription") {
      expect(priceForCycle(intent.tier, intent.cycle)).toBe(priceForCycle("pro", "yearly"));
    }
  });
});
