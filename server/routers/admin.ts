import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { adminProcedure, staffProcedure, router } from "../_core/trpc";
import { ENV } from "../_core/env";
import { topupCredit, refundCredit, setRecurringStatus, getUserById, getAllSettings, setSetting, getSetting, SETTING_DEFAULTS, listSuspiciousFreeGroups, clearCardToken, setAutoRenew } from "../db";
import { cancelRecurringPayment } from "../_core/myfatoorah";
import { chargeVendorNow } from "../_core/recurringMaintenance";
import { sendPushToAll } from "../_core/webpush";
import {
  logAdminAction,
  listAuditLog,
  getOverviewStats,
  getTimeseries,
  listUsers,
  getUserDetail,
  findUserByEmail,
  setUserRole,
  countAdmins,
  grantExtraImages,
  listPayments,
  listRecurring,
  listRecurringChargeLog,
  listGenerations,
  listFailedPosts,
  getContentById,
  markContentStatus,
  listGalleryItems,
  setGalleryVisibility,
  createCoupon,
  listCoupons,
  getCouponByCode,
  setCouponActive,
  getCouponRedemptions,
  recordBroadcast,
  listBroadcasts,
  listSocialConnections,
  listContactMessages,
  markContactRead,
  countUnreadContact,
  addTeamMemberByEmail,
  listPendingInvites,
  deletePendingInvite,
  deleteAllFailedContents,
  deleteUserCascade,
} from "../adminDb";

/**
 * راوتر لوحة التحكم الإدارية — كل الإجراءات محمية بـ adminProcedure (دور admin فقط).
 * الإجراءات الحسّاسة (منح رصيد / تعويض / كوبون / ترقية) تُسجَّل في admin_audit_log.
 */
