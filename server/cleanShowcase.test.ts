import { describe, it, expect } from 'vitest';
import {
  buildPrompt,
  pickShowcaseAxis,
  SHOWCASE_AXES,
  type Biz,
} from '../shared/promptEngine';

// الماركر الجديد بعد إعادة الهيكلة: الطبقة صارت "حدود مشتركة فقط" لا طبقة موحّدة تجبّ النمط.
const MARKER = 'PRODUCT SHOWCASE — SHARED BOUNDARIES ONLY';
const MODES = ['conceptual', 'inqilab', 'dawaran', 'conceptual_services', 'hurr'];

// قائمة الأمثلة المسمّاة المحظورة: يجب ألا يظهر أيٌّ منها في نص الطبقة إطلاقاً.
// ملاحظة: "hook" مستثناة لأنها تظهر شرعياً في "marketing hook" (الجملة التسويقية الحرّة).
const FORBIDDEN_NAMED_PROPS = [
  'cushion', 'pillow', 'cloche', 'dome cover', 'fishing hook', 'rope', 'cloth',
  'blanket', 'pedestal', 'podium', 'plinth', 'fluted column', 'stanchion',
  'gym plate', 'iron plate', 'velvet', 'tassel', 'silk drape', 'silk ribbon',
  'spotlight', 'coffee beans', 'marble slab', 'serving cloche',
];

// نشاط منتج بألوان هوية واضحة
const baseBiz: Biz = {
  name: 'بوتيك لمسة',
  field: 'حقائب فاخرة',
  desc: 'متجر حقائب وإكسسوارات فاخرة، تشكيلة واسعة من الماركات العالمية والمحلية مع توصيل سريع',
  tone: 'فصحى',
  heroType: 'product',
  colors: { p: '#3B4A2F', s: '#E8503A', a: '#C9A24B' },
};

const bizWithProduct: Biz = {
  ...baseBiz,
  selectedProduct: 'شنطة لويس فيتون شوبينق باق ميديام',
};

describe('طبقة الحدود المشتركة — العزل التام بدون منتج مختار', () => {
  it('لا تُحقن الطبقة إطلاقاً في أي نمط عندما لا يوجد منتج مختار', () => {
    for (const mode of MODES) {
      const out = buildPrompt('فكرة إبداعية حرة', 'snap', mode, 'instagram_story', baseBiz);
      expect(out.includes(MARKER), `mode=${mode} يجب ألا يحتوي الماركر`).toBe(false);
    }
  });

  it('selectedProduct فارغ/مسافات → لا حقن', () => {
    const emptyBiz: Biz = { ...baseBiz, selectedProduct: '   ' };
    for (const mode of MODES) {
      expect(buildPrompt('x', 'snap', mode, 'instagram_story', emptyBiz).includes(MARKER)).toBe(false);
    }
  });

  it('بداية البرومبت تبقى مطابقة بايت-ببايت قبل/بعد إضافة الطبقة (لا منتج)', () => {
    const a = buildPrompt('فكرة', 'snap', 'inqilab', 'instagram_story', baseBiz);
    const b = buildPrompt('فكرة', 'snap', 'inqilab', 'instagram_story', { ...baseBiz, selectedProduct: '' });
    expect(a).toBe(b);
  });
});

describe('طبقة الحدود المشتركة — التفعيل مع منتج مختار', () => {
  it('تُحقن الطبقة في جميع الأنماط الخمسة عند وجود منتج مختار', () => {
    for (const mode of MODES) {
      const out = buildPrompt('فكرة', 'snap', mode, 'instagram_story', bizWithProduct);
      expect(out.includes(MARKER), `mode=${mode} يجب أن يحتوي الماركر`).toBe(true);
    }
  });

  it('الطبقة لا تَجُبّ شخصية النمط — تصرّح صراحةً أنها لا تستبدل النمط المختار', () => {
    for (const mode of MODES) {
      const out = buildPrompt('فكرة', 'snap', mode, 'instagram_story', bizWithProduct);
      expect(out.includes('THIS LAYER DOES NOT REPLACE THE CHOSEN STYLE'), `mode=${mode}`).toBe(true);
      expect(out.includes('the selected creative style above keeps FULL command'), `mode=${mode}`).toBe(true);
      expect(out.includes('Each style must stay clearly itself'), `mode=${mode}`).toBe(true);
    }
  });

  it('تؤكّد أن النمط حرّ تماماً ضمن الحدود الثلاث', () => {
    const out = buildPrompt('فكرة', 'snap', 'dawaran', 'instagram_story', bizWithProduct);
    expect(out.includes('WITHIN THESE BOUNDARIES THE CHOSEN STYLE IS FULLY FREE')).toBe(true);
  });
});

