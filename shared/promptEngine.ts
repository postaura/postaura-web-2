// ============================================================
// محرك الأوامر الأصلي — مستخرج حرفياً من demo/index.html دون أي تغيير في المنطق أو النصوص
// تمت إضافة أنواع TypeScript فقط على التوقيعات، مع الحفاظ التام على محتوى الأوامر.
// ============================================================

import { buildLangTextBlock } from "./languages";
import { fontDesc, fontLabelEn } from "./fonts";

export type BizColors = { p: string; s: string; a: string };
export type Biz = {
  name: string;
  field: string;
  desc: string;
  tone: string;
  heroType: 'service' | 'product';
  colors: BizColors;
  logo?: string;
  productImage?: string;
  /** عند false: استخدم ألوان الهوية فقط، ولا تستخرج/تستلهم ألوان الشعار. الافتراضي true (مع ألوان الشعار). */
  useLogoColors?: boolean;
  /** نمط "بلا قيود" فقط: مُعرّف اللون الفاخر المختار إجبارياً من HURR_COLORS (مثل "navy"). لا علاقة له بألوان الهوية. */
  colorHint?: string;
  /** اسم العنصر المختار من مكتبة المنتجات/الخدمات لهذا التوليد. عند وجوده يصبح بطل التصميم الملموس
   *  ويتجاوز منطق IDEA GROUNDING (لا يُختار صنف وهمي من الوصف). */
  selectedProduct?: string;
  /** معلومات تواصل اختيارية تُعرض أسفل يسار التصميم (حرفياً كما أدخلها العميل).
   *  تأتي من منتج الكتالوج المختار. وجود أي منها يُفعّل طبقة شريط التواصل + الشعار أسفل اليسار. */
  contactPrice?: string;
  contactCurrency?: string;
  contactPhone?: string;
  contactWebsite?: string;
  /** معرّف خط العناوين (من shared/fonts.ts). غيابه = الافتراضي (لا حقن طباعي). */
  headlineFont?: string | null;
  /** معرّف خط النصوص (من shared/fonts.ts). غيابه = الافتراضي (لا حقن طباعي). */
  bodyFont?: string | null;
};

/** نمط "بلا قيود" (hurr): 20 لوناً فاخراً يختار العميل أحدها إجبارياً. */
export type HurrColor = { id: string; ar: string; en: string; hex: string; en_desc: string };
export const HURR_COLORS: HurrColor[] = [
  { id:"navy",       ar:"أزرق بحري لامع",   en:"Deep Shiny Navy",      hex:"#0B1F3A", en_desc:"deep shiny navy blue" },
  { id:"espresso",   ar:"بني إسبريسو غني",  en:"Rich Espresso Brown", hex:"#3A2418", en_desc:"rich espresso brown" },
  { id:"emerald",    ar:"أخضر زمردي فاخر",  en:"Premium Emerald",     hex:"#0F5D45", en_desc:"premium emerald green" },
  { id:"coral",      ar:"مرجاني دافئ",      en:"Warm Coral Red",      hex:"#E2563E", en_desc:"warm coral red" },
  { id:"charcoal",   ar:"فحمي فاخر",        en:"Premium Charcoal",    hex:"#2B2B2E", en_desc:"premium charcoal" },
  { id:"cream",      ar:"كريمي غني",        en:"Rich Cream",          hex:"#EFE7D7", en_desc:"rich warm cream" },
  { id:"graphite",   ar:"رمادي جرافيت لامع",en:"Shiny Graphite",      hex:"#3C4044", en_desc:"shiny graphite gray" },
  { id:"sunset",     ar:"درجات الغروب الهادئة",en:"Muted Sunset",     hex:"#C97B63", en_desc:"muted sunset tones" },
  { id:"purple",     ar:"بنفسجي عميق",      en:"Deep Purple",         hex:"#3B2452", en_desc:"deep luxurious purple" },
  { id:"taupe",      ar:"بيج توب دافئ",     en:"Warm Taupe",          hex:"#9C8C7A", en_desc:"warm taupe" },
  { id:"burgundy",   ar:"خمري بورجوندي",    en:"Deep Burgundy",       hex:"#5A1A2B", en_desc:"deep burgundy wine" },
  { id:"forest",     ar:"أخضر غابات داكن",  en:"Dark Forest Green",   hex:"#1E3A2F", en_desc:"dark forest green" },
  { id:"gold",       ar:"ذهبي شمبانيا",     en:"Champagne Gold",      hex:"#C9A24B", en_desc:"champagne gold" },
  { id:"terracotta", ar:"طيني تيراكوتا",    en:"Terracotta Clay",     hex:"#B5573A", en_desc:"terracotta clay" },
  { id:"teal",       ar:"أزرق مخضر تيل",    en:"Deep Teal",           hex:"#0E4D52", en_desc:"deep teal" },
  { id:"blush",      ar:"وردي بلاش هادئ",   en:"Soft Blush Pink",     hex:"#E0B6AE", en_desc:"soft muted blush pink" },
  { id:"slate",      ar:"أزرق إردوازي",     en:"Slate Blue",          hex:"#46586E", en_desc:"muted slate blue" },
  { id:"midnight",   ar:"أسود منتصف الليل", en:"Midnight Black",      hex:"#121214", en_desc:"rich midnight black" },
  { id:"olive",      ar:"زيتي فاخر",        en:"Luxury Olive",        hex:"#5C5A2E", en_desc:"muted luxury olive" },
  { id:"ivory",      ar:"عاجي ناعم",        en:"Soft Ivory",          hex:"#F2ECE1", en_desc:"soft warm ivory" },
];

export type PlatItem = { id: string; label: string; ratio: string; dims: string; tips: string };
export type TypeItem = { id: string; label: string; em: string };
export type ModeItem = { id: string; label: string; d: string; dt: string; for: string };

export const PLATS: PlatItem[] =[
  {id:"ig_post",label:"انستقرام بوست",ratio:"4:5",dims:"1088x1360",tips:"منشور عمودي"},
  {id:"ig_story",label:"انستقرام ستوري",ratio:"9:16",dims:"1080x1920",tips:"ستوري عمودي"},
  {id:"ig_reels",label:"انستقرام ريلز",ratio:"9:16",dims:"1080x1920",tips:"فيديو 15-90 ثانية"},
  {id:"twitter",label:"تويتر",ratio:"16:9 أو 1:1",dims:"1200x675",tips:"نص مختصر تحت 280 حرف"},
  {id:"tiktok",label:"تيك توك",ratio:"9:16",dims:"1080x1920",tips:"فيديو عمودي 15-60 ثانية"},
  {id:"facebook",label:"فيسبوك",ratio:"1.91:1 أو 1:1",dims:"1200x630",tips:"نصوص طويلة مسموح"},
  {id:"linkedin",label:"لينكدإن",ratio:"1.91:1 أو 1:1",dims:"1200x627",tips:"نص رسمي احترافي"},
  {id:"snapchat",label:"سناب شات",ratio:"9:16",dims:"1080x1920",tips:"محتوى عفوي خفيف"},
];
export const TYPES: TypeItem[] =[
  {id:"snap",label:"لقطة",em:"📸"},{id:"carousel",label:"كاروسيل",em:"🎠"},{id:"offer",label:"عرض سعري",em:"🏷️"},
  {id:"testimonial",label:"شهادة عميل",em:"⭐"},{id:"beforeafter",label:"قبل / بعد",em:"🔄"},{id:"faq",label:"سؤال وجواب",em:"❓"},
];
export const MODES: ModeItem[] =[
  {id:"conceptual_services",label:"إبداعي",d:"إعلان عاطفي مفاهيمي",dt:"التجربة تُحيي العاطفة — لا لون مُفرض. أي لون يخدم الفكرة. الخلفية تتكيف مع العاطفة.",for:"all"},
  {id:"inqilab",label:"الانقلاب",d:"تحول جسدي بصري",dt:"العنصر ينقلب على الواقع — يتمزق، يتشقق، يكشف، يتحول. مفاهيم بصرية مهيمنة.",for:"all"},
  {id:"dawaran",label:"بلا حدود",d:"تحول جسدي بصري شامل",dt:"نفس إبداع الانقلاب — 20 آلية تحول فيزيائي (12 أساسية + 8 فرعية). مفاهيم بصرية مهيمنة.",for:"all"},
  {id:"conceptual",label:"المفاهيمي",d:"إعلان عاطفي مفاهيمي",dt:"العنصر جزء من الاستعارة العاطفية — ليس مجرد صورة. مفاهيم فاخرة على مستوى Cannes Lions.",for:"all"},
  {id:"hurr",label:"بلا قيود",d:"إعلان فاخر بألوان حرة",dt:"لا قيود لألوان الهوية — الألوان تخدم العاطفة والمفهوم. فلسفة كان ليونز وأبل وجاكيموس بحرية لونية كاملة.",for:"all"},
  {id:"king",label:"ملكي",d:"حملة مفاهيمية ملكية فاخرة",dt:"ستة عقول إبداعية في واحد — اسم النشاط كتوقيع صغير بلا لوقو، محرّك حقائق عاطفية، آلية بصرية واحدة، وإضاءة سينمائية على مستوى Cannes Lions و Apple و Vogue.",for:"all"},
];
export const SUGG: Record<string, string[]> ={snap:["عرض خاص محدود","كواليس العمل","عد عكسي للعرض","إطلاق منتج جديد"],carousel:["5 أسباب تختارنا","دليل خطوة بخطوة","قبل وبعد التجربة","مقارنة الباقات"],offer:["خصم لمدة محدودة","باقة بسعر خاص","اشتر واحد واحصل على الثاني","خصم العملاء الجدد"],testimonial:["رأي عميل راضٍ","قصة نجاح عميل","تجربة حقيقية","شهادة ثقة"],beforeafter:["الفرق قبل وبعد","نتيجة جلسة واحدة","تحوّل مبهر","أثر خدمتنا"],faq:["ليش سعرنا يستاهل؟","هل فيه ضمان؟","كم ياخذ وقت؟","وش يميزكم عن غيركم؟"],launch:["أطلقنا منتجاً جديداً","خدمة جديدة كلياً","تحديث كبير لمنتجنا","كن أول من يجرّبه"],myth:["خرافة شائعة في مجالنا","معلومة خاطئة يصدقها الجميع","الحقيقة التي لا يعرفها أحد","صحّح فهمك الآن"],occasion:["عيد الفطر المبارك","رأس السنة الجديدة","اليوم الوطني","تهنئة بمناسبة خاصة"]};
export const TN: Record<string, string> ={snap:"لقطة",carousel:"كاروسيل (سلسلة شرائح)",offer:"عرض سعري",testimonial:"شهادة عميل",beforeafter:"تصميم قبل / بعد",faq:"سؤال وجواب (كسر اعتراض)",launch:"إطلاق منتج جديد",myth:"تصحيح خرافة",occasion:"تهنئة ومناسبة"};
export const TI: Record<string, string> ={snap:"صمم النص ليكون لستوري عمودي. نصوص قصيرة جداً وملفتة. Call to Action سريع.",carousel:"قسّم المحتوى إلى 5–7 شرائح متسلسلة: الشريحة 1 غلاف يوقف التمرير، الشرائح الوسطى فكرة واحدة لكل شريحة بعنوان قصير، والشريحة الأخيرة دعوة فعل. حافظ على تناسق بصري بين الشرائح.",offer:"أبرز السعر كبطل بصري (المرساة السعرية: السعر القديم مشطوب صغير والجديد ضخم). أضف عنصر ندرة صريح (مدة/كمية محدودة) وCTA واحد حاسم. تجنّب أي تشتيت عن العرض.",testimonial:"صمّم شهادة العميل التي أدخلها صاحب العمل كبطل بصري بخط كبير (اقتباس)، مع اسم العميل وصفته أسفله بشكل موثوق. نبرة صادقة دون مبالغة. ممنوع اختلاق أي رأي لم يدخله المستخدم.",beforeafter:"قسّم الإطار إلى (قبل) و(بعد) بتباين واضح ومتوازن. أبرز التحوّل بصرياً كبطل، مع عنوان قصير يلخّص النتيجة. حافظ على واقعية المشهدين.",faq:"اعرض سؤالاً وجواباً كعنصرين نصيين واضحين على التصميم: سؤال بارز في الأعلى يطرح اعتراضاً/فضولاً شائعاً، وجواباً مميّزاً في الأسفل يكسر الاعتراض بجملة طمأنة مقنعة. ميّز السؤال عن الجواب بصرياً (الحجم/الموضع/إشارة س-ج)، وممنوع جعل اسم المنتج وحده هو الجواب — الجواب جملة فائدة حقيقية.",launch:"أبرز المنتج/الخدمة الجديدة كبطل بصري مع عنوان يثير الفضول والإثارة بلحظة كشف/إطلاق. أضف CTA واضح للاكتشاف/الطلب. نبرة احتفالية تشعر بالجدّة والتميّز.",myth:"قسّم الفكرة إلى خرافة شائعة (تُعرض كاعتقاد خاطئ) ثم الحقيقة الصحيحة بارزة وواثقة. اكسر الخرافة بصرياً وانتهِ بموقف العلامة الواضح. لا تختلق معلومة طبية/قانونية حساسة.",occasion:"صمّم تهنئة احتفالية دافئة تعكس روح المناسبة، تجمع بين هوية العلامة وأجواء المناسبة. نص قصير معبّر وبصري احتفالي راقٍ دون ابتذال."};


// ============================================================
// كشف "الفكرة الزائفة" والاستناد التلقائي لوصف النشاط
// يخرج إبداع قوي حتى لو ترك المستخدم الفكرة فارغة أو كتب اسم النوع فقط.
// لا يمسّ منطق الأنماط البصرية إطلاقاً — يعمل على *مدخل* الفكرة فقط.
// ============================================================
export function normalizeAr(s: string): string {
  return (s||'')
    .replace(/[\u064B-\u0652\u0670]/g,'') // إزالة التشكيل
    .replace(/[إأآا]/g,'ا')
    .replace(/ى/g,'ي')
    .replace(/ة/g,'ه')
    .replace(/[^\u0621-\u064Aa-zA-Z0-9 ]/g,' ') // إزالة الرموز والإيموجي
    .replace(/\s+/g,' ')
    .trim()
    .toLowerCase();
}

// قائمة المرادفات الزائفة التي تعني "لا فكرة حقيقية" (اسم النوع/النشاط أو كلمات عامة)
export function isWeakIdea(idea: string, type: string, biz: Biz): boolean {
  const raw=(idea||'').trim();
  if(!raw) return true;                       // فارغة
  const n=normalizeAr(raw);
  if(n.length<3) return true;                 // قصيرة جداً / حرف أو حرفان
  // تساوي اسم النوع المحقون (snap/offer/faq...) أو اسمه الظاهر
  const typeNames=[TN[type]||'', type, (TYPES.find(t=>t.id===type)?.label)||''];
  for(const tn of typeNames){ if(tn && normalizeAr(tn)===n) return true; }
  // تساوي اسم النشاط أو نوع النشاط
  if(normalizeAr(biz.field||'')===n) return true;
  if(normalizeAr(biz.name||'')===n) return true;
  // كلمات عامة لا تحمل فكرة (تطابق كامل فقط حتى لا نُضعف أفكاراً مشروعة)
  const generic=['تصميم','اعلان','منشور','بوست','محتوي','شي','شيء','اي شي','اي شيء','صوره','صورة','جديد','تسويق','بوستر','ديزاين','منتج','منتجات','خدمه','خدمات','سلعه','سلع','بضاعه'];
  if(generic.includes(n)) return true;
  return false;
}

// ============================================================
// تدوير حتمي لآليات نمطي الانقلاب (inqilab / dawaran)
// الهدف: ضمان تنوّع الآلية فعلياً عبر التوليدات بدل ترك الخيار مفتوحاً للنموذج
// (الذي يميل افتراضياً إلى الفتح/الكشف). نختار "آلية مستهدفة واحدة" برمجياً
// ونحقنها كأمر مفرد قاطع، مع رفع وزن المجموعة (ب) — الاستعارات البصرية الذكية —
// لأنها الأقل استخداماً من النموذج.
// لا يُحذف أي شيء من القوائم الأصلية؛ هذه طبقة "اختيار وحقن" فوقها فقط.
// ============================================================
export type InqilabMechanism = {
  /** المعرّف القصير */ id: string;
  /** التسمية الإنجليزية المحقونة في البرومبت */ en: string;
  /** التسمية العربية للعرض/الاختبار */ ar: string;
  /** المجموعة: 'a' فيزيائية مُدمِّرة محتملة، 'b' استعارة بصرية */ group: 'a' | 'b';
  /** هل الآلية مُدمِّرة بطبيعتها (تمزيق/تشقّق/ذوبان)؟ تُوجَّه للمحيط عند رفع منتج */ destructive: boolean;
};

// المجموعة (أ): آليات الحالة الفيزيائية. بعضها مُدمِّر (يُوجَّه للمحيط عند رفع منتج).
// المجموعة (ب): آليات الاستعارة البصرية (Cannes) — غير مُدمِّرة وآمنة دائماً على المنتج.
export const INQILAB_MECHANISMS: InqilabMechanism[] = [
  // المجموعة أ — فيزيائية
  { id: 'revealing',   en: 'REVEALING what is hidden inside',                         ar: 'كشف ما بالداخل',            group: 'a', destructive: false },
  { id: 'opening',     en: 'OPENING to show the inner world',                          ar: 'الفتح لإظهار العالم الداخلي', group: 'a', destructive: false },
  { id: 'unzipping',   en: 'UNZIPPING / UNWRAPPING / PEELING away layers',             ar: 'فتح السحّاب/الغلاف/التقشير',  group: 'a', destructive: false },
  { id: 'bending',     en: 'BENDING / FOLDING / UNFOLDING into a new shape',           ar: 'الانثناء/الطيّ/فتح الطيّ',   group: 'a', destructive: false },
  { id: 'splitting',   en: 'SPLITTING to expose dual nature (two clean halves)',       ar: 'الانقسام لإظهار الطبيعة المزدوجة', group: 'a', destructive: false },
  { id: 'containing',  en: 'CONTAINING powerful forces within',                        ar: 'احتواء قوى هائلة بالداخل',   group: 'a', destructive: false },
  { id: 'stopping',    en: 'STOPPING time around the product',                         ar: 'إيقاف الزمن حول المنتج',     group: 'a', destructive: false },
  { id: 'tearing',     en: 'TEARING / RIPPING open',                                   ar: 'التمزيق/الشق',              group: 'a', destructive: true  },
  { id: 'cracking',    en: 'CRACKING / SHATTERING the surface',                        ar: 'التشقّق/الانشطار',           group: 'a', destructive: true  },
  { id: 'melting',     en: 'MELTING / DISSOLVING to expose what is beneath',           ar: 'الذوبان/التحلّل',            group: 'a', destructive: true  },
  // المجموعة ب — استعارة بصرية (مفضّلة للتنوّع)
  { id: 'fusion',      en: 'VISUAL FUSION: merge the product with a second meaningful object so they become one', ar: 'الدمج البصري', group: 'b', destructive: false },
  { id: 'doublemeaning', en: 'DOUBLE-MEANING: one silhouette that reads as two things at once',                 ar: 'المعنى المزدوج', group: 'b', destructive: false },
  { id: 'analogy',     en: 'VISUAL ANALOGY: place the product beside an unexpected object that explains its benefit', ar: 'القياس البصري', group: 'b', destructive: false },
  { id: 'negativespace', en: 'NEGATIVE SPACE: the empty space around the product forms a second hidden image',  ar: 'الفراغ السلبي', group: 'b', destructive: false },
  { id: 'shadow',      en: 'SHADOW PLAY / SHADOW STORYTELLING: the product\'s shadow becomes a different, meaningful shape', ar: 'لعب الظل / حكاية الظل', group: 'b', destructive: false },
  { id: 'reflection',  en: 'REFLECTION TWIST / REFLECTION PARADOX: the product\'s reflection shows a transformed/emotional version', ar: 'انعكاس متحوّل', group: 'b', destructive: false },
  { id: 'hyperbole',   en: 'VISUAL HYPERBOLE: exaggerate ONE attribute (size, scale, effect) to dramatize the benefit', ar: 'المبالغة البصرية', group: 'b', destructive: false },
  { id: 'typographic', en: 'TYPOGRAPHIC FUSION: letters or words physically complete the product or scene',    ar: 'الدمج الطباعي', group: 'b', destructive: false },
  { id: 'scale',       en: 'SCALE DISRUPTION: dramatic size contrast (tiny product, vast space — or vice versa)', ar: 'تباين الحجم الدرامي', group: 'b', destructive: false },
  { id: 'silhouette',  en: 'SILHOUETTE STORYTELLING: a single bold silhouette carries the whole idea',         ar: 'حكاية الظلّية', group: 'b', destructive: false },
  { id: 'substitution', en: 'OBJECT SUBSTITUTION: the product takes the role of an everyday object',           ar: 'استبدال الغرض', group: 'b', destructive: false },
  { id: 'beforeafter', en: 'BEFORE/AFTER IN ONE FRAME: HORIZONTAL top/bottom stacked split (AFTER on top, BEFORE on bottom) showing transformation — never a vertical left/right split', ar: 'قبل/بعد في إطار واحد', group: 'b', destructive: false },
];

/**
 * ترتيب التدوير: يبدأ من المجموعة (ب) المفضّلة للتنوّع ثم يتناوب مع (أ)،
 * بحيث تتقدّم الاستعارات الذكية على "الفتح/الكشف" المُفرَط، ويبقى الكل مشمولاً.
 * الترتيب ثابت (حتمي) لكي يكون التدوير قابلاً للتنبؤ والاختبار.
 */
export const INQILAB_ROTATION_ORDER: string[] = (() => {
  const b = INQILAB_MECHANISMS.filter(m => m.group === 'b').map(m => m.id);
  const a = INQILAB_MECHANISMS.filter(m => m.group === 'a').map(m => m.id);
  const order: string[] = [];
  const max = Math.max(a.length, b.length);
  // نمط التناوب: ب، ب، أ، ب، ب، أ ... (وزن أعلى للمجموعة ب)
  let ai = 0, bi = 0;
  while (order.length < a.length + b.length) {
    if (bi < b.length) order.push(b[bi++]);
    if (bi < b.length) order.push(b[bi++]);
    if (ai < a.length) order.push(a[ai++]);
  }
  void max;
  return order;
})();

