// Cloudflare R2 storage (S3-compatible) — replaces Manus Forge storage
// Uploads go directly to R2.
// Internal paths stored as /r2-storage/{key} — served via storageProxy redirect/stream.
//
// IMPORTANT (bug fix): storageGetSignedUrl MUST return a fully-qualified PUBLIC
// https URL so that external services (e.g. fal.ai image engine) can fetch the
// reference image (product image / logo). Previously it returned the internal
// relative path "/r2-storage/{key}", which is NOT reachable from fal.ai, so the
// product image was silently dropped from generation.

import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { ENV } from "./_core/env";

function getR2Client(): S3Client {
  if (!ENV.r2AccessKeyId || !ENV.r2SecretAccessKey || !ENV.r2AccountId) {
    throw new Error("R2 config missing: set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY");
  }
  return new S3Client({
    region: "auto",
    endpoint: `https://${ENV.r2AccountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: ENV.r2AccessKeyId,
      secretAccessKey: ENV.r2SecretAccessKey,
    },
  });
}

function normalizeKey(relKey: string): string {
  return relKey.replace(/^\/+/, "");
}

function appendHashSuffix(relKey: string): string {
  const hash = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  const lastDot = relKey.lastIndexOf(".");
  if (lastDot === -1) return `${relKey}_${hash}`;
  return `${relKey.slice(0, lastDot)}_${hash}${relKey.slice(lastDot)}`;
}

// مدّة صلاحية الرابط الموقّع بالثواني (افتراضي ساعة). تكفي لجلب fal.ai.
function signedUrlTtl(): number {
  const v = Number(process.env.R2_SIGNED_URL_TTL || "3600");
  return Number.isFinite(v) && v > 0 ? v : 3600;
}

export async function storagePut(
  relKey: string,
  data: Buffer | Uint8Array | string,
  contentType = "application/octet-stream",
): Promise<{ key: string; url: string }> {
  const client = getR2Client();
  const key = appendHashSuffix(normalizeKey(relKey));
  const bucket = ENV.r2BucketName;

  const body = typeof data === "string" ? Buffer.from(data) : Buffer.from(data as any);

  await client.send(new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: body,
    ContentType: contentType,
  }));

  // دائماً نُعيد المسار الداخلي — السيرفر يُخدّمه عبر /r2-storage/ proxy
  const url = `/r2-storage/${key}`;
  return { key, url };
}

export async function storageGet(relKey: string): Promise<{ key: string; url: string }> {
  const key = normalizeKey(relKey);
  return { key, url: `/r2-storage/${key}` };
}

/**
 * يُعيد رابطاً عاماً (https) صالحاً للقراءة من الإنترنت — يستخدمه محرّك fal.ai
 * لجلب صورة المنتج/الشعار المرجعية.
 *
 * المنطق:
 *  1) إن كان R2_PUBLIC_URL مضبوطاً (نطاق r2.dev أو نطاق مخصّص متصل بالحاوية)،
 *     نبني رابطاً عاماً مباشراً (الأسرع، بلا توقيع). يتطلب أن تكون قراءة الحاوية عامة.
 *  2) وإلا، نولّد رابطاً موقّعاً (presigned GET URL) من R2 — يعمل حتى لو كانت
 *     الحاوية خاصة بالكامل.
 *
 * في الحالتين النتيجة تبدأ بـ https:// فيتحقق شرط toPublicImageUrl وتظهر الصورة.
 */
export async function storageGetSignedUrl(relKey: string): Promise<string> {
  const key = normalizeKey(relKey);

  // 1) نطاق عام مباشر إن توفّر
  const publicBase = (ENV.r2PublicUrl || "").trim();
  if (publicBase) {
    const base = publicBase.replace(/\/+$/, "");
    const encodedKey = key.split("/").map(encodeURIComponent).join("/");
    return `${base}/${encodedKey}`;
  }

  // 2) رابط موقّع (يعمل مع الحاويات الخاصة)
  const url = await getSignedUrl(
    getR2Client(),
    new GetObjectCommand({ Bucket: ENV.r2BucketName, Key: key }),
    { expiresIn: signedUrlTtl() },
  );
  return url;
}

/**
 * يرفع كائناً إلى R2 تحت مفتاح محدّد بالضبط (بلا إضافة لاحقة هاش جديدة).
 * يُستخدم في شبكة الأمان لإصلاح سجلّات قديمة دون تغيير المفتاح المسجّل في القاعدة.
 */
export async function storagePutExactKey(
  exactKey: string,
  data: Buffer | Uint8Array | string,
  contentType = "application/octet-stream",
): Promise<{ key: string; url: string }> {
  const client = getR2Client();
  const key = normalizeKey(exactKey);
  const bucket = ENV.r2BucketName;
  const body = typeof data === "string" ? Buffer.from(data) : Buffer.from(data as any);
  await client.send(new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: body,
    ContentType: contentType,
  }));
  const url = `/r2-storage/${key}`;
  return { key, url };
}

/**
 * يتحقق من وجود كائن في R2 تحت مفتاح محدّد. يُستخدم للتحقق قبل/بعد الإصلاح.
 */
export async function storageObjectExists(relKey: string): Promise<boolean> {
  try {
    const client = getR2Client();
    await client.send(
      new HeadObjectCommand({ Bucket: ENV.r2BucketName, Key: normalizeKey(relKey) }),
    );
    return true;
  } catch {
    return false;
  }
}
