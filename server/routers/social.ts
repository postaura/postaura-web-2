import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, publicProcedure, router } from "../_core/trpc";
import {
  getUserByOpenId,
  getUserById,
  listSocialConnections,
  upsertSocialConnection,
  removeSocialConnection,
  setNotifyOnComplete,
  isMonthlySubscriber,
  getContent,
  createScheduledPost,
  listScheduledPosts,
  getBusinessByUser,
  setBusinessZernioProfile,
  updateScheduledPostStatus,
  getScheduledPostById,
  collectPostMediaUrls,
} from "../db";
import {
  getImageSizeFromGenerationPlatform,
  isPlatformCompatible,
  isPostFormatCompatible,
} from "@shared/platformCompat";
import {
  isZernioConfigured,
  ensureProfile,
  setProfileAsDefault,
  getConnectAuthUrl,
  completePendingOAuth,
  listAccounts as zernioListAccounts,
  createPost as zernioCreatePost,
  accountDisplayName,
  ensureWebhook,
  ZERNIO_PLATFORM_REVERSE,
  ZernioError,
  listFacebookPages,
  selectFacebookPage,
  listSnapchatProfiles,
  selectSnapchatProfile,
  type DesignerPlatform,
  type FacebookPage,
  type SnapchatPublicProfile,
} from "../_core/zernio";
import { dispatchPostToZernio } from "../_core/socialDispatch";
import { ENV } from "../_core/env";
import { signConnectState, verifyConnectState } from "../_core/connectState";

// المنصات المدعومة (تظهر للجميع كواجهة). الربط الفعلي عبر Zernio.
export const SUPPORTED_PLATFORMS = [
  "instagram",
  "tiktok",
  "twitter",
  "facebook",
  "snapchat",
  "linkedin",
] as const;

const PLATFORM_ENUM = z.enum(SUPPORTED_PLATFORMS);

/**
 * هل يحق للمستخدم ربط/نشر/جدولة وسائل التواصل؟
 * حصري لمشتركي الباقة الشهرية/السنوية النشطة (نوع حساب موحّد — أُلغي التفريق).
 * تظهر الواجهة للجميع لكن الفعل يتطلب اشتراكاً نشطاً.
 */
function canConnect(user: { planTier?: string | null } | undefined): boolean {
  return isMonthlySubscriber(user);
}

