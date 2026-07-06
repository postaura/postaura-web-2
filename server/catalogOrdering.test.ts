import { describe, it, expect } from "vitest";
import { TYPES, PLATS, TONES } from "@/lib/catalog";

/**
 * يثبت تعديلات الواجهة المطلوبة:
 * 1) ترتيب الأنواع: لقطة ← كاروسيل (الترويجي أُزيل تماماً).
 * 2) تبديل ترتيب «انستقرام ستوري» قبل «انستقرام بوست».
 * 3) النبرة: «إبداعية» تأخذ موضع «احترافية رسمية» السابق (الأول)،
 *    لكن قيمتها المحقونة (id) تبقى «مضحكة وخفيفة».
 */
describe("ترتيب أنواع المحتوى", () => {
  it("لقطة أولاً ثم كاروسيل (بعد إزالة الترويجي)", () => {
    const ids = TYPES.map((t) => t.id);
    const snap = ids.indexOf("snap");
    const carousel = ids.indexOf("carousel");
    expect(snap).toBe(0);
    expect(carousel).toBe(1);
  });

  it("لم يعد نوع «ترويجي» موجوداً إطلاقاً", () => {
    expect(TYPES.some((t) => t.id === "promotional")).toBe(false);
  });
});

describe("ترتيب المنصات", () => {
  it("«انستقرام ستوري» يسبق «انستقرام بوست»", () => {
    const ids = PLATS.map((p) => p.id);
    expect(ids.indexOf("ig_story")).toBeLessThan(ids.indexOf("ig_post"));
    expect(ids.indexOf("ig_story")).toBe(0);
    expect(ids.indexOf("ig_post")).toBe(1);
  });

  it("معرّفات وأبعاد المنصتين لم تتغيّر (تبديل ترتيب فقط)", () => {
    const story = PLATS.find((p) => p.id === "ig_story");
    const post = PLATS.find((p) => p.id === "ig_post");
    expect(story?.dims).toBe("1080x1920");
    expect(post?.dims).toBe("1080x1080");
  });
});

describe("تبديل النبرة إبداعية/احترافية رسمية", () => {
  it("العنصر الأول اسمه الظاهر «إبداعية» وقيمته المحقونة «مضحكة وخفيفة»", () => {
    expect(TONES[0].label).toBe("إبداعية");
    expect(TONES[0].id).toBe("مضحكة وخفيفة");
  });

  it("«احترافية رسمية» تنزل للموضع الثاني (مكان مضحكة وخفيفة سابقاً)", () => {
    expect(TONES[1].id).toBe("احترافية رسمية");
    expect(TONES[1].label).toBe("احترافية رسمية");
  });

  it("لم يَعُد هناك أي عنصر اسمه الظاهر «مضحكة وخفيفة»", () => {
    expect(TONES.some((t) => t.label === "مضحكة وخفيفة")).toBe(false);
  });

  it("قيمة الحقن «مضحكة وخفيفة» ما زالت موجودة كـ id (لا يتغيّر سلوك البرومبت)", () => {
    expect(TONES.some((t) => t.id === "مضحكة وخفيفة")).toBe(true);
  });
});
