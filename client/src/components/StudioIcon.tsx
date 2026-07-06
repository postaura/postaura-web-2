// أيقونات Squircle مخصّصة (رسومات SVG أصلية) بروح أيقونات Apple — شكل خارجي بحت.
// تُستبدل بها الإيموجي في شبكتَي "نوع المحتوى" و"نبرة الصوت" دون أي مساس بالمعرّفات/المنطق/الترجمات.
// الاستخدام: <StudioIcon name={typ.id} active={type === typ.id} /> أو name={tone2.id}
import { useId } from "react";

// مسار حاوية الـ squircle (54x54)
const SQ = "M27 2C9 2 2 9 2 27s7 25 25 25 25-7 25-25S45 2 27 2Z";

// رسم داخلي لكل أيقونة: دالة تأخذ لون الرمز وتُرجع عناصر SVG الداخلية.
// المفاتيح = معرّفات (id) العناصر في catalog.ts تماماً.
const ICONS: Record<string, (c: string) => string> = {
  // ===== نوع المحتوى (TypeCard.id) =====
  snap: (c) =>
    `<path d="M27 13l3.4 7.8 8.2.7-6.2 5.4 1.9 8L27 38l-7.3 4 1.9-8-6.2-5.4 8.2-.7Z" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="39" cy="15" r="2.2" fill="${c}"/>`,
  carousel: (c) =>
    `<rect x="22" y="15" width="14" height="24" rx="3" fill="none" stroke="${c}" stroke-width="2.4"/><rect x="14" y="19" width="6" height="16" rx="2" fill="none" stroke="${c}" stroke-width="2.1" opacity=".55"/><rect x="38" y="19" width="6" height="16" rx="2" fill="none" stroke="${c}" stroke-width="2.1" opacity=".55"/>`,
  offer: (c) =>
    `<path d="M16 20a4 4 0 0 1 4-4h6l12 12-10 10-12-12Z" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="23" cy="23" r="2.3" fill="${c}"/>`,
  testimonial: (c) =>
    `<path d="M27 12l4 9 10 1-7.5 6.6L36 39l-9-5-9 5 2.5-10.4L13 22l10-1Z" fill="none" stroke="${c}" stroke-width="2.3" stroke-linejoin="round"/>`,
  beforeafter: (c) =>
    `<path d="M18 21h14l-4-4M36 33H22l4 4" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  faq: (c) =>
    `<path d="M16 18a3 3 0 0 1 3-3h16a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H24l-7 6v-6h-1a3 3 0 0 1-3-3Z" fill="none" stroke="${c}" stroke-width="2.3" stroke-linejoin="round"/><path d="M24 22.5a3 3 0 1 1 4 2.8c-.9.4-1.2 1-1.2 1.9" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/><circle cx="26.8" cy="31" r="1.3" fill="${c}"/>`,
  // إطلاق منتج — صاروخ صاعد مع لهب
  launch: (c) =>
    `<path d="M27 13c5 3 8 8 8 14 0 2-.4 4-1 5.5h-14c-.6-1.5-1-3.5-1-5.5 0-6 3-11 8-14Z" fill="none" stroke="${c}" stroke-width="2.3" stroke-linejoin="round"/><circle cx="27" cy="24" r="2.6" fill="${c}"/><path d="M20 32l-3 4 4-1M34 32l3 4-4-1" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M25 37c0 2 1 3.5 2 4 1-.5 2-2 2-4" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  // تصحيح خرافة — درع بعلامة صح
  myth: (c) =>
    `<path d="M27 13l11 4v8c0 7-5 12-11 15-6-3-11-8-11-15v-8Z" fill="none" stroke="${c}" stroke-width="2.3" stroke-linejoin="round"/><path d="M22 27l3.5 3.5L33 23" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
  // تهنئة — بوق احتفال مع وميض
  occasion: (c) =>
    `<path d="M16 39l5-16 11 11Z" fill="none" stroke="${c}" stroke-width="2.3" stroke-linejoin="round"/><path d="M28 22c3-4 7-4 9-1M33 17c0-3 2-5 5-5M38 24c2 0 3-1 3-3" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/><circle cx="37" cy="29" r="1.4" fill="${c}"/><circle cx="30" cy="16" r="1.4" fill="${c}"/>`,

  // ===== نبرة الصوت (TONES.id — المعرّف العربي المحقون في البرومبت) =====
  // ملاحظة: "مضحكة وخفيفة" هو معرّف نبرة "إبداعية" الظاهرة — نفس أيقونة الإبداع.
  "مضحكة وخفيفة": (c) =>
    `<path d="M27 13l3.4 7.8 8.2.7-6.2 5.4 1.9 8L27 38l-7.3 4 1.9-8-6.2-5.4 8.2-.7Z" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="39" cy="15" r="2.2" fill="${c}"/>`,
  "احترافية رسمية": (c) =>
    `<path d="M20 17l7-3 7 3v3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2V22a2 2 0 0 1 2-2h4Z" fill="none" stroke="${c}" stroke-width="2.3" stroke-linejoin="round"/><path d="M24 20h6" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`,
  "ودية وعفوية": (c) =>
    `<path d="M14 30l6-6 5 3 5-5 5 4 6-6" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="14" cy="30" r="2.2" fill="${c}"/><circle cx="40" cy="20" r="2.2" fill="${c}"/>`,
  "تحفيزية وقوية": (c) =>
    `<path d="M27 13c5 3 8 8 8 14 0 3-1 6-3 8h-10c-2-2-3-5-3-8 0-6 3-11 8-14Z" fill="none" stroke="${c}" stroke-width="2.3" stroke-linejoin="round"/><circle cx="27" cy="24" r="2.6" fill="${c}"/><path d="M22 37l-3 4M32 37l3 4" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`,
  "فاخرة وراقية": (c) =>
    `<path d="M17 21h20l-4 5-6 11-6-11Z" fill="none" stroke="${c}" stroke-width="2.3" stroke-linejoin="round"/><path d="M21 21l6 16 6-16M17 21l4 5h12l4-5" fill="none" stroke="${c}" stroke-width="1.8" stroke-linejoin="round" opacity=".7"/>`,
  "شبابية وعصرية": (c) =>
    `<path d="M28 12c1 6-2 8-4 11-2 3-1 7 3 8 4 1 8-2 8-7 0-3-1-5-2-7 3 2 5 5 5 9 0 6-5 11-11 11s-11-4-11-10c0-7 6-10 12-15Z" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>`,
  "دافئة وعائلية": (c) =>
    `<path d="M16 27l11-10 11 10" fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 26v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V26" fill="none" stroke="${c}" stroke-width="2.3" stroke-linejoin="round"/><path d="M24 39v-7h6v7" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`,
  "تعليمية وتوعوية": (c) =>
    `<path d="M14 23l13-6 13 6-13 6Z" fill="none" stroke="${c}" stroke-width="2.3" stroke-linejoin="round"/><path d="M20 26v7c0 2 3 4 7 4s7-2 7-4v-7" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/><path d="M40 23v7" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>`,
  "جريئة": (c) =>
    `<path d="M28 12l-11 16h8l-2 14 13-18h-8Z" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/>`,
  "مرحة": (c) =>
    `<path d="M16 39l5-16 11 11Z" fill="none" stroke="${c}" stroke-width="2.3" stroke-linejoin="round"/><path d="M28 22c3-4 7-4 9-1M33 17c0-3 2-5 5-5M38 23c2 0 3-1 3-3" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/><circle cx="36" cy="28" r="1.4" fill="${c}"/><circle cx="30" cy="16" r="1.4" fill="${c}"/>`,
  "رومانسية": (c) =>
    `<path d="M27 38s-11-6.5-11-14a6 6 0 0 1 11-3 6 6 0 0 1 11 3c0 7.5-11 14-11 14Z" fill="none" stroke="${c}" stroke-width="2.3" stroke-linejoin="round"/>`,
  "ذكية": (c) =>
    `<path d="M22 15a7 7 0 0 0-5 12c-1 1-1 3 0 4s1 3 0 4a4 4 0 0 0 8 0V16a4 4 0 0 0-3-1Z" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/><path d="M30 15a7 7 0 0 1 5 12c1 1 1 3 0 4s-1 3 0 4a4 4 0 0 1-8 0V16a4 4 0 0 1 3-1Z" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>`,
};

// أيقونة افتراضية احتياطية (نجمة بسيطة) إن لم يوجد المعرّف
const FALLBACK = (c: string) =>
  `<circle cx="27" cy="27" r="9" fill="none" stroke="${c}" stroke-width="2.4"/>`;

export function StudioIcon({
  name,
  active = false,
  size = 28,
  className,
}: {
  name: string;
  active?: boolean;
  size?: number;
  className?: string;
}) {
  const gid = useId().replace(/:/g, "");
  const draw = ICONS[name] ?? FALLBACK;
  const iconColor = active ? "#ffffff" : "#E8503A";
  const stops = active
    ? `<stop offset="0" stop-color="#F4795F"/><stop offset="1" stop-color="#C53D28"/>`
    : `<stop offset="0" stop-color="#FDEEEB"/><stop offset="1" stop-color="#FBE0DB"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 54 54"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">${stops}</linearGradient></defs><path d="${SQ}" fill="url(#${gid})"/>${draw(iconColor)}</svg>`;
  return (
    <span
      className={className}
      aria-hidden="true"
      style={{ display: "inline-flex", lineHeight: 0 }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

export default StudioIcon;
