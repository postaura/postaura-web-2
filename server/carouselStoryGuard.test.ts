import { describe, it, expect } from "vitest";
import {
  normalizeGenerationPlatform,
  getImageSizeFromGenerationPlatform,
} from "../shared/platformCompat";

/**
 * قاعدة: انستقرام لا يقبل الكاروسيل بقياس الستوري.
 * عند (نوع = carousel ومنصة = ig_story) يجب التحويل تلقائياً إلى ig_post،
 * مما يجعل قياس الصورة مربّعاً (square_hd) بدل العمودي (portrait_16_9).
 */
describe("قاعدة منع الكاروسيل بقياس ستوري انستقرام", () => {
  it("يحوّل ig_story إلى ig_post عند نوع carousel", () => {
    expect(normalizeGenerationPlatform("carousel", "ig_story")).toBe("ig_post");
  });

  it("لا يمسّ ig_story مع الأنواع الأخرى (snap وغيره)", () => {
    expect(normalizeGenerationPlatform("snap", "ig_story")).toBe("ig_story");
    expect(normalizeGenerationPlatform("testimonial", "ig_story")).toBe("ig_story");
    expect(normalizeGenerationPlatform(null, "ig_story")).toBe("ig_story");
  });

  it("لا يمسّ تيك توك مع الكاروسيل (قياسه صحيح للكاروسيل)", () => {
    expect(normalizeGenerationPlatform("carousel", "tiktok")).toBe("tiktok");
  });

  it("لا يمسّ بقية المنصات مع الكاروسيل", () => {
    for (const p of ["ig_post", "facebook", "twitter", "linkedin", "snapchat", "ig_reels"]) {
      expect(normalizeGenerationPlatform("carousel", p)).toBe(p);
    }
  });

  it("القياس الناتج بعد التطبيع عمودي (portrait_4_5) لكاروسيل انستقرام", () => {
    const normalized = normalizeGenerationPlatform("carousel", "ig_story");
    expect(getImageSizeFromGenerationPlatform(normalized)).toBe("portrait_4_5");
  });

  it("قياس الكاروسيل على تيك توك يبقى عمودياً (portrait_16_9)", () => {
    const normalized = normalizeGenerationPlatform("carousel", "tiktok");
    expect(getImageSizeFromGenerationPlatform(normalized)).toBe("portrait_16_9");
  });
});
