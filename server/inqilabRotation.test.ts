import { describe, it, expect } from 'vitest';
import {
  buildPrompt,
  pickInqilabMechanism,
  INQILAB_MECHANISMS,
  INQILAB_ROTATION_ORDER,
  hashSeed,
  type Biz,
} from '../shared/promptEngine';

const baseBiz: Biz = {
  name: 'المصمم',
  field: 'عطور',
  desc: 'متجر عطور فاخرة',
  tone: 'فصحى',
  heroType: 'product',
  colors: { p: '#1B2559', s: '#E8503A', a: '#C9A24B' },
};

const withProduct: Biz = { ...baseBiz, productImage: 'https://example.com/perfume.png' };

describe('تدوير آليات الانقلاب — البنية', () => {
  it('قائمة الآليات تحتوي المجموعتين أ و ب بآليات معروفة', () => {
    const ids = INQILAB_MECHANISMS.map(m => m.id);
    // المجموعة ب الذكية موجودة فعلاً
    for (const must of ['shadow', 'reflection', 'negativespace', 'silhouette', 'fusion']) {
      expect(ids).toContain(must);
    }
    // المجموعة أ موجودة
    for (const must of ['opening', 'revealing', 'tearing', 'cracking', 'melting']) {
      expect(ids).toContain(must);
    }
  });

  it('ترتيب التدوير يشمل كل الآليات دون نقصان أو تكرار', () => {
    expect([...INQILAB_ROTATION_ORDER].sort()).toEqual(
      INQILAB_MECHANISMS.map(m => m.id).sort()
    );
    expect(new Set(INQILAB_ROTATION_ORDER).size).toBe(INQILAB_MECHANISMS.length);
  });

  it('ترتيب التدوير يرجّح المجموعة (ب): أول 6 عناصر أغلبها من ب', () => {
    const first6 = INQILAB_ROTATION_ORDER.slice(0, 6).map(
      id => INQILAB_MECHANISMS.find(m => m.id === id)!.group
    );
    const bCount = first6.filter(g => g === 'b').length;
    expect(bCount).toBeGreaterThanOrEqual(4);
  });
});

describe('تدوير آليات الانقلاب — الحتمية والتنوّع', () => {
  it('نفس البذرة تعطي نفس الآلية دائماً (حتمي)', () => {
    expect(pickInqilabMechanism(5).id).toBe(pickInqilabMechanism(5).id);
    expect(pickInqilabMechanism(12).id).toBe(pickInqilabMechanism(12).id);
  });

  it('بذور متتالية تغيّر الآلية (لا تكرار متتالٍ)', () => {
    for (let i = 0; i < INQILAB_ROTATION_ORDER.length; i++) {
      const cur = pickInqilabMechanism(i).id;
      const next = pickInqilabMechanism(i + 1).id;
      expect(cur).not.toBe(next);
    }
  });

  it('تمرير مجموعة بذور يغطّي عدة آليات مختلفة (تنوّع فعلي)', () => {
    const seen = new Set<string>();
    for (let i = 0; i < INQILAB_ROTATION_ORDER.length; i++) {
      seen.add(pickInqilabMechanism(i).id);
    }
    expect(seen.size).toBe(INQILAB_MECHANISMS.length);
  });

  it('hashSeed يعطي رقماً ثابتاً لنفس النص ومختلفاً لنصوص مختلفة', () => {
    expect(hashSeed('a')).toBe(hashSeed('a'));
    expect(hashSeed('a')).not.toBe(hashSeed('b'));
  });
});

describe('حقن الآلية المستهدفة في برومبت الانقلاب', () => {
  it('برومبت inqilab يحوي كتلة TARGET MECHANISM', () => {
    const p = buildPrompt('عطر جديد', 'snap', 'inqilab', 'insta_post', baseBiz, undefined, undefined, { seed: 0 });
    expect(p).toContain('TARGET MECHANISM FOR THIS GENERATION');
  });

  it('برومبت dawaran يحوي كتلة TARGET MECHANISM', () => {
    const p = buildPrompt('عطر جديد', 'snap', 'dawaran', 'insta_post', baseBiz, undefined, undefined, { seed: 0 });
    expect(p).toContain('TARGET MECHANISM FOR THIS GENERATION');
  });

  it('الآلية المحقونة تطابق ما تختاره دالة الاختيار لنفس البذرة', () => {
    const seed = 3;
    const mech = pickInqilabMechanism(seed);
    const p = buildPrompt('عطر جديد', 'snap', 'inqilab', 'insta_post', baseBiz, undefined, undefined, { seed });
    expect(p).toContain(mech.en);
  });

  it('بذور مختلفة تنتج برومبتات بآليات مستهدفة مختلفة', () => {
    const p1 = buildPrompt('عطر', 'snap', 'inqilab', 'insta_post', baseBiz, undefined, undefined, { seed: 0 });
    const p2 = buildPrompt('عطر', 'snap', 'inqilab', 'insta_post', baseBiz, undefined, undefined, { seed: 1 });
    const m1 = pickInqilabMechanism(0).en;
    const m2 = pickInqilabMechanism(1).en;
    expect(p1).toContain(m1);
    expect(p2).toContain(m2);
    expect(m1).not.toBe(m2);
  });
});

describe('حماية المنتج المرفوع — الآليات المُدمِّرة تُوجَّه للمحيط', () => {
  // نبحث عن بذرة آليتها مُدمِّرة (tearing/cracking/melting)
  function findDestructiveSeed(): number {
    for (let i = 0; i < INQILAB_ROTATION_ORDER.length; i++) {
      if (pickInqilabMechanism(i).destructive) return i;
    }
    return -1;
  }

  it('توجد آلية مُدمِّرة واحدة على الأقل في الترتيب', () => {
    expect(findDestructiveSeed()).toBeGreaterThanOrEqual(0);
  });

  it('عند رفع منتج + آلية مُدمِّرة: البرومبت يوجّه التأثير للمحيط فقط ويحمي جسم المنتج', () => {
    const seed = findDestructiveSeed();
    const p = buildPrompt('عطر', 'snap', 'inqilab', 'insta_post', withProduct, undefined, undefined, { seed });
    expect(p).toContain('ONLY in the SURROUNDINGS');
    expect(p).toContain('NEVER touch, deform, tear, crack, or dissolve the uploaded product body itself');
    // بروتوكول المنتج المقدّس حاضر
    expect(p).toContain('SACRED PRODUCT IMAGE PROTOCOL');
  });

  it('بدون رفع منتج: كل الآليات مسموحة لكن المنتج يبقى سليماً غير متضرر', () => {
    const seed = findDestructiveSeed();
    const p = buildPrompt('عطر', 'snap', 'inqilab', 'insta_post', baseBiz, undefined, undefined, { seed });
    // لا يوجد بروتوكول صورة مرفوعة لأنه لا منتج
    expect(p).not.toContain('A product image has been uploaded');
    // المنتج يبقى سليماً (قاعدة التكامل)
    expect(p).toContain('brand-new');
  });
});
