// أداة مشتركة لإعادة التوليد عند فشل عنصر.
// تكتب «وصفة» التوليد المتاحة (الفكرة/النوع/النمط/المنصة) في sessionStorage،
// فتقرؤها صفحة المولّد (Generator) عند التهيئة وتُعبّئ الحقول مسبقاً.
// ملاحظة مهمة: سجل المحتوى لا يخزّن كل المدخلات (مثل صورة المنتج/نص الشهادة/تفاصيل العرض)،
// لذا نوجّه المستخدم لصفحة التوليد لإكمال أي تفاصيل ناقصة بدل توليد ناقص قد يفقد بيانات.

export type RetryRecipe = {
  idea?: string;
  type?: string;
  mode?: string;
  platform?: string;
  tone?: string;
};

const PREFILL_KEY = "almosaem.recipePrefill";

/**
 * يحفظ وصفة الإعادة في sessionStorage ثم ينقل المستخدم إلى صفحة التوليد.
 * @param recipe حقول السجل الفاشل المتاحة لإعادة الاستخدام
 * @param navigate دالة الانتقال من wouter (useLocation)
 */
export function retryFromContent(
  recipe: RetryRecipe,
  navigate: (path: string) => void,
): void {
  try {
    sessionStorage.setItem(
      PREFILL_KEY,
      JSON.stringify({ ...recipe, retry: true }),
    );
  } catch {
    // في حال حظر التخزين (تصفّح خاص): ننتقل دون تعبئة مسبقة.
  }
  navigate("/app");
}