export const socialRouter = router({
  // قائمة المنصات مع حالة الربط + أهلية المستخدم للربط/النشر
  list: protectedProcedure.query(async ({ ctx }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    // الربط مستقل لكل علامة: نعرض ربط العلامة النشطة فقط.
    const activeBrand = await getBusinessByUser(ctx.user.id);
    const connections = await listSocialConnections(ctx.user.id, activeBrand?.id ?? null);
    const byPlatform = new Map(connections.map((c) => [c.platform, c]));
    const eligible = canConnect(user);
    return {
      eligible,
      configured: isZernioConfigured(),
      notifyOnComplete: !!user?.notifyOnComplete,
      platforms: SUPPORTED_PLATFORMS.map((platform) => {
        const conn = byPlatform.get(platform);
        // الطبقة 2 (شبكة أمان): أي ربط عالق على pending لم يكتمل خلال دقيقتين
        // نعتبره غير مربوط في العرض — فلا تظهر «قيد الربط» للأبد ويعود زر «اضغط للربط».
        const STALE_PENDING_MS = 2 * 60 * 1000;
        let effectiveStatus = conn?.status ?? null;
        if (
          conn &&
          conn.status === "pending" &&
          !conn.zernioAccountId &&
          conn.updatedAt &&
          Date.now() - new Date(conn.updatedAt).getTime() > STALE_PENDING_MS
        ) {
          effectiveStatus = null;
        }
        return {
          platform,
          status: effectiveStatus,
          accountName: effectiveStatus ? (conn?.accountName ?? null) : null,
          connected: effectiveStatus === "connected",
        };
      }),
    };
  }),

  /**
   * بدء ربط منصة عبر Zernio — يتطلب اشتراكاً نشطاً.
   * يضمن وجود Profile للعلامة في Zernio، ثم يعيد رابط OAuth ليفتحه العميل.
   * بعد التصريح يعود إلى callbackUrl في موقعنا ثم نستدعي syncAccounts.
   */
  connect: protectedProcedure
    .input(z.object({ platform: PLATFORM_ENUM, origin: z.string().url() }))
    .mutation(async ({ ctx, input }) => {
      const user = await getUserByOpenId(ctx.user.openId);
      if (!canConnect(user)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "ربط المنصات متاح لمشتركي الباقة الشهرية. اشترك أولاً لتفعيل النشر التلقائي.",
        });
      }
      if (!isZernioConfigured()) {
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "خدمة النشر غير مهيّأة حالياً. يرجى المحاولة لاحقاً.",
        });
      }
      const activeBrand = await getBusinessByUser(ctx.user.id);
      if (!activeBrand) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "أنشئ علامتك التجارية أولاً قبل ربط الحسابات.",
        });
      }
      // ضمان وجود Profile في Zernio لهذه العلامة (أخطاء API تُرمى للمستدعي)
      let profileId: string;
      try {
        const result = await ensureProfile({
          existingProfileId: activeBrand.zernioProfileId,
          name: activeBrand.name || `brand-${activeBrand.id}`,
        });
        profileId = result.profileId;
        if (result.replaced || profileId !== activeBrand.zernioProfileId) {
          // profile جديد (أو استُبدل) — نُحدِّث الـ DB ونُلغي الروابط القديمة
          await setBusinessZernioProfile(ctx.user.id, activeBrand.id, profileId);
          if (result.replaced && activeBrand.zernioProfileId) {
            // الروابط القديمة أصبحت عديمة الجدوى — نُعلّمها بـ error ليُعيد المستخدم الربط
            console.error(
              `[social.connect] Profile replaced for brand ${activeBrand.id}: ` +
              `${activeBrand.zernioProfileId} → ${profileId}. Old connections marked as error.`,
            );
          }
        }
      } catch (e) {
        const msg = e instanceof ZernioError ? e.message : "تعذّر تهيئة ملف النشر";
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: msg });
      }
      // اضبط هذا الملف كـ default في Zernio قبل OAuth — يمنع إسناد الحساب لملف آخر
      await setProfileAsDefault(profileId);
      // سجّل الربط بحالة pending حتى تكتمل المزامنة
      await upsertSocialConnection(ctx.user.id, input.platform, {
        status: "pending",
        businessId: activeBrand.id,
        laterProfileId: profileId,
      });
      // رابط العودة: نُفضّل ENV.appUrl (ثابت في production) على input.origin (قد يكون localhost)
      const originBase = (ENV.appUrl || input.origin).replace(/\/$/, "");
      // رمز ربط موقّع قصير العمر — يسمح بإكمال الربط على Safari دون الاعتماد على كوكي الجلسة
      // (يحجبها Safari ITP عند العودة العابرة للنطاق من المنصة).
      const connectState = await signConnectState({
        uid: ctx.user.id,
        bid: activeBrand.id,
        plat: input.platform,
      });
      const callbackUrl =
        `${originBase}/app/social?oauth=1&platform=${input.platform}` +
        `&cs=${encodeURIComponent(connectState)}`;
      // نجلب رابط OAuth الحقيقي من Zernio (لا نبنيه محلياً).
      let authUrl: string;
      try {
        authUrl = await getConnectAuthUrl({
          platform: input.platform as DesignerPlatform,
          profileId,
          callbackUrl,
        });
      } catch (e) {
        const msg = e instanceof ZernioError ? e.message : "تعذّر بدء ربط الحساب";
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: msg });
      }
      return { success: true as const, authUrl, status: "pending" as const };
    }),

  /**
   * إتمام OAuth headless — يُستدعى بعد عودة المستخدم من المنصة.
   * يدعم:
   * - Instagram/TikTok/Twitter/LinkedIn: token مباشر → handle-oauth-callback
   * - Facebook: يُعيد needs_page_selection + قائمة الصفحات
   * - Snapchat: يُعيد needs_profile_selection + قائمة Public Profiles
   */
  completeOAuth: protectedProcedure
    .input(z.object({
      token: z.string(),
      platform: PLATFORM_ENUM,
      connectToken: z.string().optional(),
      userProfile: z.unknown().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      if (!isZernioConfigured()) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: "خدمة النشر غير مهيّأة." });
      }
      const activeBrand = await getBusinessByUser(ctx.user.id);
      if (!activeBrand?.zernioProfileId) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "علامتك التجارية غير مهيّأة بعد." });
      }
      const profileId = activeBrand.zernioProfileId;
      // اضبط الملف كـ default قبل معالجة الـ callback (يمنع إسناد الحساب لملف خاطئ)
      await setProfileAsDefault(profileId);

      // Facebook: يحتاج اختيار صفحة أولاً
      if (input.platform === "facebook") {
        let pages: FacebookPage[] = [];
        try {
          pages = await listFacebookPages({
            profileId,
            tempToken: input.token,
            connectToken: input.connectToken,
          });
        } catch (e) {
          console.warn("[social.completeOAuth/facebook] listFacebookPages failed:", e instanceof Error ? e.message : e);
        }
        if (pages.length > 0) {
          return {
            success: true as const,
            status: "needs_page_selection" as const,
            pages,
            connectToken: input.connectToken,
          };
        }
        // إن لم تأتِ صفحات — نُكمل مباشرة (بعض الحسابات الشخصية لا تحتاج اختياراً)
      }

      // Snapchat: يحتاج اختيار Public Profile
      if (input.platform === "snapchat") {
        let profiles: SnapchatPublicProfile[] = [];
        try {
          profiles = await listSnapchatProfiles({
            profileId,
            tempToken: input.token,
            connectToken: input.connectToken,
          });
        } catch (e) {
          console.warn("[social.completeOAuth/snapchat] listSnapchatProfiles failed:", e instanceof Error ? e.message : e);
        }
        if (profiles.length > 0) {
          return {
            success: true as const,
            status: "needs_profile_selection" as const,
            profiles,
            connectToken: input.connectToken,
          };
        }
      }

      // المسار العام: handle-oauth-callback
      let directConnected = false;
      try {
        const result = await completePendingOAuth({
          pendingDataToken: input.token,
          profileId,
        });
        if (result.accountId || result.account) {
          const acc = result.account;
          await upsertSocialConnection(ctx.user.id, input.platform as DesignerPlatform, {
            status: "connected",
            businessId: activeBrand.id,
            accountName: acc ? accountDisplayName(acc) : undefined,
            laterProfileId: profileId,
            zernioAccountId: result.accountId ?? acc?._id,
          });
          directConnected = true;
        }
      } catch (e) {
        console.warn("[social.completeOAuth] handle-oauth-callback failed, falling back to listAccounts:", e instanceof Error ? e.message : e);
      }

      // مزامنة شاملة — للتحقق حتى لو نجح المسار المباشر
      let syncedCount = 0;
      try {
        const accounts = await zernioListAccounts(profileId);
        for (const acc of accounts) {
          const platform = ZERNIO_PLATFORM_REVERSE[acc.platform];
          if (!platform || !SUPPORTED_PLATFORMS.includes(platform)) continue;
          await upsertSocialConnection(ctx.user.id, platform, {
            status: "connected",
            businessId: activeBrand.id,
            accountName: accountDisplayName(acc),
            laterProfileId: profileId,
            zernioAccountId: acc._id,
          });
          if (platform === input.platform) syncedCount++;
        }
      } catch (e) {
        console.warn("[social.completeOAuth] listAccounts fallback failed:", e instanceof Error ? e.message : e);
      }

      // إن لم يُربط الحساب المستهدف بأي طريقة — أخبر العميل بوضوح
      if (!directConnected && syncedCount === 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "لم يُكتشف حساب مربوط. تأكد من إتمام التصريح وحاول مجدداً.",
        });
      }

      return { success: true as const, status: "connected" as const };
    }),

  /**
   * إتمام OAuth عام (Safari-safe) — يعتمد على رمز الربط الموقّع (cs) بدل كوكي الجلسة.
   * يُستخدم عند العودة العابرة للنطاق حيث يحجب Safari ITP كوكي الجلسة.
   * يستخرج المستخدم/العلامة من الرمز الموقّع، ويطابق نفس منطق completeOAuth.
   */
  completeOAuthPublic: publicProcedure
    .input(z.object({
      cs: z.string(),
      token: z.string().optional(),
      platform: PLATFORM_ENUM,
      connectToken: z.string().optional(),
    }))
    .mutation(async ({ input }) => {
      const state = await verifyConnectState(input.cs);
      if (!state || state.plat !== input.platform) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "رمز الربط غير صالح أو منتهي. أعد المحاولة." });
      }
      if (!isZernioConfigured()) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: "خدمة النشر غير مهيّأة." });
      }
      const user = await getUserById(state.uid);
      if (!user) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "المستخدم غير موجود." });
      }
      const activeBrand = await getBusinessByUser(user.id);
      if (!activeBrand?.zernioProfileId || activeBrand.id !== state.bid) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "علامتك التجارية غير مهيّأة بعد." });
      }
      const profileId = activeBrand.zernioProfileId;
      await setProfileAsDefault(profileId);

      // Facebook: يحتاج اختيار صفحة أولاً (فقط عند توفّر token)
      if (input.platform === "facebook" && input.token) {
        let pages: FacebookPage[] = [];
        try {
          pages = await listFacebookPages({ profileId, tempToken: input.token, connectToken: input.connectToken });
        } catch (e) {
          console.warn("[social.completeOAuthPublic/facebook] listFacebookPages failed:", e instanceof Error ? e.message : e);
        }
        if (pages.length > 0) {
          return { success: true as const, status: "needs_page_selection" as const, pages, connectToken: input.connectToken };
        }
      }

      // Snapchat: يحتاج اختيار Public Profile (فقط عند توفّر token)
      if (input.platform === "snapchat" && input.token) {
        let profiles: SnapchatPublicProfile[] = [];
        try {
          profiles = await listSnapchatProfiles({ profileId, tempToken: input.token, connectToken: input.connectToken });
        } catch (e) {
          console.warn("[social.completeOAuthPublic/snapchat] listSnapchatProfiles failed:", e instanceof Error ? e.message : e);
        }
        if (profiles.length > 0) {
          return { success: true as const, status: "needs_profile_selection" as const, profiles, connectToken: input.connectToken };
        }
      }

      // المسار العام: handle-oauth-callback (فقط عند توفّر token من الرابط)
      let directConnected = false;
      if (input.token) {
        try {
          const result = await completePendingOAuth({ pendingDataToken: input.token, profileId });
          if (result.accountId || result.account) {
            const acc = result.account;
            await upsertSocialConnection(user.id, input.platform as DesignerPlatform, {
              status: "connected",
              businessId: activeBrand.id,
              accountName: acc ? accountDisplayName(acc) : undefined,
              laterProfileId: profileId,
              zernioAccountId: result.accountId ?? acc?._id,
            });
            directConnected = true;
          }
        } catch (e) {
          console.warn("[social.completeOAuthPublic] handle-oauth-callback failed, falling back to listAccounts:", e instanceof Error ? e.message : e);
        }
      }

      // مزامنة شاملة من Zernio — مصدر الحقيقة (وضع headless لا يعيد token).
      // نعيد المحاولة عدة مرّات لأن الحساب قد يستغرق ثوانٍ ليظهر بعد العودة.
      let syncedCount = 0;
      const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
      for (let attempt = 0; attempt < 4 && syncedCount === 0; attempt++) {
        if (attempt > 0) await sleep(1500);
        try {
          const accounts = await zernioListAccounts(profileId);
          for (const acc of accounts) {
            const platform = ZERNIO_PLATFORM_REVERSE[acc.platform];
            if (!platform || !SUPPORTED_PLATFORMS.includes(platform)) continue;
            await upsertSocialConnection(user.id, platform, {
              status: "connected",
              businessId: activeBrand.id,
              accountName: accountDisplayName(acc),
              laterProfileId: profileId,
              zernioAccountId: acc._id,
            });
            if (platform === input.platform) syncedCount++;
          }
        } catch (e) {
          console.warn("[social.completeOAuthPublic] listAccounts fallback failed:", e instanceof Error ? e.message : e);
        }
      }

      if (!directConnected && syncedCount === 0) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "لم يُكتشف حساب مربوط. تأكد من إتمام التصريح وحاول مجدداً." });
      }

      return { success: true as const, status: "connected" as const };
    }),

  /**
   * إتمام ربط Facebook بعد اختيار الصفحة (المرحلة الثانية).
   */
  completeFacebookPage: protectedProcedure
    .input(z.object({
      pageId: z.string(),
      tempToken: z.string(),
      connectToken: z.string().optional(),
      userProfile: z.unknown().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      if (!isZernioConfigured()) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: "خدمة النشر غير مهيّأة." });
      }
      const activeBrand = await getBusinessByUser(ctx.user.id);
      if (!activeBrand?.zernioProfileId) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "علامتك التجارية غير مهيّأة بعد." });
      }
      const profileId = activeBrand.zernioProfileId;
      await setProfileAsDefault(profileId);
      const result = await selectFacebookPage({
        profileId,
        pageId: input.pageId,
        tempToken: input.tempToken,
        connectToken: input.connectToken,
        userProfile: input.userProfile,
      });
      if (!result.accountId && !result.account) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "لم يُعد Zernio معرّف الحساب بعد اختيار الصفحة." });
      }
      const acc = result.account;
      await upsertSocialConnection(ctx.user.id, "facebook", {
        status: "connected",
        businessId: activeBrand.id,
        accountName: acc ? accountDisplayName(acc) : undefined,
        laterProfileId: profileId,
        zernioAccountId: result.accountId ?? acc?._id,
      });
      return { success: true as const, status: "connected" as const };
    }),

  /**
   * إتمام ربط Snapchat بعد اختيار الـ Public Profile (المرحلة الثانية).
   */
  completeSnapchatProfile: protectedProcedure
    .input(z.object({
      selectedProfile: z.object({ id: z.string(), name: z.string().optional(), username: z.string().optional() }),
      tempToken: z.string(),
      connectToken: z.string().optional(),
      userProfile: z.unknown().optional(),
      refreshToken: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      if (!isZernioConfigured()) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: "خدمة النشر غير مهيّأة." });
      }
      const activeBrand = await getBusinessByUser(ctx.user.id);
      if (!activeBrand?.zernioProfileId) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "علامتك التجارية غير مهيّأة بعد." });
      }
      const profileId = activeBrand.zernioProfileId;
      await setProfileAsDefault(profileId);
      const result = await selectSnapchatProfile({
        profileId,
        selectedPublicProfile: input.selectedProfile,
        tempToken: input.tempToken,
        connectToken: input.connectToken,
        userProfile: input.userProfile,
        refreshToken: input.refreshToken,
      });
      if (!result.accountId && !result.account) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "لم يُعد Zernio معرّف الحساب بعد اختيار البروفايل." });
      }
      const acc = result.account;
      await upsertSocialConnection(ctx.user.id, "snapchat", {
        status: "connected",
        businessId: activeBrand.id,
        accountName: acc ? accountDisplayName(acc) : undefined,
        laterProfileId: profileId,
        zernioAccountId: result.accountId ?? acc?._id,
      });
      return { success: true as const, status: "connected" as const };
    }),

  /**
   * مزامنة الحسابات المربوطة من Zernio بعد عودة العميل من تدفّق OAuth.
   * نجلب حسابات Profile الخاصة بالعلامة ونحدّث socialConnections بمعرّف الحساب واسمه.
   */
  syncAccounts: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    if (!canConnect(user)) {
      throw new TRPCError({ code: "FORBIDDEN", message: "هذه الميزة لمشتركي الباقة." });
    }
    if (!isZernioConfigured()) {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "خدمة النشر غير مهيّأة." });
    }
    const activeBrand = await getBusinessByUser(ctx.user.id);
    if (!activeBrand?.zernioProfileId) {
      return { success: true as const, synced: 0 };
    }
    let accounts;
    try {
      accounts = await zernioListAccounts(activeBrand.zernioProfileId);
    } catch (e) {
      const msg = e instanceof ZernioError ? e.message : "تعذّر جلب الحسابات";
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: msg });
    }
    let synced = 0;
    for (const acc of accounts) {
      const platform = ZERNIO_PLATFORM_REVERSE[acc.platform];
      if (!platform || !SUPPORTED_PLATFORMS.includes(platform)) continue;
      await upsertSocialConnection(ctx.user.id, platform, {
        status: "connected",
        businessId: activeBrand.id,
        accountName: accountDisplayName(acc),
        laterProfileId: activeBrand.zernioProfileId,
        zernioAccountId: acc._id,
      });
      synced += 1;
    }
    return { success: true as const, synced };
  }),

  // فك ربط منصة (محلياً في المصمم؛ لا يحذف الحساب من Zernio)
  disconnect: protectedProcedure
    .input(z.object({ platform: PLATFORM_ENUM }))
    .mutation(async ({ ctx, input }) => {
      const activeBrand = await getBusinessByUser(ctx.user.id);
      await removeSocialConnection(ctx.user.id, input.platform, activeBrand?.id ?? null);
      return { success: true } as const;
    }),
  /**
   * إلغاء ربط لم يكتمل (الطبقة 1): تستدعيه الواجهة عند فشل/إلغاء OAuth.
   * يحذف السجل فقط إن كان لا يزال pending وبلا حساب Zernio فعلي —
   * فلا تظهر «قيد الربط» ويعود زر «اضغط للربط» فوراً. لا يمسّ الروابط المكتملة.
   */
  cancelConnect: protectedProcedure
    .input(z.object({ platform: PLATFORM_ENUM }))
    .mutation(async ({ ctx, input }) => {
      const activeBrand = await getBusinessByUser(ctx.user.id);
      const connections = await listSocialConnections(ctx.user.id, activeBrand?.id ?? null);
      const conn = connections.find((c) => c.platform === input.platform);
      if (conn && conn.status === "pending" && !conn.zernioAccountId) {
        await removeSocialConnection(ctx.user.id, input.platform, activeBrand?.id ?? null);
        return { success: true, cleaned: true } as const;
      }
      return { success: true, cleaned: false } as const;
    }),

  // ضبط تفضيل إشعار اكتمال التوليد
  setNotify: protectedProcedure
    .input(z.object({ enabled: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      await setNotifyOnComplete(ctx.user.id, input.enabled);
      return { success: true, enabled: input.enabled } as const;
    }),

  /**
   * نشر الآن / جدولة صورة مولّدة إلى وسائل التواصل عبر Zernio.
   * حصري للمشتركين. يحفظ caption + المنصات + وقت النشر، ثم:
   * - النشر الفوري: يُدفع مباشرةً إلى Zernio الآن (publishNow).
   * - الجدولة: يُرسل إلى Zernio بوقت scheduledFor.
   * عند تعذّر الدفع الفوري لا نفشل الطلب — يبقى queued ويلتقطه Heartbeat.
   */
  publish: protectedProcedure
    .input(
      z.object({
        contentId: z.number().int(),
        caption: z.string().max(2200).optional().nullable(),
        platforms: z.array(PLATFORM_ENUM).min(1),
        postFormats: z
          .record(z.string(), z.array(z.string()))
          .optional()
          .nullable(),
        postType: z.enum(["now", "scheduled"]),
        scheduledAt: z.number().int().optional().nullable(), // Unix ms
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const user = await getUserByOpenId(ctx.user.openId);
      if (!canConnect(user)) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "النشر والجدولة متاحان لمشتركي الباقة الشهرية فقط. يجب الاشتراك لاستخدام هذين الخيارين.",
        });
      }
      // التأكد من ملكية الصورة
      const content = await getContent(ctx.user.id, input.contentId);
      if (!content) {
        throw new TRPCError({ code: "NOT_FOUND", message: "التصميم غير موجود" });
      }
      if (!content.resultImageUrl) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "لم تكتمل صورة هذا التصميم بعد." });
      }
      if (input.postType === "scheduled") {
        if (!input.scheduledAt) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "يرجى تحديد وقت الجدولة" });
        }
        if (input.scheduledAt <= Date.now()) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "وقت الجدولة يجب أن يكون في المستقبل." });
        }
      }
      // Snapchat غير مدعوم للنشر حالياً
      if (input.platforms.includes("snapchat")) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "النشر على Snapchat قيد التطوير وسيكون متاحاً قريباً." });
      }
      // حماية التوافق: رفض أي منصة نشر لا تناسب قياس الصورة المولّدة.
      const imageSize = getImageSizeFromGenerationPlatform(content.platform);
      const incompatible = input.platforms.filter(
        (p) => !isPlatformCompatible(p, imageSize),
      );
      if (incompatible.length > 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `قياس الصورة غير متوافق مع هذه المنصات: ${incompatible.join(", ")}. ولّد بالقياس المناسب للنشر عليها.`,
        });
      }

      // حماية شكل النشر: رفض أي شكل (ستوري/منشور/كاروسيل) لا يناسب قياس الصورة المولّدة.
      // ملاحظة: نمرّر اسم المنصة (plat) لتطبيق التجاوزات الخاصة، مثل أن منشور تيك توك
      // (Photo Mode) قياسه 9:16 وليس 4:5، خلافاً لمنشور انستقرام.
      if (input.postFormats) {
        const badFormatPlatforms: string[] = [];
        for (const [plat, fmts] of Object.entries(input.postFormats)) {
          for (const f of fmts) {
            if (!isPostFormatCompatible(f as never, imageSize, plat)) {
              badFormatPlatforms.push(`${plat}:${f}`);
            }
          }
        }
        if (badFormatPlatforms.length > 0) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: `شكل النشر لا يناسب قياس الصورة: ${badFormatPlatforms.join(", ")}. لكل منصة قياسها: ستوري/ريلز = 9:16، منشور انستقرام = 4:5، ومنشور تيك توك = 9:16 أو 4:5. ولّد بالقياس المناسب أو اختر شكلاً يطابق قياس التصميم.`,
          });
        }
      }
      // حماية حدّ النص (caption) لتيك توك في القياسين 9:16 و4:5:
      // تيك توك يستخدم النص كعنوان شرائح ويحدّه بـ 90 حرفاً بصرف النظر عن القياس.
      const TIKTOK_CAPTION_MAX = 90;
      const isTiktokPost =
        input.platforms.includes("tiktok") &&
        (imageSize === "portrait_16_9" || imageSize === "portrait_4_5");
      if (
        isTiktokPost &&
        input.caption &&
        input.caption.length > TIKTOK_CAPTION_MAX
      ) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `لا يمكن النشر: النص يتجاوز ${TIKTOK_CAPTION_MAX} حرفاً. منشور تيك توك يسمح بـ ${TIKTOK_CAPTION_MAX} حرفاً كحد أقصى للنص. النص الحالي ${input.caption.length} حرفاً — اختصره للنشر.`,
        });
      }

      // التأكد أن المنصات المطلوبة مربوطة فعلاً (لها حساب في Zernio)
      const activeBrand = await getBusinessByUser(ctx.user.id);
      const connections = await listSocialConnections(ctx.user.id, activeBrand?.id ?? null);
      const connectedMap = new Map(
        connections
          .filter((c) => c.status === "connected" && c.zernioAccountId)
          .map((c) => [c.platform, c.zernioAccountId as string]),
      );
      const unconnected = input.platforms.filter((p) => !connectedMap.has(p));
      if (unconnected.length > 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `اربط هذه المنصات أولاً قبل النشر: ${unconnected.join(", ")}.`,
        });
      }

      // جمع كل صور المنشور بالترتيب (كاروسيل/ترويجي = كل الشرائح؛ غيرها = صورة واحدة).
      const mediaUrls = collectPostMediaUrls({
        type: content.type,
        resultImageUrl: content.resultImageUrl,
        carouselSlides: content.carouselSlides,
      });

      const post = await createScheduledPost(ctx.user.id, {
        businessId: activeBrand?.id ?? null,
        contentId: input.contentId,
        caption: input.caption ?? null,
        imageUrl: content.resultImageUrl ?? null,
        mediaUrls: mediaUrls.length > 0 ? JSON.stringify(mediaUrls) : null,
        platforms: JSON.stringify(input.platforms),
        postFormats: input.postFormats ? JSON.stringify(input.postFormats) : null,
        postType: input.postType,
        scheduledAt: input.postType === "scheduled" && input.scheduledAt ? new Date(input.scheduledAt) : null,
        status: "queued",
      });

      // محاولة الدفع الفوري إلى Zernio (للنشر الآن والجدولة معاً نرسل للـAPI الآن).
      // الفرق: الجدولة تمرّر scheduledFor فيحتفظ Zernio بها لموعدها.
      let dispatched = false;
      let dispatchError: string | null = null;
      if (post?.id) {
        try {
          await dispatchPostToZernio(post.id);
          dispatched = true;
        } catch (e) {
          dispatchError = e instanceof Error ? e.message : String(e);
          // لا نفشل الطلب: يبقى queued ليلتقطه Heartbeat لاحقاً.
        }
      }

      return {
        success: true,
        postId: post?.id,
        dispatched,
        message: dispatched
          ? input.postType === "now"
            ? "تم نشر المنشور بنجاح عبر حساباتك المربوطة."
            : "تمت جدولة المنشور بنجاح. سيُنشر تلقائياً في الوقت المحدد."
          : "تم استلام طلبك وهو في قائمة الإرسال. سيُعالَج خلال لحظات.",
        dispatchError: dispatched ? undefined : dispatchError ?? undefined,
      };
    }),

  /**
   * تسجيل/تحديث webhook لدى Zernio ليشير إلى موقعنا (idempotent).
   * يُستدعى من الواجهة (يمرّر origin) عند فتح صفحة المنشورات أو الربط.
   * فشل التسجيل لا يكسر التجربة — المزامنة عند فتح الصفحة تبقى احتياطاً.
   */
  registerWebhook: protectedProcedure
    .input(z.object({ origin: z.string().url() }))
    .mutation(async ({ ctx, input }) => {
      const user = await getUserByOpenId(ctx.user.openId);
      if (!canConnect(user)) {
        return { success: false as const, reason: "not_eligible" as const };
      }
      if (!isZernioConfigured() || !ENV.zernioWebhookSecret) {
        return { success: false as const, reason: "not_configured" as const };
      }
      try {
        await ensureWebhook({
          url: `${input.origin}/api/webhooks/zernio`,
          secret: ENV.zernioWebhookSecret,
        });
        return { success: true as const };
      } catch (e) {
        const msg = e instanceof ZernioError ? e.message : String(e);
        return { success: false as const, reason: "error" as const, message: msg };
      }
    }),

  // قائمة المنشورات المجدولة/المنشورة للمستخدم (للعلامة النشطة، اختيارياً مفلترة بتصميم محدّد)
  listPosts: protectedProcedure
    .input(z.object({ contentId: z.number().int().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const activeBrand = await getBusinessByUser(ctx.user.id);
      const posts = await listScheduledPosts(ctx.user.id, activeBrand?.id ?? null);
      if (input?.contentId != null) {
        return posts.filter((p) => p.contentId === input.contentId);
      }
      return posts;
    }),

  /**
   * إعادة محاولة دفع منشور فاشل (أو عالق queued) إلى Zernio.
   * حصري للمشتركين. يعيد الحالة إلى queued ثم يحاول الدفع فوراً.
   */
  retryPost: protectedProcedure
    .input(z.object({ postId: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      const user = await getUserByOpenId(ctx.user.openId);
      if (!canConnect(user)) {
        throw new TRPCError({ code: "FORBIDDEN", message: "هذه الميزة لمشتركي الباقة." });
      }
      const post = await getScheduledPostById(input.postId, ctx.user.id);
      if (!post) {
        throw new TRPCError({ code: "NOT_FOUND", message: "المنشور غير موجود." });
      }
      if (post.status === "posted") {
        return { success: true as const, dispatched: true, message: "المنشور منشور بالفعل." };
      }
      // أعد الحالة إلى queued لتمكين القفل الذرّي من جديد، ثم ادفع.
      await updateScheduledPostStatus(input.postId, { status: "queued", errorMessage: null });
      let dispatched = false;
      let dispatchError: string | null = null;
      try {
        await dispatchPostToZernio(input.postId);
        dispatched = true;
      } catch (e) {
        dispatchError = e instanceof Error ? e.message : String(e);
      }
      return {
        success: true as const,
        dispatched,
        message: dispatched
          ? "تمت إعادة المحاولة بنجاح."
          : "تعذّرت إعادة المحاولة، وسيُعاد التقاط المنشور تلقائياً لاحقاً.",
        dispatchError: dispatched ? undefined : dispatchError ?? undefined,
      };
    }),
});

// إعادة تصدير للاستخدام في الاختبارات/Heartbeat
export { updateScheduledPostStatus };