describe('طبقة الحدود المشتركة — BOUNDARY 1: قداسة لون الهوية (لكل الأنماط)', () => {
  it('محذوفة نهائياً: لا تُحقن BOUNDARY 1 (الخلفية الموحّدة) في أي نمط', () => {
    for (const mode of MODES) {
      const out = buildPrompt('فكرة', 'snap', mode, 'instagram_story', bizWithProduct);
      expect(out.includes('BOUNDARY 1 — SACRED BRAND BACKGROUND'), `mode=${mode}`).toBe(false);
      expect(out.toLowerCase().includes('seamless studio backdrop'), `mode=${mode}`).toBe(false);
    }
  });

  it('محذوفة نهائياً: لا فرض إضاءة بيضاء محايدة ولا منع انزياح لون الخلفية', () => {
    for (const mode of MODES) {
      const out = buildPrompt('فكرة', 'snap', mode, 'instagram_story', bizWithProduct);
      expect(out.includes('neutral white / soft white only'), `mode=${mode}`).toBe(false);
      expect(out.includes('NO color casts'), `mode=${mode}`).toBe(false);
    }
  });

  it('محذوفة نهائياً: لا قاعدة تدرّج ≤3% ولا فرض لون هوية أساسي على الخلفية', () => {
    for (const mode of MODES) {
      const out = buildPrompt('فكرة', 'snap', mode, 'instagram_story', bizWithProduct);
      expect(out.includes('3% lightness shift'), `mode=${mode}`).toBe(false);
      expect(out.includes('IMPERCEPTIBLE variation of the SAME hue'), `mode=${mode}`).toBe(false);
    }
  });

  it('الخلفية صارت حرّة يقودها النمط (تصريح صريح بعدم فرض خلفية موحّدة)', () => {
    const out = buildPrompt('فكرة', 'snap', 'inqilab', 'instagram_story', bizWithProduct);
    expect(out.includes('there is NO forced uniform backdrop and NO forced brand-color background')).toBe(true);
    expect(out.includes('no uniform brand-color backdrop is imposed')).toBe(true);
  });
});

describe('طبقة الحدود المشتركة — BOUNDARY 2: هوية المنتج', () => {
  it('مع صورة منتج مرفوعة → قفل هوية صارم على الغلاف الخارجي', () => {
    const withImg: Biz = { ...bizWithProduct, productImage: 'https://example.com/burger.png' };
    const out = buildPrompt('فكرة', 'snap', 'inqilab', 'instagram_story', withImg);
    expect(out.includes('IDENTITY LOCK')).toBe(true);
    expect(out.includes('MUST faithfully match the uploaded photo')).toBe(true);
    expect(out.includes('believable, appetizing continuation of THIS exact same product')).toBe(true);
  });

  it('بلا صورة منتج → حرية تخيّل كاملة (IDENTITY FREEDOM)', () => {
    const out = buildPrompt('فكرة', 'snap', 'inqilab', 'instagram_story', bizWithProduct);
    expect(out.includes('IDENTITY FREEDOM')).toBe(true);
    expect(out.includes('no product photo was uploaded')).toBe(true);
  });

  it('تمنع تحويل المنتج لمنتج آخر أو إتلافه', () => {
    const out = buildPrompt('فكرة', 'snap', 'inqilab', 'instagram_story', bizWithProduct);
    expect(out.includes('Do NOT turn the product INTO another object or a different product')).toBe(true);
    expect(out.includes('no longer recognizably')).toBe(true);
    expect(out.includes('damaged, dirty, spoiled, rotten, raw, or unappetizing')).toBe(true);
  });

  it('تتضمّن اسم المنتج المختار حرفياً', () => {
    const out = buildPrompt('فكرة', 'snap', 'dawaran', 'instagram_story', bizWithProduct);
    expect(out.includes('شنطة لويس فيتون')).toBe(true);
  });
});

