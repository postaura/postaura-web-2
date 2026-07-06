import { describe, it, expect } from "vitest";
import {
  PLATFORM_COMPAT,
  PUBLISH_PLATFORMS,
  getImageSizeFromGenerationPlatform,
  getCompatiblePublishPlatforms,
  isPlatformCompatible,
  isPlatformCompatibleForGeneration,
  suggestedGenerationPlatformsFor,
  POST_FORMATS,
  getAllPostFormats,
  getEnabledPostFormats,
  getDefaultPostFormat,
  hasMultiplePostFormats,
  isMultiImageContentType,
} from "@shared/platformCompat";

describe("platformCompat — استنتاج قياس الصورة من منصة التوليد", () => {
  it("منصات عمودية (9:16) → portrait_16_9", () => {
    for (const id of ["ig_story", "ig_reels", "tiktok", "snapchat"]) {
      expect(getImageSizeFromGenerationPlatform(id)).toBe("portrait_16_9");
    }
  });

  it("تويتر (16:9) → landscape_16_9", () => {
    expect(getImageSizeFromGenerationPlatform("twitter")).toBe("landscape_16_9");
  });

  it("فيسبوك ولينكدإن (1.91) → landscape_16_9", () => {
    expect(getImageSizeFromGenerationPlatform("facebook")).toBe("landscape_16_9");
    expect(getImageSizeFromGenerationPlatform("linkedin")).toBe("landscape_16_9");
  });

  it("انستقرام بوست (4:5) → portrait_4_5", () => {
    expect(getImageSizeFromGenerationPlatform("ig_post")).toBe("portrait_4_5");
  });

  it("معرّف غير معروف أو فارغ → portrait_4_5 (افتراضي آمن)", () => {
    expect(getImageSizeFromGenerationPlatform("unknown_xyz")).toBe("portrait_4_5");
    expect(getImageSizeFromGenerationPlatform(null)).toBe("portrait_4_5");
    expect(getImageSizeFromGenerationPlatform(undefined)).toBe("portrait_4_5");
  });
});

describe("platformCompat — قائمة المنصات المتوافقة لكل قياس", () => {
  it("portrait_16_9 يناسب instagram/tiktok فقط", () => {
    expect(getCompatiblePublishPlatforms("portrait_16_9").sort()).toEqual(
      ["instagram", "tiktok"],
    );
  });

  it("landscape_16_9 يناسب twitter/facebook/linkedin", () => {
    expect(getCompatiblePublishPlatforms("landscape_16_9").sort()).toEqual(
      ["facebook", "linkedin", "twitter"],
    );
  });

  it("portrait_4_5 يناسب instagram/facebook/tiktok", () => {
    expect(getCompatiblePublishPlatforms("portrait_4_5").sort()).toEqual(
      ["facebook", "instagram", "tiktok"],
    );
  });
});

describe("platformCompat — isPlatformCompatible لكل حالة", () => {
  it("عمودي 9:16: tiktok متوافق، twitter غير متوافق", () => {
    expect(isPlatformCompatible("tiktok", "portrait_16_9")).toBe(true);
    expect(isPlatformCompatible("twitter", "portrait_16_9")).toBe(false);
    expect(isPlatformCompatible("facebook", "portrait_16_9")).toBe(false);
  });

  it("أفقي: twitter/facebook/linkedin متوافقة، instagram/tiktok/snapchat لا", () => {
    expect(isPlatformCompatible("twitter", "landscape_16_9")).toBe(true);
    expect(isPlatformCompatible("facebook", "landscape_16_9")).toBe(true);
    expect(isPlatformCompatible("linkedin", "landscape_16_9")).toBe(true);
    expect(isPlatformCompatible("instagram", "landscape_16_9")).toBe(false);
    expect(isPlatformCompatible("tiktok", "landscape_16_9")).toBe(false);
    expect(isPlatformCompatible("snapchat", "landscape_16_9")).toBe(false);
  });

  it("4:5: instagram/facebook/tiktok متوافقة، twitter/snapchat/linkedin لا", () => {
    expect(isPlatformCompatible("instagram", "portrait_4_5")).toBe(true);
    expect(isPlatformCompatible("facebook", "portrait_4_5")).toBe(true);
    expect(isPlatformCompatible("tiktok", "portrait_4_5")).toBe(true);
    expect(isPlatformCompatible("twitter", "portrait_4_5")).toBe(false);
    expect(isPlatformCompatible("snapchat", "portrait_4_5")).toBe(false);
    expect(isPlatformCompatible("linkedin", "portrait_4_5")).toBe(false);
  });

  it("منصة غير معروفة دائماً غير متوافقة", () => {
    expect(isPlatformCompatible("youtube", "portrait_16_9")).toBe(false);
  });
});

