import { describe, it, expect } from "vitest";
import { buildPrompt, type Biz } from "../shared/promptEngine";

// بعد إلغاء قائمة المجالات: «النشاط» (الوصف) هو المصدر الأساسي للتوليد،
// وحقل field صار قيمة محايدة (منتجات/خدمات) مشتقة من النوع.
// هذه الاختبارات تثبّت أن:
//  1) نص الوصف يصل فعلاً للبرومبت ويُستخدم كأساس للقواعد.
//  2) كاشف «المنصة الوسيطة» يُستنتج من الوصف لا من اسم مجال محدّد.
//  3) النوع المحايد (منتجات/خدمات) لا يكسر التوليد.

const baseBiz = (over: Partial<Biz> = {}): Biz => ({
  name: "علامتي",
  field: "منتجات",
  desc: "متجر إلكترونيات يبيع جوالات وتابلت وسماعات وإكسسوارات بأسعار منافسة",
  tone: "ودّي",
  heroType: "product",
  colors: { p: "#E8503A", s: "#1B2559", a: "#1B2559" },
  ...over,
});

describe("النشاط (الوصف) هو مصدر التوليد", () => {
  it("نص الوصف يظهر في البرومبت ويُستخدم كأساس للقواعد", () => {
    const biz = baseBiz();
    const prompt = buildPrompt("", "snap", "default", "instagram", biz);
    // الوصف نفسه يجب أن يكون حاضراً في البرومبت
    expect(prompt).toContain("متجر إلكترونيات يبيع جوالات");
    // القاعدة تستند للوصف لا لاسم مجال
    expect(prompt).toContain("نشاط العلامة كما وصفه صاحبها");
  });

  it("النوع منتج يعمل بقيمة field محايدة دون كسر", () => {
    const biz = baseBiz({ field: "منتجات", heroType: "product" });
    const prompt = buildPrompt("", "snap", "default", "instagram", biz);
    expect(prompt.length).toBeGreaterThan(100);
    expect(prompt).toContain("النوع: منتج");
  });

  it("النوع خدمة يعمل بقيمة field محايدة دون كسر", () => {
    const biz = baseBiz({
      field: "خدمات",
      heroType: "service",
      desc: "صالون نسائي يقدّم قصّ وصبغة وعناية بالبشرة",
    });
    const prompt = buildPrompt("", "snap", "default", "instagram", biz);
    expect(prompt).toContain("النوع: خدمة");
    expect(prompt).toContain("صالون نسائي يقدّم قصّ وصبغة");
  });
});

describe("كاشف المنصة الوسيطة يُستنتج من الوصف", () => {
  it("يُفعّل بلوك المنصة عندما يصف النشاط منصة وسيطة", () => {
    const biz = baseBiz({
      field: "خدمات",
      heroType: "service",
      desc: "منصة وسيطة تربط بين البائع والمشتري لبيع الملابس المستعملة",
    });
    const prompt = buildPrompt("", "snap", "default", "instagram", biz);
    // بلوك المنصة الوسيطة يجب أن يظهر
    expect(prompt).toContain("المنصة الوسيطة");
  });

  it("لا يُفعّل بلوك المنصة لنشاط عادي بلا إشارة وساطة", () => {
    const biz = baseBiz();
    const prompt = buildPrompt("", "snap", "default", "instagram", biz);
    expect(prompt).not.toContain("المنصة الوسيطة — البطل يتغير حسب الفكرة");
  });
});

