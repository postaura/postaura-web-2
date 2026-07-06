import { describe, it, expect } from 'vitest';
import {
  buildPrompt,
  pickInqilabMechanism,
  INQILAB_ROTATION_ORDER,
  type Biz,
} from '../shared/promptEngine';

// نشاط منتج
const productBiz: Biz = {
  name: 'بوتيك',
  field: 'حقائب فاخرة',
  desc: 'متجر حقائب وإكسسوارات فاخرة',
  tone: 'فصحى',
  heroType: 'product',
  colors: { p: '#1B2559', s: '#E8503A', a: '#C9A24B' },
};

// نشاط خدمة
const serviceBiz: Biz = {
  ...productBiz,
  field: 'صالون تجميل',
  desc: 'خدمات عناية وتجميل',
  heroType: 'service',
};

// إيجاد بذرة تقع على آلية beforeafter ضمن الترتيب الكامل
function seedForBeforeAfter(): number {
  for (let i = 0; i < INQILAB_ROTATION_ORDER.length; i++) {
    if (pickInqilabMechanism(i).id === 'beforeafter') return i;
  }
  return -1;
}

const BA_EN_INQILAB = 'BEFORE/AFTER IN ONE FRAME: HORIZONTAL top/bottom stacked split (AFTER on top, BEFORE on bottom) showing transformation — never a vertical left/right split';
const BA_EN_DAWARAN = 'BEFORE/AFTER IN ONE FRAME: HORIZONTAL top/bottom stacked split (AFTER on top, BEFORE on bottom) showing change — never a vertical left/right split';

describe('المنع المشروط لآلية قبل/بعد في الانقلاب/بلا حدود', () => {
  it('توجد بذرة تقع على آلية beforeafter في الترتيب الأصلي', () => {
    expect(seedForBeforeAfter()).toBeGreaterThanOrEqual(0);
  });

  it('استبعاد beforeafter عبر excludeIds لا يعيد آلية beforeafter أبداً', () => {
    for (let i = 0; i < INQILAB_ROTATION_ORDER.length; i++) {
      expect(pickInqilabMechanism(i, ['beforeafter']).id).not.toBe('beforeafter');
    }
  });

  it('منتج مختار من المكتبة + نوع غير قبل/بعد: لا تخرج آلية قبل/بعد (inqilab)', () => {
    const seed = seedForBeforeAfter();
    const biz: Biz = { ...productBiz, selectedProduct: 'شنطة لويس' };
    const p = buildPrompt('شنطة فاخرة', 'snap', 'inqilab', 'ig_post', biz, undefined, undefined, { seed });
    // الآلية المستهدفة المحقونة ليست قبل/بعد
    expect(p).not.toContain(`device for THIS image is: ${BA_EN_INQILAB}`);
    // والسطر النصي في القائمة محذوف أيضاً
    expect(p).not.toContain(BA_EN_INQILAB);
  });

  it('منتج مختار + نوع غير قبل/بعد: لا تخرج آلية قبل/بعد (dawaran)', () => {
    const seed = seedForBeforeAfter();
    const biz: Biz = { ...productBiz, selectedProduct: 'شنطة لويس' };
    const p = buildPrompt('شنطة فاخرة', 'snap', 'dawaran', 'ig_post', biz, undefined, undefined, { seed });
    expect(p).not.toContain(BA_EN_DAWARAN);
  });

  it('منتج مختار لكن نوع المحتوى قبل/بعد صراحةً: مسموح (لا منع)', () => {
    const biz: Biz = { ...productBiz, selectedProduct: 'شنطة لويس' };
    // عند type=beforeafter لا يُفعّل المنع، فيظهر السطر النصي في القائمة
    const p = buildPrompt('شنطة فاخرة', 'beforeafter', 'inqilab', 'ig_post', biz);
    expect(p).toContain(BA_EN_INQILAB);
  });

  it('خدمة مختارة من المكتبة: مسموح (لا منع) حتى لو غير قبل/بعد', () => {
    const seed = seedForBeforeAfter();
    const biz: Biz = { ...serviceBiz, selectedProduct: 'جلسة عناية' };
    const p = buildPrompt('نتيجة الجلسة', 'snap', 'inqilab', 'ig_post', biz, undefined, undefined, { seed });
    // السطر النصي يبقى موجوداً (لا منع للخدمة)
    expect(p).toContain(BA_EN_INQILAB);
  });

  it('بدون اختيار عنصر من المكتبة: مسموح (لا منع)', () => {
    const seed = seedForBeforeAfter();
    const p = buildPrompt('فكرة عامة', 'snap', 'inqilab', 'ig_post', productBiz, undefined, undefined, { seed });
    expect(p).toContain(BA_EN_INQILAB);
  });
});
