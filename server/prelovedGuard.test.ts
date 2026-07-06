import { describe, it, expect } from 'vitest';
import { buildPrompt } from '../shared/promptEngine';

// نشاط تجريبي: بيع فساتين مستعملة ثمينة (preloved)
const prelovedBiz = {
  name: 'تطبيق مناسبة',
  field: 'بيع وشراء وتأجير الفساتين المستعملة الثمينة',
  desc: 'منصة لبيع وشراء وتأجير الفساتين المستعملة الثمينة (preloved) بحالة ممتازة',
  tone: 'ودّي',
  heroType: 'product' as const,
  colors: { p: '#6B8E6B', s: '#E8E2D5', a: '#C2A878' },
  logo: undefined,
  productImage: undefined,
};

// نشاط عادي لا علاقة له بالمستعمل
const freshBiz = {
  name: 'متجر العصائر',
  field: 'عصائر طازجة',
  desc: 'عصائر فواكه طبيعية طازجة يومياً',
  tone: 'حماسي',
  heroType: 'product' as const,
  colors: { p: '#FF7A00', s: '#FFF3E0', a: '#2E7D32' },
  logo: undefined,
  productImage: undefined,
};

describe('حارس حالة السلع المستعملة الفاخرة (preloved) — انتقائي', () => {
  it('يحقن حارس الحالة عند ذكر "مستعملة" في وصف النشاط (نمط الانقلاب)', () => {
    const p = buildPrompt('فساتين preloved', 'snap', 'inqilab', 'instagram', prelovedBiz as any);
    expect(p).toContain('PRELOVED / SECOND-HAND CONDITION GUARD');
    expect(p).toContain('ممنوع تركيب "قبل/بعد"');
    expect(p).toContain('immaculate and like-new');
  });

  it('يحقن حارس الحالة في نمط الدوران أيضاً', () => {
    const p = buildPrompt('فساتين preloved', 'snap', 'dawaran', 'instagram', prelovedBiz as any);
    expect(p).toContain('PRELOVED / SECOND-HAND CONDITION GUARD');
  });

  it('الحارس انتقائي: يمنع التلف/البِلى لكن يسمح بالتحوّل الأنيق غير المُتلِف', () => {
    const p = buildPrompt('فساتين preloved', 'snap', 'inqilab', 'instagram', prelovedBiz as any);
    // يسمح بالتحوّل الأنيق على المنتج
    expect(p).toContain('Elegant non-destructive transformation devices remain allowed');
    expect(p).toContain('مسموح ومرغوب');
    // يمنع التلف فقط
    expect(p).toContain('ragged, dusty, torn');
    expect(p).toContain('إظهار التلف/البِلى/الاتساخ = ممنوع');
  });

  it('يحقن الحارس عند كلمة preloved في الفكرة حتى لو كان الوصف محايداً', () => {
    const p = buildPrompt('عرض فساتين preloved لنهاية الأسبوع', 'offer', 'inqilab', 'instagram', freshBiz as any, undefined, 'فساتين preloved بخصم 30%');
    expect(p).toContain('PRELOVED / SECOND-HAND CONDITION GUARD');
  });

  it('لا يحقن الحارس لنشاط لا علاقة له بالمستعمل', () => {
    const p = buildPrompt('عصير برتقال طازج', 'snap', 'inqilab', 'instagram', freshBiz as any);
    expect(p).not.toContain('PRELOVED / SECOND-HAND CONDITION GUARD');
  });
});

describe('حارس سلامة المنتج المولّد (بدون صورة) في الانقلاب والدوران — انتقائي', () => {
  it('نمط الانقلاب بدون صورة منتج يضيف قاعدة الحالة الانتقائية', () => {
    const p = buildPrompt('فستان سهرة', 'snap', 'inqilab', 'instagram', prelovedBiz as any);
    expect(p).toContain('PRODUCT INTEGRITY — SELECTIVE CONDITION RULE');
    expect(p).toContain('BRAND-NEW, pristine, flawless');
  });

  it('يسمح بآليات التحوّل غير المُتلِفة على المنتج (كشف/فتح/انقسام مرآوي/تجميد/تشكّل)', () => {
    const p = buildPrompt('فستان سهرة', 'snap', 'inqilab', 'instagram', prelovedBiz as any);
    expect(p).toContain('ALLOWED ON THE PRODUCT');
    expect(p).toContain('REVEALING, OPENING, MIRROR-SPLITTING');
  });

  it('يمنع الآليات المُتلِفة/المُقدِّمة للعمر على جسم المنتج فقط', () => {
    const p = buildPrompt('فستان سهرة', 'snap', 'inqilab', 'instagram', prelovedBiz as any);
    expect(p).toContain('FORBIDDEN ON THE PRODUCT');
    expect(p).toContain('Destructive mechanisms (tearing, cracking, melting, dissolving) may live ONLY in the SURROUNDINGS');
  });

  it('نمط الدوران بدون صورة منتج يضيف قاعدة الحالة الانتقائية', () => {
    const p = buildPrompt('فستان سهرة', 'snap', 'dawaran', 'instagram', prelovedBiz as any);
    expect(p).toContain('PRODUCT INTEGRITY — SELECTIVE CONDITION RULE');
    expect(p).toContain('ALLOWED ON THE PRODUCT');
  });

  it('عند رفع صورة منتج يُستخدم بروتوكول الصورة المقدّس بدل قاعدة بدون صورة', () => {
    const withImg = { ...prelovedBiz, productImage: 'https://example.com/dress.jpg' };
    const p = buildPrompt('فستان سهرة', 'snap', 'inqilab', 'instagram', withImg as any);
    expect(p).toContain('SACRED PRODUCT IMAGE PROTOCOL');
    expect(p).not.toContain('PRODUCT INTEGRITY — SELECTIVE CONDITION RULE');
  });
});