describe("platformCompat — isPlatformCompatibleForGeneration (مسار كامل)", () => {
  it("ستوري انستقرام (عمودي): tiktok نعم، twitter لا", () => {
    expect(isPlatformCompatibleForGeneration("tiktok", "ig_story")).toBe(true);
    expect(isPlatformCompatibleForGeneration("twitter", "ig_story")).toBe(false);
  });

  it("تويتر (أفقي): facebook نعم، instagram لا", () => {
    expect(isPlatformCompatibleForGeneration("facebook", "twitter")).toBe(true);
    expect(isPlatformCompatibleForGeneration("instagram", "twitter")).toBe(false);
  });

  it("بوست انستقرام (4:5): instagram نعم، snapchat لا", () => {
    expect(isPlatformCompatibleForGeneration("instagram", "ig_post")).toBe(true);
    expect(isPlatformCompatibleForGeneration("snapchat", "ig_post")).toBe(false);
  });

  it("بوست انستقرام (4:5): tiktok نعم (مدعوم الآن)", () => {
    expect(isPlatformCompatibleForGeneration("tiktok", "ig_post")).toBe(true);
  });
});

describe("platformCompat — suggestedGenerationPlatformsFor", () => {
  it("tiktok يُقترح له منصات توليد عمودية 9:16 و/أو 4:5", () => {
    const suggestions = suggestedGenerationPlatformsFor("tiktok");
    expect(suggestions.length).toBeGreaterThan(0);
    for (const s of suggestions) {
      const size = getImageSizeFromGenerationPlatform(s);
      // تيك توك يقبل 9:16 وكذلك 4:5
      const isPortrait16 = size === "portrait_16_9";
      const isPortrait45 = size === "portrait_4_5";
      expect(isPortrait16 || isPortrait45).toBe(true);
    }
  });

  it("twitter يُقترح له منصات أفقية فقط", () => {
    const suggestions = suggestedGenerationPlatformsFor("twitter");
    expect(suggestions.length).toBeGreaterThan(0);
    for (const s of suggestions) {
      expect(getImageSizeFromGenerationPlatform(s)).toBe("landscape_16_9");
    }
  });
});

describe("platformCompat — سلامة البنية", () => {
  it("كل منصة في الخريطة موجودة ضمن PUBLISH_PLATFORMS", () => {
    for (const size of Object.keys(PLATFORM_COMPAT) as (keyof typeof PLATFORM_COMPAT)[]) {
      for (const p of PLATFORM_COMPAT[size]) {
        expect(PUBLISH_PLATFORMS).toContain(p);
      }
    }
  });

  it("كل منصة نشر متوافقة مع قياس واحد على الأقل", () => {
    for (const p of PUBLISH_PLATFORMS) {
      const sizes = (Object.keys(PLATFORM_COMPAT) as (keyof typeof PLATFORM_COMPAT)[]).filter(
        (size) => PLATFORM_COMPAT[size].includes(p),
      );
      expect(sizes.length).toBeGreaterThan(0);
    }
  });
});

describe("platformCompat — لينكدإن مدعومة", () => {
  it("PUBLISH_PLATFORMS تحوي لينكدإن", () => {
    expect(PUBLISH_PLATFORMS).toContain("linkedin");
  });

  it("لينكدإن متوافقة مع الأفقي فقط (لا العمودي ولا 4:5)", () => {
    expect(isPlatformCompatible("linkedin", "landscape_16_9")).toBe(true);
    expect(isPlatformCompatible("linkedin", "portrait_16_9")).toBe(false);
    expect(isPlatformCompatible("linkedin", "portrait_4_5")).toBe(false);
  });
});

