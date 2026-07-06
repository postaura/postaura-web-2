import { SignJWT, jwtVerify } from "jose";
import { ENV } from "./env";

/**
 * رمز إكمال ربط المنصات (Connect State) — موقّع قصير العمر.
 *
 * الغرض: حلّ مشكلة Safari (ITP) التي تحجب كوكي الجلسة (SameSite=None) عند
 * العودة العابرة للنطاق من تدفّق OAuth (تيك توك/إنستقرام/...). بدل الاعتماد
 * على الكوكي عند العودة، نحمل في رابط العودة رمزاً موقّعاً يربط العملية
 * بالمستخدم والعلامة، فيُكمل الخادم الربط اعتماداً عليه بصرف النظر عن الكوكي.
 *
 * الأمان: موقّع بـ HS256 باستخدام نفس JWT_SECRET، صلاحية 15 دقيقة فقط،
 * ومقيّد بالمنصة المطلوبة. لا يمنح أي صلاحية أخرى عدا إكمال هذا الربط.
 */

const CONNECT_STATE_TTL_MS = 15 * 60 * 1000; // 15 دقيقة
const ISSUER = "postaura-connect";

function getSecret(): Uint8Array {
  return new TextEncoder().encode(ENV.cookieSecret);
}

export type ConnectStatePayload = {
  /** معرّف المستخدم في قاعدة بياناتنا */
  uid: number;
  /** معرّف العلامة التجارية النشطة */
  bid: number;
  /** المنصة المطلوب ربطها */
  plat: string;
};

/** يوقّع رمز ربط قصير العمر. */
export async function signConnectState(payload: ConnectStatePayload): Promise<string> {
  const expSeconds = Math.floor((Date.now() + CONNECT_STATE_TTL_MS) / 1000);
  return new SignJWT({ uid: payload.uid, bid: payload.bid, plat: payload.plat })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(ISSUER)
    .setIssuedAt()
    .setExpirationTime(expSeconds)
    .sign(getSecret());
}

/** يتحقّق من رمز الربط ويعيد حمولته، أو null إن كان غير صالح/منتهي. */
export async function verifyConnectState(token: string | undefined | null): Promise<ConnectStatePayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      algorithms: ["HS256"],
      issuer: ISSUER,
    });
    const uid = typeof payload.uid === "number" ? payload.uid : Number(payload.uid);
    const bid = typeof payload.bid === "number" ? payload.bid : Number(payload.bid);
    const plat = typeof payload.plat === "string" ? payload.plat : "";
    if (!Number.isFinite(uid) || uid <= 0 || !Number.isFinite(bid) || bid <= 0 || !plat) {
      return null;
    }
    return { uid, bid, plat };
  } catch {
    return null;
  }
}
