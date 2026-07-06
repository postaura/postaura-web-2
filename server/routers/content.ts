import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  getBusinessByUser,
  getBusinessById,
  getContentById,
  resubmitContentFal,
  bumpFalRetries,
  createContent,
  listContents,
  getPublishStatesForContents,
  getContent,
  deleteContent,
  getUserByOpenId,
  incrementFreeUsed,
  decrementFreeUsed,
  evaluateFreeAbuse,
  recordFreeGrantSignal,
  chargeCredit,
  consumeQuota,
  refundCredit,
  refundQuota,
  ensureQuotaFresh,
  updateContentImage,
  setContentFalRequest,
  getFreeConfig,
  FREE_LIMIT,
  CHARGE_PER_GENERATION,
  CAROUSEL_SLIDE_COUNT,
  CAROUSEL_CHARGE,
  setCarouselMeta,
  updateCarouselSlides,
  parseCarouselSlides,
  publishContent,
  unpublishContent,
  setContentCharge,
  refundContentIfCharged,
  markContentRefunded,
  type CarouselSlide,
} from "../db";
import { buildPrompt, type Biz, PLATS, HURR_COLORS } from "@shared/promptEngine";
import { normalizeLang } from "@shared/languages";
import { normalizeGenerationPlatform } from "@shared/platformCompat";
import { generateLocalizedCopy } from "../_core/localizedCopy";
import {
  CAROUSEL_ROLES,
  slideRoleLayer,
  carouselSlideRefs,
  buildCarouselPlan,
  type SlidePlan,
  type VisualIdentity,
} from "../_core/carousel";
import { professionalAdCharter } from "../_core/adCharter";
import {
  submitFalImage,
  fetchFalImageResult,
  type SubmitFalImageInput,
} from "../_core/falImage";
import { storagePut } from "../storage";
import { TRPCError } from "@trpc/server";

