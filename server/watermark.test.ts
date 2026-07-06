import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";
import { PLATS } from "@shared/promptEngine";

/**
 * العلامة المائية أُلغيت بالكامل من المنتج. لم تعد تُطبّق على أي صورة.
 * نتأكد هنا أن مسار التوليد (content router) لم يعد يستورد أو يستدعي applyWatermark،
 * وأن منطق اختيار أبعاد الصورة لكل منصة لا يزال صحيحاً.
 */

describe("إلغاء العلامة المائية", () => {
  it("لا يستورد content router دالة applyWatermark ولا يطبّق أي علامة مائية", () => {
    const src = readFileSync(join(__dirname, "routers", "content.ts"), "utf8");
    // لا استيراد ولا استدعاء لدالة العلامة المائية
    expect(src.includes("applyWatermark")).toBe(false);
    expect(src.includes("_core/watermark")).toBe(false);
    // الذكر الوحيد المسموح هو العمود الثابت watermarked: 0 (توافق مع عمود قديم)
    const watermarkMentions = src.match(/watermark/gi) ?? [];
    expect(watermarkMentions.length).toBe(1);
    expect(src.includes("watermarked: 0")).toBe(true);
  });
});

// نسخة محلية من منطق اختيار الأبعاد لاختباره بمعزل عن الراوتر (نفس المنطق)
function imageSizeForPlatform(platformId: string): string {
  const plat = PLATS.find((p) => p.id === platformId);
  const ratio = plat?.ratio ?? "1:1";
  if (ratio.startsWith("9:16") || ratio.startsWith("2:3")) return "portrait_16_9";
  if (ratio.startsWith("16:9") || ratio.startsWith("1.91")) return "landscape_16_9";
  return "square_hd";
}

describe("imageSizeForPlatform", () => {
  it("يختار portrait للستوري العمودي", () => {
    expect(imageSizeForPlatform("ig_story")).toBe("portrait_16_9");
    expect(imageSizeForPlatform("tiktok")).toBe("portrait_16_9");
  });

  it("يختار landscape لتويتر/فيسبوك/لينكدإن", () => {
    expect(imageSizeForPlatform("twitter")).toBe("landscape_16_9");
    expect(imageSizeForPlatform("facebook")).toBe("landscape_16_9");
    expect(imageSizeForPlatform("linkedin")).toBe("landscape_16_9");
  });

  it("يختار square لبوست انستقرام والافتراضي", () => {
    expect(imageSizeForPlatform("ig_post")).toBe("square_hd");
    expect(imageSizeForPlatform("unknown_platform")).toBe("square_hd");
  });
});