describe('طبقة الحدود المشتركة — BOUNDARY 3: قيد الفتح اللطيف (للانقلاب فقط)', () => {
  it('الانقلاب: يسمح بفتح/كشف لطيف غير مُدمّر مشروط بآلية الانقلاب', () => {
    const out = buildPrompt('فكرة', 'snap', 'inqilab', 'instagram_story', bizWithProduct);
    expect(out.includes('BOUNDARY 3 — OPENING DISCIPLINE')).toBe(true);
    expect(out.includes('chosen INQILAB transformation involves OPENING or REVEALING')).toBe(true);
    expect(out.includes('GENTLE and NON-DESTRUCTIVE')).toBe(true);
  });

  it('بقية الأنماط: لا فرض لأي آلية فتح — شخصية النمط هي الحاكمة', () => {
    for (const mode of MODES.filter((m) => m !== 'inqilab')) {
      const out = buildPrompt('فكرة', 'snap', mode, 'instagram_story', bizWithProduct);
      expect(out.includes('Do NOT force any opening/reveal'), `mode=${mode}`).toBe(true);
      expect(out.includes("let the chosen style's OWN creative mechanism decide"), `mode=${mode}`).toBe(true);
      // قيد الانقلاب الخاص لا يظهر في الأنماط الأخرى
      expect(out.includes('chosen INQILAB transformation involves OPENING'), `mode=${mode}`).toBe(false);
    }
  });

  it('تمنع التدمير العنيف لجسم المنتج في كل الأنماط', () => {
    for (const mode of MODES) {
      const out = buildPrompt('فكرة', 'snap', mode, 'instagram_story', bizWithProduct);
      expect(out.includes('No violent destruction of the product body'), `mode=${mode}`).toBe(true);
    }
  });
});

describe('طبقة الحدود المشتركة — غياب الأمثلة المسمّاة (مبدأ تجريدي حر)', () => {
  it('لا تذكر أي غرض/دعامة مادية بالاسم في أي نمط', () => {
    for (const mode of MODES) {
      const out = buildPrompt('فكرة', 'snap', mode, 'instagram_story', bizWithProduct);
      const layer = out.slice(out.indexOf(MARKER)).toLowerCase();
      for (const prop of FORBIDDEN_NAMED_PROPS) {
        expect(
          layer.includes(prop.toLowerCase()),
          `mode=${mode} يجب ألا يذكر المثال المسمّى: ${prop}`,
        ).toBe(false);
      }
    }
  });

  it('تحقن زاوية التنويع (VARIETY ANGLE) كزاوية تفكير مجرّدة لا دعامة تُنسخ', () => {
    const out = buildPrompt('فكرة', 'snap', 'inqilab', 'instagram_story', bizWithProduct);
    expect(out.includes('VARIETY ANGLE FOR THIS GENERATION')).toBe(true);
    expect(out.includes('a thinking direction only, never a prop to copy')).toBe(true);
  });
});

describe('طبقة الحدود المشتركة — حرية الهوك ومنع اختراع الحقائق', () => {
  it('الهوك إبداعي حرّ مسموح صراحةً', () => {
    const out = buildPrompt('فكرة', 'snap', 'inqilab', 'instagram_story', bizWithProduct);
    expect(out.includes('TEXT — STRICT FACT DISCIPLINE')).toBe(true);
    expect(out.includes('emotional HOOK / headline is CREATIVE and FREE')).toBe(true);
  });

  it('تمنع منعاً صارماً اختراع أو عرض أي سعر/عملة', () => {
    const out = buildPrompt('فكرة', 'snap', 'inqilab', 'instagram_story', bizWithProduct);
    expect(out.includes('do NOT invent, guess, or display ANY price')).toBe(true);
    expect(out.includes('Show NO price at all')).toBe(true);
  });

  it('تمنع منعاً صارماً اختراع أو عرض أي مكوّنات/مواصفات/شارات', () => {
    const out = buildPrompt('فكرة', 'snap', 'inqilab', 'instagram_story', bizWithProduct);
    expect(out.includes('do NOT invent or display ANY ingredient, spec')).toBe(true);
    expect(out.includes('Show NO spec lines and NO ingredient badges')).toBe(true);
    expect(out.includes('Never fabricate a single fact')).toBe(true);
  });

  it('عند الشك في أي حقيقة → الحذف (OMIT)', () => {
    const out = buildPrompt('فكرة', 'snap', 'dawaran', 'instagram_story', bizWithProduct);
    expect(out.includes('When in doubt about any fact, OMIT it')).toBe(true);
  });

  it('تعمل أيضاً في نمط بلا قيود (hurr) رغم استثنائه من فرض الألوان', () => {
    const out = buildPrompt('فكرة', 'snap', 'hurr', 'instagram_story', bizWithProduct);
    expect(out.includes(MARKER)).toBe(true);
  });

  it('تظهر الطبقة كتذييل في النصف الأخير من البرومبت (أولوية عليا)', () => {
    const out = buildPrompt('فكرة', 'snap', 'inqilab', 'instagram_story', bizWithProduct);
    const idx = out.indexOf(MARKER);
    expect(idx).toBeGreaterThan(0);
    expect(idx).toBeGreaterThan(out.length * 0.5);
  });
});