export const adminRouter = router({
  // ===== وحدة 1: نظرة عامة =====
  overview: staffProcedure.query(async () => {
    const [stats, unreadContact] = await Promise.all([getOverviewStats(), countUnreadContact()]);
    return { ...stats, unreadContact };
  }),
  timeseries: staffProcedure
    .input(z.object({ days: z.number().int().min(7).max(60).default(14) }).optional())
    .query(async ({ input }) => getTimeseries(input?.days ?? 14)),

  // ===== وحدة 2: إدارة المستخدمين =====
  listUsers: staffProcedure
    .input(z.object({ search: z.string().optional(), limit: z.number().int().min(1).max(200).default(50), offset: z.number().int().min(0).default(0) }))
    .query(async ({ input }) => listUsers(input)),
  userDetail: staffProcedure
    .input(z.object({ userId: z.number().int() }))
    .query(async ({ input }) => {
      const detail = await getUserDetail(input.userId);
      if (!detail) throw new TRPCError({ code: "NOT_FOUND", message: "المستخدم غير موجود" });
      return detail;
    }),
  setRole: adminProcedure
    .input(z.object({ userId: z.number().int(), role: z.enum(["admin", "user", "mediator"]) }))
    .mutation(async ({ ctx, input }) => {
      if (input.userId === ctx.user.id && input.role === "user") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "لا يمكنك إزالة صلاحية الأدمن عن نفسك" });
      }
      // حوكمة: منع إزالة آخر أدمن في النظام
      if (input.role === "user") {
        const target = await getUserById(input.userId);
        if (target?.role === "admin") {
          const admins = await countAdmins();
          if (admins <= 1) {
            throw new TRPCError({ code: "BAD_REQUEST", message: "لا يمكن إزالة آخر أدمن في النظام" });
          }
        }
      }
      await setUserRole(input.userId, input.role);
      await logAdminAction({
        adminId: ctx.user.id, adminName: ctx.user.name,
        action: input.role === "admin" ? "promote_admin" : input.role === "mediator" ? "set_mediator" : "demote_admin",
        targetUserId: input.userId,
        detail: `تغيير الدور إلى ${input.role}`,
      });
      return { success: true } as const;
    }),

  // حذف حساب مستخدم نهائياً مع كل بياناته (admin فقط) — إجراء حسّاس غير قابل للتراجع.
  deleteUser: adminProcedure
    .input(z.object({ userId: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      // 1) لا يمكن للأدمن حذف حسابه.
      if (input.userId === ctx.user.id) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "لا يمكنك حذف حسابك الخاص" });
      }
      const target = await getUserById(input.userId);
      if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "المستخدم غير موجود" });
      // 2) لا يمكن حذف مالك الموقع.
      if (ENV.ownerOpenId && target.openId === ENV.ownerOpenId) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "لا يمكن حذف حساب مالك الموقع" });
      }
      // 3) لا يمكن حذف آخر أدمن في النظام.
      if (target.role === "admin") {
        const admins = await countAdmins();
        if (admins <= 1) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "لا يمكن حذف آخر أدمن في النظام" });
        }
      }
      // سجّل الإجراء قبل الحذف (لاستبقاء بيانات الهدف في السجل).
      await logAdminAction({
        adminId: ctx.user.id, adminName: ctx.user.name,
        action: "delete_user",
        targetUserId: input.userId,
        detail: `حذف حساب نهائي: ${target.name ?? "بلا اسم"} (${target.email ?? "بلا بريد"})`,
      });
      await deleteUserCascade(input.userId);
      return { success: true } as const;
    }),

  // ===== إضافة عضو فريق بالإيميل (admin فقط) =====
  addTeamMember: adminProcedure
    .input(z.object({ email: z.string().trim().email("بريد إلكتروني غير صالح").max(320), role: z.enum(["admin", "mediator"]) }))
    .mutation(async ({ ctx, input }) => {
      const result = await addTeamMemberByEmail({
        email: input.email,
        role: input.role,
        invitedBy: ctx.user.id,
        invitedByName: ctx.user.name,
      });
      await logAdminAction({
        adminId: ctx.user.id, adminName: ctx.user.name,
        action: result === "promoted" ? "add_team_promoted" : "add_team_invited",
        detail: `إضافة ${input.role === "admin" ? "أدمن" : "وسيط"} بالإيميل ${input.email} (${result === "promoted" ? "رُقّي حالاً" : "دعوة معلّقة"})`,
      });
      return { status: result } as const;
    }),
  pendingInvites: adminProcedure.query(async () => listPendingInvites()),
  cancelInvite: adminProcedure
    .input(z.object({ id: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      await deletePendingInvite(input.id);
      await logAdminAction({
        adminId: ctx.user.id, adminName: ctx.user.name, action: "cancel_team_invite",
        detail: `إلغاء دعوة فريق #${input.id}`,
      });
      return { success: true } as const;
    }),
  adjustQuota: staffProcedure
    .input(z.object({ userId: z.number().int(), count: z.number().int().min(1).max(10000) }))
    .mutation(async ({ ctx, input }) => {
      await grantExtraImages(input.userId, input.count);
      await logAdminAction({
        adminId: ctx.user.id, adminName: ctx.user.name, action: "adjust_quota",
        targetUserId: input.userId, detail: `منح ${input.count} صورة إضافية`,
      });
      return { success: true } as const;
    }),

  // ===== وحدة 8: إضافة رصيد بالإيميل + التعويض =====
  lookupByEmail: adminProcedure
    .input(z.object({ email: z.string().email() }))
    .query(async ({ input }) => {
      const user = await findUserByEmail(input.email);
      if (!user) throw new TRPCError({ code: "NOT_FOUND", message: "لا يوجد مستخدم بهذا البريد" });
      return user;
    }),
  grantCredit: adminProcedure
    .input(z.object({ userId: z.number().int(), amount: z.number().positive().max(10000), note: z.string().max(255).optional() }))
    .mutation(async ({ ctx, input }) => {
      const balance = await topupCredit(input.userId, input.amount, input.note ?? `رصيد مُمنوح من الإدارة (${input.amount}$)`);
      await logAdminAction({
        adminId: ctx.user.id, adminName: ctx.user.name, action: "grant_credit",
        targetUserId: input.userId, detail: `منح رصيد ${input.amount}$`, meta: { amount: input.amount, note: input.note },
      });
      return { success: true, balance } as const;
    }),
  refund: adminProcedure
    .input(z.object({ userId: z.number().int(), amount: z.number().positive().max(10000), note: z.string().max(255).optional() }))
    .mutation(async ({ ctx, input }) => {
      const balance = await refundCredit(input.userId, input.amount, undefined, input.note ?? `تعويض/استرداد من الإدارة (${input.amount}$)`);
      await logAdminAction({
        adminId: ctx.user.id, adminName: ctx.user.name, action: "refund",
        targetUserId: input.userId, detail: `تعويض ${input.amount}$`, meta: { amount: input.amount, note: input.note },
      });
      return { success: true, balance } as const;
    }),

  // ===== وحدة 3: المالية =====
  payments: adminProcedure
    .input(z.object({ status: z.enum(["pending", "paid", "failed", "canceled"]).optional(), limit: z.number().int().max(300).default(100) }).optional())
    .query(async ({ input }) => listPayments({ status: input?.status, limit: input?.limit })),
  recurring: adminProcedure.query(async () => listRecurring()),
  // سجل محاولات الخصم الشهري (نجاح/فشل)
  recurringChargeLog: adminProcedure
    .input(z.object({ limit: z.number().int().max(300).default(100) }).optional())
    .query(async ({ input }) => listRecurringChargeLog(input?.limit ?? 100)),
  // مؤشر صحة المهمة الدورية (آخر تشغيل ونتيجته)
  recurringCronHealth: adminProcedure.query(async () => {
    const raw = await getSetting("recurring_cron_last_run");
    if (!raw) return { lastRun: null } as const;
    try { return { lastRun: JSON.parse(raw) } as const; }
    catch { return { lastRun: null } as const; }
  }),
  // إعادة محاولة الخصم يدوياً لمشترك vendor فشل خصمه
  retryVendorCharge: adminProcedure
    .input(z.object({ userId: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      const target = await getUserById(input.userId);
      if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "المستخدم غير موجود" });
      const res = await chargeVendorNow(input.userId);
      await logAdminAction({
        adminId: ctx.user.id, adminName: ctx.user.name, action: "retry_vendor_charge",
        targetUserId: input.userId,
        detail: `إعادة محاولة خصم يدوية (النتيجة: ${res.ok ? "نجح" : "فشل"})${res.message ? " — " + res.message : ""}`,
      });
      if (!res.ok) throw new TRPCError({ code: "BAD_REQUEST", message: res.message || "تعذّر الخصم" });
      return { success: true } as const;
    }),
  // إلغاء التجديد التلقائي لمشترك (managed أو vendor)
  cancelUserRecurring: adminProcedure
    .input(z.object({ userId: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      const target = await getUserById(input.userId);
      if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "المستخدم غير موجود" });
      const isVendor = (target as any).recurringMode === "vendor";
      let remoteOk = false;
      if (isVendor) {
        // نمط vendor: لا يوجد recurringId لدى MyFatoorah — نوقف التجديد ونمسح التوكن محلياً.
        await setAutoRenew(input.userId, false);
        await clearCardToken(input.userId);
        remoteOk = true;
      } else {
        if (!target.recurringId) throw new TRPCError({ code: "BAD_REQUEST", message: "لا يوجد اشتراك تكراري لهذا المستخدم" });
        try { remoteOk = await cancelRecurringPayment(target.recurringId); } catch { remoteOk = false; }
      }
      await setRecurringStatus(input.userId, "canceled");
      await logAdminAction({
        adminId: ctx.user.id, adminName: ctx.user.name, action: "cancel_recurring",
        targetUserId: input.userId,
        detail: `إلغاء الاشتراك التكراري (${isVendor ? "vendor" : "managed"}: ${remoteOk ? "تم" : "تعذّر — حُدِّثت الحالة محلياً"})`,
      });
      return { success: true, remoteOk } as const;
    }),
  // معالجة حالة فاشلة: إعادة تعيين الحالة (active/canceled) يدوياً بعد التحقق
  setRecurringState: adminProcedure
    .input(z.object({ userId: z.number().int(), status: z.enum(["active", "canceled", "none"]) }))
    .mutation(async ({ ctx, input }) => {
      const target = await getUserById(input.userId);
      if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "المستخدم غير موجود" });
      await setRecurringStatus(input.userId, input.status);
      await logAdminAction({
        adminId: ctx.user.id, adminName: ctx.user.name, action: "set_recurring_state",
        targetUserId: input.userId, detail: `تعيين حالة التكرار إلى ${input.status}`,
      });
      return { success: true } as const;
    }),

  // ===== إعدادات النظام العامة =====
  settings: adminProcedure.query(async () => {
    const values = await getAllSettings();
    return { values, defaults: SETTING_DEFAULTS } as const;
  }),
  updateSetting: adminProcedure
    .input(z.object({ key: z.enum(["freeTrialEnabled", "freeLimit", "extraImagePrice", "adminWhatsapp", "freeAbuseEnabled", "freeAbuseMaxPerFingerprint", "freeAbuseMaxPerIp"]), value: z.string().trim().max(64) }))
    .mutation(async ({ ctx, input }) => {
      if (input.key === "freeTrialEnabled") {
        // تشغيل/إيقاف التجربة المجانية للجميع: "1" أو "0"
        const v = input.value.trim() === "0" ? "0" : "1";
        await setSetting(input.key, v, ctx.user.id);
        await logAdminAction({
          adminId: ctx.user.id, adminName: ctx.user.name, action: "update_setting",
          detail: `${v === "1" ? "تفعيل" : "إيقاف"} التجربة المجانية للجميع`,
        });
        return { success: true } as const;
      }
      if (input.key === "freeAbuseEnabled") {
        // تفعيل/تعطيل حماية الاستغلال: "1" أو "0"
        const v = input.value.trim() === "0" ? "0" : "1";
        await setSetting(input.key, v, ctx.user.id);
        await logAdminAction({
          adminId: ctx.user.id, adminName: ctx.user.name, action: "update_setting",
          detail: `${v === "1" ? "تفعيل" : "تعطيل"} حماية استغلال المجاني`,
        });
        return { success: true } as const;
      }
      if (input.key === "adminWhatsapp") {
        // رقم واتساب دولي: يُسمح بالفراغ (للإلغاء) أو صيغة +رمزالدولةالرقم
        const v = input.value.trim();
        if (v !== "" && !/^\+[1-9]\d{6,14}$/.test(v)) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "أدخل رقم واتساب بصيغة دولية صحيحة، مثل +9665XXXXXXXX" });
        }
        await setSetting(input.key, v, ctx.user.id);
        await logAdminAction({
          adminId: ctx.user.id, adminName: ctx.user.name, action: "update_setting",
          detail: `تحديث رقم واتساب الأدمن`,
        });
        return { success: true } as const;
      }
      if (input.value.trim() === "") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "القيمة مطلوبة" });
      }
      const num = Number(input.value);
      if (!Number.isFinite(num) || num < 0) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "القيمة يجب أن تكون رقماً موجباً" });
      }
      await setSetting(input.key, input.value, ctx.user.id);
      await logAdminAction({
        adminId: ctx.user.id, adminName: ctx.user.name, action: "update_setting",
        detail: `تحديث الإعداد ${input.key} = ${input.value}`,
      });
      return { success: true } as const;
    }),

  // ===== مراقبة استغلال المجاني (بصمة/شبكة بحسابات متعددة) =====
  suspiciousFree: staffProcedure
    .input(z.object({ minAccounts: z.number().int().min(2).max(50).default(2) }).optional())
    .query(async ({ input }) => listSuspiciousFreeGroups(input?.minAccounts ?? 2, 100)),

  // ===== وحدة 4: مراقبة التوليد =====
  generations: staffProcedure
    .input(z.object({ status: z.enum(["done", "failed", "pending"]).optional(), limit: z.number().int().max(300).default(100) }).optional())
    .query(async ({ input }) => listGenerations({ status: input?.status, limit: input?.limit })),
  contentDetail: staffProcedure
    .input(z.object({ id: z.number().int() }))
    .query(async ({ input }) => {
      const c = await getContentById(input.id);
      if (!c) throw new TRPCError({ code: "NOT_FOUND" });
      return c;
    }),
  setContentStatus: staffProcedure
    .input(z.object({ id: z.number().int(), status: z.enum(["done", "failed", "pending"]) }))
    .mutation(async ({ ctx, input }) => {
      await markContentStatus(input.id, input.status);
      await logAdminAction({
        adminId: ctx.user.id, adminName: ctx.user.name, action: "set_content_status",
        detail: `تعليم التوليد #${input.id} كـ ${input.status}`,
      });
      return { success: true } as const;
    }),
  failedPosts: staffProcedure
    .input(z.object({ limit: z.number().int().max(300).default(100) }).optional())
    .query(async ({ input }) => listFailedPosts({ limit: input?.limit })),
  deleteFailedContents: adminProcedure.mutation(async ({ ctx }) => {
    const deleted = await deleteAllFailedContents();
    await logAdminAction({
      adminId: ctx.user.id, adminName: ctx.user.name, action: "delete_failed_contents",
      detail: `حذف ${deleted} عملية توليد فاشلة`,
    });
    return { deleted } as const;
  }),

  // ===== وحدة 5: المعرض العام =====
  gallery: staffProcedure
    .input(z.object({ onlyPublic: z.boolean().default(false), limit: z.number().int().max(300).default(100) }).optional())
    .query(async ({ input }) => listGalleryItems({ onlyPublic: input?.onlyPublic, limit: input?.limit })),
  setGalleryVisibility: staffProcedure
    .input(z.object({ id: z.number().int(), isPublic: z.union([z.literal(0), z.literal(1)]) }))
    .mutation(async ({ ctx, input }) => {
      await setGalleryVisibility(input.id, input.isPublic);
      await logAdminAction({
        adminId: ctx.user.id, adminName: ctx.user.name, action: "hide_gallery",
        detail: `${input.isPublic ? "إظهار" : "إخفاء"} التصميم #${input.id} في المعرض`,
      });
      return { success: true } as const;
    }),

  // ===== وحدة 7: أكواد الخصم =====
  coupons: staffProcedure.query(async () => listCoupons()),
  couponRedemptions: staffProcedure
    .input(z.object({ couponId: z.number().int() }))
    .query(async ({ input }) => getCouponRedemptions(input.couponId)),
  createCoupon: staffProcedure
    .input(z.object({
      code: z.string().trim().min(3).max(64).regex(/^[A-Za-z0-9_-]+$/, "أحرف وأرقام فقط"),
      creditAmount: z.number().positive().max(10000),
      description: z.string().max(255).optional(),
      maxRedemptions: z.number().int().min(0).max(1000000).default(0),
      oncePerUser: z.boolean().default(true),
      expiresAt: z.number().int().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const code = input.code.toUpperCase();
      const existing = await getCouponByCode(code);
      if (existing) throw new TRPCError({ code: "CONFLICT", message: "هذا الكود موجود مسبقاً" });
      const coupon = await createCoupon({
        code,
        creditAmount: input.creditAmount.toFixed(2),
        description: input.description ?? null,
        maxRedemptions: input.maxRedemptions,
        oncePerUser: input.oncePerUser,
        active: true,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        createdBy: ctx.user.id,
      });
      await logAdminAction({
        adminId: ctx.user.id, adminName: ctx.user.name, action: "create_coupon",
        detail: `إنشاء كود ${code} بقيمة ${input.creditAmount}$`,
      });
      return coupon;
    }),
  toggleCoupon: staffProcedure
    .input(z.object({ id: z.number().int(), active: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      await setCouponActive(input.id, input.active);
      await logAdminAction({
        adminId: ctx.user.id, adminName: ctx.user.name, action: "toggle_coupon",
        detail: `${input.active ? "تفعيل" : "تعطيل"} الكود #${input.id}`,
      });
      return { success: true } as const;
    }),

  // ===== وحدة 9: البثّ + التواصل + الاجتماعي =====
  broadcast: staffProcedure
    .input(z.object({ title: z.string().trim().min(2).max(120), body: z.string().trim().min(2).max(500), url: z.string().url().max(512).optional() }))
    .mutation(async ({ ctx, input }) => {
      const { sent, failed } = await sendPushToAll({ title: input.title, body: input.body, url: input.url });
      await recordBroadcast({ adminId: ctx.user.id, title: input.title, body: input.body, url: input.url ?? null, sentCount: sent, failedCount: failed });
      await logAdminAction({
        adminId: ctx.user.id, adminName: ctx.user.name, action: "broadcast_push",
        detail: `بثّ إشعار: ${input.title} (وصل ${sent}، فشل ${failed})`,
      });
      return { success: true, sent, failed } as const;
    }),
  broadcasts: staffProcedure.query(async () => listBroadcasts()),
  contactMessages: staffProcedure
    .input(z.object({ limit: z.number().int().max(300).default(100) }).optional())
    .query(async ({ input }) => listContactMessages(input?.limit ?? 100)),
  markContactRead: staffProcedure
    .input(z.object({ id: z.number().int(), isRead: z.boolean().default(true) }))
    .mutation(async ({ input }) => {
      await markContactRead(input.id, input.isRead);
      return { success: true } as const;
    }),
  socialConnections: staffProcedure.query(async () => listSocialConnections()),

  // ===== وحدة 6: سجل التدقيق =====
  auditLog: staffProcedure
    .input(z.object({ limit: z.number().int().max(500).default(200) }).optional())
    .query(async ({ input }) => listAuditLog(input?.limit ?? 200)),
});
