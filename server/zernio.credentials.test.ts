import { describe, it, expect } from "vitest";
import { listProfiles, listAccounts, isZernioConfigured } from "./_core/zernio";

/**
 * اختبار تحقق حيّ من صلاحية مفتاح Zernio.
 * يستدعي نقاطاً فعلية خفيفة (profiles/accounts) للتأكد أن المصادقة تعمل.
 * إن لم يكن المفتاح مهيّأ في البيئة، يتخطّى الاختبار بدل الفشل.
 */
describe("Zernio credentials", () => {
  it("التكامل مهيّأ بمفتاح", () => {
    expect(isZernioConfigured()).toBe(true);
  });

  it("يجلب الملفات (profiles) بمصادقة صحيحة", async () => {
    if (!isZernioConfigured()) return;
    const profiles = await listProfiles();
    expect(Array.isArray(profiles)).toBe(true);
    // يجب أن يوجد ملف افتراضي واحد على الأقل
    expect(profiles.length).toBeGreaterThanOrEqual(1);
  }, 20000); // اختبار شبكي حيّ — مهلة أطول لتجنّب فشل عابر بسبب بطء الشبكة

  it("يجلب الحسابات المربوطة دون خطأ مصادقة", async () => {
    if (!isZernioConfigured()) return;
    const accounts = await listAccounts();
    expect(Array.isArray(accounts)).toBe(true);
  }, 20000); // اختبار شبكي حيّ — مهلة أطول
});
