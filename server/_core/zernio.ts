/**
 * عميل Zernio الخادمي — تكامل النشر والجدولة على وسائل التواصل.
 *
 * نموذج Zernio:
 * - Profile: حاوية تجمع حسابات التواصل (نقابلها بـ «علامة تجارية» في المصمم).
 * - Account: حساب تواصل مربوط داخل Profile، له `_id` (هو accountId المستخدم في النشر).
 * - Post: محتوى للنشر/الجدولة عبر منصات متعددة.
 *
 * المصادقة: Authorization: Bearer sk_... (من الخادم فقط — لا يُكشف للواجهة).
 * Base URL: https://zernio.com/api/v1
 *
 * ملاحظة الوسائط: Zernio يقبل روابط CDN مباشرة في mediaItems دون رفع وسيط،
 * وصور المصمم مخزّنة على S3 بروابط عامة، فنمرّرها مباشرةً.
 */
import { ENV } from "./env";

/** المنصات التي يدعمها المصمم وتُخرَّط لقيم Zernio. */
export type DesignerPlatform =
  | "instagram"
  | "tiktok"
  | "twitter"
  | "facebook"
  | "snapchat"
  | "linkedin";

/**
 * خريطة منصات المصمم → قيم Zernio (تُستخدم في مسار /connect/{platform}).
 * مهم: مسار Zernio لمنصة X هو "twitter" وليس "x" — استخدام "x" يُرجع 400
 * "Platform not supported". (تم التحقق مباشرةً من واجهة Zernio الحيّة.)
 */
export const ZERNIO_PLATFORM_MAP: Record<DesignerPlatform, string> = {
  instagram: "instagram",
  tiktok: "tiktok",
  twitter: "twitter",
  facebook: "facebook",
  snapchat: "snapchat",
  linkedin: "linkedin",
};

/** الخريطة العكسية: قيمة Zernio → منصة المصمم (لمزامنة الحسابات). */
export const ZERNIO_PLATFORM_REVERSE: Record<string, DesignerPlatform> = {
  instagram: "instagram",
  tiktok: "tiktok",
  x: "twitter",
  twitter: "twitter",
  facebook: "facebook",
  snapchat: "snapchat",
  linkedin: "linkedin",
};

export interface ZernioProfile {
  _id: string;
  name: string;
  isDefault?: boolean;
}

export interface ZernioAccount {
  _id: string;
  platform: string;
  /** اسم/معرّف الحساب المعروض. */
  name?: string;
  username?: string;
  displayName?: string;
  profileId?: string;
  status?: string;
}

export interface ZernioPost {
  _id: string;
  status?: string;
}

export class ZernioError extends Error {
  status: number;
  body: unknown;
  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.name = "ZernioError";
    this.status = status;
    this.body = body;
  }
}

function isConfigured(): boolean {
  return !!ENV.zernioApiKey;
}

