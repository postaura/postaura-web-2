import { describe, expect, it } from "vitest";
import {
  parseSlides,
  isMultiImageType,
  coverImage,
} from "../client/src/lib/galleryDisplay";

describe("منطق عرض المعرض متعدد الصور (galleryDisplay)", () => {
  describe("isMultiImageType", () => {
    it("الكاروسيل نوع متعدد الصور", () => {
      expect(isMultiImageType("carousel")).toBe(true);
    });

    it("بقية الأنواع صورة مفردة (والترويجي أُزيل)", () => {
      expect(isMultiImageType("snap")).toBe(false);
      expect(isMultiImageType("offer")).toBe(false);
      expect(isMultiImageType("testimonial")).toBe(false);
      expect(isMultiImageType("promotional")).toBe(false);
    });
  });

  describe("parseSlides", () => {
    it("يحلّل JSON صالح ويرتّب حسب index", () => {
      const raw = JSON.stringify([
        { index: 2, status: "done", url: "c.png" },
        { index: 0, status: "done", url: "a.png" },
        { index: 1, status: "done", url: "b.png" },
      ]);
      const slides = parseSlides(raw);
      expect(slides.map((s) => s.url)).toEqual(["a.png", "b.png", "c.png"]);
    });

    it("يُرجع مصفوفة فارغة لقيم غير صالحة", () => {
      expect(parseSlides(null)).toEqual([]);
      expect(parseSlides(undefined)).toEqual([]);
      expect(parseSlides("ليس JSON")).toEqual([]);
      expect(parseSlides("{}")).toEqual([]);
    });
  });

  describe("coverImage", () => {
    it("الكاروسيل: يأخذ أول شريحة لها رابط من carouselSlides (وليس resultImageUrl)", () => {
      const carousel = {
        type: "carousel",
        resultImageUrl: "fallback.png",
        carouselSlides: JSON.stringify([
          { index: 0, status: "done", url: "slide1.png" },
          { index: 1, status: "done", url: "slide2.png" },
          { index: 2, status: "done", url: "slide3.png" },
        ]),
      };
      expect(coverImage(carousel)).toBe("slide1.png");
    });

    it("الكاروسيل: يتخطّى الشرائح بلا رابط ويأخذ أول رابط متاح", () => {
      const carousel = {
        type: "carousel",
        resultImageUrl: null,
        carouselSlides: JSON.stringify([
          { index: 0, status: "pending", url: null },
          { index: 1, status: "done", url: "slide2.png" },
        ]),
      };
      expect(coverImage(carousel)).toBe("slide2.png");
    });

    it("صورة مفردة: تأخذ resultImageUrl مباشرة", () => {
      const snap = { type: "snap", resultImageUrl: "single.png", carouselSlides: null };
      expect(coverImage(snap)).toBe("single.png");
    });

    it("الكاروسيل بلا شرائح وبلا صورة احتياطية → null", () => {
      const carousel = { type: "carousel", resultImageUrl: null, carouselSlides: null };
      expect(coverImage(carousel)).toBeNull();
    });
  });
});
