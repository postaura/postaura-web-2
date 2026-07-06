// بيانات العرض للواجهة — مطابقة لمعرّفات المحرك الأصلي (للاستخدام في الاختيار فقط)
export type ModeCard = { id: string; label: string; d: string; dt: string; for: "all" | "service" | "product" };
export type TypeCard = { id: string; label: string; em: string };
export type PlatCard = { id: string; label: string; ratio: string; dims: string; tips: string; comingSoon?: boolean; disabled?: boolean };

export const MODES: ModeCard[] = [
  { id: "inqilab", label: "الإعلاني", d: "تحول جسدي بصري", dt: "عقل مبني على قواعد الفيزياء في علم التصميم.", for: "all" },
  { id: "conceptual_services", label: "إبداعي", d: "إعلان عاطفي مفاهيمي", dt: "عقل مبني على قواعد احترافية عالمية للتصميم.", for: "all" },
  { id: "dawaran", label: "بلا حدود", d: "تحول فيزيائي شامل", dt: "عقل مبني على قواعد التصميم التي فازت بجوائز الأوسكار.", for: "all" },
  { id: "conceptual", label: "المفاهيمي", d: "إعلان عاطفي مفاهيمي", dt: "عقل مبني على قواعد نفسية في علم التصميم.", for: "all" },
  { id: "hurr", label: "بلا قيود", d: "إعلان فاخر بألوان حرة", dt: "حرية لونية كاملة دون التزام بألوان الهوية — اللون يخدم العاطفة والمفهوم.", for: "all" },
  { id: "king", label: "ملكي", d: "حملة مفاهيمية ملكية فاخرة", dt: "ستة عقول إبداعية في عقل واحد — اسم النشاط كتوقيع صغير بلا لوقو، حقائق عاطفية متجددة، وإضاءة سينمائية على مستوى Cannes Lions و Apple و Vogue.", for: "all" },
  { id: "harmony", label: "تناسق", d: "تحول جسدي بصري بلغتين", dt: "عقل مبني على الحقائق العاطفية المتجددة مع نظام طباعة ثنائي اللغة على مستوى Cannes Lions.", for: "all" },
];

// نمط "بلا قيود" (hurr): 20 لوناً فاخراً يختار العميل أحدها إجبارياً. متطابق مع HURR_COLORS في shared/promptEngine.ts
export type HurrColorCard = { id: string; ar: string; hex: string };
export const HURR_COLORS: HurrColorCard[] = [
  { id: "navy", ar: "أزرق بحري لامع", hex: "#0B1F3A" },
  { id: "espresso", ar: "بني إسبريسو غني", hex: "#3A2418" },
  { id: "emerald", ar: "أخضر زمردي فاخر", hex: "#0F5D45" },
  { id: "coral", ar: "مرجاني دافئ", hex: "#E2563E" },
  { id: "charcoal", ar: "فحمي فاخر", hex: "#2B2B2E" },
  { id: "cream", ar: "كريمي غني", hex: "#EFE7D7" },
  { id: "graphite", ar: "رمادي جرافيت لامع", hex: "#3C4044" },
  { id: "sunset", ar: "درجات الغروب الهادئة", hex: "#C97B63" },
  { id: "purple", ar: "بنفسجي عميق", hex: "#3B2452" },
  { id: "taupe", ar: "بيج توب دافئ", hex: "#9C8C7A" },
  { id: "burgundy", ar: "خمري بورجوندي", hex: "#5A1A2B" },
  { id: "forest", ar: "أخضر غابات داكن", hex: "#1E3A2F" },
  { id: "gold", ar: "ذهبي شمبانيا", hex: "#C9A24B" },
  { id: "terracotta", ar: "طيني تيراكوتا", hex: "#B5573A" },
  { id: "teal", ar: "أزرق مخضر تيل", hex: "#0E4D52" },
  { id: "blush", ar: "وردي بلاش هادئ", hex: "#E0B6AE" },
  { id: "slate", ar: "أزرق إردوازي", hex: "#46586E" },
  { id: "midnight", ar: "أسود منتصف الليل", hex: "#121214" },
  { id: "olive", ar: "زيتي فاخر", hex: "#5C5A2E" },
  { id: "ivory", ar: "عاجي ناعم", hex: "#F2ECE1" },
];

export const TYPES: TypeCard[] = [
  { id: "snap", label: "إبداعي", em: "📸" }, { id: "carousel", label: "كاروسيل", em: "🎠" },
  { id: "offer", label: "عرض سعري", em: "🏷️" },
  { id: "testimonial", label: "شهادة عميل", em: "⭐" }, { id: "beforeafter", label: "قبل / بعد", em: "🔄" }, { id: "faq", label: "سؤال وجواب", em: "❓" },
  { id: "launch", label: "إطلاق منتج", em: "🚀" }, { id: "myth", label: "تصحيح خرافة", em: "✅" }, { id: "occasion", label: "تهنئة", em: "🎊" },
];

