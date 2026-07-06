import { describe, it, expect } from "vitest";
import { platformLabel, typeLabel } from "./_core/scheduledAdvance";

describe("scheduledAdvance: تسميات الإشعار", () => {
  it("يحوّل أسماء المنصات إلى العربية", () => {
    expect(platformLabel("instagram")).toBe("إنستقرام");
    expect(platformLabel("tiktok")).toBe("تيك توك");
    expect(platformLabel("twitter")).toBe("تويتر/X");
    expect(platformLabel("x")).toBe("تويتر/X");
    expect(platformLabel("facebook")).toBe("فيسبوك");
    expect(platformLabel("snapchat")).toBe("سناب شات");
  });

  it("يتعامل مع حالة الأحرف الكبيرة", () => {
    expect(platformLabel("Instagram")).toBe("إنستقرام");
    expect(platformLabel("TIKTOK")).toBe("تيك توك");
  });

  it("يعيد القيمة كما هي لمنصة غير معروفة", () => {
    expect(platformLabel("linkedin")).toBe("linkedin");
  });

  it("يتعامل مع قيم فارغة دون انهيار", () => {
    expect(platformLabel("")).toBe("");
    // @ts-expect-error اختبار مدخل غير معرّف
    expect(platformLabel(undefined)).toBe("");
  });

  it("يحوّل أنواع المحتوى إلى تسمية عربية واضحة", () => {
    expect(typeLabel("carousel")).toBe("كاروسيل");
    expect(typeLabel("promotional")).toBe("تصميم");
    expect(typeLabel("single")).toBe("تصميم");
    expect(typeLabel("anything-else")).toBe("تصميم");
  });
});

describe("scheduledAdvance: حارس انتهاء مهلة السجلّات العالقة", () => {
  // منطق العتبة المستخدم في failStaleContents: السجل يُعلَّم failed إذا تجاوز عمره maxAgeMinutes.
  const isStale = (createdAt: Date, maxAgeMinutes: number, now: Date) =>
    createdAt.getTime() < now.getTime() - maxAgeMinutes * 60 * 1000;

  it("يعتبر السجل القديم (>8د) عالقاً يجب تعليمه failed", () => {
    const now = new Date("2026-06-08T17:00:00Z");
    const old = new Date("2026-06-08T16:50:00Z"); // قبل 10 دقائق
    expect(isStale(old, 8, now)).toBe(true);
  });

  it("لا يعتبر السجل الحديث (<8د) عالقاً", () => {
    const now = new Date("2026-06-08T17:00:00Z");
    const recent = new Date("2026-06-08T16:55:00Z"); // قبل 5 دقائق
    expect(isStale(recent, 8, now)).toBe(false);
  });

  it("الحد الفاصل عند العتبة بالضبط لا يُعدّ عالقاً (يحتاج أن يكون أقدم تماماً)", () => {
    const now = new Date("2026-06-08T17:00:00Z");
    const exactly = new Date("2026-06-08T16:52:00Z"); // قبل 8 دقائق بالضبط
    expect(isStale(exactly, 8, now)).toBe(false);
  });
});

describe("advanceContent: منطق إعادة إرسال الطلب الأحادي العالق", () => {
  // الشروط الثلاثة المطبّقة في content.ts: pending + retries<1 + elapsed>=180ث + توفّر submittedAt.
  const RESUBMIT_AFTER_MS = 180_000;
  const shouldResubmit = (
    retries: number,
    submittedAt: number | null,
    now: number,
  ): boolean => {
    const elapsed = submittedAt != null ? now - submittedAt : null;
    return retries < 1 && elapsed !== null && elapsed >= RESUBMIT_AFTER_MS;
  };

  it("يعيد الإرسال عند تجاوز 3 دقائق دون محاولات سابقة", () => {
    const now = 1_000_000_000_000;
    expect(shouldResubmit(0, now - 200_000, now)).toBe(true);
  });

  it("لا يعيد الإرسال قبل بلوغ 3 دقائق", () => {
    const now = 1_000_000_000_000;
    expect(shouldResubmit(0, now - 60_000, now)).toBe(false);
  });

  it("لا يعيد الإرسال إذا تمّت محاولة إعادة واحدة بالفعل (منع التكرار اللانهائي)", () => {
    const now = 1_000_000_000_000;
    expect(shouldResubmit(1, now - 600_000, now)).toBe(false);
  });

  it("لا يعيد الإرسال إذا لم يكن submittedAt متوفّراً (سجل قديم قبل العمود)", () => {
    const now = 1_000_000_000_000;
    expect(shouldResubmit(0, null, now)).toBe(false);
  });

  it("الحد الفاصل عند 180ث بالضبط يُعيد الإرسال", () => {
    const now = 1_000_000_000_000;
    expect(shouldResubmit(0, now - RESUBMIT_AFTER_MS, now)).toBe(true);
  });
});