/** نداء عام لـ Zernio REST مع مصادقة Bearer. */
async function zernioFetch<T>(
  path: string,
  init?: RequestInit & { rawQuery?: string },
): Promise<T> {
  if (!isConfigured()) {
    throw new ZernioError("Zernio API key not configured", 500, null);
  }
  const base = ENV.zernioBaseUrl.replace(/\/$/, "");
  const url = `${base}${path}${init?.rawQuery ? `?${init.rawQuery}` : ""}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${ENV.zernioApiKey}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const text = await res.text();
  let body: unknown = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  if (!res.ok) {
    const msg = extractZernioErrorMessage(body, res.status);
    throw new ZernioError(msg, res.status, body);
  }
  return body as T;
}

/**
 * يستخرج رسالة خطأ واضحة من رد Zernio. Zernio قد يضع التفصيل في
 * حقل message أو error أو code — لذا نلتقط أيّاً منها (وليس message فقط)
 * حتى لا يُخزّن رقم الحالة المجرّد. كما نترجم الأكواد المعروفة للعربية.
 */
function extractZernioErrorMessage(body: unknown, status: number): string {
  let rawMsg: string | null = null;
  let code: string | null = null;
  if (body && typeof body === "object") {
    const b = body as Record<string, unknown>;
    if (typeof b.message === "string" && b.message.trim()) rawMsg = b.message;
    else if (typeof b.error === "string" && b.error.trim()) rawMsg = b.error;
    else if (b.error && typeof b.error === "object") {
      const eo = b.error as Record<string, unknown>;
      if (typeof eo.message === "string" && eo.message.trim()) rawMsg = eo.message;
      if (typeof eo.code === "string") code = eo.code;
    }
    if (!code && typeof b.code === "string") code = b.code;
  } else if (typeof body === "string" && body.trim()) {
    rawMsg = body;
  }
  // ترجمة الأكواد/الرسائل المعروفة لرسالة عربية مفهومة للمستخدم.
  const haystack = `${code ?? ""} ${rawMsg ?? ""}`.toLowerCase();
  if (
    haystack.includes("tiktok_photo_title_too_long") ||
    (haystack.includes("tiktok") && haystack.includes("90 characters")) ||
    (haystack.includes("title") && haystack.includes("90"))
  ) {
    return "النص طويل جداً لمنشور تيك توك: الحد الأقصى 90 حرفاً. اختصر النص ثم أعد النشر.";
  }
  if (rawMsg) {
    return code ? `Zernio [${code}]: ${rawMsg}` : `Zernio: ${rawMsg}`;
  }
  return `Zernio request failed: ${status}`;
}

/** هل التكامل مهيّأ (مفتاح موجود)؟ تُستخدم للحراسة في الراوتر. */
export function isZernioConfigured(): boolean {
  return isConfigured();
}

/** جلب قائمة الملفات (profiles). */
export async function listProfiles(): Promise<ZernioProfile[]> {
  const data = await zernioFetch<{ profiles: ZernioProfile[] }>("/profiles");
  return data.profiles ?? [];
}

/** إنشاء ملف (profile) جديد لعلامة. */
export async function createProfile(input: {
  name: string;
  description?: string;
}): Promise<ZernioProfile> {
  const data = await zernioFetch<{ profile: ZernioProfile }>("/profiles", {
    method: "POST",
    body: JSON.stringify({ name: input.name, description: input.description }),
  });
  return data.profile;
}

/**
 * يُحدِّث بيانات ملف (profile) في Zernio.
 * مهم: يُستدعى قبل كل OAuth لضبط هذا الملف كـ default،
 * وإلا قد يُسنَد الحساب الجديد لملف آخر (race condition).
 */
export async function updateProfile(
  profileId: string,
  data: { isDefault?: boolean; name?: string },
): Promise<void> {
  await zernioFetch(`/profiles/${encodeURIComponent(profileId)}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

/**
 * يضبط الملف كـ default قبل بدء OAuth أو معالجة الـ callback.
 * غير مميت: فشله لا يوقف العملية (مع تسجيل التحذير).
 */
export async function setProfileAsDefault(profileId: string): Promise<void> {
  try {
    await updateProfile(profileId, { isDefault: true });
  } catch (e) {
    console.warn("[zernio] setProfileAsDefault failed (non-fatal):", profileId, e instanceof Error ? e.message : e);
  }
}

/**
 * يضمن وجود ملف Zernio لعلامة.
 * إن وُجد الملف يُعاد كما هو. إن اختفى من Zernio يُنشأ ملف جديد
 * ويُعاد tuple: { profileId, replaced: true } ليتمكن المستدعي من تنظيف الحالة القديمة.
 * أخطاء API تُعاد مباشرةً (لا تُبتلع صمتاً).
 */
export async function ensureProfile(input: {
  existingProfileId?: string | null;
  name: string;
}): Promise<{ profileId: string; replaced: boolean }> {
  if (input.existingProfileId) {
    // أخطاء API تُرمى للمستدعي — لا نبتلعها ولا نُنشئ profile بديلاً عن خطأ مؤقت
    const profiles = await listProfiles();
    if (profiles.some((p) => p._id === input.existingProfileId)) {
      return { profileId: input.existingProfileId, replaced: false };
    }
    // الملف اختفى من Zernio — ننشئ جديداً ونُبلّغ المستدعي
    console.error(
      `[zernio] ensureProfile: profile ${input.existingProfileId} not found — creating replacement`,
    );
  }
  const created = await createProfile({ name: input.name });
  return { profileId: created._id, replaced: true };
}

/** جلب بيانات معلّقة لـ OAuth (fallback إن فشل handle-oauth-callback). */
export async function getPendingOAuthData(pendingDataToken: string): Promise<unknown> {
  return zernioFetch<unknown>("/connect/pending-data", {
    rawQuery: `token=${encodeURIComponent(pendingDataToken)}`,
  });
}

/** --- Facebook page selection (headless) --- */

export interface FacebookPage {
  id: string;
  name: string;
  category?: string;
  picture?: string;
}

/** يجلب صفحات Facebook المتاحة بعد OAuth الـ headless. */
export async function listFacebookPages(input: {
  profileId: string;
  tempToken: string;
  connectToken?: string;
}): Promise<FacebookPage[]> {
  const headers: Record<string, string> = {};
  if (input.connectToken) headers["X-Connect-Token"] = input.connectToken;
  const data = await zernioFetch<{ pages?: FacebookPage[]; data?: FacebookPage[] }>(
    "/connect/facebook/select-page",
    {
      rawQuery: `profileId=${encodeURIComponent(input.profileId)}&tempToken=${encodeURIComponent(input.tempToken)}`,
      headers,
    },
  );
  return data.pages ?? data.data ?? [];
}

/** يُكمل ربط Facebook بعد اختيار الصفحة (headless). */
export async function selectFacebookPage(input: {
  profileId: string;
  pageId: string;
  tempToken: string;
  connectToken?: string;
  userProfile?: unknown;
}): Promise<{ account?: ZernioAccount; accountId?: string }> {
  const data = await zernioFetch<{
    account?: ZernioAccount;
    accountId?: string;
    data?: { account?: ZernioAccount };
  }>("/connect/facebook/select-page", {
    method: "POST",
    body: JSON.stringify({
      profileId: input.profileId,
      pageId: input.pageId,
      tempToken: input.tempToken,
      ...(input.connectToken ? { connectToken: input.connectToken } : {}),
      ...(input.userProfile ? { userProfile: input.userProfile } : {}),
    }),
  });
  const account = data.account ?? data.data?.account;
  return { account, accountId: account?._id ?? data.accountId };
}

/** --- Snapchat public profile selection (headless) --- */

export interface SnapchatPublicProfile {
  id: string;
  name?: string;
  username?: string;
}

/** يجلب الـ Public Profiles المتاحة لـ Snapchat بعد OAuth. */
export async function listSnapchatProfiles(input: {
  profileId: string;
  tempToken: string;
  connectToken?: string;
}): Promise<SnapchatPublicProfile[]> {
  const headers: Record<string, string> = {};
  if (input.connectToken) headers["X-Connect-Token"] = input.connectToken;
  const data = await zernioFetch<{
    publicProfiles?: SnapchatPublicProfile[];
    public_profiles?: SnapchatPublicProfile[];
    data?: SnapchatPublicProfile[];
  }>("/connect/snapchat/select-profile", {
    rawQuery: `profileId=${encodeURIComponent(input.profileId)}&tempToken=${encodeURIComponent(input.tempToken)}`,
    headers,
  });
  return data.publicProfiles ?? data.public_profiles ?? data.data ?? [];
}

/** يُكمل ربط Snapchat بعد اختيار الـ Public Profile. */
export async function selectSnapchatProfile(input: {
  profileId: string;
  selectedPublicProfile: SnapchatPublicProfile;
  tempToken: string;
  connectToken?: string;
  userProfile?: unknown;
  refreshToken?: string;
}): Promise<{ account?: ZernioAccount; accountId?: string }> {
  const data = await zernioFetch<{
    account?: ZernioAccount;
    accountId?: string;
    data?: { account?: ZernioAccount };
  }>("/connect/snapchat/select-profile", {
    method: "POST",
    body: JSON.stringify({
      profileId: input.profileId,
      selectedPublicProfile: input.selectedPublicProfile,
      tempToken: input.tempToken,
      ...(input.connectToken ? { connectToken: input.connectToken } : {}),
      ...(input.userProfile ? { userProfile: input.userProfile } : {}),
      ...(input.refreshToken ? { refreshToken: input.refreshToken } : {}),
    }),
  });
  const account = data.account ?? data.data?.account;
  return { account, accountId: account?._id ?? data.accountId };
}

/** جلب الحسابات المربوطة. يمكن تصفيتها بـ profileId. */
export async function listAccounts(profileId?: string): Promise<ZernioAccount[]> {
  const data = await zernioFetch<{ accounts: ZernioAccount[] }>("/accounts", {
    rawQuery: profileId ? `profileId=${encodeURIComponent(profileId)}` : undefined,
  });
  return data.accounts ?? [];
}

/**
 * جلب رابط ربط حساب (OAuth) لمنصة ضمن ملف من Zernio.
 *
 * الربط في Zernio يتمّ على مرحلتين:
 * 1) نُرسل GET مُصادَقاً إلى `/v1/connect/{platform}?profileId=...&callbackUrl=...`
 *    مع ترويسة Authorization: Bearer (هذا ما يفعله zernioFetch تلقائياً).
 * 2) يُعيد الطلب `{ url }` — وهو رابط OAuth الحقيقي على منصة التواصل،
 *    نوجّه المستخدم إليه. بعد التصريح يعود إلى callbackUrl في موقعنا.
 *
 * ملاحظة: المعامل الصحيح في Zernio هو `callbackUrl` (وليس redirect_url).
 * بعض المنصات (facebook, linkedin, pinterest, snapchat) تتطلّب خطوة اختيار
 * إضافية بعد OAuth — تُعالَج عبر مسارات select-* أو الوضع headless مستقبلاً.
 */
/**
 * Headless OAuth — يُرسل headless=true + redirect_url فيعيد Zernio المستخدم
 * مباشرةً لموقعنا بـ ?token=PENDING_DATA_TOKEN دون المرور بـ Zernio dashboard.
 * callbackUrl يجب أن يكون رابط صفحة موقعنا (مثل /app/social?oauth=1&platform=instagram).
 */
export async function getConnectAuthUrl(input: {
  platform: DesignerPlatform;
  profileId: string;
  callbackUrl: string;
}): Promise<string> {
  const zPlatform = ZERNIO_PLATFORM_MAP[input.platform];
  const params = new URLSearchParams({
    profileId: input.profileId,
    redirect_url: input.callbackUrl,
    headless: "true",
  });
  const data = await zernioFetch<{ url?: string; authUrl?: string }>(
    `/connect/${zPlatform}`,
    { method: "GET", rawQuery: params.toString() },
  );
  const url = data.url ?? data.authUrl;
  if (!url) {
    throw new ZernioError(
      "Zernio connect did not return an OAuth url",
      502,
      data,
    );
  }
  return url;
}

/**
 * إتمام OAuth عبر الـ token الوارد في redirect_url (headless flow).
 * يُستدعى من endpoint الخادم عند عودة المستخدم بـ ?token=PENDING_DATA_TOKEN.
 * يُعيد بيانات الحساب المربوط.
 */
export async function completePendingOAuth(input: {
  pendingDataToken: string;
  profileId: string;
}): Promise<{ account?: ZernioAccount; accountId?: string }> {
  const data = await zernioFetch<{
    account?: ZernioAccount;
    accountId?: string;
    data?: { account?: ZernioAccount };
  }>("/connect/handle-oauth-callback", {
    method: "POST",
    body: JSON.stringify({
      pendingDataToken: input.pendingDataToken,
      profileId: input.profileId,
    }),
  });
  const account = data.account ?? data.data?.account;
  return { account, accountId: account?._id ?? data.accountId };
}

export interface CreatePostInput {
  content: string;
  /** روابط الوسائط (CDN عامة). */
  mediaUrls?: string[];
  /** الأهداف: منصة + معرّف الحساب في Zernio + بيانات خاصة بالمنصة. */
  targets: Array<{
    platform: DesignerPlatform;
    accountId: string;
    platformSpecificData?: Record<string, unknown>;
  }>;
  /** إعدادات TikTok (top-level في payload). */
  tiktokSettings?: Record<string, unknown>;
  /** للجدولة: ISO 8601. عند الغياب مع publishNow=true يُنشر فوراً. */
  scheduledForIso?: string;
  /** للنشر الفوري. */
  publishNow?: boolean;
  /** منطقة زمنية للجدولة (افتراضي UTC). */
  timezone?: string;
}

/** إنشاء منشور (نشر فوري أو مجدول) عبر Zernio. */
export async function createPost(input: CreatePostInput): Promise<ZernioPost> {
  const platforms = input.targets.map((t) => {
    const entry: Record<string, unknown> = {
      platform: ZERNIO_PLATFORM_MAP[t.platform],
      accountId: t.accountId,
    };
    if (t.platformSpecificData && Object.keys(t.platformSpecificData).length > 0) {
      entry.platformSpecificData = t.platformSpecificData;
    }
    return entry;
  });
  const mediaItems = (input.mediaUrls ?? []).map((url) => ({
    type: "image" as const,
    url,
  }));
  const payload: Record<string, unknown> = {
    content: input.content,
    platforms,
  };
  if (mediaItems.length > 0) payload.mediaItems = mediaItems;
  if (input.tiktokSettings) payload.tiktokSettings = input.tiktokSettings;
  if (input.publishNow) {
    payload.publishNow = true;
  } else if (input.scheduledForIso) {
    payload.scheduledFor = input.scheduledForIso;
    payload.timezone = input.timezone ?? "UTC";
  }
  const data = await zernioFetch<{ post: ZernioPost }>("/posts", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.post;
}

/**
 * نتيجة نشر منصة واحدة ضمن منشور (كما ترد من Zernio webhook/get post).
 */
export interface ZernioPlatformResult {
  platform: string;
  status?: string;
  publishedUrl?: string;
  url?: string;
  error?: string;
}

/** شكل المنشور المفصّل من GET /posts/{id}. */
export interface ZernioPostDetail {
  _id?: string;
  id?: string;
  content?: string;
  status?: string;
  scheduledFor?: string;
  publishedAt?: string;
  platforms?: ZernioPlatformResult[];
}

/** حدث webhook وارد من Zernio. */
export interface ZernioWebhookEvent {
  event: string;
  timestamp?: string;
  post?: {
    id?: string;
    _id?: string;
    content?: string;
    status?: string;
    scheduledFor?: string;
    publishedAt?: string;
    platforms?: ZernioPlatformResult[];
  };
  account?: {
    accountId?: string;
    profileId?: string;
    platform?: string;
    username?: string;
    displayName?: string;
    disconnectionType?: string;
    reason?: string;
  };
}

/** جلب منشور واحد بحالته التفصيلية من Zernio. */
export async function getPost(postId: string): Promise<ZernioPostDetail | null> {
  try {
    const data = await zernioFetch<{ post: ZernioPostDetail }>(
      `/posts/${encodeURIComponent(postId)}`,
    );
    return data.post ?? null;
  } catch (e) {
    if (e instanceof ZernioError && e.status === 404) return null;
    throw e;
  }
}

/** إعدادات الـ webhook المسجلة في Zernio. */
export interface ZernioWebhookSettings {
  url?: string;
  isActive?: boolean;
  events?: string[];
  secret?: string;
}

/** الأحداث التي نشترك بها لتحديث حالات المنشورات والحسابات. */
export const ZERNIO_WEBHOOK_EVENTS = [
  "post.scheduled",
  "post.published",
  "post.failed",
  "post.partial",
  "account.connected",
  "account.disconnected",
] as const;

/** جلب إعدادات الـ webhook الحالية (أو null إن لم تُضبط). */
export async function getWebhookSettings(): Promise<ZernioWebhookSettings | null> {
  try {
    const data = await zernioFetch<{ webhook?: ZernioWebhookSettings } & ZernioWebhookSettings>(
      "/webhooks/settings",
    );
    return (data.webhook ?? data) as ZernioWebhookSettings;
  } catch (e) {
    if (e instanceof ZernioError && e.status === 404) return null;
    throw e;
  }
}

/**
 * يضمن تسجيل webhook يشير إلى رابطنا بالسر والأحداث الصحيحة.
 * يُنشئ أو يحدّث الإعدادات حسب الحاجة (idempotent).
 */
export async function ensureWebhook(input: {
  url: string;
  secret: string;
}): Promise<void> {
  const existing = await getWebhookSettings();
  const desired: Record<string, unknown> = {
    name: "Postaura",
    isActive: true,
    url: input.url,
    secret: input.secret,
    events: [...ZERNIO_WEBHOOK_EVENTS],
  };
  // PUT يتطلّب _id من Zernio — POST للإنشاء، PUT للتحديث
  if (existing && (existing as any)._id) {
    desired._id = (existing as any)._id;
  }
  const method = existing && existing.url ? "PUT" : "POST";
  await zernioFetch("/webhooks/settings", {
    method,
    body: JSON.stringify(desired),
  });
}

/**
 * التحقق من توقيع webhook وارد (HMAC-SHA256 على الجسم الخام).
 * تُستدعى من مسار الاستقبال قبل معالجة الحدث.
 */
export function verifyWebhookSignature(
  rawBody: string,
  signature: string | undefined,
  secret: string,
): boolean {
  if (!signature || !secret) return false;
  // استيراد داخلي لتجنّب تحميل crypto على مستوى الوحدة.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const crypto = require("crypto") as typeof import("crypto");
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

/** اسم العرض المفضّل لحساب Zernio. */
export function accountDisplayName(acc: ZernioAccount): string {
  return (
    acc.displayName ||
    acc.name ||
    (acc.username ? `@${acc.username}` : "") ||
    acc.platform
  );
}
