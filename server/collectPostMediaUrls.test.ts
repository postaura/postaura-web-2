import { describe, it, expect } from "vitest";
import { collectPostMediaUrls, type CarouselSlide } from "./db";

/** بناء شريحة كاروسيل تجريبية. */
function slide(index: number, url: string | null, role: CarouselSlide["role"] = "core"): CarouselSlide {
  return {
    index,
    role,
    prompt: "p",
    status: url ? "done" : "pending",
    url,
    key: url ? `k${index}` : null,
  };
}

describe("collectPostMediaUrls", () => {
  it("الكاروسيل: يُرجع كل الشرائح الثلاث بالترتيب", () => {
    const slides = [
      slide(2, "https://s/c.png", "cta"),
      slide(0, "https://s/a.png", "hook"),
      slide(1, "https://s/b.png", "core"),
    ];
    const urls = collectPostMediaUrls({
      type: "carousel",
      resultImageUrl: "https://s/a.png",
      carouselSlides: JSON.stringify(slides),
    });
    expect(urls).toEqual([
      "https://s/a.png",
      "https://s/b.png",
      "https://s/c.png",
    ]);
  });

  it("يتجاهل الشرائح غير المكتملة (بلا url) ويُبقي الترتيب", () => {
    const slides = [
      slide(0, "https://s/a.png"),
      slide(1, null),
      slide(2, "https://s/c.png"),
    ];
    const urls = collectPostMediaUrls({
      type: "carousel",
      resultImageUrl: "https://s/a.png",
      carouselSlides: JSON.stringify(slides),
    });
    expect(urls).toEqual(["https://s/a.png", "https://s/c.png"]);
  });

  it("النوع المفرد: يُرجع صورة واحدة فقط (resultImageUrl) حتى لو وُجدت شرائح", () => {
    const urls = collectPostMediaUrls({
      type: "single",
      resultImageUrl: "https://s/single.png",
      carouselSlides: JSON.stringify([slide(0, "https://s/ignored.png")]),
    });
    expect(urls).toEqual(["https://s/single.png"]);
  });

  it("كاروسيل بلا شرائح مكتملة: يرجع لـ resultImageUrl (أمان خلفي)", () => {
    const urls = collectPostMediaUrls({
      type: "carousel",
      resultImageUrl: "https://s/cover.png",
      carouselSlides: JSON.stringify([slide(0, null), slide(1, null)]),
    });
    expect(urls).toEqual(["https://s/cover.png"]);
  });

  it("يزيل الروابط المكررة مع الحفاظ على الترتيب", () => {
    const slides = [
      slide(0, "https://s/dup.png"),
      slide(1, "https://s/dup.png"),
      slide(2, "https://s/uniq.png"),
    ];
    const urls = collectPostMediaUrls({
      type: "carousel",
      resultImageUrl: null,
      carouselSlides: JSON.stringify(slides),
    });
    expect(urls).toEqual(["https://s/dup.png", "https://s/uniq.png"]);
  });

  it("لا صورة إطلاقاً: يُرجع مصفوفة فارغة", () => {
    const urls = collectPostMediaUrls({
      type: "single",
      resultImageUrl: null,
      carouselSlides: null,
    });
    expect(urls).toEqual([]);
  });

  it("carouselSlides تالف (JSON غير صالح): لا ينهار ويرجع لـ resultImageUrl", () => {
    const urls = collectPostMediaUrls({
      type: "carousel",
      resultImageUrl: "https://s/cover.png",
      carouselSlides: "{not-json",
    });
    expect(urls).toEqual(["https://s/cover.png"]);
  });
});