// استخراج عنوان IP الحقيقي للعميل (مراعاة البروكسي عبر X-Forwarded-For).
// يُستخدم فقط لتجميع تقريبي لمكافحة استغلال الرصيد المجاني.
function extractClientIp(req: { headers?: Record<string, unknown>; socket?: { remoteAddress?: string }; ip?: string }): string {
  const xff = req?.headers?.["x-forwarded-for"];
  if (typeof xff === "string" && xff.length > 0) {
    // أول عنوان في السلسلة هو العميل الأصلي
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  if (Array.isArray(xff) && xff.length > 0) {
    const first = String(xff[0]).split(",")[0]?.trim();
    if (first) return first;
  }
  return (req?.ip || req?.socket?.remoteAddress || "").toString();
}

// تحويل رابط صورة (رابط https مباشر أو مسار /r2-storage/ داخلي) إلى رابط عام لـ fal.ai
async function toPublicImageUrl(
  rawUrl: string | undefined | null,
): Promise<string | null> {
  if (!rawUrl) return null;
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  // مسارات التخزين الداخلية (/r2-storage/{key} أو /manus-storage/{key} قديمة)
  try {
    const { storageGetSignedUrl } = await import("../storage");
    const rel = rawUrl.replace(/^\/(r2-storage|manus-storage)\//, "");
    const url = await storageGetSignedUrl(rel);
    if (/^https?:\/\//i.test(url)) return url;
  } catch (err) {
    console.warn("toPublicImageUrl failed:", err);
  }
  return null;
}

// تحويل سجل النشاط في قاعدة البيانات إلى كائن Biz المستخدم في المحرك الأصلي
function toBiz(b: NonNullable<Awaited<ReturnType<typeof getBusinessByUser>>>): Biz {
  return {
    name: b.name,
    field: b.field,
    desc: b.description ?? "",
    tone: b.tone ?? "",
    heroType: b.heroType,
    colors: {
      p: b.colorPrimary ?? "#E8503A",
      s: b.colorSecondary ?? "#1B2559",
      a: b.colorAccent ?? "#1B2559",
    },
    logo: b.logoUrl ?? undefined,
    productImage: b.productImageUrl ?? undefined,
    useLogoColors: b.useLogoColors,
    headlineFont: b.headlineFont ?? null,
    bodyFont: b.bodyFont ?? null,
  };
}

// اختيار أبعاد الصورة المناسبة لكل منصة (طبقة بصرية منفصلة عن المحرك)
function imageSizeForPlatform(platformId: string): SubmitFalImageInput["imageSize"] {
  const plat = PLATS.find((p) => p.id === platformId);
  const ratio = plat?.ratio ?? "4:5";
  if (ratio.startsWith("9:16") || ratio.startsWith("2:3")) return "portrait_16_9";
  if (ratio.startsWith("16:9") || ratio.startsWith("1.91")) return "landscape_16_9";
  // منشور إنستقرام العمودي 4:5 — أبعاد مخصّصة (كل بُعد من مضاعفات 16): 1088×1360 = 0.8 = 4:5 بالضبط
  if (ratio.startsWith("4:5")) return { width: 1088, height: 1360 };
  return { width: 1088, height: 1360 }; // قيمة آمنة افتراضية (4:5)
}

/**
 * تنزيل صورة من fal.ai ورفعها إلى S3، وإرجاع { key, url }.
 */
async function downloadAndStore(
  imageUrl: string,
  userId: number,
  contentId: number,
  suffix: string,
): Promise<{ key: string; url: string }> {
  const resp = await fetch(imageUrl);
  if (!resp.ok) throw new Error(`فشل تنزيل صورة fal.ai (${resp.status})`);
  const buffer = Buffer.from(new Uint8Array(await resp.arrayBuffer()));
  const contentType = resp.headers.get("content-type") ?? "image/png";
  const ext = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";
  const relKey = `user-${userId}/designs/content-${contentId}-${suffix}.${ext}`;
  return storagePut(relKey, buffer, contentType);
}

/**
 * يبني بطاقة الهوية البصرية الموحّدة (نصياً) من بيانات النشاط.
 * تُمرَّر نصياً للشرائح التالية لتوحيد الألوان/المزاج/الشعار — بدل نسخ الصورة المرجعية.
 */
function buildVisualIdentity(biz: Biz, hasLogo: boolean, mode?: string): VisualIdentity {
  // نمط "بلا قيود" (hurr): لا توحيد على ألوان الهوية — التوحيد يكون عبر المزاج
  // واللوحة الفاخرة المختارة للعاطفة، لا عبر ألوان الهوية.
  const isHurr = mode === "hurr";
  return {
    palette: isHurr
      ? `a single cohesive PREMIUM EMOTIONAL palette chosen freely (NOT from brand identity colors) — e.g. deep navy, espresso, emerald, coral, charcoal, cream, graphite, deep purple or taupe — kept consistent across all slides`
      : `primary ${biz.colors.p}, secondary ${biz.colors.s}, accent ${biz.colors.a}`,
    mood: `${biz.tone || "clean, premium, professional"} — consistent ${biz.heroType} marketing look for "${biz.name}"`,
    logoNote: hasLogo
      ? "keep the same logo style and placement (small, elegant, in a safe corner, under 10% of the frame)"
      : "keep a consistent clean brand typographic style across slides",
  };
}

/**
 * معالجة تسلسل الكاروسيل: تستطلع حالة الشريحة النشطة، وعند اكتمالها
 * ترفعها لـ S3 ثم ترسل الشريحة التالية موحّدة الهوية نصياً (بلا نسخ صورة مرجعية).
 * أي فشل في أي شريحة = فشل العملية بالكامل.
 */
async function handleCarouselPoll(
  userId: number,
  content: NonNullable<Awaited<ReturnType<typeof getContent>>>,
) {
  const slides = parseCarouselSlides(content.carouselSlides);
  if (slides.length === 0) {
    const updated = await updateContentImage(userId, content.id, {
      resultImageUrl: null, resultImageKey: null, status: "failed", errorMessage: "لا توجد شرائح للكاروسيل",
    });
    return { status: "failed" as const, content: updated ?? content, error: "لا توجد شرائح للكاروسيل" };
  }

  // الشريحة النشطة = أول شريحة غير مكتملة ولها falRequestId
  const active = slides.find((s) => s.status === "pending" && s.falRequestId);
  if (!active) {
    // لا توجد شريحة نشطة — حالة شاذة
    const updated = await updateContentImage(userId, content.id, {
      resultImageUrl: null, resultImageKey: null, status: "failed", errorMessage: "حالة كاروسيل غير متسقة",
    });
    return { status: "failed" as const, content: updated ?? content, error: "حالة كاروسيل غير متسقة" };
  }

  let poll;
  try {
    poll = await fetchFalImageResult(active.falRequestId!);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "خطأ استطلاع";
    console.warn("carousel poll transient error:", msg);
    return { status: "pending" as const, content };
  }

  if (poll.status === "pending") {
    // منع العلوق الأبدي: إذا بقي طلب fal.ai عالقاً في الطابور دون اكتمال
    // ولا يرجع FAILED (يحدث مع البرومبت الثقيل أو ضغط الطابور)، نفرض مهلة زمنية.
    const SLIDE_TIMEOUT_MS = 240_000; // 4 دقائق لكل شريحة (التوليد الثقيل قد يصل ~183s قياساً فعلياً)
    const now = Date.now();
    // شرائح قديمة بلا submittedAt: اضبطها الآن وتابع الاستطلاع.
    if (typeof active.submittedAt !== "number") {
      active.submittedAt = now;
      const updated = await updateCarouselSlides(userId, content.id, slides);
      return { status: "pending" as const, content: updated ?? content };
    }
    const elapsed = now - active.submittedAt;
    if (elapsed < SLIDE_TIMEOUT_MS) {
      return { status: "pending" as const, content };
    }
    // تجاوزت المهلة وما زالت pending. جرّب إعادة إرسال واحدة (قد يكون طلباً شبحاً).
    const retried = active.retries ?? 0;
    if (retried < 1) {
      let activeRefs: string[] | undefined;
      if (active.refImageUrls && active.refImageUrls.length > 0) {
        const resolved = await Promise.all(active.refImageUrls.map((u) => toPublicImageUrl(u)));
        const valid = resolved.filter((u): u is string => typeof u === "string" && u.length > 0);
        activeRefs = valid.length > 0 ? valid : undefined;
      }
      try {
        const resent = await submitFalImage({
          prompt: active.prompt,
          imageSize: imageSizeForPlatform(content.platform),
          quality: "high",
          imageUrls: activeRefs,
        });
        active.falRequestId = resent.requestId;
        active.falModel = resent.model;
        active.submittedAt = Date.now();
        active.retries = retried + 1;
        const updated = await updateCarouselSlides(userId, content.id, slides, {
          status: "pending",
          falRequestId: resent.requestId,
          falModel: resent.model,
        });
        return { status: "pending" as const, content: updated ?? content };
      } catch (err) {
        console.error("[carousel] تعذّرت إعادة إرسال الشريحة بعد المهلة:", err);
        // سنسقط للفشل أدناه
      }
    }
    // تجاوزت المهلة حتى بعد إعادة المحاولة (أو فشلت إعادة الإرسال) → فشل واضح بدل العلوق.
    active.status = "failed";
    const updated = await updateCarouselSlides(userId, content.id, slides, { status: "failed", errorMessage: "استغرق التوليد وقتاً أطول من المعتاد" });
    return {
      status: "failed" as const,
      content: updated ?? content,
      error: "استغرق التوليد وقتاً أطول من المعتاد. حاول مجدداً أو بنمط أخفّ.",
    };
  }

  if (poll.status === "failed") {
    active.status = "failed";
    const updated = await updateCarouselSlides(userId, content.id, slides, { status: "failed", errorMessage: poll.error ?? "فشلت إحدى شرائح الكاروسيل" });
    return { status: "failed" as const, content: updated ?? content, error: poll.error ?? "فشلت إحدى شرائح الكاروسيل" };
  }

  // الشريحة النشطة اكتملت — ارفعها إلى S3
  try {
    const { key, url } = await downloadAndStore(poll.image.url, userId, content.id, `slide-${active.index + 1}`);
    active.status = "done";
    active.url = url;
    active.key = key;
  } catch (err) {
    console.error("[carousel] تعذّر حفظ الشريحة:", err);
    active.status = "failed";
    const updated = await updateCarouselSlides(userId, content.id, slides, { status: "failed", errorMessage: "تعذّر حفظ النتيجة" });
    return { status: "failed" as const, content: updated ?? content, error: "تعذّر حفظ النتيجة، حاول مجدداً." };
  }

  // هل بقيت شرائح؟
  const next = slides.find((s) => s.status === "pending");
  if (next) {
    // أرسل الشريحة التالية موحّدة الهوية نصياً + صورة الشعار المرجعية.
    // ملحوظة جوهرية: لا نمرّر صورة الشريحة السابقة كمرجع (كان سبب تطابق الصور)،
    // لكن نمرّر صورة الشعار (refImageUrls) لكل شريحة/إعلان حتى يبقى الشعار ثابتاً
    // متطابقاً ولا يخترع النموذج شعاراً مختلفاً في كل صورة.
    // الروابط المخزّنة في refImageUrls هي مسارات داخلية ثابتة (/manus-storage/{key})؛
    // نحوّلها إلى روابط موقّعة طازجة لحظة الإرسال (تجنّب انتهاء صلاحية الروابط الموقّعة).
    let nextRefs: string[] | undefined;
    if (next.refImageUrls && next.refImageUrls.length > 0) {
      const resolved = await Promise.all(next.refImageUrls.map((u) => toPublicImageUrl(u)));
      const valid = resolved.filter((u): u is string => typeof u === "string" && u.length > 0);
      nextRefs = valid.length > 0 ? valid : undefined;
    }
    try {
      const sent = await submitFalImage({
        prompt: next.prompt,
        imageSize: imageSizeForPlatform(content.platform),
        quality: "high",
        imageUrls: nextRefs,
      });
      next.falRequestId = sent.requestId;
      next.falModel = sent.model;
      next.submittedAt = Date.now();
      const updated = await updateCarouselSlides(userId, content.id, slides, {
        status: "pending",
        falRequestId: sent.requestId,
        falModel: sent.model,
      });
      return { status: "pending" as const, content: updated ?? content };
    } catch (err) {
      console.error("[carousel] تعذّر إرسال الشريحة التالية:", err);
      next.status = "failed";
    const updated = await updateCarouselSlides(userId, content.id, slides, { status: "failed", errorMessage: "تعذّر إكمال التوليد" });
    return { status: "failed" as const, content: updated ?? content, error: "تعذّر إكمال التوليد، حاول مجدداً." };
    }
  }

  // كل الشرائح اكتملت — غلاف الكاروسيل (الشريحة الأولى) يُنسخ لـ resultImageUrl للتوافق.
  const cover = slides[0];
  const updated = await updateCarouselSlides(userId, content.id, slides, {
    status: "done",
    resultImageUrl: cover.url ?? null,
    resultImageKey: cover.key ?? null,
  });
  return { status: "done" as const, content: updated ?? content };
}

/**
 * إعادة محاولة توليد تصميم فاشل تلقائياً — على نفس السجل، دون إنشاء سجل جديد
 * ودون أي خصم رصيد إضافي (المستخدم دفع مرّة واحدة للطلب الأصلي).
 *
 * تُستدعى من المهمة الدورية فقط لسجلّات status='failed' وfalRetries < الحد.
 * تعيد بناء الصور المرجعية (صورة منتج العلامة + الشعار) تماماً كما يفعل الزر
 * اليدوي (regenerate) لضمان قدسية المنتج، ثم تعيد إرسال نفس البرومبت المحفوظ
 * إلى fal.ai، وتحوّل الحالة إلى pending مع زيادة falRetries (عبر resubmitContentFal).
 *
 * تُرجع true إذا أُعيد الإرسال فعلاً، false إذا تعذّر (مع زيادة العدّاد لمنع الحلقة).
 */
export async function retryFailedContent(
  content: NonNullable<Awaited<ReturnType<typeof getContent>>>,
): Promise<boolean> {
  const userId = content.userId;
  // وصفة غير صالحة — لا يمكن إعادة التوليد؛ نمنع إعادة المحاولة بزيادة العدّاد.
  if (!content.prompt || content.prompt.trim().length === 0) {
    try { await bumpFalRetries(content.id); } catch { /* ignore */ }
    return false;
  }
  const biz = content.businessId ? await getBusinessById(userId, content.businessId) : null;
  try {
    const logoPublic = biz?.logoUrl ? await toPublicImageUrl(biz.logoUrl) : null;
    if (content.type === "carousel") {
      // إعادة استخدام نفس خطة الشرائح المخزّنة حرفياً (نفس البرومبتات/الأدوار/المراجع).
      const srcSlides = parseCarouselSlides(content.carouselSlides);
      if (srcSlides.length === 0) {
        await bumpFalRetries(content.id);
        return false;
      }
      // إعادة ضبط كل الشرائح إلى pending وتصفير معرّفات الطلب السابقة.
      const slides: CarouselSlide[] = srcSlides.map((s) => ({
        ...s,
        status: "pending" as const,
        falRequestId: null,
        falModel: null,
        url: null,
        key: null,
        submittedAt: undefined,
        retries: undefined,
      }));
      // الشريحة الأولى تأخذ مراجعها الأصلية (منتج+شعار) إن خُزّنت، وإلا الشعار وحده.
      const firstRefsRaw = (srcSlides[0]?.refImageUrls && srcSlides[0]!.refImageUrls!.length > 0)
        ? srcSlides[0]!.refImageUrls!
        : (biz?.logoUrl ? [biz.logoUrl] : []);
      const firstRefs = (await Promise.all(firstRefsRaw.map((r) => toPublicImageUrl(r))))
        .filter((u): u is string => typeof u === "string" && u.length > 0);
      const first = await submitFalImage({
        prompt: slides[0].prompt,
        imageUrls: firstRefs.length > 0 ? firstRefs : undefined,
        imageSize: imageSizeForPlatform(content.platform),
        quality: "high",
      });
      slides[0].falRequestId = first.requestId;
      slides[0].falModel = first.model;
      slides[0].submittedAt = Date.now();
      await setCarouselMeta(userId, content.id, slides.length, slides);
      // resubmitContentFal: status->pending + falRetries+1 + falSubmittedAt.
      await resubmitContentFal(content.id, first.requestId, first.model);
      return true;
    }
    // الأنواع المفردة: نفس البرومبت المحفوظ + المراجع (منتج العلامة إن خُزّن، ثم الشعار).
    const productPublic = content.businessId
      ? await toPublicImageUrl(biz?.productImageUrl ?? null)
      : null;
    const imageUrls = [productPublic, logoPublic].filter(
      (u): u is string => typeof u === "string" && u.length > 0,
    );
    const { requestId, model } = await submitFalImage({
      prompt: content.prompt,
      imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
      imageSize: imageSizeForPlatform(content.platform),
      quality: "high",
    });
    await resubmitContentFal(content.id, requestId, model);
    return true;
  } catch (err) {
    // فشل الإرسال نفسه — نزيد العدّاد لمنع إعادة المحاولة الفورية اللانهائية،
    // ونبقي السجل failed (لم تتغيّر حالته) كي يظهر الزر اليدوي عند بلوغ الحد.
    console.error(`[retryFailed] تعذّرت إعادة إرسال السجل ${content.id}:`, err);
    try { await bumpFalRetries(content.id); } catch { /* ignore */ }
    // إن بلغ فشل الإرسال الحدّ النهائي، السجل لن يُعاد ويبقى failed — نسترد مرّة واحدة.
    try { await refundContentIfCharged(content.id); } catch (e) { console.error(`[retryFailed] تعذّر الاسترداد (id=${content.id}):`, e); }
    return false;
  }
}


/**
 * إكمال توليد سجل واحد (الأنواع المفردة والمتعددة).
 * دالة مشتركة تستخدمها الواجهة (pollStatus) والمعالج الخادمي الدوري (/api/scheduled).
 * خفيفة وسريعة (لا تنتظر اكتمال fal.ai) — تعيد done/failed/pending.
 */
export async function advanceContent(
  userId: number,
  content: NonNullable<Awaited<ReturnType<typeof getContent>>>,
): Promise<{ status: "done" | "failed" | "pending"; content: NonNullable<Awaited<ReturnType<typeof getContent>>>; error?: string }> {
  // منتهٍ أصلاً
  if (content.status === "done") return { status: "done", content };
  if (content.status === "failed") return { status: "failed", content, error: "فشل التوليد سابقاً" };
  if (!content.falRequestId) {
    const updated = await updateContentImage(userId, content.id, {
      resultImageUrl: null, resultImageKey: null, status: "failed", errorMessage: "طلب غير صالح",
    });
    return { status: "failed", content: updated ?? content, error: "طلب غير صالح" };
  }

  // الأنواع متعددة النواتج (كاروسيل/ترويجي): استطلاع متسلسل
  if (content.type === "carousel") {
    return handleCarouselPoll(userId, content);
  }

  let poll;
  try {
    poll = await fetchFalImageResult(content.falRequestId);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "خطأ استطلاع";
    console.warn("advanceContent transient error:", msg);
    return { status: "pending", content };
  }

  if (poll.status === "pending") {
    // منع العلوق الأبدي: إذا بقي الطلب الأحادي عالقاً في طابور fal.ai
    // (IN_QUEUE/IN_PROGRESS) دون اكتمال ولا فشل — يحدث عند ضغط الطابور أو الطلب
    // الشبحي — نعيد إرسال الطلب مرّة واحدة بعد عتبة زمنية (بنفس البرومبت المحفوظ)
    // لإعطائه فرصة جديدة بدل الانتظار العقيم حتى مهلة الفشل (failStaleContents).
    const RESUBMIT_AFTER_MS = 180_000; // 3 دقائق علوق في الطابور قبل إعادة الإرسال
    const submittedAt = content.falSubmittedAt ? new Date(content.falSubmittedAt).getTime() : null;
    const retries = content.falRetries ?? 0;
    const elapsed = submittedAt ? Date.now() - submittedAt : null;

    if (retries < 1 && elapsed !== null && elapsed >= RESUBMIT_AFTER_MS) {
      try {
        // إعادة بناء الصور المرجعية من علامة المستخدم (الشعار) إن توفّرت.
        // صورة المنتج لا تُخزّن منفصلة في السجل؛ نعيد الإرسال بنفس البرومبت
        // المحفوظ حرفياً، وهو كافٍ لكسر العلوق الشبحي في الطابور.
        let refUrls: string[] | undefined;
        try {
          const biz = content.businessId ? await getBusinessById(content.userId, content.businessId) : null;
          const logoPublic = biz?.logoUrl ? await toPublicImageUrl(biz.logoUrl) : null;
          if (logoPublic) refUrls = [logoPublic];
        } catch {
          refUrls = undefined;
        }
        const resent = await submitFalImage({
          prompt: content.prompt,
          imageSize: imageSizeForPlatform(content.platform),
          quality: "high",
          imageUrls: refUrls,
        });
        await resubmitContentFal(content.id, resent.requestId, resent.model);
        const refreshed = await getContentById(content.id);
        return { status: "pending" as const, content: refreshed ?? content };
      } catch (err) {
        console.error("[advance] تعذّرت إعادة إرسال الطلب الأحادي العالق:", err);
        // نبقى pending — failStaleContents سيعالجه لاحقاً إن لم يكتمل.
      }
    }
    return { status: "pending", content };
  }

  if (poll.status === "failed") {
    const updated = await updateContentImage(userId, content.id, {
      resultImageUrl: null, resultImageKey: null, status: "failed", errorMessage: poll.error ?? "فشل التوليد",
    });
    return { status: "failed", content: updated ?? content, error: poll.error };
  }

  // مكتمل — نزّل الصورة وارفعها إلى S3 ثم حدّث السجل
  try {
    const resp = await fetch(poll.image.url);
    if (!resp.ok) throw new Error(`فشل تنزيل صورة fal.ai (${resp.status})`);
    const buffer = Buffer.from(new Uint8Array(await resp.arrayBuffer()));
    const contentType = resp.headers.get("content-type") ?? "image/png";
    const ext = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";
    const relKey = `user-${userId}/designs/content-${content.id}.${ext}`;
    const { key, url } = await storagePut(relKey, buffer, contentType);
    const updated = await updateContentImage(userId, content.id, {
      resultImageUrl: url, resultImageKey: key, status: "done",
    });
    return { status: "done", content: updated ?? content };
  } catch (err) {
    const updated = await updateContentImage(userId, content.id, {
      resultImageUrl: null, resultImageKey: null, status: "failed", errorMessage: "تعذّر حفظ الصورة",
    });
    console.error("[advance] تعذّر حفظ الصورة:", err);
    return { status: "failed", content: updated ?? content, error: "تعذّر حفظ الصورة، حاول مجدداً." };
  }
}

const generateInput = z.object({
  idea: z.string().min(1).max(2000),
  type: z.string().min(1).max(64),
  mode: z.string().min(1).max(64),
  platform: z.string().min(1).max(64),
  tone: z.string().max(64).optional(),
  // لغة التوليد المرئي (افتراضي ar). للعربية يبقى المسار الأصلي حرفياً دون أي تغيير.
  lang: z.string().max(12).optional(),
  // نمط "بلا قيود" (hurr) فقط: مُعرّف اللون الفاخر المختار إجبارياً من HURR_COLORS. لا علاقة له بألوان الهوية.
  colorHint: z.string().max(64).optional(),
  // صورة المنتج لهذا التوليد تحديداً (تتغير في كل مرة لنشاطات المنتجات).
  // إن وُرّدت، تحلّ محل صورة المنتج المحفوظة في الإعدادات.
  productImageUrl: z.string().max(2000).optional(),
  // اسم العنصر المختار من مكتبة المنتجات/الخدمات — يُحقن كموضوع محدد للتصميم (يمنع اختراع صنف وهمي).
  selectedProductName: z.string().max(255).optional(),
  // معلومات التواصل الاختيارية للمنتج المختار (تُعرض أسفل يسار التصميم حرفياً).
  contactPrice: z.string().max(64).optional(),
  contactCurrency: z.string().max(8).optional(),
  contactPhone: z.string().max(64).optional(),
  contactWebsite: z.string().max(255).optional(),
  // نص شهادة العميل الحقيقي — يدخله المستخدم بنفسه، يُستخدم فقط عند type=testimonial.
  testimonialText: z.string().max(1000).optional(),
  // تفاصيل العرض السعري الحقيقية — يدخلها المستخدم (اسم المنتج/الخدمة/الاشتراك + السعر السابق + الحالي)، يُستخدم فقط عند type=offer.
  offerText: z.string().max(1000).optional(),
  // بصمة الجهاز (تُحسب في المتصفّح) — تُستخدم فقط لمكافحة استغلال الرصيد المجاني.
  fingerprint: z.string().max(128).optional(),
});

/**
 * يحسب أهلية المستخدم لإجراء عملية توليد جديدة (نوع حساب موحّد — أُلغي التفريق):
 * ترتيب المحاسبة لأي مستخدم:
 *   1) الرصيد الترحيبي المجاني (3$ = 3 توليدات) — لكل الأنماط والأنواع
 *      ماعدا المحتوى الترويجي والكاروسيل (ممنوعان على الرصيد المجاني).
 *   2) الرصيد المدفوع (creditBalance) — يتاح لأي مستخدم شحن رصيداً واستخدامه لكل الأنواع.
 *   3) حصة الاشتراك الشهري/السنوي (quota + extraImages) للمشتركين.
 *
 * isPaidContentType = هل النوع ترويجي/كاروسيل (ممنوع على الرصيد المجاني).
 * ملاحظة: لا توجد علامة مائية إطلاقاً.
 */
export function evaluateEligibility(user: {
  accountType?: "brand_owner" | "freelancer" | null;
  freeUsed: number;
  creditBalance: number;
  planTier: "none" | "starter" | "growth" | "pro" | "business" | "advanced";
  quotaTotal: number;
  quotaUsed: number;
  extraImages: number;
}, units: number = 1, multiLabel: string = "العملية", restrictedFromFree: boolean = false, freeLimit: number = FREE_LIMIT) {
  // units = عدد الوحدات (1 عادي، 3 كاروسيل/ترويجي).
  // restrictedFromFree = يُمنع استخدام الرصيد المجاني لهذا النوع (ترويجي/كاروسيل).
  // freeLimit = الحد المجاني الفعّال (يُمرّر من getFreeConfig؛ 0 = التجربة المجانية موقوفة للجميع).
  const n = Math.max(1, Math.floor(units));
  const freeRemaining = Math.max(0, freeLimit - user.freeUsed);
  const subscriber = !!user.planTier && user.planTier !== "none";
  const quotaRemaining = Math.max(0, user.quotaTotal - user.quotaUsed);
  const cost = CHARGE_PER_GENERATION * n;

  // 1) الرصيد المجاني — متاح لكل الأنواع ماعدا الترويجي/الكاروسيل.
  const isFree = !restrictedFromFree && freeRemaining >= n;
  if (isFree) {
    return { allowed: true, isFree, willCharge: 0 as number, useQuota: false, units: n };
  }

  // 2) الرصيد المدفوع — لأي مستخدم شحن رصيداً (يغطّي كل الأنواع بما فيها الترويجي/الكاروسيل).
  if (user.creditBalance >= cost && cost > 0) {
    return { allowed: true, isFree, willCharge: cost, useQuota: false, units: n };
  }

  // 3) حصة الاشتراك الشهري/السنوي.
  if (subscriber && quotaRemaining + user.extraImages >= n) {
    return { allowed: true, isFree, willCharge: 0, useQuota: true, units: n };
  }

  // غير مؤهل: صياغة رسالة حسب الحالة.
  if (restrictedFromFree && freeRemaining >= n && !subscriber && user.creditBalance < cost) {
    // المستخدم على الرصيد المجاني فقط ويحاول نوعاً ممنوعاً.
    return {
      allowed: false,
      reason: "FREE_TYPE_BLOCKED" as const,
      message: `${multiLabel} غير متاح على الرصيد المجاني. عبّئ رصيداً أو اشترك بباقة لاستخدامه.`,
    };
  }
  return {
    allowed: false,
    reason: "NEED_CREDIT" as const,
    message: n > 1
      ? `${multiLabel} يتطلّب رصيداً بقيمة ${cost}$ (${n} صور) أو حصة اشتراك كافية. يرجى تعبئة الرصيد أو الاشتراك.`
      : "انتهت تجربتك المجانية. يرجى تعبئة الرصيد أو الاشتراك بباقة للمتابعة.",
  };
}

export const contentRouter = router({
  // معاينة الأهلية قبل التوليد (للواجهة لإظهار الحالة الصحيحة)
  eligibility: protectedProcedure.query(async ({ ctx }) => {
    // تأكد من تجديد الحصة إن حان موعدها قبل التقييم
    await ensureQuotaFresh(ctx.user.id);
    const user = await getUserByOpenId(ctx.user.openId);
    const freeCfg = await getFreeConfig();
    const e = evaluateEligibility({
      accountType: user?.accountType ?? null,
      freeUsed: user?.freeUsed ?? 0,
      creditBalance: Number(user?.creditBalance ?? 0),
      planTier: user?.planTier ?? "none",
      quotaTotal: user?.quotaTotal ?? 0,
      quotaUsed: user?.quotaUsed ?? 0,
      extraImages: user?.extraImages ?? 0,
    }, 1, "العملية", false, freeCfg.effectiveLimit);
    return e;
  }),

  /**
   * توليد تصميم (المرحلة 1 — غير متزامن):
   * يبني الأمر النهائي عبر المحرك الأصلي (دون تغيير)، يطبّق منطق الحدود/الخصم،
   * يُرسل طلب التوليد إلى fal.ai ويحفظ request_id بحالة pending، ثم يعيد فوراً
   * دون انتظار اكتمال الصورة (لتجاوز مهلة الطلب). الواجهة تستطلع عبر pollStatus.
   */
  generate: protectedProcedure.input(generateInput).mutation(async ({ ctx, input }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    if (!user) throw new TRPCError({ code: "UNAUTHORIZED" });

    const biz = await getBusinessByUser(ctx.user.id);
    if (!biz) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "أعدّ علامتك التجارية أولاً" });
    }

    // تأكد من تجديد الحصة ثم أعد جلب بيانات المستخدم المحدّثة
    await ensureQuotaFresh(ctx.user.id);
    const u2 = (await getUserByOpenId(ctx.user.openId)) ?? user;

    // الكاروسيل = عملية متعددة الوحدات (3 صور)؛ بقية الأنواع وحدة واحدة.
    const isCarousel = input.type === "carousel";
    // حماية خلفية: انستقرام لا يقبل الكاروسيل بقياس الستوري — نصحّح ig_story إلى ig_post
    // تلقائياً (دفاع ضد الالتفاف على الواجهة). لا يؤثر على أي منطق إبداعي/مسار؛ يغيّر فقط نسبة الصورة.
    input.platform = normalizeGenerationPlatform(input.type, input.platform);
    const isMulti = isCarousel;
    const units = isMulti ? CAROUSEL_SLIDE_COUNT : 1;

    // التحقق من الأهلية وفق القواعد (مع عدد الوحدات)
    const e = evaluateEligibility({
      accountType: u2.accountType ?? null,
      freeUsed: u2.freeUsed ?? 0,
      creditBalance: Number(u2.creditBalance ?? 0),
      planTier: u2.planTier ?? "none",
      quotaTotal: u2.quotaTotal ?? 0,
      quotaUsed: u2.quotaUsed ?? 0,
      extraImages: u2.extraImages ?? 0,
    }, units, isCarousel ? "الكاروسيل" : "العملية", isMulti, (await getFreeConfig()).effectiveLimit);
    if (!e.allowed) {
      throw new TRPCError({ code: "FORBIDDEN", message: e.message });
    }

    // مكافحة استغلال الرصيد المجاني: إذا كانت العملية مجانية، نتحقّق أن هذا الجهاز/الشبكة
    // لم يستنزف المجاني عبر حسابات متعددة. الشراء/الاشتراك يبقى متاحاً دائماً.
    const clientIp = extractClientIp(ctx.req as never);
    const fingerprint = (input.fingerprint ?? "").trim();
    if (e.isFree) {
      const abuse = await evaluateFreeAbuse({ userId: ctx.user.id, fingerprint, ip: clientIp });
      if (abuse.blocked) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message:
            "تعذّر منح التجربة المجانية لهذا الحساب. يبدو أنّه تمّ استخدام التجربة المجانية من قبل. يمكنك المتابعة بتعبئة رصيد أو الاشتراك بباقة.",
        });
      }
    }

    // تحديد نبرة هذا التصميم (تجاوز اختياري لنبرة العلامة)
    const bizObj = toBiz(biz);
    const effectiveTone = (input.tone && input.tone.trim().length > 0) ? input.tone.trim() : bizObj.tone;
    // صورة المنتج تأتي حصراً من صفحة التوليد (لا رجوع لصورة محفوظة في البراند)؛
    // تُمرّر إلى البرومبت حتى تتفرّع الأنماط التي تعتمد على وجود صورة منتج بشكل صحيح.
    const promptProductImage =
      input.productImageUrl && input.productImageUrl.trim().length > 0
        ? input.productImageUrl.trim()
        : undefined;
    // نمط "بلا قيود": اختيار اللون الفاخر إجباري — لا توليد بدون لون صالح من القائمة.
    const colorHint = (input.colorHint && input.colorHint.trim().length > 0) ? input.colorHint.trim() : undefined;
    if (input.mode === "hurr") {
      const valid = HURR_COLORS.some((c) => c.id === colorHint);
      if (!valid) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "في نمط «بلا قيود» يجب اختيار لون فاخر من القائمة قبل التوليد." });
      }
    }
    // اسم العنصر المختار من المكتبة (إن وُجد) — يُحقن كبطل محدد للتصميم.
    const selectedProduct = (input.selectedProductName && input.selectedProductName.trim().length > 0)
      ? input.selectedProductName.trim()
      : undefined;
    // معلومات التواصل الاختيارية (ترتبط بالمنتج المختار): تُعرض أسفل يسار التصميم حرفياً.
    const trimOrUndef = (v?: string) => (v && v.trim().length > 0 ? v.trim() : undefined);
    const bizForPrompt: Biz = {
      ...bizObj,
      tone: effectiveTone,
      productImage: promptProductImage,
      colorHint,
      selectedProduct,
      contactPrice: trimOrUndef(input.contactPrice),
      contactCurrency: trimOrUndef(input.contactCurrency),
      contactPhone: trimOrUndef(input.contactPhone),
      contactWebsite: trimOrUndef(input.contactWebsite),
    };

    // شهادة العميل: يجب أن يدخل المستخدم النص بنفسه — يُمنع التوليد بدون نص (لا يُختلق رأي وهمي)
    const testimonialText = (input.testimonialText && input.testimonialText.trim().length > 0)
      ? input.testimonialText.trim()
      : undefined;
    if (input.type === "testimonial" && !testimonialText) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "اكتب نص شهادة العميل الحقيقية أولاً — لا يُسمح بتوليد آراء من عندنا." });
    }

    // المحرك الأصلي يبني الأمر العربي النهائي دون أي تغيير (يُحفظ في السجل)
    // تفاصيل العرض السعري — اختيارية (لا تُختلق أسعار إن لم تُدخل)
    const offerText = (input.offerText && input.offerText.trim().length > 0)
      ? input.offerText.trim()
      : undefined;

    // تحديد اللغة المطبّعة. العربية = المسار الأصلي المحمي حرفياً (لا langOptions إطلاقاً).
    const langCode = normalizeLang(input.lang);
    const isArabic = langCode === "ar";

    // لغير العربية وللمسار الأحادي (غير الكاروسيل/الترويجي): نولّد النص المرئي بلغة العميل
    // ونمرّره عبر langOptions. التوجيه الفني الإبداعي يبقى كما هو دون أي مساس.
    let langOptions: import("@shared/promptEngine").LangOptions | undefined = undefined;
    if (!isArabic && !isMulti) {
      const copy = await generateLocalizedCopy({
        langCode,
        idea: input.idea,
        type: input.type,
        businessName: bizForPrompt.name,
        field: bizForPrompt.field,
        desc: bizForPrompt.desc,
        tone: effectiveTone,
        verbatim: input.type === "testimonial" ? testimonialText : undefined,
      });
      // مساواة الإنجليزية بالعربية: المسار العربي لا يولّد/يطلب زر CTA ولا شارة إطلاقاً،
      // فيظهر التصميم بعنوان (وسطر فرعي) فقط بلا زر. لذا لا نمرّر cta/badge للإنجليزية
      // كي لا تطلب طبقة اللغة رسم زر CALL-TO-ACTION لا يوجد مثيله في العربية.
      langOptions = {
        lang: langCode,
        visibleTexts: {
          headline: copy.headline,
          subheadline: copy.subheadline,
        },
      };
    } else if (!isArabic) {
      // المسارات متعددة النواتج (كاروسيل/ترويجي): نمرّر اللغة فقط (نظام الكتابة + الاتجاه)
      // ونترك النموذج يكتب أصلياً بلغة العميل، دون توليد نص منفصل لكل وحدة هنا.
      langOptions = { lang: langCode };
    }

    // بذرة تدوير آلية الانقلاب: فريدة لكل توليد حتى تتغيّر الآلية في كل مرة (لا تكرار متتالٍ)
    // حتى عند تكرار نفس الفكرة لنفس النشاط. تعتمد على الوقت + معرّف المستخدم لضمان التغيّر.
    // لا تؤثر على أي نمط آخر — تُستهلك فقط داخل كتل الانقلاب/الدوران.
    const rotationSeed = (Date.now() + (parseInt(String(ctx.user.id).replace(/\D/g, "").slice(-6) || "0", 10) || 0)) >>> 0;
    langOptions = { ...(langOptions ?? {}), seed: rotationSeed };

    // المحرك الأصلي يبني الأمر النهائي؛ للعربية كان دون langOptions = مطابق حرفياً،
    // والآن نمرّر seed فقط (لا lang للعربية) فلا يتغيّر أي توجيه فني/نصي.
    const prompt = buildPrompt(input.idea, input.type, input.mode, input.platform, bizForPrompt, testimonialText, offerText, langOptions);

    // حفظ السجل أولاً بحالة pending قبل بدء التوليد
    const saved = await createContent({
      userId: ctx.user.id,
      businessId: biz.id,
      idea: input.idea,
      type: input.type,
      mode: input.mode,
      platform: input.platform,
      prompt,
      result: null,
      status: "pending",
      watermarked: 0,
    });

    // المحاسبة تُطبّق فور قبول الطلب (قبل التوليد) لمنع الالتفاف على الحدود.
    // للكاروسيل: n وحدات (خصم الرصيد دفعة واحدة بالمبلغ الكامل، والحصة/المجانية n مرات).
    const chargeUnits = e.units ?? 1;
    if (e.isFree) {
      for (let i = 0; i < chargeUnits; i++) await incrementFreeUsed(ctx.user.id);
      // تسجيل إشارة المنح المجاني (بصمة + IP) لربطها بالحساب — تمنع الاستغلال مستقبلاً.
      // تُسجّل مرّة واحدة للحساب (الدالة تتجاهل التكرار عبر hasFreeGrantSignal في التقييم).
      try {
        await recordFreeGrantSignal(ctx.user.id, fingerprint, clientIp);
      } catch (err) {
        console.warn("recordFreeGrantSignal failed (non-fatal):", err);
      }
    } else if (e.useQuota) {
      for (let i = 0; i < chargeUnits; i++) await consumeQuota(ctx.user.id);
    } else if (e.willCharge && e.willCharge > 0) {
      await chargeCredit(
        ctx.user.id,
        e.willCharge,
        saved.id,
        isCarousel ? "توليد كاروسيل (3 شرائح)" : "توليد تصميم",
      );
    }

    // تسجيل ما خُصِم فعلاً على السجل — يُمكّن الاسترداد الآلي الدقيق عند الفشل النهائي.
    try {
      const chargeKind = e.isFree ? "free" : e.useQuota ? "quota" : (e.willCharge && e.willCharge > 0) ? "credit" : "none";
      await setContentCharge(saved.id, chargeKind, e.willCharge ?? 0, chargeUnits);
    } catch (err) {
      console.error(`[generate] تعذّر تسجيل الخصم (id=${saved.id}):`, err);
    }

    // إرسال الطلب إلى fal.ai (دون انتظار النتيجة) وحفظ request_id
    try {
      // جمع الصور المرجعية (صورة المنتج أولاً كبطل، ثم الشعار).
      const productSource =
        input.productImageUrl && input.productImageUrl.trim().length > 0
          ? input.productImageUrl.trim()
          : null;
      const productPublic = await toPublicImageUrl(productSource);
      const logoPublic = await toPublicImageUrl(biz.logoUrl);
      const imageUrls = [productPublic, logoPublic].filter(
        (u): u is string => typeof u === "string" && u.length > 0,
      );

      // صورة الشعار وحدها (للشرائح/الإعلانات التالية): نمرّر الشعار فقط بلا صورة المنتج
      // حتى يبقى الشعار ثابتاً متطابقاً دون أن تتطابق الصور الكاملة (صورة المنتج تخصّ الأول فقط).
      //
      // مهم جداً: نخزّن في refImageUrls المسار الداخلي الثابت (/manus-storage/{key})
      // وليس الرابط الموقّع، لأن الروابط الموقّعة تنتهي خلال ~ساعة؛ وإذا خُزّنت في
      // قاعدة البيانات ثم استُخدمت لاحقاً في pollStatus (بعد دقائق) فقد تكون منتهية فتفشل الشريحة.
      // نحوّله إلى رابط موقّع طازج لحظة الإرسال في handleCarouselPoll.
      const logoOnlyRefs = biz.logoUrl ? [biz.logoUrl] : undefined;

      // مرجع الإعلانات الترويجية: على عكس الكاروسيل، الترويجي يجب أن يُظهر **نفس المنتج
      // الحقيقي** في الإعلانات الثلاثة (لا مشاهد سردية متنوّعة). لذا نمرّر صورة المنتج
      // + الشعار كمرجع لكل إعلان ترويجي (وليس الشعار وحده). نخزّن المسارات الداخلية
      // الثابتة (productSource/biz.logoUrl) ونحوّلها لروابط موقّعة طازجة لحظة الإرسال.
      const promoRefs = [productSource, biz.logoUrl].filter(
        (u): u is string => typeof u === "string" && u.length > 0,
      );

      // ===== فرع الكاروسيل: مخطّط سردي ذكي ثم توليد متسلسل موحّد الهوية =====
      if (isCarousel) {
        // 1) بناء المخطّط السردي (يوزّع النقاط على الشرائح) مرّة واحدة قبل التوليد.
        // عند وجود صورة منتج حقيقية نمرّر إشارة أمانة المنتج لمنع اختراع مكوّنات/أوصاف مادية.
        const hasRealProduct = !!productSource;
        const plan: SlidePlan[] = await buildCarouselPlan(bizForPrompt, input.idea, undefined, hasRealProduct);

        // 2) بطاقة الهوية البصرية (نصية) تُمرَّر للشرائح 2⁡3 لتوحيد الهوية بلا نسخ صورة.
        const hasLogo = imageUrls.length > 0;
        const identity: VisualIdentity = buildVisualIdentity(bizForPrompt, hasLogo, input.mode);

        // 3) بناء برومبت كل شريحة مسبقاً: الأولى تُؤسّس الهوية (بلا identity)، والباقي تطابقها.
        const slides: CarouselSlide[] = CAROUSEL_ROLES.map((role, i) => {
          const sp = plan[i] ?? plan.find((p) => p.role === role)!;
          const layer = i === 0
            ? slideRoleLayer(sp, i, CAROUSEL_SLIDE_COUNT, undefined, hasRealProduct)
            : slideRoleLayer(sp, i, CAROUSEL_SLIDE_COUNT, identity, hasRealProduct);
          return {
            index: i,
            role,
            headline: sp.headline,
            subline: sp.subline,
            scene: sp.scene,
            // البرومبت الأصلي كما هو + طبقة الدور السردي/الهوية + ميثاق الإعلان الاحترافي (فوق المحرك لا بداخله)
            prompt: prompt + layer + professionalAdCharter(bizForPrompt, input.mode),
            status: "pending",
            // الشريحة الأولى تأخذ المنتج+الشعار عند الإرسال المباشر (imageUrls).
            // الشرائح التالية: عند وجود صورة منتج حقيقية نمرّر المنتج+الشعار (promoRefs) لتثبيت
            // شكل المنتج الحقيقي عبر كل الشرائح (نفس سلوك الترويجي)؛ مع بقاء تنوّع الخلفية/الزاوية
            // عبر طبقة الدور السردي. عند عدم وجود منتج نكتفي بالشعار فقط (logoOnlyRefs) للحفاظ على
            // التنوّع السردي كما كان.
            refImageUrls: carouselSlideRefs(i, !!productSource, promoRefs, logoOnlyRefs),
          };
        });

        // 4) إرسال الشريحة الأولى (الغلاف) فقط بالصور المرجعية (منتج/شعار)؛ الباقي بلا صورة مرجعية.
        const first = await submitFalImage({
          prompt: slides[0].prompt,
          imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
          imageSize: imageSizeForPlatform(input.platform),
          quality: "high",
        });
        slides[0].falRequestId = first.requestId;
        slides[0].falModel = first.model;
        slides[0].submittedAt = Date.now();

        await setCarouselMeta(ctx.user.id, saved.id, CAROUSEL_SLIDE_COUNT, slides);
        // الحالة العامة تتبع الشريحة النشطة للاستطلاع.
        await setContentFalRequest(ctx.user.id, saved.id, first.requestId, first.model);

        return {
          ...saved,
          falRequestId: first.requestId,
          falModel: first.model,
          status: "pending" as const,
          charged: e.willCharge ?? 0,
          slideCount: CAROUSEL_SLIDE_COUNT,
        };
      }

      // ===== بقية الأنواع: المسار الحالي كما هو حرفياً =====
      // يُرسل البرومبت الأصلي الناتج من buildPrompt كما هو حرفياً دون أي تغيير للغة.
      const { requestId, model } = await submitFalImage({
        prompt,
        imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
        imageSize: imageSizeForPlatform(input.platform),
        quality: "high",
      });

      await setContentFalRequest(ctx.user.id, saved.id, requestId, model);

      return {
        ...saved,
        falRequestId: requestId,
        falModel: model,
        status: "pending" as const,
        charged: e.willCharge ?? 0,
      };
    } catch (err) {
      // فشل الإرسال نفسه → علّم السجل failed ثم استردد المحاسبة التي طُبّقت قبل الإرسال.
      await updateContentImage(ctx.user.id, saved.id, {
        resultImageUrl: null,
        resultImageKey: null,
        status: "failed",
        errorMessage: err instanceof Error ? err.message : "تعذّر إرسال طلب التوليد",
      });
      // استرداد عكسي بما خُصِم تماماً (حسب نوع الخصم وعدد الوحدات) لئلا يدفع المستخدم ثمن توليد لم يبدأ.
      try {
        if (e.isFree) {
          for (let i = 0; i < chargeUnits; i++) await decrementFreeUsed(ctx.user.id);
        } else if (e.useQuota) {
          for (let i = 0; i < chargeUnits; i++) await refundQuota(ctx.user.id);
        } else if (e.willCharge && e.willCharge > 0) {
          await refundCredit(
            ctx.user.id,
            e.willCharge,
            saved.id,
            isCarousel ? "استرداد كاروسيل فاشل" : "استرداد توليد فاشل",
          );
        }
        // علامة منع الازدواج: حتى لا يُسترد آلياً مرّة أخرى لاحقاً.
        try { await markContentRefunded(saved.id); } catch { /* ignore */ }
      } catch (refundErr) {
        console.error("[generate] تعذّر الاسترداد بعد فشل الإرسال:", refundErr);
      }
      // جوهري: لا نمرّر err.message الخام للواجهة إطلاقاً — فقد يحوي صدى الـpayload
      // (البرومبت + refImageUrls)، وفي متصفّح WebView المدمج يُعرض النص الخام كصفحة.
      // نسجّل التفاصيل في الخادم فقط ونعيد رسالة عربية قصيرة ثابتة.
      console.error("[generate] فشل إرسال طلب التوليد:", err);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "تعذّر بدء التوليد، حاول مجدداً.",
      });
    }
  }),

  /**
   * استطلاع حالة توليد (المرحلة 2 — تستدعيها الواجهة دورياً):
   * - يعيد { status: "pending" } إن لم يكتمل التوليد بعد.
   * - عند الاكتمال: يجلب الصورة من fal.ai، يرفعها إلى S3، يحدّث السجل done ويعيده.
   * - عند الفشل: يعلّم السجل failed ويعيد رسالة الخطأ.
   *
   * كل استدعاء خفيف وسريع (لا ينتظر) فلا يصطدم بأي مهلة طلب.
   */
  pollStatus: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const content = await getContent(ctx.user.id, input.id);
      if (!content) throw new TRPCError({ code: "NOT_FOUND", message: "السجل غير موجود" });
      // المنطق المشترك نفسه الذي يستخدمه المعالج الخادمي الدوري.
      return advanceContent(ctx.user.id, content);
    }),

  list: protectedProcedure
    .input(
      z
        .object({
          cursor: z.number().nullish(),
          limit: z.number().min(1).max(60).optional(),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      // السجل يتبع العلامة النشطة: كل علامة ترى أرشيفها فقط (+ القديم بلا علامة).
      const activeBrand = await getBusinessByUser(ctx.user.id);
      const page = await listContents(ctx.user.id, {
        cursor: input?.cursor ?? null,
        limit: input?.limit,
        businessId: activeBrand?.id ?? null,
      });
      // إثراء كل تصميم بحالة النشر المشتقّة (منشور/مجدول/قيد النشر/غير منشور)
      // دون المساس بأي حقل قائم — حقول إضافية فقط.
      const stateMap = await getPublishStatesForContents(
        ctx.user.id,
        page.items.map((i) => i.id),
      );
      return {
        ...page,
        items: page.items.map((i) => {
          const st = stateMap.get(i.id);
          return {
            ...i,
            slides: parseCarouselSlides(i.carouselSlides).map((s) => ({ url: s.resultUrl ?? null })),
            publishState: st?.publishState ?? "unpublished",
            scheduledFor: st?.scheduledFor ?? null,
            publishedPlatforms: st?.publishedPlatforms ?? [],
          };
        }),
      };
    }),

  get: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ ctx, input }) => {
    const c = await getContent(ctx.user.id, input.id);
    if (!c) return null;
    return {
      ...c,
      slides: parseCarouselSlides(c.carouselSlides).map((s) => ({ url: s.resultUrl ?? null })),
    };
  }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await deleteContent(ctx.user.id, input.id);
      return { success: true } as const;
    }),

  /**
   * نشر تصميم في المعرض العام (محمي للمالك). نشر فوري تلقائي دون مراجعة.
   * showCreator: إظهار اسم الصانع/الحساب (اختياري). creatorName: الاسم المعروض.
   */
  publish: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        showCreator: z.boolean().default(false),
        creatorName: z.string().max(120).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const updated = await publishContent(ctx.user.id, input.id, {
          showCreator: input.showCreator,
          creatorName: input.creatorName?.trim() || null,
        });
        return { success: true as const, content: updated };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "تعذّر النشر";
        throw new TRPCError({ code: "BAD_REQUEST", message: msg });
      }
    }),

  /** إلغاء نشر تصميم من المعرض (محمي للمالك). */
  unpublish: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await unpublishContent(ctx.user.id, input.id);
      return { success: true } as const;
    }),

  /**
   * إعادة توليد تصميم (عادةً بعد فشله) بنفس الوصفة المخزّنة تماماً دون فقد أي مدخلات.
   * بدل الرجوع بالمستخدم إلى صفحة المولّد فارغة، نعيد الإرسال مباشرةً:
   * - الأنواع المفردة: نعيد إرسال نفس `prompt` النهائي المخزّن حرفياً + نفس الصور المرجعية (منتج/شعار).
   * - الكاروسيل/الترويجي: نعيد استخدام نفس خطة الشرائح المخزّنة (carouselSlides) — نفس البرومبتات بلا إعادة استدعاء LLM —
   *   ونعيد إرسال الوحدة الأولى فقط، والباقي يُكمَل تسلسلياً عبر الاستطلاع كما في المسار الأصلي.
   * ينشئ سجلاً جديداً pending يتقدّم تلقائياً، ويطبّق نفس الأهلية/المحاسبة مع استرداد عند فشل الإرسال.
   */
  regenerate: protectedProcedure
    .input(z.object({ id: z.number(), fingerprint: z.string().max(128).optional() }))
    .mutation(async ({ ctx, input }) => {
      const user = await getUserByOpenId(ctx.user.openId);
      if (!user) throw new TRPCError({ code: "UNAUTHORIZED" });

      const src = await getContent(ctx.user.id, input.id);
      if (!src) throw new TRPCError({ code: "NOT_FOUND", message: "السجل غير موجود" });
      if (!src.prompt || src.prompt.trim().length === 0) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "تعذّر إعادة التوليد لهذا التصميم (وصفة غير متاحة)." });
      }

      const biz = await getBusinessByUser(ctx.user.id);
      if (!biz) throw new TRPCError({ code: "BAD_REQUEST", message: "أعدّ علامتك التجارية أولاً" });

      await ensureQuotaFresh(ctx.user.id);
      const u2 = (await getUserByOpenId(ctx.user.openId)) ?? user;

      const isCarousel = src.type === "carousel";
      const isMulti = isCarousel;
      const units = isMulti ? CAROUSEL_SLIDE_COUNT : 1;

      // نفس تقييم الأهلية المستخدم في generate (مع منع الرصيد المجاني للأنواع متعددة النواتج).
      const e = evaluateEligibility({
        accountType: u2.accountType ?? null,
        freeUsed: u2.freeUsed ?? 0,
        creditBalance: Number(u2.creditBalance ?? 0),
        planTier: u2.planTier ?? "none",
        quotaTotal: u2.quotaTotal ?? 0,
        quotaUsed: u2.quotaUsed ?? 0,
        extraImages: u2.extraImages ?? 0,
      }, units, isCarousel ? "الكاروسيل" : "العملية", isMulti, (await getFreeConfig()).effectiveLimit);
      if (!e.allowed) throw new TRPCError({ code: "FORBIDDEN", message: e.message });

      // مكافحة استغلال الرصيد المجاني (نفس منطق generate).
      const clientIp = extractClientIp(ctx.req as never);
      const fingerprint = (input.fingerprint ?? "").trim();
      if (e.isFree) {
        const abuse = await evaluateFreeAbuse({ userId: ctx.user.id, fingerprint, ip: clientIp });
        if (abuse.blocked) {
          throw new TRPCError({
            code: "FORBIDDEN",
            message:
              "تعذّر منح التجربة المجانية لهذا الحساب. يبدو أنّه تمّ استخدام التجربة المجانية من قبل. يمكنك المتابعة بتعبئة رصيد أو الاشتراك بباقة.",
          });
        }
      }

      // سجل جديد pending بنفس وصفة الأصل (idea/type/mode/platform/prompt محفوظة حرفياً).
      const saved = await createContent({
        userId: ctx.user.id,
        businessId: src.businessId ?? biz.id,
        idea: src.idea,
        type: src.type,
        mode: src.mode,
        platform: src.platform,
        prompt: src.prompt,
        result: null,
        status: "pending",
      });

      // محاسبة فورية (قبل الإرسال) مطابقة لـ generate.
      const chargeUnits = e.units ?? 1;
      if (e.isFree) {
        for (let i = 0; i < chargeUnits; i++) await incrementFreeUsed(ctx.user.id);
        try {
          await recordFreeGrantSignal(ctx.user.id, fingerprint, clientIp);
        } catch (err) {
          console.warn("recordFreeGrantSignal failed (non-fatal):", err);
        }
      } else if (e.useQuota) {
        for (let i = 0; i < chargeUnits; i++) await consumeQuota(ctx.user.id);
      } else if (e.willCharge && e.willCharge > 0) {
        await chargeCredit(
          ctx.user.id,
          e.willCharge,
          saved.id,
          isCarousel ? "إعادة توليد كاروسيل (3 شرائح)" : "إعادة توليد تصميم",
        );
      }

      // تسجيل ما خُصِم فعلاً على السجل الجديد — للاسترداد الآلي عند الفشل النهائي.
      try {
        const chargeKind = e.isFree ? "free" : e.useQuota ? "quota" : (e.willCharge && e.willCharge > 0) ? "credit" : "none";
        await setContentCharge(saved.id, chargeKind, e.willCharge ?? 0, chargeUnits);
      } catch (err) {
        console.error(`[regenerate] تعذّر تسجيل الخصم (id=${saved.id}):`, err);
      }

      try {
        // إعادة بناء الصور المرجعية: صورة منتج الأصل (إن وُجدت داخل refs الشريحة الأولى) + الشعار.
        const logoPublic = await toPublicImageUrl(biz.logoUrl);

        if (isMulti) {
          // إعادة استخدام نفس خطة الشرائح المخزّنة حرفياً (نفس البرومبتات/الأدوار/المراجع).
          const srcSlides = parseCarouselSlides(src.carouselSlides);
          if (srcSlides.length === 0) {
            throw new Error("خطة الشرائح غير متاحة لإعادة التوليد");
          }
          // إعادة ضبط كل الشرائح إلى pending وتصفير معرّفات الطلب السابقة.
          const slides: CarouselSlide[] = srcSlides.map((s) => ({
            ...s,
            status: "pending" as const,
            falRequestId: null,
            falModel: null,
            url: null,
            key: null,
            submittedAt: undefined,
            retries: undefined,
          }));

          // الوحدة الأولى تأخذ صورها المرجعية الأصلية (منتج+شعار) إن خُزّنت، وإلا الشعار وحده.
          const firstRefsRaw = (srcSlides[0]?.refImageUrls && srcSlides[0]!.refImageUrls!.length > 0)
            ? srcSlides[0]!.refImageUrls!
            : (biz.logoUrl ? [biz.logoUrl] : []);
          const firstRefs = (await Promise.all(firstRefsRaw.map((r) => toPublicImageUrl(r))))
            .filter((u): u is string => typeof u === "string" && u.length > 0);

          const first = await submitFalImage({
            prompt: slides[0].prompt,
            imageUrls: firstRefs.length > 0 ? firstRefs : undefined,
            imageSize: imageSizeForPlatform(src.platform),
            quality: "high",
          });
          slides[0].falRequestId = first.requestId;
          slides[0].falModel = first.model;
          slides[0].submittedAt = Date.now();

          await setCarouselMeta(ctx.user.id, saved.id, units, slides);
          await setContentFalRequest(ctx.user.id, saved.id, first.requestId, first.model);

          return {
            ...saved,
            falRequestId: first.requestId,
            falModel: first.model,
            status: "pending" as const,
            charged: e.willCharge ?? 0,
            slideCount: units,
          };
        }

        // الأنواع المفردة: إعادة إرسال نفس البرومبت المخزّن + المراجع (منتج الأصل إن خُزّن، ثم الشعار).
        const productPublic = await toPublicImageUrl(src.businessId ? biz.productImageUrl : null);
        const imageUrls = [productPublic, logoPublic].filter(
          (u): u is string => typeof u === "string" && u.length > 0,
        );
        const { requestId, model } = await submitFalImage({
          prompt: src.prompt,
          imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
          imageSize: imageSizeForPlatform(src.platform),
          quality: "high",
        });
        await setContentFalRequest(ctx.user.id, saved.id, requestId, model);

        return {
          ...saved,
          falRequestId: requestId,
          falModel: model,
          status: "pending" as const,
          charged: e.willCharge ?? 0,
        };
      } catch (err) {
        await updateContentImage(ctx.user.id, saved.id, {
          resultImageUrl: null,
          resultImageKey: null,
          status: "failed",
          errorMessage: err instanceof Error ? err.message : "تعذّر إرسال طلب إعادة التوليد",
        });
        try {
          if (e.isFree) {
            for (let i = 0; i < chargeUnits; i++) await decrementFreeUsed(ctx.user.id);
          } else if (e.useQuota) {
            for (let i = 0; i < chargeUnits; i++) await refundQuota(ctx.user.id);
          } else if (e.willCharge && e.willCharge > 0) {
            await refundCredit(ctx.user.id, e.willCharge, saved.id, "استرداد إعادة توليد فاشلة");
          }
          // علامة منع الازدواج: حتى لا يُسترد آلياً مرّة أخرى لاحقاً.
          try { await markContentRefunded(saved.id); } catch { /* ignore */ }
        } catch (refundErr) {
          console.error("[regenerate] تعذّر الاسترداد بعد فشل الإرسال:", refundErr);
        }
        console.error("[regenerate] فشل إعادة الإرسال:", err);
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "تعذّر إعادة التوليد، حاول مجدداً." });
      }
    }),
});