// أنواع المحتوى متعددة النواتج (تولّد أكثر من تصميم واحد — تستهلك أكثر).
export const MULTI_OUTPUT_TYPES: Record<string, { count: number; note: string }> = {
  carousel: { count: 3, note: "يولّد 3 شرائح متسلسلة — يستهلك 3 أضعاف." },
};

export const PLATS: PlatCard[] = [
  { id: "ig_story", label: "انستقرام ستوري", ratio: "9:16", dims: "1080x1920", tips: "ستوري عمودي" },
  { id: "ig_post", label: "انستقرام بوست", ratio: "4:5", dims: "1088x1360", tips: "منشور عمودي" },
  { id: "twitter", label: "تويتر", ratio: "16:9 أو 1:1", dims: "1200x675", tips: "نص مختصر تحت 280 حرف" },
  { id: "facebook", label: "فيسبوك", ratio: "1.91:1 أو 1:1", dims: "1200x630", tips: "نصوص طويلة مسموح" },
  { id: "linkedin", label: "لينكدإن", ratio: "1.91:1 أو 1:1", dims: "1200x627", tips: "نص رسمي احترافي" },
  { id: "snapchat", label: "سناب شات", ratio: "9:16", dims: "1080x1920", tips: "محتوى عفوي خفيف" },
  { id: "tiktok", label: "تيك توك فيديو", ratio: "9:16", dims: "1080x1920", tips: "فيديو عمودي 15-60 ثانية", disabled: true },
  { id: "ig_reels", label: "انستقرام ريلز", ratio: "9:16", dims: "1080x1920", tips: "فيديو 15-90 ثانية", disabled: true },
];

// نبرات الصوت السريعة للمولّد
export const TONES: { id: string; label: string; em: string }[] = [
  // «إبداعية» تأخذ موضع «احترافية رسمية» السابق؛ الاسم الظاهر فقط «إبداعية» بينما الـ id (المحقون في البرومبت) يبقى «مضحكة وخفيفة».
  { id: "مضحكة وخفيفة", label: "إبداعية", em: "😄" },
  { id: "احترافية رسمية", label: "احترافية رسمية", em: "👔" },
  { id: "ودية وعفوية", label: "ودية وعفوية", em: "🤝" },
  { id: "تحفيزية وقوية", label: "تحفيزية وقوية", em: "🚀" },
  { id: "فاخرة وراقية", label: "فاخرة وراقية", em: "💎" },
  { id: "شبابية وعصرية", label: "شبابية وعصرية", em: "🔥" },
  { id: "دافئة وعائلية", label: "دافئة وعائلية", em: "🏡" },
  { id: "تعليمية وتوعوية", label: "تعليمية وتوعوية", em: "📚" },
  { id: "جريئة", label: "جريئة", em: "⚡" },
  { id: "مرحة", label: "مرحة", em: "🎉" },
  { id: "رومانسية", label: "رومانسية", em: "💕" },
  { id: "ذكية", label: "ذكية", em: "🧠" },
];

export function modeLabel(id: string) { return MODES.find((m) => m.id === id)?.label ?? id; }
export function typeLabel(id: string) { return TYPES.find((t) => t.id === id)?.label ?? id; }
export function platLabel(id: string) { return PLATS.find((p) => p.id === id)?.label ?? id; }
export function toneLabel(id: string) { return TONES.find((t) => t.id === id)?.label ?? (id || "احترافية رسمية"); }

// ===== دوال الترجمة (تأخذ t) =====
// ترجم الأسماء الظاهرة فقط؛ المعرّفات (id) تبقى كما هي للمنطق والحقن.
type TFn = (key: string, vars?: Record<string, string | number>) => string;

export function modeLabelT(t: TFn, id: string) { return t(`mode.${id}.label`); }
export function modeDescT(t: TFn, id: string) { return t(`mode.${id}.d`); }
export function modeDetailT(t: TFn, id: string) { return t(`mode.${id}.dt`); }
export function typeLabelT(t: TFn, id: string) { return t(`type.${id}`); }
export function platLabelT(t: TFn, id: string) { return t(`plat.${id}`); }

// خريطة id النبرة (عربي) ← مفتاح الترجمة
const TONE_KEY: Record<string, string> = {
  "مضحكة وخفيفة": "tone.funny",
  "احترافية رسمية": "tone.formal",
  "ودية وعفوية": "tone.friendly",
  "تحفيزية وقوية": "tone.motivational",
  "فاخرة وراقية": "tone.luxury",
  "شبابية وعصرية": "tone.youthful",
  "دافئة وعائلية": "tone.warm",
  "تعليمية وتوعوية": "tone.educational",
  "جريئة": "tone.bold",
  "مرحة": "tone.playful",
  "رومانسية": "tone.romantic",
  "ذكية": "tone.smart",
};
export function toneLabelT(t: TFn, id: string) {
  const key = TONE_KEY[id || "احترافية رسمية"];
  return key ? t(key) : (id || t("tone.formal"));
}