describe('محرّك التنويع التجريدي — pickShowcaseAxis', () => {
  it('يحتوي على محاور تنويع تجريدية كافية (≥ 8 محاور متمايزة)', () => {
    expect(SHOWCASE_AXES.length).toBeGreaterThanOrEqual(8);
    const ids = new Set(SHOWCASE_AXES.map((d) => d.id));
    expect(ids.size).toBe(SHOWCASE_AXES.length);
  });

  it('يتضمّن محور الحريّة التامّة المفتوح (open)', () => {
    expect(SHOWCASE_AXES.some((d) => d.id === 'open')).toBe(true);
  });

  it('يتضمّن محور الفتح/الكشف اللطيف ضمن المحاور', () => {
    expect(SHOWCASE_AXES.some((d) => d.id === 'openreveal')).toBe(true);
  });

  it('كل المحاور مجرّدة: لا تذكر أي غرض/دعامة مادية بالاسم', () => {
    for (const axis of SHOWCASE_AXES) {
      const en = axis.en.toLowerCase();
      for (const prop of FORBIDDEN_NAMED_PROPS) {
        expect(
          en.includes(prop.toLowerCase()),
          `المحور ${axis.id} يجب ألا يذكر المثال المسمّى: ${prop}`,
        ).toBe(false);
      }
    }
  });

  it('حتمي: نفس البذرة تُرجع نفس المحور دائماً', () => {
    expect(pickShowcaseAxis(7).id).toBe(pickShowcaseAxis(7).id);
    expect(pickShowcaseAxis(123).id).toBe(pickShowcaseAxis(123).id);
  });

  it('يدور عبر كل المحاور ويغطّيها جميعاً مع تغيّر البذرة', () => {
    const seen = new Set<string>();
    for (let i = 0; i < SHOWCASE_AXES.length; i++) seen.add(pickShowcaseAxis(i).id);
    expect(seen.size).toBe(SHOWCASE_AXES.length);
  });

  it('يتعامل مع البذور السالبة دون انهيار', () => {
    expect(() => pickShowcaseAxis(-5)).not.toThrow();
    expect(SHOWCASE_AXES.map((d) => d.id)).toContain(pickShowcaseAxis(-5).id);
  });

  it('كل توليد يحقن سطر VARIETY ANGLE كزاوية تنويع', () => {
    const a = buildPrompt('لحظة فخر', 'snap', 'conceptual', 'instagram_story', bizWithProduct);
    const b = buildPrompt('مكافأة تستاهلها', 'snap', 'conceptual', 'instagram_story', bizWithProduct);
    expect(a.includes('VARIETY ANGLE FOR THIS GENERATION')).toBe(true);
    expect(b.includes('VARIETY ANGLE FOR THIS GENERATION')).toBe(true);
  });
});


describe('طبقة الحدود المشتركة — BOUNDARY 4: دمج الشعار tone-on-tone عند رفع منتج من الكتالوج', () => {
  // نشاط فيه منتج مختار + شعار مرفوع
  const bizProductLogo: Biz = {
    ...bizWithProduct,
    logo: 'https://example.com/logo.png',
  };

  it('محذوفة نهائياً: لا يُحقن BOUNDARY 4 حتى مع شعار + منتج مختار في أي نمط', () => {
    for (const mode of MODES) {
      const out = buildPrompt('فكرة', 'snap', mode, 'instagram_story', bizProductLogo);
      expect(out.includes('BOUNDARY 4 — INTEGRATED TONE-ON-TONE LOGO'), `mode=${mode}`).toBe(false);
      expect(out.includes('TONE-ON-TONE'), `mode=${mode}`).toBe(false);
    }
  });

  it('محذوفة نهائياً: لا توجد تعليمة دمج الشعار في الخلفية (blended INTO / SHAPE FIDELITY / RE-COLOR)', () => {
    for (const mode of MODES) {
      const out = buildPrompt('فكرة', 'snap', mode, 'instagram_story', bizProductLogo);
      expect(out.includes('blended INTO'), `mode=${mode}`).toBe(false);
      expect(out.includes('SHAPE FIDELITY'), `mode=${mode}`).toBe(false);
      expect(out.includes('RE-COLOR'), `mode=${mode}`).toBe(false);
      expect(out.includes('overrides the earlier "logo in its own original colors" rule'), `mode=${mode}`).toBe(false);
    }
  });

  it('الطبقة الأساسية ما زالت تُحقن مع منتج مختار + شعار (دون BOUNDARY 4)', () => {
    for (const mode of MODES) {
      const out = buildPrompt('فكرة', 'snap', mode, 'instagram_story', bizProductLogo);
      expect(out.includes(MARKER), `mode=${mode}`).toBe(true);
    }
  });
});