describe("platformCompat — أشكال النشر (POST_FORMATS)", () => {
  it("لكل منصة نشر تعريف أشكال غير فارغ", () => {
    for (const p of PUBLISH_PLATFORMS) {
      expect(POST_FORMATS[p]).toBeDefined();
      expect(POST_FORMATS[p].length).toBeGreaterThan(0);
    }
  });

  it("إنستقرام يدعم منشور + ستوري مفعّلين وريلز قريباً", () => {
    const enabled = getEnabledPostFormats("instagram");
    expect(enabled).toContain("post");
    expect(enabled).toContain("story");
    expect(enabled).not.toContain("reel");
    const reel = getAllPostFormats("instagram").find((o) => o.id === "reel");
    expect(reel?.enabled).toBe(false);
  });

  it("دون نوع محتوى متعدّد الصور: شكل الكاروسيل مخفي لإنستقرام وتيك توك", () => {
    expect(getEnabledPostFormats("instagram")).not.toContain("carousel");
    expect(getEnabledPostFormats("tiktok")).not.toContain("carousel");
    expect(getAllPostFormats("instagram").some((o) => o.id === "carousel")).toBe(false);
  });

  it("للكاروسيل: شكل الكاروسيل يظهر ويصبح الافتراضي لإنستقرام وتيك توك", () => {
    for (const ct of ["carousel"]) {
      expect(getEnabledPostFormats("instagram", ct)).toContain("carousel");
      expect(getEnabledPostFormats("tiktok", ct)).toContain("carousel");
      expect(getDefaultPostFormat("instagram", ct)).toBe("carousel");
      expect(getDefaultPostFormat("tiktok", ct)).toBe("carousel");
    }
  });

  it("isMultiImageContentType: carousel فقط (الترويجي أُزيل)", () => {
    expect(isMultiImageContentType("carousel")).toBe(true);
    expect(isMultiImageContentType("promotional")).toBe(false);
    expect(isMultiImageContentType("single")).toBe(false);
    expect(isMultiImageContentType(null)).toBe(false);
    expect(isMultiImageContentType(undefined)).toBe(false);
  });

  it("تيك توك (دون نوع محدد): منشور فقط مفعّل (كاروسيل يحتاج نوع متعدد الصور)", () => {
    const enabled = getEnabledPostFormats("tiktok");
    expect(enabled).toContain("post");
    expect(enabled).not.toContain("story"); // تيك توك لا يملك ستوري في POST_FORMATS
    const video = getAllPostFormats("tiktok").find((o) => o.id === "video");
    expect(video?.enabled).toBe(false);
  });

  it("تيك توك (كاروسيل): كاروسيل مفعّل بقياس 9:16 وكذلك 4:5", () => {
    expect(getEnabledPostFormats("tiktok", "carousel")).toContain("carousel");
    expect(getEnabledPostFormats("tiktok", "carousel", "portrait_16_9")).toContain("carousel");
    expect(getEnabledPostFormats("tiktok", "carousel", "portrait_4_5")).toContain("carousel");
  });

  it("hasMultiplePostFormats: إنستقرام نعم، تيك توك بدون imageSize لا (منشور واحد فقط)", () => {
    expect(hasMultiplePostFormats("instagram")).toBe(true);
    expect(hasMultiplePostFormats("tiktok")).toBe(false); // منشور واحد فقط بدون نوع محدد
    expect(hasMultiplePostFormats("snapchat")).toBe(false);
    expect(hasMultiplePostFormats("twitter")).toBe(false);
    expect(hasMultiplePostFormats("facebook")).toBe(false);
    expect(hasMultiplePostFormats("linkedin")).toBe(false);
  });

  it("getDefaultPostFormat يعيد أول شكل مفعّل لكل منصة", () => {
    expect(getDefaultPostFormat("instagram")).toBe("post");
    expect(getDefaultPostFormat("tiktok")).toBe("post"); // منشور هو الشكل الوحيد المفعّل بدون نوع محدد
    expect(getDefaultPostFormat("snapchat")).toBeNull();
    expect(getDefaultPostFormat("twitter")).toBe("post");
    expect(getDefaultPostFormat("facebook")).toBe("post");
    expect(getDefaultPostFormat("linkedin")).toBe("post");
  });

  it("منصة غير معروفة: قوائم فارغة وقيم آمنة", () => {
    expect(getAllPostFormats("unknown")).toEqual([]);
    expect(getEnabledPostFormats("unknown")).toEqual([]);
    expect(getDefaultPostFormat("unknown")).toBeNull();
    expect(hasMultiplePostFormats("unknown")).toBe(false);
  });

  it("كل شكل مفعّل ضمن المعرّفات المعروفة", () => {
    const known = new Set(["post", "story", "reel", "video", "carousel"]);
    for (const p of PUBLISH_PLATFORMS) {
      for (const o of POST_FORMATS[p]) {
        expect(known.has(o.id)).toBe(true);
      }
    }
  });
});
