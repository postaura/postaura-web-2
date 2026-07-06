// =============================================================================
// تعريف موحّد للمنصات الاجتماعية (الأيقونة + الألوان + مفتاح الترجمة).
// نقطة تحكّم واحدة تُعاد في SocialStrip وصفحة المنشورات والجدولة.
// =============================================================================
import {
  FaInstagram,
  FaTiktok,
  FaXTwitter,
  FaFacebookF,
  FaSnapchat,
  FaLinkedinIn,
} from "react-icons/fa6";
import type { IconType } from "react-icons";

export type PlatformId =
  | "instagram"
  | "tiktok"
  | "twitter"
  | "facebook"
  | "snapchat"
  | "linkedin";

export interface PlatformMeta {
  /** مفتاح الترجمة لاسم المنصة. */
  labelKey: string;
  /** أيقونة المنصة (react-icons/fa6). */
  Icon: IconType;
  /** لون التدرّج: من. */
  from: string;
  /** لون التدرّج: إلى. */
  to: string;
  /** لون الأيقونة المعكوس عند الحاجة (مثل سناب على خلفية فاتحة). */
  iconOverride?: string;
}

/** البيانات الوصفية لكل منصة مدعومة. */
export const PLATFORM_META: Record<PlatformId, PlatformMeta> = {
  instagram: { labelKey: "social.plat.instagram", Icon: FaInstagram, from: "#feda75", to: "#d62976" },
  tiktok: { labelKey: "social.plat.tiktok", Icon: FaTiktok, from: "#25F4EE", to: "#000000" },
  twitter: { labelKey: "social.plat.twitter", Icon: FaXTwitter, from: "#1d1d1f", to: "#000000" },
  facebook: { labelKey: "social.plat.facebook", Icon: FaFacebookF, from: "#1877F2", to: "#0a52c4" },
  snapchat: { labelKey: "social.plat.snapchat", Icon: FaSnapchat, from: "#FFFC00", to: "#f5d000", iconOverride: "#1d1d1f" },
  linkedin: { labelKey: "social.plat.linkedin", Icon: FaLinkedinIn, from: "#0A66C2", to: "#004182" },
};

/** ترتيب العرض الموحّد للمنصات. */
export const PLATFORM_ORDER: PlatformId[] = [
  "instagram",
  "tiktok",
  "twitter",
  "facebook",
  "snapchat",
  "linkedin",
];

/** تحقّق آمن من كون نص ما معرّف منصة معروف. */
export function isPlatformId(value: string): value is PlatformId {
  return (PLATFORM_ORDER as string[]).includes(value);
}