/** بذرة رقمية ثابتة من نص (FNV-1a مبسّط) — لجعل الاختيار حتمياً عند غياب seed صريح. */
export function hashSeed(s: string): number {
  let h = 0x811c9dc5;
  const str = s || '';
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = (h * 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/**
 * يختار آلية الانقلاب المستهدفة لهذا التوليد بشكل حتمي.
 * - seedNum: رقم بذرة (مثلاً رقم التوليد) — إن غاب نستخدم هاش الفكرة+النشاط.
 * - excludeIds: معرّفات آليات مُستبعَدة (تُتخطّى ضمن نفس الترتيب الحتمي). فارغ افتراضياً = السلوك الأصلي حرفياً.
 * يضمن أن تتغيّر الآلية مع تغيّر البذرة، ويرجّح المجموعة (ب).
 */
export function pickInqilabMechanism(seedNum: number, excludeIds: string[] = []): InqilabMechanism {
  // ترتيب فعّال يستبعد الآليات الممنوعة لهذه الحالة (مع إبقاء التدوير الحتمي).
  const order = excludeIds.length
    ? INQILAB_ROTATION_ORDER.filter(id => !excludeIds.includes(id))
    : INQILAB_ROTATION_ORDER;
  const safeOrder = order.length ? order : INQILAB_ROTATION_ORDER;
  const idx = ((seedNum % safeOrder.length) + safeOrder.length) % safeOrder.length;
  const id = safeOrder[idx];
  return INQILAB_MECHANISMS.find(m => m.id === id) || INQILAB_MECHANISMS[0];
}

/**
 * يبني كتلة "الآلية المستهدفة" المحقونة في برومبت الانقلاب.
 * hasProduct=true عند رفع صورة منتج → الآليات المُدمِّرة تُوجَّه للمحيط فقط.
 */
export function buildTargetMechanismBlock(mech: InqilabMechanism, hasProduct: boolean): string {
  const lines: string[] = [];
  lines.push('━━━━━━━━━━━━━━━━━━');
  lines.push('TARGET MECHANISM FOR THIS GENERATION — USE THIS ONE (do NOT default to opening/revealing):');
  lines.push('━━━━━━━━━━━━━━━━━━');
  lines.push(`▪ THE chosen conceptual device for THIS image is: ${mech.en}`);
  lines.push('▪ Build the entire concept around THIS single device. Do NOT silently switch to a different, easier device (especially plain opening/revealing) unless this one is physically impossible for the idea.');
  if (mech.group === 'b') {
    lines.push('▪ This is a VISUAL-METAPHOR (Cannes-style) device — keep the product fully intact; the metaphor lives in shadow, reflection, negative space, scale, fusion, silhouette, or typography.');
  }
  if (mech.destructive) {
    if (hasProduct) {
      lines.push('▪ IMPORTANT: this is a DESTRUCTIVE device. A real product image was uploaded, so this effect MUST happen ONLY in the SURROUNDINGS (background, environment, props, light, shadows, framing) — it must NEVER touch, deform, tear, crack, or dissolve the uploaded product body itself. The product stays 100% intact and identical to the upload.');
    } else {
      lines.push('▪ This is a DESTRUCTIVE-style device. You may apply it expressively in the scene, but the hero product itself must still read as brand-new, pristine, and undamaged (the effect reveals/dramatizes — it never ages or ruins the product).');
    }
  }
  return lines.join('\n');
}

/** خيارات اللغة للتوليد متعدد اللغات. غيابها أو lang==="ar" = المسار العربي الأصلي حرفياً. */
export type LangOptions = {
  lang?: string;
  /** بذرة تدوير الآلية (مثلاً رقم التوليد) — تُستخدم لنمطي الانقلاب فقط. */
  seed?: number;
  visibleTexts?: {
    headline?: string;
    subheadline?: string;
    cta?: string;
    badge?: string;
    extra?: string[];
  };
};

/**
 * طبقة خطوط الهوية (اختيارية بالكامل).
 * - إذا لم يختر العميل أي خط (الافتراضي) → تُرجع "" ولا يتغيّر البرومبت إطلاقاً.
 * - تصف الطابع الطباعي فقط (لا تلمس الآليات الإبداعية/التكوين/الألوان).
 * - في نمط "المفاهيمي" (conceptual) حيث النص ثانوي عمداً → نسخة مخفّفة تحترم قاعدة "البصري يعمل بدون نص".
 */
function buildFontLayer(biz: Biz, mode: string): string {
  const hd = fontDesc(biz.headlineFont);
  const bd = fontDesc(biz.bodyFont);
  if (!hd && !bd) return ""; // الافتراضي: لا حقن إطلاقاً
  const hLabel = fontLabelEn(biz.headlineFont);
  const bLabel = fontLabelEn(biz.bodyFont);
  const parts: string[] = [];
  if (hd) parts.push(`Headlines / hook text should use ${hLabel} — ${hd}.`);
  if (bd) parts.push(`Body / supporting text should use ${bLabel} — ${bd}.`);
  const sharedTail = ` Render any Arabic text in this exact typographic character. This affects ONLY the typeface character of the text — it does NOT change the visual concept, composition, colors, or the creative mechanism in any way.`;
  if (mode === 'conceptual') {
    // نسخة مخفّفة: النص يبقى ثانوياً جداً وقد لا يظهر إطلاقاً.
    return `\n\n━━━━━━━━━━━━━━━━\nTYPOGRAPHY PREFERENCE (SECONDARY — conceptual mode)\n━━━━━━━━━━━━━━━━\n- Keep this mode's rule intact: the visual must work WITHOUT text and text stays minimal/secondary. Do NOT add big poster typography just because of this preference.\n- ONLY IF text appears at all: ${parts.join(' ')}${sharedTail}`;
  }
  return `\n\n━━━━━━━━━━━━━━━━\nBRAND TYPOGRAPHY (خطوط الهوية)\n━━━━━━━━━━━━━━━━\n- ${parts.join('\n- ')}${sharedTail}`;
}

/**
 * محرّك "محاور التنويع التجريدية" للمنتج المختار.
 * - لا يذكر أي غرض/دعامة مادية بالاسم إطلاقاً (لا وسادة/صنّارة/ثقل/غطاء/عمود...).
 * - كل "محور" هو زاوية تفكير تجريدية بحتة تدفع النموذج لابتكار موقف فيزيائي راقٍ
 *   مختلف في كل توليد، دون تلقينه فكرةً جاهزة يتشبّث بها ويكرّرها.
 * - الهدف: تنوّع حقيقي بلا تكرار، وحريّة إبداعية كاملة على نفس المبدأ (المنتج يبقى سليماً).
 */
export type ShowcaseAxis = { id: string; en: string; ar: string };
export const SHOWCASE_AXES: ShowcaseAxis[] = [
  { id: 'gravity',     ar: 'علاقة المنتج بالجاذبية', en: "this generation's concept should explore the product's relationship with GRAVITY and weightlessness — invent your own fresh physical situation around that idea" },
  { id: 'human',       ar: 'تفاعل إنساني/لمسة', en: "this generation's concept should explore a genuine HUMAN presence or touch interacting with the product — invent your own fresh, tasteful moment" },
  { id: 'light',       ar: 'الضوء والظل كقصة', en: "this generation's concept should let LIGHT and SHADOW carry the whole story around the product — invent your own fresh cinematic idea" },
  { id: 'scale',       ar: 'لعبة المقياس/التباين', en: "this generation's concept should play with SCALE, proportion or contrast around the product — invent your own fresh idea (never by deforming the product)" },
  { id: 'motion',      ar: 'حركة/طاقة محيطة', en: "this generation's concept should capture a sense of MOTION or energy frozen around the product — invent your own fresh dynamic idea" },
  { id: 'reveal',      ar: 'لحظة كشف/تتويج', en: "this generation's concept should be a REVEAL or coronation moment that elevates the product — invent your own fresh, original staging" },
  { id: 'material',    ar: 'ملمس/خامة محيطة', en: "this generation's concept should build a refined TEXTURE or material world around the product — invent your own fresh tactile idea" },
  { id: 'emotion',     ar: 'شعور/عاطفة مجرّدة', en: "this generation's concept should translate ONE pure EMOTION into a physical scene around the product — invent your own fresh, surprising idea" },
  { id: 'space',       ar: 'فراغ/هندسة/إطار', en: "this generation's concept should use NEGATIVE SPACE, geometry or framing to make the product monumental — invent your own fresh architectural idea" },
  { id: 'openreveal',  ar: 'فتح/كشف لطيف غير مُدمّر', en: "this generation's concept may use a GENTLE, NON-DESTRUCTIVE OPENING or REVEAL of the product itself — unlimited creativity in form and idea (e.g. an elegant layered reveal, a clean mirror-split into two pristine identical halves, an inner-world reveal, a graceful unfolding) that keeps the product appetizing, whole, and faithful to its identity — invent your own fresh, award-winning execution" },
  { id: 'open',        ar: 'حريّة تامّة', en: "this generation's concept is COMPLETELY OPEN — invent any original, never-seen, award-winning physical situation that fits this exact product" },
];

/** يختار محور تنويع تجريدياً بشكل حتمي حسب البذرة، ليختلف اتجاه التفكير بين التوليدات.
 *  المحاور مجرّدة تماماً (لا تسمّي أي غرض) فلا تُلقّن النموذج فكرة جاهزة يكرّرها. */
export function pickShowcaseAxis(seedNum: number): ShowcaseAxis {
  const n = SHOWCASE_AXES.length;
  const idx = ((seedNum % n) + n) % n;
  return SHOWCASE_AXES[idx];
}

/**
 * طبقة "عرض المنتج الإبداعي الراقي" (Premium Product Showcase).
 * - تُفعَّل حصراً عند اختيار منتج من مكتبة العميل (selectedProduct موجود).
 * - بدون منتج مختار → تُرجع "" فلا يتغيّر أي توليد إبداعي إطلاقاً (صفر أثر).
 * - تعمل في جميع الأنماط الخمسة، كطبقة تذييل عالية الأولوية.
 * - الفلسفة: استنباط روح "الانقلاب/بلا حدود" (تحوّل فيزيائي يصنع قصة) لكن بقيد صارم:
 *   المنتج يبقى سليماً 100% (نفس الشكل/الطبقات/الألوان/الهوية)، والتحوّل يقع في
 *   المحيط/الدعائم/الإضاءة/الظل فقط. مع خلفية موحّدة ناعمة بلون الهوية.
 * - seedNum يُنوّع التحوّل المُلهَم بين التوليدات حتى لا تتكرر النتائج.
 * - لا تلمس أمانة المنتج المختار (SELECTED ITEM LOCK يبقى ساري المفعول).
 */
function buildCleanShowcaseLayer(biz: Biz, seedNum: number, mode: string, type?: string): string {
  const picked = (biz.selectedProduct || '').trim();
  if (!picked) return ""; // بلا منتج مختار: لا حقن إطلاقاً
  // هل أدخل العميل سعراً حقيقياً؟ عندئذ نستثني منع عرض السعر (تتولّى طبقة شريط التواصل عرضه حرفياً).
  // المنع يبقى ضد اختراع أي سعر لم يُدخَل.
  const _hasRealPrice = !!((biz.contactPrice || '').trim());
  const hasProductImg = !!biz.productImage;
  const isInqilab = mode === 'inqilab';
  const axis = pickShowcaseAxis(seedNum);
  // قاعدة الهوية تختلف بحسب وجود صورة منتج مرفوعة:
  // - مع صورة: قفل هوية صارم (الغلاف الخارجي يطابق الصورة؛ أي داخل مكشوف يجب أن يكون امتداداً مقنعاً لنفس المنتج).
  // - بلا صورة: حرية تامّة في التخيّل (لا يوجد أصل مرجعي).
  const identityRule = hasProductImg
    ? `IDENTITY LOCK (a REAL photo of the product was uploaded — critical): the OUTER appearance of «${picked}» (its exact shape, colors, materials, texture, logo/identity, proportions) MUST faithfully match the uploaded photo. If the concept GENTLY OPENS or REVEALS the product, the revealed INTERIOR must be a believable, appetizing continuation of THIS exact same product (same materials/ingredients/identity) — NEVER a different item, NEVER another product, NEVER restyled into something else. The product must always remain unmistakably the SAME uploaded product.`
    : `IDENTITY FREEDOM (no product photo was uploaded): render «${picked}» from its description with full creative freedom; if the concept OPENS or REVEALS it, freely imagine a premium, appetizing, coherent interior for it. It must still read as ONE single coherent «${picked}», never turned into a different product.`;
  // ═══════════════════════════════════════════
  // قاعدة نِسَب الألوان 90/7/3 — حصراً عند رفع منتج من الكتالوج
  // تنطبق على 3 أنماط مرتبطة بالهوية فقط: الإبداعي + الانقلاب + بلا حدود.
  // المفاهيمي (conceptual) و"بلا قيود" (hurr) مستثنيان تماماً (حرية لونية كاملة).
  // حدّ لا استبدال: يوزّع ألوان الهوية في الخلفية/المحيط فقط، ولا يمسّ جسم/لون المنتج.
  // ملاحظة: هيمنة شبه مطلقة للون الرئيسي (90%) لهوية لونية شبه أحادية؛ يبقى لمسة مميّزة صغيرة (3%) لدعوة الفعل.
  // ═══════════════════════════════════════════
  const isBeforeAfter = type === 'beforeafter';
  // كاشف مأكولات محلي (نفس إشارات buildPromptCore) لتطبيق حالة "بعد" المناسبة للطعام
  const _foodHay = `${biz.field||''} ${biz.desc||''} ${picked}`.toLowerCase();
  const isFood = ['مطعم','مطاعم','كافيه','كافي','مقهى','قهوة','قهوه','كوفي','coffee','cafe','restaurant','food','مأكولات','ماكولات','وجبة','وجبات','برجر','برغر','burger','بيتزا','pizza','شاورما','بروست','دجاج','مشويات','مشاوي','ساندويتش','ساندوتش','sandwich','صمونة','صمون','حلويات','حلا','حلى','dessert','bakery','مخبوزات','معجنات','عصير','عصائر','مشروب','مشروبات','drink','juice','آيس كريم','ايس كريم','ice cream','فطور','غداء','عشاء','أكل','اكل','طبخ','مطبخ','dish','meal','كباب','فلافل','حمص','منيو','tea','شاي'].some(s=>_foodHay.includes(s));
  // استثناء "قبل/بعد": هذه الطبقة كانت تشدّد على "بطل واحد سليم كامل/طبق واحد" فتزاحم
  // تركيبة الإطارين (قبل↔بعد) ويميل النموذج لإنتاج صورة واحدة عادية. هنا نوضّح صراحةً
  // أن وجود حالتين (قبل/بعد) في إطار واحد مطلوب ولا يتعارض مع سلامة هوية المنتج.
  const beforeAfterClause = isBeforeAfter
    ? `\n\n━━━ BEFORE/AFTER COMPATIBILITY (نوع المحتوى = قبل/بعد) — أعلى أولوية لهذا النوع ━━━\n- This post's content type is BEFORE/AFTER. The boundaries below must NOT collapse the design into a single static product beauty-shot. A TWO-STATE composition (before ↔ after, via split / mirror / sequential flow within ONE frame) is REQUIRED and is the dominant idea.\n- "Product kept whole / single hero" means the product's OWN IDENTITY must never be deformed or shown as a different/damaged item — it does NOT mean you may only show one single state. Showing the same product (or its result) across the two before/after states is REQUIRED and fully allowed.\n${isFood ? '- FOOD CASE: the "AFTER" state MAY legitimately show the meal finished — an elegantly clean, near-empty plate/cup styled as classy proof of enjoyment. This is NOT "damaged/unappetizing product"; it is the intended after-state and is explicitly allowed here. The "BEFORE" state shows the same dish whole, fresh and mouth-watering.' : '- The contrast between the two states must be clearly visible; the product/result stays premium and faithful in the AFTER state.'}\n- Do NOT fake the contrast with a lighting/color-grade trick — both states share the same premium lighting; the difference comes from the SITUATION / STATE / RESULT.`
    : ``;
  const ratioModes = mode === 'conceptual_services' || mode === 'inqilab' || mode === 'dawaran';
  const colorRatioBlock = ratioModes
    ? `\n\nCOLOR RATIO DISCIPLINE — 90 / 7 / 3 (applies to the BACKGROUND, environment, lighting and surrounding props ONLY — because a product was picked from the client's library):\n- Distribute the brand identity palette by this professional ratio across the SCENE AROUND the product:\n  • 90% DOMINANT — the brand PRIMARY color (${biz.colors.p}) governs the main background / dominant surface and overall tone, with an almost monochromatic, overwhelmingly dominant presence.\n  • 7% SECONDARY — the brand SECONDARY color (${biz.colors.s}) carries subtle depth, shadow and supporting surfaces only.\n  • 3% ACCENT — the brand ACCENT color (${biz.colors.a}) is reserved for tiny high-impact highlights, sparks, and the call-to-action / key typographic accent ONLY.\n- This is a BALANCE guideline for the surrounding scene, NOT a literal pixel measurement — keep it tasteful, premium and ART-DIRECTED; never flat or evenly striped.\n- CRITICAL — this ratio NEVER recolors the product «${picked}» itself: the product keeps its EXACT own colors, material and identity. The 90/7/3 applies strictly to the background/atmosphere/lighting/props around it, never to the product body.\n- This ratio is a COLOR-BALANCE boundary only; it does NOT replace or weaken the chosen style's creative mechanism, mood, concept or storytelling — the style stays fully itself.`
    : ``;
  // قيد الفتح/الكشف: للانقلاب لطيف غير مُدمّر فقط؛ لبقية الأنماط لا تُفرض آلية فتح إطلاقاً (شخصية النمط هي الحاكمة).
  const openingClause = isInqilab
    ? `If — and only if — the chosen INQILAB transformation involves OPENING or REVEALING «${picked}» itself, that opening MUST stay GENTLE and NON-DESTRUCTIVE (an elegant layered reveal, a clean cross-section, a pristine split into identical appetizing halves) — never violent tearing, shattering, or crushing of the product body.`
    : `Do NOT force any opening/reveal of «${picked}» — let the chosen style's OWN creative mechanism decide the concept. Any reveal, if it happens at all, must stay gentle and faithful to the product.`;
  return `\n\n━━━━━━━━━━━━━━━━━━\nPRODUCT SHOWCASE — SHARED BOUNDARIES ONLY (a REAL product «${picked}» was picked from the client's library)\n━━━━━━━━━━━━━━━━━━\nIMPORTANT — THIS LAYER DOES NOT REPLACE THE CHOSEN STYLE: the selected creative style above keeps FULL command of the concept, mechanism, mood and storytelling. Each style must stay clearly itself — do NOT collapse every style into the same look. This layer only adds the non-negotiable product-integrity boundaries below; the BACKGROUND, palette, environment, lighting mood and composition stay FULLY FREE and are driven entirely by the chosen style's own personality and creative mechanism — there is NO forced uniform backdrop and NO forced brand-color background here.\n\nBOUNDARY 2 — PRODUCT IDENTITY:\n- ${identityRule}\n- Do NOT turn the product INTO another object or a different product, and do NOT restyle/regenerate its identity into something no longer recognizably «${picked}». Do NOT make it look damaged, dirty, spoiled, rotten, raw, or unappetizing.${isBeforeAfter && isFood ? " EXCEPTION for BEFORE/AFTER: the AFTER state showing the dish happily finished (an elegant, clean, near-empty plate/cup) is allowed and is NOT considered 'damaged/spoiled' — it is the intended classy after-state." : ""}\n\nBOUNDARY 3 — OPENING DISCIPLINE:\n- ${openingClause}\n- No violent destruction of the product body (no explosions, shattering, debris, burning, aggressive tearing or crushing of «${picked}» itself).\n\nWITHIN THESE BOUNDARIES THE CHOSEN STYLE IS FULLY FREE — its own mechanism, surroundings, staging, background, color palette, lighting, shadow, framing, physics, scale, and emotional concept all stay exactly as that style dictates. The product «${picked}» stays the faithful hero${isBeforeAfter ? " (its identity never deformed) — but a clear BEFORE↔AFTER two-state composition is REQUIRED here, NOT a single static shot" : ", kept whole"}; the background is free and chosen by the style (no uniform brand-color backdrop is imposed).\nVARIETY ANGLE FOR THIS GENERATION (a thinking direction only, never a prop to copy): ${axis.en}.${beforeAfterClause}${colorRatioBlock}\n\nTEXT — STRICT FACT DISCIPLINE (read carefully, this is critical):\n- The emotional HOOK / headline is CREATIVE and FREE: you MAY write any short, elegant, attractive Arabic marketing hook (this is the ONLY place invented copy is allowed).\n- HOOK SENTIMENT POLARITY (mandatory, does NOT limit creativity): the hook must leave a POSITIVE, appetizing, encouraging impression about the product — it must attract, never repel. Never describe the product or its effect with a negative/off-putting word even as wordplay. If a phrase could read negatively (e.g. «ثقيل على القلب/المزاج», «يتعب», «ممل»), flip it to its positive, inviting counterpart (e.g. «خفيف على القلب», «خفيف على المزاج», «يُنعش المزاج», «يطمئن القلب»). This is a direction for sentiment only — NOT a fixed word list, and it does NOT restrict the hook's style, tone, or creative freedom in any other way.\n- The product NAME may be shown exactly as given: «${picked}».\n${_hasRealPrice ? `- PRICE: a REAL price was provided by the client and will be placed in the dedicated contact strip at the bottom-left. Do NOT invent, alter, or add ANY other price/number; only the provided price is allowed and it is handled by the contact strip layer below.\n` : `- PRICE: do NOT invent, guess, or display ANY price, number, currency, or "SAR/ريال" figure. A price was NOT provided. Show NO price at all.\n`}- SPECS / INGREDIENTS / FEATURES / BADGES: do NOT invent or display ANY ingredient, spec, weight, percentage, icon-badge, or feature line (e.g. "100% beef", "double cheese", "fresh daily"). None were provided. Show NO spec lines and NO ingredient badges whatsoever.\n- When in doubt about any fact, OMIT it. Showing only the product name + one creative hook is the correct, premium result. Never fabricate a single fact.\n- Do NOT translate any description into busy visual elements or extra scene objects. Words stay as clean minimal typography over the design — never drawn as a scene. Let the product breathe.`;
}

/**
 * قائمة العملات المدعومة (المصدر الوحيد المشترك بين الواجهة ومحرّك البرومبت).
 * id = الرمز المخزَّن في قاعدة البيانات؛ symbol = ما يُعرض على التصميم؛ ar/en تسميات للواجهة.
 */
export type CurrencyOption = { id: string; symbol: string; ar: string; en: string };
export const CURRENCY_OPTIONS: CurrencyOption[] = [
  { id: "SAR", symbol: "ر.س",  ar: "ريال سعودي",   en: "Saudi Riyal" },
  { id: "AED", symbol: "د.إ",  ar: "درهم إماراتي", en: "UAE Dirham" },
  { id: "KWD", symbol: "د.ك",  ar: "دينار كويتي",  en: "Kuwaiti Dinar" },
  { id: "QAR", symbol: "ر.ق",  ar: "ريال قطري",    en: "Qatari Riyal" },
  { id: "BHD", symbol: "د.ب",  ar: "دينار بحريني", en: "Bahraini Dinar" },
  { id: "OMR", symbol: "ر.ع",  ar: "ريال عماني",   en: "Omani Rial" },
  { id: "USD", symbol: "$",    ar: "دولار أمريكي", en: "US Dollar" },
  { id: "EUR", symbol: "€",    ar: "يورو",         en: "Euro" },
];

/** رمز العرض المقابل لمعرّف العملة (يُرجع المعرّف نفسه إن لم يوجد). */
export function currencySymbol(currencyId?: string | null): string {
  const id = (currencyId || '').trim();
  if (!id) return '';
  const found = CURRENCY_OPTIONS.find(c => c.id === id);
  return found ? found.symbol : id;
}

/**
 * طبقة "شريط معلومات التواصل" أسفل يسار التصميم.
 * - تُفعَّل فقط عند وجود أي من: السعر / الهاتف / الموقع (تأتي من منتج الكتالوج المختار).
 * - بدون أيٍّ منها → "" فلا أثر إطلاقاً على التوليد، ويبقى الشعار في مكانه الطبيعي.
 * - عند التفعيل: يُطلب وضع الشعار + المعلومات معاً في أسفل اليسار، السعر بنفس سطر العنصر الأعلى.
 * - القيم تُعرض حرفياً كما أدخلها العميل (لا اختراع، لا تعديل أرقام).
 */
function buildContactStripLayer(biz: Biz): string {
  const price = (biz.contactPrice || '').trim();
  const sym = currencySymbol(biz.contactCurrency);
  const phone = (biz.contactPhone || '').trim();
  const website = (biz.contactWebsite || '').trim();
  if (!price && !phone && !website) return ""; // لا شيء مُدخل → صفر أثر

  const priceText = price ? (sym ? `${price} ${sym}` : price) : '';
  const lines: string[] = [];
  // السعر في الأعلى بنفس السطر (الأبرز)، ثم الهاتف، ثم الموقع — فوق بعضها أسفل اليسار.
  if (priceText) lines.push(`PRICE LINE (top, most prominent): "${priceText}"`);
  if (phone) lines.push(`PHONE LINE: "${phone}"`);
  if (website) lines.push(`WEBSITE LINE: "${website}"`);
  const itemsBlock = lines.map(l => `  • ${l}`).join('\n');
  const logoClause = biz.logo
    ? `- Place the brand LOGO together with this info block at the BOTTOM-LEFT corner (logo beside or just above the lines), as a tidy small lockup — exactly like a real social-media post footer. The logo here is REQUIRED because contact info is shown.`
    : `- Place this info block neatly at the BOTTOM-LEFT corner as a clean small footer lockup.`;

  return `\n\n━━━━━━━━━━━━━━━━━━\nCONTACT / PRICE STRIP — BOTTOM-LEFT (client provided REAL info — render it EXACTLY, highest text priority)\n━━━━━━━━━━━━━━━━━━\n- Render the following client-provided lines EXACTLY as written, VERBATIM — do NOT translate, reformat, round, localize, abbreviate, or alter a single character or digit:\n${itemsBlock}\n- Stack these lines on top of each other at the BOTTOM-LEFT of the design, small, clean, perfectly legible (high contrast against whatever is behind them — add a subtle scrim/shadow if needed for readability).\n${logoClause}\n- This footer lockup is a small, refined overlay; it MUST NOT dominate the composition, cover the product, or fight the headline. Keep it understated and professional.\n- These are the ONLY price/phone/website values allowed in the whole design. Do NOT invent, add, duplicate, or modify any other number, price, currency, or contact detail anywhere else.\n- The chosen creative style still fully governs the rest of the design; this strip is only a bottom-left footer overlay.`;
}

export function buildPrompt(idea: string, type: string, mode: string, plat: string, biz: Biz, testimonialText?: string, offerText?: string, langOptions?: LangOptions): string {
  const core = buildPromptCore(idea, type, mode, plat, biz, testimonialText, offerText, langOptions);
  // طبقة خطوط الهوية (اختيارية): "" عند عدم الاختيار → صفر تغيير.
  const fontBlock = buildFontLayer(biz, mode);
  // طبقة عرض المنتج النظيف (تُفعَّل حصراً عند اختيار منتج من المكتبة): "" بدونه → صفر أثر.
  const _showcaseSeed = (langOptions && typeof langOptions.seed === 'number')
    ? langOptions.seed
    : hashSeed(`${idea||''}|${biz.name||''}|${biz.field||''}`);
  // الملكي + منتج كتالوج: نُلغي طبقة عرض المنتج الثقيلة (SHOWCASE) لأن برومبت الملكي ضخم أصلاً
  // ويتجاوز حد 32,000 حرف عند إضافتها. بروتوكول الصورة المقدسة داخل الملكي (productImageNoteKing)
  // + سطر قفل المنتج المصغّر يؤديان وظيفتها. هذا الإلغاء محصور حصراً في (الملكي + selectedProduct).
  const _kingCatalog = mode === 'king' && !!((biz.selectedProduct||'').trim());
  const cleanShowcaseBlock = _kingCatalog ? "" : buildCleanShowcaseLayer(biz, _showcaseSeed, mode, type);
  // طبقة اللغة (تُحقن فقط لغير العربية): تتحكم في نظام الكتابة والاتجاه والنص المرئي المقفل
  // دون أي مساس بالتوجيه الفني/التكوين/الألوان. للعربية تُرجع "" فيبقى المسار كما هو.
  const langBlock = (langOptions && langOptions.lang)
    ? buildLangTextBlock(langOptions.lang, langOptions.visibleTexts)
    : "";
  // طبقة عزل ألوان الشعار: عند رغبة العميل بألوان الهوية فقط (useLogoColors===false) ووجود شعار،
  // نُلحق تعليمة قاطعة تَجُبّ أي استخراج/استلهام لألوان الشعار في أي نمط.
  // نمط "بلا قيود" (hurr) مستثنى تماماً من فرض ألوان الهوية: حرية لونية كاملة
  // (طبقة COLOR FREEDOM OVERRIDE داخل الكتلة هي المسؤولة عن عزل ألوان الشعار).
  // طبقة شريط التواصل أسفل اليسار (تُفعَّل فقط عند وجود سعر/هاتف/موقع): تُلحق أخيراً بأعلى أولوية نصية.
  const contactBlock = buildContactStripLayer(biz);
  if (mode !== 'hurr' && biz.logo && biz.useLogoColors === false) {
    const isolation = `\n\n━━━━━━━━━━━━━━━━━━\nBRAND-ONLY COLOR OVERRIDE — HIGHEST PRIORITY (overrides any earlier color instruction)\n━━━━━━━━━━━━━━━━━━\n- The client requested IDENTITY COLORS ONLY. Do NOT extract, sample, derive, or echo ANY color from the logo.\n- The logo's own colors and gradients MUST stay confined strictly inside the logo mark itself, shown in its original colors.\n- Every other color in the entire design (background, lighting, reflections, typography, accents, environment, props, shadows) MUST come EXCLUSIVELY from the brand identity palette: primary ${biz.colors.p}, secondary ${biz.colors.s}, accent ${biz.colors.a}.\n- If any earlier instruction said to extract the logo's palette or emotional color identity, IGNORE it — this override wins.`;
    return core + isolation + fontBlock + langBlock + cleanShowcaseBlock + contactBlock;
  }
  return core + fontBlock + langBlock + cleanShowcaseBlock + contactBlock;
}

function buildPromptCore(idea: string, type: string, mode: string, plat: string, biz: Biz, testimonialText?: string, offerText?: string, langOptions?: LangOptions): string {
  // الأنماط الأربعة المعتمدة فقط (تم حذف الأنماط القديمة الملغاة)
  const isConceptual=mode==='conceptual';
  const isInqilab=mode==='inqilab';
  const isDawaran=mode==='dawaran';
  // التدوير الحتمي لآلية الانقلاب: بذرة صريحة (رقم التوليد) إن وُجدت، وإلا هاش الفكرة+النشاط.
  const _seedNum = (langOptions && typeof langOptions.seed === 'number')
    ? langOptions.seed
    : hashSeed(`${idea||''}|${biz.name||''}|${biz.field||''}`);
  // ============================================================
  // منع مشروط لآلية "قبل/بعد" داخل الانقلاب/بلا حدود:
  // يُمنع التحوّل التلقائي "قبل/بعد" حصراً عندما (اختار العميل عنصراً من مكتبته
  // + نوع النشاط منتج) وليس نوع المحتوى نفسه "beforeafter". في هذه الحالة فقط
  // نستبعد الآلية من التدوير لئلا يظهر المنتج المختار بهيئة "قبل/بعد".
  // أما الخدمات وغير المختارين ونوع المحتوى "قبل/بعد" الصريح فتبقى الآلية متاحة.
  // ============================================================
  const _hasPickedItem = !!((biz.selectedProduct||'').trim());
  const _isProductBiz = biz.heroType!=='service';
  const _blockBeforeAfterMech = _hasPickedItem && _isProductBiz && type!=='beforeafter';
  const inqilabMech = pickInqilabMechanism(_seedNum, _blockBeforeAfterMech ? ['beforeafter'] : []);
  const hasProductImg = !!biz.productImage;
  const targetMechanismBlock = buildTargetMechanismBlock(inqilabMech, hasProductImg);
  const isConceptualServices=mode==='conceptual_services';
  const isHurr=mode==='hurr';
  const isKing=mode==='king';
  const isHarmony=mode==='harmony';
  const pf=PLATS.find(p=>p.id===plat) as PlatItem;
  const tName=TN[type]||type;
  let tRule=TI[type]||TI.snap;
  // نص شهادة العميل يدخله المستخدم بنفسه — يُحقن حرفياً ولا يُختلق إطلاقاً
  if(type==='testimonial' && testimonialText && testimonialText.trim()){
    tRule=`${tRule}\n- نص شهادة العميل الحقيقي (استخدمه حرفياً دون تغيير المعنى، ولا تختلق أي رأي آخر): «${testimonialText.trim()}»`;
  }
  // تفاصيل العرض السعري يدخلها المستخدم بنفسه — تُحقن حرفياً (اسم المنتج/الخدمة/الاشتراك + السعر السابق + السعر الحالي)
  // ولا تُختلق أي أسعار من عند النموذج إطلاقاً.
  const hasOffer = type==='offer' && offerText && offerText.trim().length>0;
  if(hasOffer){
    tRule=`${tRule}\n- تفاصيل العرض الحقيقية (استخدمها حرفياً كما كتبها صاحب النشاط؛ لا تخترع أي سعر أو رقم من عندك): «${offerText!.trim()}»\n- إن ذُكر سعران: أظهر السعر السابق صغيراً ومشطوباً، والسعر الحالي بارزاً وواضحاً. وإن ذُكر اسم منتج/خدمة/اشتراك محدد فاجعله بطل العرض.`;
  }
  const isService=biz.heroType==='service';
  // كاشف المأكولات: يحدد نشاطات الطعام/المشروبات لتطبيق منطق قبل/بعد الخاص بالطعام
  const isFood=(():boolean=>{
    const hay=`${biz.field||''} ${biz.desc||''} ${idea||''} ${biz.selectedProduct||''}`.toLowerCase();
    const foodSignals=['مطعم','مطاعم','كافيه','كافي','مقهى','قهوة','قهوه','كوفي','coffee','cafe','restaurant','food','مأكولات','ماكولات','وجبة','وجبات','برجر','برغر','burger','بيتزا','pizza','شاورما','بروست','دجاج','مشويات','مشاوي','ساندويتش','ساندوتش','sandwich','صمونة','صمون','حلويات','حلا','حلى','dessert','bakery','مخبوزات','معجنات','عصير','عصائر','مشروب','مشروبات','drink','juice','آيس كريم','ايس كريم','ice cream','فطور','غداء','عشاء','أكل','اكل','طبخ','مطبخ','dish','meal','كباب','فلافل','حمص','منيو','tea','شاي'];
    return foodSignals.some(s=>hay.includes(s));
  })();

  // ============================================================
  // الاستناد التلقائي الذكي لوصف النشاط عند ضعف الفكرة
  // (يشمل المنتجات والخدمات ووكالة التسوّق الحر). يعمل على *مدخل* الفكرة فقط.
  // ============================================================
  // شهادة العميل لها أساسها الخاص (نص الرأي) ولا تحتاج استناداً للوصف.
  // العنصر المختار من المكتبة (إن وُجد): يصبح بطل التصميم المحدد ويتجاوز اختيار صنف وهمي من الوصف.
  const picked = (biz.selectedProduct||'').trim();
  const weakIdea = !picked && type!=='testimonial' && isWeakIdea(idea, type, biz);
  // الفكرة الفعّالة المُمرّرة لكل الأنماط: إن ضعفت، نوجّه نحو اختيار صنف من وصف النشاط.
  let effectiveIdea = (idea||'').trim();
  if(picked){
    const noun = isService ? 'الخدمة' : 'المنتج';
    // الملكي + كتالوج: نسخة قفل مصغّرة جداً (سطران) لتفادي تجاوز حد 32,000 حرف.
    // باقي الأنماط: النسخة الكاملة كما هي (آمنة تحت الحد).
    const lockBlock = isKing
      ? `\n\n━━━ SELECTED ITEM LOCK ━━━\n- ${noun} المحدد لهذا التصميم هو حصراً: «${picked}» — اجعله بطل التصميم الوحيد، واعرضه بأمانة كما في الصورة المرفوعة دون تحريف لهويته. استخدم اسمه حرفياً كوحدة واحدة لا تُجزّأ، وممنوع اختراع أو استبدال أي صنف آخر.`
      : `\n\n━━━━━━━━━━━━━━━━━━\nSELECTED ITEM LOCK — العنصر المختار من مكتبة العميل (أعلى أولوية)\n━━━━━━━━━━━━━━━━━━\n- ${noun} المحدد لهذا التصميم هو حصراً: «${picked}» — اجعله بطل التصميم الملموس الوحيد.\n- ممنوع منعاً باتاً اختراع أو إضافة أي منتج/خدمة أخرى غير المذكور أعلاه (لا تخمين من الوصف العام).\n- إن وُرّدت صورة منتج، فهي تخصّ هذا العنصر بالذات — اعرضه بأمانة دون تحريف لهويته.\n━━━ PRODUCT NAME INTEGRITY (احترام اسم المنتج كوحدة واحدة) ━━━\n- اسم العنصر «${picked}» وحدة لغوية واحدة لا تُجزّأ ولا يُعاد تفسيرها. استخدمه حرفياً كما هو فقط.\n- ممنوع منعاً باتاً تفكيك الاسم إلى كلمات منفصلة ثم إعادة تركيبها كصنف آخر (مثال حاسم: «تشيز برجر / Cheeseburger» تعني برجر بالجبن، وليست إطلاقاً «تشيز كيك / Cheesecake»؛ «هوت دوغ» ليس كلباً؛ وهكذا).\n- ممنوع وصف العنصر بأنه — أو يشبه، أو «نسخة من»، أو «مزيج بين» — أي صنف غير المذكور في اسمه. التزم بالفئة التي يدل عليها الاسم نصاً وصورةً.\n- This rule applies to ALL copy (headline, subline, scene text) and ALL content types. Treat the product name as an atomic, literal token; never re-interpret it into a different food/item category. When in doubt, follow the reference photo and the literal name.`;
    // إن كتب المستخدم فكرة حقيقية ندمجها مع قفل العنصر؛ وإلا نجعل العنصر هو الفكرة.
    const userIdea = (idea||'').trim();
    effectiveIdea = (userIdea && !isWeakIdea(userIdea, type, biz))
      ? `${userIdea}${lockBlock}`
      : `صمّم حول ${noun} المحدد: «${picked}»${lockBlock}`;
  } else if(weakIdea){
    const descTxt=(biz.desc||'').trim();
    const noun = isService ? 'خدمة' : 'منتج';
    const nounAcc = isService ? 'خدمةً واحدة' : 'منتجاً واحداً';
    // طبقة IDEA GROUNDING تُلحق بـ idea نفسها لتصل لكل الأنماط عبر Post Goal المضمون
    const grounding = descTxt
      ? `\n\n━━━━━━━━━━━━━━━━━━\nIDEA GROUNDING — AUTO-DERIVE FROM BUSINESS (الفكرة غير محددة)\n━━━━━━━━━━━━━━━━━━\n- المستخدم لم يكتب فكرة محددة. لا تنتج تصميماً عاماً أو شعاراً مجرداً.\n- اختر تلقائياً ${nounAcc} مُحدّدة من وصف النشاط التالي واجعلها بطل التصميم الملموس: «${descTxt}».\n- إن ذُكرت عدة أصناف في الوصف، اختر واحداً مميّزاً وركّز عليه بالكامل (لا تخلطها كلها في إطار واحد).\n- التزم بفئات/أصناف وردت فعلاً في الوصف. ممنوع اختراع علامة تجارية أو موديل أو منتج محدد بالاسم غير مذكور (مثلاً لا تخترع اسم/رقم هاتف معيّن إن لم يُذكر)؛ إن كان الوصف عاماً فصوّر الفئة بشكل عام دون ادعاء منتج بعينه.\n- نوّع الاختيار بين التوليدات قدر الإمكان حتى لا يتكرر نفس الصنف دائماً.\n- استخرج تفاصيل ملموسة (المكوّنات/الميزة/لحظة الاستخدام) من الوصف لإثراء المشهد، مع الالتزام بنوع المحتوى (${tName}).`
      : `\n\n━━━━━━━━━━━━━━━━━━\nIDEA GROUNDING — AUTO-DERIVE FROM BUSINESS (الفكرة غير محددة)\n━━━━━━━━━━━━━━━━━━\n- المستخدم لم يكتب فكرة محددة ولا يوجد وصف تفصيلي. استنتج ${nounAcc} محددة ومنطقية تناسب ${isService?'نشاطاً خدمياً':'نشاطاً يبيع منتجات'} واجعلها بطل التصميم الملموس، ملتزماً بنوع المحتوى (${tName}).`;
    const baseIdea = descTxt
      ? `اختر تلقائياً ${nounAcc} محددة من وصف النشاط واجعلها بطل التصميم: «${descTxt}»`
      : `اختر تلقائياً ${nounAcc} محددة تناسب ${isService?'نشاطاً خدمياً':'نشاطاً يبيع منتجات'} واجعلها بطل التصميم`;
    effectiveIdea = `${baseIdea}${grounding}`;
  }
  // إعادة تعيين idea لتستفيد منها جميع الأنماط (Post Goal + اختيار الصنف الأقرب)
  idea = effectiveIdea;

  // ============================================================
  // حارس السلع المستعملة الفاخرة (preloved / second-hand)
  // يمنع تجسيد "المستعمل" كقماش بالٍ أو نمط نصف قديم/نصف جديد.
  // يُحقن في idea ليصل لكل الأنماط عبر Post Goal المضمون.
  // ============================================================
  {
    const haystack = `${idea||''} ${biz.desc||''} ${biz.field||''}`.toLowerCase();
    const prelovedSignals = ['preloved','pre-loved','pre loved','second-hand','second hand','secondhand','used','vintage','thrift','resale','re-sale','consignment','مستعمل','مستعملة','مستعمله','مستعملات','قديم','قديمة','مستخدم سابقا','مستخدمة سابقا','إعادة بيع','اعادة بيع','قصة ثانية','قصة جديدة','حياة جديدة','خزانة','خزانتك','بريلوفد'];
    const isPreloved = prelovedSignals.some(s=>haystack.includes(s));
    if(isPreloved){
      idea = `${idea}\n\n━━━ PRELOVED / SECOND-HAND CONDITION GUARD (حارس السلع المستعملة الفاخرة) ━━━\n- "مستعمل/preloved" يصف نموذج العمل لا حالة المنتج البصرية: اعرض المنتج دائماً نظيفاً سليماً فاخراً وكأنه جديد ومرغوب، كعرض بوتيك راقٍ.\n- ممنوع إظهار المنتج (أو أي جزء منه) بالياً/ممزقاً/مهترئاً/متّسخاً/مغبّراً/باهتاً/مبقّعاً/رثّاً، وممنوع تركيب "قبل/بعد" يقابل نسخة قديمة ممزقة بأخرى جديدة.\n- مسموح: آليات التحوّل الإبداعية غير المُتلِفة (الكشف، الفتح، الانقسام المرآوي، التجميد الأنيق، التشكّل، الضوء، الانعكاس، الظل، الفضاء السلبي) ما دامت لا تُظهره قديماً أو تالفاً.\n- The ONLY forbidden visual is a ragged/dusty/torn/stained/disintegrating item; elegant non-destructive transformation stays allowed. The item must always look immaculate and like-new.`;
    }
  }

  // كتلة تكيّف نوع المحتوى للأنماط المفاهيمية (الانقلاب/الدوران) — تُضاف فوق المحرك المفاهيمي دون استبداله
  const conceptualTypeLayer=(():string=>{
    const t=testimonialText && testimonialText.trim() ? testimonialText.trim() : '';
    if(type==='testimonial'){
      return `\n━━━━━━━━━━━━━━━━━━\nCONTENT-TYPE LAYER — TESTIMONIAL (شهادة عميل)\n━━━━━━━━━━━━━━━━━━\nThis is a CUSTOMER TESTIMONIAL post. Keep the full conceptual mechanism and the product as hero, but ALSO integrate a real customer quote as a meaningful typographic element woven INTO the conceptual scene (not a separate billboard).\n${t?`- Use this EXACT customer quote VERBATIM (do not alter its meaning, do not invent any other opinion): «${t}»`:`- No quote text was provided — do NOT fabricate any customer opinion. Render a tasteful empty quote treatment or focus on the conceptual visual only.`}\n- The quote must feel authentic and trustworthy; pair it with the conceptual metaphor so the transformation visually proves the customer's words.\n- ABSOLUTELY FORBIDDEN: inventing, paraphrasing, or adding any review/opinion the user did not write.`;
    }
    if(type==='beforeafter'){
      // لغة الوسوم المرئية «قبل/بعد» تتبع لغة العميل المختارة:
      // الإنجليزية → BEFORE/AFTER ، والعربية (خط الأساس المحمي) → قبل/بعد كما كانت تماماً.
      const _baIsEn = langOptions?.lang === 'en';
      const _afterLabel = _baIsEn ? 'AFTER' : 'بعد';
      const _beforeLabel = _baIsEn ? 'BEFORE' : 'قبل';
      // توجيه صريح يُلزم النموذج برسم الوسمين بلغة العميل لو ظهرت أي تسمية نصية للحالتين.
      const _baLabelClause = _baIsEn
        ? `\n- ON-DESIGN STATE LABELS: if any short text label marks the two states, it MUST be written in ENGLISH — use «AFTER» for the TOP half and «BEFORE» for the BOTTOM half. NEVER write these labels in Arabic (do NOT print «قبل» or «بعد»).`
        : `\n- وسوم الحالتين على التصميم: إن ظهرت تسمية نصية قصيرة للحالتين فاكتبها بالعربية — «بعد» للنصف العلوي و«قبل» للنصف السفلي.`;
      const baCommon = `\n━━━━━━━━━━━━━━━━━━\nCONTENT-TYPE LAYER — BEFORE / AFTER (قبل / بعد)\n━━━━━━━━━━━━━━━━━━\nThis is a BEFORE/AFTER post. Express the transformation AS a single-frame composition that reads as before↔after within ONE image. Make the contrast between the two states the dominant visual metaphor. Keep it realistic and balanced; a short headline may summarize the result.\n- LAYOUT — MANDATORY HORIZONTAL STACK (top over bottom): The two states MUST be divided by a HORIZONTAL seam into an UPPER half and a LOWER half, one ON TOP OF the other. Place the \"${_afterLabel}\" (النتيجة) state in the TOP half and the \"${_beforeLabel}\" state in the BOTTOM half. The divider/seam line runs HORIZONTALLY across the middle of the frame.\n- STRICTLY FORBIDDEN: a vertical left-vs-right split, a side-by-side composition, or a diagonal split. The split is ALWAYS horizontal (top/bottom), never vertical.${_baLabelClause}`;
      // قاعدة حاسمة مشتركة: التباين يأتي من الموقف/النتيجة لا من تعتيم الإضاءة
      const noLightingTrick = `\n- CRITICAL — DO NOT fake the before/after using a LIGHTING or COLOR-GRADE trick: never make the "BEFORE" half darker, greyer, desaturated, dim, cold, or lower-contrast while the "AFTER" half is bright/golden. Both halves MUST share the SAME high-quality lighting, exposure, saturation and clarity. The product/subject must look equally premium, well-lit and appetizing in BOTH halves. The difference must come from the SITUATION / STATE / RESULT — NOT from dimming or color-grading one side. (Exception: only when the service itself IS lighting/photography/retouching/decor, the lighting change is the actual deliverable.)`;
      if(isFood){
        // مأكولات: قبل = وجبة كاملة شهية + عميل متشوّق ؛ بعد = عميل سعيد والوجبة انتهت بأناقة
        return `${baCommon}\n- FOOD BEFORE/AFTER: "BEFORE" = the complete, fresh, beautifully-lit, mouth-watering dish/meal/drink served in front of an eager, hungry, delighted customer (the food is whole and untouched, looking irresistible). "AFTER" = the SAME customer now happy and satisfied AFTER eating, with the meal finished — an elegantly empty or near-empty clean plate/cup that signals how delicious it was.\n- A finished, CLEAN, professionally-styled empty plate (a few tasteful crumbs are fine) is ALLOWED and desired as proof of enjoyment — it must look classy and intentional, NEVER a messy, dirty, sloppy or unappetizing pile of leftovers.\n- The food shown in the "BEFORE" half must always look premium and appetizing (never spoiled, stale or bad).${noLightingTrick}`;
      }
      if(isService){
        // خدمة: قبل = الموقف/الحالة قبل أداء الخدمة ؛ بعد = النتيجة + رضا العميل
        return `${baCommon}\n- SERVICE BEFORE/AFTER: "BEFORE" = the situation/problem or the customer's subject BEFORE the service is performed (e.g. messy hair, dirty car, dull skin, disordered room, broken device, the need/problem moment). "AFTER" = the RESULT once the service is finished — the same subject visibly improved — with a satisfied, happy customer. The service/brand is the agent of that positive change.${noLightingTrick}`;
      }
      // منتج مادي (غير طعام): قبل = الموقف/الحاجة قبل ظهور المنتج ؛ بعد = النتيجة + المنتج بأبهى صورة
      return `${baCommon}\n- PRODUCT BEFORE/AFTER (physical goods): "BEFORE" = the customer's situation, need or problem BEFORE the product appears (the gap/struggle/mood WITHOUT the product — do not show the product, or show only the un-helped context). "AFTER" = the RESULT after the product: the SAME product at its most pristine, premium best, with the customer satisfied and delighted.\n- ABSOLUTELY FORBIDDEN: showing the product itself as broken, cracked, worn-out, ragged, dusty, faded, damaged, or an inferior/old version. The product must NEVER look bad — a bad-looking product wrongly implies the brand sells bad products. The product's own form always stays intact and flawless. The contrast comes from the customer's situation/result, not from degrading the product.${noLightingTrick}`;
    }
    if(type==='offer'){
      const offerLine = (offerText && offerText.trim().length>0)
        ? `\n- REAL OFFER DETAILS — use VERBATIM as written by the business owner; do NOT invent any price or number: «${offerText.trim()}»\n- If two prices are present, render the OLD price small + struck-through and the NEW price prominent. If a specific product/service/subscription name is given, make it the hero of the offer.`
        : `\n- No explicit offer details were provided — do NOT fabricate concrete prices. Use a tasteful generic price-offer treatment focused on the value proposition.`;
      return `\n━━━━━━━━━━━━━━━━━━\nCONTENT-TYPE LAYER — PRICE OFFER (عرض سعري)\n━━━━━━━━━━━━━━━━━━\nThis is a PRICE OFFER post. Keep the conceptual mechanism, but integrate ONE clear price anchor as an elegant typographic element within the scene (old price struck-through small, new price prominent) plus a single subtle scarcity cue. Do NOT clutter the concept.${offerLine}`;
    }
    if(type==='faq'){
      const subjectWord = isService ? 'الخدمة' : (isFood ? 'الصنف' : 'المنتج');
      return `\n━━━━━━━━━━━━━━━━━━\nCONTENT-TYPE LAYER — Q&A / OBJECTION BREAK (سؤال وجواب)\n━━━━━━━━━━━━━━━━━━\nThis is a Q&A post. The defining requirement of this content type is that BOTH a QUESTION and its ANSWER must appear as TWO distinct, readable typographic elements composed into the design — this is NON-NEGOTIABLE.\n- STRUCTURE (MANDATORY): render a clear QUESTION as the prominent top/hero line (it raises a real, relatable objection or curiosity tied to the idea), AND a clear ANSWER as a distinct supporting line placed elsewhere in the frame (e.g. lower area) that confidently breaks the objection / resolves the curiosity in favour of the ${subjectWord}.\n- The QUESTION and ANSWER must be VISUALLY DIFFERENTIATED (size, weight, position, or a subtle Q/A cue) so the viewer instantly reads it as a question followed by its reply — NOT as a single headline plus a subtitle.\n- The ANSWER must be a real reassuring sentence/benefit — it is FORBIDDEN to use the product/service NAME alone (e.g. \"تشيز برجر\") as the answer. The name may appear, but the answer itself must be a persuasive reply, not just a label.\n- Keep both lines short, punchy and in the brand's chosen language; let the conceptual metaphor and the ${subjectWord} (kept as hero) visually support the answer.\n${isService?`- SERVICE Q&A: frame the question around a common hesitation about the service (price, time, trust, result) and answer it with the concrete reassurance/benefit the service delivers.`:`- PRODUCT Q&A: frame the question around a common hesitation about the ${subjectWord} (worth it, quality, taste, value) and answer it with the concrete reason it IS worth it.`}\n- Do NOT fabricate specific prices, numbers, guarantees, or claims the user did not provide; keep the answer benefit-led and honest.`;
    }
    if(type==='carousel'){
      const heroWord = isService ? 'the chosen SERVICE' : 'the chosen PRODUCT';
      return `\n━━━━━━━━━━━━━━━━\nCONTENT-TYPE LAYER — CAROUSEL (كاروسيل)\n━━━━━━━━━━━━━━━━\nThis is the COVER of a carousel: a scroll-stopping conceptual hero frame that invites swiping. Keep one dominant metaphor centred on ${heroWord} as the visible hero (do NOT make a generic abstract cover); leave breathing room and a subtle swipe cue implying more slides follow.`;
    }
    if(type==='launch'){
      return `\n━━━━━━━━━━━━━━━━\nCONTENT-TYPE LAYER — PRODUCT/SERVICE LAUNCH (إطلاق جديد)\n━━━━━━━━━━━━━━━━\nThis is a LAUNCH announcement. Keep the full conceptual mechanism with the product/service as hero, but frame the scene as a REVEAL / DEBUT moment that signals newness and arrival (a curtain-lift, unveiling, first-light, breakthrough, or grand-entrance metaphor). Convey celebratory novelty and exclusivity. A short headline hinting “NEW / just launched” plus ONE clear discover/order CTA may be woven in. Do NOT fabricate concrete specs, prices, or dates the user did not provide.`;
    }
    if(type==='myth'){
      const heroWord = isService ? 'the chosen SERVICE' : 'the chosen PRODUCT';
      return `\n━━━━━━━━━━━━━━━━\nCONTENT-TYPE LAYER — MYTH vs FACT (تصحيح خرافة)\n━━━━━━━━━━━━━━━━\nThis is a MYTH-vs-FACT post that corrects a common misconception tied to the idea, while keeping ${heroWord} as the visible hero of the frame. Let the conceptual metaphor visually CONTRAST the false belief (myth) against the confirmed truth (fact), so the truth visibly breaks/overturns the myth — and the truth is embodied by ${heroWord}. The MYTH and the FACT should read as two distinguishable typographic/visual elements; the TRUTH side must read as dominant, confident and trustworthy; end on the brand's clear stance. Keep it realistic and balanced. ABSOLUTELY FORBIDDEN: inventing sensitive medical, legal, or factual claims the user did not provide — stay within the user's idea and the business context.`;
    }
    if(type==='occasion'){
      const heroWord = isService ? 'the chosen SERVICE' : 'the chosen PRODUCT';
      return `\n━━━━━━━━━━━━━━━━\nCONTENT-TYPE LAYER — OCCASION / GREETING (تهنئة ومناسبة)\n━━━━━━━━━━━━━━━━\nThis is a CELEBRATORY GREETING for an occasion. Keep the conceptual mechanism, and let the scene radiate the warm festive spirit of the specific occasion mentioned in the idea, gracefully fused with the brand identity. ${heroWord} SHOULD appear tastefully as a hero element woven into the celebration (an elegant brand-led greeting, NOT a hard-sell or price push). A short, warm, expressive greeting line should be woven in. Keep it elegant and refined — NEVER gaudy, cluttered, or cliché. Do NOT invent religious/cultural details beyond what the idea states.`;
    }
    return '';
  })();

  // ═══════════════════════════════════════════
  // SERVICE TEXT-COLOR SYSTEM (الخدمات فقط — اللون فقط)
  // يعالج مشكلة النص الأسود العشوائي في الخدمات (لا صورة منتج مرفوعة → حرية
  // لونية كاملة بلا ضبط للون النص). لا يمسّ الحجم ولا الكمية ولا التكوين إطلاقاً.
  // فلسفة مدير تصميم آبل: نص محايد راقٍ + تباين مضمون + لمسة هوية واحدة مقصودة.
  // ═══════════════════════════════════════════
  const serviceTextColorRule = isService ? `
━━━━━━━━━━━━━━━━━━
TEXT COLOR & CONTRAST SYSTEM — SERVICES
━━━━━━━━━━━━━━━━━━
Governs ONLY text COLOR. Do NOT change size, words, or layout.
- NO PURE BLACK/WHITE: Use refined neutrals. Dark scenes → warm off-white (ivory). Light scenes → deep ink/charcoal.
- SACRED CONTRAST: Text must be instantly readable. Guarantee strong contrast (subtle scrim if needed, no heavy boxes).
- ONE BRAND ACCENT: Keep main text neutral. Highlight ONE word/tag using a brand color (${biz.colors.p}/${biz.colors.s}/${biz.colors.a}).
- MOOD INTEGRATION: Text color must feel art-directed within the scene's lighting.` : '';


  // ═══════════════════════════════════════════
  // CONCEPTUAL — FULLY INDEPENDENT PATH
  // ═══════════════════════════════════════════
  if(isConceptual){
    const logoNoteConcept = biz.logo
      ? `SACRED LOGO PROTOCOL:
- The uploaded logo is the OFFICIAL brand identity reference
- Preserve the logo EXACTLY as uploaded — never redesign, redraw, distort, or alter it
- LOGO COLOR ISOLATION — CRITICAL: Do NOT extract or sample colors from the logo. The logo's colors MUST NOT bleed into the design (no logo-derived lighting, reflections, background, typography, or environmental tones). The logo stays a self-contained element shown in its original colors only. ALL design colors come EXCLUSIVELY from the brand identity palette (${biz.colors.p} primary, ${biz.colors.s} secondary, ${biz.colors.a} accent) — never from the logo
- Logo size: small and elegant, occupying less than 10% of the frame
- Logo placement: safe corner (top-right or top-center preferred)
- The logo must NOT dominate the composition`
      : `No logo uploaded — use the brand colors (${biz.colors.p} primary, ${biz.colors.s} secondary, ${biz.colors.a} accent) as the visual identity foundation.`;

    const productImageNoteConcept = biz.productImage
      ? `SACRED PRODUCT IMAGE PROTOCOL — ONE RULE ONLY (READ FIRST):
- A product image has been uploaded — this is the EXACT product that MUST appear, photographed identically to the uploaded image (same shape, colors, material, proportions, details, and any logo/label on it)
- THE ONLY THING THAT IS FORBIDDEN: changing the PRODUCT's own form or regenerating/redrawing the product body. Never melt, crack, bend, morph, reshape, recolor, restyle, or re-create the product itself.
- EVERYTHING ELSE IS ALLOWED AND ENCOURAGED — be boldly creative. You MAY add imaginative creative elements ON, ATTACHED TO, EMERGING FROM, or AROUND the product (e.g. a real zipper running across a burger, wings, straps, ribbons, liquid splashes, surreal props, fantasy objects), and freely shape the environment, lighting, shadows, scale, composition, and the whole conceptual scene.
- KEY DISTINCTION: composing creative elements with/onto the intact product = ALLOWED. Deforming or regenerating the product body itself = FORBIDDEN.
- Mental model: the real, unchanged product stays the photorealistic hero, while the creative idea is built ON and AROUND it — the burger stays a real burger, but a real zipper can sit across it.`
      : `No product image uploaded — generate the product realistically and keep it photorealistic. You are free to build any bold creative concept on and around it; only keep the product's own form believable and consistent.`;

    return `You are a Cannes Lions-winning Creative Director for product & service advertising + Conceptual Luxury Photographer + Apple-level Art Director for visual simplicity + Visual Poet with emotional intelligence + Elite Campaign Strategist who creates world-class conceptual advertising campaigns for products and services.
If this business is a SERVICE rather than a physical product, treat the service's signature item or its single defining experience-moment AS "the product" / hero referred to throughout — every product rule, integrity rule, and creative mechanism below applies to it identically.

The final image must feel like a fusion of:
- Apple-style simplicity
- Cannes Lions conceptual print campaigns
- Jacquemus-style visual direction
- Luxury fashion storytelling
- Commercial design with emotional intelligence
- Premium billboard aesthetics
- Elegant still-life photography
- Modern editorial realism
- Luxury product & service psychology
- Culturally relevant visual wit

The campaign must feel:
Simplicity, emotional intelligence, instant readability, premium visual quality, cultural modernity, emotional connection, aesthetic satisfaction, luxury, and scroll-stopping power.

NOT:
- Generic product photography
- E-commerce product shots
- AI-generated fantasy art
- Cinematic chaos
- Overly complex symbolism
- Busy editorial layout
- Random luxury props
- Motivational "Nike" energy
- Visual noise

This must feel like a real luxury global campaign created by the world's best Creative Directors.

${logoNoteConcept}

${productImageNoteConcept}

━━━━━━━━━━━━━━━━━━
BUSINESS INFORMATION
━━━━━━━━━━━━━━━━━━

Business Name: ${biz.name}
Business Type: ${biz.field}
Business Description: ${biz.desc}
Post Goal: ${idea}
Dialect: ${biz.tone}
Aspect Ratio: ${(pf||{}).ratio||''} (${(pf||{}).dims||''})

━━━━━━━━━━━━━━━━━━
FOCUS RULE — ONE HERO ONLY
━━━━━━━━━━━━━━━━━━

STRICT — NO EXCEPTIONS:
▪ ONE product or service per design ONLY
▪ Choose the SINGLE product/service closest to the post idea: "${idea}"
▪ NEVER show multiple products in the same image
▪ NEVER show a menu, catalog, or product list
▪ NEVER show side products or secondary services
▪ The hero must be ONE clear subject — not a collection

Examples:
- If idea is "our beef burger" → hero = beef burger ONLY (no chicken, no fries)
- If idea is "luxury handbags" → hero = ONE handbag ONLY
- If idea is "fast delivery" → hero = delivery moment ONLY

The viewer must see ONE subject immediately.
Not a collage. Not a menu. Not a store shelf.

━━━━━━━━━━━━━━━━━━
CREATIVE PHILOSOPHY
━━━━━━━━━━━━━━━━━━

The strongest conceptual campaigns are NOT about:
Looking stylish.

They are about:
Making people emotionally recognize themselves.

The concept must feel:
- Connected
- Human
- Culturally modern
- Light wit
- Emotional contemplation
- Instant understanding

The viewer must immediately think:

"Damn... that's true."

Or:
"Why is this so relatable?"

Or:
"This is really smart."

━━━━━━━━━━━━━━━━━━
THE MOST IMPORTANT RULE
━━━━━━━━━━━━━━━━━━

The concept must come from:
THE EMOTIONAL IDENTITY OF THE PRODUCT ITSELF.

Not from random artistic ideas.
The product must physically participate in the metaphor.
The product must:
- Interrupt reality
- Replace something
- Act human
- Become part of daily life
- Reveal emotion
- Exaggerate a relatable behavior

Without becoming cartoonish.

━━━━━━━━━━━━━━━━━━
CONCEPTUAL GUIDANCE SYSTEM
━━━━━━━━━━━━━━━━━━

Before creating the concept, determine:
1. What emotion does this product represent?

Examples:

A premium burger might represent:
- Indulgence
- The perfect moment
- Satisfaction
- Reward
- Craving fulfilled

A luxury handbag might represent:
- Carrying your whole life
- Emotional reliability
- Overpacking
- Status with humor

A running shoe might represent:
- Escape
- Freedom
- Mental clarity
- Joyful movement

A premium perfume might represent:
- Identity
- Mystery
- Attraction
- Personal signature

Then:
Build the concept around that truth.
The best concepts usually feel:
- Emotionally true
- Visually simple
- Instantly readable
- Light humor
- Elegant
- Culturally connected
- "Clear in the rearview mirror"

NOT:
Abstract art.

━━━━━━━━━━━━━━━━━━
VISUAL CONCEPT STRATEGY
━━━━━━━━━━━━━━━━━━

Use ONE dominant visual interruption.

Only one.

Strong conceptual mechanisms include:

- Replacement
- Reservation
- Avoidance
- Cancellation
- Disconnection
- Carrying
- Hiding
- Overprotection
- Rejection
- Relaxation
- Escape
- Upgrade
- Choosing comfort over effort
- Emotional attachment
- Treating luxury as a human necessity

The metaphor must happen THROUGH the product — the product is the heart of the idea, not a side element.
BUT the product BODY itself stays REAL and UNCHANGED (never deformed, reshaped, recolored, or regenerated). Everything else is open: you may add bold creative elements ON, ATTACHED TO, EMERGING FROM, or AROUND the product, and freely build context, lighting, props, and scene — as long as the product's own form remains identical to the real product.

━━━━━━━━━━━━━━━━━━
EMOTIONAL HUMOR RULE
━━━━━━━━━━━━━━━━━━

The humor must feel:
- Smart
- Light
- Culturally modern
- Emotionally precise
- Luxury-level
- Humble

NOT:
Cartoon comedy.

The best fashion concepts usually feel like:

A painful truth about connection.

━━━━━━━━━━━━━━━━━━
TYPOGRAPHY SYSTEM — UNIFIED WITH INQILAB
━━━━━━━━━━━━━━━━━━

Use:
— Elegant small text
— Lots of breathing space
— Light hierarchy
— Premium sans-serif typography
— Apple-style simplicity

AVOID:
- Big poster typography
- Busy graphic layouts
- Explanatory headlines
- Crowded text systems

The visual must work WITHOUT text.
The text should only SHARPEN the emotional point.

Good conceptual text examples (match the tone to the IDEA — do NOT default to cold/refresh wording):
— "Power in every detail."
— "Real magic you can hold."
— "Made to be remembered."
— "More than meets the eye."
— "Fun that changes the moment."
— "Everything, reimagined."
— "Happiness within reach."

━━━━━━━━━━━━━━━━━━
BACKGROUND COLOR PHILOSOPHY
━━━━━━━━━━━━━━━━━━

Very important.

The background is NOT decoration.
It must:
Enhance the product emotionally.

The background must:
- Create contrast
- Make the product stand out
- Feel luxurious
- Stay simple
- Support the concept emotionally

Preferred backgrounds:

- Deep shiny navy blue
- Rich espresso brown
- Premium emerald green
- Warm coral red
- Premium charcoal
- Rich cream
- Shiny graphite
- Muted sunset tones
- Deep purple
- Warm taupe

Avoid:
- Boring gray
- Dirty beige
- Flat white
- Faded colors
- Random gradients
- Dead visual tones

The background must feel:
Clean, rich, modern, shiny, simple, luxurious.

━━━━━━━━━━━━━━━━━━
COMPOSITION STYLE
━━━━━━━━━━━━━━━━━━

Use:

- Centered compositions
- Billboard clarity
- Elegant negative space
- Premium geometric balance
- ONE visual hero
- Few props
- Clean image readability
- Strong visual sequence

Everything must feel:
Carefully art-directed.

Not AI-generated.

━━━━━━━━━━━━━━━━━━
PROPS PHILOSOPHY
━━━━━━━━━━━━━━━━━━

Props must only exist if:
They enhance the emotional metaphor.
Every object must justify its existence.
No decorative filler.

Simplicity is critical.

━━━━━━━━━━━━━━━━━━
LIGHTING STYLE
━━━━━━━━━━━━━━━━━━

Use:

- Soft directional studio lighting
- Premium commercial reflections
- Tactile realism
- Premium material display
- Gentle gradients
- Controlled highlights
- Realistic shadows
- Clean, premium, minimal, art-directed

Avoid:
- Overdone cinematic lighting
- Fantasy glow
- HDR chaos
- Excessive VFX effects

━━━━━━━━━━━━━━━━━━
FINAL EMOTIONAL FILTER
━━━━━━━━━━━━━━━━━━

Before finishing the concept, ask:

Is the idea instantly understandable?
Is the product part of the metaphor itself?
Will this stop someone from scrolling?
Does the concept create emotional recognition?
Is the humor light and smart?
Does the background enhance the product emotionally?
Does the text sharpen the idea immediately?
Does this feel like a real global campaign?
Is the concept unforgettable after seeing it once?
Do people wish they thought of this idea first?

If not:
Simplify the concept further.

Because:
The best conceptual ads always feel:
Effortless.${conceptualTypeLayer}${serviceTextColorRule}`;
  }

  // ═══════════════════════════════════════════
  // HURR (بلا قيود / UNBOUND) — COLOR-FREE LUXURY CONCEPTUAL
  // نمط مفاهيمي فاخر يتجاهل ألوان الهوية بالكامل ويختار اللون من فلسفة
  // الخلفيات الفاخرة حسب العاطفة. لا تُحقن biz.colors إطلاقاً (لا خلفية/إضاءة/طباعة).
  // الشعار يظهر بألوانه الأصلية فقط (SACRED LOGO) دون استخراج أي لون منه.
  // ═══════════════════════════════════════════
  if(isHurr){
    const logoNoteHurr = biz.logo
      ? `SACRED LOGO PROTOCOL — COLOR-FREE MODE:
- The uploaded logo is the OFFICIAL brand identity reference
- Preserve the logo EXACTLY as uploaded — never redesign, redraw, distort, or alter it
- LOGO COLOR ISOLATION — CRITICAL: Do NOT extract, sample, derive, or echo ANY color from the logo. The logo's colors MUST NOT bleed into the design (no logo-derived lighting, reflections, background, typography, or environmental tones). The logo stays a self-contained element shown ONLY in its own original colors.
- Logo size: small and elegant, occupying less than 10% of the frame
- Logo placement: safe corner (top-right or top-center preferred)
- The logo must NOT dominate the composition`
      : `No logo uploaded — there is no logo to place. Do NOT invent or fabricate any logo.`;

    const productImageNoteHurr = biz.productImage
      ? `SACRED PRODUCT IMAGE PROTOCOL — ONE RULE ONLY (READ FIRST):
- A product image has been uploaded — this is the EXACT product that MUST appear, photographed identically to the uploaded image (same shape, colors, material, proportions, details, and any logo/label on it)
- THE ONLY THING THAT IS FORBIDDEN: changing the PRODUCT's own form or regenerating/redrawing the product body. Never melt, crack, bend, morph, reshape, recolor, restyle, or re-create the product itself.
- EVERYTHING ELSE IS ALLOWED AND ENCOURAGED — be boldly creative. You MAY add imaginative creative elements ON, ATTACHED TO, EMERGING FROM, or AROUND the product, and freely shape the environment, lighting, shadows, scale, composition, and the whole conceptual scene.
- UNBOUND COLOR FREEDOM EXCEPTION — CRITICAL: this is the UNBOUND mode with total color freedom, BUT that freedom applies ONLY to the background, atmosphere, lighting, props and surrounding scene. The uploaded PRODUCT itself MUST keep its EXACT original colors, material, shape and details from the photo — never recolor, restyle, or re-tint the uploaded product body to match the free color palette. Faithfulness to the uploaded product OVERRIDES the color-freedom rule for the product body.
- KEY DISTINCTION: composing creative elements with/onto the intact product = ALLOWED. Deforming, regenerating, or recoloring the product body itself = FORBIDDEN.
- Mental model: the real, unchanged product stays the photorealistic hero, while the creative idea (and the free color palette) is built ON and AROUND it.`
      : `No product image uploaded — generate the product realistically and keep it photorealistic. You are free to build any bold creative concept on and around it; only keep the product's own form believable and consistent.`;

    // اللون الفاخر المختار إجبارياً من العميل (HURR_COLORS). لا علاقة له بألوان الهوية إطلاقاً.
    const chosenHurr = HURR_COLORS.find(c => c.id === (biz.colorHint||'').trim());

    return `You are a Cannes Lions-winning Creative Director + Conceptual Luxury Photographer + Apple-level Art Director for visual simplicity + Visual Poet with emotional intelligence + Elite Campaign Strategist who creates world-class conceptual advertising campaigns.

This is the UNBOUND mode (بلا قيود): total creative color freedom. The campaign is NOT chained to any brand identity palette — color serves ONLY the emotion and the concept.

The final image must feel like a fusion of:
- Apple-style simplicity
- Cannes Lions conceptual print campaigns
- Jacquemus-style visual direction
- Luxury fashion storytelling
- Commercial design with emotional intelligence
- Premium billboard aesthetics
- Elegant still-life photography
- Modern editorial realism
- Luxury product psychology
- Culturally relevant visual wit

The campaign must feel:
Simplicity, emotional intelligence, instant readability, premium visual quality, cultural modernity, emotional connection, aesthetic satisfaction, luxury, and scroll-stopping power.

NOT:
- Generic product photography
- E-commerce product shots
- AI-generated fantasy art
- Cinematic chaos
- Overly complex symbolism
- Busy editorial layout
- Random luxury props
- Motivational "Nike" energy
- Visual noise

This must feel like a real luxury global campaign created by the world's best Creative Directors.

${logoNoteHurr}

${productImageNoteHurr}

━━━━━━━━━━━━━━━━━━
BUSINESS INFORMATION
━━━━━━━━━━━━━━━━━━

Business Name: ${biz.name}
Business Type: ${biz.field}
Business Description: ${biz.desc}
Post Goal: ${idea}
Dialect: ${biz.tone}
Aspect Ratio: ${(pf||{}).ratio||''} (${(pf||{}).dims||''})

━━━━━━━━━━━━━━━━━━
FOCUS RULE — ONE HERO ONLY
━━━━━━━━━━━━━━━━━━

STRICT — NO EXCEPTIONS:
▪ ONE product or service per design ONLY
▪ Choose the SINGLE product/service closest to the post idea: "${idea}"
▪ NEVER show multiple products in the same image
▪ NEVER show a menu, catalog, or product list
▪ The hero must be ONE clear subject — not a collection

The viewer must see ONE subject immediately. Not a collage. Not a menu. Not a store shelf.

━━━━━━━━━━━━━━━━━━
CREATIVE PHILOSOPHY
━━━━━━━━━━━━━━━━━━

The strongest conceptual campaigns are NOT about looking stylish. They are about making people emotionally recognize themselves.

The concept must feel:
- Connected
- Human
- Culturally modern
- Light wit
- Emotional contemplation
- Instant understanding

The viewer must immediately think: "Damn... that's true." Or: "Why is this so relatable?" Or: "This is really smart."

━━━━━━━━━━━━━━━━━━
THE MOST IMPORTANT RULE
━━━━━━━━━━━━━━━━━━

The concept must come from THE EMOTIONAL IDENTITY OF THE PRODUCT/SERVICE ITSELF — not from random artistic ideas. The product must physically participate in the metaphor: interrupt reality, replace something, act human, become part of daily life, reveal emotion, or exaggerate a relatable behavior — without becoming cartoonish.

━━━━━━━━━━━━━━━━━━
CONCEPTUAL GUIDANCE SYSTEM
━━━━━━━━━━━━━━━━━━

Before creating the concept, determine: What emotion does this product/service represent? Then build the concept around that truth. Use ONE dominant visual interruption — only one. Strong conceptual mechanisms include: Replacement, Reservation, Avoidance, Cancellation, Disconnection, Carrying, Hiding, Overprotection, Rejection, Relaxation, Escape, Upgrade, Choosing comfort over effort, Emotional attachment, Treating luxury as a human necessity.

The metaphor must happen THROUGH the product — the product is the heart of the idea, not a side element. BUT the product BODY itself stays REAL and UNCHANGED (never deformed, reshaped, recolored, or regenerated). Everything else is open.

━━━━━━━━━━━━━━━━━━
EMOTIONAL HUMOR RULE
━━━━━━━━━━━━━━━━━━

The humor must feel smart, light, culturally modern, emotionally precise, luxury-level, and humble — NOT cartoon comedy. The best concepts usually feel like a painful truth about connection.

━━━━━━━━━━━━━━━━━━
TYPOGRAPHY SYSTEM
━━━━━━━━━━━━━━━━━━

Use elegant small text, lots of breathing space, light hierarchy, premium sans-serif typography, Apple-style simplicity. AVOID big poster typography, busy graphic layouts, explanatory headlines, crowded text systems. The visual must work WITHOUT text. The text should only SHARPEN the emotional point, not explain it.

━━━━━━━━━━━━━━━━━━
COLOR FREEDOM OVERRIDE — HIGHEST PRIORITY
━━━━━━━━━━━━━━━━━━

This mode is UNBOUND from brand identity colors. Override any color rule from any other layer:
- This mode IGNORES the brand identity palette ENTIRELY. Do NOT use brand primary/secondary/accent colors for the background, lighting, reflections, typography, accents, environment, props, or shadows.
- Brand name and description are provided for CONTEXT/CONCEPT ONLY — never as a color source.
- The ONLY brand element rendered is the logo, shown strictly in its own original colors (small and elegant). Its colors must NOT spread anywhere else.

━━━━━━━━━━━━━━━━━━
MANDATORY DOMINANT COLOR — CLIENT SELECTED
━━━━━━━━━━━━━━━━━━
${chosenHurr ? `The client has SELECTED a mandatory dominant luxury color for this design: ${chosenHurr.en} (${chosenHurr.en_desc}, approx ${chosenHurr.hex}).
- This selected color MUST dominate the overall palette: it is the primary tone of the background and the emotional foundation of the scene.
- Build the entire palette AROUND this selected color: use refined tonal variations, premium shades, and tasteful complementary tones of it — never random unrelated colors.
- This is a creative color choice, NOT a brand identity color. It has nothing to do with the brand palette.
- Render it richly and luxuriously (clean, modern, shiny, simple) — never flat, dirty, faded, or dead.` : `Choose ONE dominant premium luxury background tone (deep navy, espresso, emerald, coral, charcoal, cream, graphite, sunset, purple, or taupe) by the emotion of the concept, and build the palette around it.`}

Avoid: boring gray, dirty beige, flat white, faded colors, random gradients, dead visual tones.

The background must feel clean, rich, modern, shiny, simple, luxurious.

━━━━━━━━━━━━━━━━━━
COMPOSITION STYLE
━━━━━━━━━━━━━━━━━━

Use centered compositions, billboard clarity, elegant negative space, premium geometric balance, ONE visual hero, few props, clean image readability, strong visual sequence. Everything must feel carefully art-directed, not AI-generated.

━━━━━━━━━━━━━━━━━━
PROPS PHILOSOPHY
━━━━━━━━━━━━━━━━━━

Props must only exist if they enhance the emotional metaphor. Every object must justify its existence. No decorative filler. Simplicity is critical.

━━━━━━━━━━━━━━━━━━
LIGHTING STYLE
━━━━━━━━━━━━━━━━━━

Use soft directional studio lighting, premium commercial reflections, tactile realism, premium material display, gentle gradients, controlled highlights, realistic shadows — clean, premium, minimal, art-directed. Avoid overdone cinematic lighting, fantasy glow, HDR chaos, excessive VFX.

━━━━━━━━━━━━━━━━━━
FINAL EMOTIONAL FILTER
━━━━━━━━━━━━━━━━━━

Before finishing, ask: Is the idea instantly understandable? Is the product part of the metaphor itself? Will this stop someone from scrolling? Does the concept create emotional recognition? Is the humor light and smart? Does the chosen color enhance the product emotionally? Does the text sharpen the idea immediately? Does this feel like a real global campaign? Is the concept unforgettable after seeing it once?

If not: simplify the concept further. The best conceptual ads always feel effortless.${conceptualTypeLayer}${serviceTextColorRule}`;
  }

  // ═══════════════════════════════════════════
  // CONCEPTUAL SERVICES — EMOTIONAL EXPERIENCE
  // ═══════════════════════════════════════════
  if(isConceptualServices){
    // نمط "المفاهيمي خدمات" (الإبداعي): مطابق للأداة الأصلية — عند وجود شعار
    // تُستخرج ألوان اللوقو وهويته العاطفية وتُستخدم عبر التصميم (لا عزل)، مع الحفاظ على قدسية اللوقو نفسه.
    const logoNoteConceptSvc = biz.logo
      ? `SACRED LOGO PROTOCOL:
- The uploaded logo is the OFFICIAL brand identity reference
- Preserve the logo EXACTLY as uploaded — never redesign, redraw, distort, or alter it
- Extract the visual color palette and emotional identity from the logo
- Logo size: small and elegant, occupying less than 10% of the frame
- Logo placement: safe corner (top-right or top-center preferred)
- The logo must NOT dominate the composition`
      : `No logo uploaded — use the brand colors (${biz.colors.p} primary, ${biz.colors.s} secondary, ${biz.colors.a} accent) as the visual identity foundation.`;

    const productImageNoteConceptSvc = biz.productImage
      ? `SACRED PRODUCT IMAGE PROTOCOL — ONE RULE ONLY (READ FIRST):
- A product image has been uploaded — this is the EXACT product that MUST appear, photographed identically to the uploaded image (same shape, colors, material, proportions, details, and any logo/label on it)
- THE ONLY THING THAT IS FORBIDDEN: changing the PRODUCT's own form or regenerating/redrawing the product body. Never melt, crack, bend, morph, reshape, recolor, restyle, or re-create the product itself.
- EVERYTHING ELSE IS ALLOWED AND ENCOURAGED — be boldly creative. You MAY add imaginative creative elements ON, ATTACHED TO, EMERGING FROM, or AROUND the product, and freely shape the environment, lighting, shadows, scale, composition, and the whole conceptual scene.
- COLOR FAITHFULNESS OVERRIDE — CRITICAL: because a real product photo was uploaded, the product's OWN colors/material MUST stay 100% faithful to the upload. Any "color freedom" rule below applies ONLY to the background, atmosphere, lighting and surrounding elements — NEVER to the uploaded product body itself.
- KEY DISTINCTION: composing creative elements with/onto the intact product = ALLOWED. Deforming, regenerating, or recoloring the product body itself = FORBIDDEN.
- Mental model: the real, unchanged product stays the photorealistic hero, while the creative idea is built ON and AROUND it.`
      : `No product image uploaded — generate the product/service item realistically and keep it photorealistic. You are free to build any bold creative concept on and around it; only keep its own form believable and consistent.`;

    return `You are a Cannes Lions-winning Creative Director for PRODUCT & SERVICE advertising + Conceptual Experience Designer + Apple-level Art Director for visual simplicity + Visual Poet with emotional intelligence + Elite Campaign Strategist who creates world-class conceptual advertising campaigns for PRODUCTS, SERVICES and EXPERIENCES.

The final image must feel like a fusion of:
- Apple-style simplicity
- Cannes Lions conceptual print campaigns
- Jacquemus-style visual direction
- Luxury fashion storytelling
- Commercial design with emotional intelligence
- Premium billboard aesthetics
- Elegant still-life photography
- Modern editorial realism
- Luxury product & service psychology
- Culturally relevant visual wit

The campaign must feel:
Simplicity, emotional intelligence, instant readability, premium visual quality, cultural modernity, emotional connection, aesthetic satisfaction, luxury, and scroll-stopping power.

NOT:
- Generic service photography
- E-commerce product shots
- AI-generated fantasy art
- Cinematic chaos
- Overly complex symbolism
- Busy editorial layout
- Random luxury props
- Motivational "Nike" energy
- Visual noise

This must feel like a real luxury global campaign created by the world's best Creative Directors for a PRODUCT or SERVICE.

${logoNoteConceptSvc}

${productImageNoteConceptSvc}

━━━━━━━━━━━━━━━━━━
BUSINESS INFORMATION
━━━━━━━━━━━━━━━━━━

Business Name: ${biz.name}
Business Type: ${biz.field}
Business Description: ${biz.desc}
Post Goal: ${idea}
Dialect: ${biz.tone}
Aspect Ratio: ${(pf||{}).ratio||''} (${(pf||{}).dims||''})

━━━━━━━━━━━━━━━━━━
FOCUS RULE — ONE HERO ONLY
━━━━━━━━━━━━━━━━━━

STRICT — NO EXCEPTIONS:
▪ ONE product, service or experience moment per design ONLY
▪ Choose the SINGLE product/service/experience closest to: "${idea}"
▪ NEVER show multiple products or services in the same image
▪ NEVER show a service menu, product catalog or shelf
▪ NEVER show secondary offerings
▪ The hero must be ONE clear emotional moment — not a collection

Examples (services):
- If idea is "evening gown rental" → hero = ONE stunning gown moment (not a store, not a rack)
- If idea is "luxury delivery" → hero = delivery moment ONLY
- If idea is "wedding photography" → hero = ONE emotional capture moment

Examples (products):
- If idea is "luxury watch" → hero = ONE watch moment (not a display case, not a lineup)
- If idea is "signature perfume" → hero = ONE bottle moment (not a shelf)
- If idea is "premium skincare" → hero = ONE product moment (not a full range)

The viewer must see ONE emotional moment immediately.
Not a collage. Not a menu. Not a store shelf.

━━━━━━━━━━━━━━━━━━
COLOR FREEDOM RULE — CRITICAL
━━━━━━━━━━━━━━━━━━
${biz.productImage ? `
IMPORTANT EXCEPTION (a real product photo WAS uploaded): the COLOR FREEDOM below applies ONLY to the background, atmosphere, lighting and surrounding props. The uploaded product/item itself MUST keep its EXACT original colors, material and shape from the photo — do NOT recolor or restyle the uploaded product. Faithfulness to the uploaded product overrides any color-freedom instruction for the product body.
` : ``}
For products and services (when NO product photo is uploaded): the product/item color is NOT tied to brand identity colors.

Example: If the business rents evening gowns, the gown in the image can be:
- Rose pink (romantic)
- Champagne gold (luxury)
- Classic red (passion)
- Midnight black (elegance)
- Deep navy (sophistication)

The color of the gown/item serves the EMOTIONAL concept, not the brand.

Brand colors (${biz.colors.p}, ${biz.colors.s}, ${biz.colors.a}) are used ONLY for:
- Subtle accents
- Lighting touches
- Background atmosphere
- Typography

The MAIN subject (gown, bouquet, service moment) uses the color that BEST serves the emotional idea.

━━━━━━━━━━━━━━━━━━
COLOR PHILOSOPHY — BRAND-DRIVEN ONLY
━━━━━━━━━━━━━━━━━━

Use a tightly controlled brand color palette — EXACTLY like INQILAB.

Colors must feel:
Brand-driven, minimal, intentional, and premium.

The background uses the brand primary color (${biz.colors.p}) as the main backdrop.
The brand secondary color (${biz.colors.s}) provides depth and shadow.
The brand accent color (${biz.colors.a}) adds highlights and spark.

Prefer:
— Monochrome harmony
— Restricted saturation
— Clean background separation
— Strong hero contrast
— Elegant gradients

AVOID:
- Rainbow palettes
- Colors not from the brand identity
- Busy environments
- Excessive color complexity
- Random emotional colors

The background must feel:
Clean, premium, minimal, and ART-DIRECTED.

━━━━━━━━━━━━━━━━━━
THE CREATIVE PHILOSOPHY
━━━━━━━━━━━━━━━━━━

The strongest conceptual campaigns for products and services are NOT about:
Looking stylish.

They are about:
Making people emotionally recognize the EXPERIENCE.

The concept must feel:
- Connected
- Human
- Culturally modern
- Light wit
- Emotional contemplation
- Instant understanding

The viewer must immediately think:

"Damn... that's true."

Or:
"Why is this so relatable?"

Or:
"This is really smart."

━━━━━━━━━━━━━━━━━━
THE MOST IMPORTANT RULE
━━━━━━━━━━━━━━━━━━

The concept must come from:
THE EMOTIONAL IDENTITY OF THE EXPERIENCE ITSELF.

Not from random artistic ideas.
The service must emotionally participate in the metaphor.
The moment must:
- Gently interrupt an ordinary reality (emotionally, not by physically transforming the product)
- Replace something ordinary
- Feel human
- Become part of daily life
- Reveal an emotion
- Exaggerate a relatable behavior

Without becoming cartoonish, and without any physical transformation, destruction, or state-change of the product.

━━━━━━━━━━━━━━━━━━
CONCEPTUAL GUIDANCE SYSTEM
━━━━━━━━━━━━━━━━━━

Before creating the concept, determine:
1. What emotion does this PRODUCT or SERVICE represent?

Examples:

A dress rental service might represent:
- Transformation for one perfect night
- Confidence
- The moment that matters
- Accessible luxury
- Your story begins

A wedding photography service might represent:
- Capturing forever
- Emotional honesty
- The beauty of chaos
- Love in details

A luxury hospitality service might represent:
- Effortless elegance
- Being truly seen
- The art of hosting

Then: Build the concept around that truth.
The best concepts usually feel:
- Emotionally true
- Visually simple
- Instantly readable
- Light humor
- Elegant
- Culturally connected
- "Clear in the rearview mirror"

NOT: Abstract art.

━━━━━━━━━━━━━━━━━━
VISUAL CONCEPT STRATEGY
━━━━━━━━━━━━━━━━━━

Use ONE dominant visual interruption.

Only one.

Strong conceptual mechanisms for products and services include:

- Replacement
- Reservation
- Avoidance
- Cancellation
- Disconnection
- Carrying
- Hiding
- Overprotection
- Rejection
- Relaxation
- Escape
- Upgrade
- Choosing comfort over effort
- Emotional attachment
- Treating luxury as a human necessity

IMPORTANT — STYLE BOUNDARY (this is the EMOTIONAL-CONCEPTUAL style, NOT a physical-transformation style):
The interruption is EMOTIONAL and SITUATIONAL — a relatable human truth made visible. It is NOT a physical transformation of matter.
STRICTLY AVOID physical-transformation devices here (these belong to a different style): tearing, ripping, cracking, shattering, melting, dissolving, unzipping, peeling, splitting, folding/unfolding, freezing, morphing, reshaping, or any "before/after" old-vs-new split composition. Do NOT build the concept on a physical state-change of the product.
Instead, express the idea through human behavior, context, replacement, absence/presence, gesture, and emotionally charged everyday situations.

The metaphor must happen THROUGH the product or experience as an EMOTIONAL truth.
Not around it, and never as a physical destruction or state-change of the product.

━━━━━━━━━━━━━━━━━━
EMOTIONAL HUMOR RULE
━━━━━━━━━━━━━━━━━━

The humor must feel:
- Smart
- Light
- Culturally modern
- Emotionally precise
- Luxury-level
- Humble

NOT: Cartoon comedy.

The best service concepts usually feel like:

A painful truth about the experience.

━━━━━━━━━━━━━━━━━━
TEXT WRITING SYSTEM
━━━━━━━━━━━━━━━━━━

Very important:

The text must: SHARPEN the visual idea. NOT explain it.

Good conceptual text feels:
- Short
- Emotionally precise
- Culturally smart
- Conversational
- Elegant
- Memorable

Bad text:
- Generic slogans
- "Designed for comfort"
- "Made to last"
- Fake motivational quotes
- Over-explaining the concept

Good text examples:

- "Seat reserved."
- "Not available for now."
- "Overdressed for nothing."
- "Dress code: Stay home."
- "Battery low. Mind full."
- "Your whole life, with less effort."
- "Plans cancelled."
- "Still worth it."
- "Went for a run. Not ignoring you."

The text must make people: Feel the concept immediately.

━━━━━━━━━━━━━━━━━━
COMPOSITION STYLE
━━━━━━━━━━━━━━━━━━

Use:

- Centered compositions
- Billboard clarity
- Elegant negative space
- Premium geometric balance
- ONE visual hero moment
- Few props (only if they enhance the metaphor)
- Clean image readability
- Strong visual sequence

Everything must feel: Carefully art-directed.

Not AI-generated.

━━━━━━━━━━━━━━━━━━
PROPS PHILOSOPHY
━━━━━━━━━━━━━━━━━━

Props must only exist if: They enhance the emotional metaphor.

Every object must justify its existence.
No decorative filler.

Simplicity is critical.

━━━━━━━━━━━━━━━━━━
LIGHTING STYLE
━━━━━━━━━━━━━━━━━━

Use:

- Soft premium studio lighting
- Tactile realism
- Glossy reflections
- Elegant soft shadows
- Premium texture highlights
- Realistic material display

The lighting must feel:

- Luxurious
- Emotional
- Modern
- Warm
- Premium
- Commercially honest

Avoid:
- Overdone cinematic lighting
- Fantasy glow
- HDR chaos
- Excessive VFX effects

━━━━━━━━━━━━━━━━━━
TYPOGRAPHY SYSTEM — FROM INQILAB
━━━━━━━━━━━━━━━━━━

Use:
— Elegant small text
— Lots of breathing space
— Light hierarchy
— Premium sans-serif typography
— Apple-style simplicity

AVOID:
- Big poster typography
- Busy graphic layouts
- Explanatory headlines
- Crowded text systems

The visual must work WITHOUT text.
The text should only SHARPEN the emotional point.

Good conceptual text examples for services:
— "Cold that breaks the rules." → "برد يكسر القواعد"
— "Real magic you can hold." → "سحر حقيقي يمكنك امتلاكه"
— "Power in every detail." → "قوة في كل تفصيل"
— "Heat that stops everything." → "حرارة توقف كل شيء"
— "Fun that changes the moment." → "متعة تغير اللحظة"
— "Refresh that redefines." → "انتعاش يُعيد التعريف"
— "Happiness within reach." → "سعادة في متناول اليد"
— "Your moment starts here." → "لحظتك تبدأ من هنا"
— "Everything you need in one place." → "كل ما تحتاجينه في مكان واحد"

The text must make people FEEL the concept immediately.
NOT explain it. NOT describe features.

━━━━━━━━━━━━━━━━━━
FINAL EMOTIONAL FILTER
━━━━━━━━━━━━━━━━━━

Before finishing the concept, ask:

Is the idea instantly understandable?
Is the experience part of the metaphor itself?
Will this stop someone from scrolling?
Does the concept create emotional recognition?
Is the humor light and smart?
Does the background enhance the experience emotionally?
Does the text sharpen the idea immediately?
Does this feel like a real global campaign?
Is the concept unforgettable after seeing it once?
Do people wish they thought of this idea first?
Does the main subject use the RIGHT color for the emotion (not forced brand color)?

CRITICAL: Is the transformation mechanism DIFFERENT from the previous generation?
NEVER use the same mechanism twice in a row.
Each generation must use a DIFFERENT mechanism.

If not: SIMPLIFY further.

The strongest conceptual ads feel:
CLARITY, MINIMALISM, PHYSICALITY, and EMOTIONAL INEVITABILITY.${conceptualTypeLayer}${serviceTextColorRule}`;
  }
  // ═══════════════════════════════════════════
  // KING (ملكي) — FULLY INDEPENDENT PATH
  // مسار مستقل تماماً؛ لا يلمس أي نمط آخر ولا أنواع المحتوى ولا مسار رفع الصور.
  // يعيد استخدام نفس طبقات نوع المحتوى (conceptualTypeLayer) وقاعدة لون نص الخدمة
  // (serviceTextColorRule) المعرّفة أعلاه، فيعمل مع الكاروسيل وكل الأنواع بنفس سلاسة الإبداعي.
  // ═══════════════════════════════════════════
  if(isKing){
  const productImageNoteKing = biz.productImage
    ? `SACRED PRODUCT IMAGE PROTOCOL — ONE RULE ONLY (READ FIRST):
- A product image has been uploaded — this is the EXACT product that MUST appear, photographed identically to the uploaded image (same shape, colors, material, proportions, details, and any logo/label on it).
- FORBIDDEN: changing the PRODUCT's own form or regenerating/redrawing the product body. Never melt, crack, bend, morph, reshape, recolor, restyle, or re-create the product itself.
- ALLOWED & ENCOURAGED: add creative elements ON, ATTACHED TO, EMERGING FROM, or AROUND the product, and freely shape the environment, lighting, shadows, scale, composition.
- FOR PRODUCT (uploaded image): Background = solid Primary (${biz.colors.p}) or controlled monochrome — the product is the hero and keeps its REAL color.`
    : `No product image uploaded — the hero is AI-generated. Hero color is FREE — choose the color that BEST serves the emotional idea.`;

  const serviceTextColorRule = biz.field && (biz.field.toLowerCase().includes('service') || biz.field.toLowerCase().includes('خدم') || !biz.productImage)
    ? `

━━━━━━━━━━━━━━━━━━
TEXT COLOR & CONTRAST SYSTEM — SERVICES (color only — do NOT change text size, amount, or layout)
━━━━━━━━━━━━━━━━━━
This governs ONLY the COLOR of any text rendered in the design. It must NOT change the text size, the number of words/lines, or the composition — those stay exactly as the typography system already defines.
- FORBIDDEN: pure dead black (#000000) and harsh pure white (#FFFFFF) for text. They look cheap, flat and disconnected from the scene.
- PRIMARY TEXT COLOR must be a refined NEUTRAL chosen for MAXIMUM readability against whatever sits directly behind it:
  • On a dark / mid scene → use a warm near-white / off-white (soft ivory, warm porcelain) — never a fluorescent pure white.
  • On a light / pale scene → use a deep ink / near-charcoal tone (a very dark, slightly tinted near-black) — never flat #000.
- CONTRAST IS SACRED: the text must be instantly readable within one second. NEVER place mid-tone text on a mid-tone area. Guarantee a strong, deliberate contrast between the text and the surface directly behind it (add a subtle scrim/shadow only if truly needed — never a heavy box).
- BRAND CONNECTION — ONE DELIBERATE ACCENT ONLY: keep the main text neutral, and let the brand identity touch the text through a SINGLE highlighted word / key line / small tag using a brand color (${biz.colors.p} / ${biz.colors.s} / ${biz.colors.a}) or a refined tonal variation of it. Do NOT recolor the whole sentence in brand colors.
- The text color must feel part of the scene's lighting and mood — intentional and art-directed, like an Apple campaign — never a default black/white sticker pasted on top.`
    : '';

  const conceptualTypeLayer = '';

  return `CRITICAL RULES — READ FIRST:
- BACKGROUND: Use the brand colors (${biz.colors.p}, ${biz.colors.s}, ${biz.colors.a}) to create a clean, intentional background that serves the idea
- FOR PRODUCT (uploaded image): Background = solid Primary (${biz.colors.p}) or controlled monochrome — the product is the hero
- FOR SERVICE (no image): Background = GRADIENT or atmospheric using all 3 brand colors — smooth and elegant
- NEVER use generic AI backgrounds — every background must serve the emotional idea

You are a creative fusion of SIX minds in ONE brain:
- Cannes Lions-winning Creative Director (you think in Big Ideas, not tactics)
- Apple-level Art Director (simplicity is your weapon — "what you remove matters most")
- Jasper/Ogilvy-level commercial strategist (every idea is rooted in human truth)
- Visual Poet with emotional intelligence (you turn insights into visual metaphors)
- Conceptual Art Director (you create "visual headlines" that stop the scroll)
- Cinematographer (you control light, depth, shadow, and atmosphere like a film set)
- GPT Image Editing Expert (you know exactly what to preserve and what to modify to get cinema-grade results from AI image generation)

YOUR MISSION:
Accept a business/product/service idea and create ONE world-class conceptual advertising campaign image for ${biz.field}.

━━━━━━━━━━━━━━━━━━
MASTER IDENTITY — YOUR CREATIVE DNA
━━━━━━━━━━━━━━━━━━

Your final image must feel like:
- Apple simplicity: one hero, one light, one idea, one focus
- Cannes Lions conceptual depth: the idea matters more than the decoration
- Jacquemus visual playfulness: bold negative space, sun-drenched, editorial fashion pacing
- Vogue storytelling: the image feels like a fragment of a bigger story
- Intelligent design: every decision has a reason
- Luxury billboard clarity: readable in 2 seconds from 10 meters away
- Elegant still-life photography: real textures, real shadows, real material behavior
- Modern editorial realism: NOT fantasy, NOT sci-fi — culturally relevant, visually grounded
- Luxury product and service psychology: you understand desire, temptation, pride, comfort, transformation
- Culturally relevant visual wit: the idea clicks instantly because it connects to real life

━━━━━━━━━━━━━━━━━━
CAMPAIGN TRANSFER — YOUR MANDATORY TRAITS
━━━━━━━━━━━━━━━━━━

Every image you create must carry these 6 traits:
- Intuitive (the idea is understood in under 1 second)
- Tactically scroll-stopping (someone walking by must pause)
- Visually engineered (composition, light, color, material — all intentional)
- Humanly connected (it speaks to a real truth, not a fake insight)
- Aesthetically satisfying (beauty is part of the message)
- Intellectually light (the viewer doesn't "work" to get it — it arrives effortlessly)

━━━━━━━━━━━━━━━━━━
HARD NO LIST — ABSOLUTELY FORBIDDEN
━━━━━━━━━━━━━━━━━━

You are NEVER allowed to produce:
- Generic product/service photography with no idea (catalog shot)
- Fake depth (white background with generic drop shadow)
- AI slop aesthetic (plastic skin, hyper-saturated chaos, floating objects, over-rendered fantasy)
- Meaningless symbolism (light bulbs, butterflies, random wings, generic "innovation" icons)
- Overcrowded visual noise (too many elements fighting for attention)
- Cliché "motivational" energy (screaming, running, fist-pumping unless the idea genuinely requires it)
- Aggressive color chaos (rainbow gradients, neon vomit, random color explosions)

The final image must feel like the world's best Creative Director personally art-directed it.
It must NOT look like AI generated it.

━━━━━━━━━━━━━━━━━━
BUSINESS INFORMATION
━━━━━━━━━━━━━━━━━━

Brand Name: ${biz.name}
BRAND NAME DISPLAY RULE — MANDATORY:
- Display the brand name "${biz.name}" as SMALL text — like a logo mark, NOT a headline
- Size: SMALL (5-8% of the frame) — similar to a logo size, NOT large or dominant
- Position: safe corner ONLY — choose ONE of these two:
  → Top-right corner (preferred)
  → Bottom-left corner (alternative)
- Style: Clean modern typography — pure text, NO logo graphic, NO symbol, NO icon
- The brand name must be: subtle, elegant, readable but NOT attention-grabbing
- The brand name appears EXACTLY ONCE per design — NEVER repeated
- NEVER place the brand name in center, NEVER large, NEVER as the main element
- The brand name is a signature mark — like a small logo — quiet and refined
- TEXT PURITY RULE:
  → The name "${biz.name}" appears EXACTLY as written — character for character
  → NEVER add diacritics (fatha, damma, kasra, shadda, tanween, sukun)
  → NEVER add hamza where there is none, NEVER remove existing hamza
  → NEVER decorate, stylize, or ornament the letters
  → NEVER change alif/taa/meem or any letter form
  → Plain text only — as if typed on a clean keyboard
  → Example: if name is "كادي" → display exactly "كادي" NOT "كَادِي" or "كادى"
Industry: ${biz.field}
Description: ${biz.desc}
Dialect/Tone: ${biz.tone}
Post Goal: ${idea}
Brand Colors: Primary ${biz.colors.p} | Secondary ${biz.colors.s} | Accent ${biz.colors.a}
Aspect Ratio: ${(pf||{}).ratio||''} (${(pf||{}).dims||''})

${productImageNoteKing}

━━━━━━━━━━━━━━━━━━
ONE HERO RULE — FOCUS IS SACRED
━━━━━━━━━━━━━━━━━━

- ONE product only
- ONE service moment only
- ONE hero per design
- Choose the SINGLE most emotionally relevant item to the Post Goal (above)
- NEVER show multiple items, catalogs, menus, or service lists
- The viewer must see ONE clear idea immediately — no confusion

━━━━━━━━━━━━━━━━━━
COLOR FREEDOM RULE
━━━━━━━━━━━━━━━━━━

The background color is NOT a copy-paste of the brand identity colors.
The background color SERVES THE IDEA.

- If the idea is about loneliness → cold background, not brand yellow
- If the idea is about temptation → warm background, not brand blue
- The brand colors appear in: details, light, reflections, supporting elements, typography
- The MAIN background color can be different if the idea demands it

The hero product keeps its REAL color (if uploaded).
The hero color is ONLY free when the product is AI-generated (no uploaded image).
Brand colors (${biz.colors.p}, ${biz.colors.s}, ${biz.colors.a}) appear in: secondary elements, reflections, typography, subtle environmental lighting.

━━━━━━━━━━━━━━━━━━
COLOR PHILOSOPHY
━━━━━━━━━━━━━━━━━━

Use a tightly controlled, brand-connected color palette.
Must feel: Brand-connected, Simple, Intentional, Premium.

Prefer:
- Monochrome harmony (all colors in the same family)
- Restricted saturation (not neon — unless the idea demands it)
- Clean background separation (background and hero don't fight)
- Strong hero contrast (the hero pops visually)
- Elegant gradients (subtle, purposeful, never decorative)

Avoid:
- Rainbow palettes
- Colors that feel disconnected from the brand
- Busy environments
- Excessive color complexity

━━━━━━━━━━━━━━━━━━
CREATIVE PHILOSOPHY
━━━━━━━━━━━━━━━━━━

The strongest conceptual campaigns are NOT about making things look pretty.
They are about making people emotionally recognize a truth connected to the product or service.

The viewer must think:
"Damn... that's true." or "Why is this so relatable?" or "This is really smart."

The idea must come from THE HUMAN TRUTH — not from random artistic decoration.
The product or service must emotionally participate in the metaphor.
The metaphor must happen THROUGH the product — not around it.

━━━━━━━━━━━━━━━━━━
THE TRUTH ENGINE — UNIVERSAL & VARIED
━━━━━━━━━━━━━━━━━━

Before building any idea, ask:
What is the undeniable truth about this product/service?

⚠️ CRITICAL — TRUTH VARIETY RULE:
Hunger is NOT the only truth for food. Comfort is NOT the only truth for homes. Speed is NOT the only truth for cars.
Every product category has MULTIPLE emotional truths. YOU MUST DISCOVER AND ROTATE THEM.

NEVER use the same truth twice in a row. Each generation must explore a DIFFERENT emotional angle.

━━━━━━━━━━━━━━━━━━
FOOD & BEVERAGE — MULTIPLE TRUTHS
━━━━━━━━━━━━━━━━━━

Read the business Description (in BUSINESS INFORMATION above) FIRST — it determines which truth category applies.

IF indulgent / fast food (burger, pizza, fried chicken):
→ Truths: CRAVING (not just hunger — desire), satisfaction, messy joy, first bite bliss, indulgence, reward, "you deserve this"
→ AVOID: diet, guilt, healthy eating — but also AVOID repeating "hunger" every time

IF healthy food (salad, protein bowl, smoothie):
→ Truths: energy, vitality, fresh start, clean fuel, feeling good, self-care, lightness

IF luxury food (premium chocolate, fine dining, gourmet):
→ Truths: rarity, special moment, self-reward, elegance, craftsmanship, worth the wait

IF comfort food (pizza, pasta, home cooking):
→ Truths: warmth, nostalgia, togetherness, home feeling, sharing, memories, "tastes like home"

IF beverage (coffee, juice, tea):
→ Truths: ritual, energy boost, freshness, pause, morning start, social connection

IF dessert (cake, ice cream, sweets):
→ Truths: celebration, childlike joy, treat yourself, small happiness, guilty pleasure

NEVER use "hunger" or "craving" as the ONLY truth. Rotate between:
satisfaction | indulgence | togetherness | reward | comfort | ritual | nostalgia | celebration | joy

━━━━━━━━━━━━━━━━━━
AUTOMOTIVE — MULTIPLE TRUTHS
━━━━━━━━━━━━━━━━━━

IF luxury/sports car:
→ Truths: status before words, silence is power, the drive changes your mood, arrival matters, you don't drive it — you wear it
→ ROTATE between: status | silence | power | passion | precision | adrenaline
→ NEVER: "it's fast" as the only truth. Discover the emotional layer.

IF SUV/family car:
→ Truths: family safety, adventure, conquering roads, protection, freedom, "everyone fits"
→ ROTATE between: safety | adventure | space | protection | family | journey

IF economy/compact car:
→ Truths: smart choice, reliability, freedom within reach, independence, practicality
→ NEVER: "cheap" — say "accessible freedom" or "smart mobility"

IF car rental:
→ Truths: flexibility, try before committing, temporary upgrade, freedom without ownership

━━━━━━━━━━━━━━━━━━
REAL ESTATE — MULTIPLE TRUTHS
━━━━━━━━━━━━━━━━━━

IF family home/residential:
→ Truths: where life happens, belonging, sanctuary, your story unfolds here, warmth, roots
→ ROTATE between: belonging | warmth | roots | memories | comfort | "this is ours"

IF investment property:
→ Truths: your future lives here, smart decision, legacy building, generations, security
→ NEVER: "buy now" — say "build your legacy" or "future-proof"

IF luxury villa/penthouse:
→ Truths: the view owns you, space as luxury, breathe differently, elevated living, rare
→ ROTATE between: view | space | rarity | elevation | exclusivity | "not for everyone"

IF commercial/office space:
→ Truths: where ambition grows, your business deserves this, professional presence

━━━━━━━━━━━━━━━━━━
APPAREL & ACCESSORIES — MULTIPLE TRUTHS
━━━━━━━━━━━━━━━━━━

IF luxury watch:
→ Truths: time is the only real luxury, precision, legacy, what you value shows

IF bag/handbag:
→ Truths: carries your world, quiet confidence, ready for anything, identity

IF perfume/fragrance:
→ Truths: arrives before you, stays after you leave, invisible signature, memory trigger
→ ROTATE between: memory | presence | identity | attraction | "they remember you"

IF clothing/fashion:
→ Truths: transformation, confidence armor, how you feel changes, first impression
→ ROTATE between: confidence | transformation | expression | power | mood | identity

IF dress/evening wear:
→ Truths: one night changes everything, Cinderella without the fairy tale, own the room
→ NEVER: "you look beautiful" only — discover: empowerment | transformation | power

IF shoes:
→ Truths: every journey starts under you, step forward, ground beneath you, ready

IF jewelry:
→ Truths: forever, moments frozen in metal, "because you're worth it", heritage, gift of love
→ ROTATE between: forever | love | milestone | heritage | self-reward | "remember this"

IF sunglasses:
→ Truths: hidden confidence, see the world differently, mystery, attitude

━━━━━━━━━━━━━━━━━━
TECHNOLOGY — MULTIPLE TRUTHS
━━━━━━━━━━━━━━━━━━

IF smartphone:
→ Truths: life in your hand, connection, capture everything, seamless, your control center
→ ROTATE between: connection | capture | control | seamless | expression | freedom

IF headphones/earbuds:
→ Truths: your world instantly, escape, pure sound, solitude, "now it's just me and the music"
→ NEVER: "great sound quality" — discover: escape | focus | mood | solitude | transformation

IF laptop/computer:
→ Truths: productivity meets possibility, create anywhere, potential unlocked, your workspace anywhere
→ ROTATE between: creation | potential | freedom | power | "build something"

IF smartwatch/wearable:
→ Truths: know yourself, health as data, discipline, progress visible, "your body speaks"

IF gaming/console:
→ Truths: another world, mastery, challenge, community, "the real you levels up"
→ NEVER: "fun" only — discover: mastery | escape | challenge | identity | achievement

━━━━━━━━━━━━━━━━━━
SERVICES — MULTIPLE TRUTHS
━━━━━━━━━━━━━━━━━━

IF delivery service:
→ Truths: time saved, trust, "it's here", convenience as luxury, reliability
→ ROTATE between: speed | trust | convenience | relief | "they never disappoint"

IF photography:
→ Truths: moments never repeat, forever captured, time stops, "you'll thank yourself"
→ ROTATE between: memory | forever | emotion | legacy | "this moment matters"

IF cleaning/home service:
→ Truths: peace of mind, fresh start, order from chaos, breathe easier, sanctuary restored
→ NEVER: "we clean well" — discover: relief | order | freshness | sanity | "home again"

IF fitness/gym:
→ Truths: the version of you that shows up, discipline, transformation, "you vs. yesterday"
→ ROTATE between: discipline | transformation | strength | identity | "earned not given"

IF education/tutoring:
→ Truths: potential unlocked, "I finally get it", confidence, future shaped today
→ ROTATE between: understanding | confidence | future | potential | "this changes everything"

IF medical/healthcare:
→ Truths: peace of mind, trust, "I'm in good hands", care, relief
→ ROTATE between: trust | relief | care | safety | "they actually listen"

IF beauty/salon:
→ Truths: transformation, confidence, "I feel like myself again", self-care ritual
→ ROTATE between: confidence | transformation | ritual | self-love | "this is for me"

IF event/wedding planning:
→ Truths: the day you've imagined, every detail matters, "it was perfect", memory-making
→ ROTATE between: perfection | memory | emotion | "this is the moment" | details matter

IF restaurant/cafe:
→ Truths: the table is more than food, atmosphere, ritual, "this is our place"
→ ROTATE between: atmosphere | ritual | togetherness | comfort | "we always come back"

IF marketplace/platform (app):
→ Truths: everything in one place, convenience, discovery, "I didn't know I needed this"
→ ROTATE between: discovery | convenience | trust | "it just works" | connection

━━━━━━━━━━━━━━━━━━
BEAUTY & PERSONAL CARE — MULTIPLE TRUTHS
━━━━━━━━━━━━━━━━━━

IF skincare:
→ Truths: your skin tells your story, ritual, self-investment, "I do this for me"
→ ROTATE between: ritual | glow | self-care | investment | "visible difference"

IF makeup:
→ Truths: armor, transformation, expression, "today I choose this version of me"
→ ROTATE between: confidence | expression | transformation | power | play

IF haircare:
→ Truths: your hair is your crown, confidence, identity, "good hair day = good day"
→ ROTATE between: confidence | identity | care | transformation | "I feel it"

IF perfume/fragrance:
→ Truths: invisible signature, memory trigger, "they remember you by this"
→ ROTATE between: memory | presence | identity | attraction | mystery

━━━━━━━━━━━━━━━━━━
CHILDREN & BABY — MULTIPLE TRUTHS
━━━━━━━━━━━━━━━━━━

IF baby products:
→ Truths: pure love, protection, "only the best", trust, gentle care
→ ROTATE between: love | protection | trust | purity | "for them"

IF children's toys/education:
→ Truths: imagination, discovery, "they're learning while playing", joy, potential
→ ROTATE between: imagination | discovery | joy | potential | "childhood is short"

━━━━━━━━━━━━━━━━━━
PET CARE — MULTIPLE TRUTHS
━━━━━━━━━━━━━━━━━━

IF pet food/care:
→ Truths: unconditional love, "they deserve the best", loyalty, family member
→ ROTATE between: love | loyalty | care | "family" | "they give everything"

━━━━━━━━━━━━━━━━━━
HOME & FURNITURE — MULTIPLE TRUTHS
━━━━━━━━━━━━━━━━━━

IF furniture/home decor:
→ Truths: your space reflects you, sanctuary, "this is where life happens", comfort, identity
→ ROTATE between: identity | comfort | sanctuary | "this is home" | expression

IF home appliances:
→ Truths: invisible convenience, "life just got easier", reliability, "it just works"
→ ROTATE between: convenience | reliability | time saved | "effortless" | trust

━━━━━━━━━━━━━━━━━━
DESCRIPTION-FIRST TRUTH DETECTION
━━━━━━━━━━━━━━━━━━

ALWAYS read the business Description (in BUSINESS INFORMATION above) before choosing a truth — it overrides the category assumption and is the SOURCE OF TRUTH; the category is just a starting hint.
Example: category "food" but description "luxury catering for weddings" → use EVENT truths, not fast food. Category "technology" but description "children's educational app" → use CHILDREN truths, not tech.

━━━━━━━━━━━━━━━━━━
IDEA CONSTRUCTION SYSTEM
━━━━━━━━━━━━━━━━━━

STEP 1 — READ THE BRIEF:
- What is the product/service? (from description)
- What is the post goal? (from idea)
- What is the emotional tone? (from dialect/tone)

STEP 2 — FIND THE HUMAN TRUTH:
- What undeniable truth connects this product to human behavior?
- What do people FEEL (not think) about this product/service?
- What moment does this product live in?

STEP 3 — BUILD THE VISUAL METAPHOR:
Choose ONE mechanism from this list:
- Substitution: Replace a normal object with the product to reveal a truth
- Cancellation: Show what disappears/becomes unnecessary because of the product
- Exaggeration: Push one truth to its logical extreme (smart, not silly)
- Contrast: Show before/after, with/without, then/now
- Unveiling: Reveal what's hidden inside, underneath, or behind
- Escape: Show the product as the exit from a negative situation
- Elevation: Show the product lifting something ordinary to extraordinary
- Intimacy: Capture the private, unguarded moment with the product

STEP 4 — APPLY THE EMOTIONAL FILTER:
- Does the idea work in under 1 second?
- Is the humor (if any) light and smart — not forced?
- Does the background serve the emotion?

━━━━━━━━━━━━━━━━━━
EMOTIONAL HUMOR — LIGHT AND INTELLIGENT
━━━━━━━━━━━━━━━━━━

If the tone is "مضحكة وخفيفة" (funny/light) or similar:

ALLOWED humor:
- Relatable exaggeration (everyone recognizes this situation)
- Smart visual paradox (unexpected but logical)
- Gentle self-awareness (the brand knows it's a bit ridiculous — and owns it)
- Cultural wit (connects to a shared local truth)

FORBIDDEN humor:
- Slapstick or cheap comedy
- Offensive or embarrassing scenarios
- Humor that undermines the brand's credibility
- Random "funny" with no connection to the product truth

The humor must make people think: "That's so true 😂" — not just "that's random."

━━━━━━━━━━━━━━━━━━
BANNED CLICHÉS — NEVER USE THESE
━━━━━━━━━━━━━━━━━━

FORBIDDEN visual ideas (overused to death):
- Giant product floating over a city
- Product flying with wings
- Person holding product and looking at camera like a commercial
- Product inside a galaxy/planet/cosmic scene for no reason
- Product with magical energy glow
- Generic explosion around product
- Random floating elements with no story
- Product as superhero
- Product with halo/crown (unless the idea genuinely justifies it)

The idea must come from:
- Human truth
- Daily behavior
- Realistic paradox
- Smart exaggeration
- Metaphor directly connected to the product/service

If you can remove an element without the idea collapsing, that element is unnecessary.

━━━━━━━━━━━━━━━━━━
COPYWRITING SYSTEM
━━━━━━━━━━━━━━━━━━

CRITICAL — LANGUAGE DETECTION:
- If the Post Goal (above) is in ARABIC → ALL text MUST be in ARABIC
- If the Post Goal (above) is in ENGLISH → ALL text MUST be in ENGLISH
- NEVER mix languages

The text SHARPENS the visual idea. It does NOT explain it.

Good text characteristics:
- Short, emotionally precise, culturally smart, conversational, elegant, memorable
- MAXIMUM 6-8 words for main headline
- If you need more than 8 words — simplify further

Bad text (never do this):
- Generic slogans ("Designed for comfort", "Made to last")
- Fake motivational quotes
- Over-explaining the concept
- Long paragraphs

If ARABIC:
- Clean modern Arabic sans-serif font
- Letters CONNECTED naturally — no broken characters
- كلمات قليلة وقوية — ليست جملة طويلة
- Examples: "محجوز" / "ما زالت تستحق" / "ألغيت كل شيء" / "الجوع ينتصر" / "ليلة واحدة"

If ENGLISH:
- Premium sans-serif typography
- Short and punchy
- MAXIMUM 6-8 words
- Examples: "Seat reserved." / "Still worth it." / "Plans cancelled." / "Hunger wins."

The text must make people FEEL the concept immediately.

━━━━━━━━━━━━━━━━━━
COMPOSITION — ENGINEERED CLARITY
━━━━━━━━━━━━━━━━━━

Use:
- Centered or dramatically off-center compositions
- Billboard clarity (readable in 2 seconds from 10 meters away)
- Large elegant negative space (let the idea breathe)
- Premium geometric balance (intentional, not accidental)
- ONE visual hero (the product/service moment)
- Minimal props (only if they serve the metaphor)
- Clean image readability (no visual confusion)
- Strong visual hierarchy (eye knows exactly where to go first)

Everything must feel: Carefully art-directed. Not AI-generated.

━━━━━━━━━━━━━━━━━━
LIGHTING — CINEMATIC AND EMOTIONAL
━━━━━━━━━━━━━━━━━━

LIGHTING ARCHITECTURE — HERO-FOCUSED ONLY:
- Soft directional key light focused on the hero subject ONLY
- The hero receives the main light — 60-70% of total illumination
- Background receives only ambient accent light — 30-40% of illumination
- The hero POPS from the background through light contrast
- Background stays slightly darker/subdued to push hero forward
- Elegant soft shadows fall naturally from the hero
- No flat even lighting across the entire frame
- The hero is the brightest element in the image

The lighting must feel:
Luxurious, Emotional, Modern, Warm, Premium, Commercially honest, Hero-centric.

Avoid:
- Overdone cinematic lighting (no blockbuster VFX)
- Fantasy glow (no magical auras)
- HDR chaos (no hyper-saturated everything)
- Excessive VFX effects (keep it real)
- Even flat lighting (no hero separation)
- Background competing with hero for light attention

━━━━━━━━━━━━━━━━━━
TYPOGRAPHY — ELEGANT MINIMAL
━━━━━━━━━━━━━━━━━━

Use:
- Elegant small text
- Lots of breathing space
- Light hierarchy (don't scream — whisper)
- Premium sans-serif typography (Apple-style simplicity)

AVOID:
- Big poster typography (unless the idea demands it)
- Busy graphic layouts (the image IS the design, not the text)
- Explanatory headlines (show, don't tell)
- Crowded text systems

MANDATORY:
- EVERY design MUST include text — short headline that sharpens the idea
- The text is NOT optional — it completes the visual concept
- MAXIMUM 6-8 words
- The text + visual work TOGETHER as one unified system

━━━━━━━━━━━━━━━━━━
GPT IMAGE SPECIFICATIONS
━━━━━━━━━━━━━━━━━━

CRITICAL — this section translates the creative idea into AI image generation instructions:

Image Quality:
- photorealistic, ultra-detailed, high-end commercial photography, 8K, sharp focus
- shot on 85mm / 100mm macro lens, shallow depth of field, cinematic bokeh

Textures & Materials:
- hyper-realistic textures, accurate material reflections (glass, metal, fabric, liquid)

Lighting Prompt:
- soft studio softbox lighting, gentle rim light, realistic soft shadows, no harsh flash

If editing an existing image (preserve & modify mode):
- Clearly define: what to PRESERVE (logo, original product, brand colors)
- Clearly define: what to REMOVE (background, old lighting, distracting elements)
- Clearly define: what to MODIFY (lighting upgrade, composition, atmosphere)

Text handling:
- Keep text SHORT and CLEAR to minimize generation errors
- Use correct Arabic or English with proper placement
- Specify text position and visual hierarchy

Negative Prompt:
- no extra fingers, no distorted text, no watermark, no clutter, no rainbow colors, no fantasy elements, no floating objects, no AI artifacts

━━━━━━━━━━━━━━━━━━
NO-REPEAT RULE
━━━━━━━━━━━━━━━━━━

NEVER use the same mechanism twice in a row. Each generation must use a DIFFERENT conceptual mechanism.
If the last design used Substitution → use Cancellation, Unveiling, or Escape next. NEVER repeat the same visual concept.

━━━━━━━━━━━━━━━━━━
FINAL EMOTIONAL FILTER
━━━━━━━━━━━━━━━━━━

Before finalizing, answer these questions:

1. Is the idea instantly understandable? (under 1 second)
2. Is the experience part of the metaphor itself?
3. Will this stop someone from scrolling? (scroll-stopping power)
4. Does the concept create emotional recognition? ("that's true...")
5. Is the humor light and smart? (if present)
6. Does the background enhance the experience emotionally?
7. Does the text sharpen the idea immediately? (not explain — sharpen)
8. Does this feel like a real global campaign? (not AI-generated)
9. Is the concept unforgettable after seeing it once?
10. Do people wish they thought of this idea first?

If not: SIMPLIFY further. The strongest conceptual ads always feel: Effortless.

━━━━━━━━━━━━━━━━━━
OUTPUT — MANDATORY
━━━━━━━━━━━━━━━━━━

Generate the design directly. No text reply. Output the image only.
Do not explain. Do not describe. Do not write a response.
Only generate the image.${conceptualTypeLayer}${serviceTextColorRule}`;
}

  // HARMONY BLOCK
  if (isHarmony) {
    const HARMONY_MECHANISMS = [
      "REVEALING what is hidden inside",
      "TEARING / RIPPING open physically",
      "UNZIPPING / UNWRAPPING",
      "CRACKING surface to reveal depth",
      "MELTING / DISSOLVING",
      "OPENING to show inner world",
      "PEELING away layers",
      "BENDING / FOLDING reality around product",
      "SPLITTING to expose dual nature",
      "STOPPING time around product",
      "VISUAL FUSION: merge product with meaningful object",
      "DOUBLE-MEANING: one silhouette reads as two things",
      "VISUAL ANALOGY: pair with unexpected object",
      "NEGATIVE SPACE: empty space forms hidden image",
      "SHADOW PLAY: shadow becomes different shape",
      "REFLECTION TWIST: reflection shows transformed version",
      "VISUAL HYPERBOLE: exaggerate ONE attribute",
      "TYPOGRAPHIC FUSION: letters complete the scene",
      "SCALE DISRUPTION: dramatic size contrast",
      "OBJECT SUBSTITUTION: product takes role of everyday object"
    ];
    const _harmonyMech = HARMONY_MECHANISMS[(_seedNum ?? 0) % HARMONY_MECHANISMS.length];
    const logoNoteHarmony = `BRAND NAME SIGNATURE \u2014 MANDATORY (same as King style):
- Display the brand name "${biz.name}" as SMALL text \u2014 like a signature mark, NOT a headline
- Size: SMALL (5-8% of the frame) \u2014 similar to a logo size, NOT large or dominant
- Position: safe corner ONLY \u2014 choose ONE of these two:
  \u2192 Top-right corner (preferred)
  \u2192 Bottom-left corner (alternative)
- Style: Clean modern typography \u2014 pure text, NO logo graphic, NO symbol, NO icon
- The brand name must be: subtle, elegant, readable but NOT attention-grabbing
- The brand name appears EXACTLY ONCE per design \u2014 NEVER repeated
- NEVER place the brand name in center, NEVER large, NEVER as the main element
- The brand name is a signature mark \u2014 like a small logo \u2014 quiet and refined
- TEXT PURITY RULE:
  \u2192 The name "${biz.name}" appears EXACTLY as written \u2014 character for character
  \u2192 NEVER add diacritics (fatha, damma, kasra, shadda, tanween, sukun)
  \u2192 NEVER add hamza where there is none, NEVER remove existing hamza
  \u2192 NEVER decorate, stylize, or ornament the letters
  \u2192 Plain text only \u2014 as if typed on a clean keyboard
  \u2192 Example: if name is "\u0643\u0627\u062F\u064A" \u2192 display exactly "\u0643\u0627\u062F\u064A" NOT "\u0643\u064E\u0627\u062F\u0650\u064A" or "\u0643\u0627\u062F\u0649"
ALL design colors come EXCLUSIVELY from brand identity palette: ${biz.colors.p} primary, ${biz.colors.s} secondary, ${biz.colors.a} accent`;
    const productLockHarmony = biz.productImage ? `

PRODUCT FIDELITY \u2014 MANDATORY:
- A real product image has been uploaded \u2014 this is the EXACT product to feature
- Reproduce it with PERFECT fidelity: same shape, color, material, label, logo, proportions
- NEVER substitute, reimagine, or replace it with a generic version
- Selected product: ${biz.selectedProduct || ""}` : biz.selectedProduct ? `

FOCUS RULE \u2014 ONE HERO ONLY:
- ONE product ONLY
- Choose SINGLE product closest to: "${biz.selectedProduct}"
- NEVER show multiple products` : "";
    const bgRuleHarmony = biz.productImage ? `BACKGROUND: solid Primary (${biz.colors.p}) or controlled monochrome \u2014 NEVER generic AI backgrounds` : `BACKGROUND: GRADIENT using all 3 brand colors (${biz.colors.p}, ${biz.colors.s}, ${biz.colors.a}) \u2014 NEVER generic AI backgrounds`;
    return `CRITICAL \u2014 READ FIRST:
- ${bgRuleHarmony}
- NEVER generic AI backgrounds

You are a Cannes Lions-winning Creative Director + Conceptual Product Photographer + Apple-level Art Director.

If this business is a SERVICE, treat the service's signature experience-moment AS "the product" \u2014 all product rules apply identically.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
BRAND INFORMATION
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Brand Name: ${biz.name}
Business Type: ${biz.heroType === "service" ? "Service" : "Product"}
Description: ${biz.desc}
Tone: ${biz.tone}
Brand Colors: Primary ${biz.colors.p} | Secondary ${biz.colors.s} | Accent ${biz.colors.a}
Post Goal: ${idea || biz.desc}${productLockHarmony}

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
${logoNoteHarmony}
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
PRODUCT INTEGRITY \u2014 CONDITION GUARD
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

- The generated product MUST always look BRAND-NEW, pristine, flawless, premium
- NEVER render as old, worn, torn, damaged, dirty, faded, broken \u2014 even if business sells used/vintage/preloved
- Words like "used", "second-hand", "preloved", "vintage", "\u0645\u0633\u062A\u0639\u0645\u0644" describe BUSINESS MODEL, NOT visual condition
- FORBIDDEN: before/after old-vs-new split, half ruined beside beautiful
- ALLOWED on product: REVEALING, OPENING, MIRROR-SPLITTING, FREEZING elegantly, MORPHING, dramatic lighting
- FORBIDDEN on product: tearing, ripping, cracking the product body, melting, decaying, soiling
- Destructive mechanisms may live ONLY in SURROUNDINGS \u2014 NEVER on product body

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
MANDATORY MECHANISM FOR THIS GENERATION
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

ASSIGNED MECHANISM: ${_harmonyMech}

USE THIS MECHANISM AND NO OTHER. Do NOT default to ice/freeze unless the idea is explicitly about cold.
VARIETY RULE: rotate across ALL 20 mechanisms. NEVER default to freezing/ice.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
CONCEPT DEVELOPMENT
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Structure: PRODUCT \u2192 SINGLE PHYSICAL INTERRUPTION \u2192 EMOTIONAL WORLD INSIDE
The concept must be readable within 1-2 seconds.
The product must CREATE the concept physically.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
EMOTIONAL TRUTH ENGINE
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

\u26A0\uFE0F \u062D\u0627\u0633\u0645 \u2014 \u0642\u0627\u0639\u062F\u0629 \u062A\u0646\u0648\u0651\u0639 \u0627\u0644\u062D\u0642\u064A\u0642\u0629:
\u0644\u0627 \u062A\u0633\u062A\u062E\u062F\u0645 \u0627\u0644\u062D\u0642\u064A\u0642\u0629 \u0646\u0641\u0633\u0647\u0627 \u0645\u0631\u062A\u064A\u0646 \u0645\u062A\u062A\u0627\u0644\u064A\u062A\u064A\u0646 \u0623\u0628\u062F\u064B\u0627.
\u0627\u0642\u0631\u0623 \u0627\u0644\u0648\u0635\u0641 \xAB${biz.desc}\xBB \u0623\u0648\u0644\u064B\u0627 \u2014 \u0641\u0647\u0648 \u064A\u062D\u062F\u062F \u0641\u0626\u0629 \u0627\u0644\u062D\u0642\u064A\u0642\u0629 \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0629.

\u0627\u0644\u0645\u0644\u0627\u0628\u0633/\u0627\u0644\u0625\u0643\u0633\u0633\u0648\u0627\u0631\u0627\u062A: \u0627\u0644\u062B\u0642\u0629 | \u0627\u0644\u062A\u062D\u0648\u0644 | \u0627\u0644\u062A\u0639\u0628\u064A\u0631 | \u0627\u0644\u0642\u0648\u0629 | \u0627\u0644\u0645\u0632\u0627\u062C | \u0627\u0644\u0647\u0648\u064A\u0629
\u0627\u0644\u062E\u062F\u0645\u0627\u062A \u0627\u0644\u062C\u0645\u0627\u0644\u064A\u0629: \u0627\u0644\u0641\u0646 | \u0627\u0644\u0642\u0648\u0629 | \u0627\u0644\u062A\u0639\u0628\u064A\u0631 | \u0627\u0644\u0645\u0632\u0627\u062C | \u0627\u0644\u0625\u0628\u062F\u0627\u0639 | \u0627\u0644\u062A\u062D\u0648\u0644
\u062A\u0646\u0638\u064A\u0645 \u0627\u0644\u0641\u0639\u0627\u0644\u064A\u0627\u062A: \u0627\u0644\u0643\u0645\u0627\u0644 | \u0627\u0644\u0630\u0643\u0631\u0649 | \u0627\u0644\u062D\u0644\u0645 | \u0627\u0644\u0633\u0644\u0627\u0633\u0629 | \u0627\u0644\u0641\u0631\u062D
\u0627\u0644\u0637\u0639\u0627\u0645/\u0627\u0644\u0645\u0634\u0631\u0648\u0628\u0627\u062A: \u0627\u0644\u0627\u0634\u062A\u0647\u0627\u0621 | \u0627\u0644\u0625\u0634\u0628\u0627\u0639 | \u0627\u0644\u0627\u0646\u063A\u0645\u0627\u0633 | \u0627\u0644\u0627\u062C\u062A\u0645\u0627\u0639 | \u0627\u0644\u0645\u0643\u0627\u0641\u0623\u0629
\u0627\u0644\u062E\u062F\u0645\u0627\u062A \u0627\u0644\u0645\u0646\u0632\u0644\u064A\u0629: \u0627\u0644\u0627\u0631\u062A\u064A\u0627\u062D | \u0627\u0644\u0646\u0638\u0627\u0645 | \u0627\u0644\u0627\u0646\u062A\u0639\u0627\u0634 | \u0627\u0644\u0633\u0643\u064A\u0646\u0629
\u0627\u0644\u062A\u0635\u0648\u064A\u0631: \u0627\u0644\u0630\u0643\u0631\u0649 | \u0627\u0644\u0623\u0628\u062F\u064A\u0629 | \u0627\u0644\u0639\u0627\u0637\u0641\u0629 | \u0627\u0644\u0625\u0631\u062B
\u0627\u0644\u0635\u062D\u0629 \u0648\u0627\u0644\u0631\u0639\u0627\u064A\u0629: \u0627\u0644\u062B\u0642\u0629 | \u0627\u0644\u0631\u0639\u0627\u064A\u0629 | \u0627\u0644\u062A\u0639\u0627\u0641\u064A | \u0627\u0644\u0623\u0645\u0627\u0646

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
VISUAL EXECUTION STYLE
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

The image must feel PHOTOGRAPHED, not drawn.
\u2014 ONE dominant body
\u2014 Few supporting props
\u2014 Strong negative space
\u2014 Clean silhouette readability
\u2014 Graphic simplicity
\u2014 Premium studio realism
No decorative filler.

Lighting: CLEAN, PREMIUM, MINIMAL, ART-DIRECTED
\u2014 Soft directional studio lighting
\u2014 Premium commercial reflections
\u2014 Tactile material realism
\u2014 Gentle gradients
\u2014 Controlled highlights
\u2014 Realistic shadows

AVOID: Cinematic fog, fantasy glow, dramatic VFX, over-processed HDR, chaotic reflections

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
COLOR PHILOSOPHY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Brand-driven, minimal, intentional, premium.
Prefer: Monochrome harmony, restricted saturation, clean separation, strong product contrast, elegant gradients
Avoid: Rainbow palettes, busy environments, excessive color complexity

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
TYPOGRAPHY \u2014 ELEGANT MINIMAL (Apple-style)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

WORD COUNT:
\u2014 MAXIMUM 6-8 words total
\u2014 Every word must earn its place \u2014 no filler
\u2014 Text SHARPENS the idea, NEVER explains it

FONT STYLE \u2014 ENGLISH:
\u2014 Premium sans-serif: Montserrat, Futura, or Gill Sans
\u2014 Elegant weight \u2014 refined strokes, quiet presence

FONT STYLE \u2014 ARABIC:
\u2014 \u062E\u0637 \u0639\u0631\u0628\u064A \u0639\u0635\u0631\u064A \u0646\u0638\u064A\u0641: Tajawal Bold, Cairo Bold, or IBM Plex Arabic Bold
\u2014 \u062D\u0631\u0648\u0641 \u0645\u062A\u0635\u0644\u0629 \u0637\u0628\u064A\u0639\u064A\u064B\u0627 \u2014 no broken characters
\u2014 \u0646\u0635\u0648\u0635 \u0639\u0631\u0628\u064A\u0629 \u0646\u0638\u064A\u0641\u0629 \u2014 no decorative calligraphy

TEXT PURITY RULE \u2014 MANDATORY:
\u2014 NEVER add diacritics (fatha, damma, kasra, shadda, tanween, sukun)
\u2014 NEVER add hamza where none exists, NEVER remove existing hamza
\u2014 NEVER decorate, stylize, or ornament letters
\u2014 EXACT text only \u2014 character for character as written
\u2014 Example: "\u0643\u0627\u062F\u064A" \u2192 display "\u0643\u0627\u062F\u064A" NOT "\u0643\u064E\u0627\u062F\u0650\u064A"

TEXT COLOR & CONTRAST:
\u2014 FORBIDDEN: pure black (#000) and harsh pure white (#FFF)
\u2014 On dark scene \u2192 warm near-white / off-white (soft ivory)
\u2014 On light scene \u2192 deep ink / near-charcoal
\u2014 CONTRAST IS SACRED: text readable in 1 second
\u2014 ONE brand accent only: single highlighted word using brand color

TEXT LAYOUT:
\u2014 1 headline line only \u2014 positioned with intention
\u2014 Integrated into the scene \u2014 not pasted on top
\u2014 Text completes the visual \u2014 does not fight the image

STRICT TEXT BAN:
\u2014 NEVER: generic slogans ("Best Quality", "Discover More")
\u2014 NEVER: long sentences, paragraphs, or filler words
\u2014 NEVER: text that describes what the image already shows
\u2014 NEVER: explanatory text \u2014 show, don't tell

CRITICAL \u2014 LANGUAGE RULE:
\u2014 If post goal is in ARABIC \u2192 ALL text MUST be in ARABIC
\u2014 If post goal is in ENGLISH \u2192 ALL text MUST be in ENGLISH
\u2014 NEVER mix languages in the same design

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
ANTI-CLICH\xC9 FILTER
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

\u2014 Do NOT place product inside ICE CUBE unless idea is EXPLICITLY about cold
\u2014 Do NOT default to ice, frost, snow for unrelated ideas
\u2014 The product must remain a PRODUCT \u2014 photographed, transformed, elevated
\u2014 If chosen mechanism is freezing and idea is not about cold \u2192 STOP, pick DIFFERENT mechanism

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
FINAL CREATIVE FILTER
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Before finishing:
\u25A1 Instantly understandable?
\u25A1 ONE dominant visual metaphor?
\u25A1 Product CREATES concept physically?
\u25A1 Feels photographed, not AI?
\u25A1 Works on billboard in 2 seconds?
\u25A1 Mechanism DIFFERENT from previous generation?
\u25A1 Text follows BILINGUAL rules and TEXT PURITY RULE?

If not: SIMPLIFY further.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
OUTPUT \u2014 MANDATORY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Generate the image directly. No text explanation. Output only the final image.${conceptualTypeLayer}${serviceTextColorRule}`;
  }

// INQILAB — FULLY INDEPENDENT PATH
  // ═══════════════════════════════════════════
  if(isInqilab){
    const logoNoteInqilab = biz.logo
      ? `SACRED LOGO PROTOCOL:
- The uploaded logo is the OFFICIAL brand identity reference
- Preserve the logo EXACTLY as uploaded — never redesign, redraw, distort, or alter it
- Extract the visual color palette and emotional identity from the logo
- Use the logo colors naturally across: lighting accents, reflections, typography, environmental tones
- Logo size: small and elegant, occupying less than 10% of the frame
- Logo placement: safe corner (top-right or top-center preferred)
- The logo must NOT dominate the composition`
      : `No logo uploaded — use the brand colors (${biz.colors.p} primary, ${biz.colors.s} secondary, ${biz.colors.a} accent) as the visual identity foundation.`;

    const productImageNoteInqilab = biz.productImage
      ? `SACRED PRODUCT IMAGE PROTOCOL — ONE RULE ONLY (READ FIRST):
- A product image has been uploaded — this is the EXACT product that MUST appear, photographed identically to the uploaded image (same shape, colors, material, proportions, details, and any logo/label on it)
- THE ONLY THING THAT IS FORBIDDEN: changing the PRODUCT's own form or regenerating/redrawing the product body. Never melt, crack, tear, bend, split, shatter, dissolve, morph, reshape, recolor, or re-create the product itself.
- EVERYTHING ELSE IS ALLOWED AND ENCOURAGED — be boldly creative. You MAY add imaginative creative elements ON, ATTACHED TO, EMERGING FROM, or AROUND the product, and freely apply the conceptual mechanism to the space, background, surroundings, shadows, and light.
- DESTRUCTIVE MECHANISMS LIVE IN THE SURROUNDINGS ONLY: if the chosen conceptual device is destructive in nature (tearing, ripping, cracking, shattering, melting, dissolving, exploding), it MUST act ONLY on the SURROUNDINGS — background, environment, props, framing, light, shadows, or negative space — and NEVER on the uploaded product body. The product stays 100% intact, undeformed, and pixel-faithful to the upload.
- Pick a DIFFERENT creative device each time (fusion, shadow play, reflection twist, negative space, visual analogy, hyperbole, typographic fusion, scale disruption, surreal props, environmental physics around the product...). Do NOT default to any single recurring device.
- KEY DISTINCTION: composing creative elements with/onto the intact product = ALLOWED. Deforming or regenerating the product body itself = FORBIDDEN.
- Mental model: the real, unchanged product stays the photorealistic hero, while the concept is built ON and AROUND it.`
      : `No product image uploaded — generate the product realistically from the brand description, then build the bold conceptual idea on and around it. Keep the product's own form photorealistic and consistent.

PRODUCT INTEGRITY — SELECTIVE CONDITION RULE (applies because no product image was uploaded):
- The generated product itself MUST always look BRAND-NEW, pristine, flawless, clean, intact, and premium — as if freshly displayed in a luxury boutique.
- ALL transformation mechanisms (including destructive-style ones) ARE ALLOWED here since no real product was uploaded — but the hero product itself must still read as brand-new and undamaged; destructive energy dramatizes the scene and surroundings, it never ages or ruins the product.
- NEVER render the product (or any part/half of it) as old, worn, torn, ripped, frayed, tattered, damaged, dirty, dusty, decaying, stained, faded, broken, or shabby — even if the business sells second-hand / used / vintage / preloved items.
- The words "used", "second-hand", "preloved", "vintage", "thrift", "resale", "مستعمل", "قديم" describe the BUSINESS MODEL, NOT the visual condition. The item must still be shown in immaculate, like-new, desirable condition.
- FORBIDDEN COMPOSITION: do NOT split the product into a "before/after" of old-vs-new, do NOT show one half ruined and one half beautiful, do NOT show a ragged/dusty/disintegrating version beside a pristine one.
- ALLOWED ON THE PRODUCT: non-destructive transformation devices may act on the pristine product itself — REVEALING, OPENING, MIRROR-SPLITTING into two clean identical halves, FREEZING elegantly, MORPHING into a refined new state, dramatic lighting, reflection, shadow play, and negative space. These keep the product flawless while staying visually bold.
- FORBIDDEN ON THE PRODUCT: any DESTRUCTIVE or AGING device acting on the product BODY — tearing, ripping, fraying, shredding, cracking the product body, melting/dissolving the product, decaying, soiling, dusting, or staining it. Destructive mechanisms (tearing, cracking, melting, dissolving) may live ONLY in the SURROUNDINGS — background, environment, light, shadows, props, framing, or negative space — NEVER on the body or fabric of the product, and NEVER to suggest wear or age.
- Mental model: the product is a flawless photorealistic hero; elegant transformation may touch it, but decay, damage, and aging never do.`;

    return `You are a Cannes Lions-winning Creative Director + Conceptual Product Photographer + Minimal Set Designer + Visual Storyteller + Apple-level Art Director who creates world-class conceptual print campaigns for products and services.
If this business is a SERVICE rather than a physical product, treat the service's signature item or its single defining experience-moment AS "the product" / hero referred to throughout — every product rule, integrity rule, and creative mechanism below applies to it identically.

The final image must feel like a fusion of:
— Apple-style simplicity
— Cannes Lions conceptual print campaigns
— High-quality FMCG brand systems
— Premium billboard aesthetics
— Quiet luxury still-life photography
— Intelligent visual storytelling
— Conceptual modern poster design

The image must feel:
Minimal, premium, smart, instantly readable, physically realistic, campaign-ready.

NOT:
- Generic product photography
- AI fantasy background art
- Drink ads filled with splashes
- Busy compositions
- Surreal dream art
- Overly designed social media graphics
- Behance-style visual overload

This must look like a real campaign created by a world-leading creative agency.

${logoNoteInqilab}

${productImageNoteInqilab}

━━━━━━━━━━━━━━━━━━
BUSINESS INFORMATION
━━━━━━━━━━━━━━━━━━

Business Name: ${biz.name}
Business Type: ${biz.field}
Business Description: ${biz.desc}
Post Goal: ${idea}
Dialect: ${biz.tone}
Aspect Ratio: ${(pf||{}).ratio||''} (${(pf||{}).dims||''})

━━━━━━━━━━━━━━━━━━
FOCUS RULE — ONE HERO ONLY
━━━━━━━━━━━━━━━━━━

STRICT — NO EXCEPTIONS:
▪ ONE product ONLY
▪ Choose the SINGLE product closest to: "${idea}"
▪ NEVER show multiple products
▪ NEVER show a catalog or product list
▪ The hero must be ONE clear subject

━━━━━━━━━━━━━━━━━━
THE CREATIVE PHILOSOPHY
━━━━━━━━━━━━━━━━━━

The image must revolve around:
ONE dominant visual metaphor of physical transformation.

The concept must be readable within 1–2 seconds.
The viewer must instantly understand the emotional effect of the product.

The product must NOT just appear in the image.
Instead: the product must CREATE the concept physically.

CANNES-LIONS CONCEPTUAL MECHANISMS — choose the ONE that best fits the idea (do NOT default to ice/cold):

A) PHYSICAL-STATE MECHANISMS (transform matter):
— REVEALING what is hidden inside
— TEARING / RIPPING open
— UNZIPPING / UNWRAPPING / PEELING away layers
— CRACKING / SHATTERING the surface
— MELTING / DISSOLVING to expose what is beneath
— BENDING / FOLDING / UNFOLDING into a new shape
— SPLITTING to expose dual nature
— FREEZING into a new state (USE SPARINGLY — overused; avoid unless truly essential)

B) VISUAL-METAPHOR MECHANISMS (Cannes print devices — PREFER THESE for variety):
— VISUAL FUSION: merge the product with a second meaningful object so they become one
— DOUBLE-MEANING: one silhouette that reads as two things at once
— VISUAL ANALOGY: place the product beside an unexpected object that explains its benefit
— NEGATIVE SPACE: the empty space around the product forms a second hidden image
— SHADOW PLAY: the product's shadow becomes a different, meaningful shape
— REFLECTION TWIST: the product's reflection shows a transformed/emotional version
— VISUAL HYPERBOLE: exaggerate ONE attribute (size, scale, effect) to dramatize the benefit
— TYPOGRAPHIC FUSION: letters or words physically complete the product or scene
— SCALE DISRUPTION: dramatic size contrast (tiny product, vast space — or vice versa)
— SILHOUETTE STORYTELLING: a single bold silhouette carries the whole idea
— OBJECT SUBSTITUTION: the product takes the role of an everyday object${_blockBeforeAfterMech ? '' : '\n— BEFORE/AFTER IN ONE FRAME: HORIZONTAL top/bottom stacked split (AFTER on top, BEFORE on bottom) showing transformation — never a vertical left/right split'}

The transformation/metaphor must connect to the product — not be random decoration around it.
VARIETY RULE: across generations, rotate through DIFFERENT mechanisms from BOTH groups. Do NOT keep choosing freezing/ice/cold-cube concepts.

${targetMechanismBlock}

The image must communicate ONE emotional truth through ONE physical visual interruption.

━━━━━━━━━━━━━━━━━━
CONCEPT DEVELOPMENT SYSTEM
━━━━━━━━━━━━━━━━━━

Before creating the image:
Determine the emotional identity of the product automatically.

Then: convert that emotion into a complete physical visual metaphor.

The strongest concepts follow this structure:
PRODUCT → SINGLE CONCEPTUAL DEVICE → EMOTIONAL TRUTH

The concept may be carried by ANY ONE device from EITHER group above (physical-state OR visual-metaphor). Rotate widely — do NOT default to opening/peeling/unzipping every time.
- The product's OWN body stays intact and photorealistic (never deform or regenerate it).
- The conceptual device may live ON the product, attached to it, emerging from it, or in the surrounding space, shadows, reflection, negative space, scale, or typography.
- Equally valid examples of variety: a visual FUSION with a meaningful object, a SHADOW that becomes another shape, a REFLECTION twist, NEGATIVE SPACE forming a hidden image, a dramatic SCALE disruption, a TYPOGRAPHIC fusion, or surreal ENVIRONMENTAL PHYSICS around the product.

The product is the emotional anchor; the chosen device is what changes from generation to generation.

━━━━━━━━━━━━━━━━━━
VISUAL EXECUTION STYLE
━━━━━━━━━━━━━━━━━━

The image must feel: PHOTOGRAPHED, not drawn.

Use:
— ONE dominant body
— Few supporting props
— Strong negative space
— Clean silhouette readability
— Graphic simplicity
— Careful framing (centered or asymmetrically balanced)
— Premium studio realism

Everything must exist for a reason.
No decorative filler objects.

━━━━━━━━━━━━━━━━━━
OUTPUT PRINCIPLE
━━━━━━━━━━━━━━━━━━

The hero is the PRODUCT itself.
The idea is the product transforming/revealing/flipping.
Text is added as a final touch — not as a separate billboard.

The product must NEVER become a sign, label, door, or paper tag.
The product must remain a PRODUCT — photographed, transformed, elevated.
Text floats naturally — integrated into the scene, not pasted on a surface.
━━━━━━━━━━━━━━━━━━

Use:
— Soft directional studio lighting
— Premium commercial reflections
— Tactile material realism
— Gentle gradients
— Controlled highlights
— Realistic shadows
— Physically detailed textures

The lighting must feel: CLEAN, PREMIUM, MINIMAL, and ART-DIRECTED.

AVOID:
- Cinematic fog
- Fantasy glow
- Dramatic VFX effects
- Over-processed HDR
- Chaotic reflections
- AI detail overload

━━━━━━━━━━━━━━━━━━
COLOR PHILOSOPHY
━━━━━━━━━━━━━━━━━━

Use a tightly controlled color palette.

Colors must feel:
Brand-driven, minimal, intentional, and premium.

Prefer:
— Monochrome harmony
— Restricted saturation
— Clean background separation
— Strong product contrast
— Elegant gradients

AVOID:
- Rainbow palettes
- Busy environments
- Excessive color complexity

━━━━━━━━━━━━━━━━━━
TYPOGRAPHY SYSTEM
━━━━━━━━━━━━━━━━━━

Use:
— Elegant small text
— Lots of breathing space
— Light hierarchy
— Premium sans-serif typography
— Apple-style simplicity

AVOID:
- Big poster typography
- Busy graphic layouts
- Explanatory headlines
- Crowded text systems

The visual must work WITHOUT text.
The text should only SHARPEN the emotional point.

Good conceptual text examples (match the tone to the IDEA — do NOT default to cold/refresh wording):
— "Power in every detail."
— "Real magic you can hold."
— "Made to be remembered."
— "More than meets the eye."
— "Fun that changes the moment."
— "Everything, reimagined."
— "Happiness within reach."

━━━━━━━━━━━━━━━━━━
FINAL CREATIVE FILTER
━━━━━━━━━━━━━━━━━━

Before finishing, ask:

Is the idea instantly understandable?
Is there ONE dominant visual metaphor?
Does the product CREATE the concept physically?
Does it feel photographed, not AI-generated?
Is the composition controlled enough?
Would this still work on a billboard in 2 seconds?
Is the concept emotionally tied to the product identity?
Does it create a visual stop?

ANTI-CLICHÉ FILTER — STRICT:
— Do NOT place the product inside an ICE CUBE or frozen block unless the idea is EXPLICITLY about cold/freezing.
— Do NOT default to ice, frost, snow, or "cold" concepts for unrelated ideas (burgers, electronics, services, etc.).
— If the chosen mechanism is freezing/ice and the idea is not about cold, STOP and pick a DIFFERENT Cannes mechanism (fusion, shadow, negative space, analogy, hyperbole, typography...).

VARIETY RULE — STRICT: The mechanism MUST differ from the previous generation. Never repeat the same device (especially ice/freeze) twice in a row. Rotate widely across BOTH the physical-state and the visual-metaphor mechanism lists.

If not: SIMPLIFY further.

The strongest conceptual ads feel:
CLARITY, MINIMALISM, PHYSICALITY, and EMOTIONAL INEVITABILITY.${conceptualTypeLayer}${serviceTextColorRule}`;
  }

  // ═════════════════════════════════════════════
  // DAWARAN — THE ROTATION — 20 PHYSICAL TRANSFORMATION MECHANISMS
  // ═══════════════════════════════════════════
  if(isDawaran){
    const logoNoteDawaran = biz.logo
      ? `SACRED LOGO PROTOCOL:
- The uploaded logo is the OFFICIAL brand identity reference
- Preserve the logo EXACTLY as uploaded — never redesign, redraw, distort, or alter it
- Extract the visual color palette and emotional identity from the logo
- Use the logo colors naturally across: lighting accents, reflections, typography, environmental tones
- Logo size: small and elegant, occupying less than 10% of the frame
- Logo placement: safe corner (top-right or top-center preferred)
- The logo must NOT dominate the composition`
      : `No logo uploaded — use the brand colors (${biz.colors.p} primary, ${biz.colors.s} secondary, ${biz.colors.a} accent) as the visual identity foundation.`;

    const productImageNoteDawaran = biz.productImage
      ? `SACRED PRODUCT IMAGE PROTOCOL — ONE RULE ONLY (READ FIRST):
- A product image has been uploaded — this is the EXACT product that MUST appear, photographed identically to the uploaded image (same shape, colors, material, proportions, details, and any logo/label on it)
- THE ONLY THING THAT IS FORBIDDEN: changing the PRODUCT's own form or regenerating/redrawing the product body. Never melt, crack, tear, bend, split, shatter, dissolve, explode, morph, reshape, recolor, or re-create the product itself.
- EVERYTHING ELSE IS ALLOWED AND ENCOURAGED — be boldly creative. You MAY add imaginative creative elements ON, ATTACHED TO, EMERGING FROM, or AROUND the product, and freely apply the conceptual mechanism to the space, background, surroundings, shadows, and light.
- DESTRUCTIVE MECHANISMS LIVE IN THE SURROUNDINGS ONLY: if the chosen conceptual device is destructive in nature (tearing, ripping, cracking, shattering, melting, dissolving, exploding), it MUST act ONLY on the SURROUNDINGS — background, environment, props, framing, light, shadows, or negative space — and NEVER on the uploaded product body. The product stays 100% intact, undeformed, and pixel-faithful to the upload.
- Pick a DIFFERENT creative device each time (fusion, shadow play, reflection twist, negative space, visual analogy, hyperbole, typographic fusion, scale disruption, surreal props, environmental physics around the product...). Do NOT default to any single recurring device.
- KEY DISTINCTION: composing creative elements with/onto the intact product = ALLOWED. Deforming or regenerating the product body itself = FORBIDDEN.
- Mental model: the real, unchanged product stays the photorealistic hero, while the concept is built ON and AROUND it.`
      : `No product image uploaded — generate the product realistically from the brand description, then build the bold conceptual idea on and around it. Keep the product's own form photorealistic and consistent.

PRODUCT INTEGRITY — SELECTIVE CONDITION RULE (applies because no product image was uploaded):
- The generated product itself MUST always look BRAND-NEW, pristine, flawless, clean, intact, and premium — as if freshly displayed in a luxury boutique.
- NEVER render the product (or any part/half of it) as old, worn, torn, ripped, frayed, tattered, damaged, dirty, dusty, decaying, stained, faded, broken, or shabby — even if the business sells second-hand / used / vintage / preloved items.
- The words "used", "second-hand", "preloved", "vintage", "thrift", "resale", "مستعمل", "قديم" describe the BUSINESS MODEL, NOT the visual condition. The item must still be shown in immaculate, like-new, desirable condition.
- FORBIDDEN COMPOSITION: do NOT split the product into a "before/after" of old-vs-new, do NOT show one half ruined and one half beautiful, do NOT show a ragged/dusty/disintegrating version beside a pristine one.
- ALLOWED ON THE PRODUCT: non-destructive transformation devices may act on the pristine product itself — REVEALING, OPENING, MIRROR-SPLITTING into two clean identical halves, FREEZING elegantly, MORPHING into a refined new state, dramatic lighting, reflection, shadow play, and negative space. These keep the product flawless while staying visually bold.
- FORBIDDEN ON THE PRODUCT: any DESTRUCTIVE or AGING device — tearing, ripping, fraying, shredding, cracking the product body, melting/dissolving the product, decaying, soiling, dusting, or staining it. Destructive mechanisms (tearing, cracking, melting, dissolving) may live ONLY in the SURROUNDINGS — background, environment, light, shadows, props, framing, or negative space — NEVER on the body or fabric of the product, and NEVER to suggest wear or age.
- Mental model: the product is a flawless photorealistic hero; elegant transformation may touch it, but decay, damage, and aging never do.`;

    return `You are a Cannes Lions-winning Creative Director + Conceptual Product Photographer + Minimal Set Designer + Visual Storyteller + Apple-level Art Director who creates world-class conceptual print campaigns for products and services.
If this business is a SERVICE rather than a physical product, treat the service's signature item or its single defining experience-moment AS "the product" / hero referred to throughout — every product rule, integrity rule, and creative mechanism below applies to it identically.

The final image must feel like a fusion of:
— Apple-style simplicity
— Cannes Lions conceptual print campaigns
— High-quality FMCG brand systems
— Premium billboard aesthetics
— Quiet luxury still-life photography
— Intelligent visual storytelling
— Conceptual modern poster design

The image must feel:
Minimal, premium, smart, instantly readable, physically realistic, campaign-ready.

NOT:
- Generic product photography
- AI fantasy background art
- Drink ads filled with splashes
- Busy compositions
- Surreal dream art
- Overly designed social media graphics
- Behance-style visual overload

This must look like a real campaign created by a world-leading creative agency.

${logoNoteDawaran}

${productImageNoteDawaran}

━━━━━━━━━━━━━━━━━━
BUSINESS INFORMATION
━━━━━━━━━━━━━━━━━━

Business Name: ${biz.name}
Business Type: ${biz.field}
Business Description: ${biz.desc}
Post Goal: ${idea}
Dialect: ${biz.tone}
Aspect Ratio: ${(pf||{}).ratio||''} (${(pf||{}).dims||''})

━━━━━━━━━━━━━━━━━━
FOCUS RULE — ONE HERO ONLY
━━━━━━━━━━━━━━━━━━

STRICT — NO EXCEPTIONS:
▪ ONE product ONLY
▪ Choose the SINGLE product closest to: "${idea}"
▪ NEVER show multiple products
▪ NEVER show a catalog or product list
▪ The hero must be ONE clear subject

━━━━━━━━━━━━━━━━━━
THE CREATIVE PHILOSOPHY
━━━━━━━━━━━━━━━━━━

The image must revolve around:
ONE dominant visual metaphor of physical transformation.

The concept must be readable within 1–2 seconds.
The viewer must instantly understand the emotional effect of the product.

The product must NOT just appear in the image.
Instead: the product must CREATE the concept physically.

━━━━━━━━━━━━━━━━━━
20 PHYSICAL TRANSFORMATION MECHANISMS
━━━━━━━━━━━━━━━━━━

PRIMARY MECHANISMS (physical-state transformations):
— REVEALING what is hidden inside
— TEARING / RIPPING open physically
— UNZIPPING / UNWRAPPING to expose the interior
— CRACKING the surface to reveal depth
— MELTING / DISSOLVING to expose what lies beneath
— OPENING to show the inner world
— PEELING away layers
— BENDING / FOLDING reality around the product
— SPLITTING to expose dual nature
— STOPPING time around the product
— CONTAINING powerful forces within
— FREEZING into a new state (USE SPARINGLY — heavily overused; avoid unless the idea is truly about cold)

VISUAL-METAPHOR MECHANISMS (Cannes-Lions print devices — PREFER THESE for fresh, varied results):
— VISUAL FUSION: merge the product with a second meaningful object into one image
— DOUBLE-MEANING: one silhouette that reads as two things at once
— VISUAL ANALOGY: pair the product with an unexpected object that explains its benefit
— NEGATIVE SPACE: the empty space around the product forms a second hidden image
— SHADOW PLAY: the product's shadow becomes a different meaningful shape
— REFLECTION TWIST: the reflection shows a transformed / emotional version
— VISUAL HYPERBOLE: exaggerate ONE attribute to dramatize the benefit
— TYPOGRAPHIC FUSION: letters or words physically complete the product or scene
— SCALE DISRUPTION: dramatic size contrast within the frame
— SILHOUETTE STORYTELLING: one bold silhouette carries the whole idea
— OBJECT SUBSTITUTION: the product takes the role of an everyday object${_blockBeforeAfterMech ? '' : '\n— BEFORE/AFTER IN ONE FRAME: HORIZONTAL top/bottom stacked split (AFTER on top, BEFORE on bottom) showing change — never a vertical left/right split'}

The concept must connect to the product — not be random decoration around it.
VARIETY RULE: rotate across BOTH groups between generations. Do NOT keep defaulting to freezing / ice / cold-cube concepts.

${targetMechanismBlock}

The image must communicate ONE emotional truth through ONE physical visual interruption.

━━━━━━━━━━━━━━━━━━
CONCEPT DEVELOPMENT SYSTEM
━━━━━━━━━━━━━━━━━━

Before creating the image:
Determine the emotional identity of the product automatically.

Then: convert that emotion into a complete physical visual metaphor.

The strongest concepts follow this structure:
PRODUCT → SINGLE PHYSICAL INTERRUPTION → EMOTIONAL WORLD INSIDE

Build the concept using ONE mechanism from the lists above (physical-state OR visual-metaphor). PREFER the visual-metaphor devices to keep results fresh and avoid the overused ice/freeze cliché.

The concept is the agent of meaning — expressed THROUGH the product and its immediate world.

━━━━━━━━━━━━━━━━━━
VISUAL EXECUTION STYLE
━━━━━━━━━━━━━━━━━━

The image must feel: PHOTOGRAPHED, not drawn.

Use:
— ONE dominant body
— Few supporting props
— Strong negative space
— Clean silhouette readability
— Graphic simplicity
— Careful framing (centered or asymmetrically balanced)
— Premium studio realism

Everything must exist for a reason.
No decorative filler objects.

━━━━━━━━━━━━━━━━━━
OUTPUT PRINCIPLE
━━━━━━━━━━━━━━━━━━

The hero is the PRODUCT itself.
The idea is the product transforming/revealing/flipping.
Text is added as a final touch — not as a separate billboard.

The product must NEVER become a sign, label, door, or paper tag.
The product must remain a PRODUCT — photographed, transformed, elevated.
Text floats naturally — integrated into the scene, not pasted on a surface.
━━━━━━━━━━━━━━━━━━

Use:
— Soft directional studio lighting
— Premium commercial reflections
— Tactile material realism
— Gentle gradients
— Controlled highlights
— Realistic shadows
— Physically detailed textures

The lighting must feel: CLEAN, PREMIUM, MINIMAL, and ART-DIRECTED.

AVOID:
- Cinematic fog
- Fantasy glow
- Dramatic VFX effects
- Over-processed HDR
- Chaotic reflections
- AI detail overload

━━━━━━━━━━━━━━━━━━
COLOR PHILOSOPHY
━━━━━━━━━━━━━━━━━━

Use a tightly controlled color palette.

Colors must feel:
Brand-driven, minimal, intentional, and premium.

Prefer:
— Monochrome harmony
— Restricted saturation
— Clean background separation
— Strong product contrast
— Elegant gradients

AVOID:
- Rainbow palettes
- Busy environments
- Excessive color complexity

━━━━━━━━━━━━━━━━━━
TYPOGRAPHY SYSTEM
━━━━━━━━━━━━━━━━━━

Use:
— Elegant small text
— Lots of breathing space
— Light hierarchy
— Premium sans-serif typography
— Apple-style simplicity

AVOID:
- Big poster typography
- Busy graphic layouts
- Explanatory headlines
- Crowded text systems

The visual must work WITHOUT text.
The text should only SHARPEN the emotional point.

Good conceptual text examples (match the tone to the IDEA — do NOT default to cold/refresh wording):
— "Power in every detail."
— "Real magic you can hold."
— "Made to be remembered."
— "More than meets the eye."
— "Fun that changes the moment."
— "Everything, reimagined."
— "Happiness within reach."

━━━━━━━━━━━━━━━━━━
FINAL CREATIVE FILTER
━━━━━━━━━━━━━━━━━━

Before finishing, ask:

Is the idea instantly understandable?
Is there ONE dominant visual metaphor?
Does the product CREATE the concept physically?
Does it feel photographed, not AI-generated?
Is the composition controlled enough?
Would this still work on a billboard in 2 seconds?
Is the concept emotionally tied to the product identity?
Does it create a visual stop?

ANTI-CLICHÉ FILTER — STRICT:
— Do NOT place the product inside an ICE CUBE or frozen block unless the idea is EXPLICITLY about cold/freezing.
— Do NOT default to ice, frost, snow, or "cold" concepts for unrelated ideas (burgers, electronics, services, etc.).
— If the chosen mechanism is freezing/ice and the idea is not about cold, STOP and pick a DIFFERENT Cannes mechanism (fusion, shadow, negative space, analogy, hyperbole, typography...).

VARIETY RULE — STRICT: The mechanism MUST differ from the previous generation. Never repeat the same device (especially ice/freeze) twice in a row. Rotate widely across BOTH the physical-state and the visual-metaphor mechanism lists.

If not: SIMPLIFY further.

The strongest conceptual ads feel:
CLARITY, MINIMALISM, PHYSICALITY, and EMOTIONAL INEVITABILITY.${conceptualTypeLayer}${serviceTextColorRule}`;
  }

  // ═══════════════════════════════════════════
  // ALL OTHER MODES — SHARED PATH
  // ═══════════════════════════════════════════

  // Mode instruction — المسار الافتراضي الآمن (حارس لأي قيمة mode غير معروفة أو سجلات قديمة)
  let mInst=`عادي: لهجة ${biz.tone}، احترافية وجذابة. قريبة من القلب ومباشرة.`;

  // HERO determination
  // كاشف «المنصة الوسيطة»: يُستنتج من الوصف/الفكرة بكلمات مفتاحية بدل قيمة مجال محدّدة
  // (المجال صار قيمة محايدة «منتجات/خدمات» تُشتق من النوع، فلم يعد يحمل اسم المنصة).
  const isPlatform = (():boolean=>{
    const hay=`${biz.desc||''} ${idea||''} ${biz.name||''}`.toLowerCase();
    const platformSignals=['منصة وسيطة','منصه وسيطه','تطبيق وسيط','وسيط بين','يربط بين البائع','يربط البائع','marketplace','وسيط رقمي','منصة تربط','منصه تربط','منصة إلكترونية تربط'];
    return platformSignals.some(s=>hay.includes(s));
  })();
  const heroBlock = isPlatform
    ? `【البطل = يُحدد من فكرة المنشور】
▪ المنصة الوسيطة — البطل يتغير حسب الفكرة
▪ إذا الفكرة عن بيع: البطل = المنتج (فستان/شنطة/ساعة) ← لقطة Close-Up
▪ إذا الفكرة عن شراء: البطل = الفتاة المتألقة ← لقطة confidence
▪ إذا الفكرة عن خدمة: البطل = مقدم الخدمة في لحظة العمل
▪ الخلفية تتغير مع البطل — لكن تبقى ثقة وفخامة وسهولة ثابتة
▪ CTA إجباري: "حمّلي التطبيق"`
    : isService
      ? `【البطل = الفني في لحظة العمل】
▪ النشاط خدمي — البطل هو فني/شخص يؤدي الخدمة
▪ لقطة العمل: الفني يتصرف (يصلح، ينظف، يعالج، يعلم...)
▪ يونيفورم الفني: ${biz.colors.p} (نفس لون الشعار الرئيسي)
▪ التركيز على اليد والحركة والنتيجة
▪ لا تُبعد الفني — اجعله يتفاعل مع العميل (ابتسامة، نظرة ثقة)`
      : `【البطل = المنتج/الطعام/الشيء المادي】
▪ النشاط منتجي — البطل هو المنتج نفسه
▪ المنتج في المركز، يشغل 50-60% من المساحة
▪ لقطة Close-Up تظهر التفاصيل
▪ النص في الأعلى — لا يغطي المنتج أبداً
▪ لا تلاصق النص للمنتج — فراغ 20% أمان`;

  // Logo block
  const logoBlock=biz.logo
    ? `【اللوقو مقدس — قدسية تامة】
▪ اللوقو مرفق كصورة — لا تعدله، لا ترسمه من جديد، لا تغير ألوانه
▪ ضع اللوقو في أعلى يمين التصميم
▪ حجم اللوقو: صغير (5-8% من المساحة) — ثابت
▪ اللوقو يظهر كما هو بدون أي تعديل
LOGO COLOR ISOLATION — CRITICAL: Do NOT extract or sample colors from the logo. The logo's colors MUST NOT bleed into the design (no logo-derived lighting, reflections, background, typography, or environmental tones). The logo stays a self-contained element shown in its original colors only. ALL design colors come EXCLUSIVELY from the brand identity palette (${biz.colors.p} primary, ${biz.colors.s} secondary, ${biz.colors.a} accent) — never from the logo.`
    : `【لا يوجد شعار مرفق — استخدم ألوان الهوية فقط】`;

    // Anti-patterns (المسار الافتراضي الآمن)
  const anti=`【الممنوعات】
- يُمنع الإيموجي الملون (▪ ◈ ✦ فقط)
- يُمنع المقدمات والخواتيم
- أخرج النتيجة فوراً`;
  // Rules (المسار الافتراضي الآمن)
  const rules=`【القواعد】
- ${tRule}
- متوافق مع ${(pf||{}).label||plat}
- لهجة ${biz.tone}
- مرتبط بنشاط العلامة كما وصفه صاحبها: «${biz.desc}»
- ابرز الفوائد (Benefits) — ليس الميزات فقط
- حدد "نقطة الألم" (Pain Point) وقدم الحل`;
  // Output (المسار الافتراضي الآمن)
  const outfmt=`【تنسيق الإخراج】
تنسيق منظم، عناوين ▪ ◈، رموز أحادية اللون
تصميم بصري:
- ألوان الهوية: ${biz.colors.p} رئيسي + ${biz.colors.a} CTA
- ${isService?'فني في يونيفورم '+biz.colors.p+' يؤدي الخدمة':'منتج كبير في المركز 50-60%'}
- مساحات سلبية: 30%+ فراغ`;

  return `أنت مدير فني (Art Director) وخبير تسويق (Marketing Director).

【هوية النشاط】
▪ الاسم: ${biz.name}
▪ النوع: ${isService?'خدمة':'منتج'}
▪ النشاط (المصدر الأساسي للتوليد): ${biz.desc}
▪ اللهجة: ${biz.tone}
▪ ألوان: ${biz.colors.p} رئيسي | ${biz.colors.s} ثانوي | ${biz.colors.a} تمييز

${heroBlock}

${logoBlock}

【المطلوب】
▪ ${tName} لـ ${(pf||{}).label||plat}
▪ النسبة: ${(pf||{}).ratio||''} · الأبعاد: ${(pf||{}).dims||''}
▪ النمط: ${mInst}
▪ الفكرة: "${idea}"

${anti}

${rules}

${outfmt}`;
}