// ============================================================
// تكافؤ السلوك: التأكد أن إلغاء قائمة المجالات لم يُضعف ذكاء المحرّك.
// المنطق الحسّاس (كاشف الطعام، الاستناد التلقائي، قفل العنصر) كان يقرأ
// الوصف أصلاً — هذه الاختبارات تثبت أنه يعمل من الوصف وحده دون اسم مجال.
// ============================================================
describe("تكافؤ السلوك بعد إلغاء قائمة المجالات", () => {
  it("كاشف الطعام يُفعّل بلوك FOOD من الوصف وحده (نوع المحتوى قبل/بعد)", () => {
    const biz = baseBiz({
      field: "منتجات",
      heroType: "product",
      desc: "مطعم برجر يقدّم تشيز برجر ودجاج مقرمش وبطاطس وبروست",
    });
    const prompt = buildPrompt("", "beforeafter", "conceptual", "instagram", biz);
    // يجب أن يُحقن مسار الطعام المخصّص (لا مسار المنتج العام)
    expect(prompt).toContain("FOOD BEFORE/AFTER");
  });

  it("نشاط منتج غير طعام لا يُفعّل مسار الطعام بل مسار المنتج", () => {
    const biz = baseBiz({
      field: "منتجات",
      heroType: "product",
      desc: "متجر إلكترونيات يبيع جوالات وسماعات",
    });
    const prompt = buildPrompt("", "beforeafter", "conceptual", "instagram", biz);
    expect(prompt).not.toContain("FOOD BEFORE/AFTER");
    expect(prompt).toContain("PRODUCT BEFORE/AFTER");
  });

  it("الاستناد التلقائي يشتق صنفاً من الوصف عند غياب الفكرة", () => {
    const biz = baseBiz({
      desc: "متجر عطور فاخرة بزيوت عود ومسك",
    });
    const prompt = buildPrompt("", "snap", "default", "instagram", biz);
    // عند ضعف الفكرة يجب أن يظهر بلوك الاستناد التلقائي ويحمل نص الوصف
    expect(prompt).toContain("IDEA GROUNDING");
    expect(prompt).toContain("متجر عطور فاخرة");
  });

  it("قفل العنصر المختار من المكتبة يتجاوز الاستناد ويحترم الاسم حرفياً", () => {
    const biz = baseBiz({
      desc: "مطعم وجبات سريعة",
      selectedProduct: "تشيز برجر",
    });
    const prompt = buildPrompt("", "snap", "default", "instagram", biz);
    expect(prompt).toContain("SELECTED ITEM LOCK");
    expect(prompt).toContain("تشيز برجر");
    // لا يُفعّل الاستناد التلقائي عند وجود عنصر مختار
    expect(prompt).not.toContain("IDEA GROUNDING");
  });

  it("نفس الوصف ينتج برومبتاً ثابتاً (حتمية المخرجات)", () => {
    const biz = baseBiz({ desc: "صالون تجميل نسائي يقدّم قصّ وصبغة" });
    const a = buildPrompt("افتتاح فرع جديد", "snap", "default", "instagram", biz);
    const b = buildPrompt("افتتاح فرع جديد", "snap", "default", "instagram", biz);
    expect(a).toBe(b);
  });
});

// ============================================================
// حالة حرجة: نوع المحتوى «قبل/بعد» + عنصر طعام/شراب مرفوع من الكتالوج.
// يجب أن يُفعّل مسار FOOD BEFORE/AFTER المتخصّص (لا مسار المنتج العام)،
// حتى لو لم يذكر وصف النشاط كلمة طعام صراحةً (الطعام يُعرف من العنصر المختار).
// ============================================================
describe("قبل/بعد + عنصر طعام/شراب من الكتالوج", () => {
  it("عنصر طعام مختار يُفعّل FOOD BEFORE/AFTER حتى لو الوصف غير طعامي", () => {
    const biz = baseBiz({
      field: "منتجات",
      heroType: "product",
      desc: "محل يبيع منتجات متنوعة للعائلة", // لا إشارة طعام صريحة
      selectedProduct: "تشيز برجر",
    });
    const prompt = buildPrompt("", "beforeafter", "conceptual", "instagram", biz);
    expect(prompt).toContain("FOOD BEFORE/AFTER");
    expect(prompt).not.toContain("PRODUCT BEFORE/AFTER");
  });

  it("عنصر مشروب مختار (لاتيه) يُفعّل مسار الطعام أيضاً", () => {
    const biz = baseBiz({
      field: "منتجات",
      heroType: "product",
      desc: "متجر للهدايا",
      selectedProduct: "قهوة لاتيه",
    });
    const prompt = buildPrompt("", "beforeafter", "conceptual", "instagram", biz);
    expect(prompt).toContain("FOOD BEFORE/AFTER");
  });

  it("العنصر المختار يبقى مقفلاً ومحترماً حرفياً في قبل/بعد", () => {
    const biz = baseBiz({
      field: "منتجات",
      heroType: "product",
      desc: "مطعم وجبات",
      selectedProduct: "تشيز برجر",
    });
    const prompt = buildPrompt("", "beforeafter", "conceptual", "instagram", biz);
    expect(prompt).toContain("SELECTED ITEM LOCK");
    expect(prompt).toContain("تشيز برجر");
  });
});
