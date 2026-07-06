import { describe, it, expect } from "vitest";
import { lastCarouselActivityAt, isMultiSlideStale } from "./db";

/**
 * اختبارات منطق "الركود المعتمد على آخر نشاط" للكاروسيل/الترويجي.
 *
 * السبب الجذري الذي تعالجه هذه الميزة: مهلة قتل السجل العالق كانت تُقاس من
 * وقت إنشاء الكاروسيل بأكمله (createdAt)، فتقتل كاروسيلاً ما زال يتقدّم
 * (تكتمل شرائحه شريحةً تلو الأخرى خادمياً) قبل أن تصل الشريحة الثالثة —
 * فينتهي بصورتين بدل ثلاث. الحل: قياس الركود من آخر إرسال شريحة فعلي.
 */

const MINUTE = 60 * 1000;

describe("lastCarouselActivityAt", () => {
  it("يرجع fallback عند غياب الشرائح", () => {
    expect(lastCarouselActivityAt(undefined, 1000)).toBe(1000);
    expect(lastCarouselActivityAt(null, 2000)).toBe(2000);
    expect(lastCarouselActivityAt([], 3000)).toBe(3000);
  });

  it("يرجع fallback عند عدم وجود طوابع submittedAt صالحة", () => {
    expect(lastCarouselActivityAt([{}, {}], 5000)).toBe(5000);
    expect(
      lastCarouselActivityAt([{ submittedAt: undefined }, { submittedAt: NaN }], 7000),
    ).toBe(7000);
  });

  it("يختار أحدث submittedAt بين الشرائح", () => {
    const slides = [{ submittedAt: 100 }, { submittedAt: 900 }, { submittedAt: 500 }];
    expect(lastCarouselActivityAt(slides, 1)).toBe(900);
  });

  it("يتجاهل القيم غير الصالحة ويختار الأحدث الصالح", () => {
    const slides = [{ submittedAt: 100 }, { submittedAt: NaN }, { submittedAt: 400 }];
    expect(lastCarouselActivityAt(slides, 1)).toBe(400);
  });
});

describe("isMultiSlideStale — جوهر الإصلاح", () => {
  const now = 100 * MINUTE; // لحظة مرجعية
  const maxInactiveMs = 8 * MINUTE;

  it("لا يعتبر الكاروسيل عالقاً ما دامت إحدى الشرائح أُرسلت حديثاً (يتقدّم فعلاً)", () => {
    // أُنشئ قبل 12 دقيقة (يتجاوز مهلة الإنشاء القديمة 8د) لكن آخر شريحة أُرسلت قبل دقيقتين فقط.
    const createdAtMs = now - 12 * MINUTE;
    const slides = [
      { submittedAt: now - 12 * MINUTE }, // الأولى (قديمة)
      { submittedAt: now - 6 * MINUTE }, // الثانية
      { submittedAt: now - 2 * MINUTE }, // الثالثة (حديثة → نشاط حيّ)
    ];
    expect(isMultiSlideStale({ slides, createdAtMs, nowMs: now, maxInactiveMs })).toBe(false);
  });

  it("يعتبر الكاروسيل عالقاً عندما توقّف التقدّم فعلاً (آخر شريحة قديمة)", () => {
    const createdAtMs = now - 20 * MINUTE;
    const slides = [
      { submittedAt: now - 20 * MINUTE },
      { submittedAt: now - 15 * MINUTE }, // آخر نشاط قبل 15د > 8د → عالق
    ];
    expect(isMultiSlideStale({ slides, createdAtMs, nowMs: now, maxInactiveMs })).toBe(true);
  });

  it("لا يقتل كاروسيلاً تجاوز عمر إنشائه المهلة لكنه ما زال نشطاً (السيناريو الذي سبّب صورتين)", () => {
    // كاروسيل ثلاثي: كل شريحة ~3 دقائق. الإجمالي ~9 دقائق > 8د (مهلة الإنشاء القديمة).
    // قديماً كان يُقتَل عند الشريحة الثالثة. الآن آخر شريحة أُرسلت قبل دقيقة فقط → لا يُقتَل.
    const createdAtMs = now - 9 * MINUTE;
    const slides = [
      { submittedAt: now - 9 * MINUTE },
      { submittedAt: now - 4 * MINUTE },
      { submittedAt: now - 1 * MINUTE },
    ];
    expect(isMultiSlideStale({ slides, createdAtMs, nowMs: now, maxInactiveMs })).toBe(false);
  });

  it("يعتمد على fallback (createdAt) عند غياب أي submittedAt في الشرائح", () => {
    // سجل قديم بلا طوابع شرائح: يجب أن يسلك سلوك createdAt.
    const slidesNoStamp = [{}, {}];
    // أُنشئ قبل 10 دقائق > 8د → عالق
    expect(
      isMultiSlideStale({ slides: slidesNoStamp, createdAtMs: now - 10 * MINUTE, nowMs: now, maxInactiveMs }),
    ).toBe(true);
    // أُنشئ قبل 5 دقائق < 8د → غير عالق
    expect(
      isMultiSlideStale({ slides: slidesNoStamp, createdAtMs: now - 5 * MINUTE, nowMs: now, maxInactiveMs }),
    ).toBe(false);
  });

  it("الحد الفاصل: عدم نشاط يساوي المهلة بالضبط يُعدّ عالقاً (>=)", () => {
    const slides = [{ submittedAt: now - 8 * MINUTE }];
    expect(isMultiSlideStale({ slides, createdAtMs: now - 8 * MINUTE, nowMs: now, maxInactiveMs })).toBe(true);
  });
});
