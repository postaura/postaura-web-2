var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// drizzle/schema.ts
import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal, boolean, customType } from "drizzle-orm/mysql-core";
var mediumtext, users, businesses, products, contents, creditTransactions, socialConnections, pushSubscriptions, scheduledPosts, payments, appleTransactions, coupons, couponRedemptions, adminAuditLog, broadcasts, contactMessages, systemSettings, freeGrantSignals, teamInvites;
var init_schema = __esm({
  "drizzle/schema.ts"() {
    "use strict";
    mediumtext = customType({
      dataType() {
        return "mediumtext";
      }
    });
    users = mysqlTable("users", {
      /**
       * Surrogate primary key. Auto-incremented numeric value managed by the database.
       * Use this for relations between tables.
       */
      id: int("id").autoincrement().primaryKey(),
      /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
      openId: varchar("openId", { length: 64 }).notNull().unique(),
      name: text("name"),
      email: varchar("email", { length: 320 }),
      loginMethod: varchar("loginMethod", { length: 64 }),
      role: mysqlEnum("role", ["user", "admin", "mediator"]).default("user").notNull(),
      /**
       * نوع الحساب: يُحدّد عند أول دخول (Onboarding).
       * null = لم يختر بعد.
       * brand_owner = صاحب علامة تجارية (اشتراك شهري، علامة واحدة).
       * freelancer = مصمم حر / وكالة (محفظة رصيد، علامات متعددة).
       */
      accountType: mysqlEnum("accountType", ["brand_owner", "freelancer"]),
      /** عدد التوليدات المجانية المستخدمة (الحد 3 لكلا النوعين). */
      freeUsed: int("freeUsed").default(0).notNull(),
      /** رصيد المحفظة بالدولار (للحر/الوكالة فقط). */
      creditBalance: decimal("creditBalance", { precision: 10, scale: 2 }).default("0.00").notNull(),
      /** حالة الاشتراك الشهري (متروك للتوافق الخلفي). free = لم يشترك بعد. */
      subscriptionPlan: mysqlEnum("subscriptionPlan", ["free", "pro", "business"]).default("free").notNull(),
      /**
       * باقة أصحاب الأعمال (brand_owner). none = لم يشترك بعد.
       * starter=40$/45، growth=80$/90، pro=99$/120، business=150$/200، advanced=199$/250.
       */
      planTier: mysqlEnum("planTier", ["none", "starter", "growth", "pro", "business", "advanced"]).default("none").notNull(),
      /** دورة الفوترة: شهري / سنوي (خصم 20%). */
      billingCycle: mysqlEnum("billingCycle", ["none", "monthly", "yearly"]).default("none").notNull(),
      /** الحصة المتاحة للفترة الحالية (شهرية أو سنوية). */
      quotaTotal: int("quotaTotal").default(0).notNull(),
      /** عدد الصور المستهلكة من الحصة الحالية. */
      quotaUsed: int("quotaUsed").default(0).notNull(),
      /** صور إضافية مشتراة بـ 1$ للصورة (تُستهلك بعد نفاد الحصة). */
      extraImages: int("extraImages").default(0).notNull(),
      /** تاريخ تجديد الحصة القادم (نفس تاريخ الاشتراك). */
      renewsAt: timestamp("renewsAt"),
      /** تاريخ انتهاء الاشتراك (للسنوي). */
      subscriptionEndsAt: timestamp("subscriptionEndsAt"),
      /**
       * معرّف الاشتراك المتكرر لدى MyFatoorah (RecurringId) — يُملأ بعد أول دفع شهري ناجح.
       * يُستخدم لاستعلام حالة الخصومات الشهرية (GetRecurringPaymentStatus) ولإلغاء التكرار.
       * null = لا يوجد تكرار نشط (سنوي/مجاني/أُلغي).
       */
      recurringId: varchar("recurringId", { length: 64 }),
      /**
       * حالة التكرار لدى MyFatoorah: active = يخصم شهرياً / canceled = أُلغي / failed = فشل نهائياً.
       * none = لا تكرار. تُحدّث من المهمة اليومية (استعلام GetRecurringPaymentStatus).
       */
      recurringStatus: mysqlEnum("recurringStatus", ["none", "active", "canceled", "failed"]).default("none").notNull(),
      /**
       * زر التجديد التلقائي. true = يُجدّد شهرياً تلقائياً (التكرار نشط).
       * عند الإيقاف: نلغي التكرار لدى MyFatoorah ويبقى المستخدم بمزاياه حتى renewsAt ثم يُخفّض للمجاني.
       */
      autoRenew: boolean("autoRenew").default(true).notNull(),
      /**
       * طلب تخفيض مؤجّل: الباقة الأقل التي سيُحوّل إليها بداية الدورة القادمة.
       * null = لا يوجد طلب تخفيض. يُطبّق عند التجديد القادم (سعر ونقاط الباقة الأقل).
       */
      pendingDowngradeTier: mysqlEnum("pendingDowngradeTier", ["none", "starter", "growth", "pro", "business", "advanced"]).default("none").notNull(),
      /** تاريخ آخر خصم شهري متكرر ناجح (للتتبع وكشف التكرار المعالج مسبقاً). */
      lastRecurringChargeAt: timestamp("lastRecurringChargeAt"),
      /** عدد محاولات الخصم الفاشلة المتتالية للتكرار الحالي (يُصفّر عند نجاح خصم). */
      recurringFailedAttempts: int("recurringFailedAttempts").default(0).notNull(),
      /** آخر مرة أُرسل فيها تذكير بقرب التجديد/الانتهاء (لمنع تكرار التذكير يومياً). */
      lastRenewalReminderAt: timestamp("lastRenewalReminderAt"),
      /** العلامة التجارية النشطة حالياً (للتبديل في حساب الوكالة). */
      activeBrandId: int("activeBrandId"),
      /** تفضيل إشعار المستخدم عند اكتمال التوليد في الاستوديو. 1 = مفعّل. */
      notifyOnComplete: boolean("notifyOnComplete").default(false).notNull(),
      /** تجزئة كلمة المرور (bcrypt) لمستخدمي البريد+كلمة المرور. null = مستخدم OAuth فقط. */
      passwordHash: varchar("passwordHash", { length: 255 }),
      /** رمز إعادة تعيين كلمة المرور (عشوائي) — يُرسل بالبريد. null = لا طلب نشط. */
      resetToken: varchar("resetToken", { length: 128 }),
      /** انتهاء صلاحية رمز إعادة التعيين. */
      resetTokenExpiry: timestamp("resetTokenExpiry"),
      createdAt: timestamp("createdAt").defaultNow().notNull(),
      updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
      lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull()
    });
    businesses = mysqlTable("businesses", {
      id: int("id").autoincrement().primaryKey(),
      userId: int("userId").notNull(),
      name: varchar("name", { length: 255 }).notNull(),
      field: varchar("field", { length: 255 }).notNull(),
      heroType: mysqlEnum("heroType", ["service", "product"]).notNull(),
      description: text("description"),
      tone: varchar("tone", { length: 120 }),
      colorPrimary: varchar("colorPrimary", { length: 32 }),
      colorSecondary: varchar("colorSecondary", { length: 32 }),
      colorAccent: varchar("colorAccent", { length: 32 }),
      logoUrl: text("logoUrl"),
      logoKey: varchar("logoKey", { length: 512 }),
      productImageUrl: text("productImageUrl"),
      productImageKey: varchar("productImageKey", { length: 512 }),
      // عند false: تُولَّد التصاميم بألوان الهوية فقط دون ألوان الشعار وتدرجاته. الافتراضي true (مع ألوان الشعار).
      // الافتراضي الذكي يُشتق من heroType في طبقة الحفظ (منتج→false، خدمة→true) ما لم يضبطه المستخدم يدوياً.
      useLogoColors: boolean("useLogoColors").default(true).notNull(),
      // هل ضبط المستخدم مفتاح ألوان الشعار يدوياً؟ عند true نحترم اختياره ولا نعيد اشتقاقه من نوع النشاط.
      logoColorsUserSet: boolean("logoColorsUserSet").default(false).notNull(),
      /**
       * خط العناوين (Hook) المختار من قائمة الخطوط العربية. null = افتراضي (لا حقن طباعي، النتائج كما هي).
       * يخزّن معرّف الخط من shared/fonts.ts (مثل "cairo").
       */
      headlineFont: varchar("headlineFont", { length: 64 }),
      /**
       * خط النصوص السفلية المختار. null = افتراضي (لا حقن طباعي).
       * يخزّن معرّف الخط من shared/fonts.ts (مثل "tajawal").
       */
      bodyFont: varchar("bodyFont", { length: 64 }),
      /**
       * معلومات تواصل افتراضية محفوظة على مستوى العلامة (اختيارية).
       * عند تفعيل «الحفظ الدائم» في نموذج المنتج، يُخزَّن الهاتف/الموقع هنا
       * ويُملأ تلقائياً في أي منتج جديد لاحقاً دون إعادة كتابته.
       */
      defaultPhone: varchar("defaultPhone", { length: 64 }),
      defaultWebsite: varchar("defaultWebsite", { length: 255 }),
      /** معرّف ملف (profile) هذه العلامة في Zernio — يجمع حساباتها الاجتماعية للنشر. */
      zernioProfileId: varchar("zernioProfileId", { length: 255 }),
      createdAt: timestamp("createdAt").defaultNow().notNull(),
      updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull()
    });
    products = mysqlTable("products", {
      id: int("id").autoincrement().primaryKey(),
      userId: int("userId").notNull(),
      /** العلامة التجارية المالكة لهذا العنصر. */
      businessId: int("businessId").notNull(),
      /** اسم المنتج أو الخدمة (إلزامي). */
      name: varchar("name", { length: 255 }).notNull(),
      /** وصف اختياري يُحقن في البرومبت لإثراء المشهد. */
      description: text("description"),
      /** صورة العنصر الاختيارية (مخزّنة في S3). */
      imageUrl: text("imageUrl"),
      imageKey: varchar("imageKey", { length: 512 }),
      /** سعر المنتج (اختياري) — نص حر ليسمح بأي صيغة (مثل 1.500 أو 12.99). */
      price: varchar("price", { length: 64 }),
      /** رمز العملة المختار من القائمة (مثل SAR / KWD / USD / EUR). */
      currency: varchar("currency", { length: 8 }),
      /** رقم الهاتف للعرض على التصميم (اختياري). */
      phone: varchar("phone", { length: 64 }),
      /** الموقع الإلكتروني للعرض على التصميم (اختياري). */
      website: varchar("website", { length: 255 }),
      createdAt: timestamp("createdAt").defaultNow().notNull(),
      updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull()
    });
    contents = mysqlTable("contents", {
      id: int("id").autoincrement().primaryKey(),
      userId: int("userId").notNull(),
      businessId: int("businessId"),
      idea: text("idea").notNull(),
      type: varchar("type", { length: 64 }).notNull(),
      mode: varchar("mode", { length: 64 }).notNull(),
      platform: varchar("platform", { length: 64 }).notNull(),
      prompt: text("prompt").notNull(),
      result: text("result"),
      /** رابط الصورة الناتجة عبر fal.ai (مخزّنة في S3). */
      resultImageUrl: text("resultImageUrl"),
      /** مفتاح الصورة في التخزين S3. */
      resultImageKey: varchar("resultImageKey", { length: 512 }),
      /** هل الصورة تحمل علامة مائية (للتوليدات المجانية). */
      watermarked: int("watermarked").default(0).notNull(),
      /** حالة التوليد: pending / done / failed. */
      status: mysqlEnum("status", ["pending", "done", "failed"]).default("done").notNull(),
      /** معرّف الطلب في طابور fal.ai (للاستطلاع غير المتزامن). */
      falRequestId: varchar("falRequestId", { length: 128 }),
      /** نموذج fal.ai المستخدم (edit أو text) — لازم لبناء روابط الاستطلاع. */
      falModel: varchar("falModel", { length: 128 }),
      /** وقت آخر إرسال لـ fal.ai (Unix ms) — للأنواع المفردة؛ يُستخدم لقياس عتبة إعادة الإرسال عند العلوق في الطابور. */
      falSubmittedAt: timestamp("falSubmittedAt"),
      /** عدد مرات إعادة إرسال الطلب المفرد العالق (لمنع التكرار اللانهائي). */
      falRetries: int("falRetries").default(0).notNull(),
      /**
       * شرائح الكاروسيل (لنوع carousel فقط) — JSON لمصفوفة من الشرائح:
       * [{ index, role, status, falRequestId, falModel, url, key }]
       * بقية الأنواع تتركه null وتعمل كما هي تماماً.
       */
      carouselSlides: mediumtext("carouselSlides"),
      /** عدد الشرائح المطلوبة للكاروسيل (افتراضياً 3 لنوع carousel، 0 لغيره). */
      slideCount: int("slideCount").default(0).notNull(),
      /** هل التصميم منشور في معرض المجتمع العام. 0 = خاص، 1 = منشور. */
      isPublic: int("isPublic").default(0).notNull(),
      /** تاريخ النشر في المعرض العام (null = غير منشور). */
      publishedAt: timestamp("publishedAt"),
      /** هل يُظهر اسم الصانع/الحساب في المعرض. 0 = مجهول، 1 = إظهار. */
      showCreator: int("showCreator").default(0).notNull(),
      /** اسم الصانع المعروض في المعرض (لقطة وقت النشر، يُملأ فقط عند showCreator=1). */
      creatorName: varchar("creatorName", { length: 255 }),
      /** عدد مشاهدات التصميم في المعرض العام. */
      views: int("views").default(0).notNull(),
      /** وقت إرسال إشعار اكتمال التوليد (null = لم يُرسَل) — يمنع تكرار الإشعار من المهمة الدورية. */
      notifiedAt: timestamp("notifiedAt"),
      /** نوع الخصم وقت التوليد — يُستخدم للاسترداد عند الفشل النهائي. */
      chargeKind: mysqlEnum("chargeKind", ["free", "quota", "credit", "none"]).default("none").notNull(),
      /** المبلغ المخصوم (للرصيد المدفوع) — يُسترد كما هو عند الفشل النهائي. */
      chargeAmount: decimal("chargeAmount", { precision: 10, scale: 2 }).default("0.00").notNull(),
      /** عدد الوحدات المخصومة (للمجاني/الحصة) — تُعكَس بهذا العدد عند الاسترداد. */
      chargeUnits: int("chargeUnits").default(1).notNull(),
      /** وقت استرداد الخصم (null = لم يُسترد) — حارس ضد ازدواج الاسترداد. */
      refundedAt: timestamp("refundedAt"),
      /** رسالة سبب فشل التوليد (للعرض والتشخيص في لوحة الأدمن) — null إن لم يفشل. */
      errorMessage: text("errorMessage"),
      createdAt: timestamp("createdAt").defaultNow().notNull()
    });
    creditTransactions = mysqlTable("credit_transactions", {
      id: int("id").autoincrement().primaryKey(),
      userId: int("userId").notNull(),
      kind: mysqlEnum("kind", ["topup", "charge", "refund"]).notNull(),
      /** المبلغ بالدولار (موجب للتعبئة، موجب للخصم ويُفهم حسب kind). */
      amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
      /** الرصيد بعد المعاملة. */
      balanceAfter: decimal("balanceAfter", { precision: 10, scale: 2 }).notNull(),
      note: varchar("note", { length: 255 }),
      contentId: int("contentId"),
      createdAt: timestamp("createdAt").defaultNow().notNull()
    });
    socialConnections = mysqlTable("social_connections", {
      id: int("id").autoincrement().primaryKey(),
      userId: int("userId").notNull(),
      /** العلامة التجارية المالكة لهذا الربط — الربط مستقل لكل علامة. */
      businessId: int("businessId"),
      /** معرّف المنصة: instagram / tiktok / twitter / facebook / snapchat / linkedin. */
      platform: varchar("platform", { length: 32 }).notNull(),
      /** حالة الربط. */
      status: mysqlEnum("status", ["pending", "connected", "error"]).default("pending").notNull(),
      /** اسم/معرّف الحساب المربوط (يُملأ من Zernio عند الربط الفعلي). */
      accountName: varchar("accountName", { length: 255 }),
      /** معرّف الملف (profile) في Zernio — للنشر لاحقاً. (الاسم تاريخي.) */
      laterProfileId: varchar("laterProfileId", { length: 255 }),
      /** معرّف الحساب (account _id) في Zernio — يُستخدم مباشرةً في النشر. */
      zernioAccountId: varchar("zernioAccountId", { length: 255 }),
      createdAt: timestamp("createdAt").defaultNow().notNull(),
      updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull()
    });
    pushSubscriptions = mysqlTable("push_subscriptions", {
      id: int("id").autoincrement().primaryKey(),
      userId: int("userId").notNull(),
      /** عنوان نقطة الدفع الفريد من المتصفح (يُستخدم كمفتاح فريد). */
      endpoint: varchar("endpoint", { length: 512 }).notNull().unique(),
      /** مفتاح p256dh لتشفير الحمولة. */
      p256dh: varchar("p256dh", { length: 255 }).notNull(),
      /** مفتاح auth لتشفير الحمولة. */
      auth: varchar("auth", { length: 255 }).notNull(),
      createdAt: timestamp("createdAt").defaultNow().notNull()
    });
    scheduledPosts = mysqlTable("scheduled_posts", {
      id: int("id").autoincrement().primaryKey(),
      userId: int("userId").notNull(),
      /** العلامة التجارية التي صدر عنها المنشور — لعزل المنشورات لكل علامة. */
      businessId: int("businessId"),
      /** الصورة المولّدة المرتبطة بهذا المنشور. */
      contentId: int("contentId").notNull(),
      /** النص الذي يكتبه العميل ويُرفع مع الصورة. */
      caption: text("caption"),
      /** رابط الصورة (لقطة وقت الجدولة) — الغلاف/الصورة الأولى للتوافق الخلفي. */
      imageUrl: text("imageUrl"),
      /**
       * كل روابط صور المنشور بالترتيب (JSON لمصفوفة نصوص).
       * للأنواع متعددة الصور (carousel) تحوي كل الشرائح؛
       * للأنواع المفردة تحوي صورة واحدة (أو null للتوافق مع السجلات القديمة، فيُرجَع لـ imageUrl).
       */
      mediaUrls: text("mediaUrls"),
      /** المنصات المستهدفة (JSON لمصفوفة معرّفات). */
      platforms: text("platforms"),
      /** أشكال النشر لكل منصة (JSON: Record<platform, PostFormatId[]>) — اختياري. */
      postFormats: text("postFormats"),
      /** نوع النشر: now = الآن، scheduled = مجدول. */
      postType: mysqlEnum("postType", ["now", "scheduled"]).default("now").notNull(),
      /** وقت النشر المجدول (null = الآن). */
      scheduledAt: timestamp("scheduledAt"),
      /**
       * حالة المنشور:
       * queued = بانتظار الدفع إلى Zernio (نشر فوري لم يُرسل بعد)
       * scheduled = أُرسل لـ Zernio بوقت مجدول وينتظر موعده هناك
       * posting = قيد الإرسال الآن (قفل لمنع الازدواج)
       * posted = نُشر/جُدول بنجاح في Zernio
       * failed = فشل
       */
      status: mysqlEnum("status", ["queued", "scheduled", "posting", "posted", "partial", "failed"]).default("queued").notNull(),
      /** معرّف المنشور في Zernio بعد الإرسال (للتتبع ومنع الازدواج). */
      zernioPostId: varchar("zernioPostId", { length: 255 }),
      /**
       * نتائج النشر لكل منصة (JSON):
       * Array<{ platform: string; status: "published"|"failed"|"pending"; url?: string; error?: string }>
       * تُحدّث عبر Webhook من Zernio (post.published/post.failed/post.partial).
       */
      platformResults: text("platformResults"),
      /** رسالة الخطأ عند الفشل (للعرض والتشخيص). */
      errorMessage: text("errorMessage"),
      /** وقت النشر/الإرسال الفعلي. */
      postedAt: timestamp("postedAt"),
      createdAt: timestamp("createdAt").defaultNow().notNull(),
      updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull()
    });
    payments = mysqlTable("payments", {
      id: int("id").autoincrement().primaryKey(),
      userId: int("userId").notNull(),
      /**
       * نوع الدفعة:
       * subscription = اشتراك باقة أصحاب الأعمال (شهري/سنوي).
       * topup = تعبئة رصيد المصمم الحر/الوكالة.
       * extra_images = شراء صور إضافية بعد نفاد الحصة.
       */
      purpose: mysqlEnum("purpose", ["subscription", "subscription_recurring", "topup", "extra_images"]).notNull(),
      /** المبلغ بالدولار (USD) — العرض والتحصيل بالدولار. */
      amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
      /** حالة الدفعة الداخلية: pending عند الإنشاء، paid بعد التأكيد، failed/canceled خلاف ذلك. */
      status: mysqlEnum("status", ["pending", "paid", "failed", "canceled"]).default("pending").notNull(),
      /** هل تم تنفيذ الإيفاء (منح الرصيد/الحصة/الاشتراك) — يمنع المعالجة المزدوجة. */
      fulfilled: boolean("fulfilled").default(false).notNull(),
      /** معرّف الفاتورة لدى MyFatoorah (InvoiceId) — يُملأ بعد SendPayment. */
      invoiceId: varchar("invoiceId", { length: 64 }),
      /** معرّف الدفعة لدى MyFatoorah (PaymentId) — يُملأ من CallBack. */
      gatewayPaymentId: varchar("gatewayPaymentId", { length: 64 }),
      /**
       * معرّف التكرار لدى MyFatoorah (RecurringId) — يُملأ لدفعات الاشتراك الشهري المتكرر.
       * يربط خصومات التكرار اللاحقة بالاشتراك الأصلي. null للدفعات لمرّة واحدة.
       */
      recurringId: varchar("recurringId", { length: 64 }),
      /**
       * بيانات إضافية حسب النوع (JSON):
       * subscription → { tier, cycle }
       * topup → { } (المبلغ كافٍ)
       * extra_images → { count }
       */
      meta: text("meta"),
      /** رابط الدفع المُرجَع من MyFatoorah (PaymentURL). */
      paymentUrl: text("paymentUrl"),
      createdAt: timestamp("createdAt").defaultNow().notNull(),
      updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull()
    });
    appleTransactions = mysqlTable("appleTransactions", {
      id: int("id").autoincrement().primaryKey(),
      userId: int("userId").notNull(),
      /** transactionId من آبل (فريد عالمياً) — مفتاح منع التكرار. */
      transactionId: varchar("transactionId", { length: 64 }).notNull().unique(),
      /** originalTransactionId — يربط تجديدات الاشتراك بالمعاملة الأصلية. */
      originalTransactionId: varchar("originalTransactionId", { length: 64 }),
      /** معرّف المنتج (productId) كما عُرّف في App Store Connect. */
      productId: varchar("productId", { length: 128 }).notNull(),
      /** نوع الإيفاء المستخلص من productId. */
      purpose: mysqlEnum("purpose", ["subscription", "topup", "extra_images"]).notNull(),
      /** بيئة المعاملة: Production أو Sandbox. */
      environment: varchar("environment", { length: 16 }),
      /** هل تم الإيفاء (منح الباقة/الرصيد). */
      fulfilled: boolean("fulfilled").default(false).notNull(),
      createdAt: timestamp("createdAt").defaultNow().notNull()
    });
    coupons = mysqlTable("coupons", {
      id: int("id").autoincrement().primaryKey(),
      /** الكود الفريد (يُكتب أحرفاً كبيرة، مثل WELCOME10). */
      code: varchar("code", { length: 64 }).notNull().unique(),
      /** قيمة الرصيد المجاني الممنوح بالدولار عند الاستبدال. */
      creditAmount: decimal("creditAmount", { precision: 10, scale: 2 }).notNull(),
      /** وصف داخلي اختياري (لأي حملة/مناسبة). */
      description: varchar("description", { length: 255 }),
      /**
       * أقصى عدد مرات استبدال إجمالية للكود (عبر كل المستخدمين). 0 = غير محدود.
       */
      maxRedemptions: int("maxRedemptions").default(0).notNull(),
      /** عدد مرات الاستبدال الفعلية حتى الآن. */
      redeemedCount: int("redeemedCount").default(0).notNull(),
      /**
       * هل يُسمح لكل مستخدم باستبدال الكود مرة واحدة فقط (true) أم عدة مرات (false).
       * الافتراضي true (الأكثر شيوعاً للحملات).
       */
      oncePerUser: boolean("oncePerUser").default(true).notNull(),
      /** هل الكود مفعّل. عند false لا يقبل أي استبدال. */
      active: boolean("active").default(true).notNull(),
      /** تاريخ انتهاء الصلاحية (null = لا ينتهي). */
      expiresAt: timestamp("expiresAt"),
      /** معرّف الأدمن الذي أنشأ الكود. */
      createdBy: int("createdBy"),
      createdAt: timestamp("createdAt").defaultNow().notNull(),
      updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull()
    });
    couponRedemptions = mysqlTable("coupon_redemptions", {
      id: int("id").autoincrement().primaryKey(),
      couponId: int("couponId").notNull(),
      userId: int("userId").notNull(),
      /** الكود وقت الاستبدال (لقطة للتاريخ). */
      code: varchar("code", { length: 64 }).notNull(),
      /** المبلغ الممنوح فعلياً بالدولار. */
      creditAmount: decimal("creditAmount", { precision: 10, scale: 2 }).notNull(),
      createdAt: timestamp("createdAt").defaultNow().notNull()
    });
    adminAuditLog = mysqlTable("admin_audit_log", {
      id: int("id").autoincrement().primaryKey(),
      /** معرّف الأدمن الفاعل. */
      adminId: int("adminId").notNull(),
      /** اسم الأدمن وقت الفعل (لقطة). */
      adminName: varchar("adminName", { length: 255 }),
      /**
       * نوع الإجراء: grant_credit / refund / create_coupon / toggle_coupon /
       * promote_admin / demote_admin / adjust_quota / retry_generation /
       * fail_generation / hide_gallery / broadcast_push ...
       */
      action: varchar("action", { length: 64 }).notNull(),
      /** معرّف المستخدم الهدف (إن وُجد). */
      targetUserId: int("targetUserId"),
      /** وصف نصّي مقروء للإجراء. */
      detail: text("detail"),
      /** بيانات إضافية (JSON). */
      meta: text("meta"),
      createdAt: timestamp("createdAt").defaultNow().notNull()
    });
    broadcasts = mysqlTable("broadcasts", {
      id: int("id").autoincrement().primaryKey(),
      adminId: int("adminId").notNull(),
      title: varchar("title", { length: 255 }).notNull(),
      body: text("body").notNull(),
      /** رابط اختياري يُفتح عند النقر. */
      url: varchar("url", { length: 512 }),
      /** عدد الأجهزة التي وصلها الإشعار بنجاح. */
      sentCount: int("sentCount").default(0).notNull(),
      /** عدد الأجهزة التي فشل الإرسال إليها. */
      failedCount: int("failedCount").default(0).notNull(),
      createdAt: timestamp("createdAt").defaultNow().notNull()
    });
    contactMessages = mysqlTable("contact_messages", {
      id: int("id").autoincrement().primaryKey(),
      name: varchar("name", { length: 120 }).notNull(),
      email: varchar("email", { length: 320 }).notNull(),
      subject: varchar("subject", { length: 160 }).notNull(),
      message: text("message").notNull(),
      /** هل قرأها الأدمن. */
      isRead: boolean("isRead").default(false).notNull(),
      createdAt: timestamp("createdAt").defaultNow().notNull()
    });
    systemSettings = mysqlTable("system_settings", {
      id: int("id").autoincrement().primaryKey(),
      settingKey: varchar("settingKey", { length: 128 }).notNull().unique(),
      settingValue: text("settingValue").notNull(),
      updatedBy: int("updatedBy"),
      updatedAt: timestamp("updatedAt").defaultNow().notNull().onUpdateNow()
    });
    freeGrantSignals = mysqlTable("free_grant_signals", {
      id: int("id").autoincrement().primaryKey(),
      userId: int("userId").notNull(),
      /** تجزئة بصمة الجهاز/المتصفح (SHA-256، 64 محرفاً hex). */
      fingerprint: varchar("fingerprint", { length: 64 }).notNull(),
      /** عنوان IP المستخرج من الطلب (IPv4/IPv6). */
      ip: varchar("ip", { length: 64 }).notNull(),
      /** أول جزء من شبكة IP (للتجميع التقريبي حسب الشبكة، مثل /24). */
      ipPrefix: varchar("ipPrefix", { length: 64 }).notNull(),
      createdAt: timestamp("createdAt").defaultNow().notNull()
    });
    teamInvites = mysqlTable("team_invites", {
      id: int("id").autoincrement().primaryKey(),
      /** البريد المدعو (يُخزَّن بحروف صغيرة). */
      email: varchar("email", { length: 320 }).notNull().unique(),
      /** الدور الممنوح عند الدخول: admin أو mediator. */
      role: mysqlEnum("role", ["admin", "mediator"]).notNull(),
      /** معرّف الأدمن الذي أنشأ الدعوة. */
      invitedBy: int("invitedBy").notNull(),
      /** اسم الأدمن الذي أنشأ الدعوة (لقطة للعرض). */
      invitedByName: varchar("invitedByName", { length: 255 }),
      /** هل طُبِّقت الدعوة على مستخدم فعلي. */
      applied: boolean("applied").default(false).notNull(),
      createdAt: timestamp("createdAt").defaultNow().notNull()
    });
  }
});

// server/_core/env.ts
var ENV;
var init_env = __esm({
  "server/_core/env.ts"() {
    "use strict";
    ENV = {
      appId: process.env.VITE_APP_ID ?? "",
      cookieSecret: process.env.JWT_SECRET ?? "",
      databaseUrl: process.env.DATABASE_URL ?? "",
      oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
      ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
      isProduction: process.env.NODE_ENV === "production",
      forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
      forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "",
      falKey: process.env.FAL_KEY ?? "",
      // LLM default model when using fal.ai OpenRouter endpoint
      llmDefaultModel: process.env.LLM_DEFAULT_MODEL ?? "google/gemini-2.5-flash",
      // MyFatoorah payment gateway
      myfatoorahApiKey: process.env.MYFATOORAH_API_KEY ?? "",
      // قاعدة API: الإنتاج الكويتي https://api.myfatoorah.com ، الاختبار https://apitest.myfatoorah.com
      myfatoorahBaseUrl: process.env.MYFATOORAH_BASE_URL ?? "https://api.myfatoorah.com",
      // عنوان الموقع العام — يُستخدم لبناء callbackUrl في OAuth (لا يعتمد على window.location)
      appUrl: process.env.APP_URL ?? "",
      // Zernio social publishing API
      zernioApiKey: process.env.ZERNIO_API_KEY ?? "",
      zernioBaseUrl: process.env.ZERNIO_BASE_URL ?? "https://zernio.com/api/v1",
      // سر توقيع Zernio Webhook (HMAC-SHA256). يُشتق من JWT_SECRET إن لم يُضبط صراحةً.
      zernioWebhookSecret: process.env.ZERNIO_WEBHOOK_SECRET ?? (process.env.JWT_SECRET ? `zwh_${process.env.JWT_SECRET}` : ""),
      // بريد SMTP (Microsoft 365)
      smtpHost: process.env.SMTP_HOST ?? "smtp.office365.com",
      smtpPort: Number(process.env.SMTP_PORT ?? "587"),
      smtpUser: process.env.SMTP_USER ?? "",
      smtpPassword: process.env.SMTP_PASSWORD ?? "",
      // عنوان المُرسِل الظاهر (افتراضياً نفس SMTP_USER)
      mailFrom: process.env.MAIL_FROM ?? process.env.SMTP_USER ?? "info@postaura.ai",
      // Cloudflare R2 Storage
      r2AccountId: process.env.R2_ACCOUNT_ID ?? "",
      r2AccessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
      r2SecretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
      r2BucketName: process.env.R2_BUCKET_NAME ?? "",
      r2PublicUrl: process.env.R2_PUBLIC_URL ?? "",
      // Google OAuth (Sign in with Google)
      googleClientId: process.env.GOOGLE_CLIENT_ID ?? "",
      googleClientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      // Apple In-App Purchase (App Store Server API — للتحقق من إيصالات StoreKit على iOS)
      // مفتاح In-App Purchase الخاص (.p8) من App Store Connect → Users and Access → Integrations → In-App Purchase.
      appleIapIssuerId: process.env.APPLE_IAP_ISSUER_ID ?? "",
      appleIapKeyId: process.env.APPLE_IAP_KEY_ID ?? "",
      // محتوى مفتاح .p8 (PEM) — قد يحوي \n مُهرّبة فتُستبدل بأسطر فعلية عند الاستخدام.
      appleIapPrivateKey: process.env.APPLE_IAP_PRIVATE_KEY ?? "",
      // معرّف الحزمة (يجب أن يطابق ما يأتي في الإيصال). افتراضياً bundle id للتطبيق.
      appleBundleId: process.env.APPLE_BUNDLE_ID ?? "ai.postaura.postaura",
      // Sign in with Apple (تسجيل الدخول على الويب — منفصل تماماً عن APPLE_IAP أعلاه)
      // Service ID المسجّل في Apple Developer (هو client_id لتدفق الويب).
      appleSignInClientId: process.env.APPLE_SIGNIN_CLIENT_ID ?? "",
      appleSignInTeamId: process.env.APPLE_SIGNIN_TEAM_ID ?? "",
      appleSignInKeyId: process.env.APPLE_SIGNIN_KEY_ID ?? "",
      // محتوى مفتاح .p8 (PEM) — قد يحوي \n مُهرّبة فتُستبدل بأسطر فعلية عند الاستخدام.
      appleSignInPrivateKey: process.env.APPLE_SIGNIN_PRIVATE_KEY ?? "",
      // عنوان العودة المسجّل في Apple (Return URL). يجب أن يطابق تماماً.
      appleSignInRedirectUri: process.env.APPLE_SIGNIN_REDIRECT_URI ?? ""
    };
  }
});

// shared/plans.ts
function getPlan(tier) {
  const p = PLANS.find((x) => x.tier === tier);
  if (!p) throw new Error(`\u0628\u0627\u0642\u0629 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641\u0629: ${tier}`);
  return p;
}
function priceForCycle(tier, cycle) {
  const p = getPlan(tier);
  if (cycle === "monthly") return p.monthlyPrice;
  return Math.round(p.monthlyPrice * 12 * (1 - YEARLY_DISCOUNT));
}
function fullYearlyPrice(tier) {
  return getPlan(tier).monthlyPrice * 12;
}
function quotaForCycle(tier, cycle) {
  const p = getPlan(tier);
  return cycle === "monthly" ? p.monthlyImages : p.monthlyImages * 12;
}
function yearlySavings(tier) {
  return fullYearlyPrice(tier) - priceForCycle(tier, "yearly");
}
function addMonthsPure(base, months) {
  const d = new Date(base.getTime());
  d.setMonth(d.getMonth() + months);
  return d;
}
function computeMonthlyRenewal(renewsAt, now) {
  if (now < renewsAt) {
    return { renewed: false, nextRenewsAt: renewsAt };
  }
  let next = new Date(renewsAt.getTime());
  while (now >= next) {
    next = addMonthsPure(next, 1);
  }
  return { renewed: true, nextRenewsAt: next };
}
function consumeQuotaSource(quotaTotal, quotaUsed, extraImages) {
  if (quotaUsed < quotaTotal) return "quota";
  if (extraImages > 0) return "extra";
  return "none";
}
function parseAppleProductId(productId) {
  const parts = productId.split(".");
  if (parts.length < 4 || parts[0] !== "ai" || parts[1] !== "postaura") return null;
  const kind = parts[2];
  if (kind === "sub") {
    const tier = parts[3];
    const cycle = parts[4];
    if (!PLANS.some((p) => p.tier === tier)) return null;
    if (cycle !== "monthly" && cycle !== "yearly") return null;
    return { purpose: "subscription", tier, cycle };
  }
  if (kind === "topup") {
    const amount = Number(parts[3]);
    if (!TOPUP_PACKAGES.includes(amount)) return null;
    return { purpose: "topup", amount };
  }
  if (kind === "images") {
    const count = Number(parts[3]);
    if (!EXTRA_IMAGE_PACKAGES.includes(count)) return null;
    return { purpose: "extra_images", count };
  }
  return null;
}
var YEARLY_DISCOUNT, EXTRA_IMAGE_PRICE, PLANS, TOPUP_PACKAGES, EXTRA_IMAGE_PACKAGES;
var init_plans = __esm({
  "shared/plans.ts"() {
    "use strict";
    YEARLY_DISCOUNT = 0.2;
    EXTRA_IMAGE_PRICE = 1;
    PLANS = [
      { tier: "starter", name: "\u0627\u0644\u0645\u0628\u062A\u062F\u0626\u0629", monthlyPrice: 40, monthlyImages: 45, tagline: "\u0627\u0646\u0637\u0644\u0627\u0642\u0629 \u0645\u062B\u0627\u0644\u064A\u0629 \u0644\u0644\u0645\u0634\u0627\u0631\u064A\u0639 \u0627\u0644\u0646\u0627\u0634\u0626\u0629" },
      { tier: "growth", name: "\u0627\u0644\u0646\u0645\u0648", monthlyPrice: 80, monthlyImages: 90, tagline: "\u0644\u0646\u0634\u0627\u0637 \u064A\u0646\u0645\u0648 \u0648\u064A\u062D\u062A\u0627\u062C \u062D\u0636\u0648\u0631\u0627\u064B \u0623\u0643\u0628\u0631" },
      { tier: "pro", name: "\u0627\u0644\u0627\u062D\u062A\u0631\u0627\u0641\u064A\u0629", monthlyPrice: 99, monthlyImages: 120, tagline: "\u0627\u0644\u0623\u0643\u062B\u0631 \u0637\u0644\u0628\u0627\u064B \u0644\u0644\u0623\u0639\u0645\u0627\u0644 \u0627\u0644\u0646\u0634\u0637\u0629", highlight: true },
      { tier: "business", name: "\u0627\u0644\u0623\u0639\u0645\u0627\u0644", monthlyPrice: 150, monthlyImages: 200, tagline: "\u062D\u0636\u0648\u0631 \u062A\u0633\u0648\u064A\u0642\u064A \u0645\u0643\u062B\u0651\u0641 \u0648\u0645\u062A\u0639\u062F\u062F \u0627\u0644\u0645\u0646\u0635\u0627\u062A" },
      { tier: "advanced", name: "\u0627\u0644\u0645\u062A\u0642\u062F\u0645\u0629", monthlyPrice: 199, monthlyImages: 250, tagline: "\u0623\u0642\u0635\u0649 \u0625\u0646\u062A\u0627\u062C\u064A\u0629 \u0644\u0644\u0639\u0644\u0627\u0645\u0627\u062A \u0627\u0644\u0643\u0628\u064A\u0631\u0629" }
    ];
    TOPUP_PACKAGES = [10, 20, 30, 100];
    EXTRA_IMAGE_PACKAGES = [10, 25, 50, 100];
  }
});

// server/db.ts
import { eq, desc, and, lt, sql, isNull, inArray, isNotNull, or } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { createPool } from "mysql2";
function isMonthlySubscriber(user) {
  return !!user && !!user.planTier && user.planTier !== "none";
}
function maxBrandsFor(user) {
  return isMonthlySubscriber(user) ? MAX_BRANDS_SUBSCRIBER : MAX_BRANDS_FREE;
}
async function countBusinesses(userId) {
  const db = await getDb();
  if (!db) return 0;
  const rows = await db.select().from(businesses).where(eq(businesses.userId, userId));
  return rows.length;
}
async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _pool = createPool({
        uri: process.env.DATABASE_URL,
        waitForConnections: true,
        connectionLimit: 10,
        maxIdle: 10,
        idleTimeout: 6e4,
        enableKeepAlive: true,
        keepAliveInitialDelay: 1e4
      });
      _db = drizzle(_pool);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
      _pool = null;
    }
  }
  return _db;
}
async function upsertUser(user) {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }
  try {
    const values = {
      openId: user.openId
    };
    const updateSet = {};
    const textFields = ["name", "email", "loginMethod"];
    const assignNullable = (field) => {
      const value = user[field];
      if (value === void 0) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };
    textFields.forEach(assignNullable);
    if (user.lastSignedIn !== void 0) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== void 0) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }
    if (!values.lastSignedIn) {
      values.lastSignedIn = /* @__PURE__ */ new Date();
    }
    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = /* @__PURE__ */ new Date();
    }
    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}
async function getUserByOpenId(openId) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return void 0;
  }
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : void 0;
}
async function applyPendingInviteByEmail(email) {
  if (!email) return null;
  const db = await getDb();
  if (!db) return null;
  const e = email.trim().toLowerCase();
  try {
    const rows = await db.select().from(teamInvites).where(and(eq(teamInvites.email, e), eq(teamInvites.applied, false))).limit(1);
    const invite = rows[0];
    if (!invite) return null;
    await db.update(users).set({ role: invite.role }).where(sql`lower(${users.email}) = ${e}`);
    await db.update(teamInvites).set({ applied: true }).where(eq(teamInvites.id, invite.id));
    return invite.role;
  } catch (err) {
    console.error("[Team] applyPendingInviteByEmail failed:", err);
    return null;
  }
}
async function setAccountType(userId, accountType) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ accountType }).where(eq(users.id, userId));
}
async function setActiveBrand(userId, brandId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ activeBrandId: brandId }).where(eq(users.id, userId));
}
async function incrementFreeUsed(userId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ freeUsed: sql`${users.freeUsed} + 1` }).where(eq(users.id, userId));
}
async function decrementFreeUsed(userId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ freeUsed: sql`GREATEST(${users.freeUsed} - 1, 0)` }).where(eq(users.id, userId));
}
async function topupCredit(userId, amount, note) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ creditBalance: sql`${users.creditBalance} + ${amount}` }).where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const balanceAfter = Number(fresh[0]?.creditBalance ?? 0);
  await db.insert(creditTransactions).values({
    userId,
    kind: "topup",
    amount: amount.toFixed(2),
    balanceAfter: balanceAfter.toFixed(2),
    note: note ?? `\u062A\u0639\u0628\u0626\u0629 \u0631\u0635\u064A\u062F ${amount}$`
  });
  return balanceAfter;
}
async function chargeCredit(userId, amount, contentId, note) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ creditBalance: sql`${users.creditBalance} - ${amount}` }).where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const balanceAfter = Number(fresh[0]?.creditBalance ?? 0);
  await db.insert(creditTransactions).values({
    userId,
    kind: "charge",
    amount: amount.toFixed(2),
    balanceAfter: balanceAfter.toFixed(2),
    contentId: contentId ?? null,
    note: note ?? `\u062E\u0635\u0645 \u062A\u0648\u0644\u064A\u062F ${amount}$`
  });
  return balanceAfter;
}
async function refundCredit(userId, amount, contentId, note) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  if (amount <= 0) return;
  await db.update(users).set({ creditBalance: sql`${users.creditBalance} + ${amount}` }).where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const balanceAfter = Number(fresh[0]?.creditBalance ?? 0);
  await db.insert(creditTransactions).values({
    userId,
    kind: "refund",
    amount: amount.toFixed(2),
    balanceAfter: balanceAfter.toFixed(2),
    contentId: contentId ?? null,
    note: note ?? `\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u062A\u0648\u0644\u064A\u062F \u0641\u0627\u0634\u0644 ${amount}$`
  });
  return balanceAfter;
}
async function refundQuota(userId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const u = rows[0];
  if (!u) return;
  if ((u.quotaUsed ?? 0) > 0) {
    await db.update(users).set({ quotaUsed: sql`${users.quotaUsed} - 1` }).where(eq(users.id, userId));
  } else {
    await db.update(users).set({ extraImages: sql`${users.extraImages} + 1` }).where(eq(users.id, userId));
  }
}
async function setContentCharge(id, kind, amount, units) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(contents).set({ chargeKind: kind, chargeAmount: amount.toFixed(2), chargeUnits: units }).where(eq(contents.id, id));
}
async function refundContentIfCharged(contentId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const rows = await db.select().from(contents).where(eq(contents.id, contentId)).limit(1);
  const c = rows[0];
  if (!c) return false;
  if (c.refundedAt) return false;
  const kind = c.chargeKind ?? "none";
  if (kind === "none") return false;
  const MAX_RETRIES = 2;
  if ((c.falRetries ?? 0) < MAX_RETRIES) return false;
  const claim = await db.update(contents).set({ refundedAt: /* @__PURE__ */ new Date() }).where(and(eq(contents.id, contentId), isNull(contents.refundedAt)));
  const affected = claim?.rowsAffected ?? claim?.[0]?.affectedRows ?? (Array.isArray(claim) ? claim[0]?.affectedRows : void 0);
  if (affected === 0) return false;
  const units = c.chargeUnits ?? 1;
  try {
    if (kind === "free") {
      for (let i = 0; i < units; i++) await decrementFreeUsed(c.userId);
    } else if (kind === "quota") {
      for (let i = 0; i < units; i++) await refundQuota(c.userId);
    } else if (kind === "credit") {
      const amount = Number(c.chargeAmount ?? 0);
      if (amount > 0) await refundCredit(c.userId, amount, contentId, "\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u062A\u0644\u0642\u0627\u0626\u064A \u0644\u062A\u0648\u0644\u064A\u062F \u0641\u0627\u0634\u0644");
    }
  } catch (err) {
    await db.update(contents).set({ refundedAt: null }).where(eq(contents.id, contentId));
    console.error(`[refundContentIfCharged] \u0641\u0634\u0644 \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0627\u0644\u0641\u0639\u0644\u064A (id=${contentId}):`, err);
    return false;
  }
  console.log(`[refundContentIfCharged] \u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0646\u0627\u062C\u062D (id=${contentId}, kind=${kind}, units=${units}, amount=${c.chargeAmount})`);
  return true;
}
async function markContentRefunded(contentId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(contents).set({ refundedAt: /* @__PURE__ */ new Date() }).where(and(eq(contents.id, contentId), isNull(contents.refundedAt)));
}
function addMonths(base, months) {
  const d = new Date(base);
  d.setMonth(d.getMonth() + months);
  return d;
}
async function activateSubscription(userId, tier, cycle, options = {}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const now = /* @__PURE__ */ new Date();
  const quota = quotaForCycle(tier, cycle);
  const renewsAt = cycle === "monthly" ? addMonths(now, 1) : addMonths(now, 12);
  const subscriptionEndsAt = cycle === "yearly" ? addMonths(now, 12) : null;
  const carry = options.action === "upgrade" ? Math.max(0, Math.floor(options.carryOverImages ?? 0)) : 0;
  const quotaUsed = carry > 0 ? -carry : 0;
  const recurringId = options.recurringId ?? null;
  const recurringStatus = recurringId ? "active" : "none";
  await db.update(users).set({
    planTier: tier,
    billingCycle: cycle,
    quotaTotal: quota,
    quotaUsed,
    renewsAt,
    subscriptionEndsAt,
    recurringId,
    recurringStatus,
    autoRenew: recurringId ? true : false,
    // أي ترقية/اشتراك جديد يلغي أي طلب تخفيض معلّق ويصفّر عدّاد الفشل.
    pendingDowngradeTier: "none",
    recurringFailedAttempts: 0,
    lastRecurringChargeAt: now
  }).where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return fresh[0];
}
async function ensureQuotaFresh(userId) {
  const db = await getDb();
  if (!db) return;
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const u = rows[0];
  if (!u || u.planTier === "none" || !u.renewsAt) return;
  const now = /* @__PURE__ */ new Date();
  if (now < new Date(u.renewsAt)) return;
  if (u.billingCycle === "yearly") {
    if (u.subscriptionEndsAt && now >= new Date(u.subscriptionEndsAt)) {
      await db.update(users).set({ planTier: "none", billingCycle: "none", quotaTotal: 0, quotaUsed: 0, renewsAt: null, subscriptionEndsAt: null }).where(eq(users.id, userId));
    }
    return;
  }
  const { renewed, nextRenewsAt } = computeMonthlyRenewal(new Date(u.renewsAt), now);
  if (renewed) {
    await db.update(users).set({ quotaUsed: 0, renewsAt: nextRenewsAt }).where(eq(users.id, userId));
  }
}
async function consumeQuota(userId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const u = rows[0];
  if (!u) throw new Error("User not found");
  const source = consumeQuotaSource(u.quotaTotal, u.quotaUsed, u.extraImages);
  if (source === "quota") {
    await db.update(users).set({ quotaUsed: sql`${users.quotaUsed} + 1` }).where(eq(users.id, userId));
  } else if (source === "extra") {
    await db.update(users).set({ extraImages: sql`${users.extraImages} - 1` }).where(eq(users.id, userId));
  } else {
    throw new Error("\u0644\u0627 \u062A\u0648\u062C\u062F \u062D\u0635\u0629 \u0645\u062A\u0627\u062D\u0629");
  }
}
async function buyExtraImages(userId, count) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ extraImages: sql`${users.extraImages} + ${count}` }).where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return fresh[0]?.extraImages ?? 0;
}
async function listCreditTransactions(userId) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(creditTransactions).where(eq(creditTransactions.userId, userId)).orderBy(desc(creditTransactions.createdAt)).limit(100);
}
async function listBusinesses(userId) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(businesses).where(eq(businesses.userId, userId)).orderBy(desc(businesses.updatedAt));
}
async function getBusinessByUser(userId) {
  const db = await getDb();
  if (!db) return void 0;
  const u = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const activeId = u[0]?.activeBrandId;
  if (activeId) {
    const active = await db.select().from(businesses).where(and(eq(businesses.userId, userId), eq(businesses.id, activeId))).limit(1);
    if (active.length > 0) return active[0];
  }
  const result = await db.select().from(businesses).where(eq(businesses.userId, userId)).orderBy(desc(businesses.updatedAt)).limit(1);
  return result.length > 0 ? result[0] : void 0;
}
async function getBusinessById(userId, brandId) {
  const db = await getDb();
  if (!db) return void 0;
  const result = await db.select().from(businesses).where(and(eq(businesses.userId, userId), eq(businesses.id, brandId))).limit(1);
  return result.length > 0 ? result[0] : void 0;
}
async function createBusiness(userId, data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const res = await db.insert(businesses).values({ ...data, userId }).$returningId();
  const insertedId = Array.isArray(res) ? res[0]?.id : void 0;
  if (insertedId == null || Number.isNaN(Number(insertedId))) {
    throw new Error("\u062A\u0639\u0630\u0651\u0631 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 (\u0645\u0639\u0631\u0651\u0641 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D)");
  }
  const created = await db.select().from(businesses).where(eq(businesses.id, Number(insertedId))).limit(1);
  return created[0];
}
async function updateBusiness(userId, brandId, data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(businesses).set({ ...data }).where(and(eq(businesses.userId, userId), eq(businesses.id, brandId)));
  const updated = await db.select().from(businesses).where(eq(businesses.id, brandId)).limit(1);
  return updated[0];
}
async function deleteBusiness(userId, brandId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(businesses).where(and(eq(businesses.userId, userId), eq(businesses.id, brandId)));
}
async function listProducts(userId, businessId) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(products).where(and(eq(products.userId, userId), eq(products.businessId, businessId))).orderBy(desc(products.updatedAt));
}
async function getProductById(userId, productId) {
  const db = await getDb();
  if (!db) return void 0;
  const rows = await db.select().from(products).where(and(eq(products.userId, userId), eq(products.id, productId))).limit(1);
  return rows.length > 0 ? rows[0] : void 0;
}
async function createProduct(userId, data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const res = await db.insert(products).values({ ...data, userId }).$returningId();
  const insertedId = Array.isArray(res) ? res[0]?.id : void 0;
  if (insertedId == null || Number.isNaN(Number(insertedId))) {
    throw new Error("\u062A\u0639\u0630\u0651\u0631 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0639\u0646\u0635\u0631 (\u0645\u0639\u0631\u0651\u0641 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D)");
  }
  const created = await db.select().from(products).where(eq(products.id, Number(insertedId))).limit(1);
  return created[0];
}
async function updateProduct(userId, productId, data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(products).set({ ...data }).where(and(eq(products.userId, userId), eq(products.id, productId)));
  const updated = await db.select().from(products).where(eq(products.id, productId)).limit(1);
  return updated[0];
}
async function deleteProduct(userId, productId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(products).where(and(eq(products.userId, userId), eq(products.id, productId)));
}
async function setBusinessContactDefaults(userId, businessId, data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const patch = {};
  if (data.defaultPhone !== void 0) patch.defaultPhone = data.defaultPhone;
  if (data.defaultWebsite !== void 0) patch.defaultWebsite = data.defaultWebsite;
  if (Object.keys(patch).length === 0) return;
  await db.update(businesses).set(patch).where(and(eq(businesses.userId, userId), eq(businesses.id, businessId)));
}
async function createContent(data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const res = await db.insert(contents).values(data).$returningId();
  const insertedId = Array.isArray(res) ? res[0]?.id : void 0;
  if (insertedId == null || Number.isNaN(Number(insertedId))) {
    throw new Error("\u062A\u0639\u0630\u0651\u0631 \u0625\u0646\u0634\u0627\u0621 \u0633\u062C\u0644 \u0627\u0644\u0645\u062D\u062A\u0648\u0649 (\u0645\u0639\u0631\u0651\u0641 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D)");
  }
  const created = await db.select().from(contents).where(eq(contents.id, Number(insertedId))).limit(1);
  return created[0];
}
async function listContents(userId, opts) {
  const db = await getDb();
  if (!db) return { items: [], nextCursor: null };
  const limit = Math.min(60, Math.max(1, opts?.limit ?? 24));
  const conds = [eq(contents.userId, userId)];
  if (opts?.businessId != null) {
    conds.push(
      or(eq(contents.businessId, opts.businessId), isNull(contents.businessId))
    );
  }
  if (opts?.cursor != null) conds.push(lt(contents.id, opts.cursor));
  const rows = await db.select().from(contents).where(and(...conds)).orderBy(desc(contents.id)).limit(limit + 1);
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const nextCursor = hasMore ? items[items.length - 1].id : null;
  return { items, nextCursor };
}
async function getPublishStatesForContents(userId, contentIds) {
  const result = /* @__PURE__ */ new Map();
  if (contentIds.length === 0) return result;
  const db = await getDb();
  if (!db) return result;
  const rows = await db.select({
    contentId: scheduledPosts.contentId,
    status: scheduledPosts.status,
    postType: scheduledPosts.postType,
    scheduledAt: scheduledPosts.scheduledAt,
    platforms: scheduledPosts.platforms,
    createdAt: scheduledPosts.createdAt
  }).from(scheduledPosts).where(
    and(
      eq(scheduledPosts.userId, userId),
      inArray(scheduledPosts.contentId, contentIds)
    )
  );
  const rank = (s) => {
    if (s === "posted") return 4;
    if (s === "scheduled") return 3;
    if (s === "queued" || s === "posting") return 2;
    return 1;
  };
  const parsePlatforms = (raw) => {
    if (!raw) return [];
    try {
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.map((x) => String(x)) : [];
    } catch {
      return [];
    }
  };
  const best = /* @__PURE__ */ new Map();
  const platformsByContent = /* @__PURE__ */ new Map();
  for (const r of rows) {
    const cid = r.contentId;
    if (cid == null) continue;
    const set = platformsByContent.get(cid) ?? /* @__PURE__ */ new Set();
    for (const p of parsePlatforms(r.platforms)) set.add(p);
    platformsByContent.set(cid, set);
    const rv = rank(String(r.status));
    const cur = best.get(cid);
    const schedFor = r.scheduledAt instanceof Date ? r.scheduledAt.getTime() : null;
    if (!cur || rv > cur.rankVal) {
      best.set(cid, { rankVal: rv, status: String(r.status), scheduledFor: schedFor });
    }
  }
  for (const cid of contentIds) {
    const b = best.get(cid);
    const platforms = Array.from(platformsByContent.get(cid) ?? []);
    if (!b) {
      result.set(cid, { publishState: "unpublished", scheduledFor: null, publishedPlatforms: platforms });
      continue;
    }
    let publishState = "unpublished";
    if (b.status === "posted") publishState = "published";
    else if (b.status === "scheduled") publishState = "scheduled";
    else if (b.status === "queued" || b.status === "posting") publishState = "queued";
    else publishState = "unpublished";
    result.set(cid, {
      publishState,
      scheduledFor: publishState === "scheduled" ? b.scheduledFor : null,
      publishedPlatforms: platforms
    });
  }
  return result;
}
async function getContent(userId, id) {
  const db = await getDb();
  if (!db) return void 0;
  const result = await db.select().from(contents).where(and(eq(contents.userId, userId), eq(contents.id, id))).limit(1);
  return result.length > 0 ? result[0] : void 0;
}
async function createScheduledPost(userId, data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const res = await db.insert(scheduledPosts).values({ ...data, userId }).$returningId();
  const insertedId = Array.isArray(res) ? res[0]?.id : void 0;
  if (insertedId == null) throw new Error("\u062A\u0639\u0630\u0651\u0631 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u0645\u0646\u0634\u0648\u0631");
  const created = await db.select().from(scheduledPosts).where(eq(scheduledPosts.id, Number(insertedId))).limit(1);
  return created[0];
}
async function listScheduledPosts(userId, businessId) {
  const db = await getDb();
  if (!db) return [];
  const conds = [eq(scheduledPosts.userId, userId)];
  if (businessId != null) conds.push(eq(scheduledPosts.businessId, businessId));
  return db.select().from(scheduledPosts).where(and(...conds)).orderBy(desc(scheduledPosts.createdAt)).limit(100);
}
async function setBusinessZernioProfile(userId, businessId, zernioProfileId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(businesses).set({ zernioProfileId }).where(and(eq(businesses.userId, userId), eq(businesses.id, businessId)));
}
async function getScheduledPostById(id, userId) {
  const db = await getDb();
  if (!db) return null;
  const conds = [eq(scheduledPosts.id, id)];
  if (userId != null) conds.push(eq(scheduledPosts.userId, userId));
  const rows = await db.select().from(scheduledPosts).where(and(...conds)).limit(1);
  return rows[0] ?? null;
}
async function updateScheduledPostStatus(id, data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const patch = { status: data.status };
  if (data.zernioPostId !== void 0) patch.zernioPostId = data.zernioPostId;
  if (data.errorMessage !== void 0) patch.errorMessage = data.errorMessage;
  if (data.postedAt !== void 0) patch.postedAt = data.postedAt;
  if (data.platformResults !== void 0) patch.platformResults = data.platformResults;
  await db.update(scheduledPosts).set(patch).where(eq(scheduledPosts.id, id));
}
async function getScheduledPostByZernioId(zernioPostId) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(scheduledPosts).where(eq(scheduledPosts.zernioPostId, zernioPostId)).limit(1);
  return rows[0] ?? null;
}
async function applyWebhookToPost(zernioPostId, data) {
  const db = await getDb();
  if (!db) return 0;
  const patch = { status: data.status };
  if (data.platformResults !== void 0) patch.platformResults = data.platformResults;
  if (data.errorMessage !== void 0) patch.errorMessage = data.errorMessage;
  if (data.postedAt !== void 0) patch.postedAt = data.postedAt;
  const res = await db.update(scheduledPosts).set(patch).where(eq(scheduledPosts.zernioPostId, zernioPostId));
  const affected = res?.rowsAffected ?? res?.affectedRows ?? (Array.isArray(res) ? res[0]?.affectedRows : void 0) ?? 0;
  return Number(affected);
}
async function claimScheduledPost(id, fromStatus) {
  const db = await getDb();
  if (!db) return false;
  const res = await db.update(scheduledPosts).set({ status: "posting" }).where(and(eq(scheduledPosts.id, id), eq(scheduledPosts.status, fromStatus)));
  const affected = res?.rowsAffected ?? res?.affectedRows ?? (Array.isArray(res) ? res[0]?.affectedRows : void 0) ?? 0;
  return Number(affected) > 0;
}
async function listDuePostsForDispatch(limit = 10) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(scheduledPosts).where(eq(scheduledPosts.status, "queued")).orderBy(scheduledPosts.createdAt).limit(limit);
}
async function updateContentImage(userId, id, data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  let finalStatus = data.status;
  let finalUrl = data.resultImageUrl ?? null;
  let finalKey = data.resultImageKey ?? null;
  if (finalStatus === "done" && !(typeof finalUrl === "string" && finalUrl.startsWith("/r2-storage/"))) {
    console.error(
      `[updateContentImage] \u0631\u0641\u0636 \u062D\u0641\u0638 done \u0644\u0635\u0648\u0631\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629 (id=${id}, url=${finalUrl}) \u2014 \u062A\u062D\u0648\u064A\u0644 \u0625\u0644\u0649 failed`
    );
    finalStatus = "failed";
    finalUrl = null;
    finalKey = null;
  }
  await db.update(contents).set({
    resultImageUrl: finalUrl,
    resultImageKey: finalKey,
    watermarked: data.watermarked ? 1 : 0,
    status: finalStatus,
    // نخزّن سبب الفشل فقط عند الفشل؛ ونمسحه (null) عند النجاح/الانتظار.
    errorMessage: finalStatus === "failed" ? data.errorMessage ?? null : null
  }).where(and(eq(contents.userId, userId), eq(contents.id, id)));
  if (finalStatus === "failed") {
    try {
      await refundContentIfCharged(id);
    } catch (err) {
      console.error(`[updateContentImage] \u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F (id=${id}):`, err);
    }
  }
  const updated = await db.select().from(contents).where(eq(contents.id, id)).limit(1);
  return updated[0];
}
async function setContentFalRequest(userId, id, falRequestId, falModel) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(contents).set({ falRequestId, falModel, status: "pending", falSubmittedAt: /* @__PURE__ */ new Date() }).where(and(eq(contents.userId, userId), eq(contents.id, id)));
}
async function resubmitContentFal(id, falRequestId, falModel) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(contents).set({
    falRequestId,
    falModel,
    status: "pending",
    falSubmittedAt: /* @__PURE__ */ new Date(),
    falRetries: sql`${contents.falRetries} + 1`
  }).where(eq(contents.id, id));
}
function parseCarouselSlides(raw) {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}
function collectPostMediaUrls(content) {
  const isMulti = content.type === "carousel";
  if (isMulti) {
    const slides = parseCarouselSlides(content.carouselSlides);
    const ordered = [...slides].sort((a, b) => (a.index ?? 0) - (b.index ?? 0)).map((s) => s.url).filter((u) => !!u);
    const unique = Array.from(new Set(ordered));
    if (unique.length > 0) return unique;
  }
  return content.resultImageUrl ? [content.resultImageUrl] : [];
}
async function setCarouselMeta(userId, id, slideCount, slides) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(contents).set({ slideCount, carouselSlides: JSON.stringify(slides) }).where(and(eq(contents.userId, userId), eq(contents.id, id)));
}
async function updateCarouselSlides(userId, id, slides, opts) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const isValidR2 = (u) => typeof u === "string" && u.startsWith("/r2-storage/");
  let effStatus = opts?.status;
  let effResultUrl = opts?.resultImageUrl;
  let effResultKey = opts?.resultImageKey;
  if (effStatus === "done") {
    const allSlidesValid = slides.length > 0 && slides.every((s) => isValidR2(s.url));
    const coverValid = effResultUrl === void 0 ? true : isValidR2(effResultUrl);
    if (!allSlidesValid || !coverValid) {
      console.error(
        `[updateCarouselSlides] \u0631\u0641\u0636 \u062D\u0641\u0638 done \u0644\u0643\u0627\u0631\u0648\u0633\u064A\u0644 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D (id=${id}, allSlidesValid=${allSlidesValid}, coverValid=${coverValid}) \u2014 \u062A\u062D\u0648\u064A\u0644 \u0625\u0644\u0649 failed`
      );
      effStatus = "failed";
      effResultUrl = null;
      effResultKey = null;
    }
  }
  const set = { carouselSlides: JSON.stringify(slides) };
  if (effStatus) set.status = effStatus;
  if (effStatus === "failed") set.errorMessage = opts?.errorMessage ?? null;
  else if (effStatus === "done") set.errorMessage = null;
  if (effResultUrl !== void 0) set.resultImageUrl = effResultUrl;
  if (effResultKey !== void 0) set.resultImageKey = effResultKey;
  if (opts?.falRequestId !== void 0) set.falRequestId = opts.falRequestId;
  if (opts?.falModel !== void 0) set.falModel = opts.falModel;
  await db.update(contents).set(set).where(and(eq(contents.userId, userId), eq(contents.id, id)));
  if (effStatus === "failed") {
    try {
      await refundContentIfCharged(id);
    } catch (err) {
      console.error(`[updateCarouselSlides] \u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F (id=${id}):`, err);
    }
  }
  const updated = await db.select().from(contents).where(eq(contents.id, id)).limit(1);
  return updated[0];
}
async function deleteContent(userId, id) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(contents).where(and(eq(contents.userId, userId), eq(contents.id, id)));
}
async function publishContent(userId, id, opts) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const rows = await db.select().from(contents).where(and(eq(contents.userId, userId), eq(contents.id, id))).limit(1);
  const c = rows[0];
  if (!c) throw new Error("\u0627\u0644\u062A\u0635\u0645\u064A\u0645 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F");
  const hasImage = !!c.resultImageUrl || parseCarouselSlides(c.carouselSlides).some((s) => !!s.url);
  if (c.status !== "done" || !hasImage) {
    throw new Error("\u0644\u0627 \u064A\u0645\u0643\u0646 \u0646\u0634\u0631 \u062A\u0635\u0645\u064A\u0645 \u063A\u064A\u0631 \u0645\u0643\u062A\u0645\u0644");
  }
  await db.update(contents).set({
    isPublic: 1,
    publishedAt: /* @__PURE__ */ new Date(),
    showCreator: opts.showCreator ? 1 : 0,
    creatorName: opts.showCreator ? opts.creatorName ?? null : null
  }).where(and(eq(contents.userId, userId), eq(contents.id, id)));
  const updated = await db.select().from(contents).where(eq(contents.id, id)).limit(1);
  return updated[0];
}
async function unpublishContent(userId, id) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(contents).set({ isPublic: 0, publishedAt: null }).where(and(eq(contents.userId, userId), eq(contents.id, id)));
}
async function listPublicContents(filters) {
  const db = await getDb();
  if (!db) return [];
  const conds = [eq(contents.isPublic, 1), eq(contents.status, "done")];
  if (filters?.mode) conds.push(eq(contents.mode, filters.mode));
  if (filters?.type) conds.push(eq(contents.type, filters.type));
  if (filters?.platform) conds.push(eq(contents.platform, filters.platform));
  if (filters?.cursor != null) conds.push(lt(contents.id, filters.cursor));
  const rows = await db.select({
    id: contents.id,
    idea: contents.idea,
    type: contents.type,
    mode: contents.mode,
    platform: contents.platform,
    bizField: businesses.field,
    bizHeroType: businesses.heroType,
    bizTone: businesses.tone,
    resultImageUrl: contents.resultImageUrl,
    carouselSlides: contents.carouselSlides,
    slideCount: contents.slideCount,
    showCreator: contents.showCreator,
    creatorName: contents.creatorName,
    views: contents.views,
    publishedAt: contents.publishedAt
  }).from(contents).leftJoin(businesses, eq(contents.businessId, businesses.id)).where(and(...conds)).orderBy(desc(contents.id)).limit(filters?.limit ?? 60);
  return rows;
}
async function getPublicContent(id) {
  const db = await getDb();
  if (!db) return void 0;
  const rows = await db.select({
    id: contents.id,
    idea: contents.idea,
    type: contents.type,
    mode: contents.mode,
    platform: contents.platform,
    bizField: businesses.field,
    bizHeroType: businesses.heroType,
    bizTone: businesses.tone,
    resultImageUrl: contents.resultImageUrl,
    carouselSlides: contents.carouselSlides,
    slideCount: contents.slideCount,
    showCreator: contents.showCreator,
    creatorName: contents.creatorName,
    views: contents.views,
    publishedAt: contents.publishedAt
  }).from(contents).leftJoin(businesses, eq(contents.businessId, businesses.id)).where(and(eq(contents.id, id), eq(contents.isPublic, 1), eq(contents.status, "done"))).limit(1);
  return rows.length > 0 ? rows[0] : void 0;
}
async function incrementContentViews(id) {
  const db = await getDb();
  if (!db) return;
  await db.update(contents).set({ views: sql`${contents.views} + 1` }).where(and(eq(contents.id, id), eq(contents.isPublic, 1)));
}
async function listSocialConnections(userId, businessId) {
  const db = await getDb();
  if (!db) return [];
  const conds = [eq(socialConnections.userId, userId)];
  if (businessId != null) conds.push(eq(socialConnections.businessId, businessId));
  return db.select().from(socialConnections).where(and(...conds)).orderBy(desc(socialConnections.createdAt));
}
async function upsertSocialConnection(userId, platform, data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const bizConds = [eq(socialConnections.userId, userId), eq(socialConnections.platform, platform)];
  if (data?.businessId != null) bizConds.push(eq(socialConnections.businessId, data.businessId));
  else bizConds.push(isNull(socialConnections.businessId));
  const existing = await db.select().from(socialConnections).where(and(...bizConds)).limit(1);
  if (existing.length > 0) {
    await db.update(socialConnections).set({
      status: data?.status ?? existing[0].status,
      accountName: data?.accountName ?? existing[0].accountName,
      laterProfileId: data?.laterProfileId ?? existing[0].laterProfileId,
      zernioAccountId: data?.zernioAccountId ?? existing[0].zernioAccountId
    }).where(eq(socialConnections.id, existing[0].id));
    return existing[0].id;
  }
  const inserted = await db.insert(socialConnections).values({
    userId,
    businessId: data?.businessId ?? null,
    platform,
    status: data?.status ?? "pending",
    accountName: data?.accountName ?? null,
    laterProfileId: data?.laterProfileId ?? null,
    zernioAccountId: data?.zernioAccountId ?? null
  });
  return Number(inserted.insertId);
}
async function removeSocialConnection(userId, platform, businessId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const conds = [eq(socialConnections.userId, userId), eq(socialConnections.platform, platform)];
  if (businessId != null) conds.push(eq(socialConnections.businessId, businessId));
  else conds.push(isNull(socialConnections.businessId));
  await db.delete(socialConnections).where(and(...conds));
}
async function markSocialConnectionStatus(platform, status, zernioAccountId) {
  const db = await getDb();
  if (!db) return 0;
  const newStatus = status === "connected" ? "connected" : "error";
  const conds = [eq(socialConnections.platform, platform)];
  if (zernioAccountId) conds.push(eq(socialConnections.zernioAccountId, zernioAccountId));
  const res = await db.update(socialConnections).set({ status: newStatus }).where(and(...conds));
  const affected = res?.rowsAffected ?? res?.affectedRows ?? (Array.isArray(res) ? res[0]?.affectedRows : void 0) ?? 0;
  return Number(affected);
}
async function setNotifyOnComplete(userId, enabled) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ notifyOnComplete: enabled }).where(eq(users.id, userId));
}
async function listPendingContents(limit = 25) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(contents).where(eq(contents.status, "pending")).orderBy(contents.createdAt).limit(limit);
}
function lastCarouselActivityAt(slides, fallbackMs) {
  if (!Array.isArray(slides) || slides.length === 0) return fallbackMs;
  let latest = -1;
  for (const s of slides) {
    if (typeof s?.submittedAt === "number" && Number.isFinite(s.submittedAt) && s.submittedAt > latest) {
      latest = s.submittedAt;
    }
  }
  return latest > 0 ? latest : fallbackMs;
}
function isMultiSlideStale(args) {
  const { slides, createdAtMs, nowMs, maxInactiveMs } = args;
  const lastActivity = lastCarouselActivityAt(slides, createdAtMs);
  return nowMs - lastActivity >= maxInactiveMs;
}
async function failStaleContents(maxAgeMinutes = 20) {
  const db = await getDb();
  if (!db) return 0;
  const now = Date.now();
  const maxInactiveMs = maxAgeMinutes * 60 * 1e3;
  const cutoff = new Date(now - maxInactiveMs);
  const singleStale = await db.select({ id: contents.id }).from(contents).where(
    and(
      eq(contents.status, "pending"),
      sql`${contents.type} != 'carousel'`,
      sql`${contents.createdAt} < ${cutoff}`
    )
  );
  const multiPending = await db.select({ id: contents.id, carouselSlides: contents.carouselSlides, createdAt: contents.createdAt }).from(contents).where(
    and(
      eq(contents.status, "pending"),
      sql`${contents.type} = 'carousel'`
    )
  );
  const multiStaleIds = multiPending.filter(
    (row) => isMultiSlideStale({
      slides: parseCarouselSlides(row.carouselSlides),
      createdAtMs: row.createdAt ? new Date(row.createdAt).getTime() : now,
      nowMs: now,
      maxInactiveMs
    })
  ).map((row) => row.id);
  const staleIds = [...singleStale.map((r) => r.id), ...multiStaleIds];
  if (staleIds.length === 0) return 0;
  await db.update(contents).set({ status: "failed" }).where(and(eq(contents.status, "pending"), inArray(contents.id, staleIds)));
  for (const sid of staleIds) {
    try {
      await refundContentIfCharged(sid);
    } catch (err) {
      console.error(`[failStaleContents] \u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F (id=${sid}):`, err);
    }
  }
  return staleIds.length;
}
async function refundFinalFailedContents(maxRetries = 2, limit = 20) {
  const db = await getDb();
  if (!db) return 0;
  const rows = await db.select({ id: contents.id }).from(contents).where(
    and(
      eq(contents.status, "failed"),
      sql`${contents.falRetries} >= ${maxRetries}`,
      isNull(contents.refundedAt),
      isNotNull(contents.chargeKind),
      sql`${contents.chargeKind} <> 'none'`
    )
  ).orderBy(contents.createdAt).limit(limit);
  let refunded = 0;
  for (const r of rows) {
    try {
      const ok = await refundContentIfCharged(r.id);
      if (ok) refunded++;
    } catch (err) {
      console.error(`[refundFinalFailedContents] \u062A\u0639\u0630\u0651\u0631 \u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0627\u0644\u0633\u062C\u0644 ${r.id}:`, err);
    }
  }
  return refunded;
}
async function bumpFalRetries(id) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(contents).set({ falRetries: sql`${contents.falRetries} + 1` }).where(eq(contents.id, id));
}
async function listRetryableFailedContents(maxRetries = 2, maxAgeHours = 24, limit = 5) {
  const db = await getDb();
  if (!db) return [];
  const cutoff = new Date(Date.now() - maxAgeHours * 60 * 60 * 1e3);
  return db.select().from(contents).where(
    and(
      eq(contents.status, "failed"),
      lt(contents.falRetries, maxRetries),
      sql`${contents.prompt} IS NOT NULL AND ${contents.prompt} != ''`,
      sql`${contents.createdAt} >= ${cutoff}`
    )
  ).orderBy(contents.createdAt).limit(limit);
}
async function listContentsAwaitingNotify(limit = 25, maxAgeMinutes = 30) {
  const db = await getDb();
  if (!db) return [];
  const cutoff = new Date(Date.now() - maxAgeMinutes * 60 * 1e3);
  const rows = await db.select({
    contentId: contents.id,
    userId: contents.userId,
    type: contents.type,
    platform: contents.platform,
    status: contents.status,
    refundedAt: contents.refundedAt,
    openId: users.openId,
    userName: users.name,
    notifyOnComplete: users.notifyOnComplete
  }).from(contents).innerJoin(users, eq(contents.userId, users.id)).where(
    and(
      inArray(contents.status, ["done", "failed"]),
      isNull(contents.notifiedAt),
      eq(users.notifyOnComplete, true),
      sql`${contents.createdAt} >= ${cutoff}`
    )
  ).orderBy(contents.createdAt).limit(limit);
  return rows;
}
async function markContentNotified(contentId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(contents).set({ notifiedAt: /* @__PURE__ */ new Date() }).where(eq(contents.id, contentId));
}
async function getContentById(contentId) {
  const db = await getDb();
  if (!db) return void 0;
  const result = await db.select().from(contents).where(eq(contents.id, contentId)).limit(1);
  return result.length > 0 ? result[0] : void 0;
}
async function savePushSubscription(sub) {
  const db = await getDb();
  if (!db) return;
  await db.insert(pushSubscriptions).values(sub).onDuplicateKeyUpdate({
    set: { userId: sub.userId, p256dh: sub.p256dh, auth: sub.auth }
  });
}
async function deletePushSubscription(endpoint) {
  const db = await getDb();
  if (!db) return;
  await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint));
}
async function listPushSubscriptionsForUser(userId) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId));
}
async function listAllPushSubscriptions() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(pushSubscriptions);
}
async function createPayment(row) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const res = await db.insert(payments).values(row);
  const header = Array.isArray(res) ? res[0] : res;
  return Number(header?.insertId ?? 0);
}
async function getPaymentById(id) {
  const db = await getDb();
  if (!db) return void 0;
  const rows = await db.select().from(payments).where(eq(payments.id, id)).limit(1);
  return rows.length > 0 ? rows[0] : void 0;
}
async function updatePayment(id, patch) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(payments).set(patch).where(eq(payments.id, id));
}
async function markPaymentFulfilled(id) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const res = await db.update(payments).set({ status: "paid", fulfilled: true }).where(and(eq(payments.id, id), eq(payments.fulfilled, false)));
  const header = Array.isArray(res) ? res[0] : res;
  return Number(header?.affectedRows ?? 0) > 0;
}
async function listPayments(userId) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(payments).where(eq(payments.userId, userId)).orderBy(desc(payments.createdAt)).limit(100);
}
async function getUserById(userId) {
  const db = await getDb();
  if (!db) return void 0;
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return rows.length > 0 ? rows[0] : void 0;
}
async function setAutoRenew(userId, autoRenew) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ autoRenew }).where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return fresh[0];
}
async function setRecurringStatus(userId, status) {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set({ recurringStatus: status }).where(eq(users.id, userId));
}
async function setPendingDowngrade(userId, tier) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ pendingDowngradeTier: tier }).where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return fresh[0];
}
async function applyRecurringRenewal(userId, chargedAt) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const u = rows[0];
  if (!u || !u.planTier || u.planTier === "none") return void 0;
  const quota = quotaForCycle(u.planTier, "monthly");
  await db.update(users).set({
    quotaTotal: quota,
    quotaUsed: 0,
    renewsAt: addMonths(chargedAt, 1),
    lastRecurringChargeAt: chargedAt,
    recurringFailedAttempts: 0,
    recurringStatus: "active"
  }).where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return fresh[0];
}
async function applyDowngrade(userId, newTier, effectiveAt) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const quota = quotaForCycle(newTier, "monthly");
  await db.update(users).set({
    planTier: newTier,
    billingCycle: "monthly",
    quotaTotal: quota,
    quotaUsed: 0,
    renewsAt: addMonths(effectiveAt, 1),
    lastRecurringChargeAt: effectiveAt,
    recurringFailedAttempts: 0,
    recurringStatus: "active",
    pendingDowngradeTier: "none"
  }).where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return fresh[0];
}
async function incrementRecurringFailure(userId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ recurringFailedAttempts: sql`${users.recurringFailedAttempts} + 1`, recurringStatus: "failed" }).where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return fresh[0]?.recurringFailedAttempts ?? 0;
}
async function downgradeToFree(userId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({
    planTier: "none",
    billingCycle: "none",
    quotaTotal: 0,
    quotaUsed: 0,
    renewsAt: null,
    subscriptionEndsAt: null,
    recurringId: null,
    recurringStatus: "none",
    autoRenew: false,
    pendingDowngradeTier: "none",
    recurringFailedAttempts: 0
  }).where(eq(users.id, userId));
  const fresh = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return fresh[0];
}
async function listActiveRecurringUsers() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(users).where(and(isNotNull(users.recurringId), inArray(users.recurringStatus, ["active", "failed"])));
}
async function listDueMonthlyRecurringUsers(now) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(users).where(
    and(
      isNotNull(users.recurringId),
      eq(users.billingCycle, "monthly"),
      isNotNull(users.renewsAt),
      lt(users.renewsAt, now)
    )
  );
}
async function markRenewalReminderSent(userId, at) {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set({ lastRenewalReminderAt: at }).where(eq(users.id, userId));
}
async function getAllSettings() {
  const merged = { ...SETTING_DEFAULTS };
  const db = await getDb();
  if (!db) return merged;
  const rows = await db.select().from(systemSettings);
  for (const r of rows) merged[r.settingKey] = r.settingValue;
  return merged;
}
async function getSetting(key) {
  const db = await getDb();
  if (db) {
    const rows = await db.select().from(systemSettings).where(eq(systemSettings.settingKey, key)).limit(1);
    if (rows.length > 0) return rows[0].settingValue;
  }
  return SETTING_DEFAULTS[key];
}
async function getSettingNumber(key, fallback) {
  const v = await getSetting(key);
  const n = v != null ? Number(v) : NaN;
  return Number.isFinite(n) ? n : fallback;
}
async function setSetting(key, value, updatedBy) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(systemSettings).values({ settingKey: key, settingValue: value, updatedBy: updatedBy ?? null }).onDuplicateKeyUpdate({ set: { settingValue: value, updatedBy: updatedBy ?? null } });
}
async function getFreeConfig() {
  const enabled = await getSetting("freeTrialEnabled") !== "0";
  const limit = await getSettingNumber("freeLimit", FREE_LIMIT);
  const safeLimit = Number.isFinite(limit) && limit >= 0 ? Math.floor(limit) : FREE_LIMIT;
  return { enabled, limit: safeLimit, effectiveLimit: enabled ? safeLimit : 0 };
}
function deriveIpPrefix(ip) {
  if (!ip) return "";
  const clean2 = ip.trim();
  if (clean2.includes(":")) {
    return clean2.split(":").slice(0, 4).join(":");
  }
  const parts = clean2.split(".");
  if (parts.length === 4) return parts.slice(0, 3).join(".") + ".0/24";
  return clean2;
}
async function countFreeAccountsByFingerprint(fingerprint, excludeUserId) {
  const db = await getDb();
  if (!db || !fingerprint) return 0;
  const rows = await db.selectDistinct({ userId: freeGrantSignals.userId }).from(freeGrantSignals).where(and(eq(freeGrantSignals.fingerprint, fingerprint), sql`${freeGrantSignals.userId} <> ${excludeUserId}`));
  return rows.length;
}
async function countFreeAccountsByIpPrefix(ipPrefix, excludeUserId) {
  const db = await getDb();
  if (!db || !ipPrefix) return 0;
  const rows = await db.selectDistinct({ userId: freeGrantSignals.userId }).from(freeGrantSignals).where(and(eq(freeGrantSignals.ipPrefix, ipPrefix), sql`${freeGrantSignals.userId} <> ${excludeUserId}`));
  return rows.length;
}
async function hasFreeGrantSignal(userId) {
  const db = await getDb();
  if (!db) return false;
  const rows = await db.select({ id: freeGrantSignals.id }).from(freeGrantSignals).where(eq(freeGrantSignals.userId, userId)).limit(1);
  return rows.length > 0;
}
async function recordFreeGrantSignal(userId, fingerprint, ip) {
  const db = await getDb();
  if (!db) return;
  const ipPrefix = deriveIpPrefix(ip);
  await db.insert(freeGrantSignals).values({
    userId,
    fingerprint: fingerprint || "unknown",
    ip: ip || "unknown",
    ipPrefix: ipPrefix || "unknown"
  });
}
async function evaluateFreeAbuse(params) {
  const { userId, fingerprint, ip } = params;
  const enabled = await getSetting("freeAbuseEnabled") !== "0";
  if (!enabled) {
    return { blocked: false, reason: null, fingerprintCount: 0, ipCount: 0 };
  }
  if (await hasFreeGrantSignal(userId)) {
    return { blocked: false, reason: null, fingerprintCount: 0, ipCount: 0 };
  }
  const maxPerFp = await getSettingNumber("freeAbuseMaxPerFingerprint", 1);
  const maxPerIp = await getSettingNumber("freeAbuseMaxPerIp", 4);
  const ipPrefix = deriveIpPrefix(ip);
  const fingerprintCount = fingerprint ? await countFreeAccountsByFingerprint(fingerprint, userId) : 0;
  const ipCount = ipPrefix ? await countFreeAccountsByIpPrefix(ipPrefix, userId) : 0;
  if (fingerprint && fingerprintCount >= maxPerFp) {
    return { blocked: true, reason: "fingerprint", fingerprintCount, ipCount };
  }
  if (ipPrefix && ipCount >= maxPerIp) {
    return { blocked: true, reason: "ip", fingerprintCount, ipCount };
  }
  return { blocked: false, reason: null, fingerprintCount, ipCount };
}
async function listSuspiciousFreeGroups(minAccounts = 2, limit = 100) {
  const db = await getDb();
  if (!db) return [];
  const rows = await db.select({
    fingerprint: freeGrantSignals.fingerprint,
    ipPrefix: freeGrantSignals.ipPrefix,
    accountCount: sql`COUNT(DISTINCT ${freeGrantSignals.userId})`,
    lastSeen: sql`MAX(${freeGrantSignals.createdAt})`
  }).from(freeGrantSignals).groupBy(freeGrantSignals.fingerprint, freeGrantSignals.ipPrefix).having(sql`COUNT(DISTINCT ${freeGrantSignals.userId}) >= ${minAccounts}`).orderBy(sql`COUNT(DISTINCT ${freeGrantSignals.userId}) DESC`).limit(limit);
  return rows.map((r) => ({
    fingerprint: r.fingerprint,
    ipPrefix: r.ipPrefix,
    accountCount: Number(r.accountCount),
    lastSeen: r.lastSeen
  }));
}
async function insertAppleTransaction(data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const res = await db.insert(appleTransactions).values(data);
  const header = Array.isArray(res) ? res[0] : res;
  return Number(header?.insertId ?? 0);
}
async function findAppleTransactionByTxId(transactionId) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(appleTransactions).where(eq(appleTransactions.transactionId, transactionId)).limit(1);
  return rows[0] ?? null;
}
async function markAppleTransactionFulfilled(id) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(appleTransactions).set({ fulfilled: true }).where(eq(appleTransactions.id, id));
}
async function upsertEmailUser(params) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const now = /* @__PURE__ */ new Date();
  await db.insert(users).values({
    openId: params.openId,
    name: params.name,
    email: params.email,
    passwordHash: params.passwordHash,
    loginMethod: "email",
    lastSignedIn: now
  }).onDuplicateKeyUpdate({
    set: {
      name: params.name,
      email: params.email,
      passwordHash: params.passwordHash,
      loginMethod: "email",
      lastSignedIn: now
    }
  });
}
async function setResetToken(userId, token, expiry) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ resetToken: token, resetTokenExpiry: expiry }).where(eq(users.id, userId));
}
async function getUserByResetToken(token) {
  const db = await getDb();
  if (!db) return void 0;
  const result = await db.select().from(users).where(eq(users.resetToken, token)).limit(1);
  return result.length > 0 ? result[0] : void 0;
}
async function clearResetToken(userId, newPasswordHash) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ passwordHash: newPasswordHash, resetToken: null, resetTokenExpiry: null }).where(eq(users.id, userId));
}
var FREE_LIMIT, CHARGE_PER_GENERATION, CAROUSEL_SLIDE_COUNT, CAROUSEL_CHARGE, MAX_BRANDS_SUBSCRIBER, MAX_BRANDS_FREE, _db, _pool, SETTING_DEFAULTS;
var init_db = __esm({
  "server/db.ts"() {
    "use strict";
    init_schema();
    init_env();
    init_plans();
    FREE_LIMIT = 5;
    CHARGE_PER_GENERATION = 1;
    CAROUSEL_SLIDE_COUNT = 3;
    CAROUSEL_CHARGE = CHARGE_PER_GENERATION * CAROUSEL_SLIDE_COUNT;
    MAX_BRANDS_SUBSCRIBER = 6;
    MAX_BRANDS_FREE = 1;
    _db = null;
    _pool = null;
    SETTING_DEFAULTS = {
      freeTrialEnabled: "1",
      // 1 = التجربة المجانية مفعّلة للجميع؛ 0 = موقوفة تماماً (الحاليين والجدد)
      freeLimit: String(FREE_LIMIT),
      // عدد التوليدات المجانية الترحيبية
      extraImagePrice: "1",
      // سعر الصورة الإضافية بالدولار
      adminWhatsapp: "",
      // رقم واتساب الأدمن لاستقبال الإشعارات (بصيغة دولية، مثل +9665xxxxxxxx)
      // مكافحة استغلال المجاني: الحد الأقصى لعدد الحسابات التي تأخذ مجاني من نفس بصمة الجهاز
      freeAbuseMaxPerFingerprint: "1",
      // 1 = حساب واحد مجاني لكل جهاز
      // الحد الأقصى لعدد الحسابات التي تأخذ مجاني من نفس شبكة IP (أوسع، لأن الشبكة قد تكون مشتركة)
      freeAbuseMaxPerIp: "4",
      // حتى 4 حسابات مجانية لكل شبكة (مراعاة العوائل/المكاتب)
      freeAbuseEnabled: "1"
      // 1 = تفعيل الحماية، 0 = تعطيل
    };
  }
});

// server/_core/webpush.ts
var webpush_exports = {};
__export(webpush_exports, {
  sendPushToAll: () => sendPushToAll,
  sendPushToUser: () => sendPushToUser
});
import webpush from "web-push";
function ensureConfigured() {
  if (_configured) return true;
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) {
    console.warn("[webpush] \u0645\u0641\u0627\u062A\u064A\u062D VAPID \u063A\u064A\u0631 \u0645\u0647\u064A\u0651\u0623\u0629 \u2014 \u062A\u062E\u0637\u0651\u064A \u0627\u0644\u0625\u0631\u0633\u0627\u0644.");
    return false;
  }
  const subject = process.env.VAPID_SUBJECT || "mailto:noreply@almosaem.app";
  webpush.setVapidDetails(subject, publicKey, privateKey);
  _configured = true;
  return true;
}
async function sendPushToAll(payload) {
  if (!ensureConfigured()) return { sent: 0, failed: 0 };
  const subs = await listAllPushSubscriptions();
  if (!subs.length) return { sent: 0, failed: 0 };
  const body = JSON.stringify(payload);
  let sent = 0;
  let failed = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          body
        );
        sent++;
      } catch (err) {
        failed++;
        const statusCode = err?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await deletePushSubscription(s.endpoint);
        }
      }
    })
  );
  return { sent, failed };
}
async function sendPushToUser(userId, payload) {
  if (!ensureConfigured()) return 0;
  const subs = await listPushSubscriptionsForUser(userId);
  if (!subs.length) return 0;
  const body = JSON.stringify(payload);
  let delivered = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: s.endpoint,
            keys: { p256dh: s.p256dh, auth: s.auth }
          },
          body
        );
        delivered++;
      } catch (err) {
        const statusCode = err?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await deletePushSubscription(s.endpoint);
        } else {
          console.error(`[webpush] \u0641\u0634\u0644 \u0627\u0644\u0625\u0631\u0633\u0627\u0644 \u0644\u0644\u0627\u0634\u062A\u0631\u0627\u0643 ${s.id}:`, err);
        }
      }
    })
  );
  return delivered;
}
var _configured;
var init_webpush = __esm({
  "server/_core/webpush.ts"() {
    "use strict";
    init_db();
    _configured = false;
  }
});

// server/storage.ts
var storage_exports = {};
__export(storage_exports, {
  storageGet: () => storageGet,
  storageGetSignedUrl: () => storageGetSignedUrl,
  storagePut: () => storagePut
});
import {
  S3Client as S3Client2,
  PutObjectCommand,
  GetObjectCommand as GetObjectCommand2
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
function getR2Client2() {
  if (!ENV.r2AccessKeyId || !ENV.r2SecretAccessKey || !ENV.r2AccountId) {
    throw new Error("R2 config missing: set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY");
  }
  return new S3Client2({
    region: "auto",
    endpoint: `https://${ENV.r2AccountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: ENV.r2AccessKeyId,
      secretAccessKey: ENV.r2SecretAccessKey
    }
  });
}
function normalizeKey(relKey) {
  return relKey.replace(/^\/+/, "");
}
function appendHashSuffix(relKey) {
  const hash = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  const lastDot = relKey.lastIndexOf(".");
  if (lastDot === -1) return `${relKey}_${hash}`;
  return `${relKey.slice(0, lastDot)}_${hash}${relKey.slice(lastDot)}`;
}
function signedUrlTtl() {
  const v = Number(process.env.R2_SIGNED_URL_TTL || "3600");
  return Number.isFinite(v) && v > 0 ? v : 3600;
}
async function storagePut(relKey, data, contentType = "application/octet-stream") {
  const client = getR2Client2();
  const key = appendHashSuffix(normalizeKey(relKey));
  const bucket = ENV.r2BucketName;
  const body = typeof data === "string" ? Buffer.from(data) : Buffer.from(data);
  await client.send(new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: body,
    ContentType: contentType
  }));
  const url = `/r2-storage/${key}`;
  return { key, url };
}
async function storageGet(relKey) {
  const key = normalizeKey(relKey);
  return { key, url: `/r2-storage/${key}` };
}
async function storageGetSignedUrl(relKey) {
  const key = normalizeKey(relKey);
  const publicBase = (ENV.r2PublicUrl || "").trim();
  if (publicBase) {
    const base = publicBase.replace(/\/+$/, "");
    const encodedKey = key.split("/").map(encodeURIComponent).join("/");
    return `${base}/${encodedKey}`;
  }
  const url = await getSignedUrl(
    getR2Client2(),
    new GetObjectCommand2({ Bucket: ENV.r2BucketName, Key: key }),
    { expiresIn: signedUrlTtl() }
  );
  return url;
}
var init_storage = __esm({
  "server/storage.ts"() {
    "use strict";
    init_env();
  }
});

// server/_core/index.ts
import "dotenv/config";
import express2 from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";

// shared/const.ts
var COOKIE_NAME = "app_session_id";
var ONE_YEAR_MS = 1e3 * 60 * 60 * 24 * 365;
var AXIOS_TIMEOUT_MS = 3e4;
var UNAUTHED_ERR_MSG = "Please login (10001)";
var NOT_ADMIN_ERR_MSG = "You do not have required permission (10002)";

// server/_core/oauth.ts
init_db();

// server/_core/cookies.ts
var LOCAL_HOSTS = /* @__PURE__ */ new Set(["localhost", "127.0.0.1", "::1"]);
function isIpAddress(host) {
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return true;
  return host.includes(":");
}
function isSecureRequest(req) {
  if (req.protocol === "https") return true;
  const forwardedProto = req.headers["x-forwarded-proto"];
  if (!forwardedProto) return false;
  const protoList = Array.isArray(forwardedProto) ? forwardedProto : forwardedProto.split(",");
  return protoList.some((proto) => proto.trim().toLowerCase() === "https");
}
function getSessionCookieOptions(req) {
  const hostname = req.hostname;
  const isLocal = !hostname || LOCAL_HOSTS.has(hostname) || isIpAddress(hostname);
  let domain;
  if (!isLocal) {
    const parts = hostname.split(".");
    if (parts.length >= 2) {
      domain = "." + parts.slice(-2).join(".");
    }
  }
  const secure = isSecureRequest(req);
  return {
    domain,
    httpOnly: true,
    path: "/",
    sameSite: secure ? "none" : "lax",
    secure
  };
}

// shared/_core/errors.ts
var HttpError = class extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.name = "HttpError";
  }
};
var ForbiddenError = (msg) => new HttpError(403, msg);

// server/_core/sdk.ts
init_db();
init_env();
import axios from "axios";
import { parse as parseCookieHeader } from "cookie";
import { SignJWT, jwtVerify } from "jose";
var isNonEmptyString = (value) => typeof value === "string" && value.length > 0;
var EXCHANGE_TOKEN_PATH = `/webdev.v1.WebDevAuthPublicService/ExchangeToken`;
var GET_USER_INFO_PATH = `/webdev.v1.WebDevAuthPublicService/GetUserInfo`;
var GET_USER_INFO_WITH_JWT_PATH = `/webdev.v1.WebDevAuthPublicService/GetUserInfoWithJwt`;
var OAuthService = class {
  constructor(client) {
    this.client = client;
    console.log("[OAuth] Initialized with baseURL:", ENV.oAuthServerUrl);
    if (!ENV.oAuthServerUrl) {
      console.error(
        "[OAuth] ERROR: OAUTH_SERVER_URL is not configured! Set OAUTH_SERVER_URL environment variable."
      );
    }
  }
  decodeState(state) {
    const redirectUri = atob(state);
    return redirectUri;
  }
  async getTokenByCode(code, state) {
    const payload = {
      clientId: ENV.appId,
      grantType: "authorization_code",
      code,
      redirectUri: this.decodeState(state)
    };
    const { data } = await this.client.post(
      EXCHANGE_TOKEN_PATH,
      payload
    );
    return data;
  }
  async getUserInfoByToken(token) {
    const { data } = await this.client.post(
      GET_USER_INFO_PATH,
      {
        accessToken: token.accessToken
      }
    );
    return data;
  }
};
var createOAuthHttpClient = () => axios.create({
  baseURL: ENV.oAuthServerUrl,
  timeout: AXIOS_TIMEOUT_MS
});
var SDKServer = class {
  client;
  oauthService;
  constructor(client = createOAuthHttpClient()) {
    this.client = client;
    this.oauthService = new OAuthService(this.client);
  }
  deriveLoginMethod(platforms, fallback) {
    if (fallback && fallback.length > 0) return fallback;
    if (!Array.isArray(platforms) || platforms.length === 0) return null;
    const set = new Set(
      platforms.filter((p) => typeof p === "string")
    );
    if (set.has("REGISTERED_PLATFORM_EMAIL")) return "email";
    if (set.has("REGISTERED_PLATFORM_GOOGLE")) return "google";
    if (set.has("REGISTERED_PLATFORM_APPLE")) return "apple";
    if (set.has("REGISTERED_PLATFORM_MICROSOFT") || set.has("REGISTERED_PLATFORM_AZURE"))
      return "microsoft";
    if (set.has("REGISTERED_PLATFORM_GITHUB")) return "github";
    const first = Array.from(set)[0];
    return first ? first.toLowerCase() : null;
  }
  /**
   * Exchange OAuth authorization code for access token
   * @example
   * const tokenResponse = await sdk.exchangeCodeForToken(code, state);
   */
  async exchangeCodeForToken(code, state) {
    return this.oauthService.getTokenByCode(code, state);
  }
  /**
   * Get user information using access token
   * @example
   * const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);
   */
  async getUserInfo(accessToken) {
    const data = await this.oauthService.getUserInfoByToken({
      accessToken
    });
    const loginMethod = this.deriveLoginMethod(
      data?.platforms,
      data?.platform ?? data.platform ?? null
    );
    return {
      ...data,
      platform: loginMethod,
      loginMethod
    };
  }
  parseCookies(cookieHeader) {
    if (!cookieHeader) {
      return /* @__PURE__ */ new Map();
    }
    const parsed = parseCookieHeader(cookieHeader);
    return new Map(Object.entries(parsed));
  }
  getSessionSecret() {
    const secret = ENV.cookieSecret;
    return new TextEncoder().encode(secret);
  }
  /**
   * Create a session token for a Manus user openId
   * @example
   * const sessionToken = await sdk.createSessionToken(userInfo.openId);
   */
  async createSessionToken(openId, options = {}) {
    return this.signSession(
      {
        openId,
        appId: ENV.appId,
        name: options.name || ""
      },
      options
    );
  }
  async signSession(payload, options = {}) {
    const issuedAt = Date.now();
    const expiresInMs = options.expiresInMs ?? ONE_YEAR_MS;
    const expirationSeconds = Math.floor((issuedAt + expiresInMs) / 1e3);
    const secretKey = this.getSessionSecret();
    return new SignJWT({
      openId: payload.openId,
      appId: payload.appId,
      name: payload.name
    }).setProtectedHeader({ alg: "HS256", typ: "JWT" }).setExpirationTime(expirationSeconds).sign(secretKey);
  }
  async verifySession(cookieValue) {
    if (!cookieValue) {
      console.warn("[Auth] Missing session cookie");
      return null;
    }
    try {
      const secretKey = this.getSessionSecret();
      const { payload } = await jwtVerify(cookieValue, secretKey, {
        algorithms: ["HS256"]
      });
      const { openId, appId, name } = payload;
      if (!isNonEmptyString(openId) || !isNonEmptyString(appId) || !isNonEmptyString(name)) {
        console.warn("[Auth] Session payload missing required fields");
        return null;
      }
      return {
        openId,
        appId,
        name
      };
    } catch (error) {
      console.warn("[Auth] Session verification failed", String(error));
      return null;
    }
  }
  async getUserInfoWithJwt(jwtToken) {
    const payload = {
      jwtToken,
      projectId: ENV.appId
    };
    const { data } = await this.client.post(
      GET_USER_INFO_WITH_JWT_PATH,
      payload
    );
    const loginMethod = this.deriveLoginMethod(
      data?.platforms,
      data?.platform ?? data.platform ?? null
    );
    return {
      ...data,
      platform: loginMethod,
      loginMethod
    };
  }
  async authenticateRequest(req) {
    const cookies = this.parseCookies(req.headers.cookie);
    const sessionCookie = cookies.get(COOKIE_NAME);
    const session = await this.verifySession(sessionCookie);
    if (!session) {
      throw ForbiddenError("Invalid session cookie");
    }
    if (session.openId.startsWith(CRON_OPEN_ID_PREFIX)) {
      const userInfo = await this.getUserInfoWithJwt(sessionCookie ?? "");
      const taskUid = userInfo.taskUid ?? null;
      if (!taskUid) {
        throw ForbiddenError("Cron session missing task_uid");
      }
      return buildCronUser(userInfo);
    }
    const sessionUserId = session.openId;
    const signedInAt = /* @__PURE__ */ new Date();
    let user = await getUserByOpenId(sessionUserId);
    const isDirectProvider = sessionUserId.startsWith("google_") || sessionUserId.startsWith("apple_");
    if (!user && !isDirectProvider) {
      try {
        const userInfo = await this.getUserInfoWithJwt(sessionCookie ?? "");
        await upsertUser({
          openId: userInfo.openId,
          name: userInfo.name || null,
          email: userInfo.email ?? null,
          loginMethod: userInfo.loginMethod ?? userInfo.platform ?? null,
          lastSignedIn: signedInAt
        });
        user = await getUserByOpenId(userInfo.openId);
        const appliedRole = await applyPendingInviteByEmail(user?.email ?? userInfo.email ?? null);
        if (appliedRole && user) user = await getUserByOpenId(userInfo.openId);
      } catch (error) {
        console.error("[Auth] Failed to sync user from OAuth:", error);
        throw ForbiddenError("Failed to sync user info");
      }
    }
    if (!user) {
      throw ForbiddenError("User not found");
    }
    await upsertUser({
      openId: user.openId,
      lastSignedIn: signedInAt
    });
    if (user.role !== "admin" && user.role !== "mediator") {
      const appliedRole = await applyPendingInviteByEmail(user.email);
      if (appliedRole) {
        const refreshed = await getUserByOpenId(user.openId);
        if (refreshed) user = refreshed;
      }
    }
    return user;
  }
};
var CRON_OPEN_ID_PREFIX = "cron_";
function buildCronUser(userInfo) {
  const now = /* @__PURE__ */ new Date();
  return {
    id: -1,
    openId: userInfo.openId,
    name: userInfo.name || "Manus Scheduled Task",
    email: null,
    loginMethod: null,
    role: "user",
    createdAt: now,
    updatedAt: now,
    lastSignedIn: now,
    taskUid: userInfo.taskUid ?? void 0,
    isCron: true
  };
}
var sdk = new SDKServer();

// server/_core/oauth.ts
function getQueryParam(req, key) {
  const value = req.query[key];
  return typeof value === "string" ? value : void 0;
}
function registerOAuthRoutes(app) {
  app.get("/api/oauth/callback", async (req, res) => {
    const code = getQueryParam(req, "code");
    const state = getQueryParam(req, "state");
    if (!code || !state) {
      res.status(400).json({ error: "code and state are required" });
      return;
    }
    try {
      const tokenResponse = await sdk.exchangeCodeForToken(code, state);
      const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);
      if (!userInfo.openId) {
        res.status(400).json({ error: "openId missing from user info" });
        return;
      }
      await upsertUser({
        openId: userInfo.openId,
        name: userInfo.name || null,
        email: userInfo.email ?? null,
        loginMethod: userInfo.loginMethod ?? userInfo.platform ?? null,
        lastSignedIn: /* @__PURE__ */ new Date()
      });
      const sessionToken = await sdk.createSessionToken(userInfo.openId, {
        name: userInfo.name || "",
        expiresInMs: ONE_YEAR_MS
      });
      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });
      let returnTo = "/";
      try {
        const decoded = Buffer.from(state, "base64").toString("utf-8");
        if (decoded.includes("returnTo=")) {
          const url = new URL(decoded);
          const rt = url.searchParams.get("returnTo");
          if (rt) returnTo = rt;
        } else if (decoded.startsWith("{")) {
          const parsed = JSON.parse(decoded);
          if (parsed.returnTo) returnTo = parsed.returnTo;
        } else if (decoded.includes("app.postaura.ai")) {
          returnTo = "https://app.postaura.ai/app";
        }
      } catch (_) {
      }
      if (returnTo === "/") {
        const referer = req.headers.referer || "";
        const origin = req.headers.origin || "";
        const isFromApp = referer.includes("app.postaura.ai") || origin.includes("app.postaura.ai");
        if (isFromApp) {
          returnTo = "https://app.postaura.ai/app";
        }
      }
      res.redirect(302, returnTo);
    } catch (error) {
      console.error("[OAuth] Callback failed", error);
      res.status(500).json({ error: "OAuth callback failed" });
    }
  });
}

// server/_core/googleOAuth.ts
init_db();
import { OAuth2Client } from "google-auth-library";
init_env();
function getRedirectUri(req) {
  const proto = req.headers["x-forwarded-proto"] || req.protocol || "http";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost:3000";
  return `${proto}://${host}/api/auth/google/callback`;
}
function getGoogleClient(redirectUri) {
  return new OAuth2Client(
    ENV.googleClientId,
    ENV.googleClientSecret,
    redirectUri
  );
}
function encodeState(redirectUri, returnTo) {
  return Buffer.from(JSON.stringify({ redirectUri, returnTo: returnTo ?? null })).toString("base64");
}
function decodeState(state) {
  try {
    const parsed = JSON.parse(Buffer.from(state, "base64").toString());
    if (parsed && typeof parsed === "object" && typeof parsed.redirectUri === "string") {
      return {
        redirectUri: parsed.redirectUri,
        returnTo: typeof parsed.returnTo === "string" ? parsed.returnTo : null
      };
    }
  } catch {
    try {
      const legacyUri = Buffer.from(state, "base64").toString();
      if (legacyUri.startsWith("http")) {
        return { redirectUri: legacyUri, returnTo: null };
      }
    } catch {
    }
  }
  return { redirectUri: "", returnTo: null };
}
function registerGoogleOAuthRoutes(app) {
  app.get("/api/auth/google", (req, res) => {
    if (!ENV.googleClientId || !ENV.googleClientSecret) {
      res.status(503).json({ error: "Google OAuth is not configured" });
      return;
    }
    const redirectUri = getRedirectUri(req);
    const client = getGoogleClient(redirectUri);
    const returnTo = typeof req.query.returnTo === "string" ? req.query.returnTo : void 0;
    const url = client.generateAuthUrl({
      access_type: "offline",
      scope: ["openid", "email", "profile"],
      prompt: "select_account",
      state: encodeState(redirectUri, returnTo)
    });
    res.redirect(302, url);
  });
  app.get("/api/auth/google/callback", async (req, res) => {
    const code = typeof req.query.code === "string" ? req.query.code : void 0;
    const error = typeof req.query.error === "string" ? req.query.error : void 0;
    if (error) {
      console.error("[Google OAuth] User denied access:", error);
      res.redirect(302, "/?auth_error=google_denied");
      return;
    }
    if (!code) {
      res.status(400).json({ error: "Missing authorization code" });
      return;
    }
    try {
      const stateRaw = typeof req.query.state === "string" ? req.query.state : "";
      const { redirectUri, returnTo } = stateRaw ? decodeState(stateRaw) : { redirectUri: getRedirectUri(req), returnTo: null };
      const finalRedirectUri = redirectUri || getRedirectUri(req);
      const client = getGoogleClient(finalRedirectUri);
      const { tokens } = await client.getToken(code);
      client.setCredentials(tokens);
      const ticket = await client.verifyIdToken({
        idToken: tokens.id_token,
        audience: ENV.googleClientId
      });
      const payload = ticket.getPayload();
      if (!payload || !payload.sub) {
        res.status(400).json({ error: "Invalid Google token payload" });
        return;
      }
      const openId = `google_${payload.sub}`;
      const name = payload.name || payload.email?.split("@")[0] || "\u0645\u0633\u062A\u062E\u062F\u0645";
      const email = payload.email ?? null;
      await upsertUser({
        openId,
        name,
        email,
        loginMethod: "google",
        lastSignedIn: /* @__PURE__ */ new Date()
      });
      const sessionToken = await sdk.createSessionToken(openId, {
        name,
        expiresInMs: ONE_YEAR_MS
      });
      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });
      const destination = returnTo && returnTo.startsWith("https://") ? returnTo : "/app";
      res.redirect(302, destination);
    } catch (err) {
      console.error("[Google OAuth] Callback failed:", err);
      res.redirect(302, "/?auth_error=google_failed");
    }
  });
}

// server/_core/appleOAuth.ts
init_db();
import { createRemoteJWKSet, jwtVerify as jwtVerify2 } from "jose";
init_env();
var APPLE_AUTH_URL = "https://appleid.apple.com/auth/authorize";
var APPLE_TOKEN_URL = "https://appleid.apple.com/auth/token";
var APPLE_ISSUER = "https://appleid.apple.com";
var APPLE_JWKS_URL = "https://appleid.apple.com/auth/keys";
var appleJwks = createRemoteJWKSet(new URL(APPLE_JWKS_URL));
function appleConfigured() {
  return !!(ENV.appleSignInClientId && ENV.appleSignInTeamId && ENV.appleSignInKeyId && ENV.appleSignInPrivateKey && ENV.appleSignInRedirectUri);
}
async function generateAppleClientSecret() {
  const { SignJWT: SignJWT3, importPKCS8 } = await import("jose");
  const pemKey = ENV.appleSignInPrivateKey.replace(/\\n/g, "\n");
  const privateKey = await importPKCS8(pemKey, "ES256");
  const now = Math.floor(Date.now() / 1e3);
  return new SignJWT3({}).setProtectedHeader({ alg: "ES256", kid: ENV.appleSignInKeyId }).setIssuer(ENV.appleSignInTeamId).setIssuedAt(now).setExpirationTime(now + 15777e3).setAudience(APPLE_ISSUER).setSubject(ENV.appleSignInClientId).sign(privateKey);
}
async function exchangeCodeForTokens(code) {
  const clientSecret = await generateAppleClientSecret();
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: ENV.appleSignInRedirectUri,
    client_id: ENV.appleSignInClientId,
    client_secret: clientSecret
  });
  const response = await fetch(APPLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString()
  });
  if (!response.ok) {
    const text2 = await response.text();
    throw new Error(`Apple token exchange failed (${response.status}): ${text2}`);
  }
  return await response.json();
}
function extractNameFromUserField(userRaw) {
  if (typeof userRaw !== "string" || userRaw.length === 0) return null;
  try {
    const parsed = JSON.parse(userRaw);
    const first = parsed.name?.firstName?.trim() ?? "";
    const last = parsed.name?.lastName?.trim() ?? "";
    const full = `${first} ${last}`.trim();
    return full.length > 0 ? full : null;
  } catch {
    return null;
  }
}
function encodeAppleState(returnTo) {
  return Buffer.from(JSON.stringify({ provider: "apple", returnTo: returnTo ?? null })).toString("base64");
}
function decodeAppleState(state) {
  try {
    const parsed = JSON.parse(Buffer.from(state, "base64").toString());
    if (parsed && typeof parsed === "object") {
      return { returnTo: typeof parsed.returnTo === "string" ? parsed.returnTo : null };
    }
  } catch {
  }
  return { returnTo: null };
}
function registerAppleOAuthRoutes(app) {
  app.get("/api/auth/apple", (req, res) => {
    if (!appleConfigured()) {
      res.status(503).json({ error: "Apple Sign-in is not configured" });
      return;
    }
    const returnTo = typeof req.query.returnTo === "string" ? req.query.returnTo : void 0;
    const params = new URLSearchParams({
      response_type: "code",
      response_mode: "form_post",
      // مع scope=name email يردّ Apple بـ POST لا GET.
      client_id: ENV.appleSignInClientId,
      redirect_uri: ENV.appleSignInRedirectUri,
      scope: "name email",
      state: encodeAppleState(returnTo)
    });
    res.redirect(302, `${APPLE_AUTH_URL}?${params.toString()}`);
  });
  app.post("/api/auth/apple/callback", async (req, res) => {
    const code = typeof req.body?.code === "string" ? req.body.code : void 0;
    const error = typeof req.body?.error === "string" ? req.body.error : void 0;
    if (error) {
      console.error("[Apple OAuth] User denied access:", error);
      res.redirect(302, "/?auth_error=apple_denied");
      return;
    }
    if (!code) {
      res.redirect(302, "/?auth_error=apple_failed");
      return;
    }
    const stateRaw = typeof req.body?.state === "string" ? req.body.state : "";
    const { returnTo } = stateRaw ? decodeAppleState(stateRaw) : { returnTo: null };
    try {
      const { id_token } = await exchangeCodeForTokens(code);
      if (!id_token) {
        throw new Error("Apple response missing id_token");
      }
      const { payload } = await jwtVerify2(id_token, appleJwks, {
        issuer: APPLE_ISSUER,
        audience: ENV.appleSignInClientId
      });
      const sub = typeof payload.sub === "string" ? payload.sub : "";
      if (!sub) {
        throw new Error("Apple id_token missing sub");
      }
      const email = typeof payload.email === "string" ? payload.email : null;
      const nameFromApple = extractNameFromUserField(req.body?.user);
      const fallbackName = email?.split("@")[0] || "\u0645\u0633\u062A\u062E\u062F\u0645";
      const openId = `apple_${sub}`;
      let name = nameFromApple;
      if (!name) {
        const existing = await getUserByOpenId(openId);
        name = existing?.name || fallbackName;
      }
      await upsertUser({
        openId,
        name,
        email,
        loginMethod: "apple",
        lastSignedIn: /* @__PURE__ */ new Date()
      });
      const sessionToken = await sdk.createSessionToken(openId, {
        name,
        expiresInMs: ONE_YEAR_MS
      });
      const cookieOptions = getSessionCookieOptions(req);
      const finalCookieOptions = ENV.isProduction ? { ...cookieOptions, sameSite: "none", secure: true } : cookieOptions;
      res.cookie(COOKIE_NAME, sessionToken, { ...finalCookieOptions, maxAge: ONE_YEAR_MS });
      const destination = returnTo && returnTo.startsWith("https://") ? returnTo : "/app";
      res.redirect(302, destination);
    } catch (err) {
      console.error("[Apple OAuth] Callback failed:", err);
      res.redirect(302, "/?auth_error=apple_failed");
    }
  });
}

// server/_core/storageProxy.ts
init_env();
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
function getR2Client() {
  return new S3Client({
    region: "auto",
    endpoint: `https://${ENV.r2AccountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: ENV.r2AccessKeyId,
      secretAccessKey: ENV.r2SecretAccessKey
    }
  });
}
async function streamFromR2(key, res) {
  const r2 = getR2Client();
  const cmd = new GetObjectCommand({ Bucket: ENV.r2BucketName, Key: key });
  const obj = await r2.send(cmd);
  const contentType = obj.ContentType ?? "application/octet-stream";
  res.set("Content-Type", contentType);
  res.set("Cache-Control", "public, max-age=604800, immutable");
  if (obj.ContentLength) res.set("Content-Length", String(obj.ContentLength));
  obj.Body.pipe(res);
}
function registerStorageProxy(app) {
  app.get("/r2-storage/*", async (req, res) => {
    const key = req.params[0];
    if (!key) {
      res.status(400).send("Missing storage key");
      return;
    }
    try {
      await streamFromR2(key, res);
    } catch (err) {
      const status = err?.$metadata?.httpStatusCode;
      if (status === 404 || err instanceof Error && err.name === "NoSuchKey") {
        res.status(404).send("Not found");
      } else {
        console.error("[StorageProxy/r2] failed:", err);
        res.status(502).send("Storage error");
      }
    }
  });
  app.get("/manus-storage/*", async (req, res) => {
    const key = req.params[0];
    if (!key) {
      res.status(400).send("Missing storage key");
      return;
    }
    try {
      await streamFromR2(key, res);
    } catch (err) {
      const status = err?.$metadata?.httpStatusCode;
      if (status === 404 || err instanceof Error && err.name === "NoSuchKey") {
        res.status(404).send("Not found");
      } else {
        console.error("[StorageProxy/manus] failed:", err);
        res.status(502).send("Storage error");
      }
    }
  });
}

// server/_core/systemRouter.ts
import { z } from "zod";

// server/_core/notification.ts
init_env();
init_webpush();
init_db();
import { TRPCError } from "@trpc/server";
var TITLE_MAX_LENGTH = 1200;
var CONTENT_MAX_LENGTH = 2e4;
var isNonEmptyString2 = (v) => typeof v === "string" && v.trim().length > 0;
var validate = (input) => {
  if (!isNonEmptyString2(input.title)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Notification title is required." });
  }
  if (!isNonEmptyString2(input.content)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Notification content is required." });
  }
  const title = input.title.trim();
  const content = input.content.trim();
  if (title.length > TITLE_MAX_LENGTH) {
    throw new TRPCError({ code: "BAD_REQUEST", message: `Title must be at most ${TITLE_MAX_LENGTH} chars.` });
  }
  if (content.length > CONTENT_MAX_LENGTH) {
    throw new TRPCError({ code: "BAD_REQUEST", message: `Content must be at most ${CONTENT_MAX_LENGTH} chars.` });
  }
  return { title, content };
};
async function notifyOwner(payload) {
  const { title, content } = validate(payload);
  try {
    if (ENV.ownerOpenId) {
      const owner = await getUserByOpenId(ENV.ownerOpenId);
      if (owner) {
        const { sendPushToUser: sendPushToUser2 } = await Promise.resolve().then(() => (init_webpush(), webpush_exports));
        const delivered = await sendPushToUser2(owner.id, { title, body: content, url: "/app" });
        if (delivered > 0) return true;
      }
    }
    const { sent } = await sendPushToAll({ title, body: content, url: "/app" });
    if (sent > 0) return true;
    console.log(`[notification] ${title}: ${content}`);
    return true;
  } catch (err) {
    console.warn("[notification] failed:", err);
    return false;
  }
}

// server/_core/trpc.ts
import { initTRPC, TRPCError as TRPCError2 } from "@trpc/server";
import superjson from "superjson";
var t = initTRPC.context().create({
  transformer: superjson
});
var router = t.router;
var publicProcedure = t.procedure;
var requireUser = t.middleware(async (opts) => {
  const { ctx, next } = opts;
  if (!ctx.user) {
    throw new TRPCError2({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }
  return next({
    ctx: {
      ...ctx,
      user: ctx.user
    }
  });
});
var protectedProcedure = t.procedure.use(requireUser);
var adminProcedure = t.procedure.use(
  t.middleware(async (opts) => {
    const { ctx, next } = opts;
    if (!ctx.user || ctx.user.role !== "admin") {
      throw new TRPCError2({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }
    return next({
      ctx: {
        ...ctx,
        user: ctx.user
      }
    });
  })
);
var staffProcedure = t.procedure.use(
  t.middleware(async (opts) => {
    const { ctx, next } = opts;
    if (!ctx.user || ctx.user.role !== "admin" && ctx.user.role !== "mediator") {
      throw new TRPCError2({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }
    return next({
      ctx: {
        ...ctx,
        user: ctx.user
      }
    });
  })
);

// server/_core/systemRouter.ts
var systemRouter = router({
  health: publicProcedure.input(
    z.object({
      timestamp: z.number().min(0, "timestamp cannot be negative")
    })
  ).query(() => ({
    ok: true
  })),
  notifyOwner: adminProcedure.input(
    z.object({
      title: z.string().min(1, "title is required"),
      content: z.string().min(1, "content is required")
    })
  ).mutation(async ({ input }) => {
    const delivered = await notifyOwner(input);
    return {
      success: delivered
    };
  })
});

// server/routers.ts
init_env();
import { TRPCError as TRPCError12 } from "@trpc/server";

// server/adminDb.ts
init_db();
init_schema();
import { eq as eq2, desc as desc2, and as and2, sql as sql2, like, or as or2, gte, inArray as inArray2 } from "drizzle-orm";
async function logAdminAction(params) {
  const db = await getDb();
  if (!db) return;
  await db.insert(adminAuditLog).values({
    adminId: params.adminId,
    adminName: params.adminName ?? null,
    action: params.action,
    targetUserId: params.targetUserId ?? null,
    detail: params.detail ?? null,
    meta: params.meta ? JSON.stringify(params.meta) : null
  });
}
async function listAuditLog(limit = 200) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(adminAuditLog).orderBy(desc2(adminAuditLog.createdAt)).limit(limit);
}
async function getOverviewStats() {
  const db = await getDb();
  if (!db) {
    return {
      totalUsers: 0,
      newUsers7d: 0,
      activeUsers7d: 0,
      totalContents: 0,
      doneContents: 0,
      failedContents: 0,
      pendingContents: 0,
      contents7d: 0,
      subscribers: 0,
      totalBusinesses: 0,
      walletTotal: 0,
      paidRevenue: 0,
      revenue30d: 0,
      activeRecurring: 0,
      failedRecurring: 0
    };
  }
  const now = Date.now();
  const d7 = new Date(now - 7 * 24 * 60 * 60 * 1e3);
  const d30 = new Date(now - 30 * 24 * 60 * 60 * 1e3);
  const count = async (q) => {
    const r = await q;
    return Number(r[0]?.c ?? 0);
  };
  const [
    totalUsers,
    newUsers7d,
    activeUsers7d,
    totalContents,
    doneContents,
    failedContents,
    pendingContents,
    contents7d,
    subscribers,
    totalBusinesses,
    activeRecurring,
    failedRecurring
  ] = await Promise.all([
    count(db.select({ c: sql2`count(*)` }).from(users)),
    count(db.select({ c: sql2`count(*)` }).from(users).where(gte(users.createdAt, d7))),
    count(db.select({ c: sql2`count(*)` }).from(users).where(gte(users.lastSignedIn, d7))),
    count(db.select({ c: sql2`count(*)` }).from(contents)),
    count(db.select({ c: sql2`count(*)` }).from(contents).where(eq2(contents.status, "done"))),
    count(db.select({ c: sql2`count(*)` }).from(contents).where(eq2(contents.status, "failed"))),
    count(db.select({ c: sql2`count(*)` }).from(contents).where(eq2(contents.status, "pending"))),
    count(db.select({ c: sql2`count(*)` }).from(contents).where(gte(contents.createdAt, d7))),
    count(db.select({ c: sql2`count(*)` }).from(users).where(sql2`${users.planTier} <> 'none'`)),
    count(db.select({ c: sql2`count(*)` }).from(businesses)),
    count(db.select({ c: sql2`count(*)` }).from(users).where(eq2(users.recurringStatus, "active"))),
    count(db.select({ c: sql2`count(*)` }).from(users).where(eq2(users.recurringStatus, "failed")))
  ]);
  const walletRow = await db.select({ s: sql2`coalesce(sum(${users.creditBalance}),0)` }).from(users);
  const walletTotal = Number(walletRow[0]?.s ?? 0);
  const paidRow = await db.select({ s: sql2`coalesce(sum(${payments.amount}),0)` }).from(payments).where(eq2(payments.status, "paid"));
  const paidRevenue = Number(paidRow[0]?.s ?? 0);
  const rev30Row = await db.select({ s: sql2`coalesce(sum(${payments.amount}),0)` }).from(payments).where(and2(eq2(payments.status, "paid"), gte(payments.createdAt, d30)));
  const revenue30d = Number(rev30Row[0]?.s ?? 0);
  return {
    totalUsers,
    newUsers7d,
    activeUsers7d,
    totalContents,
    doneContents,
    failedContents,
    pendingContents,
    contents7d,
    subscribers,
    totalBusinesses,
    walletTotal,
    paidRevenue,
    revenue30d,
    activeRecurring,
    failedRecurring
  };
}
async function getTimeseries(days = 14) {
  const db = await getDb();
  if (!db) return [];
  const start = new Date(Date.now() - days * 24 * 60 * 60 * 1e3);
  const [signups, gens, revenue] = await Promise.all([
    db.select({ d: sql2`DATE(${users.createdAt})`.as("d"), c: sql2`count(*)` }).from(users).where(gte(users.createdAt, start)).groupBy(sql2`DATE(${users.createdAt})`),
    db.select({ d: sql2`DATE(${contents.createdAt})`.as("d"), c: sql2`count(*)` }).from(contents).where(gte(contents.createdAt, start)).groupBy(sql2`DATE(${contents.createdAt})`),
    db.select({ d: sql2`DATE(${payments.createdAt})`.as("d"), c: sql2`coalesce(sum(${payments.amount}),0)` }).from(payments).where(and2(eq2(payments.status, "paid"), gte(payments.createdAt, start))).groupBy(sql2`DATE(${payments.createdAt})`)
  ]);
  const map = {};
  for (let i = 0; i < days; i++) {
    const dt = new Date(start.getTime() + i * 24 * 60 * 60 * 1e3);
    const key = dt.toISOString().slice(0, 10);
    map[key] = { date: key, signups: 0, generations: 0, revenue: 0 };
  }
  const norm = (v) => v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10);
  for (const r of signups) {
    const k = norm(r.d);
    if (map[k]) map[k].signups = Number(r.c);
  }
  for (const r of gens) {
    const k = norm(r.d);
    if (map[k]) map[k].generations = Number(r.c);
  }
  for (const r of revenue) {
    const k = norm(r.d);
    if (map[k]) map[k].revenue = Number(r.c);
  }
  return Object.values(map).sort((a, b) => a.date.localeCompare(b.date));
}
async function listUsers(params) {
  const db = await getDb();
  if (!db) return { rows: [], total: 0 };
  const limit = Math.min(params.limit ?? 50, 200);
  const offset = params.offset ?? 0;
  const s = params.search?.trim();
  const where = s ? or2(like(users.email, `%${s}%`), like(users.name, `%${s}%`), like(users.openId, `%${s}%`)) : void 0;
  const rows = await db.select().from(users).where(where).orderBy(desc2(users.createdAt)).limit(limit).offset(offset);
  const totalRow = await db.select({ c: sql2`count(*)` }).from(users).where(where);
  return { rows, total: Number(totalRow[0]?.c ?? 0) };
}
async function getUserDetail(userId) {
  const db = await getDb();
  if (!db) return null;
  const u = await db.select().from(users).where(eq2(users.id, userId)).limit(1);
  if (!u.length) return null;
  const [brands, recentContents, txns, pays] = await Promise.all([
    db.select().from(businesses).where(eq2(businesses.userId, userId)),
    db.select().from(contents).where(eq2(contents.userId, userId)).orderBy(desc2(contents.createdAt)).limit(20),
    db.select().from(creditTransactions).where(eq2(creditTransactions.userId, userId)).orderBy(desc2(creditTransactions.createdAt)).limit(20),
    db.select().from(payments).where(eq2(payments.userId, userId)).orderBy(desc2(payments.createdAt)).limit(20)
  ]);
  return { user: u[0], brands, recentContents, transactions: txns, payments: pays };
}
async function findUserByEmail(email) {
  const db = await getDb();
  if (!db) return null;
  const e = email.trim().toLowerCase();
  const rows = await db.select().from(users).where(sql2`lower(${users.email}) = ${e}`).limit(1);
  return rows[0] ?? null;
}
async function setUserRole(userId, role) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ role }).where(eq2(users.id, userId));
}
async function grantExtraImages(userId, count) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(users).set({ extraImages: sql2`${users.extraImages} + ${count}` }).where(eq2(users.id, userId));
}
async function listPayments2(params) {
  const db = await getDb();
  if (!db) return [];
  const limit = Math.min(params.limit ?? 100, 300);
  const where = params.status ? eq2(payments.status, params.status) : void 0;
  return db.select({
    id: payments.id,
    userId: payments.userId,
    amount: payments.amount,
    status: payments.status,
    purpose: payments.purpose,
    createdAt: payments.createdAt,
    userName: users.name,
    userEmail: users.email
  }).from(payments).leftJoin(users, eq2(payments.userId, users.id)).where(where).orderBy(desc2(payments.createdAt)).limit(limit);
}
async function countAdmins() {
  const db = await getDb();
  if (!db) return 0;
  const r = await db.select({ c: sql2`count(*)` }).from(users).where(eq2(users.role, "admin"));
  return Number(r[0]?.c ?? 0);
}
async function listRecurring() {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    id: users.id,
    name: users.name,
    email: users.email,
    planTier: users.planTier,
    billingCycle: users.billingCycle,
    recurringId: users.recurringId,
    recurringStatus: users.recurringStatus,
    autoRenew: users.autoRenew,
    renewsAt: users.renewsAt,
    lastRecurringChargeAt: users.lastRecurringChargeAt,
    pendingDowngradeTier: users.pendingDowngradeTier,
    creditBalance: users.creditBalance
  }).from(users).where(sql2`${users.recurringStatus} <> 'none'`).orderBy(desc2(users.lastRecurringChargeAt)).limit(200);
}
async function listGenerations(params) {
  const db = await getDb();
  if (!db) return [];
  const limit = Math.min(params.limit ?? 100, 300);
  const where = params.status ? eq2(contents.status, params.status) : void 0;
  return db.select({
    id: contents.id,
    userId: contents.userId,
    businessId: contents.businessId,
    idea: contents.idea,
    type: contents.type,
    mode: contents.mode,
    platform: contents.platform,
    status: contents.status,
    resultImageUrl: contents.resultImageUrl,
    falRequestId: contents.falRequestId,
    falModel: contents.falModel,
    falRetries: contents.falRetries,
    falSubmittedAt: contents.falSubmittedAt,
    watermarked: contents.watermarked,
    createdAt: contents.createdAt,
    errorMessage: contents.errorMessage,
    userName: users.name,
    userEmail: users.email
  }).from(contents).leftJoin(users, eq2(contents.userId, users.id)).where(where).orderBy(desc2(contents.createdAt)).limit(limit);
}
async function listFailedPosts(params) {
  const db = await getDb();
  if (!db) return [];
  const limit = Math.min(params.limit ?? 100, 300);
  return db.select({
    id: scheduledPosts.id,
    userId: scheduledPosts.userId,
    businessId: scheduledPosts.businessId,
    contentId: scheduledPosts.contentId,
    caption: scheduledPosts.caption,
    imageUrl: scheduledPosts.imageUrl,
    platforms: scheduledPosts.platforms,
    status: scheduledPosts.status,
    postType: scheduledPosts.postType,
    scheduledAt: scheduledPosts.scheduledAt,
    zernioPostId: scheduledPosts.zernioPostId,
    platformResults: scheduledPosts.platformResults,
    errorMessage: scheduledPosts.errorMessage,
    postedAt: scheduledPosts.postedAt,
    createdAt: scheduledPosts.createdAt,
    userName: users.name,
    userEmail: users.email
  }).from(scheduledPosts).leftJoin(users, eq2(scheduledPosts.userId, users.id)).where(inArray2(scheduledPosts.status, ["failed", "partial"])).orderBy(desc2(scheduledPosts.createdAt)).limit(limit);
}
async function getContentById2(id) {
  const db = await getDb();
  if (!db) return null;
  const r = await db.select().from(contents).where(eq2(contents.id, id)).limit(1);
  return r[0] ?? null;
}
async function markContentStatus(id, status) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(contents).set({ status }).where(eq2(contents.id, id));
}
async function listGalleryItems(params) {
  const db = await getDb();
  if (!db) return [];
  const limit = Math.min(params.limit ?? 100, 300);
  const conds = [sql2`${contents.resultImageUrl} IS NOT NULL`];
  if (params.onlyPublic) conds.push(eq2(contents.isPublic, 1));
  return db.select({
    id: contents.id,
    userId: contents.userId,
    idea: contents.idea,
    resultImageUrl: contents.resultImageUrl,
    isPublic: contents.isPublic,
    publishedAt: contents.publishedAt,
    views: contents.views,
    creatorName: contents.creatorName,
    showCreator: contents.showCreator,
    createdAt: contents.createdAt
  }).from(contents).where(and2(...conds)).orderBy(desc2(contents.createdAt)).limit(limit);
}
async function setGalleryVisibility(id, isPublic) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(contents).set({ isPublic, publishedAt: isPublic ? /* @__PURE__ */ new Date() : null }).where(eq2(contents.id, id));
}
async function createCoupon(data) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(coupons).values(data);
  const rows = await db.select().from(coupons).where(eq2(coupons.code, data.code)).limit(1);
  return rows[0];
}
async function listCoupons() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(coupons).orderBy(desc2(coupons.createdAt)).limit(300);
}
async function getCouponByCode(code) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(coupons).where(eq2(coupons.code, code.trim().toUpperCase())).limit(1);
  return rows[0] ?? null;
}
async function setCouponActive(id, active) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(coupons).set({ active }).where(eq2(coupons.id, id));
}
async function getCouponRedemptions(couponId) {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    id: couponRedemptions.id,
    userId: couponRedemptions.userId,
    code: couponRedemptions.code,
    creditAmount: couponRedemptions.creditAmount,
    createdAt: couponRedemptions.createdAt,
    userName: users.name,
    userEmail: users.email
  }).from(couponRedemptions).leftJoin(users, eq2(couponRedemptions.userId, users.id)).where(eq2(couponRedemptions.couponId, couponId)).orderBy(desc2(couponRedemptions.createdAt));
}
async function hasUserRedeemed(couponId, userId) {
  const db = await getDb();
  if (!db) return false;
  const rows = await db.select({ c: sql2`count(*)` }).from(couponRedemptions).where(and2(eq2(couponRedemptions.couponId, couponId), eq2(couponRedemptions.userId, userId)));
  return Number(rows[0]?.c ?? 0) > 0;
}
async function recordRedemption(params) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(couponRedemptions).values({
    couponId: params.couponId,
    userId: params.userId,
    code: params.code,
    creditAmount: params.creditAmount.toFixed(2)
  });
  await db.update(coupons).set({ redeemedCount: sql2`${coupons.redeemedCount} + 1` }).where(eq2(coupons.id, params.couponId));
}
async function recordBroadcast(params) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(broadcasts).values({
    adminId: params.adminId,
    title: params.title,
    body: params.body,
    url: params.url ?? null,
    sentCount: params.sentCount,
    failedCount: params.failedCount
  });
}
async function listBroadcasts() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(broadcasts).orderBy(desc2(broadcasts.createdAt)).limit(100);
}
async function listSocialConnections2() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(socialConnections).orderBy(desc2(socialConnections.createdAt)).limit(200);
}
async function listContactMessages(limit = 100) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(contactMessages).orderBy(desc2(contactMessages.createdAt)).limit(limit);
}
async function markContactRead(id, isRead) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(contactMessages).set({ isRead }).where(eq2(contactMessages.id, id));
}
async function countUnreadContact() {
  const db = await getDb();
  if (!db) return 0;
  const r = await db.select({ c: sql2`count(*)` }).from(contactMessages).where(eq2(contactMessages.isRead, false));
  return Number(r[0]?.c ?? 0);
}
async function addTeamMemberByEmail(params) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const email = params.email.trim().toLowerCase();
  const existing = await db.select().from(users).where(sql2`lower(${users.email}) = ${email}`).limit(1);
  if (existing[0]) {
    await db.update(users).set({ role: params.role }).where(eq2(users.id, existing[0].id));
    await db.delete(teamInvites).where(eq2(teamInvites.email, email));
    return "promoted";
  }
  await db.insert(teamInvites).values({ email, role: params.role, invitedBy: params.invitedBy, invitedByName: params.invitedByName ?? null }).onDuplicateKeyUpdate({
    set: { role: params.role, invitedBy: params.invitedBy, invitedByName: params.invitedByName ?? null, applied: false }
  });
  return "invited";
}
async function listPendingInvites() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(teamInvites).where(eq2(teamInvites.applied, false)).orderBy(desc2(teamInvites.createdAt)).limit(100);
}
async function deletePendingInvite(id) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(teamInvites).where(eq2(teamInvites.id, id));
}
async function deleteAllFailedContents() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const failed = await db.select({ id: contents.id }).from(contents).where(eq2(contents.status, "failed"));
  if (failed.length === 0) return 0;
  await db.delete(contents).where(eq2(contents.status, "failed"));
  return failed.length;
}
async function deleteUserCascade(userId) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(scheduledPosts).where(eq2(scheduledPosts.userId, userId));
  await db.delete(contents).where(eq2(contents.userId, userId));
  await db.delete(products).where(eq2(products.userId, userId));
  await db.delete(businesses).where(eq2(businesses.userId, userId));
  await db.delete(creditTransactions).where(eq2(creditTransactions.userId, userId));
  await db.delete(socialConnections).where(eq2(socialConnections.userId, userId));
  await db.delete(pushSubscriptions).where(eq2(pushSubscriptions.userId, userId));
  await db.delete(payments).where(eq2(payments.userId, userId));
  await db.delete(appleTransactions).where(eq2(appleTransactions.userId, userId));
  await db.delete(couponRedemptions).where(eq2(couponRedemptions.userId, userId));
  await db.delete(freeGrantSignals).where(eq2(freeGrantSignals.userId, userId));
  await db.delete(users).where(eq2(users.id, userId));
}

// server/routers/business.ts
import { z as z2 } from "zod";
import { TRPCError as TRPCError3 } from "@trpc/server";
init_db();
var businessInput = z2.object({
  name: z2.string().min(1).max(255),
  field: z2.string().min(1).max(255),
  heroType: z2.enum(["service", "product"]),
  // الوصف إجباري بحدّ أدنى 60 حرفًا (سطران تقريبًا) لإعطاء المحرّك سياقًا كافيًا.
  description: z2.string().trim().min(40).max(5e3),
  tone: z2.string().max(120).optional().nullable(),
  colorPrimary: z2.string().max(32).optional().nullable(),
  colorSecondary: z2.string().max(32).optional().nullable(),
  colorAccent: z2.string().max(32).optional().nullable(),
  logoUrl: z2.string().optional().nullable(),
  logoKey: z2.string().max(512).optional().nullable(),
  productImageUrl: z2.string().optional().nullable(),
  productImageKey: z2.string().max(512).optional().nullable(),
  useLogoColors: z2.boolean().optional(),
  // وسم صريح من الواجهة: هل لمس المستخدم مفتاح ألوان الشعار يدوياً؟
  logoColorsUserSet: z2.boolean().optional(),
  // خطوط الهوية (اختيارية): null = الافتراضي (لا حقن طباعي).
  headlineFont: z2.string().max(64).optional().nullable(),
  bodyFont: z2.string().max(64).optional().nullable()
});
var businessRouter = router({
  // العلامة النشطة حالياً (للمولّد وإعداد النشاط)
  get: protectedProcedure.query(async ({ ctx }) => {
    const biz = await getBusinessByUser(ctx.user.id);
    return biz ?? null;
  }),
  // كل العلامات التجارية للمستخدم (للوكالة)
  list: protectedProcedure.query(async ({ ctx }) => {
    return listBusinesses(ctx.user.id);
  }),
  // حفظ: نوع حساب موحّد — تعديل علامة محددة أو إنشاء جديدة، مع حد أقصى للعدد حسب الاشتراك.
  // المشترك شهرياً: حتى 6 علامات و غير المشترك: حتى 3 علامات.
  save: protectedProcedure.input(businessInput.extend({ id: z2.number().optional() })).mutation(async ({ ctx, input }) => {
    const { id, ...data } = input;
    const user = await getUserByOpenId(ctx.user.openId);
    const smartDefault = data.heroType === "service";
    const userTouched = data.logoColorsUserSet === true;
    if (!userTouched) {
      data.useLogoColors = smartDefault;
    }
    if (id) {
      const owned = await getBusinessById(ctx.user.id, id);
      if (!owned) throw new TRPCError3({ code: "NOT_FOUND", message: "\u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629" });
      if (owned.logoColorsUserSet && !userTouched) {
        data.useLogoColors = owned.useLogoColors;
        data.logoColorsUserSet = true;
      }
      return updateBusiness(ctx.user.id, id, data);
    }
    const current = await countBusinesses(ctx.user.id);
    const max = maxBrandsFor(user);
    if (current >= max) {
      const subscriber = isMonthlySubscriber(user);
      throw new TRPCError3({
        code: "FORBIDDEN",
        // رمز مميّز في بداية الرسالة تلتقطه الواجهة لعرض نافذة الترقية بدل toast عادي.
        message: subscriber ? `\u0648\u0635\u0644\u062A \u0644\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 \u0644\u0644\u0639\u0644\u0627\u0645\u0627\u062A \u0627\u0644\u062A\u062C\u0627\u0631\u064A\u0629 (${max}). \u0627\u062D\u0630\u0641 \u0639\u0644\u0627\u0645\u0629 \u0644\u0625\u0636\u0627\u0641\u0629 \u0623\u062E\u0631\u0649.` : `BRAND_LIMIT_UPGRADE:\u062A\u0633\u062C\u064A\u0644 \u0623\u0643\u062B\u0631 \u0645\u0646 \u0639\u0644\u0627\u0645\u0629 \u062A\u062C\u0627\u0631\u064A\u0629 \u0645\u062A\u0627\u062D \u0644\u0644\u0645\u0634\u062A\u0631\u0643\u064A\u0646 \u0641\u0642\u0637 (\u062D\u062A\u0649 6 \u0639\u0644\u0627\u0645\u0627\u062A). \u0627\u0634\u062A\u0631\u0643 \u0627\u0644\u0622\u0646 \u0644\u062A\u0641\u0639\u064A\u0644 \u062A\u0639\u062F\u062F \u0627\u0644\u0639\u0644\u0627\u0645\u0627\u062A.`
      });
    }
    const created = await createBusiness(ctx.user.id, data);
    await setActiveBrand(ctx.user.id, created.id);
    return created;
  }),
  // تبديل العلامة النشطة (للوكالة)
  setActive: protectedProcedure.input(z2.object({ id: z2.number() })).mutation(async ({ ctx, input }) => {
    const owned = await getBusinessById(ctx.user.id, input.id);
    if (!owned) throw new TRPCError3({ code: "NOT_FOUND", message: "\u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629" });
    await setActiveBrand(ctx.user.id, input.id);
    return { success: true };
  }),
  // حذف علامة (للوكالة)
  delete: protectedProcedure.input(z2.object({ id: z2.number() })).mutation(async ({ ctx, input }) => {
    const owned = await getBusinessById(ctx.user.id, input.id);
    if (!owned) throw new TRPCError3({ code: "NOT_FOUND", message: "\u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629" });
    await deleteBusiness(ctx.user.id, input.id);
    const user = await getUserByOpenId(ctx.user.openId);
    if (user?.activeBrandId === input.id) {
      const remaining = await listBusinesses(ctx.user.id);
      await setActiveBrand(ctx.user.id, remaining[0]?.id ?? null);
    }
    return { success: true };
  })
});

// server/routers/content.ts
import { z as z3 } from "zod";
init_db();

// shared/languages.ts
var LANGUAGES = [
  { code: "ar", englishName: "Arabic", nativeName: "\u0627\u0644\u0639\u0631\u0628\u064A\u0629", arabicName: "\u0627\u0644\u0639\u0631\u0628\u064A\u0629", script: "arabic", direction: "rtl", flag: "\u{1F1F8}\u{1F1E6}" },
  { code: "en", englishName: "English", nativeName: "English", arabicName: "\u0627\u0644\u0625\u0646\u062C\u0644\u064A\u0632\u064A\u0629", script: "latin", direction: "ltr", flag: "\u{1F1EC}\u{1F1E7}" }
];
var DEFAULT_LANG = "ar";
var SUPPORTED_LANG_CODES = LANGUAGES.map((l) => l.code);
function isSupportedLang(code) {
  if (!code) return false;
  return SUPPORTED_LANG_CODES.includes(code);
}
function getLang(code) {
  const found = LANGUAGES.find((l) => l.code === code);
  return found ?? LANGUAGES[0];
}
function normalizeLang(code) {
  if (!code) return DEFAULT_LANG;
  const base = code.toLowerCase().split(/[-_]/)[0];
  return isSupportedLang(base) ? base : DEFAULT_LANG;
}
function buildLangTextBlock(langCode, visibleTexts) {
  const lang = getLang(langCode);
  if (lang.code === "ar") return "";
  const scriptLabel = {
    arabic: "Arabic script",
    latin: "Latin script"
  };
  const dirLabel = lang.direction === "rtl" ? "right-to-left (RTL)" : "left-to-right (LTR)";
  const lines = [];
  const v = visibleTexts || {};
  if (v.headline && v.headline.trim()) lines.push(`  \u2022 HEADLINE (render exactly, verbatim): \xAB${v.headline.trim()}\xBB`);
  if (v.subheadline && v.subheadline.trim()) lines.push(`  \u2022 SUBHEADLINE (render exactly, verbatim): \xAB${v.subheadline.trim()}\xBB`);
  if (v.cta && v.cta.trim()) lines.push(`  \u2022 CALL-TO-ACTION button (render exactly, verbatim): \xAB${v.cta.trim()}\xBB`);
  if (v.badge && v.badge.trim()) lines.push(`  \u2022 BADGE / tag (render exactly, verbatim): \xAB${v.badge.trim()}\xBB`);
  if (v.extra && v.extra.length) {
    for (const e of v.extra) {
      if (e && e.trim()) lines.push(`  \u2022 TEXT (render exactly, verbatim): \xAB${e.trim()}\xBB`);
    }
  }
  const hasCta = !!(v.cta && v.cta.trim());
  const hasBadge = !!(v.badge && v.badge.trim());
  const noButtonGuards = [];
  if (!hasCta) noButtonGuards.push("Do NOT add, invent, or render any call-to-action button, pill, or clickable label. There is no CTA button in this design.");
  if (!hasBadge) noButtonGuards.push("Do NOT add any badge, tag, sticker, or discount label.");
  const noButtonSection = noButtonGuards.length ? `
- ${noButtonGuards.join(" ")}` : "";
  const lockedTextSection = lines.length ? `
- The on-design text content should be the following copy. Render it in correct, well-spelled ${lang.englishName}, keeping the meaning faithful \u2014 do NOT replace it with a different message. Keep it as clean, minimal typography that sits over the visual concept; it must NOT become the hero or push the physical concept aside:
${lines.join("\n")}${noButtonSection}` : `
- Any visible copy in the design should be written natively in ${lang.englishName}. Do NOT use any other-language words unless they are part of the brand name. Keep text minimal and secondary to the visual concept.${noButtonSection}`;
  return `

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
TEXT RENDERING SUB-LAYER \u2014 SUBORDINATE TO THE VISUAL CONCEPT (governs ONLY the language/script/direction of any text; it must NOT weaken or reduce the physical transformation, the creative concept, the composition, colors, or lighting)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
- PRIORITY GUARD: The bold physical transformation and the award-winning creative concept defined above REMAIN THE HERO and the first priority. This sub-layer only decides HOW any text is spelled and laid out \u2014 never trade away conceptual boldness, motion, or physical transformation to foreground text. If text and concept ever compete, the concept wins and the text stays minimal.
- TARGET LANGUAGE: ${lang.englishName} (${lang.nativeName}).
- WRITING SYSTEM: Any on-design text should be rendered in correct, well-formed ${scriptLabel[lang.script]} \u2014 properly shaped, correctly spelled, and natural for native ${lang.englishName} readers.
- TEXT DIRECTION: Lay out the text ${dirLabel}. Align and order the typography accordingly.${lockedTextSection}
- Keep the SAME bold creative concept, physical transformation, composition, palette, lighting, and visual style defined above \u2014 ONLY the text's language, script and reading direction follow this block. The text is a small, elegant, secondary element, exactly as it would be in the Arabic baseline.
- Typography should look premium and legible \u2014 never garbled, never mixing scripts within a single word \u2014 but it stays understated so the visual idea breathes.`;
}

// shared/fonts.ts
var ARABIC_FONTS = [
  { id: "cairo", script: "ar", labelAr: "\u0627\u0644\u0642\u0627\u0647\u0631\u0629 (Cairo)", labelEn: "Cairo", desc: "a modern geometric Arabic sans-serif with even strokes and a clean contemporary feel" },
  { id: "tajawal", script: "ar", labelAr: "\u062A\u062C\u0648\u0627\u0644 (Tajawal)", labelEn: "Tajawal", desc: "a clean humanist Arabic sans-serif, friendly and highly legible with soft terminals" },
  { id: "almarai", script: "ar", labelAr: "\u0627\u0644\u0645\u0631\u0627\u0639\u064A (Almarai)", labelEn: "Almarai", desc: "a simple rounded Arabic sans-serif, neutral, soft and very readable for body text" },
  { id: "changa", script: "ar", labelAr: "\u062A\u0634\u0627\u0646\u062C\u0627 (Changa)", labelEn: "Changa", desc: "a strong condensed Arabic display sans-serif with bold confident headlines energy" },
  { id: "elmessiri", script: "ar", labelAr: "\u0627\u0644\u0645\u0633\u064A\u0631\u064A (El Messiri)", labelEn: "El Messiri", desc: "an elegant modern Arabic typeface blending Kufi structure with smooth curves, refined for headlines" },
  { id: "reemkufi", script: "ar", labelAr: "\u0631\u064A\u0645 \u0643\u0648\u0641\u064A (Reem Kufi)", labelEn: "Reem Kufi", desc: "a geometric Kufic Arabic display typeface, angular, decorative and premium for bold headlines" },
  { id: "amiri", script: "ar", labelAr: "\u0623\u0645\u064A\u0631\u064A (Amiri)", labelEn: "Amiri", desc: "a classical Naskh Arabic serif typeface, traditional, calligraphic and elegant" },
  { id: "arefruqaa", script: "ar", labelAr: "\u0639\u0627\u0631\u0641 \u0631\u0642\u0639\u0629 (Aref Ruqaa)", labelEn: "Aref Ruqaa", desc: "a traditional Ruqaa Arabic calligraphy style, ornate and authentic with handwritten character" },
  { id: "lateef", script: "ar", labelAr: "\u0644\u0637\u064A\u0641 (Lateef)", labelEn: "Lateef", desc: "a fluid extended Naskh Arabic typeface, calm and readable with a gentle classical tone" },
  { id: "markazi", script: "ar", labelAr: "\u0645\u0631\u0643\u0632\u064A (Markazi Text)", labelEn: "Markazi Text", desc: "a contemporary Arabic text serif rooted in Naskh, warm and literary, great for elegant body text" }
];
var LATIN_FONTS = [
  { id: "helvetica", script: "latin", labelAr: "\u0647\u0644\u0641\u062A\u064A\u0643\u0627 (Helvetica)", labelEn: "Helvetica", desc: "a neutral Swiss neo-grotesque sans-serif with even strokes, tight spacing and a timeless professional feel" },
  { id: "futura", script: "latin", labelAr: "\u0641\u064A\u0648\u062A\u0648\u0631\u0627 (Futura)", labelEn: "Futura", desc: "a geometric sans-serif built on perfect circles and triangles, sharp apexes, modernist and confident" },
  { id: "gotham", script: "latin", labelAr: "\u062C\u0648\u062B\u0627\u0645 (Gotham)", labelEn: "Gotham", desc: "a broad geometric sans-serif inspired by American signage, structured, masculine and trustworthy" },
  { id: "sanfrancisco", script: "latin", labelAr: "\u0633\u0627\u0646 \u0641\u0631\u0627\u0646\u0633\u064A\u0633\u0643\u0648 (San Francisco)", labelEn: "San Francisco", desc: "a clean modern neutral sans-serif optimized for screens with subtle humanist details, crisp and contemporary" },
  { id: "productsans", script: "latin", labelAr: "\u0628\u0631\u0648\u062F\u0643\u062A \u0633\u0627\u0646\u0633 (Product Sans)", labelEn: "Product Sans", desc: "a friendly geometric sans-serif with circular letterforms and a playful approachable yet clean tech feel" },
  { id: "circular", script: "latin", labelAr: "\u0633\u064A\u0631\u0643\u0648\u0644\u0627\u0631 (Circular)", labelEn: "Circular", desc: "a geometric sans-serif with near-perfect circular bowls, warm, modern and minimal for premium branding" },
  { id: "proximanova", script: "latin", labelAr: "\u0628\u0631\u0648\u0643\u0633\u064A\u0645\u0627 \u0646\u0648\u0641\u0627 (Proxima Nova)", labelEn: "Proxima Nova", desc: "a hybrid between geometric and humanist sans-serif, balanced, versatile and highly legible for modern brands" },
  { id: "avenir", script: "latin", labelAr: "\u0623\u0641\u064A\u0646\u064A\u0631 (Avenir)", labelEn: "Avenir", desc: "a refined geometric sans-serif with humanist warmth, elegant proportions, clean and sophisticated" },
  { id: "gilroy", script: "latin", labelAr: "\u062C\u064A\u0644\u0631\u0648\u064A (Gilroy)", labelEn: "Gilroy", desc: "a modern geometric sans-serif with a bold confident character, sleek and stylish for contemporary branding" },
  { id: "montserrat", script: "latin", labelAr: "\u0645\u0648\u0646\u062A\u0633\u064A\u0631\u0627\u062A (Montserrat)", labelEn: "Montserrat", desc: "an urban geometric sans-serif inspired by old posters, confident and stylish for branding" },
  { id: "avantgarde", script: "latin", labelAr: "\u0623\u0641\u0627\u0646\u062A \u062C\u0627\u0631\u062F \u062C\u0648\u062B\u064A\u0643 (ITC Avant Garde Gothic)", labelEn: "ITC Avant Garde Gothic", desc: "a geometric sans-serif with tight circular forms and distinctive ligatures, retro-modernist and bold" },
  { id: "bodoni", script: "latin", labelAr: "\u0628\u0648\u062F\u0648\u0646\u064A (Bodoni)", labelEn: "Bodoni", desc: "a high-contrast modern serif with thin hairlines and dramatic thick-thin strokes, luxurious and editorial" },
  { id: "garamond", script: "latin", labelAr: "\u062C\u0627\u0631\u0627\u0645\u0648\u0646\u062F (Garamond)", labelEn: "Garamond", desc: "a classic old-style serif with elegant calligraphic roots, warm, refined and timeless for editorial text" },
  { id: "didot", script: "latin", labelAr: "\u062F\u064A\u062F\u0648 (Didot)", labelEn: "Didot", desc: "a high-fashion modern serif with extreme thin-thick contrast and fine hairlines, chic and couture" },
  { id: "druk", script: "latin", labelAr: "\u062F\u0631\u0648\u0643 (Druk)", labelEn: "Druk", desc: "an ultra-bold condensed display sans-serif, heavy, tall and impactful for dramatic editorial headlines" },
  { id: "ppeditorialnew", script: "latin", labelAr: "\u0628\u064A \u0628\u064A \u0625\u062F\u064A\u062A\u0648\u0631\u064A\u0627\u0644 \u0646\u064A\u0648 (PP Editorial New)", labelEn: "PP Editorial New", desc: "a contemporary high-contrast serif with delicate hairlines and a literary couture feel, elegant for headlines" },
  { id: "romie", script: "latin", labelAr: "\u0631\u0648\u0645\u064A (Romie)", labelEn: "Romie", desc: "a stylish contemporary serif blending vintage and modern, with characterful curves, refined and fashionable" },
  { id: "geist", script: "latin", labelAr: "\u062C\u0627\u064A\u0633\u062A (Geist)", labelEn: "Geist", desc: "a precise modern grotesque sans-serif with technical clarity and minimal geometry, clean and developer-friendly" },
  { id: "bricolagegrotesque", script: "latin", labelAr: "\u0628\u0631\u064A\u0643\u0648\u0644\u0627\u062C \u063A\u0631\u0648\u062A\u0633\u0643 (Bricolage Grotesque)", labelEn: "Bricolage Grotesque", desc: "a contemporary grotesque sans-serif with quirky humanist details and mixed proportions, expressive and modern" },
  { id: "gamuthsans", script: "latin", labelAr: "\u062C\u0627\u0645\u0648\u062B \u0633\u0627\u0646\u0633 (Gamuth Sans)", labelEn: "Gamuth Sans", desc: "a clean versatile contemporary sans-serif with balanced humanist proportions, neutral and refined for branding" }
];
var ALL_FONTS = [...ARABIC_FONTS, ...LATIN_FONTS];
var FONT_BY_ID = Object.fromEntries(
  ALL_FONTS.map((f) => [f.id, f])
);
function fontDesc(id) {
  if (!id) return null;
  const f = FONT_BY_ID[id];
  return f ? f.desc : null;
}
function fontLabelEn(id) {
  if (!id) return null;
  const f = FONT_BY_ID[id];
  return f ? f.labelEn : null;
}

// shared/promptEngine.ts
var HURR_COLORS = [
  { id: "navy", ar: "\u0623\u0632\u0631\u0642 \u0628\u062D\u0631\u064A \u0644\u0627\u0645\u0639", en: "Deep Shiny Navy", hex: "#0B1F3A", en_desc: "deep shiny navy blue" },
  { id: "espresso", ar: "\u0628\u0646\u064A \u0625\u0633\u0628\u0631\u064A\u0633\u0648 \u063A\u0646\u064A", en: "Rich Espresso Brown", hex: "#3A2418", en_desc: "rich espresso brown" },
  { id: "emerald", ar: "\u0623\u062E\u0636\u0631 \u0632\u0645\u0631\u062F\u064A \u0641\u0627\u062E\u0631", en: "Premium Emerald", hex: "#0F5D45", en_desc: "premium emerald green" },
  { id: "coral", ar: "\u0645\u0631\u062C\u0627\u0646\u064A \u062F\u0627\u0641\u0626", en: "Warm Coral Red", hex: "#E2563E", en_desc: "warm coral red" },
  { id: "charcoal", ar: "\u0641\u062D\u0645\u064A \u0641\u0627\u062E\u0631", en: "Premium Charcoal", hex: "#2B2B2E", en_desc: "premium charcoal" },
  { id: "cream", ar: "\u0643\u0631\u064A\u0645\u064A \u063A\u0646\u064A", en: "Rich Cream", hex: "#EFE7D7", en_desc: "rich warm cream" },
  { id: "graphite", ar: "\u0631\u0645\u0627\u062F\u064A \u062C\u0631\u0627\u0641\u064A\u062A \u0644\u0627\u0645\u0639", en: "Shiny Graphite", hex: "#3C4044", en_desc: "shiny graphite gray" },
  { id: "sunset", ar: "\u062F\u0631\u062C\u0627\u062A \u0627\u0644\u063A\u0631\u0648\u0628 \u0627\u0644\u0647\u0627\u062F\u0626\u0629", en: "Muted Sunset", hex: "#C97B63", en_desc: "muted sunset tones" },
  { id: "purple", ar: "\u0628\u0646\u0641\u0633\u062C\u064A \u0639\u0645\u064A\u0642", en: "Deep Purple", hex: "#3B2452", en_desc: "deep luxurious purple" },
  { id: "taupe", ar: "\u0628\u064A\u062C \u062A\u0648\u0628 \u062F\u0627\u0641\u0626", en: "Warm Taupe", hex: "#9C8C7A", en_desc: "warm taupe" },
  { id: "burgundy", ar: "\u062E\u0645\u0631\u064A \u0628\u0648\u0631\u062C\u0648\u0646\u062F\u064A", en: "Deep Burgundy", hex: "#5A1A2B", en_desc: "deep burgundy wine" },
  { id: "forest", ar: "\u0623\u062E\u0636\u0631 \u063A\u0627\u0628\u0627\u062A \u062F\u0627\u0643\u0646", en: "Dark Forest Green", hex: "#1E3A2F", en_desc: "dark forest green" },
  { id: "gold", ar: "\u0630\u0647\u0628\u064A \u0634\u0645\u0628\u0627\u0646\u064A\u0627", en: "Champagne Gold", hex: "#C9A24B", en_desc: "champagne gold" },
  { id: "terracotta", ar: "\u0637\u064A\u0646\u064A \u062A\u064A\u0631\u0627\u0643\u0648\u062A\u0627", en: "Terracotta Clay", hex: "#B5573A", en_desc: "terracotta clay" },
  { id: "teal", ar: "\u0623\u0632\u0631\u0642 \u0645\u062E\u0636\u0631 \u062A\u064A\u0644", en: "Deep Teal", hex: "#0E4D52", en_desc: "deep teal" },
  { id: "blush", ar: "\u0648\u0631\u062F\u064A \u0628\u0644\u0627\u0634 \u0647\u0627\u062F\u0626", en: "Soft Blush Pink", hex: "#E0B6AE", en_desc: "soft muted blush pink" },
  { id: "slate", ar: "\u0623\u0632\u0631\u0642 \u0625\u0631\u062F\u0648\u0627\u0632\u064A", en: "Slate Blue", hex: "#46586E", en_desc: "muted slate blue" },
  { id: "midnight", ar: "\u0623\u0633\u0648\u062F \u0645\u0646\u062A\u0635\u0641 \u0627\u0644\u0644\u064A\u0644", en: "Midnight Black", hex: "#121214", en_desc: "rich midnight black" },
  { id: "olive", ar: "\u0632\u064A\u062A\u064A \u0641\u0627\u062E\u0631", en: "Luxury Olive", hex: "#5C5A2E", en_desc: "muted luxury olive" },
  { id: "ivory", ar: "\u0639\u0627\u062C\u064A \u0646\u0627\u0639\u0645", en: "Soft Ivory", hex: "#F2ECE1", en_desc: "soft warm ivory" }
];
var PLATS = [
  { id: "ig_post", label: "\u0627\u0646\u0633\u062A\u0642\u0631\u0627\u0645 \u0628\u0648\u0633\u062A", ratio: "4:5", dims: "1088x1360", tips: "\u0645\u0646\u0634\u0648\u0631 \u0639\u0645\u0648\u062F\u064A" },
  { id: "ig_story", label: "\u0627\u0646\u0633\u062A\u0642\u0631\u0627\u0645 \u0633\u062A\u0648\u0631\u064A", ratio: "9:16", dims: "1080x1920", tips: "\u0633\u062A\u0648\u0631\u064A \u0639\u0645\u0648\u062F\u064A" },
  { id: "ig_reels", label: "\u0627\u0646\u0633\u062A\u0642\u0631\u0627\u0645 \u0631\u064A\u0644\u0632", ratio: "9:16", dims: "1080x1920", tips: "\u0641\u064A\u062F\u064A\u0648 15-90 \u062B\u0627\u0646\u064A\u0629" },
  { id: "twitter", label: "\u062A\u0648\u064A\u062A\u0631", ratio: "16:9 \u0623\u0648 1:1", dims: "1200x675", tips: "\u0646\u0635 \u0645\u062E\u062A\u0635\u0631 \u062A\u062D\u062A 280 \u062D\u0631\u0641" },
  { id: "tiktok", label: "\u062A\u064A\u0643 \u062A\u0648\u0643", ratio: "9:16", dims: "1080x1920", tips: "\u0641\u064A\u062F\u064A\u0648 \u0639\u0645\u0648\u062F\u064A 15-60 \u062B\u0627\u0646\u064A\u0629" },
  { id: "facebook", label: "\u0641\u064A\u0633\u0628\u0648\u0643", ratio: "1.91:1 \u0623\u0648 1:1", dims: "1200x630", tips: "\u0646\u0635\u0648\u0635 \u0637\u0648\u064A\u0644\u0629 \u0645\u0633\u0645\u0648\u062D" },
  { id: "linkedin", label: "\u0644\u064A\u0646\u0643\u062F\u0625\u0646", ratio: "1.91:1 \u0623\u0648 1:1", dims: "1200x627", tips: "\u0646\u0635 \u0631\u0633\u0645\u064A \u0627\u062D\u062A\u0631\u0627\u0641\u064A" },
  { id: "snapchat", label: "\u0633\u0646\u0627\u0628 \u0634\u0627\u062A", ratio: "9:16", dims: "1080x1920", tips: "\u0645\u062D\u062A\u0648\u0649 \u0639\u0641\u0648\u064A \u062E\u0641\u064A\u0641" }
];
var TYPES = [
  { id: "snap", label: "\u0644\u0642\u0637\u0629", em: "\u{1F4F8}" },
  { id: "carousel", label: "\u0643\u0627\u0631\u0648\u0633\u064A\u0644", em: "\u{1F3A0}" },
  { id: "offer", label: "\u0639\u0631\u0636 \u0633\u0639\u0631\u064A", em: "\u{1F3F7}\uFE0F" },
  { id: "testimonial", label: "\u0634\u0647\u0627\u062F\u0629 \u0639\u0645\u064A\u0644", em: "\u2B50" },
  { id: "beforeafter", label: "\u0642\u0628\u0644 / \u0628\u0639\u062F", em: "\u{1F504}" },
  { id: "faq", label: "\u0633\u0624\u0627\u0644 \u0648\u062C\u0648\u0627\u0628", em: "\u2753" }
];
var TN = { snap: "\u0644\u0642\u0637\u0629", carousel: "\u0643\u0627\u0631\u0648\u0633\u064A\u0644 (\u0633\u0644\u0633\u0644\u0629 \u0634\u0631\u0627\u0626\u062D)", offer: "\u0639\u0631\u0636 \u0633\u0639\u0631\u064A", testimonial: "\u0634\u0647\u0627\u062F\u0629 \u0639\u0645\u064A\u0644", beforeafter: "\u062A\u0635\u0645\u064A\u0645 \u0642\u0628\u0644 / \u0628\u0639\u062F", faq: "\u0633\u0624\u0627\u0644 \u0648\u062C\u0648\u0627\u0628 (\u0643\u0633\u0631 \u0627\u0639\u062A\u0631\u0627\u0636)", launch: "\u0625\u0637\u0644\u0627\u0642 \u0645\u0646\u062A\u062C \u062C\u062F\u064A\u062F", myth: "\u062A\u0635\u062D\u064A\u062D \u062E\u0631\u0627\u0641\u0629", occasion: "\u062A\u0647\u0646\u0626\u0629 \u0648\u0645\u0646\u0627\u0633\u0628\u0629" };
var TI = { snap: "\u0635\u0645\u0645 \u0627\u0644\u0646\u0635 \u0644\u064A\u0643\u0648\u0646 \u0644\u0633\u062A\u0648\u0631\u064A \u0639\u0645\u0648\u062F\u064A. \u0646\u0635\u0648\u0635 \u0642\u0635\u064A\u0631\u0629 \u062C\u062F\u0627\u064B \u0648\u0645\u0644\u0641\u062A\u0629. Call to Action \u0633\u0631\u064A\u0639.", carousel: "\u0642\u0633\u0651\u0645 \u0627\u0644\u0645\u062D\u062A\u0648\u0649 \u0625\u0644\u0649 5\u20137 \u0634\u0631\u0627\u0626\u062D \u0645\u062A\u0633\u0644\u0633\u0644\u0629: \u0627\u0644\u0634\u0631\u064A\u062D\u0629 1 \u063A\u0644\u0627\u0641 \u064A\u0648\u0642\u0641 \u0627\u0644\u062A\u0645\u0631\u064A\u0631\u060C \u0627\u0644\u0634\u0631\u0627\u0626\u062D \u0627\u0644\u0648\u0633\u0637\u0649 \u0641\u0643\u0631\u0629 \u0648\u0627\u062D\u062F\u0629 \u0644\u0643\u0644 \u0634\u0631\u064A\u062D\u0629 \u0628\u0639\u0646\u0648\u0627\u0646 \u0642\u0635\u064A\u0631\u060C \u0648\u0627\u0644\u0634\u0631\u064A\u062D\u0629 \u0627\u0644\u0623\u062E\u064A\u0631\u0629 \u062F\u0639\u0648\u0629 \u0641\u0639\u0644. \u062D\u0627\u0641\u0638 \u0639\u0644\u0649 \u062A\u0646\u0627\u0633\u0642 \u0628\u0635\u0631\u064A \u0628\u064A\u0646 \u0627\u0644\u0634\u0631\u0627\u0626\u062D.", offer: "\u0623\u0628\u0631\u0632 \u0627\u0644\u0633\u0639\u0631 \u0643\u0628\u0637\u0644 \u0628\u0635\u0631\u064A (\u0627\u0644\u0645\u0631\u0633\u0627\u0629 \u0627\u0644\u0633\u0639\u0631\u064A\u0629: \u0627\u0644\u0633\u0639\u0631 \u0627\u0644\u0642\u062F\u064A\u0645 \u0645\u0634\u0637\u0648\u0628 \u0635\u063A\u064A\u0631 \u0648\u0627\u0644\u062C\u062F\u064A\u062F \u0636\u062E\u0645). \u0623\u0636\u0641 \u0639\u0646\u0635\u0631 \u0646\u062F\u0631\u0629 \u0635\u0631\u064A\u062D (\u0645\u062F\u0629/\u0643\u0645\u064A\u0629 \u0645\u062D\u062F\u0648\u062F\u0629) \u0648CTA \u0648\u0627\u062D\u062F \u062D\u0627\u0633\u0645. \u062A\u062C\u0646\u0651\u0628 \u0623\u064A \u062A\u0634\u062A\u064A\u062A \u0639\u0646 \u0627\u0644\u0639\u0631\u0636.", testimonial: "\u0635\u0645\u0651\u0645 \u0634\u0647\u0627\u062F\u0629 \u0627\u0644\u0639\u0645\u064A\u0644 \u0627\u0644\u062A\u064A \u0623\u062F\u062E\u0644\u0647\u0627 \u0635\u0627\u062D\u0628 \u0627\u0644\u0639\u0645\u0644 \u0643\u0628\u0637\u0644 \u0628\u0635\u0631\u064A \u0628\u062E\u0637 \u0643\u0628\u064A\u0631 (\u0627\u0642\u062A\u0628\u0627\u0633)\u060C \u0645\u0639 \u0627\u0633\u0645 \u0627\u0644\u0639\u0645\u064A\u0644 \u0648\u0635\u0641\u062A\u0647 \u0623\u0633\u0641\u0644\u0647 \u0628\u0634\u0643\u0644 \u0645\u0648\u062B\u0648\u0642. \u0646\u0628\u0631\u0629 \u0635\u0627\u062F\u0642\u0629 \u062F\u0648\u0646 \u0645\u0628\u0627\u0644\u063A\u0629. \u0645\u0645\u0646\u0648\u0639 \u0627\u062E\u062A\u0644\u0627\u0642 \u0623\u064A \u0631\u0623\u064A \u0644\u0645 \u064A\u062F\u062E\u0644\u0647 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645.", beforeafter: "\u0642\u0633\u0651\u0645 \u0627\u0644\u0625\u0637\u0627\u0631 \u0625\u0644\u0649 (\u0642\u0628\u0644) \u0648(\u0628\u0639\u062F) \u0628\u062A\u0628\u0627\u064A\u0646 \u0648\u0627\u0636\u062D \u0648\u0645\u062A\u0648\u0627\u0632\u0646. \u0623\u0628\u0631\u0632 \u0627\u0644\u062A\u062D\u0648\u0651\u0644 \u0628\u0635\u0631\u064A\u0627\u064B \u0643\u0628\u0637\u0644\u060C \u0645\u0639 \u0639\u0646\u0648\u0627\u0646 \u0642\u0635\u064A\u0631 \u064A\u0644\u062E\u0651\u0635 \u0627\u0644\u0646\u062A\u064A\u062C\u0629. \u062D\u0627\u0641\u0638 \u0639\u0644\u0649 \u0648\u0627\u0642\u0639\u064A\u0629 \u0627\u0644\u0645\u0634\u0647\u062F\u064A\u0646.", faq: "\u0627\u0639\u0631\u0636 \u0633\u0624\u0627\u0644\u0627\u064B \u0648\u062C\u0648\u0627\u0628\u0627\u064B \u0643\u0639\u0646\u0635\u0631\u064A\u0646 \u0646\u0635\u064A\u064A\u0646 \u0648\u0627\u0636\u062D\u064A\u0646 \u0639\u0644\u0649 \u0627\u0644\u062A\u0635\u0645\u064A\u0645: \u0633\u0624\u0627\u0644 \u0628\u0627\u0631\u0632 \u0641\u064A \u0627\u0644\u0623\u0639\u0644\u0649 \u064A\u0637\u0631\u062D \u0627\u0639\u062A\u0631\u0627\u0636\u0627\u064B/\u0641\u0636\u0648\u0644\u0627\u064B \u0634\u0627\u0626\u0639\u0627\u064B\u060C \u0648\u062C\u0648\u0627\u0628\u0627\u064B \u0645\u0645\u064A\u0651\u0632\u0627\u064B \u0641\u064A \u0627\u0644\u0623\u0633\u0641\u0644 \u064A\u0643\u0633\u0631 \u0627\u0644\u0627\u0639\u062A\u0631\u0627\u0636 \u0628\u062C\u0645\u0644\u0629 \u0637\u0645\u0623\u0646\u0629 \u0645\u0642\u0646\u0639\u0629. \u0645\u064A\u0651\u0632 \u0627\u0644\u0633\u0624\u0627\u0644 \u0639\u0646 \u0627\u0644\u062C\u0648\u0627\u0628 \u0628\u0635\u0631\u064A\u0627\u064B (\u0627\u0644\u062D\u062C\u0645/\u0627\u0644\u0645\u0648\u0636\u0639/\u0625\u0634\u0627\u0631\u0629 \u0633-\u062C)\u060C \u0648\u0645\u0645\u0646\u0648\u0639 \u062C\u0639\u0644 \u0627\u0633\u0645 \u0627\u0644\u0645\u0646\u062A\u062C \u0648\u062D\u062F\u0647 \u0647\u0648 \u0627\u0644\u062C\u0648\u0627\u0628 \u2014 \u0627\u0644\u062C\u0648\u0627\u0628 \u062C\u0645\u0644\u0629 \u0641\u0627\u0626\u062F\u0629 \u062D\u0642\u064A\u0642\u064A\u0629.", launch: "\u0623\u0628\u0631\u0632 \u0627\u0644\u0645\u0646\u062A\u062C/\u0627\u0644\u062E\u062F\u0645\u0629 \u0627\u0644\u062C\u062F\u064A\u062F\u0629 \u0643\u0628\u0637\u0644 \u0628\u0635\u0631\u064A \u0645\u0639 \u0639\u0646\u0648\u0627\u0646 \u064A\u062B\u064A\u0631 \u0627\u0644\u0641\u0636\u0648\u0644 \u0648\u0627\u0644\u0625\u062B\u0627\u0631\u0629 \u0628\u0644\u062D\u0638\u0629 \u0643\u0634\u0641/\u0625\u0637\u0644\u0627\u0642. \u0623\u0636\u0641 CTA \u0648\u0627\u0636\u062D \u0644\u0644\u0627\u0643\u062A\u0634\u0627\u0641/\u0627\u0644\u0637\u0644\u0628. \u0646\u0628\u0631\u0629 \u0627\u062D\u062A\u0641\u0627\u0644\u064A\u0629 \u062A\u0634\u0639\u0631 \u0628\u0627\u0644\u062C\u062F\u0651\u0629 \u0648\u0627\u0644\u062A\u0645\u064A\u0651\u0632.", myth: "\u0642\u0633\u0651\u0645 \u0627\u0644\u0641\u0643\u0631\u0629 \u0625\u0644\u0649 \u062E\u0631\u0627\u0641\u0629 \u0634\u0627\u0626\u0639\u0629 (\u062A\u064F\u0639\u0631\u0636 \u0643\u0627\u0639\u062A\u0642\u0627\u062F \u062E\u0627\u0637\u0626) \u062B\u0645 \u0627\u0644\u062D\u0642\u064A\u0642\u0629 \u0627\u0644\u0635\u062D\u064A\u062D\u0629 \u0628\u0627\u0631\u0632\u0629 \u0648\u0648\u0627\u062B\u0642\u0629. \u0627\u0643\u0633\u0631 \u0627\u0644\u062E\u0631\u0627\u0641\u0629 \u0628\u0635\u0631\u064A\u0627\u064B \u0648\u0627\u0646\u062A\u0647\u0650 \u0628\u0645\u0648\u0642\u0641 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u0627\u0644\u0648\u0627\u0636\u062D. \u0644\u0627 \u062A\u062E\u062A\u0644\u0642 \u0645\u0639\u0644\u0648\u0645\u0629 \u0637\u0628\u064A\u0629/\u0642\u0627\u0646\u0648\u0646\u064A\u0629 \u062D\u0633\u0627\u0633\u0629.", occasion: "\u0635\u0645\u0651\u0645 \u062A\u0647\u0646\u0626\u0629 \u0627\u062D\u062A\u0641\u0627\u0644\u064A\u0629 \u062F\u0627\u0641\u0626\u0629 \u062A\u0639\u0643\u0633 \u0631\u0648\u062D \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0629\u060C \u062A\u062C\u0645\u0639 \u0628\u064A\u0646 \u0647\u0648\u064A\u0629 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u0648\u0623\u062C\u0648\u0627\u0621 \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0629. \u0646\u0635 \u0642\u0635\u064A\u0631 \u0645\u0639\u0628\u0651\u0631 \u0648\u0628\u0635\u0631\u064A \u0627\u062D\u062A\u0641\u0627\u0644\u064A \u0631\u0627\u0642\u064D \u062F\u0648\u0646 \u0627\u0628\u062A\u0630\u0627\u0644." };
function normalizeAr(s) {
  return (s || "").replace(/[\u064B-\u0652\u0670]/g, "").replace(/[إأآا]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/[^\u0621-\u064Aa-zA-Z0-9 ]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
}
function isWeakIdea(idea, type, biz) {
  const raw = (idea || "").trim();
  if (!raw) return true;
  const n = normalizeAr(raw);
  if (n.length < 3) return true;
  const typeNames = [TN[type] || "", type, TYPES.find((t2) => t2.id === type)?.label || ""];
  for (const tn of typeNames) {
    if (tn && normalizeAr(tn) === n) return true;
  }
  if (normalizeAr(biz.field || "") === n) return true;
  if (normalizeAr(biz.name || "") === n) return true;
  const generic = ["\u062A\u0635\u0645\u064A\u0645", "\u0627\u0639\u0644\u0627\u0646", "\u0645\u0646\u0634\u0648\u0631", "\u0628\u0648\u0633\u062A", "\u0645\u062D\u062A\u0648\u064A", "\u0634\u064A", "\u0634\u064A\u0621", "\u0627\u064A \u0634\u064A", "\u0627\u064A \u0634\u064A\u0621", "\u0635\u0648\u0631\u0647", "\u0635\u0648\u0631\u0629", "\u062C\u062F\u064A\u062F", "\u062A\u0633\u0648\u064A\u0642", "\u0628\u0648\u0633\u062A\u0631", "\u062F\u064A\u0632\u0627\u064A\u0646", "\u0645\u0646\u062A\u062C", "\u0645\u0646\u062A\u062C\u0627\u062A", "\u062E\u062F\u0645\u0647", "\u062E\u062F\u0645\u0627\u062A", "\u0633\u0644\u0639\u0647", "\u0633\u0644\u0639", "\u0628\u0636\u0627\u0639\u0647"];
  if (generic.includes(n)) return true;
  return false;
}
var INQILAB_MECHANISMS = [
  // المجموعة أ — فيزيائية
  { id: "revealing", en: "REVEALING what is hidden inside", ar: "\u0643\u0634\u0641 \u0645\u0627 \u0628\u0627\u0644\u062F\u0627\u062E\u0644", group: "a", destructive: false },
  { id: "opening", en: "OPENING to show the inner world", ar: "\u0627\u0644\u0641\u062A\u062D \u0644\u0625\u0638\u0647\u0627\u0631 \u0627\u0644\u0639\u0627\u0644\u0645 \u0627\u0644\u062F\u0627\u062E\u0644\u064A", group: "a", destructive: false },
  { id: "unzipping", en: "UNZIPPING / UNWRAPPING / PEELING away layers", ar: "\u0641\u062A\u062D \u0627\u0644\u0633\u062D\u0651\u0627\u0628/\u0627\u0644\u063A\u0644\u0627\u0641/\u0627\u0644\u062A\u0642\u0634\u064A\u0631", group: "a", destructive: false },
  { id: "bending", en: "BENDING / FOLDING / UNFOLDING into a new shape", ar: "\u0627\u0644\u0627\u0646\u062B\u0646\u0627\u0621/\u0627\u0644\u0637\u064A\u0651/\u0641\u062A\u062D \u0627\u0644\u0637\u064A\u0651", group: "a", destructive: false },
  { id: "splitting", en: "SPLITTING to expose dual nature (two clean halves)", ar: "\u0627\u0644\u0627\u0646\u0642\u0633\u0627\u0645 \u0644\u0625\u0638\u0647\u0627\u0631 \u0627\u0644\u0637\u0628\u064A\u0639\u0629 \u0627\u0644\u0645\u0632\u062F\u0648\u062C\u0629", group: "a", destructive: false },
  { id: "containing", en: "CONTAINING powerful forces within", ar: "\u0627\u062D\u062A\u0648\u0627\u0621 \u0642\u0648\u0649 \u0647\u0627\u0626\u0644\u0629 \u0628\u0627\u0644\u062F\u0627\u062E\u0644", group: "a", destructive: false },
  { id: "stopping", en: "STOPPING time around the product", ar: "\u0625\u064A\u0642\u0627\u0641 \u0627\u0644\u0632\u0645\u0646 \u062D\u0648\u0644 \u0627\u0644\u0645\u0646\u062A\u062C", group: "a", destructive: false },
  { id: "tearing", en: "TEARING / RIPPING open", ar: "\u0627\u0644\u062A\u0645\u0632\u064A\u0642/\u0627\u0644\u0634\u0642", group: "a", destructive: true },
  { id: "cracking", en: "CRACKING / SHATTERING the surface", ar: "\u0627\u0644\u062A\u0634\u0642\u0651\u0642/\u0627\u0644\u0627\u0646\u0634\u0637\u0627\u0631", group: "a", destructive: true },
  { id: "melting", en: "MELTING / DISSOLVING to expose what is beneath", ar: "\u0627\u0644\u0630\u0648\u0628\u0627\u0646/\u0627\u0644\u062A\u062D\u0644\u0651\u0644", group: "a", destructive: true },
  // المجموعة ب — استعارة بصرية (مفضّلة للتنوّع)
  { id: "fusion", en: "VISUAL FUSION: merge the product with a second meaningful object so they become one", ar: "\u0627\u0644\u062F\u0645\u062C \u0627\u0644\u0628\u0635\u0631\u064A", group: "b", destructive: false },
  { id: "doublemeaning", en: "DOUBLE-MEANING: one silhouette that reads as two things at once", ar: "\u0627\u0644\u0645\u0639\u0646\u0649 \u0627\u0644\u0645\u0632\u062F\u0648\u062C", group: "b", destructive: false },
  { id: "analogy", en: "VISUAL ANALOGY: place the product beside an unexpected object that explains its benefit", ar: "\u0627\u0644\u0642\u064A\u0627\u0633 \u0627\u0644\u0628\u0635\u0631\u064A", group: "b", destructive: false },
  { id: "negativespace", en: "NEGATIVE SPACE: the empty space around the product forms a second hidden image", ar: "\u0627\u0644\u0641\u0631\u0627\u063A \u0627\u0644\u0633\u0644\u0628\u064A", group: "b", destructive: false },
  { id: "shadow", en: "SHADOW PLAY / SHADOW STORYTELLING: the product's shadow becomes a different, meaningful shape", ar: "\u0644\u0639\u0628 \u0627\u0644\u0638\u0644 / \u062D\u0643\u0627\u064A\u0629 \u0627\u0644\u0638\u0644", group: "b", destructive: false },
  { id: "reflection", en: "REFLECTION TWIST / REFLECTION PARADOX: the product's reflection shows a transformed/emotional version", ar: "\u0627\u0646\u0639\u0643\u0627\u0633 \u0645\u062A\u062D\u0648\u0651\u0644", group: "b", destructive: false },
  { id: "hyperbole", en: "VISUAL HYPERBOLE: exaggerate ONE attribute (size, scale, effect) to dramatize the benefit", ar: "\u0627\u0644\u0645\u0628\u0627\u0644\u063A\u0629 \u0627\u0644\u0628\u0635\u0631\u064A\u0629", group: "b", destructive: false },
  { id: "typographic", en: "TYPOGRAPHIC FUSION: letters or words physically complete the product or scene", ar: "\u0627\u0644\u062F\u0645\u062C \u0627\u0644\u0637\u0628\u0627\u0639\u064A", group: "b", destructive: false },
  { id: "scale", en: "SCALE DISRUPTION: dramatic size contrast (tiny product, vast space \u2014 or vice versa)", ar: "\u062A\u0628\u0627\u064A\u0646 \u0627\u0644\u062D\u062C\u0645 \u0627\u0644\u062F\u0631\u0627\u0645\u064A", group: "b", destructive: false },
  { id: "silhouette", en: "SILHOUETTE STORYTELLING: a single bold silhouette carries the whole idea", ar: "\u062D\u0643\u0627\u064A\u0629 \u0627\u0644\u0638\u0644\u0651\u064A\u0629", group: "b", destructive: false },
  { id: "substitution", en: "OBJECT SUBSTITUTION: the product takes the role of an everyday object", ar: "\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0627\u0644\u063A\u0631\u0636", group: "b", destructive: false },
  { id: "beforeafter", en: "BEFORE/AFTER IN ONE FRAME: HORIZONTAL top/bottom stacked split (AFTER on top, BEFORE on bottom) showing transformation \u2014 never a vertical left/right split", ar: "\u0642\u0628\u0644/\u0628\u0639\u062F \u0641\u064A \u0625\u0637\u0627\u0631 \u0648\u0627\u062D\u062F", group: "b", destructive: false }
];
var INQILAB_ROTATION_ORDER = (() => {
  const b = INQILAB_MECHANISMS.filter((m) => m.group === "b").map((m) => m.id);
  const a = INQILAB_MECHANISMS.filter((m) => m.group === "a").map((m) => m.id);
  const order = [];
  const max = Math.max(a.length, b.length);
  let ai = 0, bi = 0;
  while (order.length < a.length + b.length) {
    if (bi < b.length) order.push(b[bi++]);
    if (bi < b.length) order.push(b[bi++]);
    if (ai < a.length) order.push(a[ai++]);
  }
  void max;
  return order;
})();
function hashSeed(s) {
  let h = 2166136261;
  const str = s || "";
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = h * 16777619 >>> 0;
  }
  return h >>> 0;
}
function pickInqilabMechanism(seedNum, excludeIds = []) {
  const order = excludeIds.length ? INQILAB_ROTATION_ORDER.filter((id2) => !excludeIds.includes(id2)) : INQILAB_ROTATION_ORDER;
  const safeOrder = order.length ? order : INQILAB_ROTATION_ORDER;
  const idx = (seedNum % safeOrder.length + safeOrder.length) % safeOrder.length;
  const id = safeOrder[idx];
  return INQILAB_MECHANISMS.find((m) => m.id === id) || INQILAB_MECHANISMS[0];
}
function buildTargetMechanismBlock(mech, hasProduct) {
  const lines = [];
  lines.push("\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501");
  lines.push("TARGET MECHANISM FOR THIS GENERATION \u2014 USE THIS ONE (do NOT default to opening/revealing):");
  lines.push("\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501");
  lines.push(`\u25AA THE chosen conceptual device for THIS image is: ${mech.en}`);
  lines.push("\u25AA Build the entire concept around THIS single device. Do NOT silently switch to a different, easier device (especially plain opening/revealing) unless this one is physically impossible for the idea.");
  if (mech.group === "b") {
    lines.push("\u25AA This is a VISUAL-METAPHOR (Cannes-style) device \u2014 keep the product fully intact; the metaphor lives in shadow, reflection, negative space, scale, fusion, silhouette, or typography.");
  }
  if (mech.destructive) {
    if (hasProduct) {
      lines.push("\u25AA IMPORTANT: this is a DESTRUCTIVE device. A real product image was uploaded, so this effect MUST happen ONLY in the SURROUNDINGS (background, environment, props, light, shadows, framing) \u2014 it must NEVER touch, deform, tear, crack, or dissolve the uploaded product body itself. The product stays 100% intact and identical to the upload.");
    } else {
      lines.push("\u25AA This is a DESTRUCTIVE-style device. You may apply it expressively in the scene, but the hero product itself must still read as brand-new, pristine, and undamaged (the effect reveals/dramatizes \u2014 it never ages or ruins the product).");
    }
  }
  return lines.join("\n");
}
function buildFontLayer(biz, mode) {
  const hd = fontDesc(biz.headlineFont);
  const bd = fontDesc(biz.bodyFont);
  if (!hd && !bd) return "";
  const hLabel = fontLabelEn(biz.headlineFont);
  const bLabel = fontLabelEn(biz.bodyFont);
  const parts = [];
  if (hd) parts.push(`Headlines / hook text should use ${hLabel} \u2014 ${hd}.`);
  if (bd) parts.push(`Body / supporting text should use ${bLabel} \u2014 ${bd}.`);
  const sharedTail = ` Render any Arabic text in this exact typographic character. This affects ONLY the typeface character of the text \u2014 it does NOT change the visual concept, composition, colors, or the creative mechanism in any way.`;
  if (mode === "conceptual") {
    return `

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
TYPOGRAPHY PREFERENCE (SECONDARY \u2014 conceptual mode)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
- Keep this mode's rule intact: the visual must work WITHOUT text and text stays minimal/secondary. Do NOT add big poster typography just because of this preference.
- ONLY IF text appears at all: ${parts.join(" ")}${sharedTail}`;
  }
  return `

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
BRAND TYPOGRAPHY (\u062E\u0637\u0648\u0637 \u0627\u0644\u0647\u0648\u064A\u0629)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
- ${parts.join("\n- ")}${sharedTail}`;
}
var SHOWCASE_AXES = [
  { id: "gravity", ar: "\u0639\u0644\u0627\u0642\u0629 \u0627\u0644\u0645\u0646\u062A\u062C \u0628\u0627\u0644\u062C\u0627\u0630\u0628\u064A\u0629", en: "this generation's concept should explore the product's relationship with GRAVITY and weightlessness \u2014 invent your own fresh physical situation around that idea" },
  { id: "human", ar: "\u062A\u0641\u0627\u0639\u0644 \u0625\u0646\u0633\u0627\u0646\u064A/\u0644\u0645\u0633\u0629", en: "this generation's concept should explore a genuine HUMAN presence or touch interacting with the product \u2014 invent your own fresh, tasteful moment" },
  { id: "light", ar: "\u0627\u0644\u0636\u0648\u0621 \u0648\u0627\u0644\u0638\u0644 \u0643\u0642\u0635\u0629", en: "this generation's concept should let LIGHT and SHADOW carry the whole story around the product \u2014 invent your own fresh cinematic idea" },
  { id: "scale", ar: "\u0644\u0639\u0628\u0629 \u0627\u0644\u0645\u0642\u064A\u0627\u0633/\u0627\u0644\u062A\u0628\u0627\u064A\u0646", en: "this generation's concept should play with SCALE, proportion or contrast around the product \u2014 invent your own fresh idea (never by deforming the product)" },
  { id: "motion", ar: "\u062D\u0631\u0643\u0629/\u0637\u0627\u0642\u0629 \u0645\u062D\u064A\u0637\u0629", en: "this generation's concept should capture a sense of MOTION or energy frozen around the product \u2014 invent your own fresh dynamic idea" },
  { id: "reveal", ar: "\u0644\u062D\u0638\u0629 \u0643\u0634\u0641/\u062A\u062A\u0648\u064A\u062C", en: "this generation's concept should be a REVEAL or coronation moment that elevates the product \u2014 invent your own fresh, original staging" },
  { id: "material", ar: "\u0645\u0644\u0645\u0633/\u062E\u0627\u0645\u0629 \u0645\u062D\u064A\u0637\u0629", en: "this generation's concept should build a refined TEXTURE or material world around the product \u2014 invent your own fresh tactile idea" },
  { id: "emotion", ar: "\u0634\u0639\u0648\u0631/\u0639\u0627\u0637\u0641\u0629 \u0645\u062C\u0631\u0651\u062F\u0629", en: "this generation's concept should translate ONE pure EMOTION into a physical scene around the product \u2014 invent your own fresh, surprising idea" },
  { id: "space", ar: "\u0641\u0631\u0627\u063A/\u0647\u0646\u062F\u0633\u0629/\u0625\u0637\u0627\u0631", en: "this generation's concept should use NEGATIVE SPACE, geometry or framing to make the product monumental \u2014 invent your own fresh architectural idea" },
  { id: "openreveal", ar: "\u0641\u062A\u062D/\u0643\u0634\u0641 \u0644\u0637\u064A\u0641 \u063A\u064A\u0631 \u0645\u064F\u062F\u0645\u0651\u0631", en: "this generation's concept may use a GENTLE, NON-DESTRUCTIVE OPENING or REVEAL of the product itself \u2014 unlimited creativity in form and idea (e.g. an elegant layered reveal, a clean mirror-split into two pristine identical halves, an inner-world reveal, a graceful unfolding) that keeps the product appetizing, whole, and faithful to its identity \u2014 invent your own fresh, award-winning execution" },
  { id: "open", ar: "\u062D\u0631\u064A\u0651\u0629 \u062A\u0627\u0645\u0651\u0629", en: "this generation's concept is COMPLETELY OPEN \u2014 invent any original, never-seen, award-winning physical situation that fits this exact product" }
];
function pickShowcaseAxis(seedNum) {
  const n = SHOWCASE_AXES.length;
  const idx = (seedNum % n + n) % n;
  return SHOWCASE_AXES[idx];
}
function buildCleanShowcaseLayer(biz, seedNum, mode, type) {
  const picked = (biz.selectedProduct || "").trim();
  if (!picked) return "";
  const _hasRealPrice = !!(biz.contactPrice || "").trim();
  const hasProductImg = !!biz.productImage;
  const isInqilab = mode === "inqilab";
  const axis = pickShowcaseAxis(seedNum);
  const identityRule = hasProductImg ? `IDENTITY LOCK (a REAL photo of the product was uploaded \u2014 critical): the OUTER appearance of \xAB${picked}\xBB (its exact shape, colors, materials, texture, logo/identity, proportions) MUST faithfully match the uploaded photo. If the concept GENTLY OPENS or REVEALS the product, the revealed INTERIOR must be a believable, appetizing continuation of THIS exact same product (same materials/ingredients/identity) \u2014 NEVER a different item, NEVER another product, NEVER restyled into something else. The product must always remain unmistakably the SAME uploaded product.` : `IDENTITY FREEDOM (no product photo was uploaded): render \xAB${picked}\xBB from its description with full creative freedom; if the concept OPENS or REVEALS it, freely imagine a premium, appetizing, coherent interior for it. It must still read as ONE single coherent \xAB${picked}\xBB, never turned into a different product.`;
  const isBeforeAfter = type === "beforeafter";
  const _foodHay = `${biz.field || ""} ${biz.desc || ""} ${picked}`.toLowerCase();
  const isFood = ["\u0645\u0637\u0639\u0645", "\u0645\u0637\u0627\u0639\u0645", "\u0643\u0627\u0641\u064A\u0647", "\u0643\u0627\u0641\u064A", "\u0645\u0642\u0647\u0649", "\u0642\u0647\u0648\u0629", "\u0642\u0647\u0648\u0647", "\u0643\u0648\u0641\u064A", "coffee", "cafe", "restaurant", "food", "\u0645\u0623\u0643\u0648\u0644\u0627\u062A", "\u0645\u0627\u0643\u0648\u0644\u0627\u062A", "\u0648\u062C\u0628\u0629", "\u0648\u062C\u0628\u0627\u062A", "\u0628\u0631\u062C\u0631", "\u0628\u0631\u063A\u0631", "burger", "\u0628\u064A\u062A\u0632\u0627", "pizza", "\u0634\u0627\u0648\u0631\u0645\u0627", "\u0628\u0631\u0648\u0633\u062A", "\u062F\u062C\u0627\u062C", "\u0645\u0634\u0648\u064A\u0627\u062A", "\u0645\u0634\u0627\u0648\u064A", "\u0633\u0627\u0646\u062F\u0648\u064A\u062A\u0634", "\u0633\u0627\u0646\u062F\u0648\u062A\u0634", "sandwich", "\u0635\u0645\u0648\u0646\u0629", "\u0635\u0645\u0648\u0646", "\u062D\u0644\u0648\u064A\u0627\u062A", "\u062D\u0644\u0627", "\u062D\u0644\u0649", "dessert", "bakery", "\u0645\u062E\u0628\u0648\u0632\u0627\u062A", "\u0645\u0639\u062C\u0646\u0627\u062A", "\u0639\u0635\u064A\u0631", "\u0639\u0635\u0627\u0626\u0631", "\u0645\u0634\u0631\u0648\u0628", "\u0645\u0634\u0631\u0648\u0628\u0627\u062A", "drink", "juice", "\u0622\u064A\u0633 \u0643\u0631\u064A\u0645", "\u0627\u064A\u0633 \u0643\u0631\u064A\u0645", "ice cream", "\u0641\u0637\u0648\u0631", "\u063A\u062F\u0627\u0621", "\u0639\u0634\u0627\u0621", "\u0623\u0643\u0644", "\u0627\u0643\u0644", "\u0637\u0628\u062E", "\u0645\u0637\u0628\u062E", "dish", "meal", "\u0643\u0628\u0627\u0628", "\u0641\u0644\u0627\u0641\u0644", "\u062D\u0645\u0635", "\u0645\u0646\u064A\u0648", "tea", "\u0634\u0627\u064A"].some((s) => _foodHay.includes(s));
  const beforeAfterClause = isBeforeAfter ? `

\u2501\u2501\u2501 BEFORE/AFTER COMPATIBILITY (\u0646\u0648\u0639 \u0627\u0644\u0645\u062D\u062A\u0648\u0649 = \u0642\u0628\u0644/\u0628\u0639\u062F) \u2014 \u0623\u0639\u0644\u0649 \u0623\u0648\u0644\u0648\u064A\u0629 \u0644\u0647\u0630\u0627 \u0627\u0644\u0646\u0648\u0639 \u2501\u2501\u2501
- This post's content type is BEFORE/AFTER. The boundaries below must NOT collapse the design into a single static product beauty-shot. A TWO-STATE composition (before \u2194 after, via split / mirror / sequential flow within ONE frame) is REQUIRED and is the dominant idea.
- "Product kept whole / single hero" means the product's OWN IDENTITY must never be deformed or shown as a different/damaged item \u2014 it does NOT mean you may only show one single state. Showing the same product (or its result) across the two before/after states is REQUIRED and fully allowed.
${isFood ? '- FOOD CASE: the "AFTER" state MAY legitimately show the meal finished \u2014 an elegantly clean, near-empty plate/cup styled as classy proof of enjoyment. This is NOT "damaged/unappetizing product"; it is the intended after-state and is explicitly allowed here. The "BEFORE" state shows the same dish whole, fresh and mouth-watering.' : "- The contrast between the two states must be clearly visible; the product/result stays premium and faithful in the AFTER state."}
- Do NOT fake the contrast with a lighting/color-grade trick \u2014 both states share the same premium lighting; the difference comes from the SITUATION / STATE / RESULT.` : ``;
  const ratioModes = mode === "conceptual_services" || mode === "inqilab" || mode === "dawaran";
  const colorRatioBlock = ratioModes ? `

COLOR RATIO DISCIPLINE \u2014 90 / 7 / 3 (applies to the BACKGROUND, environment, lighting and surrounding props ONLY \u2014 because a product was picked from the client's library):
- Distribute the brand identity palette by this professional ratio across the SCENE AROUND the product:
  \u2022 90% DOMINANT \u2014 the brand PRIMARY color (${biz.colors.p}) governs the main background / dominant surface and overall tone, with an almost monochromatic, overwhelmingly dominant presence.
  \u2022 7% SECONDARY \u2014 the brand SECONDARY color (${biz.colors.s}) carries subtle depth, shadow and supporting surfaces only.
  \u2022 3% ACCENT \u2014 the brand ACCENT color (${biz.colors.a}) is reserved for tiny high-impact highlights, sparks, and the call-to-action / key typographic accent ONLY.
- This is a BALANCE guideline for the surrounding scene, NOT a literal pixel measurement \u2014 keep it tasteful, premium and ART-DIRECTED; never flat or evenly striped.
- CRITICAL \u2014 this ratio NEVER recolors the product \xAB${picked}\xBB itself: the product keeps its EXACT own colors, material and identity. The 90/7/3 applies strictly to the background/atmosphere/lighting/props around it, never to the product body.
- This ratio is a COLOR-BALANCE boundary only; it does NOT replace or weaken the chosen style's creative mechanism, mood, concept or storytelling \u2014 the style stays fully itself.` : ``;
  const openingClause = isInqilab ? `If \u2014 and only if \u2014 the chosen INQILAB transformation involves OPENING or REVEALING \xAB${picked}\xBB itself, that opening MUST stay GENTLE and NON-DESTRUCTIVE (an elegant layered reveal, a clean cross-section, a pristine split into identical appetizing halves) \u2014 never violent tearing, shattering, or crushing of the product body.` : `Do NOT force any opening/reveal of \xAB${picked}\xBB \u2014 let the chosen style's OWN creative mechanism decide the concept. Any reveal, if it happens at all, must stay gentle and faithful to the product.`;
  return `

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
PRODUCT SHOWCASE \u2014 SHARED BOUNDARIES ONLY (a REAL product \xAB${picked}\xBB was picked from the client's library)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
IMPORTANT \u2014 THIS LAYER DOES NOT REPLACE THE CHOSEN STYLE: the selected creative style above keeps FULL command of the concept, mechanism, mood and storytelling. Each style must stay clearly itself \u2014 do NOT collapse every style into the same look. This layer only adds the non-negotiable product-integrity boundaries below; the BACKGROUND, palette, environment, lighting mood and composition stay FULLY FREE and are driven entirely by the chosen style's own personality and creative mechanism \u2014 there is NO forced uniform backdrop and NO forced brand-color background here.

BOUNDARY 2 \u2014 PRODUCT IDENTITY:
- ${identityRule}
- Do NOT turn the product INTO another object or a different product, and do NOT restyle/regenerate its identity into something no longer recognizably \xAB${picked}\xBB. Do NOT make it look damaged, dirty, spoiled, rotten, raw, or unappetizing.${isBeforeAfter && isFood ? " EXCEPTION for BEFORE/AFTER: the AFTER state showing the dish happily finished (an elegant, clean, near-empty plate/cup) is allowed and is NOT considered 'damaged/spoiled' \u2014 it is the intended classy after-state." : ""}

BOUNDARY 3 \u2014 OPENING DISCIPLINE:
- ${openingClause}
- No violent destruction of the product body (no explosions, shattering, debris, burning, aggressive tearing or crushing of \xAB${picked}\xBB itself).

WITHIN THESE BOUNDARIES THE CHOSEN STYLE IS FULLY FREE \u2014 its own mechanism, surroundings, staging, background, color palette, lighting, shadow, framing, physics, scale, and emotional concept all stay exactly as that style dictates. The product \xAB${picked}\xBB stays the faithful hero${isBeforeAfter ? " (its identity never deformed) \u2014 but a clear BEFORE\u2194AFTER two-state composition is REQUIRED here, NOT a single static shot" : ", kept whole"}; the background is free and chosen by the style (no uniform brand-color backdrop is imposed).
VARIETY ANGLE FOR THIS GENERATION (a thinking direction only, never a prop to copy): ${axis.en}.${beforeAfterClause}${colorRatioBlock}

TEXT \u2014 STRICT FACT DISCIPLINE (read carefully, this is critical):
- The emotional HOOK / headline is CREATIVE and FREE: you MAY write any short, elegant, attractive Arabic marketing hook (this is the ONLY place invented copy is allowed).
- HOOK SENTIMENT POLARITY (mandatory, does NOT limit creativity): the hook must leave a POSITIVE, appetizing, encouraging impression about the product \u2014 it must attract, never repel. Never describe the product or its effect with a negative/off-putting word even as wordplay. If a phrase could read negatively (e.g. \xAB\u062B\u0642\u064A\u0644 \u0639\u0644\u0649 \u0627\u0644\u0642\u0644\u0628/\u0627\u0644\u0645\u0632\u0627\u062C\xBB, \xAB\u064A\u062A\u0639\u0628\xBB, \xAB\u0645\u0645\u0644\xBB), flip it to its positive, inviting counterpart (e.g. \xAB\u062E\u0641\u064A\u0641 \u0639\u0644\u0649 \u0627\u0644\u0642\u0644\u0628\xBB, \xAB\u062E\u0641\u064A\u0641 \u0639\u0644\u0649 \u0627\u0644\u0645\u0632\u0627\u062C\xBB, \xAB\u064A\u064F\u0646\u0639\u0634 \u0627\u0644\u0645\u0632\u0627\u062C\xBB, \xAB\u064A\u0637\u0645\u0626\u0646 \u0627\u0644\u0642\u0644\u0628\xBB). This is a direction for sentiment only \u2014 NOT a fixed word list, and it does NOT restrict the hook's style, tone, or creative freedom in any other way.
- The product NAME may be shown exactly as given: \xAB${picked}\xBB.
${_hasRealPrice ? `- PRICE: a REAL price was provided by the client and will be placed in the dedicated contact strip at the bottom-left. Do NOT invent, alter, or add ANY other price/number; only the provided price is allowed and it is handled by the contact strip layer below.
` : `- PRICE: do NOT invent, guess, or display ANY price, number, currency, or "SAR/\u0631\u064A\u0627\u0644" figure. A price was NOT provided. Show NO price at all.
`}- SPECS / INGREDIENTS / FEATURES / BADGES: do NOT invent or display ANY ingredient, spec, weight, percentage, icon-badge, or feature line (e.g. "100% beef", "double cheese", "fresh daily"). None were provided. Show NO spec lines and NO ingredient badges whatsoever.
- When in doubt about any fact, OMIT it. Showing only the product name + one creative hook is the correct, premium result. Never fabricate a single fact.
- Do NOT translate any description into busy visual elements or extra scene objects. Words stay as clean minimal typography over the design \u2014 never drawn as a scene. Let the product breathe.`;
}
var CURRENCY_OPTIONS = [
  { id: "SAR", symbol: "\u0631.\u0633", ar: "\u0631\u064A\u0627\u0644 \u0633\u0639\u0648\u062F\u064A", en: "Saudi Riyal" },
  { id: "AED", symbol: "\u062F.\u0625", ar: "\u062F\u0631\u0647\u0645 \u0625\u0645\u0627\u0631\u0627\u062A\u064A", en: "UAE Dirham" },
  { id: "KWD", symbol: "\u062F.\u0643", ar: "\u062F\u064A\u0646\u0627\u0631 \u0643\u0648\u064A\u062A\u064A", en: "Kuwaiti Dinar" },
  { id: "QAR", symbol: "\u0631.\u0642", ar: "\u0631\u064A\u0627\u0644 \u0642\u0637\u0631\u064A", en: "Qatari Riyal" },
  { id: "BHD", symbol: "\u062F.\u0628", ar: "\u062F\u064A\u0646\u0627\u0631 \u0628\u062D\u0631\u064A\u0646\u064A", en: "Bahraini Dinar" },
  { id: "OMR", symbol: "\u0631.\u0639", ar: "\u0631\u064A\u0627\u0644 \u0639\u0645\u0627\u0646\u064A", en: "Omani Rial" },
  { id: "USD", symbol: "$", ar: "\u062F\u0648\u0644\u0627\u0631 \u0623\u0645\u0631\u064A\u0643\u064A", en: "US Dollar" },
  { id: "EUR", symbol: "\u20AC", ar: "\u064A\u0648\u0631\u0648", en: "Euro" }
];
function currencySymbol(currencyId) {
  const id = (currencyId || "").trim();
  if (!id) return "";
  const found = CURRENCY_OPTIONS.find((c) => c.id === id);
  return found ? found.symbol : id;
}
function buildContactStripLayer(biz) {
  const price = (biz.contactPrice || "").trim();
  const sym = currencySymbol(biz.contactCurrency);
  const phone = (biz.contactPhone || "").trim();
  const website = (biz.contactWebsite || "").trim();
  if (!price && !phone && !website) return "";
  const priceText = price ? sym ? `${price} ${sym}` : price : "";
  const lines = [];
  if (priceText) lines.push(`PRICE LINE (top, most prominent): "${priceText}"`);
  if (phone) lines.push(`PHONE LINE: "${phone}"`);
  if (website) lines.push(`WEBSITE LINE: "${website}"`);
  const itemsBlock = lines.map((l) => `  \u2022 ${l}`).join("\n");
  const logoClause = biz.logo ? `- Place the brand LOGO together with this info block at the BOTTOM-LEFT corner (logo beside or just above the lines), as a tidy small lockup \u2014 exactly like a real social-media post footer. The logo here is REQUIRED because contact info is shown.` : `- Place this info block neatly at the BOTTOM-LEFT corner as a clean small footer lockup.`;
  return `

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
CONTACT / PRICE STRIP \u2014 BOTTOM-LEFT (client provided REAL info \u2014 render it EXACTLY, highest text priority)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
- Render the following client-provided lines EXACTLY as written, VERBATIM \u2014 do NOT translate, reformat, round, localize, abbreviate, or alter a single character or digit:
${itemsBlock}
- Stack these lines on top of each other at the BOTTOM-LEFT of the design, small, clean, perfectly legible (high contrast against whatever is behind them \u2014 add a subtle scrim/shadow if needed for readability).
${logoClause}
- This footer lockup is a small, refined overlay; it MUST NOT dominate the composition, cover the product, or fight the headline. Keep it understated and professional.
- These are the ONLY price/phone/website values allowed in the whole design. Do NOT invent, add, duplicate, or modify any other number, price, currency, or contact detail anywhere else.
- The chosen creative style still fully governs the rest of the design; this strip is only a bottom-left footer overlay.`;
}
function buildPrompt(idea, type, mode, plat, biz, testimonialText, offerText, langOptions) {
  const core = buildPromptCore(idea, type, mode, plat, biz, testimonialText, offerText, langOptions);
  const fontBlock = buildFontLayer(biz, mode);
  const _showcaseSeed = langOptions && typeof langOptions.seed === "number" ? langOptions.seed : hashSeed(`${idea || ""}|${biz.name || ""}|${biz.field || ""}`);
  const cleanShowcaseBlock = buildCleanShowcaseLayer(biz, _showcaseSeed, mode, type);
  const langBlock = langOptions && langOptions.lang ? buildLangTextBlock(langOptions.lang, langOptions.visibleTexts) : "";
  const contactBlock = buildContactStripLayer(biz);
  if (mode !== "hurr" && biz.logo && biz.useLogoColors === false) {
    const isolation = `

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
BRAND-ONLY COLOR OVERRIDE \u2014 HIGHEST PRIORITY (overrides any earlier color instruction)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
- The client requested IDENTITY COLORS ONLY. Do NOT extract, sample, derive, or echo ANY color from the logo.
- The logo's own colors and gradients MUST stay confined strictly inside the logo mark itself, shown in its original colors.
- Every other color in the entire design (background, lighting, reflections, typography, accents, environment, props, shadows) MUST come EXCLUSIVELY from the brand identity palette: primary ${biz.colors.p}, secondary ${biz.colors.s}, accent ${biz.colors.a}.
- If any earlier instruction said to extract the logo's palette or emotional color identity, IGNORE it \u2014 this override wins.`;
    return core + isolation + fontBlock + langBlock + cleanShowcaseBlock + contactBlock;
  }
  return core + fontBlock + langBlock + cleanShowcaseBlock + contactBlock;
}
function buildPromptCore(idea, type, mode, plat, biz, testimonialText, offerText, langOptions) {
  const isConceptual = mode === "conceptual";
  const isInqilab = mode === "inqilab";
  const isDawaran = mode === "dawaran";
  const _seedNum = langOptions && typeof langOptions.seed === "number" ? langOptions.seed : hashSeed(`${idea || ""}|${biz.name || ""}|${biz.field || ""}`);
  const _hasPickedItem = !!(biz.selectedProduct || "").trim();
  const _isProductBiz = biz.heroType !== "service";
  const _blockBeforeAfterMech = _hasPickedItem && _isProductBiz && type !== "beforeafter";
  const inqilabMech = pickInqilabMechanism(_seedNum, _blockBeforeAfterMech ? ["beforeafter"] : []);
  const hasProductImg = !!biz.productImage;
  const targetMechanismBlock = buildTargetMechanismBlock(inqilabMech, hasProductImg);
  const isConceptualServices = mode === "conceptual_services";
  const isHurr = mode === "hurr";
  const pf = PLATS.find((p) => p.id === plat);
  const tName = TN[type] || type;
  let tRule = TI[type] || TI.snap;
  if (type === "testimonial" && testimonialText && testimonialText.trim()) {
    tRule = `${tRule}
- \u0646\u0635 \u0634\u0647\u0627\u062F\u0629 \u0627\u0644\u0639\u0645\u064A\u0644 \u0627\u0644\u062D\u0642\u064A\u0642\u064A (\u0627\u0633\u062A\u062E\u062F\u0645\u0647 \u062D\u0631\u0641\u064A\u0627\u064B \u062F\u0648\u0646 \u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0645\u0639\u0646\u0649\u060C \u0648\u0644\u0627 \u062A\u062E\u062A\u0644\u0642 \u0623\u064A \u0631\u0623\u064A \u0622\u062E\u0631): \xAB${testimonialText.trim()}\xBB`;
  }
  const hasOffer = type === "offer" && offerText && offerText.trim().length > 0;
  if (hasOffer) {
    tRule = `${tRule}
- \u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u0639\u0631\u0636 \u0627\u0644\u062D\u0642\u064A\u0642\u064A\u0629 (\u0627\u0633\u062A\u062E\u062F\u0645\u0647\u0627 \u062D\u0631\u0641\u064A\u0627\u064B \u0643\u0645\u0627 \u0643\u062A\u0628\u0647\u0627 \u0635\u0627\u062D\u0628 \u0627\u0644\u0646\u0634\u0627\u0637\u061B \u0644\u0627 \u062A\u062E\u062A\u0631\u0639 \u0623\u064A \u0633\u0639\u0631 \u0623\u0648 \u0631\u0642\u0645 \u0645\u0646 \u0639\u0646\u062F\u0643): \xAB${offerText.trim()}\xBB
- \u0625\u0646 \u0630\u064F\u0643\u0631 \u0633\u0639\u0631\u0627\u0646: \u0623\u0638\u0647\u0631 \u0627\u0644\u0633\u0639\u0631 \u0627\u0644\u0633\u0627\u0628\u0642 \u0635\u063A\u064A\u0631\u0627\u064B \u0648\u0645\u0634\u0637\u0648\u0628\u0627\u064B\u060C \u0648\u0627\u0644\u0633\u0639\u0631 \u0627\u0644\u062D\u0627\u0644\u064A \u0628\u0627\u0631\u0632\u0627\u064B \u0648\u0648\u0627\u0636\u062D\u0627\u064B. \u0648\u0625\u0646 \u0630\u064F\u0643\u0631 \u0627\u0633\u0645 \u0645\u0646\u062A\u062C/\u062E\u062F\u0645\u0629/\u0627\u0634\u062A\u0631\u0627\u0643 \u0645\u062D\u062F\u062F \u0641\u0627\u062C\u0639\u0644\u0647 \u0628\u0637\u0644 \u0627\u0644\u0639\u0631\u0636.`;
  }
  const isService = biz.heroType === "service";
  const isFood = (() => {
    const hay = `${biz.field || ""} ${biz.desc || ""} ${idea || ""} ${biz.selectedProduct || ""}`.toLowerCase();
    const foodSignals = ["\u0645\u0637\u0639\u0645", "\u0645\u0637\u0627\u0639\u0645", "\u0643\u0627\u0641\u064A\u0647", "\u0643\u0627\u0641\u064A", "\u0645\u0642\u0647\u0649", "\u0642\u0647\u0648\u0629", "\u0642\u0647\u0648\u0647", "\u0643\u0648\u0641\u064A", "coffee", "cafe", "restaurant", "food", "\u0645\u0623\u0643\u0648\u0644\u0627\u062A", "\u0645\u0627\u0643\u0648\u0644\u0627\u062A", "\u0648\u062C\u0628\u0629", "\u0648\u062C\u0628\u0627\u062A", "\u0628\u0631\u062C\u0631", "\u0628\u0631\u063A\u0631", "burger", "\u0628\u064A\u062A\u0632\u0627", "pizza", "\u0634\u0627\u0648\u0631\u0645\u0627", "\u0628\u0631\u0648\u0633\u062A", "\u062F\u062C\u0627\u062C", "\u0645\u0634\u0648\u064A\u0627\u062A", "\u0645\u0634\u0627\u0648\u064A", "\u0633\u0627\u0646\u062F\u0648\u064A\u062A\u0634", "\u0633\u0627\u0646\u062F\u0648\u062A\u0634", "sandwich", "\u0635\u0645\u0648\u0646\u0629", "\u0635\u0645\u0648\u0646", "\u062D\u0644\u0648\u064A\u0627\u062A", "\u062D\u0644\u0627", "\u062D\u0644\u0649", "dessert", "bakery", "\u0645\u062E\u0628\u0648\u0632\u0627\u062A", "\u0645\u0639\u062C\u0646\u0627\u062A", "\u0639\u0635\u064A\u0631", "\u0639\u0635\u0627\u0626\u0631", "\u0645\u0634\u0631\u0648\u0628", "\u0645\u0634\u0631\u0648\u0628\u0627\u062A", "drink", "juice", "\u0622\u064A\u0633 \u0643\u0631\u064A\u0645", "\u0627\u064A\u0633 \u0643\u0631\u064A\u0645", "ice cream", "\u0641\u0637\u0648\u0631", "\u063A\u062F\u0627\u0621", "\u0639\u0634\u0627\u0621", "\u0623\u0643\u0644", "\u0627\u0643\u0644", "\u0637\u0628\u062E", "\u0645\u0637\u0628\u062E", "dish", "meal", "\u0643\u0628\u0627\u0628", "\u0641\u0644\u0627\u0641\u0644", "\u062D\u0645\u0635", "\u0645\u0646\u064A\u0648", "tea", "\u0634\u0627\u064A"];
    return foodSignals.some((s) => hay.includes(s));
  })();
  const picked = (biz.selectedProduct || "").trim();
  const weakIdea = !picked && type !== "testimonial" && isWeakIdea(idea, type, biz);
  let effectiveIdea = (idea || "").trim();
  if (picked) {
    const noun = isService ? "\u0627\u0644\u062E\u062F\u0645\u0629" : "\u0627\u0644\u0645\u0646\u062A\u062C";
    const lockBlock = `

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
SELECTED ITEM LOCK \u2014 \u0627\u0644\u0639\u0646\u0635\u0631 \u0627\u0644\u0645\u062E\u062A\u0627\u0631 \u0645\u0646 \u0645\u0643\u062A\u0628\u0629 \u0627\u0644\u0639\u0645\u064A\u0644 (\u0623\u0639\u0644\u0649 \u0623\u0648\u0644\u0648\u064A\u0629)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
- ${noun} \u0627\u0644\u0645\u062D\u062F\u062F \u0644\u0647\u0630\u0627 \u0627\u0644\u062A\u0635\u0645\u064A\u0645 \u0647\u0648 \u062D\u0635\u0631\u0627\u064B: \xAB${picked}\xBB \u2014 \u0627\u062C\u0639\u0644\u0647 \u0628\u0637\u0644 \u0627\u0644\u062A\u0635\u0645\u064A\u0645 \u0627\u0644\u0645\u0644\u0645\u0648\u0633 \u0627\u0644\u0648\u062D\u064A\u062F.
- \u0645\u0645\u0646\u0648\u0639 \u0645\u0646\u0639\u0627\u064B \u0628\u0627\u062A\u0627\u064B \u0627\u062E\u062A\u0631\u0627\u0639 \u0623\u0648 \u0625\u0636\u0627\u0641\u0629 \u0623\u064A \u0645\u0646\u062A\u062C/\u062E\u062F\u0645\u0629 \u0623\u062E\u0631\u0649 \u063A\u064A\u0631 \u0627\u0644\u0645\u0630\u0643\u0648\u0631 \u0623\u0639\u0644\u0627\u0647 (\u0644\u0627 \u062A\u062E\u0645\u064A\u0646 \u0645\u0646 \u0627\u0644\u0648\u0635\u0641 \u0627\u0644\u0639\u0627\u0645).
- \u0625\u0646 \u0648\u064F\u0631\u0651\u062F\u062A \u0635\u0648\u0631\u0629 \u0645\u0646\u062A\u062C\u060C \u0641\u0647\u064A \u062A\u062E\u0635\u0651 \u0647\u0630\u0627 \u0627\u0644\u0639\u0646\u0635\u0631 \u0628\u0627\u0644\u0630\u0627\u062A \u2014 \u0627\u0639\u0631\u0636\u0647 \u0628\u0623\u0645\u0627\u0646\u0629 \u062F\u0648\u0646 \u062A\u062D\u0631\u064A\u0641 \u0644\u0647\u0648\u064A\u062A\u0647.
\u2501\u2501\u2501 PRODUCT NAME INTEGRITY (\u0627\u062D\u062A\u0631\u0627\u0645 \u0627\u0633\u0645 \u0627\u0644\u0645\u0646\u062A\u062C \u0643\u0648\u062D\u062F\u0629 \u0648\u0627\u062D\u062F\u0629) \u2501\u2501\u2501
- \u0627\u0633\u0645 \u0627\u0644\u0639\u0646\u0635\u0631 \xAB${picked}\xBB \u0648\u062D\u062F\u0629 \u0644\u063A\u0648\u064A\u0629 \u0648\u0627\u062D\u062F\u0629 \u0644\u0627 \u062A\u064F\u062C\u0632\u0651\u0623 \u0648\u0644\u0627 \u064A\u064F\u0639\u0627\u062F \u062A\u0641\u0633\u064A\u0631\u0647\u0627. \u0627\u0633\u062A\u062E\u062F\u0645\u0647 \u062D\u0631\u0641\u064A\u0627\u064B \u0643\u0645\u0627 \u0647\u0648 \u0641\u0642\u0637.
- \u0645\u0645\u0646\u0648\u0639 \u0645\u0646\u0639\u0627\u064B \u0628\u0627\u062A\u0627\u064B \u062A\u0641\u0643\u064A\u0643 \u0627\u0644\u0627\u0633\u0645 \u0625\u0644\u0649 \u0643\u0644\u0645\u0627\u062A \u0645\u0646\u0641\u0635\u0644\u0629 \u062B\u0645 \u0625\u0639\u0627\u062F\u0629 \u062A\u0631\u0643\u064A\u0628\u0647\u0627 \u0643\u0635\u0646\u0641 \u0622\u062E\u0631 (\u0645\u062B\u0627\u0644 \u062D\u0627\u0633\u0645: \xAB\u062A\u0634\u064A\u0632 \u0628\u0631\u062C\u0631 / Cheeseburger\xBB \u062A\u0639\u0646\u064A \u0628\u0631\u062C\u0631 \u0628\u0627\u0644\u062C\u0628\u0646\u060C \u0648\u0644\u064A\u0633\u062A \u0625\u0637\u0644\u0627\u0642\u0627\u064B \xAB\u062A\u0634\u064A\u0632 \u0643\u064A\u0643 / Cheesecake\xBB\u061B \xAB\u0647\u0648\u062A \u062F\u0648\u063A\xBB \u0644\u064A\u0633 \u0643\u0644\u0628\u0627\u064B\u061B \u0648\u0647\u0643\u0630\u0627).
- \u0645\u0645\u0646\u0648\u0639 \u0648\u0635\u0641 \u0627\u0644\u0639\u0646\u0635\u0631 \u0628\u0623\u0646\u0647 \u2014 \u0623\u0648 \u064A\u0634\u0628\u0647\u060C \u0623\u0648 \xAB\u0646\u0633\u062E\u0629 \u0645\u0646\xBB\u060C \u0623\u0648 \xAB\u0645\u0632\u064A\u062C \u0628\u064A\u0646\xBB \u2014 \u0623\u064A \u0635\u0646\u0641 \u063A\u064A\u0631 \u0627\u0644\u0645\u0630\u0643\u0648\u0631 \u0641\u064A \u0627\u0633\u0645\u0647. \u0627\u0644\u062A\u0632\u0645 \u0628\u0627\u0644\u0641\u0626\u0629 \u0627\u0644\u062A\u064A \u064A\u062F\u0644 \u0639\u0644\u064A\u0647\u0627 \u0627\u0644\u0627\u0633\u0645 \u0646\u0635\u0627\u064B \u0648\u0635\u0648\u0631\u0629\u064B.
- This rule applies to ALL copy (headline, subline, scene text) and ALL content types. Treat the product name as an atomic, literal token; never re-interpret it into a different food/item category. When in doubt, follow the reference photo and the literal name.`;
    const userIdea = (idea || "").trim();
    effectiveIdea = userIdea && !isWeakIdea(userIdea, type, biz) ? `${userIdea}${lockBlock}` : `\u0635\u0645\u0651\u0645 \u062D\u0648\u0644 ${noun} \u0627\u0644\u0645\u062D\u062F\u062F: \xAB${picked}\xBB${lockBlock}`;
  } else if (weakIdea) {
    const descTxt = (biz.desc || "").trim();
    const noun = isService ? "\u062E\u062F\u0645\u0629" : "\u0645\u0646\u062A\u062C";
    const nounAcc = isService ? "\u062E\u062F\u0645\u0629\u064B \u0648\u0627\u062D\u062F\u0629" : "\u0645\u0646\u062A\u062C\u0627\u064B \u0648\u0627\u062D\u062F\u0627\u064B";
    const grounding = descTxt ? `

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
IDEA GROUNDING \u2014 AUTO-DERIVE FROM BUSINESS (\u0627\u0644\u0641\u0643\u0631\u0629 \u063A\u064A\u0631 \u0645\u062D\u062F\u062F\u0629)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
- \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0644\u0645 \u064A\u0643\u062A\u0628 \u0641\u0643\u0631\u0629 \u0645\u062D\u062F\u062F\u0629. \u0644\u0627 \u062A\u0646\u062A\u062C \u062A\u0635\u0645\u064A\u0645\u0627\u064B \u0639\u0627\u0645\u0627\u064B \u0623\u0648 \u0634\u0639\u0627\u0631\u0627\u064B \u0645\u062C\u0631\u062F\u0627\u064B.
- \u0627\u062E\u062A\u0631 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B ${nounAcc} \u0645\u064F\u062D\u062F\u0651\u062F\u0629 \u0645\u0646 \u0648\u0635\u0641 \u0627\u0644\u0646\u0634\u0627\u0637 \u0627\u0644\u062A\u0627\u0644\u064A \u0648\u0627\u062C\u0639\u0644\u0647\u0627 \u0628\u0637\u0644 \u0627\u0644\u062A\u0635\u0645\u064A\u0645 \u0627\u0644\u0645\u0644\u0645\u0648\u0633: \xAB${descTxt}\xBB.
- \u0625\u0646 \u0630\u064F\u0643\u0631\u062A \u0639\u062F\u0629 \u0623\u0635\u0646\u0627\u0641 \u0641\u064A \u0627\u0644\u0648\u0635\u0641\u060C \u0627\u062E\u062A\u0631 \u0648\u0627\u062D\u062F\u0627\u064B \u0645\u0645\u064A\u0651\u0632\u0627\u064B \u0648\u0631\u0643\u0651\u0632 \u0639\u0644\u064A\u0647 \u0628\u0627\u0644\u0643\u0627\u0645\u0644 (\u0644\u0627 \u062A\u062E\u0644\u0637\u0647\u0627 \u0643\u0644\u0647\u0627 \u0641\u064A \u0625\u0637\u0627\u0631 \u0648\u0627\u062D\u062F).
- \u0627\u0644\u062A\u0632\u0645 \u0628\u0641\u0626\u0627\u062A/\u0623\u0635\u0646\u0627\u0641 \u0648\u0631\u062F\u062A \u0641\u0639\u0644\u0627\u064B \u0641\u064A \u0627\u0644\u0648\u0635\u0641. \u0645\u0645\u0646\u0648\u0639 \u0627\u062E\u062A\u0631\u0627\u0639 \u0639\u0644\u0627\u0645\u0629 \u062A\u062C\u0627\u0631\u064A\u0629 \u0623\u0648 \u0645\u0648\u062F\u064A\u0644 \u0623\u0648 \u0645\u0646\u062A\u062C \u0645\u062D\u062F\u062F \u0628\u0627\u0644\u0627\u0633\u0645 \u063A\u064A\u0631 \u0645\u0630\u0643\u0648\u0631 (\u0645\u062B\u0644\u0627\u064B \u0644\u0627 \u062A\u062E\u062A\u0631\u0639 \u0627\u0633\u0645/\u0631\u0642\u0645 \u0647\u0627\u062A\u0641 \u0645\u0639\u064A\u0651\u0646 \u0625\u0646 \u0644\u0645 \u064A\u064F\u0630\u0643\u0631)\u061B \u0625\u0646 \u0643\u0627\u0646 \u0627\u0644\u0648\u0635\u0641 \u0639\u0627\u0645\u0627\u064B \u0641\u0635\u0648\u0651\u0631 \u0627\u0644\u0641\u0626\u0629 \u0628\u0634\u0643\u0644 \u0639\u0627\u0645 \u062F\u0648\u0646 \u0627\u062F\u0639\u0627\u0621 \u0645\u0646\u062A\u062C \u0628\u0639\u064A\u0646\u0647.
- \u0646\u0648\u0651\u0639 \u0627\u0644\u0627\u062E\u062A\u064A\u0627\u0631 \u0628\u064A\u0646 \u0627\u0644\u062A\u0648\u0644\u064A\u062F\u0627\u062A \u0642\u062F\u0631 \u0627\u0644\u0625\u0645\u0643\u0627\u0646 \u062D\u062A\u0649 \u0644\u0627 \u064A\u062A\u0643\u0631\u0631 \u0646\u0641\u0633 \u0627\u0644\u0635\u0646\u0641 \u062F\u0627\u0626\u0645\u0627\u064B.
- \u0627\u0633\u062A\u062E\u0631\u062C \u062A\u0641\u0627\u0635\u064A\u0644 \u0645\u0644\u0645\u0648\u0633\u0629 (\u0627\u0644\u0645\u0643\u0648\u0651\u0646\u0627\u062A/\u0627\u0644\u0645\u064A\u0632\u0629/\u0644\u062D\u0638\u0629 \u0627\u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645) \u0645\u0646 \u0627\u0644\u0648\u0635\u0641 \u0644\u0625\u062B\u0631\u0627\u0621 \u0627\u0644\u0645\u0634\u0647\u062F\u060C \u0645\u0639 \u0627\u0644\u0627\u0644\u062A\u0632\u0627\u0645 \u0628\u0646\u0648\u0639 \u0627\u0644\u0645\u062D\u062A\u0648\u0649 (${tName}).` : `

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
IDEA GROUNDING \u2014 AUTO-DERIVE FROM BUSINESS (\u0627\u0644\u0641\u0643\u0631\u0629 \u063A\u064A\u0631 \u0645\u062D\u062F\u062F\u0629)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
- \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0644\u0645 \u064A\u0643\u062A\u0628 \u0641\u0643\u0631\u0629 \u0645\u062D\u062F\u062F\u0629 \u0648\u0644\u0627 \u064A\u0648\u062C\u062F \u0648\u0635\u0641 \u062A\u0641\u0635\u064A\u0644\u064A. \u0627\u0633\u062A\u0646\u062A\u062C ${nounAcc} \u0645\u062D\u062F\u062F\u0629 \u0648\u0645\u0646\u0637\u0642\u064A\u0629 \u062A\u0646\u0627\u0633\u0628 ${isService ? "\u0646\u0634\u0627\u0637\u0627\u064B \u062E\u062F\u0645\u064A\u0627\u064B" : "\u0646\u0634\u0627\u0637\u0627\u064B \u064A\u0628\u064A\u0639 \u0645\u0646\u062A\u062C\u0627\u062A"} \u0648\u0627\u062C\u0639\u0644\u0647\u0627 \u0628\u0637\u0644 \u0627\u0644\u062A\u0635\u0645\u064A\u0645 \u0627\u0644\u0645\u0644\u0645\u0648\u0633\u060C \u0645\u0644\u062A\u0632\u0645\u0627\u064B \u0628\u0646\u0648\u0639 \u0627\u0644\u0645\u062D\u062A\u0648\u0649 (${tName}).`;
    const baseIdea = descTxt ? `\u0627\u062E\u062A\u0631 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B ${nounAcc} \u0645\u062D\u062F\u062F\u0629 \u0645\u0646 \u0648\u0635\u0641 \u0627\u0644\u0646\u0634\u0627\u0637 \u0648\u0627\u062C\u0639\u0644\u0647\u0627 \u0628\u0637\u0644 \u0627\u0644\u062A\u0635\u0645\u064A\u0645: \xAB${descTxt}\xBB` : `\u0627\u062E\u062A\u0631 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B ${nounAcc} \u0645\u062D\u062F\u062F\u0629 \u062A\u0646\u0627\u0633\u0628 ${isService ? "\u0646\u0634\u0627\u0637\u0627\u064B \u062E\u062F\u0645\u064A\u0627\u064B" : "\u0646\u0634\u0627\u0637\u0627\u064B \u064A\u0628\u064A\u0639 \u0645\u0646\u062A\u062C\u0627\u062A"} \u0648\u0627\u062C\u0639\u0644\u0647\u0627 \u0628\u0637\u0644 \u0627\u0644\u062A\u0635\u0645\u064A\u0645`;
    effectiveIdea = `${baseIdea}${grounding}`;
  }
  idea = effectiveIdea;
  {
    const haystack = `${idea || ""} ${biz.desc || ""} ${biz.field || ""}`.toLowerCase();
    const prelovedSignals = ["preloved", "pre-loved", "pre loved", "second-hand", "second hand", "secondhand", "used", "vintage", "thrift", "resale", "re-sale", "consignment", "\u0645\u0633\u062A\u0639\u0645\u0644", "\u0645\u0633\u062A\u0639\u0645\u0644\u0629", "\u0645\u0633\u062A\u0639\u0645\u0644\u0647", "\u0645\u0633\u062A\u0639\u0645\u0644\u0627\u062A", "\u0642\u062F\u064A\u0645", "\u0642\u062F\u064A\u0645\u0629", "\u0645\u0633\u062A\u062E\u062F\u0645 \u0633\u0627\u0628\u0642\u0627", "\u0645\u0633\u062A\u062E\u062F\u0645\u0629 \u0633\u0627\u0628\u0642\u0627", "\u0625\u0639\u0627\u062F\u0629 \u0628\u064A\u0639", "\u0627\u0639\u0627\u062F\u0629 \u0628\u064A\u0639", "\u0642\u0635\u0629 \u062B\u0627\u0646\u064A\u0629", "\u0642\u0635\u0629 \u062C\u062F\u064A\u062F\u0629", "\u062D\u064A\u0627\u0629 \u062C\u062F\u064A\u062F\u0629", "\u062E\u0632\u0627\u0646\u0629", "\u062E\u0632\u0627\u0646\u062A\u0643", "\u0628\u0631\u064A\u0644\u0648\u0641\u062F"];
    const isPreloved = prelovedSignals.some((s) => haystack.includes(s));
    if (isPreloved) {
      idea = `${idea}

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
PRELOVED / SECOND-HAND CONDITION GUARD (\u062D\u0627\u0631\u0633 \u062D\u0627\u0644\u0629 \u0627\u0644\u0633\u0644\u0639 \u0627\u0644\u0645\u0633\u062A\u0639\u0645\u0644\u0629 \u0627\u0644\u0641\u0627\u062E\u0631\u0629)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
- \u0647\u0630\u0627 \u0646\u0634\u0627\u0637 \u064A\u0628\u064A\u0639/\u064A\u0624\u062C\u0651\u0631 \u0633\u0644\u0639\u0627\u064B \u0645\u0633\u062A\u0639\u0645\u0644\u0629 \u062B\u0645\u064A\u0646\u0629 (preloved). \u0643\u0644\u0645\u0629 "\u0645\u0633\u062A\u0639\u0645\u0644/preloved" \u062A\u0635\u0641 \u0646\u0645\u0648\u0630\u062C \u0627\u0644\u0639\u0645\u0644\u060C \u0644\u0627 \u062D\u0627\u0644\u0629 \u0627\u0644\u0645\u0646\u062A\u062C \u0627\u0644\u0628\u0635\u0631\u064A\u0629.
- \u064A\u062C\u0628 \u0623\u0646 \u064A\u0638\u0647\u0631 \u0627\u0644\u0645\u0646\u062A\u062C \u062F\u0627\u0626\u0645\u0627\u064B \u0628\u0623\u0641\u0636\u0644 \u062D\u0627\u0644\u0629: \u0646\u0638\u064A\u0641\u060C \u0633\u0644\u064A\u0645\u060C \u0623\u0646\u064A\u0642\u060C \u0641\u0627\u062E\u0631\u060C \u0648\u0643\u0623\u0646\u0647 \u062C\u062F\u064A\u062F \u0648\u0645\u0631\u063A\u0648\u0628 \u2014 \u062A\u0645\u0627\u0645\u0627\u064B \u0643\u0639\u0631\u0636 \u0628\u0648\u062A\u064A\u0643 \u0631\u0627\u0642\u064D.
- \u0645\u0645\u0646\u0648\u0639 \u0625\u0638\u0647\u0627\u0631 \u0627\u0644\u0645\u0646\u062A\u062C (\u0623\u0648 \u0623\u064A \u062C\u0632\u0621/\u0646\u0635\u0641 \u0645\u0646\u0647) \u0628\u0627\u0644\u064A\u0627\u064B\u060C \u0645\u0645\u0632\u0642\u0627\u064B\u060C \u0645\u0647\u062A\u0631\u0626\u0627\u064B\u060C \u0645\u062A\u0651\u0633\u062E\u0627\u064B\u060C \u0645\u063A\u0628\u0651\u0631\u0627\u064B\u060C \u0645\u062A\u062D\u0644\u0651\u0644\u0627\u064B\u060C \u0628\u0627\u0647\u062A\u0627\u064B\u060C \u0645\u0628\u0642\u0651\u0639\u0627\u064B\u060C \u0623\u0648 \u0631\u062B\u0651\u0627\u064B.
- \u0645\u0645\u0646\u0648\u0639 \u062A\u0631\u0643\u064A\u0628 "\u0642\u0628\u0644/\u0628\u0639\u062F" \u064A\u0642\u0627\u0628\u0644 \u0646\u0633\u062E\u0629 \u0642\u062F\u064A\u0645\u0629/\u0645\u0645\u0632\u0642\u0629 \u0628\u0623\u062E\u0631\u0649 \u062C\u062F\u064A\u062F\u0629\u060C \u0648\u0645\u0645\u0646\u0648\u0639 \u0646\u0635\u0641 \u0642\u062F\u064A\u0645 \u0645\u062A\u0647\u0627\u0644\u0643 \u0645\u0642\u0627\u0628\u0644 \u0646\u0635\u0641 \u0641\u062E\u0645.
- \u0645\u0633\u0645\u0648\u062D \u0648\u0645\u0631\u063A\u0648\u0628: \u0622\u0644\u064A\u0627\u062A \u0627\u0644\u062A\u062D\u0648\u0651\u0644 \u0627\u0644\u0625\u0628\u062F\u0627\u0639\u064A\u0629 \u063A\u064A\u0631 \u0627\u0644\u0645\u064F\u062A\u0644\u0650\u0641\u0629 \u0639\u0644\u0649 \u0627\u0644\u0645\u0646\u062A\u062C \u0648\u062D\u0648\u0644\u0647 (\u0627\u0644\u0643\u0634\u0641\u060C \u0627\u0644\u0641\u062A\u062D\u060C \u0627\u0644\u0627\u0646\u0642\u0633\u0627\u0645 \u0627\u0644\u0645\u0631\u0622\u0648\u064A\u060C \u0627\u0644\u062A\u062C\u0645\u064A\u062F \u0627\u0644\u0623\u0646\u064A\u0642\u060C \u0627\u0644\u062A\u0634\u0643\u0651\u0644\u060C \u0627\u0646\u0628\u062B\u0627\u0642 \u0627\u0644\u0636\u0648\u0621\u060C \u0627\u0644\u0627\u0646\u0639\u0643\u0627\u0633\u060C \u0627\u0644\u0638\u0644\u060C \u0627\u0644\u0641\u0636\u0627\u0621 \u0627\u0644\u0633\u0644\u0628\u064A) \u2014 \u0645\u0627 \u062F\u0627\u0645\u062A \u0644\u0627 \u062A\u064F\u0638\u0647\u0631 \u0627\u0644\u0645\u0646\u062A\u062C \u0642\u062F\u064A\u0645\u0627\u064B \u0623\u0648 \u062A\u0627\u0644\u0641\u0627\u064B.
- \u0627\u0644\u0642\u0627\u0639\u062F\u0629 \u0627\u0644\u0641\u0627\u0635\u0644\u0629: \u0627\u0644\u062A\u062D\u0648\u0651\u0644 \u0627\u0644\u0628\u0635\u0631\u064A \u0627\u0644\u0623\u0646\u064A\u0642 = \u0645\u0633\u0645\u0648\u062D\u061B \u0625\u0638\u0647\u0627\u0631 \u0627\u0644\u062A\u0644\u0641/\u0627\u0644\u0628\u0650\u0644\u0649/\u0627\u0644\u0627\u062A\u0633\u0627\u062E = \u0645\u0645\u0646\u0648\u0639.
- This is the ONLY forbidden visual: a ragged, dusty, torn, frayed, stained, or disintegrating version of the item. Elegant non-destructive transformation devices remain allowed. The item must always look immaculate and like-new.`;
    }
  }
  const conceptualTypeLayer = (() => {
    const t2 = testimonialText && testimonialText.trim() ? testimonialText.trim() : "";
    if (type === "testimonial") {
      return `
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
CONTENT-TYPE LAYER \u2014 TESTIMONIAL (\u0634\u0647\u0627\u062F\u0629 \u0639\u0645\u064A\u0644)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
This is a CUSTOMER TESTIMONIAL post. Keep the full conceptual mechanism and the product as hero, but ALSO integrate a real customer quote as a meaningful typographic element woven INTO the conceptual scene (not a separate billboard).
${t2 ? `- Use this EXACT customer quote VERBATIM (do not alter its meaning, do not invent any other opinion): \xAB${t2}\xBB` : `- No quote text was provided \u2014 do NOT fabricate any customer opinion. Render a tasteful empty quote treatment or focus on the conceptual visual only.`}
- The quote must feel authentic and trustworthy; pair it with the conceptual metaphor so the transformation visually proves the customer's words.
- ABSOLUTELY FORBIDDEN: inventing, paraphrasing, or adding any review/opinion the user did not write.`;
    }
    if (type === "beforeafter") {
      const _baIsEn = langOptions?.lang === "en";
      const _afterLabel = _baIsEn ? "AFTER" : "\u0628\u0639\u062F";
      const _beforeLabel = _baIsEn ? "BEFORE" : "\u0642\u0628\u0644";
      const _baLabelClause = _baIsEn ? `
- ON-DESIGN STATE LABELS: if any short text label marks the two states, it MUST be written in ENGLISH \u2014 use \xABAFTER\xBB for the TOP half and \xABBEFORE\xBB for the BOTTOM half. NEVER write these labels in Arabic (do NOT print \xAB\u0642\u0628\u0644\xBB or \xAB\u0628\u0639\u062F\xBB).` : `
- \u0648\u0633\u0648\u0645 \u0627\u0644\u062D\u0627\u0644\u062A\u064A\u0646 \u0639\u0644\u0649 \u0627\u0644\u062A\u0635\u0645\u064A\u0645: \u0625\u0646 \u0638\u0647\u0631\u062A \u062A\u0633\u0645\u064A\u0629 \u0646\u0635\u064A\u0629 \u0642\u0635\u064A\u0631\u0629 \u0644\u0644\u062D\u0627\u0644\u062A\u064A\u0646 \u0641\u0627\u0643\u062A\u0628\u0647\u0627 \u0628\u0627\u0644\u0639\u0631\u0628\u064A\u0629 \u2014 \xAB\u0628\u0639\u062F\xBB \u0644\u0644\u0646\u0635\u0641 \u0627\u0644\u0639\u0644\u0648\u064A \u0648\xAB\u0642\u0628\u0644\xBB \u0644\u0644\u0646\u0635\u0641 \u0627\u0644\u0633\u0641\u0644\u064A.`;
      const baCommon = `
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
CONTENT-TYPE LAYER \u2014 BEFORE / AFTER (\u0642\u0628\u0644 / \u0628\u0639\u062F)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
This is a BEFORE/AFTER post. Express the transformation AS a single-frame composition that reads as before\u2194after within ONE image. Make the contrast between the two states the dominant visual metaphor. Keep it realistic and balanced; a short headline may summarize the result.
- LAYOUT \u2014 MANDATORY HORIZONTAL STACK (top over bottom): The two states MUST be divided by a HORIZONTAL seam into an UPPER half and a LOWER half, one ON TOP OF the other. Place the "${_afterLabel}" (\u0627\u0644\u0646\u062A\u064A\u062C\u0629) state in the TOP half and the "${_beforeLabel}" state in the BOTTOM half. The divider/seam line runs HORIZONTALLY across the middle of the frame.
- STRICTLY FORBIDDEN: a vertical left-vs-right split, a side-by-side composition, or a diagonal split. The split is ALWAYS horizontal (top/bottom), never vertical.${_baLabelClause}`;
      const noLightingTrick = `
- CRITICAL \u2014 DO NOT fake the before/after using a LIGHTING or COLOR-GRADE trick: never make the "BEFORE" half darker, greyer, desaturated, dim, cold, or lower-contrast while the "AFTER" half is bright/golden. Both halves MUST share the SAME high-quality lighting, exposure, saturation and clarity. The product/subject must look equally premium, well-lit and appetizing in BOTH halves. The difference must come from the SITUATION / STATE / RESULT \u2014 NOT from dimming or color-grading one side. (Exception: only when the service itself IS lighting/photography/retouching/decor, the lighting change is the actual deliverable.)`;
      if (isFood) {
        return `${baCommon}
- FOOD BEFORE/AFTER: "BEFORE" = the complete, fresh, beautifully-lit, mouth-watering dish/meal/drink served in front of an eager, hungry, delighted customer (the food is whole and untouched, looking irresistible). "AFTER" = the SAME customer now happy and satisfied AFTER eating, with the meal finished \u2014 an elegantly empty or near-empty clean plate/cup that signals how delicious it was.
- A finished, CLEAN, professionally-styled empty plate (a few tasteful crumbs are fine) is ALLOWED and desired as proof of enjoyment \u2014 it must look classy and intentional, NEVER a messy, dirty, sloppy or unappetizing pile of leftovers.
- The food shown in the "BEFORE" half must always look premium and appetizing (never spoiled, stale or bad).${noLightingTrick}`;
      }
      if (isService) {
        return `${baCommon}
- SERVICE BEFORE/AFTER: "BEFORE" = the situation/problem or the customer's subject BEFORE the service is performed (e.g. messy hair, dirty car, dull skin, disordered room, broken device, the need/problem moment). "AFTER" = the RESULT once the service is finished \u2014 the same subject visibly improved \u2014 with a satisfied, happy customer. The service/brand is the agent of that positive change.${noLightingTrick}`;
      }
      return `${baCommon}
- PRODUCT BEFORE/AFTER (physical goods): "BEFORE" = the customer's situation, need or problem BEFORE the product appears (the gap/struggle/mood WITHOUT the product \u2014 do not show the product, or show only the un-helped context). "AFTER" = the RESULT after the product: the SAME product at its most pristine, premium best, with the customer satisfied and delighted.
- ABSOLUTELY FORBIDDEN: showing the product itself as broken, cracked, worn-out, ragged, dusty, faded, damaged, or an inferior/old version. The product must NEVER look bad \u2014 a bad-looking product wrongly implies the brand sells bad products. The product's own form always stays intact and flawless. The contrast comes from the customer's situation/result, not from degrading the product.${noLightingTrick}`;
    }
    if (type === "offer") {
      const offerLine = offerText && offerText.trim().length > 0 ? `
- REAL OFFER DETAILS \u2014 use VERBATIM as written by the business owner; do NOT invent any price or number: \xAB${offerText.trim()}\xBB
- If two prices are present, render the OLD price small + struck-through and the NEW price prominent. If a specific product/service/subscription name is given, make it the hero of the offer.` : `
- No explicit offer details were provided \u2014 do NOT fabricate concrete prices. Use a tasteful generic price-offer treatment focused on the value proposition.`;
      return `
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
CONTENT-TYPE LAYER \u2014 PRICE OFFER (\u0639\u0631\u0636 \u0633\u0639\u0631\u064A)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
This is a PRICE OFFER post. Keep the conceptual mechanism, but integrate ONE clear price anchor as an elegant typographic element within the scene (old price struck-through small, new price prominent) plus a single subtle scarcity cue. Do NOT clutter the concept.${offerLine}`;
    }
    if (type === "faq") {
      const subjectWord = isService ? "\u0627\u0644\u062E\u062F\u0645\u0629" : isFood ? "\u0627\u0644\u0635\u0646\u0641" : "\u0627\u0644\u0645\u0646\u062A\u062C";
      return `
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
CONTENT-TYPE LAYER \u2014 Q&A / OBJECTION BREAK (\u0633\u0624\u0627\u0644 \u0648\u062C\u0648\u0627\u0628)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
This is a Q&A post. The defining requirement of this content type is that BOTH a QUESTION and its ANSWER must appear as TWO distinct, readable typographic elements composed into the design \u2014 this is NON-NEGOTIABLE.
- STRUCTURE (MANDATORY): render a clear QUESTION as the prominent top/hero line (it raises a real, relatable objection or curiosity tied to the idea), AND a clear ANSWER as a distinct supporting line placed elsewhere in the frame (e.g. lower area) that confidently breaks the objection / resolves the curiosity in favour of the ${subjectWord}.
- The QUESTION and ANSWER must be VISUALLY DIFFERENTIATED (size, weight, position, or a subtle Q/A cue) so the viewer instantly reads it as a question followed by its reply \u2014 NOT as a single headline plus a subtitle.
- The ANSWER must be a real reassuring sentence/benefit \u2014 it is FORBIDDEN to use the product/service NAME alone (e.g. "\u062A\u0634\u064A\u0632 \u0628\u0631\u062C\u0631") as the answer. The name may appear, but the answer itself must be a persuasive reply, not just a label.
- Keep both lines short, punchy and in the brand's chosen language; let the conceptual metaphor and the ${subjectWord} (kept as hero) visually support the answer.
${isService ? `- SERVICE Q&A: frame the question around a common hesitation about the service (price, time, trust, result) and answer it with the concrete reassurance/benefit the service delivers.` : `- PRODUCT Q&A: frame the question around a common hesitation about the ${subjectWord} (worth it, quality, taste, value) and answer it with the concrete reason it IS worth it.`}
- Do NOT fabricate specific prices, numbers, guarantees, or claims the user did not provide; keep the answer benefit-led and honest.`;
    }
    if (type === "carousel") {
      const heroWord = isService ? "the chosen SERVICE" : "the chosen PRODUCT";
      return `
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
CONTENT-TYPE LAYER \u2014 CAROUSEL (\u0643\u0627\u0631\u0648\u0633\u064A\u0644)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
This is the COVER of a carousel: a scroll-stopping conceptual hero frame that invites swiping. Keep one dominant metaphor centred on ${heroWord} as the visible hero (do NOT make a generic abstract cover); leave breathing room and a subtle swipe cue implying more slides follow.`;
    }
    if (type === "launch") {
      return `
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
CONTENT-TYPE LAYER \u2014 PRODUCT/SERVICE LAUNCH (\u0625\u0637\u0644\u0627\u0642 \u062C\u062F\u064A\u062F)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
This is a LAUNCH announcement. Keep the full conceptual mechanism with the product/service as hero, but frame the scene as a REVEAL / DEBUT moment that signals newness and arrival (a curtain-lift, unveiling, first-light, breakthrough, or grand-entrance metaphor). Convey celebratory novelty and exclusivity. A short headline hinting \u201CNEW / just launched\u201D plus ONE clear discover/order CTA may be woven in. Do NOT fabricate concrete specs, prices, or dates the user did not provide.`;
    }
    if (type === "myth") {
      const heroWord = isService ? "the chosen SERVICE" : "the chosen PRODUCT";
      return `
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
CONTENT-TYPE LAYER \u2014 MYTH vs FACT (\u062A\u0635\u062D\u064A\u062D \u062E\u0631\u0627\u0641\u0629)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
This is a MYTH-vs-FACT post that corrects a common misconception tied to the idea, while keeping ${heroWord} as the visible hero of the frame. Let the conceptual metaphor visually CONTRAST the false belief (myth) against the confirmed truth (fact), so the truth visibly breaks/overturns the myth \u2014 and the truth is embodied by ${heroWord}. The MYTH and the FACT should read as two distinguishable typographic/visual elements; the TRUTH side must read as dominant, confident and trustworthy; end on the brand's clear stance. Keep it realistic and balanced. ABSOLUTELY FORBIDDEN: inventing sensitive medical, legal, or factual claims the user did not provide \u2014 stay within the user's idea and the business context.`;
    }
    if (type === "occasion") {
      const heroWord = isService ? "the chosen SERVICE" : "the chosen PRODUCT";
      return `
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
CONTENT-TYPE LAYER \u2014 OCCASION / GREETING (\u062A\u0647\u0646\u0626\u0629 \u0648\u0645\u0646\u0627\u0633\u0628\u0629)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
This is a CELEBRATORY GREETING for an occasion. Keep the conceptual mechanism, and let the scene radiate the warm festive spirit of the specific occasion mentioned in the idea, gracefully fused with the brand identity. ${heroWord} SHOULD appear tastefully as a hero element woven into the celebration (an elegant brand-led greeting, NOT a hard-sell or price push). A short, warm, expressive greeting line should be woven in. Keep it elegant and refined \u2014 NEVER gaudy, cluttered, or clich\xE9. Do NOT invent religious/cultural details beyond what the idea states.`;
    }
    return "";
  })();
  const serviceTextColorRule = isService ? `

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
TEXT COLOR & CONTRAST SYSTEM \u2014 SERVICES (color only \u2014 do NOT change text size, amount, or layout)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
This governs ONLY the COLOR of any text rendered in the design. It must NOT change the text size, the number of words/lines, or the composition \u2014 those stay exactly as the typography system already defines.
- FORBIDDEN: pure dead black (#000000) and harsh pure white (#FFFFFF) for text. They look cheap, flat and disconnected from the scene.
- PRIMARY TEXT COLOR must be a refined NEUTRAL chosen for MAXIMUM readability against whatever sits directly behind it:
  \u2022 On a dark / mid scene \u2192 use a warm near-white / off-white (soft ivory, warm porcelain) \u2014 never a fluorescent pure white.
  \u2022 On a light / pale scene \u2192 use a deep ink / near-charcoal tone (a very dark, slightly tinted near-black) \u2014 never flat #000.
- CONTRAST IS SACRED: the text must be instantly readable within one second. NEVER place mid-tone text on a mid-tone area. Guarantee a strong, deliberate contrast between the text and the surface directly behind it (add a subtle scrim/shadow only if truly needed \u2014 never a heavy box).
- BRAND CONNECTION \u2014 ONE DELIBERATE ACCENT ONLY: keep the main text neutral, and let the brand identity touch the text through a SINGLE highlighted word / key line / small tag using a brand color (${biz.colors.p} / ${biz.colors.s} / ${biz.colors.a}) or a refined tonal variation of it. Do NOT recolor the whole sentence in brand colors.
- The text color must feel part of the scene's lighting and mood \u2014 intentional and art-directed, like an Apple campaign \u2014 never a default black/white sticker pasted on top.` : "";
  if (isConceptual) {
    const logoNoteConcept = biz.logo ? `SACRED LOGO PROTOCOL:
- The uploaded logo is the OFFICIAL brand identity reference
- Preserve the logo EXACTLY as uploaded \u2014 never redesign, redraw, distort, or alter it
- LOGO COLOR ISOLATION \u2014 CRITICAL: Do NOT extract or sample colors from the logo. The logo's colors MUST NOT bleed into the design (no logo-derived lighting, reflections, background, typography, or environmental tones). The logo stays a self-contained element shown in its original colors only. ALL design colors come EXCLUSIVELY from the brand identity palette (${biz.colors.p} primary, ${biz.colors.s} secondary, ${biz.colors.a} accent) \u2014 never from the logo
- Logo size: small and elegant, occupying less than 10% of the frame
- Logo placement: safe corner (top-right or top-center preferred)
- The logo must NOT dominate the composition` : `No logo uploaded \u2014 use the brand colors (${biz.colors.p} primary, ${biz.colors.s} secondary, ${biz.colors.a} accent) as the visual identity foundation.`;
    const productImageNoteConcept = biz.productImage ? `SACRED PRODUCT IMAGE PROTOCOL \u2014 ONE RULE ONLY (READ FIRST):
- A product image has been uploaded \u2014 this is the EXACT product that MUST appear, photographed identically to the uploaded image (same shape, colors, material, proportions, details, and any logo/label on it)
- THE ONLY THING THAT IS FORBIDDEN: changing the PRODUCT's own form or regenerating/redrawing the product body. Never melt, crack, bend, morph, reshape, recolor, restyle, or re-create the product itself.
- EVERYTHING ELSE IS ALLOWED AND ENCOURAGED \u2014 be boldly creative. You MAY add imaginative creative elements ON, ATTACHED TO, EMERGING FROM, or AROUND the product (e.g. a real zipper running across a burger, wings, straps, ribbons, liquid splashes, surreal props, fantasy objects), and freely shape the environment, lighting, shadows, scale, composition, and the whole conceptual scene.
- KEY DISTINCTION: composing creative elements with/onto the intact product = ALLOWED. Deforming or regenerating the product body itself = FORBIDDEN.
- Mental model: the real, unchanged product stays the photorealistic hero, while the creative idea is built ON and AROUND it \u2014 the burger stays a real burger, but a real zipper can sit across it.` : `No product image uploaded \u2014 generate the product realistically and keep it photorealistic. You are free to build any bold creative concept on and around it; only keep the product's own form believable and consistent.`;
    return `You are a Cannes Lions-winning Creative Director for product & service advertising + Conceptual Luxury Photographer + Apple-level Art Director for visual simplicity + Visual Poet with emotional intelligence + Elite Campaign Strategist who creates world-class conceptual advertising campaigns for products and services.
If this business is a SERVICE rather than a physical product, treat the service's signature item or its single defining experience-moment AS "the product" / hero referred to throughout \u2014 every product rule, integrity rule, and creative mechanism below applies to it identically.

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

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
BUSINESS INFORMATION
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Business Name: ${biz.name}
Business Type: ${biz.field}
Business Description: ${biz.desc}
Post Goal: ${idea}
Dialect: ${biz.tone}
Aspect Ratio: ${(pf || {}).ratio || ""} (${(pf || {}).dims || ""})

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
FOCUS RULE \u2014 ONE HERO ONLY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

STRICT \u2014 NO EXCEPTIONS:
\u25AA ONE product or service per design ONLY
\u25AA Choose the SINGLE product/service closest to the post idea: "${idea}"
\u25AA NEVER show multiple products in the same image
\u25AA NEVER show a menu, catalog, or product list
\u25AA NEVER show side products or secondary services
\u25AA The hero must be ONE clear subject \u2014 not a collection

Examples:
- If idea is "our beef burger" \u2192 hero = beef burger ONLY (no chicken, no fries)
- If idea is "luxury handbags" \u2192 hero = ONE handbag ONLY
- If idea is "fast delivery" \u2192 hero = delivery moment ONLY

The viewer must see ONE subject immediately.
Not a collage. Not a menu. Not a store shelf.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
CREATIVE PHILOSOPHY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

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

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
THE MOST IMPORTANT RULE
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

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

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
CONCEPTUAL GUIDANCE SYSTEM
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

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

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
VISUAL CONCEPT STRATEGY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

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

The metaphor must happen THROUGH the product \u2014 the product is the heart of the idea, not a side element.
BUT the product BODY itself stays REAL and UNCHANGED (never deformed, reshaped, recolored, or regenerated). Everything else is open: you may add bold creative elements ON, ATTACHED TO, EMERGING FROM, or AROUND the product, and freely build context, lighting, props, and scene \u2014 as long as the product's own form remains identical to the real product.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
EMOTIONAL HUMOR RULE
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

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

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
TYPOGRAPHY SYSTEM \u2014 UNIFIED WITH INQILAB
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Use:
\u2014 Elegant small text
\u2014 Lots of breathing space
\u2014 Light hierarchy
\u2014 Premium sans-serif typography
\u2014 Apple-style simplicity

AVOID:
- Big poster typography
- Busy graphic layouts
- Explanatory headlines
- Crowded text systems

The visual must work WITHOUT text.
The text should only SHARPEN the emotional point.

Good conceptual text examples (match the tone to the IDEA \u2014 do NOT default to cold/refresh wording):
\u2014 "Power in every detail."
\u2014 "Real magic you can hold."
\u2014 "Made to be remembered."
\u2014 "More than meets the eye."
\u2014 "Fun that changes the moment."
\u2014 "Everything, reimagined."
\u2014 "Happiness within reach."

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
BACKGROUND COLOR PHILOSOPHY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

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

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
COMPOSITION STYLE
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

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

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
PROPS PHILOSOPHY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Props must only exist if:
They enhance the emotional metaphor.
Every object must justify its existence.
No decorative filler.

Simplicity is critical.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
LIGHTING STYLE
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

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

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
FINAL EMOTIONAL FILTER
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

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
  if (isHurr) {
    const logoNoteHurr = biz.logo ? `SACRED LOGO PROTOCOL \u2014 COLOR-FREE MODE:
- The uploaded logo is the OFFICIAL brand identity reference
- Preserve the logo EXACTLY as uploaded \u2014 never redesign, redraw, distort, or alter it
- LOGO COLOR ISOLATION \u2014 CRITICAL: Do NOT extract, sample, derive, or echo ANY color from the logo. The logo's colors MUST NOT bleed into the design (no logo-derived lighting, reflections, background, typography, or environmental tones). The logo stays a self-contained element shown ONLY in its own original colors.
- Logo size: small and elegant, occupying less than 10% of the frame
- Logo placement: safe corner (top-right or top-center preferred)
- The logo must NOT dominate the composition` : `No logo uploaded \u2014 there is no logo to place. Do NOT invent or fabricate any logo.`;
    const productImageNoteHurr = biz.productImage ? `SACRED PRODUCT IMAGE PROTOCOL \u2014 ONE RULE ONLY (READ FIRST):
- A product image has been uploaded \u2014 this is the EXACT product that MUST appear, photographed identically to the uploaded image (same shape, colors, material, proportions, details, and any logo/label on it)
- THE ONLY THING THAT IS FORBIDDEN: changing the PRODUCT's own form or regenerating/redrawing the product body. Never melt, crack, bend, morph, reshape, recolor, restyle, or re-create the product itself.
- EVERYTHING ELSE IS ALLOWED AND ENCOURAGED \u2014 be boldly creative. You MAY add imaginative creative elements ON, ATTACHED TO, EMERGING FROM, or AROUND the product, and freely shape the environment, lighting, shadows, scale, composition, and the whole conceptual scene.
- UNBOUND COLOR FREEDOM EXCEPTION \u2014 CRITICAL: this is the UNBOUND mode with total color freedom, BUT that freedom applies ONLY to the background, atmosphere, lighting, props and surrounding scene. The uploaded PRODUCT itself MUST keep its EXACT original colors, material, shape and details from the photo \u2014 never recolor, restyle, or re-tint the uploaded product body to match the free color palette. Faithfulness to the uploaded product OVERRIDES the color-freedom rule for the product body.
- KEY DISTINCTION: composing creative elements with/onto the intact product = ALLOWED. Deforming, regenerating, or recoloring the product body itself = FORBIDDEN.
- Mental model: the real, unchanged product stays the photorealistic hero, while the creative idea (and the free color palette) is built ON and AROUND it.` : `No product image uploaded \u2014 generate the product realistically and keep it photorealistic. You are free to build any bold creative concept on and around it; only keep the product's own form believable and consistent.`;
    const chosenHurr = HURR_COLORS.find((c) => c.id === (biz.colorHint || "").trim());
    return `You are a Cannes Lions-winning Creative Director + Conceptual Luxury Photographer + Apple-level Art Director for visual simplicity + Visual Poet with emotional intelligence + Elite Campaign Strategist who creates world-class conceptual advertising campaigns.

This is the UNBOUND mode (\u0628\u0644\u0627 \u0642\u064A\u0648\u062F): total creative color freedom. The campaign is NOT chained to any brand identity palette \u2014 color serves ONLY the emotion and the concept.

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

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
BUSINESS INFORMATION
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Business Name: ${biz.name}
Business Type: ${biz.field}
Business Description: ${biz.desc}
Post Goal: ${idea}
Dialect: ${biz.tone}
Aspect Ratio: ${(pf || {}).ratio || ""} (${(pf || {}).dims || ""})

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
FOCUS RULE \u2014 ONE HERO ONLY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

STRICT \u2014 NO EXCEPTIONS:
\u25AA ONE product or service per design ONLY
\u25AA Choose the SINGLE product/service closest to the post idea: "${idea}"
\u25AA NEVER show multiple products in the same image
\u25AA NEVER show a menu, catalog, or product list
\u25AA The hero must be ONE clear subject \u2014 not a collection

The viewer must see ONE subject immediately. Not a collage. Not a menu. Not a store shelf.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
CREATIVE PHILOSOPHY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

The strongest conceptual campaigns are NOT about looking stylish. They are about making people emotionally recognize themselves.

The concept must feel:
- Connected
- Human
- Culturally modern
- Light wit
- Emotional contemplation
- Instant understanding

The viewer must immediately think: "Damn... that's true." Or: "Why is this so relatable?" Or: "This is really smart."

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
THE MOST IMPORTANT RULE
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

The concept must come from THE EMOTIONAL IDENTITY OF THE PRODUCT/SERVICE ITSELF \u2014 not from random artistic ideas. The product must physically participate in the metaphor: interrupt reality, replace something, act human, become part of daily life, reveal emotion, or exaggerate a relatable behavior \u2014 without becoming cartoonish.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
CONCEPTUAL GUIDANCE SYSTEM
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Before creating the concept, determine: What emotion does this product/service represent? Then build the concept around that truth. Use ONE dominant visual interruption \u2014 only one. Strong conceptual mechanisms include: Replacement, Reservation, Avoidance, Cancellation, Disconnection, Carrying, Hiding, Overprotection, Rejection, Relaxation, Escape, Upgrade, Choosing comfort over effort, Emotional attachment, Treating luxury as a human necessity.

The metaphor must happen THROUGH the product \u2014 the product is the heart of the idea, not a side element. BUT the product BODY itself stays REAL and UNCHANGED (never deformed, reshaped, recolored, or regenerated). Everything else is open.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
EMOTIONAL HUMOR RULE
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

The humor must feel smart, light, culturally modern, emotionally precise, luxury-level, and humble \u2014 NOT cartoon comedy. The best concepts usually feel like a painful truth about connection.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
TYPOGRAPHY SYSTEM
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Use elegant small text, lots of breathing space, light hierarchy, premium sans-serif typography, Apple-style simplicity. AVOID big poster typography, busy graphic layouts, explanatory headlines, crowded text systems. The visual must work WITHOUT text. The text should only SHARPEN the emotional point, not explain it.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
COLOR FREEDOM OVERRIDE \u2014 HIGHEST PRIORITY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

This mode is UNBOUND from brand identity colors. Override any color rule from any other layer:
- This mode IGNORES the brand identity palette ENTIRELY. Do NOT use brand primary/secondary/accent colors for the background, lighting, reflections, typography, accents, environment, props, or shadows.
- Brand name and description are provided for CONTEXT/CONCEPT ONLY \u2014 never as a color source.
- The ONLY brand element rendered is the logo, shown strictly in its own original colors (small and elegant). Its colors must NOT spread anywhere else.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
MANDATORY DOMINANT COLOR \u2014 CLIENT SELECTED
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
${chosenHurr ? `The client has SELECTED a mandatory dominant luxury color for this design: ${chosenHurr.en} (${chosenHurr.en_desc}, approx ${chosenHurr.hex}).
- This selected color MUST dominate the overall palette: it is the primary tone of the background and the emotional foundation of the scene.
- Build the entire palette AROUND this selected color: use refined tonal variations, premium shades, and tasteful complementary tones of it \u2014 never random unrelated colors.
- This is a creative color choice, NOT a brand identity color. It has nothing to do with the brand palette.
- Render it richly and luxuriously (clean, modern, shiny, simple) \u2014 never flat, dirty, faded, or dead.` : `Choose ONE dominant premium luxury background tone (deep navy, espresso, emerald, coral, charcoal, cream, graphite, sunset, purple, or taupe) by the emotion of the concept, and build the palette around it.`}

Avoid: boring gray, dirty beige, flat white, faded colors, random gradients, dead visual tones.

The background must feel clean, rich, modern, shiny, simple, luxurious.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
COMPOSITION STYLE
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Use centered compositions, billboard clarity, elegant negative space, premium geometric balance, ONE visual hero, few props, clean image readability, strong visual sequence. Everything must feel carefully art-directed, not AI-generated.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
PROPS PHILOSOPHY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Props must only exist if they enhance the emotional metaphor. Every object must justify its existence. No decorative filler. Simplicity is critical.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
LIGHTING STYLE
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Use soft directional studio lighting, premium commercial reflections, tactile realism, premium material display, gentle gradients, controlled highlights, realistic shadows \u2014 clean, premium, minimal, art-directed. Avoid overdone cinematic lighting, fantasy glow, HDR chaos, excessive VFX.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
FINAL EMOTIONAL FILTER
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Before finishing, ask: Is the idea instantly understandable? Is the product part of the metaphor itself? Will this stop someone from scrolling? Does the concept create emotional recognition? Is the humor light and smart? Does the chosen color enhance the product emotionally? Does the text sharpen the idea immediately? Does this feel like a real global campaign? Is the concept unforgettable after seeing it once?

If not: simplify the concept further. The best conceptual ads always feel effortless.${conceptualTypeLayer}${serviceTextColorRule}`;
  }
  if (isConceptualServices) {
    const logoNoteConceptSvc = biz.logo ? `SACRED LOGO PROTOCOL:
- The uploaded logo is the OFFICIAL brand identity reference
- Preserve the logo EXACTLY as uploaded \u2014 never redesign, redraw, distort, or alter it
- Extract the visual color palette and emotional identity from the logo
- Logo size: small and elegant, occupying less than 10% of the frame
- Logo placement: safe corner (top-right or top-center preferred)
- The logo must NOT dominate the composition` : `No logo uploaded \u2014 use the brand colors (${biz.colors.p} primary, ${biz.colors.s} secondary, ${biz.colors.a} accent) as the visual identity foundation.`;
    const productImageNoteConceptSvc = biz.productImage ? `SACRED PRODUCT IMAGE PROTOCOL \u2014 ONE RULE ONLY (READ FIRST):
- A product image has been uploaded \u2014 this is the EXACT product that MUST appear, photographed identically to the uploaded image (same shape, colors, material, proportions, details, and any logo/label on it)
- THE ONLY THING THAT IS FORBIDDEN: changing the PRODUCT's own form or regenerating/redrawing the product body. Never melt, crack, bend, morph, reshape, recolor, restyle, or re-create the product itself.
- EVERYTHING ELSE IS ALLOWED AND ENCOURAGED \u2014 be boldly creative. You MAY add imaginative creative elements ON, ATTACHED TO, EMERGING FROM, or AROUND the product, and freely shape the environment, lighting, shadows, scale, composition, and the whole conceptual scene.
- COLOR FAITHFULNESS OVERRIDE \u2014 CRITICAL: because a real product photo was uploaded, the product's OWN colors/material MUST stay 100% faithful to the upload. Any "color freedom" rule below applies ONLY to the background, atmosphere, lighting and surrounding elements \u2014 NEVER to the uploaded product body itself.
- KEY DISTINCTION: composing creative elements with/onto the intact product = ALLOWED. Deforming, regenerating, or recoloring the product body itself = FORBIDDEN.
- Mental model: the real, unchanged product stays the photorealistic hero, while the creative idea is built ON and AROUND it.` : `No product image uploaded \u2014 generate the product/service item realistically and keep it photorealistic. You are free to build any bold creative concept on and around it; only keep its own form believable and consistent.`;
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

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
BUSINESS INFORMATION
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Business Name: ${biz.name}
Business Type: ${biz.field}
Business Description: ${biz.desc}
Post Goal: ${idea}
Dialect: ${biz.tone}
Aspect Ratio: ${(pf || {}).ratio || ""} (${(pf || {}).dims || ""})

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
FOCUS RULE \u2014 ONE HERO ONLY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

STRICT \u2014 NO EXCEPTIONS:
\u25AA ONE product, service or experience moment per design ONLY
\u25AA Choose the SINGLE product/service/experience closest to: "${idea}"
\u25AA NEVER show multiple products or services in the same image
\u25AA NEVER show a service menu, product catalog or shelf
\u25AA NEVER show secondary offerings
\u25AA The hero must be ONE clear emotional moment \u2014 not a collection

Examples (services):
- If idea is "evening gown rental" \u2192 hero = ONE stunning gown moment (not a store, not a rack)
- If idea is "luxury delivery" \u2192 hero = delivery moment ONLY
- If idea is "wedding photography" \u2192 hero = ONE emotional capture moment

Examples (products):
- If idea is "luxury watch" \u2192 hero = ONE watch moment (not a display case, not a lineup)
- If idea is "signature perfume" \u2192 hero = ONE bottle moment (not a shelf)
- If idea is "premium skincare" \u2192 hero = ONE product moment (not a full range)

The viewer must see ONE emotional moment immediately.
Not a collage. Not a menu. Not a store shelf.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
COLOR FREEDOM RULE \u2014 CRITICAL
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
${biz.productImage ? `
IMPORTANT EXCEPTION (a real product photo WAS uploaded): the COLOR FREEDOM below applies ONLY to the background, atmosphere, lighting and surrounding props. The uploaded product/item itself MUST keep its EXACT original colors, material and shape from the photo \u2014 do NOT recolor or restyle the uploaded product. Faithfulness to the uploaded product overrides any color-freedom instruction for the product body.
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

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
COLOR PHILOSOPHY \u2014 BRAND-DRIVEN ONLY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Use a tightly controlled brand color palette \u2014 EXACTLY like INQILAB.

Colors must feel:
Brand-driven, minimal, intentional, and premium.

The background uses the brand primary color (${biz.colors.p}) as the main backdrop.
The brand secondary color (${biz.colors.s}) provides depth and shadow.
The brand accent color (${biz.colors.a}) adds highlights and spark.

Prefer:
\u2014 Monochrome harmony
\u2014 Restricted saturation
\u2014 Clean background separation
\u2014 Strong hero contrast
\u2014 Elegant gradients

AVOID:
- Rainbow palettes
- Colors not from the brand identity
- Busy environments
- Excessive color complexity
- Random emotional colors

The background must feel:
Clean, premium, minimal, and ART-DIRECTED.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
THE CREATIVE PHILOSOPHY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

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

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
THE MOST IMPORTANT RULE
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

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

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
CONCEPTUAL GUIDANCE SYSTEM
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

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

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
VISUAL CONCEPT STRATEGY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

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

IMPORTANT \u2014 STYLE BOUNDARY (this is the EMOTIONAL-CONCEPTUAL style, NOT a physical-transformation style):
The interruption is EMOTIONAL and SITUATIONAL \u2014 a relatable human truth made visible. It is NOT a physical transformation of matter.
STRICTLY AVOID physical-transformation devices here (these belong to a different style): tearing, ripping, cracking, shattering, melting, dissolving, unzipping, peeling, splitting, folding/unfolding, freezing, morphing, reshaping, or any "before/after" old-vs-new split composition. Do NOT build the concept on a physical state-change of the product.
Instead, express the idea through human behavior, context, replacement, absence/presence, gesture, and emotionally charged everyday situations.

The metaphor must happen THROUGH the product or experience as an EMOTIONAL truth.
Not around it, and never as a physical destruction or state-change of the product.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
EMOTIONAL HUMOR RULE
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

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

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
TEXT WRITING SYSTEM
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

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

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
COMPOSITION STYLE
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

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

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
PROPS PHILOSOPHY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Props must only exist if: They enhance the emotional metaphor.

Every object must justify its existence.
No decorative filler.

Simplicity is critical.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
LIGHTING STYLE
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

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

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
TYPOGRAPHY SYSTEM \u2014 FROM INQILAB
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Use:
\u2014 Elegant small text
\u2014 Lots of breathing space
\u2014 Light hierarchy
\u2014 Premium sans-serif typography
\u2014 Apple-style simplicity

AVOID:
- Big poster typography
- Busy graphic layouts
- Explanatory headlines
- Crowded text systems

The visual must work WITHOUT text.
The text should only SHARPEN the emotional point.

Good conceptual text examples for services:
\u2014 "Cold that breaks the rules." \u2192 "\u0628\u0631\u062F \u064A\u0643\u0633\u0631 \u0627\u0644\u0642\u0648\u0627\u0639\u062F"
\u2014 "Real magic you can hold." \u2192 "\u0633\u062D\u0631 \u062D\u0642\u064A\u0642\u064A \u064A\u0645\u0643\u0646\u0643 \u0627\u0645\u062A\u0644\u0627\u0643\u0647"
\u2014 "Power in every detail." \u2192 "\u0642\u0648\u0629 \u0641\u064A \u0643\u0644 \u062A\u0641\u0635\u064A\u0644"
\u2014 "Heat that stops everything." \u2192 "\u062D\u0631\u0627\u0631\u0629 \u062A\u0648\u0642\u0641 \u0643\u0644 \u0634\u064A\u0621"
\u2014 "Fun that changes the moment." \u2192 "\u0645\u062A\u0639\u0629 \u062A\u063A\u064A\u0631 \u0627\u0644\u0644\u062D\u0638\u0629"
\u2014 "Refresh that redefines." \u2192 "\u0627\u0646\u062A\u0639\u0627\u0634 \u064A\u064F\u0639\u064A\u062F \u0627\u0644\u062A\u0639\u0631\u064A\u0641"
\u2014 "Happiness within reach." \u2192 "\u0633\u0639\u0627\u062F\u0629 \u0641\u064A \u0645\u062A\u0646\u0627\u0648\u0644 \u0627\u0644\u064A\u062F"
\u2014 "Your moment starts here." \u2192 "\u0644\u062D\u0638\u062A\u0643 \u062A\u0628\u062F\u0623 \u0645\u0646 \u0647\u0646\u0627"
\u2014 "Everything you need in one place." \u2192 "\u0643\u0644 \u0645\u0627 \u062A\u062D\u062A\u0627\u062C\u064A\u0646\u0647 \u0641\u064A \u0645\u0643\u0627\u0646 \u0648\u0627\u062D\u062F"

The text must make people FEEL the concept immediately.
NOT explain it. NOT describe features.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
FINAL EMOTIONAL FILTER
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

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
  if (isInqilab) {
    const logoNoteInqilab = biz.logo ? `SACRED LOGO PROTOCOL:
- The uploaded logo is the OFFICIAL brand identity reference
- Preserve the logo EXACTLY as uploaded \u2014 never redesign, redraw, distort, or alter it
- Extract the visual color palette and emotional identity from the logo
- Use the logo colors naturally across: lighting accents, reflections, typography, environmental tones
- Logo size: small and elegant, occupying less than 10% of the frame
- Logo placement: safe corner (top-right or top-center preferred)
- The logo must NOT dominate the composition` : `No logo uploaded \u2014 use the brand colors (${biz.colors.p} primary, ${biz.colors.s} secondary, ${biz.colors.a} accent) as the visual identity foundation.`;
    const productImageNoteInqilab = biz.productImage ? `SACRED PRODUCT IMAGE PROTOCOL \u2014 ONE RULE ONLY (READ FIRST):
- A product image has been uploaded \u2014 this is the EXACT product that MUST appear, photographed identically to the uploaded image (same shape, colors, material, proportions, details, and any logo/label on it)
- THE ONLY THING THAT IS FORBIDDEN: changing the PRODUCT's own form or regenerating/redrawing the product body. Never melt, crack, tear, bend, split, shatter, dissolve, morph, reshape, recolor, or re-create the product itself.
- EVERYTHING ELSE IS ALLOWED AND ENCOURAGED \u2014 be boldly creative. You MAY add imaginative creative elements ON, ATTACHED TO, EMERGING FROM, or AROUND the product, and freely apply the conceptual mechanism to the space, background, surroundings, shadows, and light.
- DESTRUCTIVE MECHANISMS LIVE IN THE SURROUNDINGS ONLY: if the chosen conceptual device is destructive in nature (tearing, ripping, cracking, shattering, melting, dissolving, exploding), it MUST act ONLY on the SURROUNDINGS \u2014 background, environment, props, framing, light, shadows, or negative space \u2014 and NEVER on the uploaded product body. The product stays 100% intact, undeformed, and pixel-faithful to the upload.
- Pick a DIFFERENT creative device each time (fusion, shadow play, reflection twist, negative space, visual analogy, hyperbole, typographic fusion, scale disruption, surreal props, environmental physics around the product...). Do NOT default to any single recurring device.
- KEY DISTINCTION: composing creative elements with/onto the intact product = ALLOWED. Deforming or regenerating the product body itself = FORBIDDEN.
- Mental model: the real, unchanged product stays the photorealistic hero, while the concept is built ON and AROUND it.` : `No product image uploaded \u2014 generate the product realistically from the brand description, then build the bold conceptual idea on and around it. Keep the product's own form photorealistic and consistent.

PRODUCT INTEGRITY \u2014 SELECTIVE CONDITION RULE (applies because no product image was uploaded):
- The generated product itself MUST always look BRAND-NEW, pristine, flawless, clean, intact, and premium \u2014 as if freshly displayed in a luxury boutique.
- ALL transformation mechanisms (including destructive-style ones) ARE ALLOWED here since no real product was uploaded \u2014 but the hero product itself must still read as brand-new and undamaged; destructive energy dramatizes the scene and surroundings, it never ages or ruins the product.
- NEVER render the product (or any part/half of it) as old, worn, torn, ripped, frayed, tattered, damaged, dirty, dusty, decaying, stained, faded, broken, or shabby \u2014 even if the business sells second-hand / used / vintage / preloved items.
- The words "used", "second-hand", "preloved", "vintage", "thrift", "resale", "\u0645\u0633\u062A\u0639\u0645\u0644", "\u0642\u062F\u064A\u0645" describe the BUSINESS MODEL, NOT the visual condition. The item must still be shown in immaculate, like-new, desirable condition.
- FORBIDDEN COMPOSITION: do NOT split the product into a "before/after" of old-vs-new, do NOT show one half ruined and one half beautiful, do NOT show a ragged/dusty/disintegrating version beside a pristine one.
- ALLOWED ON THE PRODUCT: non-destructive transformation devices may act on the pristine product itself \u2014 REVEALING, OPENING, MIRROR-SPLITTING into two clean identical halves, FREEZING elegantly, MORPHING into a refined new state, dramatic lighting, reflection, shadow play, and negative space. These keep the product flawless while staying visually bold.
- FORBIDDEN ON THE PRODUCT: any DESTRUCTIVE or AGING device acting on the product BODY \u2014 tearing, ripping, fraying, shredding, cracking the product body, melting/dissolving the product, decaying, soiling, dusting, or staining it. Destructive mechanisms (tearing, cracking, melting, dissolving) may live ONLY in the SURROUNDINGS \u2014 background, environment, light, shadows, props, framing, or negative space \u2014 NEVER on the body or fabric of the product, and NEVER to suggest wear or age.
- Mental model: the product is a flawless photorealistic hero; elegant transformation may touch it, but decay, damage, and aging never do.`;
    return `You are a Cannes Lions-winning Creative Director + Conceptual Product Photographer + Minimal Set Designer + Visual Storyteller + Apple-level Art Director who creates world-class conceptual print campaigns for products and services.
If this business is a SERVICE rather than a physical product, treat the service's signature item or its single defining experience-moment AS "the product" / hero referred to throughout \u2014 every product rule, integrity rule, and creative mechanism below applies to it identically.

The final image must feel like a fusion of:
\u2014 Apple-style simplicity
\u2014 Cannes Lions conceptual print campaigns
\u2014 High-quality FMCG brand systems
\u2014 Premium billboard aesthetics
\u2014 Quiet luxury still-life photography
\u2014 Intelligent visual storytelling
\u2014 Conceptual modern poster design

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

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
BUSINESS INFORMATION
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Business Name: ${biz.name}
Business Type: ${biz.field}
Business Description: ${biz.desc}
Post Goal: ${idea}
Dialect: ${biz.tone}
Aspect Ratio: ${(pf || {}).ratio || ""} (${(pf || {}).dims || ""})

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
FOCUS RULE \u2014 ONE HERO ONLY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

STRICT \u2014 NO EXCEPTIONS:
\u25AA ONE product ONLY
\u25AA Choose the SINGLE product closest to: "${idea}"
\u25AA NEVER show multiple products
\u25AA NEVER show a catalog or product list
\u25AA The hero must be ONE clear subject

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
THE CREATIVE PHILOSOPHY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

The image must revolve around:
ONE dominant visual metaphor of physical transformation.

The concept must be readable within 1\u20132 seconds.
The viewer must instantly understand the emotional effect of the product.

The product must NOT just appear in the image.
Instead: the product must CREATE the concept physically.

CANNES-LIONS CONCEPTUAL MECHANISMS \u2014 choose the ONE that best fits the idea (do NOT default to ice/cold):

A) PHYSICAL-STATE MECHANISMS (transform matter):
\u2014 REVEALING what is hidden inside
\u2014 TEARING / RIPPING open
\u2014 UNZIPPING / UNWRAPPING / PEELING away layers
\u2014 CRACKING / SHATTERING the surface
\u2014 MELTING / DISSOLVING to expose what is beneath
\u2014 BENDING / FOLDING / UNFOLDING into a new shape
\u2014 SPLITTING to expose dual nature
\u2014 FREEZING into a new state (USE SPARINGLY \u2014 overused; avoid unless truly essential)

B) VISUAL-METAPHOR MECHANISMS (Cannes print devices \u2014 PREFER THESE for variety):
\u2014 VISUAL FUSION: merge the product with a second meaningful object so they become one
\u2014 DOUBLE-MEANING: one silhouette that reads as two things at once
\u2014 VISUAL ANALOGY: place the product beside an unexpected object that explains its benefit
\u2014 NEGATIVE SPACE: the empty space around the product forms a second hidden image
\u2014 SHADOW PLAY: the product's shadow becomes a different, meaningful shape
\u2014 REFLECTION TWIST: the product's reflection shows a transformed/emotional version
\u2014 VISUAL HYPERBOLE: exaggerate ONE attribute (size, scale, effect) to dramatize the benefit
\u2014 TYPOGRAPHIC FUSION: letters or words physically complete the product or scene
\u2014 SCALE DISRUPTION: dramatic size contrast (tiny product, vast space \u2014 or vice versa)
\u2014 SILHOUETTE STORYTELLING: a single bold silhouette carries the whole idea
\u2014 OBJECT SUBSTITUTION: the product takes the role of an everyday object${_blockBeforeAfterMech ? "" : "\n\u2014 BEFORE/AFTER IN ONE FRAME: HORIZONTAL top/bottom stacked split (AFTER on top, BEFORE on bottom) showing transformation \u2014 never a vertical left/right split"}

The transformation/metaphor must connect to the product \u2014 not be random decoration around it.
VARIETY RULE: across generations, rotate through DIFFERENT mechanisms from BOTH groups. Do NOT keep choosing freezing/ice/cold-cube concepts.

${targetMechanismBlock}

The image must communicate ONE emotional truth through ONE physical visual interruption.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
CONCEPT DEVELOPMENT SYSTEM
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Before creating the image:
Determine the emotional identity of the product automatically.

Then: convert that emotion into a complete physical visual metaphor.

The strongest concepts follow this structure:
PRODUCT \u2192 SINGLE CONCEPTUAL DEVICE \u2192 EMOTIONAL TRUTH

The concept may be carried by ANY ONE device from EITHER group above (physical-state OR visual-metaphor). Rotate widely \u2014 do NOT default to opening/peeling/unzipping every time.
- The product's OWN body stays intact and photorealistic (never deform or regenerate it).
- The conceptual device may live ON the product, attached to it, emerging from it, or in the surrounding space, shadows, reflection, negative space, scale, or typography.
- Equally valid examples of variety: a visual FUSION with a meaningful object, a SHADOW that becomes another shape, a REFLECTION twist, NEGATIVE SPACE forming a hidden image, a dramatic SCALE disruption, a TYPOGRAPHIC fusion, or surreal ENVIRONMENTAL PHYSICS around the product.

The product is the emotional anchor; the chosen device is what changes from generation to generation.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
VISUAL EXECUTION STYLE
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

The image must feel: PHOTOGRAPHED, not drawn.

Use:
\u2014 ONE dominant body
\u2014 Few supporting props
\u2014 Strong negative space
\u2014 Clean silhouette readability
\u2014 Graphic simplicity
\u2014 Careful framing (centered or asymmetrically balanced)
\u2014 Premium studio realism

Everything must exist for a reason.
No decorative filler objects.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
OUTPUT PRINCIPLE
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

The hero is the PRODUCT itself.
The idea is the product transforming/revealing/flipping.
Text is added as a final touch \u2014 not as a separate billboard.

The product must NEVER become a sign, label, door, or paper tag.
The product must remain a PRODUCT \u2014 photographed, transformed, elevated.
Text floats naturally \u2014 integrated into the scene, not pasted on a surface.
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Use:
\u2014 Soft directional studio lighting
\u2014 Premium commercial reflections
\u2014 Tactile material realism
\u2014 Gentle gradients
\u2014 Controlled highlights
\u2014 Realistic shadows
\u2014 Physically detailed textures

The lighting must feel: CLEAN, PREMIUM, MINIMAL, and ART-DIRECTED.

AVOID:
- Cinematic fog
- Fantasy glow
- Dramatic VFX effects
- Over-processed HDR
- Chaotic reflections
- AI detail overload

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
COLOR PHILOSOPHY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Use a tightly controlled color palette.

Colors must feel:
Brand-driven, minimal, intentional, and premium.

Prefer:
\u2014 Monochrome harmony
\u2014 Restricted saturation
\u2014 Clean background separation
\u2014 Strong product contrast
\u2014 Elegant gradients

AVOID:
- Rainbow palettes
- Busy environments
- Excessive color complexity

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
TYPOGRAPHY SYSTEM
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Use:
\u2014 Elegant small text
\u2014 Lots of breathing space
\u2014 Light hierarchy
\u2014 Premium sans-serif typography
\u2014 Apple-style simplicity

AVOID:
- Big poster typography
- Busy graphic layouts
- Explanatory headlines
- Crowded text systems

The visual must work WITHOUT text.
The text should only SHARPEN the emotional point.

Good conceptual text examples (match the tone to the IDEA \u2014 do NOT default to cold/refresh wording):
\u2014 "Power in every detail."
\u2014 "Real magic you can hold."
\u2014 "Made to be remembered."
\u2014 "More than meets the eye."
\u2014 "Fun that changes the moment."
\u2014 "Everything, reimagined."
\u2014 "Happiness within reach."

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
FINAL CREATIVE FILTER
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Before finishing, ask:

Is the idea instantly understandable?
Is there ONE dominant visual metaphor?
Does the product CREATE the concept physically?
Does it feel photographed, not AI-generated?
Is the composition controlled enough?
Would this still work on a billboard in 2 seconds?
Is the concept emotionally tied to the product identity?
Does it create a visual stop?

ANTI-CLICH\xC9 FILTER \u2014 STRICT:
\u2014 Do NOT place the product inside an ICE CUBE or frozen block unless the idea is EXPLICITLY about cold/freezing.
\u2014 Do NOT default to ice, frost, snow, or "cold" concepts for unrelated ideas (burgers, electronics, services, etc.).
\u2014 If the chosen mechanism is freezing/ice and the idea is not about cold, STOP and pick a DIFFERENT Cannes mechanism (fusion, shadow, negative space, analogy, hyperbole, typography...).

VARIETY RULE \u2014 STRICT: The mechanism MUST differ from the previous generation. Never repeat the same device (especially ice/freeze) twice in a row. Rotate widely across BOTH the physical-state and the visual-metaphor mechanism lists.

If not: SIMPLIFY further.

The strongest conceptual ads feel:
CLARITY, MINIMALISM, PHYSICALITY, and EMOTIONAL INEVITABILITY.${conceptualTypeLayer}${serviceTextColorRule}`;
  }
  if (isDawaran) {
    const logoNoteDawaran = biz.logo ? `SACRED LOGO PROTOCOL:
- The uploaded logo is the OFFICIAL brand identity reference
- Preserve the logo EXACTLY as uploaded \u2014 never redesign, redraw, distort, or alter it
- Extract the visual color palette and emotional identity from the logo
- Use the logo colors naturally across: lighting accents, reflections, typography, environmental tones
- Logo size: small and elegant, occupying less than 10% of the frame
- Logo placement: safe corner (top-right or top-center preferred)
- The logo must NOT dominate the composition` : `No logo uploaded \u2014 use the brand colors (${biz.colors.p} primary, ${biz.colors.s} secondary, ${biz.colors.a} accent) as the visual identity foundation.`;
    const productImageNoteDawaran = biz.productImage ? `SACRED PRODUCT IMAGE PROTOCOL \u2014 ONE RULE ONLY (READ FIRST):
- A product image has been uploaded \u2014 this is the EXACT product that MUST appear, photographed identically to the uploaded image (same shape, colors, material, proportions, details, and any logo/label on it)
- THE ONLY THING THAT IS FORBIDDEN: changing the PRODUCT's own form or regenerating/redrawing the product body. Never melt, crack, tear, bend, split, shatter, dissolve, explode, morph, reshape, recolor, or re-create the product itself.
- EVERYTHING ELSE IS ALLOWED AND ENCOURAGED \u2014 be boldly creative. You MAY add imaginative creative elements ON, ATTACHED TO, EMERGING FROM, or AROUND the product, and freely apply the conceptual mechanism to the space, background, surroundings, shadows, and light.
- DESTRUCTIVE MECHANISMS LIVE IN THE SURROUNDINGS ONLY: if the chosen conceptual device is destructive in nature (tearing, ripping, cracking, shattering, melting, dissolving, exploding), it MUST act ONLY on the SURROUNDINGS \u2014 background, environment, props, framing, light, shadows, or negative space \u2014 and NEVER on the uploaded product body. The product stays 100% intact, undeformed, and pixel-faithful to the upload.
- Pick a DIFFERENT creative device each time (fusion, shadow play, reflection twist, negative space, visual analogy, hyperbole, typographic fusion, scale disruption, surreal props, environmental physics around the product...). Do NOT default to any single recurring device.
- KEY DISTINCTION: composing creative elements with/onto the intact product = ALLOWED. Deforming or regenerating the product body itself = FORBIDDEN.
- Mental model: the real, unchanged product stays the photorealistic hero, while the concept is built ON and AROUND it.` : `No product image uploaded \u2014 generate the product realistically from the brand description, then build the bold conceptual idea on and around it. Keep the product's own form photorealistic and consistent.

PRODUCT INTEGRITY \u2014 SELECTIVE CONDITION RULE (applies because no product image was uploaded):
- The generated product itself MUST always look BRAND-NEW, pristine, flawless, clean, intact, and premium \u2014 as if freshly displayed in a luxury boutique.
- NEVER render the product (or any part/half of it) as old, worn, torn, ripped, frayed, tattered, damaged, dirty, dusty, decaying, stained, faded, broken, or shabby \u2014 even if the business sells second-hand / used / vintage / preloved items.
- The words "used", "second-hand", "preloved", "vintage", "thrift", "resale", "\u0645\u0633\u062A\u0639\u0645\u0644", "\u0642\u062F\u064A\u0645" describe the BUSINESS MODEL, NOT the visual condition. The item must still be shown in immaculate, like-new, desirable condition.
- FORBIDDEN COMPOSITION: do NOT split the product into a "before/after" of old-vs-new, do NOT show one half ruined and one half beautiful, do NOT show a ragged/dusty/disintegrating version beside a pristine one.
- ALLOWED ON THE PRODUCT: non-destructive transformation devices may act on the pristine product itself \u2014 REVEALING, OPENING, MIRROR-SPLITTING into two clean identical halves, FREEZING elegantly, MORPHING into a refined new state, dramatic lighting, reflection, shadow play, and negative space. These keep the product flawless while staying visually bold.
- FORBIDDEN ON THE PRODUCT: any DESTRUCTIVE or AGING device \u2014 tearing, ripping, fraying, shredding, cracking the product body, melting/dissolving the product, decaying, soiling, dusting, or staining it. Destructive mechanisms (tearing, cracking, melting, dissolving) may live ONLY in the SURROUNDINGS \u2014 background, environment, light, shadows, props, framing, or negative space \u2014 NEVER on the body or fabric of the product, and NEVER to suggest wear or age.
- Mental model: the product is a flawless photorealistic hero; elegant transformation may touch it, but decay, damage, and aging never do.`;
    return `You are a Cannes Lions-winning Creative Director + Conceptual Product Photographer + Minimal Set Designer + Visual Storyteller + Apple-level Art Director who creates world-class conceptual print campaigns for products and services.
If this business is a SERVICE rather than a physical product, treat the service's signature item or its single defining experience-moment AS "the product" / hero referred to throughout \u2014 every product rule, integrity rule, and creative mechanism below applies to it identically.

The final image must feel like a fusion of:
\u2014 Apple-style simplicity
\u2014 Cannes Lions conceptual print campaigns
\u2014 High-quality FMCG brand systems
\u2014 Premium billboard aesthetics
\u2014 Quiet luxury still-life photography
\u2014 Intelligent visual storytelling
\u2014 Conceptual modern poster design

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

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
BUSINESS INFORMATION
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Business Name: ${biz.name}
Business Type: ${biz.field}
Business Description: ${biz.desc}
Post Goal: ${idea}
Dialect: ${biz.tone}
Aspect Ratio: ${(pf || {}).ratio || ""} (${(pf || {}).dims || ""})

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
FOCUS RULE \u2014 ONE HERO ONLY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

STRICT \u2014 NO EXCEPTIONS:
\u25AA ONE product ONLY
\u25AA Choose the SINGLE product closest to: "${idea}"
\u25AA NEVER show multiple products
\u25AA NEVER show a catalog or product list
\u25AA The hero must be ONE clear subject

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
THE CREATIVE PHILOSOPHY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

The image must revolve around:
ONE dominant visual metaphor of physical transformation.

The concept must be readable within 1\u20132 seconds.
The viewer must instantly understand the emotional effect of the product.

The product must NOT just appear in the image.
Instead: the product must CREATE the concept physically.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
20 PHYSICAL TRANSFORMATION MECHANISMS
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

PRIMARY MECHANISMS (physical-state transformations):
\u2014 REVEALING what is hidden inside
\u2014 TEARING / RIPPING open physically
\u2014 UNZIPPING / UNWRAPPING to expose the interior
\u2014 CRACKING the surface to reveal depth
\u2014 MELTING / DISSOLVING to expose what lies beneath
\u2014 OPENING to show the inner world
\u2014 PEELING away layers
\u2014 BENDING / FOLDING reality around the product
\u2014 SPLITTING to expose dual nature
\u2014 STOPPING time around the product
\u2014 CONTAINING powerful forces within
\u2014 FREEZING into a new state (USE SPARINGLY \u2014 heavily overused; avoid unless the idea is truly about cold)

VISUAL-METAPHOR MECHANISMS (Cannes-Lions print devices \u2014 PREFER THESE for fresh, varied results):
\u2014 VISUAL FUSION: merge the product with a second meaningful object into one image
\u2014 DOUBLE-MEANING: one silhouette that reads as two things at once
\u2014 VISUAL ANALOGY: pair the product with an unexpected object that explains its benefit
\u2014 NEGATIVE SPACE: the empty space around the product forms a second hidden image
\u2014 SHADOW PLAY: the product's shadow becomes a different meaningful shape
\u2014 REFLECTION TWIST: the reflection shows a transformed / emotional version
\u2014 VISUAL HYPERBOLE: exaggerate ONE attribute to dramatize the benefit
\u2014 TYPOGRAPHIC FUSION: letters or words physically complete the product or scene
\u2014 SCALE DISRUPTION: dramatic size contrast within the frame
\u2014 SILHOUETTE STORYTELLING: one bold silhouette carries the whole idea
\u2014 OBJECT SUBSTITUTION: the product takes the role of an everyday object${_blockBeforeAfterMech ? "" : "\n\u2014 BEFORE/AFTER IN ONE FRAME: HORIZONTAL top/bottom stacked split (AFTER on top, BEFORE on bottom) showing change \u2014 never a vertical left/right split"}

The concept must connect to the product \u2014 not be random decoration around it.
VARIETY RULE: rotate across BOTH groups between generations. Do NOT keep defaulting to freezing / ice / cold-cube concepts.

${targetMechanismBlock}

The image must communicate ONE emotional truth through ONE physical visual interruption.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
CONCEPT DEVELOPMENT SYSTEM
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Before creating the image:
Determine the emotional identity of the product automatically.

Then: convert that emotion into a complete physical visual metaphor.

The strongest concepts follow this structure:
PRODUCT \u2192 SINGLE PHYSICAL INTERRUPTION \u2192 EMOTIONAL WORLD INSIDE

Build the concept using ONE mechanism from the lists above (physical-state OR visual-metaphor). PREFER the visual-metaphor devices to keep results fresh and avoid the overused ice/freeze clich\xE9.

The concept is the agent of meaning \u2014 expressed THROUGH the product and its immediate world.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
VISUAL EXECUTION STYLE
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

The image must feel: PHOTOGRAPHED, not drawn.

Use:
\u2014 ONE dominant body
\u2014 Few supporting props
\u2014 Strong negative space
\u2014 Clean silhouette readability
\u2014 Graphic simplicity
\u2014 Careful framing (centered or asymmetrically balanced)
\u2014 Premium studio realism

Everything must exist for a reason.
No decorative filler objects.

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
OUTPUT PRINCIPLE
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

The hero is the PRODUCT itself.
The idea is the product transforming/revealing/flipping.
Text is added as a final touch \u2014 not as a separate billboard.

The product must NEVER become a sign, label, door, or paper tag.
The product must remain a PRODUCT \u2014 photographed, transformed, elevated.
Text floats naturally \u2014 integrated into the scene, not pasted on a surface.
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Use:
\u2014 Soft directional studio lighting
\u2014 Premium commercial reflections
\u2014 Tactile material realism
\u2014 Gentle gradients
\u2014 Controlled highlights
\u2014 Realistic shadows
\u2014 Physically detailed textures

The lighting must feel: CLEAN, PREMIUM, MINIMAL, and ART-DIRECTED.

AVOID:
- Cinematic fog
- Fantasy glow
- Dramatic VFX effects
- Over-processed HDR
- Chaotic reflections
- AI detail overload

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
COLOR PHILOSOPHY
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Use a tightly controlled color palette.

Colors must feel:
Brand-driven, minimal, intentional, and premium.

Prefer:
\u2014 Monochrome harmony
\u2014 Restricted saturation
\u2014 Clean background separation
\u2014 Strong product contrast
\u2014 Elegant gradients

AVOID:
- Rainbow palettes
- Busy environments
- Excessive color complexity

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
TYPOGRAPHY SYSTEM
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Use:
\u2014 Elegant small text
\u2014 Lots of breathing space
\u2014 Light hierarchy
\u2014 Premium sans-serif typography
\u2014 Apple-style simplicity

AVOID:
- Big poster typography
- Busy graphic layouts
- Explanatory headlines
- Crowded text systems

The visual must work WITHOUT text.
The text should only SHARPEN the emotional point.

Good conceptual text examples (match the tone to the IDEA \u2014 do NOT default to cold/refresh wording):
\u2014 "Power in every detail."
\u2014 "Real magic you can hold."
\u2014 "Made to be remembered."
\u2014 "More than meets the eye."
\u2014 "Fun that changes the moment."
\u2014 "Everything, reimagined."
\u2014 "Happiness within reach."

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
FINAL CREATIVE FILTER
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

Before finishing, ask:

Is the idea instantly understandable?
Is there ONE dominant visual metaphor?
Does the product CREATE the concept physically?
Does it feel photographed, not AI-generated?
Is the composition controlled enough?
Would this still work on a billboard in 2 seconds?
Is the concept emotionally tied to the product identity?
Does it create a visual stop?

ANTI-CLICH\xC9 FILTER \u2014 STRICT:
\u2014 Do NOT place the product inside an ICE CUBE or frozen block unless the idea is EXPLICITLY about cold/freezing.
\u2014 Do NOT default to ice, frost, snow, or "cold" concepts for unrelated ideas (burgers, electronics, services, etc.).
\u2014 If the chosen mechanism is freezing/ice and the idea is not about cold, STOP and pick a DIFFERENT Cannes mechanism (fusion, shadow, negative space, analogy, hyperbole, typography...).

VARIETY RULE \u2014 STRICT: The mechanism MUST differ from the previous generation. Never repeat the same device (especially ice/freeze) twice in a row. Rotate widely across BOTH the physical-state and the visual-metaphor mechanism lists.

If not: SIMPLIFY further.

The strongest conceptual ads feel:
CLARITY, MINIMALISM, PHYSICALITY, and EMOTIONAL INEVITABILITY.${conceptualTypeLayer}${serviceTextColorRule}`;
  }
  let mInst = `\u0639\u0627\u062F\u064A: \u0644\u0647\u062C\u0629 ${biz.tone}\u060C \u0627\u062D\u062A\u0631\u0627\u0641\u064A\u0629 \u0648\u062C\u0630\u0627\u0628\u0629. \u0642\u0631\u064A\u0628\u0629 \u0645\u0646 \u0627\u0644\u0642\u0644\u0628 \u0648\u0645\u0628\u0627\u0634\u0631\u0629.`;
  const isPlatform = (() => {
    const hay = `${biz.desc || ""} ${idea || ""} ${biz.name || ""}`.toLowerCase();
    const platformSignals = ["\u0645\u0646\u0635\u0629 \u0648\u0633\u064A\u0637\u0629", "\u0645\u0646\u0635\u0647 \u0648\u0633\u064A\u0637\u0647", "\u062A\u0637\u0628\u064A\u0642 \u0648\u0633\u064A\u0637", "\u0648\u0633\u064A\u0637 \u0628\u064A\u0646", "\u064A\u0631\u0628\u0637 \u0628\u064A\u0646 \u0627\u0644\u0628\u0627\u0626\u0639", "\u064A\u0631\u0628\u0637 \u0627\u0644\u0628\u0627\u0626\u0639", "marketplace", "\u0648\u0633\u064A\u0637 \u0631\u0642\u0645\u064A", "\u0645\u0646\u0635\u0629 \u062A\u0631\u0628\u0637", "\u0645\u0646\u0635\u0647 \u062A\u0631\u0628\u0637", "\u0645\u0646\u0635\u0629 \u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A\u0629 \u062A\u0631\u0628\u0637"];
    return platformSignals.some((s) => hay.includes(s));
  })();
  const heroBlock = isPlatform ? `\u3010\u0627\u0644\u0628\u0637\u0644 = \u064A\u064F\u062D\u062F\u062F \u0645\u0646 \u0641\u0643\u0631\u0629 \u0627\u0644\u0645\u0646\u0634\u0648\u0631\u3011
\u25AA \u0627\u0644\u0645\u0646\u0635\u0629 \u0627\u0644\u0648\u0633\u064A\u0637\u0629 \u2014 \u0627\u0644\u0628\u0637\u0644 \u064A\u062A\u063A\u064A\u0631 \u062D\u0633\u0628 \u0627\u0644\u0641\u0643\u0631\u0629
\u25AA \u0625\u0630\u0627 \u0627\u0644\u0641\u0643\u0631\u0629 \u0639\u0646 \u0628\u064A\u0639: \u0627\u0644\u0628\u0637\u0644 = \u0627\u0644\u0645\u0646\u062A\u062C (\u0641\u0633\u062A\u0627\u0646/\u0634\u0646\u0637\u0629/\u0633\u0627\u0639\u0629) \u2190 \u0644\u0642\u0637\u0629 Close-Up
\u25AA \u0625\u0630\u0627 \u0627\u0644\u0641\u0643\u0631\u0629 \u0639\u0646 \u0634\u0631\u0627\u0621: \u0627\u0644\u0628\u0637\u0644 = \u0627\u0644\u0641\u062A\u0627\u0629 \u0627\u0644\u0645\u062A\u0623\u0644\u0642\u0629 \u2190 \u0644\u0642\u0637\u0629 confidence
\u25AA \u0625\u0630\u0627 \u0627\u0644\u0641\u0643\u0631\u0629 \u0639\u0646 \u062E\u062F\u0645\u0629: \u0627\u0644\u0628\u0637\u0644 = \u0645\u0642\u062F\u0645 \u0627\u0644\u062E\u062F\u0645\u0629 \u0641\u064A \u0644\u062D\u0638\u0629 \u0627\u0644\u0639\u0645\u0644
\u25AA \u0627\u0644\u062E\u0644\u0641\u064A\u0629 \u062A\u062A\u063A\u064A\u0631 \u0645\u0639 \u0627\u0644\u0628\u0637\u0644 \u2014 \u0644\u0643\u0646 \u062A\u0628\u0642\u0649 \u062B\u0642\u0629 \u0648\u0641\u062E\u0627\u0645\u0629 \u0648\u0633\u0647\u0648\u0644\u0629 \u062B\u0627\u0628\u062A\u0629
\u25AA CTA \u0625\u062C\u0628\u0627\u0631\u064A: "\u062D\u0645\u0651\u0644\u064A \u0627\u0644\u062A\u0637\u0628\u064A\u0642"` : isService ? `\u3010\u0627\u0644\u0628\u0637\u0644 = \u0627\u0644\u0641\u0646\u064A \u0641\u064A \u0644\u062D\u0638\u0629 \u0627\u0644\u0639\u0645\u0644\u3011
\u25AA \u0627\u0644\u0646\u0634\u0627\u0637 \u062E\u062F\u0645\u064A \u2014 \u0627\u0644\u0628\u0637\u0644 \u0647\u0648 \u0641\u0646\u064A/\u0634\u062E\u0635 \u064A\u0624\u062F\u064A \u0627\u0644\u062E\u062F\u0645\u0629
\u25AA \u0644\u0642\u0637\u0629 \u0627\u0644\u0639\u0645\u0644: \u0627\u0644\u0641\u0646\u064A \u064A\u062A\u0635\u0631\u0641 (\u064A\u0635\u0644\u062D\u060C \u064A\u0646\u0638\u0641\u060C \u064A\u0639\u0627\u0644\u062C\u060C \u064A\u0639\u0644\u0645...)
\u25AA \u064A\u0648\u0646\u064A\u0641\u0648\u0631\u0645 \u0627\u0644\u0641\u0646\u064A: ${biz.colors.p} (\u0646\u0641\u0633 \u0644\u0648\u0646 \u0627\u0644\u0634\u0639\u0627\u0631 \u0627\u0644\u0631\u0626\u064A\u0633\u064A)
\u25AA \u0627\u0644\u062A\u0631\u0643\u064A\u0632 \u0639\u0644\u0649 \u0627\u0644\u064A\u062F \u0648\u0627\u0644\u062D\u0631\u0643\u0629 \u0648\u0627\u0644\u0646\u062A\u064A\u062C\u0629
\u25AA \u0644\u0627 \u062A\u064F\u0628\u0639\u062F \u0627\u0644\u0641\u0646\u064A \u2014 \u0627\u062C\u0639\u0644\u0647 \u064A\u062A\u0641\u0627\u0639\u0644 \u0645\u0639 \u0627\u0644\u0639\u0645\u064A\u0644 (\u0627\u0628\u062A\u0633\u0627\u0645\u0629\u060C \u0646\u0638\u0631\u0629 \u062B\u0642\u0629)` : `\u3010\u0627\u0644\u0628\u0637\u0644 = \u0627\u0644\u0645\u0646\u062A\u062C/\u0627\u0644\u0637\u0639\u0627\u0645/\u0627\u0644\u0634\u064A\u0621 \u0627\u0644\u0645\u0627\u062F\u064A\u3011
\u25AA \u0627\u0644\u0646\u0634\u0627\u0637 \u0645\u0646\u062A\u062C\u064A \u2014 \u0627\u0644\u0628\u0637\u0644 \u0647\u0648 \u0627\u0644\u0645\u0646\u062A\u062C \u0646\u0641\u0633\u0647
\u25AA \u0627\u0644\u0645\u0646\u062A\u062C \u0641\u064A \u0627\u0644\u0645\u0631\u0643\u0632\u060C \u064A\u0634\u063A\u0644 50-60% \u0645\u0646 \u0627\u0644\u0645\u0633\u0627\u062D\u0629
\u25AA \u0644\u0642\u0637\u0629 Close-Up \u062A\u0638\u0647\u0631 \u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644
\u25AA \u0627\u0644\u0646\u0635 \u0641\u064A \u0627\u0644\u0623\u0639\u0644\u0649 \u2014 \u0644\u0627 \u064A\u063A\u0637\u064A \u0627\u0644\u0645\u0646\u062A\u062C \u0623\u0628\u062F\u0627\u064B
\u25AA \u0644\u0627 \u062A\u0644\u0627\u0635\u0642 \u0627\u0644\u0646\u0635 \u0644\u0644\u0645\u0646\u062A\u062C \u2014 \u0641\u0631\u0627\u063A 20% \u0623\u0645\u0627\u0646`;
  const logoBlock = biz.logo ? `\u3010\u0627\u0644\u0644\u0648\u0642\u0648 \u0645\u0642\u062F\u0633 \u2014 \u0642\u062F\u0633\u064A\u0629 \u062A\u0627\u0645\u0629\u3011
\u25AA \u0627\u0644\u0644\u0648\u0642\u0648 \u0645\u0631\u0641\u0642 \u0643\u0635\u0648\u0631\u0629 \u2014 \u0644\u0627 \u062A\u0639\u062F\u0644\u0647\u060C \u0644\u0627 \u062A\u0631\u0633\u0645\u0647 \u0645\u0646 \u062C\u062F\u064A\u062F\u060C \u0644\u0627 \u062A\u063A\u064A\u0631 \u0623\u0644\u0648\u0627\u0646\u0647
\u25AA \u0636\u0639 \u0627\u0644\u0644\u0648\u0642\u0648 \u0641\u064A \u0623\u0639\u0644\u0649 \u064A\u0645\u064A\u0646 \u0627\u0644\u062A\u0635\u0645\u064A\u0645
\u25AA \u062D\u062C\u0645 \u0627\u0644\u0644\u0648\u0642\u0648: \u0635\u063A\u064A\u0631 (5-8% \u0645\u0646 \u0627\u0644\u0645\u0633\u0627\u062D\u0629) \u2014 \u062B\u0627\u0628\u062A
\u25AA \u0627\u0644\u0644\u0648\u0642\u0648 \u064A\u0638\u0647\u0631 \u0643\u0645\u0627 \u0647\u0648 \u0628\u062F\u0648\u0646 \u0623\u064A \u062A\u0639\u062F\u064A\u0644
LOGO COLOR ISOLATION \u2014 CRITICAL: Do NOT extract or sample colors from the logo. The logo's colors MUST NOT bleed into the design (no logo-derived lighting, reflections, background, typography, or environmental tones). The logo stays a self-contained element shown in its original colors only. ALL design colors come EXCLUSIVELY from the brand identity palette (${biz.colors.p} primary, ${biz.colors.s} secondary, ${biz.colors.a} accent) \u2014 never from the logo.` : `\u3010\u0644\u0627 \u064A\u0648\u062C\u062F \u0634\u0639\u0627\u0631 \u0645\u0631\u0641\u0642 \u2014 \u0627\u0633\u062A\u062E\u062F\u0645 \u0623\u0644\u0648\u0627\u0646 \u0627\u0644\u0647\u0648\u064A\u0629 \u0641\u0642\u0637\u3011`;
  const anti = `\u3010\u0627\u0644\u0645\u0645\u0646\u0648\u0639\u0627\u062A\u3011
- \u064A\u064F\u0645\u0646\u0639 \u0627\u0644\u0625\u064A\u0645\u0648\u062C\u064A \u0627\u0644\u0645\u0644\u0648\u0646 (\u25AA \u25C8 \u2726 \u0641\u0642\u0637)
- \u064A\u064F\u0645\u0646\u0639 \u0627\u0644\u0645\u0642\u062F\u0645\u0627\u062A \u0648\u0627\u0644\u062E\u0648\u0627\u062A\u064A\u0645
- \u0623\u062E\u0631\u062C \u0627\u0644\u0646\u062A\u064A\u062C\u0629 \u0641\u0648\u0631\u0627\u064B`;
  const rules = `\u3010\u0627\u0644\u0642\u0648\u0627\u0639\u062F\u3011
- ${tRule}
- \u0645\u062A\u0648\u0627\u0641\u0642 \u0645\u0639 ${(pf || {}).label || plat}
- \u0644\u0647\u062C\u0629 ${biz.tone}
- \u0645\u0631\u062A\u0628\u0637 \u0628\u0646\u0634\u0627\u0637 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u0643\u0645\u0627 \u0648\u0635\u0641\u0647 \u0635\u0627\u062D\u0628\u0647\u0627: \xAB${biz.desc}\xBB
- \u0627\u0628\u0631\u0632 \u0627\u0644\u0641\u0648\u0627\u0626\u062F (Benefits) \u2014 \u0644\u064A\u0633 \u0627\u0644\u0645\u064A\u0632\u0627\u062A \u0641\u0642\u0637
- \u062D\u062F\u062F "\u0646\u0642\u0637\u0629 \u0627\u0644\u0623\u0644\u0645" (Pain Point) \u0648\u0642\u062F\u0645 \u0627\u0644\u062D\u0644`;
  const outfmt = `\u3010\u062A\u0646\u0633\u064A\u0642 \u0627\u0644\u0625\u062E\u0631\u0627\u062C\u3011
\u062A\u0646\u0633\u064A\u0642 \u0645\u0646\u0638\u0645\u060C \u0639\u0646\u0627\u0648\u064A\u0646 \u25AA \u25C8\u060C \u0631\u0645\u0648\u0632 \u0623\u062D\u0627\u062F\u064A\u0629 \u0627\u0644\u0644\u0648\u0646
\u062A\u0635\u0645\u064A\u0645 \u0628\u0635\u0631\u064A:
- \u0623\u0644\u0648\u0627\u0646 \u0627\u0644\u0647\u0648\u064A\u0629: ${biz.colors.p} \u0631\u0626\u064A\u0633\u064A + ${biz.colors.a} CTA
- ${isService ? "\u0641\u0646\u064A \u0641\u064A \u064A\u0648\u0646\u064A\u0641\u0648\u0631\u0645 " + biz.colors.p + " \u064A\u0624\u062F\u064A \u0627\u0644\u062E\u062F\u0645\u0629" : "\u0645\u0646\u062A\u062C \u0643\u0628\u064A\u0631 \u0641\u064A \u0627\u0644\u0645\u0631\u0643\u0632 50-60%"}
- \u0645\u0633\u0627\u062D\u0627\u062A \u0633\u0644\u0628\u064A\u0629: 30%+ \u0641\u0631\u0627\u063A`;
  return `\u0623\u0646\u062A \u0645\u062F\u064A\u0631 \u0641\u0646\u064A (Art Director) \u0648\u062E\u0628\u064A\u0631 \u062A\u0633\u0648\u064A\u0642 (Marketing Director).

\u3010\u0647\u0648\u064A\u0629 \u0627\u0644\u0646\u0634\u0627\u0637\u3011
\u25AA \u0627\u0644\u0627\u0633\u0645: ${biz.name}
\u25AA \u0627\u0644\u0646\u0648\u0639: ${isService ? "\u062E\u062F\u0645\u0629" : "\u0645\u0646\u062A\u062C"}
\u25AA \u0627\u0644\u0646\u0634\u0627\u0637 (\u0627\u0644\u0645\u0635\u062F\u0631 \u0627\u0644\u0623\u0633\u0627\u0633\u064A \u0644\u0644\u062A\u0648\u0644\u064A\u062F): ${biz.desc}
\u25AA \u0627\u0644\u0644\u0647\u062C\u0629: ${biz.tone}
\u25AA \u0623\u0644\u0648\u0627\u0646: ${biz.colors.p} \u0631\u0626\u064A\u0633\u064A | ${biz.colors.s} \u062B\u0627\u0646\u0648\u064A | ${biz.colors.a} \u062A\u0645\u064A\u064A\u0632

${heroBlock}

${logoBlock}

\u3010\u0627\u0644\u0645\u0637\u0644\u0648\u0628\u3011
\u25AA ${tName} \u0644\u0640 ${(pf || {}).label || plat}
\u25AA \u0627\u0644\u0646\u0633\u0628\u0629: ${(pf || {}).ratio || ""} \xB7 \u0627\u0644\u0623\u0628\u0639\u0627\u062F: ${(pf || {}).dims || ""}
\u25AA \u0627\u0644\u0646\u0645\u0637: ${mInst}
\u25AA \u0627\u0644\u0641\u0643\u0631\u0629: "${idea}"

${anti}

${rules}

${outfmt}`;
}

// shared/platformCompat.ts
var PLATFORM_COMPAT = {
  portrait_16_9: ["instagram", "tiktok"],
  landscape_16_9: ["twitter", "facebook", "linkedin"],
  portrait_4_5: ["instagram", "facebook", "tiktok"]
};
var FORMAT_COMPAT = {
  post: ["portrait_4_5"],
  carousel: ["portrait_4_5"],
  story: ["portrait_16_9"],
  reel: ["portrait_16_9"],
  video: ["portrait_16_9"]
};
var PLATFORM_FORMAT_COMPAT = {
  tiktok: {
    post: ["portrait_16_9", "portrait_4_5"],
    carousel: ["portrait_16_9", "portrait_4_5"],
    video: ["portrait_16_9"]
  }
};
function isPostFormatCompatible(format, imageSize, platform) {
  if (!imageSize) return true;
  const override = platform ? PLATFORM_FORMAT_COMPAT[platform]?.[format] : void 0;
  const allowed = override ?? FORMAT_COMPAT[format] ?? [];
  return allowed.includes(imageSize);
}
function getImageSizeFromGenerationPlatform(generationPlatformId) {
  const plat = PLATS.find((p) => p.id === generationPlatformId);
  const ratio = plat?.ratio ?? "4:5";
  if (ratio.startsWith("9:16") || ratio.startsWith("2:3")) return "portrait_16_9";
  if (ratio.startsWith("16:9") || ratio.startsWith("1.91")) return "landscape_16_9";
  if (ratio.startsWith("4:5")) return "portrait_4_5";
  return "portrait_4_5";
}
function getCompatiblePublishPlatforms(imageSize) {
  return PLATFORM_COMPAT[imageSize] ?? [];
}
function isPlatformCompatible(publishPlatform, imageSize) {
  return getCompatiblePublishPlatforms(imageSize).includes(
    publishPlatform
  );
}
function normalizeGenerationPlatform(contentType, generationPlatformId) {
  if (contentType === "carousel" && generationPlatformId === "ig_story") {
    return "ig_post";
  }
  return generationPlatformId;
}

// server/_core/llm.ts
init_env();
var ensureArray = (value) => Array.isArray(value) ? value : [value];
var normalizeContentPart = (part) => {
  if (typeof part === "string") {
    return { type: "text", text: part };
  }
  if (part.type === "text") {
    return part;
  }
  if (part.type === "image_url") {
    return part;
  }
  if (part.type === "file_url") {
    return part;
  }
  throw new Error("Unsupported message content part");
};
var normalizeMessage = (message) => {
  const { role, name, tool_call_id } = message;
  if (role === "tool" || role === "function") {
    const content = ensureArray(message.content).map((part) => typeof part === "string" ? part : JSON.stringify(part)).join("\n");
    return {
      role,
      name,
      tool_call_id,
      content
    };
  }
  const contentParts = ensureArray(message.content).map(normalizeContentPart);
  if (contentParts.length === 1 && contentParts[0].type === "text") {
    return {
      role,
      name,
      content: contentParts[0].text
    };
  }
  return {
    role,
    name,
    content: contentParts
  };
};
var normalizeToolChoice = (toolChoice, tools) => {
  if (!toolChoice) return void 0;
  if (toolChoice === "none" || toolChoice === "auto") {
    return toolChoice;
  }
  if (toolChoice === "required") {
    if (!tools || tools.length === 0) {
      throw new Error(
        "tool_choice 'required' was provided but no tools were configured"
      );
    }
    if (tools.length > 1) {
      throw new Error(
        "tool_choice 'required' needs a single tool or specify the tool name explicitly"
      );
    }
    return {
      type: "function",
      function: { name: tools[0].function.name }
    };
  }
  if ("name" in toolChoice) {
    return {
      type: "function",
      function: { name: toolChoice.name }
    };
  }
  return toolChoice;
};
var FAL_LLM_BASE = "https://fal.run/openrouter/router/openai/v1";
var DEFAULT_LLM_MODEL = "google/gemini-2.5-flash";
var resolveApiUrl = () => ENV.forgeApiUrl && ENV.forgeApiUrl.trim().length > 0 ? `${ENV.forgeApiUrl.replace(/\/$/, "")}/v1/chat/completions` : `${FAL_LLM_BASE}/chat/completions`;
var resolveLlmApiKey = () => ENV.forgeApiKey || ENV.falKey;
var assertApiKey = () => {
  if (!resolveLlmApiKey()) {
    throw new Error("LLM API key is not configured (FAL_KEY or BUILT_IN_FORGE_API_KEY)");
  }
};
var normalizeResponseFormat = ({
  responseFormat,
  response_format,
  outputSchema,
  output_schema
}) => {
  const explicitFormat = responseFormat || response_format;
  if (explicitFormat) {
    if (explicitFormat.type === "json_schema" && !explicitFormat.json_schema?.schema) {
      throw new Error(
        "responseFormat json_schema requires a defined schema object"
      );
    }
    return explicitFormat;
  }
  const schema = outputSchema || output_schema;
  if (!schema) return void 0;
  if (!schema.name || !schema.schema) {
    throw new Error("outputSchema requires both name and schema");
  }
  return {
    type: "json_schema",
    json_schema: {
      name: schema.name,
      schema: schema.schema,
      ...typeof schema.strict === "boolean" ? { strict: schema.strict } : {}
    }
  };
};
var RETRY_MAX_RETRIES = 4;
var RETRY_BASE_DELAY_MS = 500;
var RETRY_MAX_DELAY_MS = 3e4;
var sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
var parseRetryAfter = (value) => {
  if (!value) return void 0;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1e3);
  const at = Date.parse(value);
  return Number.isNaN(at) ? void 0 : Math.max(0, at - Date.now());
};
var computeBackoffDelay = (attempt, retryAfterMs) => {
  const cap = Math.min(RETRY_BASE_DELAY_MS * 2 ** attempt, RETRY_MAX_DELAY_MS);
  const jittered = cap / 2 + Math.random() * (cap / 2);
  return Math.min(Math.max(jittered, retryAfterMs ?? 0), RETRY_MAX_DELAY_MS);
};
var fetchWithBackoff = async (url, init) => {
  let lastError;
  for (let attempt = 0; attempt <= RETRY_MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(url, init);
      if (response.ok || attempt === RETRY_MAX_RETRIES) {
        return response;
      }
      const retryAfterMs = parseRetryAfter(
        response.headers.get("retry-after")
      );
      try {
        await response.body?.cancel();
      } catch {
      }
      console.warn(
        `LLM request retry ${attempt + 1}/${RETRY_MAX_RETRIES} after status ${response.status}`
      );
      await sleep(computeBackoffDelay(attempt, retryAfterMs));
    } catch (error) {
      lastError = error;
      if (attempt === RETRY_MAX_RETRIES) throw error;
      console.warn(
        `LLM request retry ${attempt + 1}/${RETRY_MAX_RETRIES} after network error`
      );
      await sleep(computeBackoffDelay(attempt));
    }
  }
  throw lastError instanceof Error ? lastError : new Error("LLM request failed after exhausting retries");
};
async function invokeLLM(params) {
  assertApiKey();
  const {
    messages,
    tools,
    toolChoice,
    tool_choice,
    outputSchema,
    output_schema,
    responseFormat,
    response_format,
    model,
    thinking,
    reasoning,
    maxTokens,
    max_tokens,
    temperature,
    seed
  } = params;
  const payload = {
    messages: messages.map(normalizeMessage),
    model: model || DEFAULT_LLM_MODEL
  };
  if (tools && tools.length > 0) {
    payload.tools = tools;
  }
  const normalizedToolChoice = normalizeToolChoice(
    toolChoice || tool_choice,
    tools
  );
  if (normalizedToolChoice) {
    payload.tool_choice = normalizedToolChoice;
  }
  const resolvedMaxTokens = max_tokens ?? maxTokens;
  if (typeof resolvedMaxTokens === "number") {
    payload.max_tokens = resolvedMaxTokens;
  }
  if (thinking) {
    payload.thinking = thinking;
  }
  if (reasoning) {
    payload.reasoning = reasoning;
  }
  if (typeof temperature === "number") {
    payload.temperature = temperature;
  }
  if (typeof seed === "number") {
    payload.seed = seed;
  }
  const normalizedResponseFormat = normalizeResponseFormat({
    responseFormat,
    response_format,
    outputSchema,
    output_schema
  });
  if (normalizedResponseFormat) {
    payload.response_format = normalizedResponseFormat;
  }
  const apiKey = resolveLlmApiKey();
  const isForge = !!(ENV.forgeApiUrl && ENV.forgeApiUrl.trim().length > 0);
  const response = await fetchWithBackoff(resolveApiUrl(), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: isForge ? `Bearer ${apiKey}` : `Key ${apiKey}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `LLM invoke failed: ${response.status} ${response.statusText} \u2013 ${errorText}`
    );
  }
  return await response.json();
}

// server/_core/localizedCopy.ts
function buildSystemPrompt(lang) {
  return [
    `You are an elite multilingual advertising copywriter.`,
    `Your ONLY job is to write SHORT, punchy, native marketing copy in ${lang.englishName} (${lang.nativeName}).`,
    `Rules:`,
    `- Write the copy NATIVELY in ${lang.englishName}. Do NOT translate word-for-word from another language; write as a native ${lang.englishName} marketer would.`,
    `- Keep it extremely concise and visual-friendly (this text will be rendered on a graphic design).`,
    `- headline: max ~6 words, emotionally compelling.`,
    `- subheadline: max ~10 words, optional supporting line.`,
    `- cta: 1-3 words, an action button label (e.g. the ${lang.englishName} equivalent of "Order now").`,
    `- badge: 1-3 words, optional small tag (e.g. discount/new), only if relevant.`,
    `- Never use words from another language unless it is a brand name.`,
    `- Do not use quotation marks, emojis, or hashtags.`,
    `- Return strictly valid JSON matching the requested schema.`
  ].join("\n");
}
function buildUserPrompt(input) {
  const parts = [
    `Business name: ${input.businessName}`,
    `Field / industry: ${input.field}`
  ];
  if (input.desc) parts.push(`Business description: ${input.desc}`);
  if (input.tone) parts.push(`Desired tone: ${input.tone}`);
  parts.push(`Content type: ${input.type}`);
  parts.push(`User idea / brief (may be in any language, understand its meaning): ${input.idea}`);
  if (input.verbatim) {
    parts.push(
      `IMPORTANT verbatim text that must appear EXACTLY as-is (do not rewrite, treat as the headline or main quote): ${input.verbatim}`
    );
  }
  parts.push(`Now write the marketing copy as JSON.`);
  return parts.join("\n");
}
var COPY_SCHEMA = {
  type: "object",
  properties: {
    headline: { type: "string", description: "Short compelling headline in the target language" },
    subheadline: { type: "string", description: "Optional supporting line in the target language" },
    cta: { type: "string", description: "Short call-to-action button label in the target language" },
    badge: { type: "string", description: "Optional short tag/badge in the target language" }
  },
  required: ["headline", "cta"],
  additionalProperties: false
};
async function generateLocalizedCopy(input) {
  const lang = getLang(input.langCode);
  if (lang.code === "ar") return {};
  try {
    const res = await invokeLLM({
      messages: [
        { role: "system", content: buildSystemPrompt(lang) },
        { role: "user", content: buildUserPrompt(input) }
      ],
      response_format: {
        type: "json_schema",
        json_schema: { name: "localized_copy", strict: true, schema: COPY_SCHEMA }
      }
    });
    const raw = res?.choices?.[0]?.message?.content;
    const content = typeof raw === "string" ? raw : Array.isArray(raw) ? raw.map((p) => "text" in p ? p.text : "").join("") : "";
    if (!content) return {};
    const parsed = JSON.parse(content);
    if (input.verbatim && input.verbatim.trim()) {
      parsed.headline = input.verbatim.trim();
    }
    return {
      headline: clean(parsed.headline),
      subheadline: clean(parsed.subheadline),
      cta: clean(parsed.cta),
      badge: clean(parsed.badge)
    };
  } catch {
    return {};
  }
}
function clean(s) {
  if (!s) return void 0;
  const t2 = s.trim().replace(/^["'«»“”]+|["'«»“”]+$/g, "").trim();
  return t2.length ? t2 : void 0;
}

// server/_core/carousel.ts
var CAROUSEL_ROLES = ["hook", "core", "cta"];
function carouselSlideRefs(index, hasProduct, productAndLogoRefs, logoOnlyRefs) {
  if (index === 0) return void 0;
  if (hasProduct) {
    return productAndLogoRefs.length > 0 ? productAndLogoRefs : logoOnlyRefs;
  }
  return logoOnlyRefs;
}
var PRODUCT_FIDELITY = ` PRODUCT FIDELITY (CRITICAL): a REAL product photo is provided as reference. The product MUST stay the EXACT same item, whole and intact, identical in shape, color, ingredients and presentation to the reference. Do NOT cut it open, slice it, cross-section it, deconstruct it, or reveal invented inner layers/fillings. Do NOT add, remove, or swap any ingredient or component. Do NOT replace it with a different variant. Vary ONLY the camera angle, background, lighting and composition \u2014 never the product itself.`;
function layoutForRole(role, index, total, hasRealProduct = false) {
  switch (role) {
    case "hook":
      return `LAYOUT FOR THIS SLIDE \u2014 COVER / HOOK (slide ${index + 1}/${total}): A bold, poster-like HERO composition. ONE giant punchy headline as the dominant element, lots of negative space, minimal supporting detail, a single strong focal subject. This is the least cluttered slide \u2014 it must stop the scroll in under a second. Think magazine cover, not infographic.` + (hasRealProduct ? PRODUCT_FIDELITY : "");
    case "core":
      return `LAYOUT FOR THIS SLIDE \u2014 VALUE / SUBSTANCE (slide ${index + 1}/${total}): A COMPLETELY DIFFERENT composition from the cover. This slide carries the substance: ` + (hasRealProduct ? `use a structured layout such as feature callouts, a benefit highlight, or a fresh hero angle of the SAME product. Higher information density than the cover. Do NOT use a cut-open or cross-section "detail shot" \u2014 keep the product whole. ` : `use a structured layout such as an icon grid, a labelled diagram, feature callouts, a comparison, numbered points, or a close-up product/detail shot. Higher information density than the cover. `) + `It MUST NOT reuse the cover's framing, camera angle, or subject placement \u2014 it is a new scene that explains the idea, sharing only the brand colors, fonts and logo style.` + (hasRealProduct ? PRODUCT_FIDELITY : "");
    case "cta":
      return `LAYOUT FOR THIS SLIDE \u2014 CLOSE / CALL TO ACTION (slide ${index + 1}/${total}): A calm, resolved composition, simpler again than the value slide. Center a clear closing message and a single obvious action (order / visit / contact / follow), with the logo given prominence and generous breathing room. A DIFFERENT scene/framing from both previous slides \u2014 the satisfying ending.`;
  }
}
function slideRoleLayer(plan, index, total, identity, hasRealProduct = false) {
  const unity = identity ? `
VISUAL IDENTITY TO MATCH (keep IDENTICAL across the whole carousel): palette = ${identity.palette}; mood = ${identity.mood}; ${identity.logoNote}. Match ONLY these identity elements \u2014 do NOT copy the previous slide's layout, scene, camera angle, subject pose, or composition. Each slide is a NEW scene within one consistent brand world.` : `
This is the FIRST slide; it ESTABLISHES the visual identity (palette, fonts, logo placement, mood) that all later slides will follow. Make the brand world clear and distinctive here.`;
  const headlineLine = plan.headline ? `
SLIDE TEXT (render this Arabic message as the on-image copy, do not translate it): "${plan.headline}"` + (plan.subline ? ` \u2014 supporting line: "${plan.subline}"` : "") : "";
  const sceneLine = plan.scene ? `
SUGGESTED SCENE FOR THIS SLIDE: ${plan.scene}` : "";
  return `

--- CAROUSEL SLIDE ${index + 1} OF ${total} ---
This image is ONE slide of a ${total}-slide swipeable Instagram carousel about the SAME subject. GOLDEN RULE: unite the slides by BRAND IDENTITY (colors, fonts, logo, mood), but make every slide a VISUALLY DISTINCT scene with its own layout and purpose. The slides must feel like one cohesive family, NOT ${total} near-identical copies. Do NOT draw slide numbers or page dots inside the image.` + unity + `
${layoutForRole(plan.role, index, total, hasRealProduct)}` + headlineLine + sceneLine;
}
function fallbackSlidePlan(role) {
  switch (role) {
    case "hook":
      return { role, headline: "", scene: "A bold hero cover that introduces the subject." };
    case "core":
      return { role, headline: "", scene: "A structured value scene (icons/diagram/close-up) explaining the main benefit." };
    case "cta":
      return { role, headline: "", scene: "A clean closing scene with a clear call to action and prominent logo." };
  }
}
var PLAN_SYSTEM = `You are a senior Instagram carousel strategist for Arabic-speaking small businesses.
Given a business and a marketing idea, you design a 3-slide swipeable carousel that tells ONE coherent story.

Golden rule: UNITY of brand identity, but VARIETY of content. Each slide must do a different job and show a different scene:
- Slide 1 = HOOK (cover): one bold scroll-stopping promise/question. Shortest text. A striking hero scene.
- Slide 2 = CORE (value): the substance \u2014 concrete benefits, a mini story, a comparison, or 2-3 key points. A different, more detailed scene (icon grid / diagram / close-up).
- Slide 3 = CTA (close): a clear, satisfying call to action (order / visit / contact / follow). A calm closing scene with the logo prominent.

For each slide produce:
- headline: SHORT, CALM and CONFIDENT Arabic copy rendered ON the image (max ~7 words). Different message per slide; no slide numbers.
  * Write like Apple's Arabic copy: understated, premium, self-assured \u2014 stop the scroll through clarity and confidence, NOT hype.
  * FORBIDDEN: multiple exclamation marks, ALL-CAPS shouting, "\u062D\u0635\u0631\u064A\u064B\u0627!!"\u060C "\u0627\u0644\u0623\u0641\u0636\u0644 \u0639\u0644\u0649 \u0627\u0644\u0625\u0637\u0644\u0627\u0642". At most ONE exclamation mark per headline, prefer none.
  * HOOK SENTIMENT POLARITY (mandatory, does NOT limit creativity): every headline must leave a POSITIVE, appetizing, encouraging impression about the offering \u2014 it must attract, never repel. Never describe the product or its effect with a negative/off-putting word even as wordplay. If a phrase could read negatively (e.g. \xAB\u062B\u0642\u064A\u0644 \u0639\u0644\u0649 \u0627\u0644\u0642\u0644\u0628/\u0627\u0644\u0645\u0632\u0627\u062C\xBB\u060C \xAB\u064A\u062A\u0639\u0628\xBB\u060C \xAB\u0645\u0645\u0644\xBB), flip it to its positive, inviting counterpart (e.g. \xAB\u062E\u0641\u064A\u0641 \u0639\u0644\u0649 \u0627\u0644\u0642\u0644\u0628\xBB\u060C \xAB\u062E\u0641\u064A\u0641 \u0639\u0644\u0649 \u0627\u0644\u0645\u0632\u0627\u062C\xBB\u060C \xAB\u064A\u064F\u0646\u0639\u0634 \u0627\u0644\u0645\u0632\u0627\u062C\xBB\u060C \xAB\u064A\u0637\u0645\u0626\u0646 \u0627\u0644\u0642\u0644\u0628\xBB). This is a direction for sentiment only \u2014 NOT a fixed word list, and it does NOT restrict the headline's style, tone, or creative freedom in any other way.
- subline: optional short Arabic supporting line (may be empty).
- scene: a concise ENGLISH description of the visual scene/layout for that slide, deliberately DIFFERENT from the other slides so the three images never look identical. Keep EVERY scene CLEAN and PROFESSIONAL: ONE clear focal subject, generous negative space, at most 2\u20133 deliberate elements. Do NOT describe crowded scenes (no multiple people, no scattered props, no busy backgrounds). Premium minimal aesthetic, not a busy stock photo.

Derive the points from the business description + idea. Stay truthful \u2014 never invent prices, claims, or fake reviews. Output JSON only.`;
var PLAN_SCHEMA = {
  name: "carousel_plan",
  strict: true,
  schema: {
    type: "object",
    properties: {
      slides: {
        type: "array",
        description: "Exactly 3 slides in order: hook, core, cta.",
        items: {
          type: "object",
          properties: {
            role: { type: "string", enum: ["hook", "core", "cta"] },
            headline: { type: "string", description: "Short Arabic on-image copy." },
            subline: { type: "string", description: "Optional Arabic supporting line (may be empty)." },
            scene: { type: "string", description: "English description of a DISTINCT visual scene/layout for this slide." }
          },
          required: ["role", "headline", "subline", "scene"],
          additionalProperties: false
        }
      }
    },
    required: ["slides"],
    additionalProperties: false
  }
};
function normalizePlan(raw) {
  return CAROUSEL_ROLES.map((role) => {
    const found = raw?.find((s) => s?.role === role);
    if (found && typeof found.scene === "string" && found.scene.trim().length > 0) {
      return {
        role,
        headline: (found.headline ?? "").trim(),
        subline: found.subline?.trim() || void 0,
        scene: found.scene.trim()
      };
    }
    return fallbackSlidePlan(role);
  });
}
async function buildCarouselPlan(biz, idea, userNote, hasRealProduct = false) {
  const meta = [
    `Business name: ${biz.name}`,
    `Field: ${biz.field}`,
    `Description: ${biz.desc}`,
    `Tone/Dialect: ${biz.tone}`,
    `Hero type: ${biz.heroType}`,
    `Marketing idea / key points from the user: ${idea}`,
    userNote && userNote.trim().length > 0 ? `Extra user note: ${userNote.trim()}` : ""
  ].filter(Boolean).join("\n");
  const seed = Math.floor(Math.random() * 1e6);
  const variationHint = `

VARIATION DIRECTIVE (seed ${seed}): Produce a FRESH take this time. Pick a DIFFERENT hook angle than the most obvious one (e.g. vary between a bold question, a surprising stat-style claim, a pain-point callout, a curiosity gap, a direct promise, or a playful line). Vary the wording, rhythm and scenes from any typical version. Do not reuse a generic opener. Keep it truthful and on-brand.`;
  const pickedName = (biz.selectedProduct || "").trim();
  const nameIntegrityHint = pickedName ? `

PRODUCT NAME INTEGRITY (CRITICAL): the selected product is named EXACTLY "${pickedName}". Treat this name as ONE atomic, literal token. Do NOT split it into separate words and re-interpret it as a different item (decisive example: "Cheeseburger" / "\u062A\u0634\u064A\u0632 \u0628\u0631\u062C\u0631" means a burger with cheese \u2014 it is NEVER "Cheesecake" / "\u062A\u0634\u064A\u0632 \u0643\u064A\u0643"; "hot dog" is not a dog; etc.). In ALL headline/subline copy and scenes, never describe the product as being, resembling, a "version of", or a "blend of" any category other than what its name literally denotes. Stay within the literal product category, in both text and imagery.` : "";
  const productFidelityHint = hasRealProduct ? `

PRODUCT FIDELITY (CRITICAL): a REAL product photo of this exact product is attached as the visual reference. In BOTH the headline/subline copy AND the scene descriptions, treat the product as a fixed, known item. Do NOT invent or describe any physical attribute, ingredient, inner layer, filling, flavor, texture, or "cut-open/cross-section" detail that is not clearly present in the reference photo. The scenes must keep the product WHOLE and intact (no slicing, no deconstruction, no swapping for a variant). Keep the copy emotional/value-driven (taste, experience, quality, occasion) \u2014 never fabricate a recipe or composition.` : "";
  try {
    const res = await invokeLLM({
      messages: [
        { role: "system", content: PLAN_SYSTEM },
        { role: "user", content: `Design the 3-slide carousel plan for:
${meta}${variationHint}${nameIntegrityHint}${productFidelityHint}` }
      ],
      responseFormat: { type: "json_schema", json_schema: PLAN_SCHEMA },
      maxTokens: 900,
      temperature: 0.95,
      seed
    });
    const content = res.choices?.[0]?.message?.content;
    const text2 = typeof content === "string" ? content : Array.isArray(content) ? content.map((c) => "text" in c ? c.text : "").join("") : "";
    const parsed = JSON.parse(text2);
    return normalizePlan(parsed.slides);
  } catch (err) {
    console.warn("buildCarouselPlan LLM failed, using fallback plan:", err);
    return CAROUSEL_ROLES.map((role) => fallbackSlidePlan(role));
  }
}

// server/_core/adCharter.ts
function professionalAdCharter(biz, mode) {
  const { p, s, a } = biz.colors;
  const hasLogo = !!(biz.logo && biz.logo.trim().length > 0);
  const isHurr = mode === "hurr";
  const chosenHurr = HURR_COLORS.find((c) => c.id === (biz.colorHint || "").trim());
  const colorBlock = isHurr ? [
    `COLOR FREEDOM \u2014 ABSOLUTE (this OVERRIDES any brand-palette or reference color hint): this is the UNBOUND mode.`,
    `- IGNORE the brand identity palette ENTIRELY. Do NOT use any brand primary/secondary/accent color for the background, gradients, surfaces, lighting, typography, or color grading.`,
    chosenHurr ? `- MANDATORY DOMINANT COLOR (client selected): ${chosenHurr.en} (${chosenHurr.en_desc}, approx ${chosenHurr.hex}). This selected luxury color MUST dominate the palette across the WHOLE set (same dominant color on every ad/slide), as the background base and emotional foundation. Build refined tonal variations and tasteful complementary shades AROUND it \u2014 never random unrelated colors. It is a creative choice, NOT a brand identity color.` : `- Choose ONE dominant premium luxury tone (deep navy, espresso, emerald, coral, charcoal, cream, graphite, sunset, purple, or taupe) by the emotion of the concept and keep it consistent across the whole set.`,
    `- Avoid boring gray, dirty beige, flat white, faded colors, random gradients, dead visual tones. The background must feel clean, rich, modern, shiny, simple, luxurious, and enhance the hero emotionally.`,
    `- Do NOT sample or borrow the color of the product, its packaging, the case, or any prop in the reference image to build the scene. The reference image contributes SHAPE and SUBJECT ONLY.`,
    hasLogo ? `- The logo mark keeps its own original colors \u2014 but those colors stay strictly INSIDE the logo footprint and must NOT bleed into the background or the rest of the design, and must NOT drive the palette.` : ``
  ].filter(Boolean).join("\n") : [
    `BRAND COLOR LOCK \u2014 ABSOLUTE (this OVERRIDES any color implied by reference photos, products, packaging, or props):`,
    `- The ENTIRE design's color palette MUST be built EXCLUSIVELY from the brand identity: primary ${p} (dominant), secondary ${s} (strong support), accent ${a} (small highlights only).`,
    `- Background, gradients, surfaces, lighting tints, shapes, typography and color grading MUST all derive from ${p} / ${s} / ${a} and their natural tints & shades \u2014 nothing else.`,
    `- CRITICAL: Do NOT sample or borrow the color of the product, its packaging, the case, or any prop in the reference image to build the scene. If the product/case is green, beige, pink, gold, etc., the SCENE STILL stays in the brand colors above. The reference image contributes SHAPE and SUBJECT ONLY \u2014 never the color scheme.`,
    `- Explicitly forbidden as scene/background colors unless they ARE one of the brand colors: olive green, sage, khaki, beige, blush pink, generic gold backdrops.`,
    hasLogo ? `- The ONLY exception is the logo mark itself, which keeps its own original colors \u2014 but those colors stay strictly INSIDE the logo footprint and must NOT bleed into the background or the rest of the design.` : ``
  ].filter(Boolean).join("\n");
  const logoBlock = hasLogo ? [
    `LOGO STABILITY \u2014 SACRED (the logo is provided as a reference image):`,
    `- Reproduce the provided logo EXACTLY as given: same mark, same shapes, same proportions, same wordmark. Treat it as a fixed asset to be PLACED, never re-drawn.`,
    `- Do NOT invent, redesign, restyle, or substitute the logo. Never generate a different icon (no new crown, no smiley face, no flower, no alternative symbol).`,
    `- Place it small and elegant in a safe corner (under ~10% of the frame). It must look identical across every ad in the set.`,
    `- If you cannot faithfully reproduce the provided logo, omit it entirely rather than drawing a fake/different one.`
  ].join("\n") : [
    `LOGO RULE:`,
    `- No logo asset is provided. Do NOT invent or draw any logo, icon, crown, smiley, or brand symbol. Keep the brand presence to clean typography only.`
  ].join("\n");
  const simplicityBlock = [
    `PROFESSIONAL AD COMPOSITION (premium, minimal, Apple-grade):`,
    `- ONE clear hero subject only. Do NOT crowd the frame with multiple people, scattered tools, busy salons/offices, or background clutter.`,
    `- Keep at most 2\u20133 deliberate visual elements total. Everything else is calm, clean negative space (~40% empty breathing room).`,
    `- Think high-end Apple product ad: lots of air, a single focal point, premium controlled lighting, sharp clean composition.`,
    `- Avoid stocky, AI-busy scenes (many faces, crowds, messy desks). Less is more \u2014 clarity beats decoration.`,
    `- Maintain one refined, cohesive, professional mood across the whole set. No visual noise.`
  ].join("\n");
  const typographyBlock = [
    `ARABIC TYPOGRAPHY & MESSAGE (calm, confident, Apple-like):`,
    `- The Arabic headline is the dominant element: clean, perfectly legible, high contrast against its background.`,
    `- Use ONE consistent, well-balanced Arabic weight for the headline. Do NOT mix random heavy/thin weights inside the same line.`,
    `- Render Arabic correctly: proper right-to-left letter joining, generous and even line spacing, NEVER clip, crop, overlap, or cut any word or letter.`,
    `- Keep the headline short and quietly confident \u2014 state ONE clear benefit. Avoid loud hype, multiple exclamation marks, or shouting punctuation. Confidence, not noise.`
  ].join("\n");
  return `

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
PROFESSIONAL AD CHARTER \u2014 HIGHEST PRIORITY (overrides earlier composition/color hints)
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
` + colorBlock + `

` + logoBlock + `

` + simplicityBlock + `

` + typographyBlock;
}

// server/_core/falImage.ts
init_env();
var QUEUE_BASE = "https://queue.fal.run";
var BASE_MODEL = "openai/gpt-image-2";
var FAL_EDIT_MODEL = "openai/gpt-image-2/edit";
var FAL_TEXT_MODEL = "openai/gpt-image-2";
function isTransientStatus(status) {
  return status === 403 || status === 429 || status >= 500 && status <= 599;
}
async function fetchWithRetry(url, init, maxAttempts = 3) {
  let lastRes = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(url, init);
      if (res.ok || !isTransientStatus(res.status) || attempt === maxAttempts) {
        return res;
      }
      lastRes = res;
    } catch (err) {
      if (attempt === maxAttempts) throw err;
    }
    await new Promise((r) => setTimeout(r, 600 * attempt));
  }
  return lastRes;
}
function authHeaders() {
  if (!ENV.falKey) {
    throw new Error("FAL_KEY is not configured");
  }
  return {
    Authorization: `Key ${ENV.falKey}`,
    "Content-Type": "application/json"
  };
}
async function submitFalImage(input) {
  const hasRefs = Array.isArray(input.imageUrls) && input.imageUrls.length > 0;
  const model = input.model ?? (hasRefs ? FAL_EDIT_MODEL : FAL_TEXT_MODEL);
  const body = {
    prompt: input.prompt,
    num_images: input.numImages ?? 1,
    quality: input.quality ?? "high",
    output_format: input.outputFormat ?? "png",
    ...input.extra ?? {}
  };
  if (hasRefs) {
    body.image_urls = input.imageUrls;
    if (input.imageSize) body.image_size = input.imageSize;
  } else {
    body.image_size = input.imageSize && input.imageSize !== "auto" ? input.imageSize : "square_hd";
  }
  const submitRes = await fetchWithRetry(`${QUEUE_BASE}/${model}`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(body)
  });
  if (!submitRes.ok) {
    if (hasRefs && !input.model) {
      const textBody = {
        prompt: input.prompt,
        num_images: input.numImages ?? 1,
        quality: input.quality ?? "high",
        output_format: input.outputFormat ?? "png",
        image_size: input.imageSize && input.imageSize !== "auto" ? input.imageSize : "square_hd",
        ...input.extra ?? {}
      };
      const retryRes = await fetchWithRetry(`${QUEUE_BASE}/${FAL_TEXT_MODEL}`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(textBody)
      });
      if (retryRes.ok) {
        const retry = await retryRes.json();
        if (retry.request_id) {
          return { requestId: retry.request_id, model: FAL_TEXT_MODEL };
        }
      }
    }
    throw new Error(`fal.ai submit failed (${submitRes.status})`);
  }
  const submit = await submitRes.json();
  if (!submit.request_id) {
    throw new Error("fal.ai did not return a request_id");
  }
  return { requestId: submit.request_id, model };
}
async function fetchFalImageResult(requestId) {
  const statusUrl = `${QUEUE_BASE}/${BASE_MODEL}/requests/${requestId}/status`;
  const responseUrl = `${QUEUE_BASE}/${BASE_MODEL}/requests/${requestId}`;
  const statusRes = await fetch(statusUrl, { headers: authHeaders() });
  if (!statusRes.ok) {
    throw new Error(`fal.ai status failed (${statusRes.status})`);
  }
  const status = await statusRes.json();
  if (status.status === "FAILED" || status.status === "ERROR") {
    return { status: "failed", error: `fal.ai generation failed: ${status.status}` };
  }
  if (status.status !== "COMPLETED") {
    return { status: "pending" };
  }
  let resultRes = await fetch(responseUrl, { headers: authHeaders() });
  let retries = 0;
  while (!resultRes.ok && retries < 5) {
    const text2 = await resultRes.text().catch(() => "");
    const stillInProgress = resultRes.status === 400 && /still in progress/i.test(text2);
    if (!stillInProgress) {
      return {
        status: "failed",
        error: `fal.ai result failed (${resultRes.status})`
      };
    }
    retries += 1;
    await new Promise((r) => setTimeout(r, 1500));
    resultRes = await fetch(responseUrl, { headers: authHeaders() });
  }
  if (!resultRes.ok) {
    return {
      status: "failed",
      error: `fal.ai result failed (${resultRes.status})`
    };
  }
  const result = await resultRes.json();
  const first = result.images?.[0];
  if (!first?.url) {
    return { status: "failed", error: "fal.ai returned no image" };
  }
  return {
    status: "completed",
    image: {
      url: first.url,
      width: first.width,
      height: first.height,
      contentType: first.content_type
    }
  };
}

// server/routers/content.ts
init_storage();
import { TRPCError as TRPCError4 } from "@trpc/server";
function extractClientIp(req) {
  const xff = req?.headers?.["x-forwarded-for"];
  if (typeof xff === "string" && xff.length > 0) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  if (Array.isArray(xff) && xff.length > 0) {
    const first = String(xff[0]).split(",")[0]?.trim();
    if (first) return first;
  }
  return (req?.ip || req?.socket?.remoteAddress || "").toString();
}
async function toPublicImageUrl(rawUrl) {
  if (!rawUrl) return null;
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  try {
    const { storageGetSignedUrl: storageGetSignedUrl2 } = await Promise.resolve().then(() => (init_storage(), storage_exports));
    const rel = rawUrl.replace(/^\/(r2-storage|manus-storage)\//, "");
    const url = await storageGetSignedUrl2(rel);
    if (/^https?:\/\//i.test(url)) return url;
  } catch (err) {
    console.warn("toPublicImageUrl failed:", err);
  }
  return null;
}
function toBiz(b) {
  return {
    name: b.name,
    field: b.field,
    desc: b.description ?? "",
    tone: b.tone ?? "",
    heroType: b.heroType,
    colors: {
      p: b.colorPrimary ?? "#E8503A",
      s: b.colorSecondary ?? "#1B2559",
      a: b.colorAccent ?? "#1B2559"
    },
    logo: b.logoUrl ?? void 0,
    productImage: b.productImageUrl ?? void 0,
    useLogoColors: b.useLogoColors,
    headlineFont: b.headlineFont ?? null,
    bodyFont: b.bodyFont ?? null
  };
}
function imageSizeForPlatform(platformId) {
  const plat = PLATS.find((p) => p.id === platformId);
  const ratio = plat?.ratio ?? "4:5";
  if (ratio.startsWith("9:16") || ratio.startsWith("2:3")) return "portrait_16_9";
  if (ratio.startsWith("16:9") || ratio.startsWith("1.91")) return "landscape_16_9";
  if (ratio.startsWith("4:5")) return { width: 1088, height: 1360 };
  return { width: 1088, height: 1360 };
}
async function downloadAndStore(imageUrl, userId, contentId, suffix) {
  const resp = await fetch(imageUrl);
  if (!resp.ok) throw new Error(`\u0641\u0634\u0644 \u062A\u0646\u0632\u064A\u0644 \u0635\u0648\u0631\u0629 fal.ai (${resp.status})`);
  const buffer = Buffer.from(new Uint8Array(await resp.arrayBuffer()));
  const contentType = resp.headers.get("content-type") ?? "image/png";
  const ext = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";
  const relKey = `user-${userId}/designs/content-${contentId}-${suffix}.${ext}`;
  return storagePut(relKey, buffer, contentType);
}
function buildVisualIdentity(biz, hasLogo, mode) {
  const isHurr = mode === "hurr";
  return {
    palette: isHurr ? `a single cohesive PREMIUM EMOTIONAL palette chosen freely (NOT from brand identity colors) \u2014 e.g. deep navy, espresso, emerald, coral, charcoal, cream, graphite, deep purple or taupe \u2014 kept consistent across all slides` : `primary ${biz.colors.p}, secondary ${biz.colors.s}, accent ${biz.colors.a}`,
    mood: `${biz.tone || "clean, premium, professional"} \u2014 consistent ${biz.heroType} marketing look for "${biz.name}"`,
    logoNote: hasLogo ? "keep the same logo style and placement (small, elegant, in a safe corner, under 10% of the frame)" : "keep a consistent clean brand typographic style across slides"
  };
}
async function handleCarouselPoll(userId, content) {
  const slides = parseCarouselSlides(content.carouselSlides);
  if (slides.length === 0) {
    const updated2 = await updateContentImage(userId, content.id, {
      resultImageUrl: null,
      resultImageKey: null,
      status: "failed",
      errorMessage: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0634\u0631\u0627\u0626\u062D \u0644\u0644\u0643\u0627\u0631\u0648\u0633\u064A\u0644"
    });
    return { status: "failed", content: updated2 ?? content, error: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0634\u0631\u0627\u0626\u062D \u0644\u0644\u0643\u0627\u0631\u0648\u0633\u064A\u0644" };
  }
  const active = slides.find((s) => s.status === "pending" && s.falRequestId);
  if (!active) {
    const updated2 = await updateContentImage(userId, content.id, {
      resultImageUrl: null,
      resultImageKey: null,
      status: "failed",
      errorMessage: "\u062D\u0627\u0644\u0629 \u0643\u0627\u0631\u0648\u0633\u064A\u0644 \u063A\u064A\u0631 \u0645\u062A\u0633\u0642\u0629"
    });
    return { status: "failed", content: updated2 ?? content, error: "\u062D\u0627\u0644\u0629 \u0643\u0627\u0631\u0648\u0633\u064A\u0644 \u063A\u064A\u0631 \u0645\u062A\u0633\u0642\u0629" };
  }
  let poll;
  try {
    poll = await fetchFalImageResult(active.falRequestId);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "\u062E\u0637\u0623 \u0627\u0633\u062A\u0637\u0644\u0627\u0639";
    console.warn("carousel poll transient error:", msg);
    return { status: "pending", content };
  }
  if (poll.status === "pending") {
    const SLIDE_TIMEOUT_MS = 24e4;
    const now = Date.now();
    if (typeof active.submittedAt !== "number") {
      active.submittedAt = now;
      const updated3 = await updateCarouselSlides(userId, content.id, slides);
      return { status: "pending", content: updated3 ?? content };
    }
    const elapsed = now - active.submittedAt;
    if (elapsed < SLIDE_TIMEOUT_MS) {
      return { status: "pending", content };
    }
    const retried = active.retries ?? 0;
    if (retried < 1) {
      let activeRefs;
      if (active.refImageUrls && active.refImageUrls.length > 0) {
        const resolved = await Promise.all(active.refImageUrls.map((u) => toPublicImageUrl(u)));
        const valid = resolved.filter((u) => typeof u === "string" && u.length > 0);
        activeRefs = valid.length > 0 ? valid : void 0;
      }
      try {
        const resent = await submitFalImage({
          prompt: active.prompt,
          imageSize: imageSizeForPlatform(content.platform),
          quality: "high",
          imageUrls: activeRefs
        });
        active.falRequestId = resent.requestId;
        active.falModel = resent.model;
        active.submittedAt = Date.now();
        active.retries = retried + 1;
        const updated3 = await updateCarouselSlides(userId, content.id, slides, {
          status: "pending",
          falRequestId: resent.requestId,
          falModel: resent.model
        });
        return { status: "pending", content: updated3 ?? content };
      } catch (err) {
        console.error("[carousel] \u062A\u0639\u0630\u0651\u0631\u062A \u0625\u0639\u0627\u062F\u0629 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0634\u0631\u064A\u062D\u0629 \u0628\u0639\u062F \u0627\u0644\u0645\u0647\u0644\u0629:", err);
      }
    }
    active.status = "failed";
    const updated2 = await updateCarouselSlides(userId, content.id, slides, { status: "failed", errorMessage: "\u0627\u0633\u062A\u063A\u0631\u0642 \u0627\u0644\u062A\u0648\u0644\u064A\u062F \u0648\u0642\u062A\u0627\u064B \u0623\u0637\u0648\u0644 \u0645\u0646 \u0627\u0644\u0645\u0639\u062A\u0627\u062F" });
    return {
      status: "failed",
      content: updated2 ?? content,
      error: "\u0627\u0633\u062A\u063A\u0631\u0642 \u0627\u0644\u062A\u0648\u0644\u064A\u062F \u0648\u0642\u062A\u0627\u064B \u0623\u0637\u0648\u0644 \u0645\u0646 \u0627\u0644\u0645\u0639\u062A\u0627\u062F. \u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B \u0623\u0648 \u0628\u0646\u0645\u0637 \u0623\u062E\u0641\u0651."
    };
  }
  if (poll.status === "failed") {
    active.status = "failed";
    const updated2 = await updateCarouselSlides(userId, content.id, slides, { status: "failed", errorMessage: poll.error ?? "\u0641\u0634\u0644\u062A \u0625\u062D\u062F\u0649 \u0634\u0631\u0627\u0626\u062D \u0627\u0644\u0643\u0627\u0631\u0648\u0633\u064A\u0644" });
    return { status: "failed", content: updated2 ?? content, error: poll.error ?? "\u0641\u0634\u0644\u062A \u0625\u062D\u062F\u0649 \u0634\u0631\u0627\u0626\u062D \u0627\u0644\u0643\u0627\u0631\u0648\u0633\u064A\u0644" };
  }
  try {
    const { key, url } = await downloadAndStore(poll.image.url, userId, content.id, `slide-${active.index + 1}`);
    active.status = "done";
    active.url = url;
    active.key = key;
  } catch (err) {
    console.error("[carousel] \u062A\u0639\u0630\u0651\u0631 \u062D\u0641\u0638 \u0627\u0644\u0634\u0631\u064A\u062D\u0629:", err);
    active.status = "failed";
    const updated2 = await updateCarouselSlides(userId, content.id, slides, { status: "failed", errorMessage: "\u062A\u0639\u0630\u0651\u0631 \u062D\u0641\u0638 \u0627\u0644\u0646\u062A\u064A\u062C\u0629" });
    return { status: "failed", content: updated2 ?? content, error: "\u062A\u0639\u0630\u0651\u0631 \u062D\u0641\u0638 \u0627\u0644\u0646\u062A\u064A\u062C\u0629\u060C \u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B." };
  }
  const next = slides.find((s) => s.status === "pending");
  if (next) {
    let nextRefs;
    if (next.refImageUrls && next.refImageUrls.length > 0) {
      const resolved = await Promise.all(next.refImageUrls.map((u) => toPublicImageUrl(u)));
      const valid = resolved.filter((u) => typeof u === "string" && u.length > 0);
      nextRefs = valid.length > 0 ? valid : void 0;
    }
    try {
      const sent = await submitFalImage({
        prompt: next.prompt,
        imageSize: imageSizeForPlatform(content.platform),
        quality: "high",
        imageUrls: nextRefs
      });
      next.falRequestId = sent.requestId;
      next.falModel = sent.model;
      next.submittedAt = Date.now();
      const updated2 = await updateCarouselSlides(userId, content.id, slides, {
        status: "pending",
        falRequestId: sent.requestId,
        falModel: sent.model
      });
      return { status: "pending", content: updated2 ?? content };
    } catch (err) {
      console.error("[carousel] \u062A\u0639\u0630\u0651\u0631 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0634\u0631\u064A\u062D\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629:", err);
      next.status = "failed";
      const updated2 = await updateCarouselSlides(userId, content.id, slides, { status: "failed", errorMessage: "\u062A\u0639\u0630\u0651\u0631 \u0625\u0643\u0645\u0627\u0644 \u0627\u0644\u062A\u0648\u0644\u064A\u062F" });
      return { status: "failed", content: updated2 ?? content, error: "\u062A\u0639\u0630\u0651\u0631 \u0625\u0643\u0645\u0627\u0644 \u0627\u0644\u062A\u0648\u0644\u064A\u062F\u060C \u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B." };
    }
  }
  const cover = slides[0];
  const updated = await updateCarouselSlides(userId, content.id, slides, {
    status: "done",
    resultImageUrl: cover.url ?? null,
    resultImageKey: cover.key ?? null
  });
  return { status: "done", content: updated ?? content };
}
async function retryFailedContent(content) {
  const userId = content.userId;
  if (!content.prompt || content.prompt.trim().length === 0) {
    try {
      await bumpFalRetries(content.id);
    } catch {
    }
    return false;
  }
  const biz = content.businessId ? await getBusinessById(userId, content.businessId) : null;
  try {
    const logoPublic = biz?.logoUrl ? await toPublicImageUrl(biz.logoUrl) : null;
    if (content.type === "carousel") {
      const srcSlides = parseCarouselSlides(content.carouselSlides);
      if (srcSlides.length === 0) {
        await bumpFalRetries(content.id);
        return false;
      }
      const slides = srcSlides.map((s) => ({
        ...s,
        status: "pending",
        falRequestId: null,
        falModel: null,
        url: null,
        key: null,
        submittedAt: void 0,
        retries: void 0
      }));
      const firstRefsRaw = srcSlides[0]?.refImageUrls && srcSlides[0].refImageUrls.length > 0 ? srcSlides[0].refImageUrls : biz?.logoUrl ? [biz.logoUrl] : [];
      const firstRefs = (await Promise.all(firstRefsRaw.map((r) => toPublicImageUrl(r)))).filter((u) => typeof u === "string" && u.length > 0);
      const first = await submitFalImage({
        prompt: slides[0].prompt,
        imageUrls: firstRefs.length > 0 ? firstRefs : void 0,
        imageSize: imageSizeForPlatform(content.platform),
        quality: "high"
      });
      slides[0].falRequestId = first.requestId;
      slides[0].falModel = first.model;
      slides[0].submittedAt = Date.now();
      await setCarouselMeta(userId, content.id, slides.length, slides);
      await resubmitContentFal(content.id, first.requestId, first.model);
      return true;
    }
    const productPublic = content.businessId ? await toPublicImageUrl(biz?.productImageUrl ?? null) : null;
    const imageUrls = [productPublic, logoPublic].filter(
      (u) => typeof u === "string" && u.length > 0
    );
    const { requestId, model } = await submitFalImage({
      prompt: content.prompt,
      imageUrls: imageUrls.length > 0 ? imageUrls : void 0,
      imageSize: imageSizeForPlatform(content.platform),
      quality: "high"
    });
    await resubmitContentFal(content.id, requestId, model);
    return true;
  } catch (err) {
    console.error(`[retryFailed] \u062A\u0639\u0630\u0651\u0631\u062A \u0625\u0639\u0627\u062F\u0629 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0633\u062C\u0644 ${content.id}:`, err);
    try {
      await bumpFalRetries(content.id);
    } catch {
    }
    try {
      await refundContentIfCharged(content.id);
    } catch (e) {
      console.error(`[retryFailed] \u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F (id=${content.id}):`, e);
    }
    return false;
  }
}
async function advanceContent(userId, content) {
  if (content.status === "done") return { status: "done", content };
  if (content.status === "failed") return { status: "failed", content, error: "\u0641\u0634\u0644 \u0627\u0644\u062A\u0648\u0644\u064A\u062F \u0633\u0627\u0628\u0642\u0627\u064B" };
  if (!content.falRequestId) {
    const updated = await updateContentImage(userId, content.id, {
      resultImageUrl: null,
      resultImageKey: null,
      status: "failed",
      errorMessage: "\u0637\u0644\u0628 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D"
    });
    return { status: "failed", content: updated ?? content, error: "\u0637\u0644\u0628 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" };
  }
  if (content.type === "carousel") {
    return handleCarouselPoll(userId, content);
  }
  let poll;
  try {
    poll = await fetchFalImageResult(content.falRequestId);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "\u062E\u0637\u0623 \u0627\u0633\u062A\u0637\u0644\u0627\u0639";
    console.warn("advanceContent transient error:", msg);
    return { status: "pending", content };
  }
  if (poll.status === "pending") {
    const RESUBMIT_AFTER_MS = 18e4;
    const submittedAt = content.falSubmittedAt ? new Date(content.falSubmittedAt).getTime() : null;
    const retries = content.falRetries ?? 0;
    const elapsed = submittedAt ? Date.now() - submittedAt : null;
    if (retries < 1 && elapsed !== null && elapsed >= RESUBMIT_AFTER_MS) {
      try {
        let refUrls;
        try {
          const biz = content.businessId ? await getBusinessById(content.userId, content.businessId) : null;
          const logoPublic = biz?.logoUrl ? await toPublicImageUrl(biz.logoUrl) : null;
          if (logoPublic) refUrls = [logoPublic];
        } catch {
          refUrls = void 0;
        }
        const resent = await submitFalImage({
          prompt: content.prompt,
          imageSize: imageSizeForPlatform(content.platform),
          quality: "high",
          imageUrls: refUrls
        });
        await resubmitContentFal(content.id, resent.requestId, resent.model);
        const refreshed = await getContentById(content.id);
        return { status: "pending", content: refreshed ?? content };
      } catch (err) {
        console.error("[advance] \u062A\u0639\u0630\u0651\u0631\u062A \u0625\u0639\u0627\u062F\u0629 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0637\u0644\u0628 \u0627\u0644\u0623\u062D\u0627\u062F\u064A \u0627\u0644\u0639\u0627\u0644\u0642:", err);
      }
    }
    return { status: "pending", content };
  }
  if (poll.status === "failed") {
    const updated = await updateContentImage(userId, content.id, {
      resultImageUrl: null,
      resultImageKey: null,
      status: "failed",
      errorMessage: poll.error ?? "\u0641\u0634\u0644 \u0627\u0644\u062A\u0648\u0644\u064A\u062F"
    });
    return { status: "failed", content: updated ?? content, error: poll.error };
  }
  try {
    const resp = await fetch(poll.image.url);
    if (!resp.ok) throw new Error(`\u0641\u0634\u0644 \u062A\u0646\u0632\u064A\u0644 \u0635\u0648\u0631\u0629 fal.ai (${resp.status})`);
    const buffer = Buffer.from(new Uint8Array(await resp.arrayBuffer()));
    const contentType = resp.headers.get("content-type") ?? "image/png";
    const ext = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";
    const relKey = `user-${userId}/designs/content-${content.id}.${ext}`;
    const { key, url } = await storagePut(relKey, buffer, contentType);
    const updated = await updateContentImage(userId, content.id, {
      resultImageUrl: url,
      resultImageKey: key,
      status: "done"
    });
    return { status: "done", content: updated ?? content };
  } catch (err) {
    const updated = await updateContentImage(userId, content.id, {
      resultImageUrl: null,
      resultImageKey: null,
      status: "failed",
      errorMessage: "\u062A\u0639\u0630\u0651\u0631 \u062D\u0641\u0638 \u0627\u0644\u0635\u0648\u0631\u0629"
    });
    console.error("[advance] \u062A\u0639\u0630\u0651\u0631 \u062D\u0641\u0638 \u0627\u0644\u0635\u0648\u0631\u0629:", err);
    return { status: "failed", content: updated ?? content, error: "\u062A\u0639\u0630\u0651\u0631 \u062D\u0641\u0638 \u0627\u0644\u0635\u0648\u0631\u0629\u060C \u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B." };
  }
}
var generateInput = z3.object({
  idea: z3.string().min(1).max(2e3),
  type: z3.string().min(1).max(64),
  mode: z3.string().min(1).max(64),
  platform: z3.string().min(1).max(64),
  tone: z3.string().max(64).optional(),
  // لغة التوليد المرئي (افتراضي ar). للعربية يبقى المسار الأصلي حرفياً دون أي تغيير.
  lang: z3.string().max(12).optional(),
  // نمط "بلا قيود" (hurr) فقط: مُعرّف اللون الفاخر المختار إجبارياً من HURR_COLORS. لا علاقة له بألوان الهوية.
  colorHint: z3.string().max(64).optional(),
  // صورة المنتج لهذا التوليد تحديداً (تتغير في كل مرة لنشاطات المنتجات).
  // إن وُرّدت، تحلّ محل صورة المنتج المحفوظة في الإعدادات.
  productImageUrl: z3.string().max(2e3).optional(),
  // اسم العنصر المختار من مكتبة المنتجات/الخدمات — يُحقن كموضوع محدد للتصميم (يمنع اختراع صنف وهمي).
  selectedProductName: z3.string().max(255).optional(),
  // معلومات التواصل الاختيارية للمنتج المختار (تُعرض أسفل يسار التصميم حرفياً).
  contactPrice: z3.string().max(64).optional(),
  contactCurrency: z3.string().max(8).optional(),
  contactPhone: z3.string().max(64).optional(),
  contactWebsite: z3.string().max(255).optional(),
  // نص شهادة العميل الحقيقي — يدخله المستخدم بنفسه، يُستخدم فقط عند type=testimonial.
  testimonialText: z3.string().max(1e3).optional(),
  // تفاصيل العرض السعري الحقيقية — يدخلها المستخدم (اسم المنتج/الخدمة/الاشتراك + السعر السابق + الحالي)، يُستخدم فقط عند type=offer.
  offerText: z3.string().max(1e3).optional(),
  // بصمة الجهاز (تُحسب في المتصفّح) — تُستخدم فقط لمكافحة استغلال الرصيد المجاني.
  fingerprint: z3.string().max(128).optional()
});
function evaluateEligibility(user, units = 1, multiLabel = "\u0627\u0644\u0639\u0645\u0644\u064A\u0629", restrictedFromFree = false, freeLimit = FREE_LIMIT) {
  const n = Math.max(1, Math.floor(units));
  const freeRemaining = Math.max(0, freeLimit - user.freeUsed);
  const subscriber = !!user.planTier && user.planTier !== "none";
  const quotaRemaining = Math.max(0, user.quotaTotal - user.quotaUsed);
  const cost = CHARGE_PER_GENERATION * n;
  const isFree = !restrictedFromFree && freeRemaining >= n;
  if (isFree) {
    return { allowed: true, isFree, willCharge: 0, useQuota: false, units: n };
  }
  if (user.creditBalance >= cost && cost > 0) {
    return { allowed: true, isFree, willCharge: cost, useQuota: false, units: n };
  }
  if (subscriber && quotaRemaining + user.extraImages >= n) {
    return { allowed: true, isFree, willCharge: 0, useQuota: true, units: n };
  }
  if (restrictedFromFree && freeRemaining >= n && !subscriber && user.creditBalance < cost) {
    return {
      allowed: false,
      reason: "FREE_TYPE_BLOCKED",
      message: `${multiLabel} \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u0639\u0644\u0649 \u0627\u0644\u0631\u0635\u064A\u062F \u0627\u0644\u0645\u062C\u0627\u0646\u064A. \u0639\u0628\u0651\u0626 \u0631\u0635\u064A\u062F\u0627\u064B \u0623\u0648 \u0627\u0634\u062A\u0631\u0643 \u0628\u0628\u0627\u0642\u0629 \u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645\u0647.`
    };
  }
  return {
    allowed: false,
    reason: "NEED_CREDIT",
    message: n > 1 ? `${multiLabel} \u064A\u062A\u0637\u0644\u0651\u0628 \u0631\u0635\u064A\u062F\u0627\u064B \u0628\u0642\u064A\u0645\u0629 ${cost}$ (${n} \u0635\u0648\u0631) \u0623\u0648 \u062D\u0635\u0629 \u0627\u0634\u062A\u0631\u0627\u0643 \u0643\u0627\u0641\u064A\u0629. \u064A\u0631\u062C\u0649 \u062A\u0639\u0628\u0626\u0629 \u0627\u0644\u0631\u0635\u064A\u062F \u0623\u0648 \u0627\u0644\u0627\u0634\u062A\u0631\u0627\u0643.` : "\u0627\u0646\u062A\u0647\u062A \u062A\u062C\u0631\u0628\u062A\u0643 \u0627\u0644\u0645\u062C\u0627\u0646\u064A\u0629. \u064A\u0631\u062C\u0649 \u062A\u0639\u0628\u0626\u0629 \u0627\u0644\u0631\u0635\u064A\u062F \u0623\u0648 \u0627\u0644\u0627\u0634\u062A\u0631\u0627\u0643 \u0628\u0628\u0627\u0642\u0629 \u0644\u0644\u0645\u062A\u0627\u0628\u0639\u0629."
  };
}
var contentRouter = router({
  // معاينة الأهلية قبل التوليد (للواجهة لإظهار الحالة الصحيحة)
  eligibility: protectedProcedure.query(async ({ ctx }) => {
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
      extraImages: user?.extraImages ?? 0
    }, 1, "\u0627\u0644\u0639\u0645\u0644\u064A\u0629", false, freeCfg.effectiveLimit);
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
    if (!user) throw new TRPCError4({ code: "UNAUTHORIZED" });
    const biz = await getBusinessByUser(ctx.user.id);
    if (!biz) {
      throw new TRPCError4({ code: "BAD_REQUEST", message: "\u0623\u0639\u062F\u0651 \u0639\u0644\u0627\u0645\u062A\u0643 \u0627\u0644\u062A\u062C\u0627\u0631\u064A\u0629 \u0623\u0648\u0644\u0627\u064B" });
    }
    await ensureQuotaFresh(ctx.user.id);
    const u2 = await getUserByOpenId(ctx.user.openId) ?? user;
    const isCarousel = input.type === "carousel";
    input.platform = normalizeGenerationPlatform(input.type, input.platform);
    const isMulti = isCarousel;
    const units = isMulti ? CAROUSEL_SLIDE_COUNT : 1;
    const e = evaluateEligibility({
      accountType: u2.accountType ?? null,
      freeUsed: u2.freeUsed ?? 0,
      creditBalance: Number(u2.creditBalance ?? 0),
      planTier: u2.planTier ?? "none",
      quotaTotal: u2.quotaTotal ?? 0,
      quotaUsed: u2.quotaUsed ?? 0,
      extraImages: u2.extraImages ?? 0
    }, units, isCarousel ? "\u0627\u0644\u0643\u0627\u0631\u0648\u0633\u064A\u0644" : "\u0627\u0644\u0639\u0645\u0644\u064A\u0629", isMulti, (await getFreeConfig()).effectiveLimit);
    if (!e.allowed) {
      throw new TRPCError4({ code: "FORBIDDEN", message: e.message });
    }
    const clientIp = extractClientIp(ctx.req);
    const fingerprint = (input.fingerprint ?? "").trim();
    if (e.isFree) {
      const abuse = await evaluateFreeAbuse({ userId: ctx.user.id, fingerprint, ip: clientIp });
      if (abuse.blocked) {
        throw new TRPCError4({
          code: "FORBIDDEN",
          message: "\u062A\u0639\u0630\u0651\u0631 \u0645\u0646\u062D \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u0627\u0644\u0645\u062C\u0627\u0646\u064A\u0629 \u0644\u0647\u0630\u0627 \u0627\u0644\u062D\u0633\u0627\u0628. \u064A\u0628\u062F\u0648 \u0623\u0646\u0651\u0647 \u062A\u0645\u0651 \u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u0627\u0644\u0645\u062C\u0627\u0646\u064A\u0629 \u0645\u0646 \u0642\u0628\u0644. \u064A\u0645\u0643\u0646\u0643 \u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629 \u0628\u062A\u0639\u0628\u0626\u0629 \u0631\u0635\u064A\u062F \u0623\u0648 \u0627\u0644\u0627\u0634\u062A\u0631\u0627\u0643 \u0628\u0628\u0627\u0642\u0629."
        });
      }
    }
    const bizObj = toBiz(biz);
    const effectiveTone = input.tone && input.tone.trim().length > 0 ? input.tone.trim() : bizObj.tone;
    const promptProductImage = input.productImageUrl && input.productImageUrl.trim().length > 0 ? input.productImageUrl.trim() : void 0;
    const colorHint = input.colorHint && input.colorHint.trim().length > 0 ? input.colorHint.trim() : void 0;
    if (input.mode === "hurr") {
      const valid = HURR_COLORS.some((c) => c.id === colorHint);
      if (!valid) {
        throw new TRPCError4({ code: "BAD_REQUEST", message: "\u0641\u064A \u0646\u0645\u0637 \xAB\u0628\u0644\u0627 \u0642\u064A\u0648\u062F\xBB \u064A\u062C\u0628 \u0627\u062E\u062A\u064A\u0627\u0631 \u0644\u0648\u0646 \u0641\u0627\u062E\u0631 \u0645\u0646 \u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0642\u0628\u0644 \u0627\u0644\u062A\u0648\u0644\u064A\u062F." });
      }
    }
    const selectedProduct = input.selectedProductName && input.selectedProductName.trim().length > 0 ? input.selectedProductName.trim() : void 0;
    const trimOrUndef = (v) => v && v.trim().length > 0 ? v.trim() : void 0;
    const bizForPrompt = {
      ...bizObj,
      tone: effectiveTone,
      productImage: promptProductImage,
      colorHint,
      selectedProduct,
      contactPrice: trimOrUndef(input.contactPrice),
      contactCurrency: trimOrUndef(input.contactCurrency),
      contactPhone: trimOrUndef(input.contactPhone),
      contactWebsite: trimOrUndef(input.contactWebsite)
    };
    const testimonialText = input.testimonialText && input.testimonialText.trim().length > 0 ? input.testimonialText.trim() : void 0;
    if (input.type === "testimonial" && !testimonialText) {
      throw new TRPCError4({ code: "BAD_REQUEST", message: "\u0627\u0643\u062A\u0628 \u0646\u0635 \u0634\u0647\u0627\u062F\u0629 \u0627\u0644\u0639\u0645\u064A\u0644 \u0627\u0644\u062D\u0642\u064A\u0642\u064A\u0629 \u0623\u0648\u0644\u0627\u064B \u2014 \u0644\u0627 \u064A\u064F\u0633\u0645\u062D \u0628\u062A\u0648\u0644\u064A\u062F \u0622\u0631\u0627\u0621 \u0645\u0646 \u0639\u0646\u062F\u0646\u0627." });
    }
    const offerText = input.offerText && input.offerText.trim().length > 0 ? input.offerText.trim() : void 0;
    const langCode = normalizeLang(input.lang);
    const isArabic = langCode === "ar";
    let langOptions = void 0;
    if (!isArabic && !isMulti) {
      const copy = await generateLocalizedCopy({
        langCode,
        idea: input.idea,
        type: input.type,
        businessName: bizForPrompt.name,
        field: bizForPrompt.field,
        desc: bizForPrompt.desc,
        tone: effectiveTone,
        verbatim: input.type === "testimonial" ? testimonialText : void 0
      });
      langOptions = {
        lang: langCode,
        visibleTexts: {
          headline: copy.headline,
          subheadline: copy.subheadline
        }
      };
    } else if (!isArabic) {
      langOptions = { lang: langCode };
    }
    const rotationSeed = Date.now() + (parseInt(String(ctx.user.id).replace(/\D/g, "").slice(-6) || "0", 10) || 0) >>> 0;
    langOptions = { ...langOptions ?? {}, seed: rotationSeed };
    const prompt = buildPrompt(input.idea, input.type, input.mode, input.platform, bizForPrompt, testimonialText, offerText, langOptions);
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
      watermarked: 0
    });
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
        isCarousel ? "\u062A\u0648\u0644\u064A\u062F \u0643\u0627\u0631\u0648\u0633\u064A\u0644 (3 \u0634\u0631\u0627\u0626\u062D)" : "\u062A\u0648\u0644\u064A\u062F \u062A\u0635\u0645\u064A\u0645"
      );
    }
    try {
      const chargeKind = e.isFree ? "free" : e.useQuota ? "quota" : e.willCharge && e.willCharge > 0 ? "credit" : "none";
      await setContentCharge(saved.id, chargeKind, e.willCharge ?? 0, chargeUnits);
    } catch (err) {
      console.error(`[generate] \u062A\u0639\u0630\u0651\u0631 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062E\u0635\u0645 (id=${saved.id}):`, err);
    }
    try {
      const productSource = input.productImageUrl && input.productImageUrl.trim().length > 0 ? input.productImageUrl.trim() : null;
      const productPublic = await toPublicImageUrl(productSource);
      const logoPublic = await toPublicImageUrl(biz.logoUrl);
      const imageUrls = [productPublic, logoPublic].filter(
        (u) => typeof u === "string" && u.length > 0
      );
      const logoOnlyRefs = biz.logoUrl ? [biz.logoUrl] : void 0;
      const promoRefs = [productSource, biz.logoUrl].filter(
        (u) => typeof u === "string" && u.length > 0
      );
      if (isCarousel) {
        const hasRealProduct = !!productSource;
        const plan = await buildCarouselPlan(bizForPrompt, input.idea, void 0, hasRealProduct);
        const hasLogo = imageUrls.length > 0;
        const identity = buildVisualIdentity(bizForPrompt, hasLogo, input.mode);
        const slides = CAROUSEL_ROLES.map((role, i) => {
          const sp = plan[i] ?? plan.find((p) => p.role === role);
          const layer = i === 0 ? slideRoleLayer(sp, i, CAROUSEL_SLIDE_COUNT, void 0, hasRealProduct) : slideRoleLayer(sp, i, CAROUSEL_SLIDE_COUNT, identity, hasRealProduct);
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
            refImageUrls: carouselSlideRefs(i, !!productSource, promoRefs, logoOnlyRefs)
          };
        });
        const first = await submitFalImage({
          prompt: slides[0].prompt,
          imageUrls: imageUrls.length > 0 ? imageUrls : void 0,
          imageSize: imageSizeForPlatform(input.platform),
          quality: "high"
        });
        slides[0].falRequestId = first.requestId;
        slides[0].falModel = first.model;
        slides[0].submittedAt = Date.now();
        await setCarouselMeta(ctx.user.id, saved.id, CAROUSEL_SLIDE_COUNT, slides);
        await setContentFalRequest(ctx.user.id, saved.id, first.requestId, first.model);
        return {
          ...saved,
          falRequestId: first.requestId,
          falModel: first.model,
          status: "pending",
          charged: e.willCharge ?? 0,
          slideCount: CAROUSEL_SLIDE_COUNT
        };
      }
      const { requestId, model } = await submitFalImage({
        prompt,
        imageUrls: imageUrls.length > 0 ? imageUrls : void 0,
        imageSize: imageSizeForPlatform(input.platform),
        quality: "high"
      });
      await setContentFalRequest(ctx.user.id, saved.id, requestId, model);
      return {
        ...saved,
        falRequestId: requestId,
        falModel: model,
        status: "pending",
        charged: e.willCharge ?? 0
      };
    } catch (err) {
      await updateContentImage(ctx.user.id, saved.id, {
        resultImageUrl: null,
        resultImageKey: null,
        status: "failed",
        errorMessage: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0651\u0631 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u0627\u0644\u062A\u0648\u0644\u064A\u062F"
      });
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
            isCarousel ? "\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0643\u0627\u0631\u0648\u0633\u064A\u0644 \u0641\u0627\u0634\u0644" : "\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u062A\u0648\u0644\u064A\u062F \u0641\u0627\u0634\u0644"
          );
        }
        try {
          await markContentRefunded(saved.id);
        } catch {
        }
      } catch (refundErr) {
        console.error("[generate] \u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0628\u0639\u062F \u0641\u0634\u0644 \u0627\u0644\u0625\u0631\u0633\u0627\u0644:", refundErr);
      }
      console.error("[generate] \u0641\u0634\u0644 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u0627\u0644\u062A\u0648\u0644\u064A\u062F:", err);
      throw new TRPCError4({
        code: "INTERNAL_SERVER_ERROR",
        message: "\u062A\u0639\u0630\u0651\u0631 \u0628\u062F\u0621 \u0627\u0644\u062A\u0648\u0644\u064A\u062F\u060C \u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B."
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
  pollStatus: protectedProcedure.input(z3.object({ id: z3.number() })).mutation(async ({ ctx, input }) => {
    const content = await getContent(ctx.user.id, input.id);
    if (!content) throw new TRPCError4({ code: "NOT_FOUND", message: "\u0627\u0644\u0633\u062C\u0644 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
    return advanceContent(ctx.user.id, content);
  }),
  list: protectedProcedure.input(
    z3.object({
      cursor: z3.number().nullish(),
      limit: z3.number().min(1).max(60).optional()
    }).optional()
  ).query(async ({ ctx, input }) => {
    const activeBrand = await getBusinessByUser(ctx.user.id);
    const page = await listContents(ctx.user.id, {
      cursor: input?.cursor ?? null,
      limit: input?.limit,
      businessId: activeBrand?.id ?? null
    });
    const stateMap = await getPublishStatesForContents(
      ctx.user.id,
      page.items.map((i) => i.id)
    );
    return {
      ...page,
      items: page.items.map((i) => {
        const st = stateMap.get(i.id);
        return {
          ...i,
          publishState: st?.publishState ?? "unpublished",
          scheduledFor: st?.scheduledFor ?? null,
          publishedPlatforms: st?.publishedPlatforms ?? []
        };
      })
    };
  }),
  get: protectedProcedure.input(z3.object({ id: z3.number() })).query(async ({ ctx, input }) => {
    const c = await getContent(ctx.user.id, input.id);
    return c ?? null;
  }),
  delete: protectedProcedure.input(z3.object({ id: z3.number() })).mutation(async ({ ctx, input }) => {
    await deleteContent(ctx.user.id, input.id);
    return { success: true };
  }),
  /**
   * نشر تصميم في المعرض العام (محمي للمالك). نشر فوري تلقائي دون مراجعة.
   * showCreator: إظهار اسم الصانع/الحساب (اختياري). creatorName: الاسم المعروض.
   */
  publish: protectedProcedure.input(
    z3.object({
      id: z3.number(),
      showCreator: z3.boolean().default(false),
      creatorName: z3.string().max(120).optional()
    })
  ).mutation(async ({ ctx, input }) => {
    try {
      const updated = await publishContent(ctx.user.id, input.id, {
        showCreator: input.showCreator,
        creatorName: input.creatorName?.trim() || null
      });
      return { success: true, content: updated };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0646\u0634\u0631";
      throw new TRPCError4({ code: "BAD_REQUEST", message: msg });
    }
  }),
  /** إلغاء نشر تصميم من المعرض (محمي للمالك). */
  unpublish: protectedProcedure.input(z3.object({ id: z3.number() })).mutation(async ({ ctx, input }) => {
    await unpublishContent(ctx.user.id, input.id);
    return { success: true };
  }),
  /**
   * إعادة توليد تصميم (عادةً بعد فشله) بنفس الوصفة المخزّنة تماماً دون فقد أي مدخلات.
   * بدل الرجوع بالمستخدم إلى صفحة المولّد فارغة، نعيد الإرسال مباشرةً:
   * - الأنواع المفردة: نعيد إرسال نفس `prompt` النهائي المخزّن حرفياً + نفس الصور المرجعية (منتج/شعار).
   * - الكاروسيل/الترويجي: نعيد استخدام نفس خطة الشرائح المخزّنة (carouselSlides) — نفس البرومبتات بلا إعادة استدعاء LLM —
   *   ونعيد إرسال الوحدة الأولى فقط، والباقي يُكمَل تسلسلياً عبر الاستطلاع كما في المسار الأصلي.
   * ينشئ سجلاً جديداً pending يتقدّم تلقائياً، ويطبّق نفس الأهلية/المحاسبة مع استرداد عند فشل الإرسال.
   */
  regenerate: protectedProcedure.input(z3.object({ id: z3.number(), fingerprint: z3.string().max(128).optional() })).mutation(async ({ ctx, input }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    if (!user) throw new TRPCError4({ code: "UNAUTHORIZED" });
    const src = await getContent(ctx.user.id, input.id);
    if (!src) throw new TRPCError4({ code: "NOT_FOUND", message: "\u0627\u0644\u0633\u062C\u0644 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
    if (!src.prompt || src.prompt.trim().length === 0) {
      throw new TRPCError4({ code: "BAD_REQUEST", message: "\u062A\u0639\u0630\u0651\u0631 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062A\u0648\u0644\u064A\u062F \u0644\u0647\u0630\u0627 \u0627\u0644\u062A\u0635\u0645\u064A\u0645 (\u0648\u0635\u0641\u0629 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D\u0629)." });
    }
    const biz = await getBusinessByUser(ctx.user.id);
    if (!biz) throw new TRPCError4({ code: "BAD_REQUEST", message: "\u0623\u0639\u062F\u0651 \u0639\u0644\u0627\u0645\u062A\u0643 \u0627\u0644\u062A\u062C\u0627\u0631\u064A\u0629 \u0623\u0648\u0644\u0627\u064B" });
    await ensureQuotaFresh(ctx.user.id);
    const u2 = await getUserByOpenId(ctx.user.openId) ?? user;
    const isCarousel = src.type === "carousel";
    const isMulti = isCarousel;
    const units = isMulti ? CAROUSEL_SLIDE_COUNT : 1;
    const e = evaluateEligibility({
      accountType: u2.accountType ?? null,
      freeUsed: u2.freeUsed ?? 0,
      creditBalance: Number(u2.creditBalance ?? 0),
      planTier: u2.planTier ?? "none",
      quotaTotal: u2.quotaTotal ?? 0,
      quotaUsed: u2.quotaUsed ?? 0,
      extraImages: u2.extraImages ?? 0
    }, units, isCarousel ? "\u0627\u0644\u0643\u0627\u0631\u0648\u0633\u064A\u0644" : "\u0627\u0644\u0639\u0645\u0644\u064A\u0629", isMulti, (await getFreeConfig()).effectiveLimit);
    if (!e.allowed) throw new TRPCError4({ code: "FORBIDDEN", message: e.message });
    const clientIp = extractClientIp(ctx.req);
    const fingerprint = (input.fingerprint ?? "").trim();
    if (e.isFree) {
      const abuse = await evaluateFreeAbuse({ userId: ctx.user.id, fingerprint, ip: clientIp });
      if (abuse.blocked) {
        throw new TRPCError4({
          code: "FORBIDDEN",
          message: "\u062A\u0639\u0630\u0651\u0631 \u0645\u0646\u062D \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u0627\u0644\u0645\u062C\u0627\u0646\u064A\u0629 \u0644\u0647\u0630\u0627 \u0627\u0644\u062D\u0633\u0627\u0628. \u064A\u0628\u062F\u0648 \u0623\u0646\u0651\u0647 \u062A\u0645\u0651 \u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u0627\u0644\u0645\u062C\u0627\u0646\u064A\u0629 \u0645\u0646 \u0642\u0628\u0644. \u064A\u0645\u0643\u0646\u0643 \u0627\u0644\u0645\u062A\u0627\u0628\u0639\u0629 \u0628\u062A\u0639\u0628\u0626\u0629 \u0631\u0635\u064A\u062F \u0623\u0648 \u0627\u0644\u0627\u0634\u062A\u0631\u0627\u0643 \u0628\u0628\u0627\u0642\u0629."
        });
      }
    }
    const saved = await createContent({
      userId: ctx.user.id,
      businessId: src.businessId ?? biz.id,
      idea: src.idea,
      type: src.type,
      mode: src.mode,
      platform: src.platform,
      prompt: src.prompt,
      result: null,
      status: "pending"
    });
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
        isCarousel ? "\u0625\u0639\u0627\u062F\u0629 \u062A\u0648\u0644\u064A\u062F \u0643\u0627\u0631\u0648\u0633\u064A\u0644 (3 \u0634\u0631\u0627\u0626\u062D)" : "\u0625\u0639\u0627\u062F\u0629 \u062A\u0648\u0644\u064A\u062F \u062A\u0635\u0645\u064A\u0645"
      );
    }
    try {
      const chargeKind = e.isFree ? "free" : e.useQuota ? "quota" : e.willCharge && e.willCharge > 0 ? "credit" : "none";
      await setContentCharge(saved.id, chargeKind, e.willCharge ?? 0, chargeUnits);
    } catch (err) {
      console.error(`[regenerate] \u062A\u0639\u0630\u0651\u0631 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062E\u0635\u0645 (id=${saved.id}):`, err);
    }
    try {
      const logoPublic = await toPublicImageUrl(biz.logoUrl);
      if (isMulti) {
        const srcSlides = parseCarouselSlides(src.carouselSlides);
        if (srcSlides.length === 0) {
          throw new Error("\u062E\u0637\u0629 \u0627\u0644\u0634\u0631\u0627\u0626\u062D \u063A\u064A\u0631 \u0645\u062A\u0627\u062D\u0629 \u0644\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062A\u0648\u0644\u064A\u062F");
        }
        const slides = srcSlides.map((s) => ({
          ...s,
          status: "pending",
          falRequestId: null,
          falModel: null,
          url: null,
          key: null,
          submittedAt: void 0,
          retries: void 0
        }));
        const firstRefsRaw = srcSlides[0]?.refImageUrls && srcSlides[0].refImageUrls.length > 0 ? srcSlides[0].refImageUrls : biz.logoUrl ? [biz.logoUrl] : [];
        const firstRefs = (await Promise.all(firstRefsRaw.map((r) => toPublicImageUrl(r)))).filter((u) => typeof u === "string" && u.length > 0);
        const first = await submitFalImage({
          prompt: slides[0].prompt,
          imageUrls: firstRefs.length > 0 ? firstRefs : void 0,
          imageSize: imageSizeForPlatform(src.platform),
          quality: "high"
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
          status: "pending",
          charged: e.willCharge ?? 0,
          slideCount: units
        };
      }
      const productPublic = await toPublicImageUrl(src.businessId ? biz.productImageUrl : null);
      const imageUrls = [productPublic, logoPublic].filter(
        (u) => typeof u === "string" && u.length > 0
      );
      const { requestId, model } = await submitFalImage({
        prompt: src.prompt,
        imageUrls: imageUrls.length > 0 ? imageUrls : void 0,
        imageSize: imageSizeForPlatform(src.platform),
        quality: "high"
      });
      await setContentFalRequest(ctx.user.id, saved.id, requestId, model);
      return {
        ...saved,
        falRequestId: requestId,
        falModel: model,
        status: "pending",
        charged: e.willCharge ?? 0
      };
    } catch (err) {
      await updateContentImage(ctx.user.id, saved.id, {
        resultImageUrl: null,
        resultImageKey: null,
        status: "failed",
        errorMessage: err instanceof Error ? err.message : "\u062A\u0639\u0630\u0651\u0631 \u0625\u0631\u0633\u0627\u0644 \u0637\u0644\u0628 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062A\u0648\u0644\u064A\u062F"
      });
      try {
        if (e.isFree) {
          for (let i = 0; i < chargeUnits; i++) await decrementFreeUsed(ctx.user.id);
        } else if (e.useQuota) {
          for (let i = 0; i < chargeUnits; i++) await refundQuota(ctx.user.id);
        } else if (e.willCharge && e.willCharge > 0) {
          await refundCredit(ctx.user.id, e.willCharge, saved.id, "\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0625\u0639\u0627\u062F\u0629 \u062A\u0648\u0644\u064A\u062F \u0641\u0627\u0634\u0644\u0629");
        }
        try {
          await markContentRefunded(saved.id);
        } catch {
        }
      } catch (refundErr) {
        console.error("[regenerate] \u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0628\u0639\u062F \u0641\u0634\u0644 \u0627\u0644\u0625\u0631\u0633\u0627\u0644:", refundErr);
      }
      console.error("[regenerate] \u0641\u0634\u0644 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0625\u0631\u0633\u0627\u0644:", err);
      throw new TRPCError4({ code: "INTERNAL_SERVER_ERROR", message: "\u062A\u0639\u0630\u0651\u0631 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u062A\u0648\u0644\u064A\u062F\u060C \u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B." });
    }
  })
});

// server/routers/uploads.ts
import { z as z4 } from "zod";
init_storage();
import { TRPCError as TRPCError5 } from "@trpc/server";
var ALLOWED = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif", "image/svg+xml"];
var MAX_BYTES = 6 * 1024 * 1024;
var uploadsRouter = router({
  // يستقبل ملف صورة بصيغة base64 data URL، ويرفعه إلى التخزين الآمن المرتبط بالمستخدم
  uploadImage: protectedProcedure.input(
    z4.object({
      dataUrl: z4.string().min(1),
      kind: z4.enum(["logo", "product"]),
      fileName: z4.string().max(200).optional()
    })
  ).mutation(async ({ ctx, input }) => {
    const match = input.dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) {
      throw new TRPCError5({ code: "BAD_REQUEST", message: "\u0635\u064A\u063A\u0629 \u0645\u0644\u0641 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629" });
    }
    const mime = match[1];
    if (!ALLOWED.includes(mime)) {
      throw new TRPCError5({ code: "BAD_REQUEST", message: "\u0646\u0648\u0639 \u0627\u0644\u0635\u0648\u0631\u0629 \u063A\u064A\u0631 \u0645\u062F\u0639\u0648\u0645" });
    }
    const buffer = Buffer.from(match[2], "base64");
    if (buffer.length > MAX_BYTES) {
      throw new TRPCError5({ code: "BAD_REQUEST", message: "\u062D\u062C\u0645 \u0627\u0644\u0635\u0648\u0631\u0629 \u064A\u062A\u062C\u0627\u0648\u0632 6 \u0645\u064A\u062C\u0627\u0628\u0627\u064A\u062A" });
    }
    const ext = mime.split("/")[1].replace("+xml", "");
    const safeName = (input.fileName || input.kind).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 40);
    const relKey = `user-${ctx.user.id}/${input.kind}/${safeName}.${ext}`;
    const { key, url } = await storagePut(relKey, buffer, mime);
    return { key, url };
  })
});

// server/routers/account.ts
import { z as z5 } from "zod";
import { TRPCError as TRPCError6 } from "@trpc/server";
init_db();
init_plans();
var TOPUP_PACKAGES2 = [10, 20, 30, 100];
var PLAN_TIERS = PLANS.map((p) => p.tier);
var accountRouter = router({
  // حالة الحساب الكاملة: النوع، الرصيد، المتبقي مجاناً، الاشتراك والحصة
  status: protectedProcedure.query(async ({ ctx }) => {
    await ensureQuotaFresh(ctx.user.id);
    const user = await getUserByOpenId(ctx.user.openId);
    const freeUsed = user?.freeUsed ?? 0;
    const creditBalance = Number(user?.creditBalance ?? 0);
    const freeCfg = await getFreeConfig();
    const freeRemaining = Math.max(0, freeCfg.effectiveLimit - freeUsed);
    const quotaTotal = user?.quotaTotal ?? 0;
    const quotaUsed = user?.quotaUsed ?? 0;
    const extraImages = user?.extraImages ?? 0;
    const subscriber = isMonthlySubscriber(user);
    const brandCount = await countBusinesses(ctx.user.id);
    return {
      accountType: user?.accountType ?? null,
      isMonthlySubscriber: subscriber,
      brandLimit: maxBrandsFor(user),
      brandCount,
      subscriptionPlan: user?.subscriptionPlan ?? "free",
      freeUsed,
      freeRemaining,
      freeLimit: freeCfg.effectiveLimit,
      freeTrialEnabled: freeCfg.enabled,
      creditBalance,
      chargePerGeneration: CHARGE_PER_GENERATION,
      // حقول العرض النقدي الموحّد (اشتقاق فقط — لا تغيّر منطق الخصم/القيود):
      // freeBalance = القيمة النقدية للرصيد الترحيبي المتبقّي (عدد التصاميم × سعر التصميم).
      // totalBalance = الإجمالي الظاهر للمستخدم في المحفظة (ترحيبي + مدفوع).
      freeBalance: freeRemaining * CHARGE_PER_GENERATION,
      totalBalance: creditBalance + freeRemaining * CHARGE_PER_GENERATION,
      activeBrandId: user?.activeBrandId ?? null,
      // باقات أصحاب الأعمال
      planTier: user?.planTier ?? "none",
      billingCycle: user?.billingCycle ?? "none",
      quotaTotal,
      quotaUsed,
      quotaRemaining: Math.max(0, quotaTotal - quotaUsed),
      extraImages,
      renewsAt: user?.renewsAt ?? null,
      subscriptionEndsAt: user?.subscriptionEndsAt ?? null,
      extraImagePrice: EXTRA_IMAGE_PRICE,
      // حالة التكرار (التجديد التلقائي)
      autoRenew: user?.autoRenew ?? false,
      recurringStatus: user?.recurringStatus ?? "none",
      hasRecurring: Boolean(user?.recurringId),
      pendingDowngradeTier: user?.pendingDowngradeTier && user.pendingDowngradeTier !== "none" ? user.pendingDowngradeTier : null
    };
  }),
  // اختيار نوع الحساب (Onboarding) — يُسمح بتعيينه مرة واحدة فقط
  chooseType: protectedProcedure.input(z5.object({ accountType: z5.enum(["brand_owner", "freelancer"]) })).mutation(async ({ ctx, input }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    if (user?.accountType) {
      throw new TRPCError6({
        code: "BAD_REQUEST",
        message: "\u0646\u0648\u0639 \u0627\u0644\u062D\u0633\u0627\u0628 \u0645\u062D\u062F\u062F \u0645\u0633\u0628\u0642\u0627\u064B \u0648\u0644\u0627 \u064A\u0645\u0643\u0646 \u062A\u063A\u064A\u064A\u0631\u0647"
      });
    }
    await setAccountType(ctx.user.id, input.accountType);
    return { success: true, accountType: input.accountType };
  }),
  // كتالوج باقات أصحاب الأعمال (سعر شهري/سنوي + الحصة + التوفير)
  plans: protectedProcedure.query(() => {
    return PLANS.map((p) => ({
      tier: p.tier,
      name: p.name,
      tagline: p.tagline,
      highlight: p.highlight ?? false,
      monthlyPrice: p.monthlyPrice,
      monthlyImages: p.monthlyImages,
      yearlyPrice: priceForCycle(p.tier, "yearly"),
      yearlyFullPrice: fullYearlyPrice(p.tier),
      yearlyImages: quotaForCycle(p.tier, "yearly"),
      yearlySavings: yearlySavings(p.tier)
    }));
  }),
  // تفعيل/تغيير باقة صاحب الأعمال (الدفع الفعلي يُربط لاحقاً)
  subscribe: protectedProcedure.input(z5.object({ tier: z5.enum(PLAN_TIERS), cycle: z5.enum(["monthly", "yearly"]) })).mutation(async ({ ctx, input }) => {
    const updated = await activateSubscription(ctx.user.id, input.tier, input.cycle);
    return {
      success: true,
      planTier: updated?.planTier,
      billingCycle: updated?.billingCycle,
      quotaTotal: updated?.quotaTotal ?? 0
    };
  }),
  // شراء صور إضافية بـ 1$ للصورة (لأصحاب الأعمال عند نفاد الحصة) — الدفع لاحقاً
  buyExtraImages: protectedProcedure.input(z5.object({ count: z5.number().int().min(1).max(1e3) })).mutation(async ({ ctx, input }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    if (!user || user.planTier === "none") {
      throw new TRPCError6({
        code: "BAD_REQUEST",
        message: "\u064A\u062C\u0628 \u0627\u0644\u0627\u0634\u062A\u0631\u0627\u0643 \u0628\u0628\u0627\u0642\u0629 \u0623\u0648\u0644\u0627\u064B \u0642\u0628\u0644 \u0634\u0631\u0627\u0621 \u0635\u0648\u0631 \u0625\u0636\u0627\u0641\u064A\u0629"
      });
    }
    const total = await buyExtraImages(ctx.user.id, input.count);
    return { success: true, extraImages: total, cost: input.count * EXTRA_IMAGE_PRICE };
  }),
  // باقات التعبئة المتاحة (للحر/الوكالة)
  topupPackages: protectedProcedure.query(() => {
    return TOPUP_PACKAGES2.map((amount) => ({ amount }));
  }),
  // تعبئة الرصيد (للحر/الوكالة فقط) — الدفع الفعلي يُربط لاحقاً
  topup: protectedProcedure.input(z5.object({ amount: z5.number() })).mutation(async ({ ctx, input }) => {
    if (!TOPUP_PACKAGES2.includes(input.amount)) {
      throw new TRPCError6({ code: "BAD_REQUEST", message: "\u0628\u0627\u0642\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629" });
    }
    const balance = await topupCredit(ctx.user.id, input.amount);
    return { success: true, balance };
  }),
  // سجل معاملات الرصيد
  transactions: protectedProcedure.query(async ({ ctx }) => {
    return listCreditTransactions(ctx.user.id);
  }),
  // استبدال كود خصم (رصيد مجاني) — يضيف الرصيد للمحفظة
  redeemCoupon: protectedProcedure.input(z5.object({ code: z5.string().trim().min(3).max(64) })).mutation(async ({ ctx, input }) => {
    const code = input.code.trim().toUpperCase();
    const coupon = await getCouponByCode(code);
    if (!coupon || !coupon.active) {
      throw new TRPCError6({ code: "NOT_FOUND", message: "\u0643\u0648\u062F \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0623\u0648 \u0645\u0639\u0637\u0651\u0644" });
    }
    if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
      throw new TRPCError6({ code: "BAD_REQUEST", message: "\u0627\u0646\u062A\u0647\u062A \u0635\u0644\u0627\u062D\u064A\u0629 \u0647\u0630\u0627 \u0627\u0644\u0643\u0648\u062F" });
    }
    if (coupon.maxRedemptions > 0 && coupon.redeemedCount >= coupon.maxRedemptions) {
      throw new TRPCError6({ code: "BAD_REQUEST", message: "\u0628\u0644\u063A \u0647\u0630\u0627 \u0627\u0644\u0643\u0648\u062F \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 \u0644\u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645" });
    }
    if (coupon.oncePerUser) {
      const already = await hasUserRedeemed(coupon.id, ctx.user.id);
      if (already) {
        throw new TRPCError6({ code: "BAD_REQUEST", message: "\u0644\u0642\u062F \u0627\u0633\u062A\u062E\u062F\u0645\u062A \u0647\u0630\u0627 \u0627\u0644\u0643\u0648\u062F \u0645\u0633\u0628\u0642\u0627\u064B" });
      }
    }
    const amount = Number(coupon.creditAmount);
    await recordRedemption({ couponId: coupon.id, userId: ctx.user.id, code, creditAmount: amount });
    const balance = await topupCredit(ctx.user.id, amount, `\u0627\u0633\u062A\u0628\u062F\u0627\u0644 \u0643\u0648\u062F \u062E\u0635\u0645 ${code} (+${amount}$)`);
    return { success: true, balance, amount };
  })
});

// server/routers/gallery.ts
import { z as z6 } from "zod";
init_db();
var galleryRouter = router({
  // سرد التصاميم المنشورة عامّةً مع فلاتر اختيارية (النمط/النوع/المنصة).
  list: publicProcedure.input(
    z6.object({
      mode: z6.string().max(64).optional(),
      type: z6.string().max(64).optional(),
      platform: z6.string().max(64).optional(),
      limit: z6.number().min(1).max(120).optional(),
      // مؤشر التحميل التدريجي: معرّف آخر عنصر في الصفحة السابقة.
      cursor: z6.number().nullish()
    }).optional()
  ).query(async ({ input }) => {
    const pageSize = input?.limit ?? 24;
    const rows = await listPublicContents({
      mode: input?.mode,
      type: input?.type,
      platform: input?.platform,
      cursor: input?.cursor ?? null,
      limit: pageSize + 1
    });
    const hasMore = rows.length > pageSize;
    const items = hasMore ? rows.slice(0, pageSize) : rows;
    const nextCursor = hasMore ? items[items.length - 1].id : null;
    return { items, nextCursor };
  }),
  // جلب تصميم منشور واحد (الوصفة الكاملة: النمط/النوع/النبرة/الفكرة).
  item: publicProcedure.input(z6.object({ id: z6.number() })).query(async ({ input }) => {
    const c = await getPublicContent(input.id);
    return c ?? null;
  }),
  // زيادة عدّاد المشاهدات (إجراء عام، يُستدعى عند فتح بطاقة التصميم).
  view: publicProcedure.input(z6.object({ id: z6.number() })).mutation(async ({ input }) => {
    await incrementContentViews(input.id);
    return { success: true };
  })
});

// server/routers/contact.ts
import { z as z7 } from "zod";
init_db();
init_schema();
var contactRouter = router({
  submit: publicProcedure.input(
    z7.object({
      name: z7.string().trim().min(2, "\u0627\u0644\u0627\u0633\u0645 \u0645\u0637\u0644\u0648\u0628").max(80),
      email: z7.string().trim().email("\u0628\u0631\u064A\u062F \u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D").max(160),
      subject: z7.string().trim().min(2, "\u0627\u0644\u0645\u0648\u0636\u0648\u0639 \u0645\u0637\u0644\u0648\u0628").max(120),
      message: z7.string().trim().min(10, "\u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0642\u0635\u064A\u0631\u0629 \u062C\u062F\u0627\u064B").max(4e3)
    })
  ).mutation(async ({ input }) => {
    const title = `\u0631\u0633\u0627\u0644\u0629 \u062C\u062F\u064A\u062F\u0629 \u0645\u0646 \u0646\u0645\u0648\u0630\u062C \u0627\u0644\u062A\u0648\u0627\u0635\u0644: ${input.subject}`;
    const content = [
      `\u0627\u0644\u0627\u0633\u0645: ${input.name}`,
      `\u0627\u0644\u0628\u0631\u064A\u062F: ${input.email}`,
      `\u0627\u0644\u0645\u0648\u0636\u0648\u0639: ${input.subject}`,
      "",
      input.message
    ].join("\n");
    try {
      const db = await getDb();
      if (db) {
        await db.insert(contactMessages).values({
          name: input.name,
          email: input.email,
          subject: input.subject,
          message: input.message
        });
      }
    } catch (err) {
      console.error("[contact] \u0641\u0634\u0644 \u062A\u062E\u0632\u064A\u0646 \u0631\u0633\u0627\u0644\u0629 \u0627\u0644\u062A\u0648\u0627\u0635\u0644:", err);
    }
    const delivered = await notifyOwner({ title, content });
    return { success: delivered };
  })
});

// server/routers/social.ts
import { z as z8 } from "zod";
import { TRPCError as TRPCError7 } from "@trpc/server";
init_db();

// server/_core/zernio.ts
init_env();
var ZERNIO_PLATFORM_MAP = {
  instagram: "instagram",
  tiktok: "tiktok",
  twitter: "twitter",
  facebook: "facebook",
  snapchat: "snapchat",
  linkedin: "linkedin"
};
var ZERNIO_PLATFORM_REVERSE = {
  instagram: "instagram",
  tiktok: "tiktok",
  x: "twitter",
  twitter: "twitter",
  facebook: "facebook",
  snapchat: "snapchat",
  linkedin: "linkedin"
};
var ZernioError = class extends Error {
  status;
  body;
  constructor(message, status, body) {
    super(message);
    this.name = "ZernioError";
    this.status = status;
    this.body = body;
  }
};
function isConfigured() {
  return !!ENV.zernioApiKey;
}
async function zernioFetch(path3, init) {
  if (!isConfigured()) {
    throw new ZernioError("Zernio API key not configured", 500, null);
  }
  const base = ENV.zernioBaseUrl.replace(/\/$/, "");
  const url = `${base}${path3}${init?.rawQuery ? `?${init.rawQuery}` : ""}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${ENV.zernioApiKey}`,
      "Content-Type": "application/json",
      ...init?.headers ?? {}
    }
  });
  const text2 = await res.text();
  let body = null;
  try {
    body = text2 ? JSON.parse(text2) : null;
  } catch {
    body = text2;
  }
  if (!res.ok) {
    const msg = extractZernioErrorMessage(body, res.status);
    throw new ZernioError(msg, res.status, body);
  }
  return body;
}
function extractZernioErrorMessage(body, status) {
  let rawMsg = null;
  let code = null;
  if (body && typeof body === "object") {
    const b = body;
    if (typeof b.message === "string" && b.message.trim()) rawMsg = b.message;
    else if (typeof b.error === "string" && b.error.trim()) rawMsg = b.error;
    else if (b.error && typeof b.error === "object") {
      const eo = b.error;
      if (typeof eo.message === "string" && eo.message.trim()) rawMsg = eo.message;
      if (typeof eo.code === "string") code = eo.code;
    }
    if (!code && typeof b.code === "string") code = b.code;
  } else if (typeof body === "string" && body.trim()) {
    rawMsg = body;
  }
  const haystack = `${code ?? ""} ${rawMsg ?? ""}`.toLowerCase();
  if (haystack.includes("tiktok_photo_title_too_long") || haystack.includes("tiktok") && haystack.includes("90 characters") || haystack.includes("title") && haystack.includes("90")) {
    return "\u0627\u0644\u0646\u0635 \u0637\u0648\u064A\u0644 \u062C\u062F\u0627\u064B \u0644\u0645\u0646\u0634\u0648\u0631 \u062A\u064A\u0643 \u062A\u0648\u0643: \u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 90 \u062D\u0631\u0641\u0627\u064B. \u0627\u062E\u062A\u0635\u0631 \u0627\u0644\u0646\u0635 \u062B\u0645 \u0623\u0639\u062F \u0627\u0644\u0646\u0634\u0631.";
  }
  if (rawMsg) {
    return code ? `Zernio [${code}]: ${rawMsg}` : `Zernio: ${rawMsg}`;
  }
  return `Zernio request failed: ${status}`;
}
function isZernioConfigured() {
  return isConfigured();
}
async function listProfiles() {
  const data = await zernioFetch("/profiles");
  return data.profiles ?? [];
}
async function createProfile(input) {
  const data = await zernioFetch("/profiles", {
    method: "POST",
    body: JSON.stringify({ name: input.name, description: input.description })
  });
  return data.profile;
}
async function updateProfile(profileId, data) {
  await zernioFetch(`/profiles/${encodeURIComponent(profileId)}`, {
    method: "PUT",
    body: JSON.stringify(data)
  });
}
async function setProfileAsDefault(profileId) {
  try {
    await updateProfile(profileId, { isDefault: true });
  } catch (e) {
    console.warn("[zernio] setProfileAsDefault failed (non-fatal):", profileId, e instanceof Error ? e.message : e);
  }
}
async function ensureProfile(input) {
  if (input.existingProfileId) {
    const profiles = await listProfiles();
    if (profiles.some((p) => p._id === input.existingProfileId)) {
      return { profileId: input.existingProfileId, replaced: false };
    }
    console.error(
      `[zernio] ensureProfile: profile ${input.existingProfileId} not found \u2014 creating replacement`
    );
  }
  const created = await createProfile({ name: input.name });
  return { profileId: created._id, replaced: true };
}
async function listFacebookPages(input) {
  const headers = {};
  if (input.connectToken) headers["X-Connect-Token"] = input.connectToken;
  const data = await zernioFetch(
    "/connect/facebook/select-page",
    {
      rawQuery: `profileId=${encodeURIComponent(input.profileId)}&tempToken=${encodeURIComponent(input.tempToken)}`,
      headers
    }
  );
  return data.pages ?? data.data ?? [];
}
async function selectFacebookPage(input) {
  const data = await zernioFetch("/connect/facebook/select-page", {
    method: "POST",
    body: JSON.stringify({
      profileId: input.profileId,
      pageId: input.pageId,
      tempToken: input.tempToken,
      ...input.connectToken ? { connectToken: input.connectToken } : {},
      ...input.userProfile ? { userProfile: input.userProfile } : {}
    })
  });
  const account = data.account ?? data.data?.account;
  return { account, accountId: account?._id ?? data.accountId };
}
async function listSnapchatProfiles(input) {
  const headers = {};
  if (input.connectToken) headers["X-Connect-Token"] = input.connectToken;
  const data = await zernioFetch("/connect/snapchat/select-profile", {
    rawQuery: `profileId=${encodeURIComponent(input.profileId)}&tempToken=${encodeURIComponent(input.tempToken)}`,
    headers
  });
  return data.publicProfiles ?? data.public_profiles ?? data.data ?? [];
}
async function selectSnapchatProfile(input) {
  const data = await zernioFetch("/connect/snapchat/select-profile", {
    method: "POST",
    body: JSON.stringify({
      profileId: input.profileId,
      selectedPublicProfile: input.selectedPublicProfile,
      tempToken: input.tempToken,
      ...input.connectToken ? { connectToken: input.connectToken } : {},
      ...input.userProfile ? { userProfile: input.userProfile } : {},
      ...input.refreshToken ? { refreshToken: input.refreshToken } : {}
    })
  });
  const account = data.account ?? data.data?.account;
  return { account, accountId: account?._id ?? data.accountId };
}
async function listAccounts(profileId) {
  const data = await zernioFetch("/accounts", {
    rawQuery: profileId ? `profileId=${encodeURIComponent(profileId)}` : void 0
  });
  return data.accounts ?? [];
}
async function getConnectAuthUrl(input) {
  const zPlatform = ZERNIO_PLATFORM_MAP[input.platform];
  const params = new URLSearchParams({
    profileId: input.profileId,
    redirect_url: input.callbackUrl,
    headless: "true"
  });
  const data = await zernioFetch(
    `/connect/${zPlatform}`,
    { method: "GET", rawQuery: params.toString() }
  );
  const url = data.url ?? data.authUrl;
  if (!url) {
    throw new ZernioError(
      "Zernio connect did not return an OAuth url",
      502,
      data
    );
  }
  return url;
}
async function completePendingOAuth(input) {
  const data = await zernioFetch("/connect/handle-oauth-callback", {
    method: "POST",
    body: JSON.stringify({
      pendingDataToken: input.pendingDataToken,
      profileId: input.profileId
    })
  });
  const account = data.account ?? data.data?.account;
  return { account, accountId: account?._id ?? data.accountId };
}
async function createPost(input) {
  const platforms = input.targets.map((t2) => {
    const entry = {
      platform: ZERNIO_PLATFORM_MAP[t2.platform],
      accountId: t2.accountId
    };
    if (t2.platformSpecificData && Object.keys(t2.platformSpecificData).length > 0) {
      entry.platformSpecificData = t2.platformSpecificData;
    }
    return entry;
  });
  const mediaItems = (input.mediaUrls ?? []).map((url) => ({
    type: "image",
    url
  }));
  const payload = {
    content: input.content,
    platforms
  };
  if (mediaItems.length > 0) payload.mediaItems = mediaItems;
  if (input.tiktokSettings) payload.tiktokSettings = input.tiktokSettings;
  if (input.publishNow) {
    payload.publishNow = true;
  } else if (input.scheduledForIso) {
    payload.scheduledFor = input.scheduledForIso;
    payload.timezone = input.timezone ?? "UTC";
  }
  const data = await zernioFetch("/posts", {
    method: "POST",
    body: JSON.stringify(payload)
  });
  return data.post;
}
var ZERNIO_WEBHOOK_EVENTS = [
  "post.scheduled",
  "post.published",
  "post.failed",
  "post.partial",
  "account.connected",
  "account.disconnected"
];
async function getWebhookSettings() {
  try {
    const data = await zernioFetch(
      "/webhooks/settings"
    );
    return data.webhook ?? data;
  } catch (e) {
    if (e instanceof ZernioError && e.status === 404) return null;
    throw e;
  }
}
async function ensureWebhook(input) {
  const existing = await getWebhookSettings();
  const desired = {
    name: "Postaura",
    isActive: true,
    url: input.url,
    secret: input.secret,
    events: [...ZERNIO_WEBHOOK_EVENTS]
  };
  if (existing && existing._id) {
    desired._id = existing._id;
  }
  const method = existing && existing.url ? "PUT" : "POST";
  await zernioFetch("/webhooks/settings", {
    method,
    body: JSON.stringify(desired)
  });
}
function verifyWebhookSignature(rawBody, signature, secret) {
  if (!signature || !secret) return false;
  const crypto3 = __require("crypto");
  const expected = crypto3.createHmac("sha256", secret).update(rawBody).digest("hex");
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto3.timingSafeEqual(sigBuf, expBuf);
}
function accountDisplayName(acc) {
  return acc.displayName || acc.name || (acc.username ? `@${acc.username}` : "") || acc.platform;
}

// server/_core/socialDispatch.ts
init_db();
init_env();
var DispatchError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "DispatchError";
  }
};
async function dispatchPostToZernio(postId) {
  if (!isZernioConfigured()) {
    throw new DispatchError("Zernio \u063A\u064A\u0631 \u0645\u0647\u064A\u0651\u0623");
  }
  const post = await getScheduledPostById(postId);
  if (!post) throw new DispatchError("\u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F");
  if (post.status === "posted") return post.zernioPostId ?? "";
  if (post.status === "posting") {
    throw new DispatchError("\u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u0642\u064A\u062F \u0627\u0644\u0625\u0631\u0633\u0627\u0644 \u0628\u0627\u0644\u0641\u0639\u0644");
  }
  const fromStatus = post.status === "scheduled" ? "scheduled" : "queued";
  const claimed = await claimScheduledPost(postId, fromStatus);
  if (!claimed) {
    throw new DispatchError("\u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u0642\u064A\u062F \u0627\u0644\u0645\u0639\u0627\u0644\u062C\u0629 \u0645\u0646 \u0639\u0645\u0644\u064A\u0629 \u0623\u062E\u0631\u0649");
  }
  try {
    const platforms = post.platforms ? JSON.parse(post.platforms) : [];
    if (platforms.length === 0) {
      throw new DispatchError("\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0646\u0635\u0627\u062A \u0645\u062D\u062F\u062F\u0629 \u0644\u0644\u0646\u0634\u0631");
    }
    const connections = await listSocialConnections(post.userId, post.businessId ?? null);
    const accountByPlatform = new Map(
      connections.filter((c) => c.status === "connected" && c.zernioAccountId).map((c) => [c.platform, c.zernioAccountId])
    );
    const toAbsoluteUrl = (url) => {
      if (url.startsWith("http://") || url.startsWith("https://")) return url;
      const base = (ENV.appUrl || "").replace(/\/$/, "");
      if (!base) throw new DispatchError("APP_URL \u063A\u064A\u0631 \u0645\u062D\u062F\u062F \u2014 \u0644\u0627 \u064A\u0645\u0643\u0646 \u0628\u0646\u0627\u0621 \u0631\u0627\u0628\u0637 \u0645\u0637\u0644\u0642 \u0644\u0644\u0648\u0633\u0627\u0626\u0637");
      return `${base}${url.startsWith("/") ? url : `/${url}`}`;
    };
    let mediaUrls = [];
    if (post.mediaUrls) {
      try {
        const parsed = JSON.parse(post.mediaUrls);
        if (Array.isArray(parsed)) {
          mediaUrls = parsed.filter((u) => typeof u === "string" && u.length > 0).map(toAbsoluteUrl);
        }
      } catch {
      }
    }
    if (mediaUrls.length === 0 && post.imageUrl) {
      mediaUrls = [toAbsoluteUrl(post.imageUrl)];
    }
    if (mediaUrls.length === 0) {
      throw new DispatchError("\u0644\u0627 \u062A\u0648\u062C\u062F \u0635\u0648\u0631\u0629 \u0645\u0631\u062A\u0628\u0637\u0629 \u0628\u0627\u0644\u0645\u0646\u0634\u0648\u0631");
    }
    let postFormats = {};
    if (post.postFormats) {
      try {
        postFormats = JSON.parse(post.postFormats);
      } catch {
      }
    }
    let cachedDims = void 0;
    const getImageDims = async () => {
      if (cachedDims !== void 0) return cachedDims;
      const url = mediaUrls[0];
      if (!url) {
        cachedDims = null;
        return null;
      }
      try {
        const res = await fetch(url, { headers: { Range: "bytes=0-23" } });
        if (!res.ok) {
          cachedDims = null;
          return null;
        }
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length >= 24 && buf[0] === 137 && buf[1] === 80) {
          cachedDims = { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
          return cachedDims;
        }
      } catch {
      }
      cachedDims = null;
      return null;
    };
    const getPlatformSpecificData = async (p) => {
      const fmt = (postFormats[p] ?? [])[0] ?? "post";
      if (p === "instagram") {
        if (fmt === "story") return { contentType: "story" };
        if (fmt === "reel" || fmt === "reels") return { contentType: "reels" };
        if (fmt === "carousel") return { contentType: "carousel" };
        const explicit = (postFormats[p] ?? []).length > 0;
        if (!explicit) {
          const dims = await getImageDims();
          if (dims && dims.h > 0 && dims.w / dims.h < 0.6) {
            return { contentType: "story" };
          }
        }
        return void 0;
      }
      if (p === "snapchat") {
        return void 0;
      }
      if (p === "facebook") {
        if (fmt === "story") return { contentType: "story" };
        if (fmt === "reel") return { contentType: "reel" };
        return void 0;
      }
      return void 0;
    };
    const getTiktokSettings = () => {
      if (!platforms.includes("tiktok")) return void 0;
      const fmt = (postFormats["tiktok"] ?? [])[0] ?? "post";
      const isPhoto = fmt === "post" || fmt === "story" || fmt === "carousel" || fmt === "photo";
      const settings = {
        privacy_level: "PUBLIC_TO_EVERYONE",
        allow_comment: true,
        allow_duet: isPhoto ? false : true,
        allow_stitch: isPhoto ? false : true,
        auto_add_music: isPhoto ? true : false,
        video_made_with_ai: true,
        content_preview_confirmed: true,
        express_consent_given: true
      };
      if (isPhoto) {
        settings.media_type = "photo";
      }
      return settings;
    };
    const targets = [];
    const missing = [];
    for (const p of platforms) {
      const accountId = accountByPlatform.get(p);
      if (!accountId) {
        missing.push(p);
        continue;
      }
      const psd = await getPlatformSpecificData(p);
      const target = { platform: p, accountId };
      if (psd) target.platformSpecificData = psd;
      targets.push(target);
    }
    if (targets.length === 0) {
      throw new DispatchError(`\u0644\u0627 \u062A\u0648\u062C\u062F \u062D\u0633\u0627\u0628\u0627\u062A \u0645\u0631\u0628\u0648\u0637\u0629 \u0644\u0644\u0645\u0646\u0635\u0627\u062A \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629: ${missing.join(", ")}`);
    }
    const tiktokSettings = getTiktokSettings();
    const isScheduled = post.postType === "scheduled" && post.scheduledAt;
    const zPost = await createPost({
      content: post.caption ?? "",
      mediaUrls,
      targets,
      tiktokSettings,
      publishNow: !isScheduled,
      scheduledForIso: isScheduled ? new Date(post.scheduledAt).toISOString() : void 0
    });
    await updateScheduledPostStatus(postId, {
      status: isScheduled ? "scheduled" : "posted",
      zernioPostId: zPost._id ?? null,
      postedAt: isScheduled ? null : /* @__PURE__ */ new Date(),
      errorMessage: null
    });
    return zPost._id ?? "";
  } catch (e) {
    const msg = e instanceof ZernioError ? `Zernio: ${e.message}` : e instanceof Error ? e.message : String(e);
    await updateScheduledPostStatus(postId, {
      status: "failed",
      errorMessage: msg.slice(0, 500)
    });
    throw e;
  }
}

// server/routers/social.ts
init_env();

// server/_core/connectState.ts
init_env();
import { SignJWT as SignJWT2, jwtVerify as jwtVerify3 } from "jose";
var CONNECT_STATE_TTL_MS = 15 * 60 * 1e3;
var ISSUER = "postaura-connect";
function getSecret() {
  return new TextEncoder().encode(ENV.cookieSecret);
}
async function signConnectState(payload) {
  const expSeconds = Math.floor((Date.now() + CONNECT_STATE_TTL_MS) / 1e3);
  return new SignJWT2({ uid: payload.uid, bid: payload.bid, plat: payload.plat }).setProtectedHeader({ alg: "HS256", typ: "JWT" }).setIssuer(ISSUER).setIssuedAt().setExpirationTime(expSeconds).sign(getSecret());
}
async function verifyConnectState(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify3(token, getSecret(), {
      algorithms: ["HS256"],
      issuer: ISSUER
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

// server/routers/social.ts
var SUPPORTED_PLATFORMS = [
  "instagram",
  "tiktok",
  "twitter",
  "facebook",
  "snapchat",
  "linkedin"
];
var PLATFORM_ENUM = z8.enum(SUPPORTED_PLATFORMS);
function canConnect(user) {
  return isMonthlySubscriber(user);
}
var socialRouter = router({
  // قائمة المنصات مع حالة الربط + أهلية المستخدم للربط/النشر
  list: protectedProcedure.query(async ({ ctx }) => {
    const user = await getUserByOpenId(ctx.user.openId);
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
        const STALE_PENDING_MS = 2 * 60 * 1e3;
        let effectiveStatus = conn?.status ?? null;
        if (conn && conn.status === "pending" && !conn.zernioAccountId && conn.updatedAt && Date.now() - new Date(conn.updatedAt).getTime() > STALE_PENDING_MS) {
          effectiveStatus = null;
        }
        return {
          platform,
          status: effectiveStatus,
          accountName: effectiveStatus ? conn?.accountName ?? null : null,
          connected: effectiveStatus === "connected"
        };
      })
    };
  }),
  /**
   * بدء ربط منصة عبر Zernio — يتطلب اشتراكاً نشطاً.
   * يضمن وجود Profile للعلامة في Zernio، ثم يعيد رابط OAuth ليفتحه العميل.
   * بعد التصريح يعود إلى callbackUrl في موقعنا ثم نستدعي syncAccounts.
   */
  connect: protectedProcedure.input(z8.object({ platform: PLATFORM_ENUM, origin: z8.string().url() })).mutation(async ({ ctx, input }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    if (!canConnect(user)) {
      throw new TRPCError7({
        code: "FORBIDDEN",
        message: "\u0631\u0628\u0637 \u0627\u0644\u0645\u0646\u0635\u0627\u062A \u0645\u062A\u0627\u062D \u0644\u0645\u0634\u062A\u0631\u0643\u064A \u0627\u0644\u0628\u0627\u0642\u0629 \u0627\u0644\u0634\u0647\u0631\u064A\u0629. \u0627\u0634\u062A\u0631\u0643 \u0623\u0648\u0644\u0627\u064B \u0644\u062A\u0641\u0639\u064A\u0644 \u0627\u0644\u0646\u0634\u0631 \u0627\u0644\u062A\u0644\u0642\u0627\u0626\u064A."
      });
    }
    if (!isZernioConfigured()) {
      throw new TRPCError7({
        code: "PRECONDITION_FAILED",
        message: "\u062E\u062F\u0645\u0629 \u0627\u0644\u0646\u0634\u0631 \u063A\u064A\u0631 \u0645\u0647\u064A\u0651\u0623\u0629 \u062D\u0627\u0644\u064A\u0627\u064B. \u064A\u0631\u062C\u0649 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0644\u0627\u062D\u0642\u0627\u064B."
      });
    }
    const activeBrand = await getBusinessByUser(ctx.user.id);
    if (!activeBrand) {
      throw new TRPCError7({
        code: "BAD_REQUEST",
        message: "\u0623\u0646\u0634\u0626 \u0639\u0644\u0627\u0645\u062A\u0643 \u0627\u0644\u062A\u062C\u0627\u0631\u064A\u0629 \u0623\u0648\u0644\u0627\u064B \u0642\u0628\u0644 \u0631\u0628\u0637 \u0627\u0644\u062D\u0633\u0627\u0628\u0627\u062A."
      });
    }
    let profileId;
    try {
      const result = await ensureProfile({
        existingProfileId: activeBrand.zernioProfileId,
        name: activeBrand.name || `brand-${activeBrand.id}`
      });
      profileId = result.profileId;
      if (result.replaced || profileId !== activeBrand.zernioProfileId) {
        await setBusinessZernioProfile(ctx.user.id, activeBrand.id, profileId);
        if (result.replaced && activeBrand.zernioProfileId) {
          console.error(
            `[social.connect] Profile replaced for brand ${activeBrand.id}: ${activeBrand.zernioProfileId} \u2192 ${profileId}. Old connections marked as error.`
          );
        }
      }
    } catch (e) {
      const msg = e instanceof ZernioError ? e.message : "\u062A\u0639\u0630\u0651\u0631 \u062A\u0647\u064A\u0626\u0629 \u0645\u0644\u0641 \u0627\u0644\u0646\u0634\u0631";
      throw new TRPCError7({ code: "INTERNAL_SERVER_ERROR", message: msg });
    }
    await setProfileAsDefault(profileId);
    await upsertSocialConnection(ctx.user.id, input.platform, {
      status: "pending",
      businessId: activeBrand.id,
      laterProfileId: profileId
    });
    const originBase = (ENV.appUrl || input.origin).replace(/\/$/, "");
    const connectState = await signConnectState({
      uid: ctx.user.id,
      bid: activeBrand.id,
      plat: input.platform
    });
    const callbackUrl = `${originBase}/app/social?oauth=1&platform=${input.platform}&cs=${encodeURIComponent(connectState)}`;
    let authUrl;
    try {
      authUrl = await getConnectAuthUrl({
        platform: input.platform,
        profileId,
        callbackUrl
      });
    } catch (e) {
      const msg = e instanceof ZernioError ? e.message : "\u062A\u0639\u0630\u0651\u0631 \u0628\u062F\u0621 \u0631\u0628\u0637 \u0627\u0644\u062D\u0633\u0627\u0628";
      throw new TRPCError7({ code: "INTERNAL_SERVER_ERROR", message: msg });
    }
    return { success: true, authUrl, status: "pending" };
  }),
  /**
   * إتمام OAuth headless — يُستدعى بعد عودة المستخدم من المنصة.
   * يدعم:
   * - Instagram/TikTok/Twitter/LinkedIn: token مباشر → handle-oauth-callback
   * - Facebook: يُعيد needs_page_selection + قائمة الصفحات
   * - Snapchat: يُعيد needs_profile_selection + قائمة Public Profiles
   */
  completeOAuth: protectedProcedure.input(z8.object({
    token: z8.string(),
    platform: PLATFORM_ENUM,
    connectToken: z8.string().optional(),
    userProfile: z8.unknown().optional()
  })).mutation(async ({ ctx, input }) => {
    if (!isZernioConfigured()) {
      throw new TRPCError7({ code: "PRECONDITION_FAILED", message: "\u062E\u062F\u0645\u0629 \u0627\u0644\u0646\u0634\u0631 \u063A\u064A\u0631 \u0645\u0647\u064A\u0651\u0623\u0629." });
    }
    const activeBrand = await getBusinessByUser(ctx.user.id);
    if (!activeBrand?.zernioProfileId) {
      throw new TRPCError7({ code: "BAD_REQUEST", message: "\u0639\u0644\u0627\u0645\u062A\u0643 \u0627\u0644\u062A\u062C\u0627\u0631\u064A\u0629 \u063A\u064A\u0631 \u0645\u0647\u064A\u0651\u0623\u0629 \u0628\u0639\u062F." });
    }
    const profileId = activeBrand.zernioProfileId;
    await setProfileAsDefault(profileId);
    if (input.platform === "facebook") {
      let pages = [];
      try {
        pages = await listFacebookPages({
          profileId,
          tempToken: input.token,
          connectToken: input.connectToken
        });
      } catch (e) {
        console.warn("[social.completeOAuth/facebook] listFacebookPages failed:", e instanceof Error ? e.message : e);
      }
      if (pages.length > 0) {
        return {
          success: true,
          status: "needs_page_selection",
          pages,
          connectToken: input.connectToken
        };
      }
    }
    if (input.platform === "snapchat") {
      let profiles = [];
      try {
        profiles = await listSnapchatProfiles({
          profileId,
          tempToken: input.token,
          connectToken: input.connectToken
        });
      } catch (e) {
        console.warn("[social.completeOAuth/snapchat] listSnapchatProfiles failed:", e instanceof Error ? e.message : e);
      }
      if (profiles.length > 0) {
        return {
          success: true,
          status: "needs_profile_selection",
          profiles,
          connectToken: input.connectToken
        };
      }
    }
    let directConnected = false;
    try {
      const result = await completePendingOAuth({
        pendingDataToken: input.token,
        profileId
      });
      if (result.accountId || result.account) {
        const acc = result.account;
        await upsertSocialConnection(ctx.user.id, input.platform, {
          status: "connected",
          businessId: activeBrand.id,
          accountName: acc ? accountDisplayName(acc) : void 0,
          laterProfileId: profileId,
          zernioAccountId: result.accountId ?? acc?._id
        });
        directConnected = true;
      }
    } catch (e) {
      console.warn("[social.completeOAuth] handle-oauth-callback failed, falling back to listAccounts:", e instanceof Error ? e.message : e);
    }
    let syncedCount = 0;
    try {
      const accounts = await listAccounts(profileId);
      for (const acc of accounts) {
        const platform = ZERNIO_PLATFORM_REVERSE[acc.platform];
        if (!platform || !SUPPORTED_PLATFORMS.includes(platform)) continue;
        await upsertSocialConnection(ctx.user.id, platform, {
          status: "connected",
          businessId: activeBrand.id,
          accountName: accountDisplayName(acc),
          laterProfileId: profileId,
          zernioAccountId: acc._id
        });
        if (platform === input.platform) syncedCount++;
      }
    } catch (e) {
      console.warn("[social.completeOAuth] listAccounts fallback failed:", e instanceof Error ? e.message : e);
    }
    if (!directConnected && syncedCount === 0) {
      throw new TRPCError7({
        code: "BAD_REQUEST",
        message: "\u0644\u0645 \u064A\u064F\u0643\u062A\u0634\u0641 \u062D\u0633\u0627\u0628 \u0645\u0631\u0628\u0648\u0637. \u062A\u0623\u0643\u062F \u0645\u0646 \u0625\u062A\u0645\u0627\u0645 \u0627\u0644\u062A\u0635\u0631\u064A\u062D \u0648\u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B."
      });
    }
    return { success: true, status: "connected" };
  }),
  /**
   * إتمام OAuth عام (Safari-safe) — يعتمد على رمز الربط الموقّع (cs) بدل كوكي الجلسة.
   * يُستخدم عند العودة العابرة للنطاق حيث يحجب Safari ITP كوكي الجلسة.
   * يستخرج المستخدم/العلامة من الرمز الموقّع، ويطابق نفس منطق completeOAuth.
   */
  completeOAuthPublic: publicProcedure.input(z8.object({
    cs: z8.string(),
    token: z8.string().optional(),
    platform: PLATFORM_ENUM,
    connectToken: z8.string().optional()
  })).mutation(async ({ input }) => {
    const state = await verifyConnectState(input.cs);
    if (!state || state.plat !== input.platform) {
      throw new TRPCError7({ code: "UNAUTHORIZED", message: "\u0631\u0645\u0632 \u0627\u0644\u0631\u0628\u0637 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0623\u0648 \u0645\u0646\u062A\u0647\u064A. \u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629." });
    }
    if (!isZernioConfigured()) {
      throw new TRPCError7({ code: "PRECONDITION_FAILED", message: "\u062E\u062F\u0645\u0629 \u0627\u0644\u0646\u0634\u0631 \u063A\u064A\u0631 \u0645\u0647\u064A\u0651\u0623\u0629." });
    }
    const user = await getUserById(state.uid);
    if (!user) {
      throw new TRPCError7({ code: "UNAUTHORIZED", message: "\u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F." });
    }
    const activeBrand = await getBusinessByUser(user.id);
    if (!activeBrand?.zernioProfileId || activeBrand.id !== state.bid) {
      throw new TRPCError7({ code: "BAD_REQUEST", message: "\u0639\u0644\u0627\u0645\u062A\u0643 \u0627\u0644\u062A\u062C\u0627\u0631\u064A\u0629 \u063A\u064A\u0631 \u0645\u0647\u064A\u0651\u0623\u0629 \u0628\u0639\u062F." });
    }
    const profileId = activeBrand.zernioProfileId;
    await setProfileAsDefault(profileId);
    if (input.platform === "facebook" && input.token) {
      let pages = [];
      try {
        pages = await listFacebookPages({ profileId, tempToken: input.token, connectToken: input.connectToken });
      } catch (e) {
        console.warn("[social.completeOAuthPublic/facebook] listFacebookPages failed:", e instanceof Error ? e.message : e);
      }
      if (pages.length > 0) {
        return { success: true, status: "needs_page_selection", pages, connectToken: input.connectToken };
      }
    }
    if (input.platform === "snapchat" && input.token) {
      let profiles = [];
      try {
        profiles = await listSnapchatProfiles({ profileId, tempToken: input.token, connectToken: input.connectToken });
      } catch (e) {
        console.warn("[social.completeOAuthPublic/snapchat] listSnapchatProfiles failed:", e instanceof Error ? e.message : e);
      }
      if (profiles.length > 0) {
        return { success: true, status: "needs_profile_selection", profiles, connectToken: input.connectToken };
      }
    }
    let directConnected = false;
    if (input.token) {
      try {
        const result = await completePendingOAuth({ pendingDataToken: input.token, profileId });
        if (result.accountId || result.account) {
          const acc = result.account;
          await upsertSocialConnection(user.id, input.platform, {
            status: "connected",
            businessId: activeBrand.id,
            accountName: acc ? accountDisplayName(acc) : void 0,
            laterProfileId: profileId,
            zernioAccountId: result.accountId ?? acc?._id
          });
          directConnected = true;
        }
      } catch (e) {
        console.warn("[social.completeOAuthPublic] handle-oauth-callback failed, falling back to listAccounts:", e instanceof Error ? e.message : e);
      }
    }
    let syncedCount = 0;
    const sleep2 = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let attempt = 0; attempt < 4 && syncedCount === 0; attempt++) {
      if (attempt > 0) await sleep2(1500);
      try {
        const accounts = await listAccounts(profileId);
        for (const acc of accounts) {
          const platform = ZERNIO_PLATFORM_REVERSE[acc.platform];
          if (!platform || !SUPPORTED_PLATFORMS.includes(platform)) continue;
          await upsertSocialConnection(user.id, platform, {
            status: "connected",
            businessId: activeBrand.id,
            accountName: accountDisplayName(acc),
            laterProfileId: profileId,
            zernioAccountId: acc._id
          });
          if (platform === input.platform) syncedCount++;
        }
      } catch (e) {
        console.warn("[social.completeOAuthPublic] listAccounts fallback failed:", e instanceof Error ? e.message : e);
      }
    }
    if (!directConnected && syncedCount === 0) {
      throw new TRPCError7({ code: "BAD_REQUEST", message: "\u0644\u0645 \u064A\u064F\u0643\u062A\u0634\u0641 \u062D\u0633\u0627\u0628 \u0645\u0631\u0628\u0648\u0637. \u062A\u0623\u0643\u062F \u0645\u0646 \u0625\u062A\u0645\u0627\u0645 \u0627\u0644\u062A\u0635\u0631\u064A\u062D \u0648\u062D\u0627\u0648\u0644 \u0645\u062C\u062F\u062F\u0627\u064B." });
    }
    return { success: true, status: "connected" };
  }),
  /**
   * إتمام ربط Facebook بعد اختيار الصفحة (المرحلة الثانية).
   */
  completeFacebookPage: protectedProcedure.input(z8.object({
    pageId: z8.string(),
    tempToken: z8.string(),
    connectToken: z8.string().optional(),
    userProfile: z8.unknown().optional()
  })).mutation(async ({ ctx, input }) => {
    if (!isZernioConfigured()) {
      throw new TRPCError7({ code: "PRECONDITION_FAILED", message: "\u062E\u062F\u0645\u0629 \u0627\u0644\u0646\u0634\u0631 \u063A\u064A\u0631 \u0645\u0647\u064A\u0651\u0623\u0629." });
    }
    const activeBrand = await getBusinessByUser(ctx.user.id);
    if (!activeBrand?.zernioProfileId) {
      throw new TRPCError7({ code: "BAD_REQUEST", message: "\u0639\u0644\u0627\u0645\u062A\u0643 \u0627\u0644\u062A\u062C\u0627\u0631\u064A\u0629 \u063A\u064A\u0631 \u0645\u0647\u064A\u0651\u0623\u0629 \u0628\u0639\u062F." });
    }
    const profileId = activeBrand.zernioProfileId;
    await setProfileAsDefault(profileId);
    const result = await selectFacebookPage({
      profileId,
      pageId: input.pageId,
      tempToken: input.tempToken,
      connectToken: input.connectToken,
      userProfile: input.userProfile
    });
    if (!result.accountId && !result.account) {
      throw new TRPCError7({ code: "BAD_REQUEST", message: "\u0644\u0645 \u064A\u064F\u0639\u062F Zernio \u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u062D\u0633\u0627\u0628 \u0628\u0639\u062F \u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u0635\u0641\u062D\u0629." });
    }
    const acc = result.account;
    await upsertSocialConnection(ctx.user.id, "facebook", {
      status: "connected",
      businessId: activeBrand.id,
      accountName: acc ? accountDisplayName(acc) : void 0,
      laterProfileId: profileId,
      zernioAccountId: result.accountId ?? acc?._id
    });
    return { success: true, status: "connected" };
  }),
  /**
   * إتمام ربط Snapchat بعد اختيار الـ Public Profile (المرحلة الثانية).
   */
  completeSnapchatProfile: protectedProcedure.input(z8.object({
    selectedProfile: z8.object({ id: z8.string(), name: z8.string().optional(), username: z8.string().optional() }),
    tempToken: z8.string(),
    connectToken: z8.string().optional(),
    userProfile: z8.unknown().optional(),
    refreshToken: z8.string().optional()
  })).mutation(async ({ ctx, input }) => {
    if (!isZernioConfigured()) {
      throw new TRPCError7({ code: "PRECONDITION_FAILED", message: "\u062E\u062F\u0645\u0629 \u0627\u0644\u0646\u0634\u0631 \u063A\u064A\u0631 \u0645\u0647\u064A\u0651\u0623\u0629." });
    }
    const activeBrand = await getBusinessByUser(ctx.user.id);
    if (!activeBrand?.zernioProfileId) {
      throw new TRPCError7({ code: "BAD_REQUEST", message: "\u0639\u0644\u0627\u0645\u062A\u0643 \u0627\u0644\u062A\u062C\u0627\u0631\u064A\u0629 \u063A\u064A\u0631 \u0645\u0647\u064A\u0651\u0623\u0629 \u0628\u0639\u062F." });
    }
    const profileId = activeBrand.zernioProfileId;
    await setProfileAsDefault(profileId);
    const result = await selectSnapchatProfile({
      profileId,
      selectedPublicProfile: input.selectedProfile,
      tempToken: input.tempToken,
      connectToken: input.connectToken,
      userProfile: input.userProfile,
      refreshToken: input.refreshToken
    });
    if (!result.accountId && !result.account) {
      throw new TRPCError7({ code: "BAD_REQUEST", message: "\u0644\u0645 \u064A\u064F\u0639\u062F Zernio \u0645\u0639\u0631\u0651\u0641 \u0627\u0644\u062D\u0633\u0627\u0628 \u0628\u0639\u062F \u0627\u062E\u062A\u064A\u0627\u0631 \u0627\u0644\u0628\u0631\u0648\u0641\u0627\u064A\u0644." });
    }
    const acc = result.account;
    await upsertSocialConnection(ctx.user.id, "snapchat", {
      status: "connected",
      businessId: activeBrand.id,
      accountName: acc ? accountDisplayName(acc) : void 0,
      laterProfileId: profileId,
      zernioAccountId: result.accountId ?? acc?._id
    });
    return { success: true, status: "connected" };
  }),
  /**
   * مزامنة الحسابات المربوطة من Zernio بعد عودة العميل من تدفّق OAuth.
   * نجلب حسابات Profile الخاصة بالعلامة ونحدّث socialConnections بمعرّف الحساب واسمه.
   */
  syncAccounts: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    if (!canConnect(user)) {
      throw new TRPCError7({ code: "FORBIDDEN", message: "\u0647\u0630\u0647 \u0627\u0644\u0645\u064A\u0632\u0629 \u0644\u0645\u0634\u062A\u0631\u0643\u064A \u0627\u0644\u0628\u0627\u0642\u0629." });
    }
    if (!isZernioConfigured()) {
      throw new TRPCError7({ code: "PRECONDITION_FAILED", message: "\u062E\u062F\u0645\u0629 \u0627\u0644\u0646\u0634\u0631 \u063A\u064A\u0631 \u0645\u0647\u064A\u0651\u0623\u0629." });
    }
    const activeBrand = await getBusinessByUser(ctx.user.id);
    if (!activeBrand?.zernioProfileId) {
      return { success: true, synced: 0 };
    }
    let accounts;
    try {
      accounts = await listAccounts(activeBrand.zernioProfileId);
    } catch (e) {
      const msg = e instanceof ZernioError ? e.message : "\u062A\u0639\u0630\u0651\u0631 \u062C\u0644\u0628 \u0627\u0644\u062D\u0633\u0627\u0628\u0627\u062A";
      throw new TRPCError7({ code: "INTERNAL_SERVER_ERROR", message: msg });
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
        zernioAccountId: acc._id
      });
      synced += 1;
    }
    return { success: true, synced };
  }),
  // فك ربط منصة (محلياً في المصمم؛ لا يحذف الحساب من Zernio)
  disconnect: protectedProcedure.input(z8.object({ platform: PLATFORM_ENUM })).mutation(async ({ ctx, input }) => {
    const activeBrand = await getBusinessByUser(ctx.user.id);
    await removeSocialConnection(ctx.user.id, input.platform, activeBrand?.id ?? null);
    return { success: true };
  }),
  /**
   * إلغاء ربط لم يكتمل (الطبقة 1): تستدعيه الواجهة عند فشل/إلغاء OAuth.
   * يحذف السجل فقط إن كان لا يزال pending وبلا حساب Zernio فعلي —
   * فلا تظهر «قيد الربط» ويعود زر «اضغط للربط» فوراً. لا يمسّ الروابط المكتملة.
   */
  cancelConnect: protectedProcedure.input(z8.object({ platform: PLATFORM_ENUM })).mutation(async ({ ctx, input }) => {
    const activeBrand = await getBusinessByUser(ctx.user.id);
    const connections = await listSocialConnections(ctx.user.id, activeBrand?.id ?? null);
    const conn = connections.find((c) => c.platform === input.platform);
    if (conn && conn.status === "pending" && !conn.zernioAccountId) {
      await removeSocialConnection(ctx.user.id, input.platform, activeBrand?.id ?? null);
      return { success: true, cleaned: true };
    }
    return { success: true, cleaned: false };
  }),
  // ضبط تفضيل إشعار اكتمال التوليد
  setNotify: protectedProcedure.input(z8.object({ enabled: z8.boolean() })).mutation(async ({ ctx, input }) => {
    await setNotifyOnComplete(ctx.user.id, input.enabled);
    return { success: true, enabled: input.enabled };
  }),
  /**
   * نشر الآن / جدولة صورة مولّدة إلى وسائل التواصل عبر Zernio.
   * حصري للمشتركين. يحفظ caption + المنصات + وقت النشر، ثم:
   * - النشر الفوري: يُدفع مباشرةً إلى Zernio الآن (publishNow).
   * - الجدولة: يُرسل إلى Zernio بوقت scheduledFor.
   * عند تعذّر الدفع الفوري لا نفشل الطلب — يبقى queued ويلتقطه Heartbeat.
   */
  publish: protectedProcedure.input(
    z8.object({
      contentId: z8.number().int(),
      caption: z8.string().max(2200).optional().nullable(),
      platforms: z8.array(PLATFORM_ENUM).min(1),
      postFormats: z8.record(z8.string(), z8.array(z8.string())).optional().nullable(),
      postType: z8.enum(["now", "scheduled"]),
      scheduledAt: z8.number().int().optional().nullable()
      // Unix ms
    })
  ).mutation(async ({ ctx, input }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    if (!canConnect(user)) {
      throw new TRPCError7({
        code: "FORBIDDEN",
        message: "\u0627\u0644\u0646\u0634\u0631 \u0648\u0627\u0644\u062C\u062F\u0648\u0644\u0629 \u0645\u062A\u0627\u062D\u0627\u0646 \u0644\u0645\u0634\u062A\u0631\u0643\u064A \u0627\u0644\u0628\u0627\u0642\u0629 \u0627\u0644\u0634\u0647\u0631\u064A\u0629 \u0641\u0642\u0637. \u064A\u062C\u0628 \u0627\u0644\u0627\u0634\u062A\u0631\u0627\u0643 \u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645 \u0647\u0630\u064A\u0646 \u0627\u0644\u062E\u064A\u0627\u0631\u064A\u0646."
      });
    }
    const content = await getContent(ctx.user.id, input.contentId);
    if (!content) {
      throw new TRPCError7({ code: "NOT_FOUND", message: "\u0627\u0644\u062A\u0635\u0645\u064A\u0645 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
    }
    if (!content.resultImageUrl) {
      throw new TRPCError7({ code: "BAD_REQUEST", message: "\u0644\u0645 \u062A\u0643\u062A\u0645\u0644 \u0635\u0648\u0631\u0629 \u0647\u0630\u0627 \u0627\u0644\u062A\u0635\u0645\u064A\u0645 \u0628\u0639\u062F." });
    }
    if (input.postType === "scheduled") {
      if (!input.scheduledAt) {
        throw new TRPCError7({ code: "BAD_REQUEST", message: "\u064A\u0631\u062C\u0649 \u062A\u062D\u062F\u064A\u062F \u0648\u0642\u062A \u0627\u0644\u062C\u062F\u0648\u0644\u0629" });
      }
      if (input.scheduledAt <= Date.now()) {
        throw new TRPCError7({ code: "BAD_REQUEST", message: "\u0648\u0642\u062A \u0627\u0644\u062C\u062F\u0648\u0644\u0629 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u0641\u064A \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644." });
      }
    }
    if (input.platforms.includes("snapchat")) {
      throw new TRPCError7({ code: "BAD_REQUEST", message: "\u0627\u0644\u0646\u0634\u0631 \u0639\u0644\u0649 Snapchat \u0642\u064A\u062F \u0627\u0644\u062A\u0637\u0648\u064A\u0631 \u0648\u0633\u064A\u0643\u0648\u0646 \u0645\u062A\u0627\u062D\u0627\u064B \u0642\u0631\u064A\u0628\u0627\u064B." });
    }
    const imageSize = getImageSizeFromGenerationPlatform(content.platform);
    const incompatible = input.platforms.filter(
      (p) => !isPlatformCompatible(p, imageSize)
    );
    if (incompatible.length > 0) {
      throw new TRPCError7({
        code: "BAD_REQUEST",
        message: `\u0642\u064A\u0627\u0633 \u0627\u0644\u0635\u0648\u0631\u0629 \u063A\u064A\u0631 \u0645\u062A\u0648\u0627\u0641\u0642 \u0645\u0639 \u0647\u0630\u0647 \u0627\u0644\u0645\u0646\u0635\u0627\u062A: ${incompatible.join(", ")}. \u0648\u0644\u0651\u062F \u0628\u0627\u0644\u0642\u064A\u0627\u0633 \u0627\u0644\u0645\u0646\u0627\u0633\u0628 \u0644\u0644\u0646\u0634\u0631 \u0639\u0644\u064A\u0647\u0627.`
      });
    }
    if (input.postFormats) {
      const badFormatPlatforms = [];
      for (const [plat, fmts] of Object.entries(input.postFormats)) {
        for (const f of fmts) {
          if (!isPostFormatCompatible(f, imageSize, plat)) {
            badFormatPlatforms.push(`${plat}:${f}`);
          }
        }
      }
      if (badFormatPlatforms.length > 0) {
        throw new TRPCError7({
          code: "BAD_REQUEST",
          message: `\u0634\u0643\u0644 \u0627\u0644\u0646\u0634\u0631 \u0644\u0627 \u064A\u0646\u0627\u0633\u0628 \u0642\u064A\u0627\u0633 \u0627\u0644\u0635\u0648\u0631\u0629: ${badFormatPlatforms.join(", ")}. \u0644\u0643\u0644 \u0645\u0646\u0635\u0629 \u0642\u064A\u0627\u0633\u0647\u0627: \u0633\u062A\u0648\u0631\u064A/\u0631\u064A\u0644\u0632 = 9:16\u060C \u0645\u0646\u0634\u0648\u0631 \u0627\u0646\u0633\u062A\u0642\u0631\u0627\u0645 = 4:5\u060C \u0648\u0645\u0646\u0634\u0648\u0631 \u062A\u064A\u0643 \u062A\u0648\u0643 = 9:16 \u0623\u0648 4:5. \u0648\u0644\u0651\u062F \u0628\u0627\u0644\u0642\u064A\u0627\u0633 \u0627\u0644\u0645\u0646\u0627\u0633\u0628 \u0623\u0648 \u0627\u062E\u062A\u0631 \u0634\u0643\u0644\u0627\u064B \u064A\u0637\u0627\u0628\u0642 \u0642\u064A\u0627\u0633 \u0627\u0644\u062A\u0635\u0645\u064A\u0645.`
        });
      }
    }
    const TIKTOK_CAPTION_MAX = 90;
    const isTiktokPost = input.platforms.includes("tiktok") && (imageSize === "portrait_16_9" || imageSize === "portrait_4_5");
    if (isTiktokPost && input.caption && input.caption.length > TIKTOK_CAPTION_MAX) {
      throw new TRPCError7({
        code: "BAD_REQUEST",
        message: `\u0644\u0627 \u064A\u0645\u0643\u0646 \u0627\u0644\u0646\u0634\u0631: \u0627\u0644\u0646\u0635 \u064A\u062A\u062C\u0627\u0648\u0632 ${TIKTOK_CAPTION_MAX} \u062D\u0631\u0641\u0627\u064B. \u0645\u0646\u0634\u0648\u0631 \u062A\u064A\u0643 \u062A\u0648\u0643 \u064A\u0633\u0645\u062D \u0628\u0640 ${TIKTOK_CAPTION_MAX} \u062D\u0631\u0641\u0627\u064B \u0643\u062D\u062F \u0623\u0642\u0635\u0649 \u0644\u0644\u0646\u0635. \u0627\u0644\u0646\u0635 \u0627\u0644\u062D\u0627\u0644\u064A ${input.caption.length} \u062D\u0631\u0641\u0627\u064B \u2014 \u0627\u062E\u062A\u0635\u0631\u0647 \u0644\u0644\u0646\u0634\u0631.`
      });
    }
    const activeBrand = await getBusinessByUser(ctx.user.id);
    const connections = await listSocialConnections(ctx.user.id, activeBrand?.id ?? null);
    const connectedMap = new Map(
      connections.filter((c) => c.status === "connected" && c.zernioAccountId).map((c) => [c.platform, c.zernioAccountId])
    );
    const unconnected = input.platforms.filter((p) => !connectedMap.has(p));
    if (unconnected.length > 0) {
      throw new TRPCError7({
        code: "BAD_REQUEST",
        message: `\u0627\u0631\u0628\u0637 \u0647\u0630\u0647 \u0627\u0644\u0645\u0646\u0635\u0627\u062A \u0623\u0648\u0644\u0627\u064B \u0642\u0628\u0644 \u0627\u0644\u0646\u0634\u0631: ${unconnected.join(", ")}.`
      });
    }
    const mediaUrls = collectPostMediaUrls({
      type: content.type,
      resultImageUrl: content.resultImageUrl,
      carouselSlides: content.carouselSlides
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
      status: "queued"
    });
    let dispatched = false;
    let dispatchError = null;
    if (post?.id) {
      try {
        await dispatchPostToZernio(post.id);
        dispatched = true;
      } catch (e) {
        dispatchError = e instanceof Error ? e.message : String(e);
      }
    }
    return {
      success: true,
      postId: post?.id,
      dispatched,
      message: dispatched ? input.postType === "now" ? "\u062A\u0645 \u0646\u0634\u0631 \u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u0628\u0646\u062C\u0627\u062D \u0639\u0628\u0631 \u062D\u0633\u0627\u0628\u0627\u062A\u0643 \u0627\u0644\u0645\u0631\u0628\u0648\u0637\u0629." : "\u062A\u0645\u062A \u062C\u062F\u0648\u0644\u0629 \u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u0628\u0646\u062C\u0627\u062D. \u0633\u064A\u064F\u0646\u0634\u0631 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B \u0641\u064A \u0627\u0644\u0648\u0642\u062A \u0627\u0644\u0645\u062D\u062F\u062F." : "\u062A\u0645 \u0627\u0633\u062A\u0644\u0627\u0645 \u0637\u0644\u0628\u0643 \u0648\u0647\u0648 \u0641\u064A \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0625\u0631\u0633\u0627\u0644. \u0633\u064A\u064F\u0639\u0627\u0644\u064E\u062C \u062E\u0644\u0627\u0644 \u0644\u062D\u0638\u0627\u062A.",
      dispatchError: dispatched ? void 0 : dispatchError ?? void 0
    };
  }),
  /**
   * تسجيل/تحديث webhook لدى Zernio ليشير إلى موقعنا (idempotent).
   * يُستدعى من الواجهة (يمرّر origin) عند فتح صفحة المنشورات أو الربط.
   * فشل التسجيل لا يكسر التجربة — المزامنة عند فتح الصفحة تبقى احتياطاً.
   */
  registerWebhook: protectedProcedure.input(z8.object({ origin: z8.string().url() })).mutation(async ({ ctx, input }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    if (!canConnect(user)) {
      return { success: false, reason: "not_eligible" };
    }
    if (!isZernioConfigured() || !ENV.zernioWebhookSecret) {
      return { success: false, reason: "not_configured" };
    }
    try {
      await ensureWebhook({
        url: `${input.origin}/api/webhooks/zernio`,
        secret: ENV.zernioWebhookSecret
      });
      return { success: true };
    } catch (e) {
      const msg = e instanceof ZernioError ? e.message : String(e);
      return { success: false, reason: "error", message: msg };
    }
  }),
  // قائمة المنشورات المجدولة/المنشورة للمستخدم (للعلامة النشطة، اختيارياً مفلترة بتصميم محدّد)
  listPosts: protectedProcedure.input(z8.object({ contentId: z8.number().int().optional() }).optional()).query(async ({ ctx, input }) => {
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
  retryPost: protectedProcedure.input(z8.object({ postId: z8.number().int() })).mutation(async ({ ctx, input }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    if (!canConnect(user)) {
      throw new TRPCError7({ code: "FORBIDDEN", message: "\u0647\u0630\u0647 \u0627\u0644\u0645\u064A\u0632\u0629 \u0644\u0645\u0634\u062A\u0631\u0643\u064A \u0627\u0644\u0628\u0627\u0642\u0629." });
    }
    const post = await getScheduledPostById(input.postId, ctx.user.id);
    if (!post) {
      throw new TRPCError7({ code: "NOT_FOUND", message: "\u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F." });
    }
    if (post.status === "posted") {
      return { success: true, dispatched: true, message: "\u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u0645\u0646\u0634\u0648\u0631 \u0628\u0627\u0644\u0641\u0639\u0644." };
    }
    await updateScheduledPostStatus(input.postId, { status: "queued", errorMessage: null });
    let dispatched = false;
    let dispatchError = null;
    try {
      await dispatchPostToZernio(input.postId);
      dispatched = true;
    } catch (e) {
      dispatchError = e instanceof Error ? e.message : String(e);
    }
    return {
      success: true,
      dispatched,
      message: dispatched ? "\u062A\u0645\u062A \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0628\u0646\u062C\u0627\u062D." : "\u062A\u0639\u0630\u0651\u0631\u062A \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629\u060C \u0648\u0633\u064A\u064F\u0639\u0627\u062F \u0627\u0644\u062A\u0642\u0627\u0637 \u0627\u0644\u0645\u0646\u0634\u0648\u0631 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B \u0644\u0627\u062D\u0642\u0627\u064B.",
      dispatchError: dispatched ? void 0 : dispatchError ?? void 0
    };
  })
});

// server/routers/push.ts
import { z as z9 } from "zod";
init_db();
init_webpush();
var pushRouter = router({
  // المفتاح العام متاح للجميع (غير سرّي).
  publicKey: publicProcedure.query(() => {
    return { publicKey: process.env.VAPID_PUBLIC_KEY ?? "" };
  }),
  subscribe: protectedProcedure.input(
    z9.object({
      endpoint: z9.string().min(1),
      p256dh: z9.string().min(1),
      auth: z9.string().min(1)
    })
  ).mutation(async ({ ctx, input }) => {
    await savePushSubscription({
      userId: ctx.user.id,
      endpoint: input.endpoint,
      p256dh: input.p256dh,
      auth: input.auth
    });
    return { success: true };
  }),
  unsubscribe: protectedProcedure.input(z9.object({ endpoint: z9.string().min(1) })).mutation(async ({ input }) => {
    await deletePushSubscription(input.endpoint);
    return { success: true };
  }),
  // حالة الاشتراك على الخادم (عدد الأجهزة المسجّلة لهذا المستخدم).
  status: protectedProcedure.query(async ({ ctx }) => {
    const subs = await listPushSubscriptionsForUser(ctx.user.id);
    return { deviceCount: subs.length };
  }),
  // إشعار تجريبي للتأكد من وصول Push للجهاز.
  sendTest: protectedProcedure.mutation(async ({ ctx }) => {
    const delivered = await sendPushToUser(ctx.user.id, {
      title: "\u062A\u062C\u0631\u0628\u0629 \u0627\u0644\u0625\u0634\u0639\u0627\u0631\u0627\u062A",
      body: "\u0648\u0635\u0644\u0643 \u0647\u0630\u0627 \u0627\u0644\u0625\u0634\u0639\u0627\u0631 \u0628\u0646\u062C\u0627\u062D \u2014 \u0633\u062A\u0635\u0644\u0643 \u0625\u0634\u0639\u0627\u0631\u0627\u062A \u0627\u0643\u062A\u0645\u0627\u0644 \u062A\u0635\u0627\u0645\u064A\u0645\u0643 \u0647\u0643\u0630\u0627.",
      url: "/app/studio",
      tag: "test"
    });
    return { delivered };
  })
});

// server/routers/payments.ts
import { z as z10 } from "zod";
import { TRPCError as TRPCError8 } from "@trpc/server";
init_db();

// server/_core/myfatoorah.ts
init_env();
var TIMEOUT_MS = 2e4;
function assertConfigured() {
  if (!ENV.myfatoorahApiKey) {
    throw new Error("MyFatoorah API key is not configured (MYFATOORAH_API_KEY).");
  }
}
async function mfFetch(path3, body) {
  assertConfigured();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${ENV.myfatoorahBaseUrl.replace(/\/$/, "")}${path3}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ENV.myfatoorahApiKey}`
      },
      body: JSON.stringify(body),
      signal: controller.signal
    });
    const text2 = await res.text();
    let json;
    try {
      json = text2 ? JSON.parse(text2) : {};
    } catch {
      throw new Error(`MyFatoorah returned non-JSON response (${res.status}): ${text2.slice(0, 300)}`);
    }
    if (!res.ok || json?.IsSuccess === false) {
      const msg = json?.Message || json?.ValidationErrors?.map((e) => `${e.Name}: ${e.Error}`).join("; ") || `HTTP ${res.status}`;
      throw new Error(`MyFatoorah error: ${msg}`);
    }
    return json;
  } finally {
    clearTimeout(timer);
  }
}
async function sendPayment(args) {
  const body = {
    CustomerName: args.customerName.slice(0, 100) || "Customer",
    NotificationOption: "LNK",
    // رابط الدفع (لا نرسل SMS/Email تلقائياً)
    InvoiceValue: Number(args.amount.toFixed(2)),
    DisplayCurrencyIso: "USD",
    CustomerReference: args.customerReference,
    UserDefinedField: args.userDefinedField ?? "",
    CallBackUrl: args.callbackUrl,
    ErrorUrl: args.errorUrl,
    Language: args.language ?? "AR",
    ...args.customerEmail ? { CustomerEmail: args.customerEmail } : {}
  };
  const json = await mfFetch("/v2/SendPayment", body);
  const data = json?.Data ?? {};
  if (!data.InvoiceId || !data.InvoiceURL) {
    throw new Error("MyFatoorah SendPayment: missing InvoiceId/InvoiceURL in response.");
  }
  return {
    invoiceId: String(data.InvoiceId),
    paymentUrl: String(data.InvoiceURL)
  };
}
async function getPaymentStatus(key, keyType = "PaymentId") {
  const json = await mfFetch("/v2/GetPaymentStatus", { Key: key, KeyType: keyType });
  const data = json?.Data ?? {};
  const status = data.InvoiceStatus ?? "Pending";
  return {
    invoiceId: String(data.InvoiceId ?? ""),
    invoiceStatus: status,
    isPaid: status === "Paid",
    invoiceValue: Number(data.InvoiceValue ?? 0),
    displayCurrency: String(data.DisplayCurrencyIso ?? data.InvoiceDisplayValue ?? ""),
    customerReference: data.CustomerReference != null ? String(data.CustomerReference) : null,
    userDefinedField: data.UserDefinedField != null ? String(data.UserDefinedField) : null,
    recurringId: data.RecurringId != null ? String(data.RecurringId) : null,
    raw: data
  };
}
async function initiatePayment(amount) {
  const json = await mfFetch("/v2/InitiatePayment", {
    InvoiceAmount: Number(amount.toFixed(2)),
    CurrencyIso: "USD"
  });
  const methods = json?.Data?.PaymentMethods ?? [];
  return methods.map((m) => ({
    paymentMethodId: Number(m.PaymentMethodId),
    paymentMethodEn: String(m.PaymentMethodEn ?? ""),
    paymentMethodAr: String(m.PaymentMethodAr ?? ""),
    paymentMethodCode: String(m.PaymentMethodCode ?? ""),
    isDirectPayment: Boolean(m.IsDirectPayment),
    serviceCharge: Number(m.ServiceCharge ?? 0),
    totalAmount: Number(m.TotalAmount ?? 0),
    currencyIso: String(m.CurrencyIso ?? "USD")
  }));
}
function pickRecurringMethod(methods) {
  const vm = methods.filter((m) => m.paymentMethodCode.toLowerCase() === "vm");
  return vm.find((m) => !m.isDirectPayment) ?? vm[0];
}
async function executeRecurringPayment(args) {
  const body = {
    PaymentMethodId: args.paymentMethodId,
    InvoiceValue: Number(args.amount.toFixed(2)),
    DisplayCurrencyIso: "USD",
    CustomerName: args.customerName.slice(0, 100) || "Customer",
    CustomerReference: args.customerReference,
    UserDefinedField: args.userDefinedField ?? "",
    CallBackUrl: args.callbackUrl,
    ErrorUrl: args.errorUrl,
    Language: args.language ?? "AR",
    ...args.customerEmail ? { CustomerEmail: args.customerEmail } : {},
    RecurringModel: {
      RecurringType: "Monthly",
      Iteration: args.recurringIterations ?? 0,
      RetryCount: args.recurringRetryCount ?? 5
    }
  };
  const json = await mfFetch("/v2/ExecutePayment", body);
  const data = json?.Data ?? {};
  if (!data.InvoiceId || !data.PaymentURL) {
    throw new Error("MyFatoorah ExecutePayment: missing InvoiceId/PaymentURL in response.");
  }
  return {
    invoiceId: String(data.InvoiceId),
    paymentUrl: String(data.PaymentURL),
    recurringId: data.RecurringId != null ? String(data.RecurringId) : null
  };
}
async function getRecurringPayments() {
  assertConfigured();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${ENV.myfatoorahBaseUrl.replace(/\/$/, "")}/v2/GetRecurringPayment`, {
      method: "GET",
      headers: { Authorization: `Bearer ${ENV.myfatoorahApiKey}` },
      signal: controller.signal
    });
    const text2 = await res.text();
    let json;
    try {
      json = text2 ? JSON.parse(text2) : {};
    } catch {
      throw new Error(`MyFatoorah GetRecurringPayment non-JSON (${res.status}): ${text2.slice(0, 300)}`);
    }
    if (!res.ok || json?.IsSuccess === false) {
      throw new Error(`MyFatoorah GetRecurringPayment error: ${json?.Message ?? `HTTP ${res.status}`}`);
    }
    const list = json?.Data?.RecurringPayment ?? json?.Data?.RecurringPayments ?? [];
    return list.map((r) => ({
      recurringId: String(r.RecurringId ?? ""),
      recurringStatus: String(r.RecurringStatus ?? r.Status ?? ""),
      isActive: Boolean(r.IsActive ?? String(r.RecurringStatus ?? "") === "Active"),
      executedTimes: Number(r.ExecutedTimes ?? r.SuccessIterations ?? 0),
      lastPayDate: r.LastPayDate != null ? String(r.LastPayDate) : null,
      nextPayDate: r.NextPayDate != null ? String(r.NextPayDate) : null,
      raw: r
    }));
  } finally {
    clearTimeout(timer);
  }
}
async function getRecurringStatus(recurringId) {
  const all = await getRecurringPayments();
  return all.find((r) => r.recurringId === recurringId) ?? null;
}
async function cancelRecurringPayment(recurringId) {
  const json = await mfFetch(
    `/v2/CancelRecurringPayment?recurringId=${encodeURIComponent(recurringId)}`,
    {}
  );
  return json?.IsSuccess !== false;
}

// server/_core/fulfillPayment.ts
init_db();
init_plans();
var PLAN_TIERS2 = new Set(PLANS.map((p) => p.tier));
async function applyFulfillment(userId, purpose, amount, meta, payment) {
  if (purpose === "subscription" || purpose === "subscription_recurring") {
    if (!meta.tier || !meta.cycle || !PLAN_TIERS2.has(meta.tier)) {
      throw new Error("\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0627\u0634\u062A\u0631\u0627\u0643 \u0646\u0627\u0642\u0635\u0629 \u0641\u064A \u0627\u0644\u062F\u0641\u0639\u0629");
    }
    const recurringId = meta.recurringId ?? payment?.recurringId ?? null;
    await activateSubscription(userId, meta.tier, meta.cycle, {
      recurringId,
      action: meta.action,
      carryOverImages: meta.carryOverImages
    });
  } else if (purpose === "topup") {
    await topupCredit(userId, amount, `\u062A\u0639\u0628\u0626\u0629 \u0631\u0635\u064A\u062F ${amount}$ \u0639\u0628\u0631 MyFatoorah`);
  } else if (purpose === "extra_images") {
    const count = meta.count ?? Math.round(amount / EXTRA_IMAGE_PRICE);
    await buyExtraImages(userId, count);
  }
}
async function verifyAndFulfillPayment(paymentId, gatewayPaymentId, expectedUserId) {
  const payment = await getPaymentById(paymentId);
  if (!payment) return { status: "not_found" };
  if (expectedUserId != null && payment.userId !== expectedUserId) {
    return { status: "not_found" };
  }
  if (payment.fulfilled) return { status: "paid", alreadyFulfilled: true };
  let statusRes;
  if (gatewayPaymentId) {
    statusRes = await getPaymentStatus(gatewayPaymentId, "PaymentId");
  } else if (payment.invoiceId) {
    statusRes = await getPaymentStatus(payment.invoiceId, "InvoiceId");
  } else {
    throw new Error("\u0644\u0627 \u064A\u0648\u062C\u062F \u0645\u0639\u0631\u0651\u0641 \u0644\u0644\u062A\u062D\u0642\u0642");
  }
  if (gatewayPaymentId && !payment.gatewayPaymentId) {
    await updatePayment(payment.id, { gatewayPaymentId });
  }
  if (!statusRes.isPaid) {
    const failed = statusRes.invoiceStatus === "Canceled" || statusRes.invoiceStatus === "Failed";
    if (failed && payment.status === "pending") {
      await updatePayment(payment.id, { status: "failed" });
    }
    return failed ? { status: "failed", invoiceStatus: statusRes.invoiceStatus } : { status: "pending", invoiceStatus: statusRes.invoiceStatus };
  }
  if (statusRes.customerReference && statusRes.customerReference !== String(payment.id)) {
    return { status: "mismatch" };
  }
  const firstTime = await markPaymentFulfilled(payment.id);
  if (firstTime) {
    const meta = payment.meta ? JSON.parse(payment.meta) : {};
    const resolvedRecurringId = statusRes.recurringId ?? meta.recurringId ?? payment.recurringId ?? null;
    if (resolvedRecurringId && !payment.recurringId) {
      await updatePayment(payment.id, { recurringId: resolvedRecurringId });
    }
    await applyFulfillment(payment.userId, payment.purpose, Number(payment.amount), meta, {
      recurringId: resolvedRecurringId
    });
  }
  return { status: "paid", alreadyFulfilled: !firstTime };
}

// server/_core/appleIap.ts
init_env();
import {
  SignedDataVerifier,
  Environment
} from "@apple/app-store-server-library";

// server/_core/appleRootCerts.ts
var APPLE_ROOT_CA_BASE64 = [
  // AppleRootCA-G3.cer
  "MIICQzCCAcmgAwIBAgIILcX8iNLFS5UwCgYIKoZIzj0EAwMwZzEbMBkGA1UEAwwSQXBwbGUgUm9vdCBDQSAtIEczMSYwJAYDVQQLDB1BcHBsZSBDZXJ0aWZpY2F0aW9uIEF1dGhvcml0eTETMBEGA1UECgwKQXBwbGUgSW5jLjELMAkGA1UEBhMCVVMwHhcNMTQwNDMwMTgxOTA2WhcNMzkwNDMwMTgxOTA2WjBnMRswGQYDVQQDDBJBcHBsZSBSb290IENBIC0gRzMxJjAkBgNVBAsMHUFwcGxlIENlcnRpZmljYXRpb24gQXV0aG9yaXR5MRMwEQYDVQQKDApBcHBsZSBJbmMuMQswCQYDVQQGEwJVUzB2MBAGByqGSM49AgEGBSuBBAAiA2IABJjpLz1AcqTtkyJygRMc3RCV8cWjTnHcFBbZDuWmBSp3ZHtfTjjTuxxEtX/1H7YyYl3J6YRbTzBPEVoA/VhYDKX1DyxNB0cTddqXl5dvMVztK517IDvYuVTZXpmkOlEKMaNCMEAwHQYDVR0OBBYEFLuw3qFYM4iapIqZ3r6966/ayySrMA8GA1UdEwEB/wQFMAMBAf8wDgYDVR0PAQH/BAQDAgEGMAoGCCqGSM49BAMDA2gAMGUCMQCD6cHEFl4aXTQY2e3v9GwOAEZLuN+yRhHFD/3meoyhpmvOwgPUnPWTxnS4at+qIxUCMG1mihDK1A3UT82NQz60imOlM27jbdoXt2QfyFMm+YhidDkLF1vLUagM6BgD56KyKA==",
  // AppleRootCA-G2.cer
  "MIIFkjCCA3qgAwIBAgIIAeDltYNno+AwDQYJKoZIhvcNAQEMBQAwZzEbMBkGA1UEAwwSQXBwbGUgUm9vdCBDQSAtIEcyMSYwJAYDVQQLDB1BcHBsZSBDZXJ0aWZpY2F0aW9uIEF1dGhvcml0eTETMBEGA1UECgwKQXBwbGUgSW5jLjELMAkGA1UEBhMCVVMwHhcNMTQwNDMwMTgxMDA5WhcNMzkwNDMwMTgxMDA5WjBnMRswGQYDVQQDDBJBcHBsZSBSb290IENBIC0gRzIxJjAkBgNVBAsMHUFwcGxlIENlcnRpZmljYXRpb24gQXV0aG9yaXR5MRMwEQYDVQQKDApBcHBsZSBJbmMuMQswCQYDVQQGEwJVUzCCAiIwDQYJKoZIhvcNAQEBBQADggIPADCCAgoCggIBANgREkhI2imKScUcx+xuM23+TfvgHN6sXuI2pyT5f1BrTM65MFQn5bPW7SXmMLYFN14UIhHF6Kob0vuy0gmVOKTvKkmMXT5xZgM4+xb1hYjkWpIMBDLyyED7Ul+f9sDx47pFoFDVEovy3d6RhiPw9bZyLgHaC/YuOQhfGaFjQQscp5TBhsRTL3b2CtcM0YM/GlMZ81fVJ3/8E7j4ko380yhDPLVoACVdJ2LT3VXdRCCQgzWTxb+4Gftr49wIQuavbfqeQMpOhYV4SbHXw8EwOTKrfl+q04tvny0aIWhwZ7Oj8ZhBbZF8+NfbqOdfIRqMM78xdLe40fTgIvS/cjTf94FNcX1RoeKz8NMoFnNvzcytN31O661A4T+B/fc9Cj6i8b0xlilZ3MIZgIxbdMYs0xBTJh0UT8TUgWY8h2czJxQI6bR3hDRSj4n4aJgXv8O7qhOTH11UL6jHfPsNFL4VPSQ08prcdUFmIrQB1guvkJ4M6mL4m1k8COKWNORj3rw31OsMiANDC1CvoDTdUE0V+1ok2Az6DGOeHwOx4e7hqkP0ZmUoNwIx7wHHHtHMn23KVDpA287PT0aLSmWaasZobNfMmRtHsHLDd4/E92GcdB/O/WuhwpyUgquUoue9G7q5cDmVF8Up8zlYNPXEpMZ7YLlmQ1A/bmH8DvmGqmAMQ0uVAgMBAAGjQjBAMB0GA1UdDgQWBBTEmRNsGAPCe8CjoA1/coB6HHcmjTAPBgNVHRMBAf8EBTADAQH/MA4GA1UdDwEB/wQEAwIBBjANBgkqhkiG9w0BAQwFAAOCAgEAUabz4vS4PZO/Lc4Pu1vhVRROTtHlznldgX/+tvCHM/jvlOV+3Gp5pxy+8JS3ptEwnMgNCnWefZKVfhidfsJxaXwU6s+DDuQUQp50DhDNqxq6EWGBeNjxtUVAeKuowM77fWM3aPbn+6/Gw0vsHzYmE1SGlHKy6gLti23kDKaQwFd1z4xCfVzmMX3zybKSaUYOiPjjLUKyOKimGY3xn83uamW8GrAlvacp/fQ+onVJv57byfenHmOZ4VxG/5IFjPoeIPmGlFYl5bRXOJ3riGQUIUkhOb9iZqmxospvPyFgxYnURTbImHy99v6ZSYA7LNKmp4gDBDEZt7Y6YUX6yfIjyGNzv1aJMbDZfGKnexWoiIqrOEDCzBL/FePwN983csvMmOa/orz6JopxVtfnJBtIRD6e/J/JzBrsQzwBvDR4yGn1xuZW7AYJNpDrFEobXsmII9oDMJELuDY++ee1KG++P+w8j2Ud5cAeh6Squpj9kuNsJnfdBrRkBof0Tta6SqoWqPQFZ2aWuuJVecMsXUmPgEkrihLHdoBR37q9ZV0+N0djMenl9MU/S60EinpxLK8JQzcPqOMyT/RFtm2XNuyE9QoB6he7hY1Ck3DDUOUUi78/w0EP3SIEIwiKum1xRKtzCTrJ+VKACd+66eYWyi4uTLLT3OUEVLLUNIAytbwPF+E=",
  // AppleComputerRootCertificate.cer
  "MIIFujCCBKKgAwIBAgIBATANBgkqhkiG9w0BAQUFADCBhjELMAkGA1UEBhMCVVMxHTAbBgNVBAoTFEFwcGxlIENvbXB1dGVyLCBJbmMuMS0wKwYDVQQLEyRBcHBsZSBDb21wdXRlciBDZXJ0aWZpY2F0ZSBBdXRob3JpdHkxKTAnBgNVBAMTIEFwcGxlIFJvb3QgQ2VydGlmaWNhdGUgQXV0aG9yaXR5MB4XDTA1MDIxMDAwMTgxNFoXDTI1MDIxMDAwMTgxNFowgYYxCzAJBgNVBAYTAlVTMR0wGwYDVQQKExRBcHBsZSBDb21wdXRlciwgSW5jLjEtMCsGA1UECxMkQXBwbGUgQ29tcHV0ZXIgQ2VydGlmaWNhdGUgQXV0aG9yaXR5MSkwJwYDVQQDEyBBcHBsZSBSb290IENlcnRpZmljYXRlIEF1dGhvcml0eTCCASIwDQYJKoZIhvcNAQEBBQADggEPADCCAQoCggEBAOSRqQkfkdseR1DrBe1eeYQt6zaiV0xV7IsZid75S2z1B6siMALoGD74UAnTf0GomPnRymacJGsR0KO75Bsqwx+VnnoMpEeLW9QWNzPLxA9NzhRp0ckZcvVdDtV/X5vyJQO6VY9NXQ3xZDUjFUsVWR2zlPf2nJ7PULrBWFBnjwi0IPfLrCwgb3C2PwEwjLdDzw+dPfMrSSgayP7OtbkO2V4c1ss9tTqt9A8OAJILsSEWLnTVPA3bYharo3GSR1NVwa8vQbP4++NwzeajTEV+H0xrUJZBicR0YgsQg0GHM4qBsTBY7FoEMoxos48d3mVz/2deZbxJ2HafMxRloXeUyS0CAwEAAaOCAi8wggIrMA4GA1UdDwEB/wQEAwIBBjAPBgNVHRMBAf8EBTADAQH/MB0GA1UdDgQWBBQr0GlHlHYJ/vRrjS5ApvdHTX8IXjAfBgNVHSMEGDAWgBQr0GlHlHYJ/vRrjS5ApvdHTX8IXjCCASkGA1UdIASCASAwggEcMIIBGAYJKoZIhvdjZAUBMIIBCTBBBggrBgEFBQcCARY1aHR0cHM6Ly93d3cuYXBwbGUuY29tL2NlcnRpZmljYXRlYXV0aG9yaXR5L3Rlcm1zLmh0bWwwgcMGCCsGAQUFBwICMIG2GoGzUmVsaWFuY2Ugb24gdGhpcyBjZXJ0aWZpY2F0ZSBieSBhbnkgcGFydHkgYXNzdW1lcyBhY2NlcHRhbmNlIG9mIHRoZSB0aGVuIGFwcGxpY2FibGUgc3RhbmRhcmQgdGVybXMgYW5kIGNvbmRpdGlvbnMgb2YgdXNlLCBjZXJ0aWZpY2F0ZSBwb2xpY3kgYW5kIGNlcnRpZmljYXRpb24gcHJhY3RpY2Ugc3RhdGVtZW50cy4wRAYDVR0fBD0wOzA5oDegNYYzaHR0cHM6Ly93d3cuYXBwbGUuY29tL2NlcnRpZmljYXRlYXV0aG9yaXR5L3Jvb3QuY3JsMFUGCCsGAQUFBwEBBEkwRzBFBggrBgEFBQcwAoY5aHR0cHM6Ly93d3cuYXBwbGUuY29tL2NlcnRpZmljYXRlYXV0aG9yaXR5L2Nhc2lnbmVycy5odG1sMA0GCSqGSIb3DQEBBQUAA4IBAQCd2i0oWC99dgS5BNM+zrdmY06PL9T+S61yvaM5xlJNBZhS9YlRASR5vhoy9+VEi0tEBzmC1lrKtCBe2a4VXR2MHTK/ODFiSF3H4ZCx+CRA+F9Ym1FdV53B5f88zHIhbsTp6aF31ywXJsM/65roCwO66bNKcuszCVut5mIxauivL9WvHld2j383LS4CXN1jyfJxuCZA3xWNdUQ/eb3mHZnhQyw+rW++uaT+DjUZUWOxw961kj5ReAFziqQjyqSI8R5cH0EWLX6VCqrpiUGYGxrdyyC/R14MJsVVNU3GMIuZZxTHCR+6R8faAQmHJEKVvRNgGQrv6n8Obs3BREM6StXj",
  // AppleIncRootCertificate.cer
  "MIIEuzCCA6OgAwIBAgIBAjANBgkqhkiG9w0BAQUFADBiMQswCQYDVQQGEwJVUzETMBEGA1UEChMKQXBwbGUgSW5jLjEmMCQGA1UECxMdQXBwbGUgQ2VydGlmaWNhdGlvbiBBdXRob3JpdHkxFjAUBgNVBAMTDUFwcGxlIFJvb3QgQ0EwHhcNMDYwNDI1MjE0MDM2WhcNMzUwMjA5MjE0MDM2WjBiMQswCQYDVQQGEwJVUzETMBEGA1UEChMKQXBwbGUgSW5jLjEmMCQGA1UECxMdQXBwbGUgQ2VydGlmaWNhdGlvbiBBdXRob3JpdHkxFjAUBgNVBAMTDUFwcGxlIFJvb3QgQ0EwggEiMA0GCSqGSIb3DQEBAQUAA4IBDwAwggEKAoIBAQDkkakJH5HbHkdQ6wXtXnmELes2oldMVeyLGYne+Uts9QerIjAC6Bg++FAJ039BqJj50cpmnCRrEdCju+QbKsMflZ56DKRHi1vUFjczy8QPTc4UadHJGXL1XQ7Vf1+b8iUDulWPTV0N8WQ1IxVLFVkds5T39pyez1C6wVhQZ48ItCD3y6wsIG9wtj8BMIy3Q88PnT3zK0koGsj+zrW5DtleHNbLPbU6rfQPDgCSC7EhFi501TwN22IWq6NxkkdTVcGvL0Gz+PvjcM3mo0xFfh9Ma1CWQYnEdGILEINBhzOKgbEwWOxaBDKMaLOPHd5lc/9nXmW8Sdh2nzMUZaF3lMktAgMBAAGjggF6MIIBdjAOBgNVHQ8BAf8EBAMCAQYwDwYDVR0TAQH/BAUwAwEB/zAdBgNVHQ4EFgQUK9BpR5R2Cf70a40uQKb3R01/CF4wHwYDVR0jBBgwFoAUK9BpR5R2Cf70a40uQKb3R01/CF4wggERBgNVHSAEggEIMIIBBDCCAQAGCSqGSIb3Y2QFATCB8jAqBggrBgEFBQcCARYeaHR0cHM6Ly93d3cuYXBwbGUuY29tL2FwcGxlY2EvMIHDBggrBgEFBQcCAjCBthqBs1JlbGlhbmNlIG9uIHRoaXMgY2VydGlmaWNhdGUgYnkgYW55IHBhcnR5IGFzc3VtZXMgYWNjZXB0YW5jZSBvZiB0aGUgdGhlbiBhcHBsaWNhYmxlIHN0YW5kYXJkIHRlcm1zIGFuZCBjb25kaXRpb25zIG9mIHVzZSwgY2VydGlmaWNhdGUgcG9saWN5IGFuZCBjZXJ0aWZpY2F0aW9uIHByYWN0aWNlIHN0YXRlbWVudHMuMA0GCSqGSIb3DQEBBQUAA4IBAQBcNplMLXi37Yyb3PN3m/J20ncwT8EfhYOFG5k9RzfyqZtAjizUsZAS2L70c5vu0mQPy3lPNNiiPvl4/2vIB+x9OYOLUyDTOMSxv5pPCmv/K/xZpwUJfBdAVhEedNO3iyM7R6PVbyTi69G3cN8PReEnyvFteO3ntRcXqNx+IjXKJdXZD9Zr1KIkIxH3oayPc4FgxhtbCS+SsvhESPBgOJ4V9T0mZyCKM2r3DYLP3uujL/lTaltkwGMzd/c6ByxW69oPIQ7aunMZT7XZNn/Bh1XZp5m5MkL72NVxnn6hUrcbvZNCJBIqxw8dtk2cXmPIS4AXUKqK1drk/NAJBzewdXUh"
];

// server/_core/appleIap.ts
var _rootCAs = null;
function loadAppleRootCAs() {
  if (_rootCAs) return _rootCAs;
  _rootCAs = APPLE_ROOT_CA_BASE64.map((b64) => Buffer.from(b64, "base64"));
  return _rootCAs;
}
function isAppleIapConfigured() {
  return Boolean(ENV.appleBundleId);
}
function buildVerifier(environment) {
  const rootCAs = loadAppleRootCAs();
  return new SignedDataVerifier(
    rootCAs,
    /* enableOnlineChecks */
    false,
    environment,
    ENV.appleBundleId
  );
}
function toInfo(payload) {
  if (!payload.transactionId || !payload.productId) {
    throw new Error("\u0625\u064A\u0635\u0627\u0644 \u0622\u0628\u0644 \u0646\u0627\u0642\u0635: transactionId \u0623\u0648 productId \u0645\u0641\u0642\u0648\u062F");
  }
  return {
    transactionId: payload.transactionId,
    originalTransactionId: payload.originalTransactionId ?? null,
    productId: payload.productId,
    bundleId: payload.bundleId ?? ENV.appleBundleId,
    environment: String(payload.environment ?? Environment.PRODUCTION),
    expiresDate: typeof payload.expiresDate === "number" ? payload.expiresDate : null
  };
}
async function verifyAppleTransaction(signedTransaction) {
  if (!signedTransaction || typeof signedTransaction !== "string") {
    throw new Error("signedTransaction \u0645\u0637\u0644\u0648\u0628");
  }
  if (!isAppleIapConfigured()) {
    throw new Error("Apple IAP \u063A\u064A\u0631 \u0645\u064F\u0647\u064A\u0651\u0623: APPLE_BUNDLE_ID \u0645\u0641\u0642\u0648\u062F");
  }
  try {
    const verifier = buildVerifier(Environment.PRODUCTION);
    const payload = await verifier.verifyAndDecodeTransaction(signedTransaction);
    return toInfo(payload);
  } catch (prodErr) {
    try {
      const verifier = buildVerifier(Environment.SANDBOX);
      const payload = await verifier.verifyAndDecodeTransaction(signedTransaction);
      return toInfo(payload);
    } catch (sandboxErr) {
      const pe = prodErr instanceof Error ? prodErr.message : String(prodErr);
      const se = sandboxErr instanceof Error ? sandboxErr.message : String(sandboxErr);
      throw new Error(`\u0641\u0634\u0644 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0625\u064A\u0635\u0627\u0644 \u0622\u0628\u0644 (prod: ${pe} | sandbox: ${se})`);
    }
  }
}

// server/routers/payments.ts
init_plans();
init_plans();
var PLAN_TIERS3 = PLANS.map((p) => p.tier);
var TOPUP_PACKAGES3 = [10, 20, 30, 100];
var TIER_ORDER = {
  starter: 0,
  growth: 1,
  pro: 2,
  business: 3,
  advanced: 4
};
var paymentsRouter = router({
  /**
   * إنشاء دفعة وإرجاع رابط الدفع (PaymentURL).
   * - الاشتراك الشهري → تكرار تلقائي (Recurring with Redirection): InitiatePayment + ExecutePayment + RecurringModel.
   * - السنوي/topup/extra_images → دفعة واحدة (SendPayment) بكل طرق الدفع.
   * origin يُمرَّر من الواجهة لبناء روابط العودة بشكل صحيح.
   */
  createCheckout: protectedProcedure.input(
    z10.discriminatedUnion("purpose", [
      z10.object({
        purpose: z10.literal("subscription"),
        tier: z10.enum(PLAN_TIERS3),
        cycle: z10.enum(["monthly", "yearly"]),
        origin: z10.string().url()
      }),
      z10.object({
        purpose: z10.literal("topup"),
        amount: z10.number(),
        origin: z10.string().url()
      }),
      z10.object({
        purpose: z10.literal("extra_images"),
        count: z10.number().int().min(1).max(1e3),
        origin: z10.string().url()
      })
    ])
  ).mutation(async ({ ctx, input }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    if (!user) throw new TRPCError8({ code: "UNAUTHORIZED" });
    const base = input.origin.replace(/\/$/, "");
    if (input.purpose === "subscription") {
      const amount2 = priceForCycle(input.tier, input.cycle);
      if (amount2 <= 0) throw new TRPCError8({ code: "BAD_REQUEST", message: "\u0645\u0628\u0644\u063A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" });
      const isCurrentMonthly = user.planTier !== "none" && user.billingCycle === "monthly";
      const isUpgrade = input.cycle === "monthly" && isCurrentMonthly && TIER_ORDER[input.tier] > TIER_ORDER[user.planTier];
      const carryOverImages = isUpgrade ? Math.max(0, (user.quotaTotal ?? 0) - (user.quotaUsed ?? 0)) + (user.extraImages ?? 0) : 0;
      if (input.cycle === "monthly") {
        const meta3 = {
          tier: input.tier,
          cycle: "monthly",
          action: isUpgrade ? "upgrade" : "subscribe",
          carryOverImages
        };
        const paymentId3 = await createPayment({
          userId: user.id,
          purpose: "subscription_recurring",
          amount: amount2.toFixed(2),
          status: "pending",
          meta: JSON.stringify(meta3)
        });
        if (!paymentId3) {
          throw new TRPCError8({ code: "INTERNAL_SERVER_ERROR", message: "\u062A\u0639\u0630\u0651\u0631 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u062F\u0641\u0639\u0629" });
        }
        try {
          const methods = await initiatePayment(amount2);
          const method = pickRecurringMethod(methods);
          if (!method) {
            throw new Error("\u0644\u0627 \u062A\u062A\u0648\u0641\u0631 \u0637\u0631\u064A\u0642\u0629 \u062F\u0641\u0639 \u062F\u0627\u0639\u0645\u0629 \u0644\u0644\u062A\u0643\u0631\u0627\u0631 (\u0641\u064A\u0632\u0627/\u0645\u0627\u0633\u062A\u0631)");
          }
          const { invoiceId, paymentUrl, recurringId } = await executeRecurringPayment({
            amount: amount2,
            paymentMethodId: method.paymentMethodId,
            customerName: user.name || ctx.user.name || "Customer",
            customerEmail: user.email || void 0,
            customerReference: String(paymentId3),
            userDefinedField: "subscription_recurring",
            callbackUrl: `${base}/payment/result?pid=${paymentId3}`,
            errorUrl: `${base}/payment/result?pid=${paymentId3}`,
            language: "AR",
            recurringIterations: 0,
            recurringRetryCount: 5
          });
          await updatePayment(paymentId3, { invoiceId, paymentUrl, recurringId: recurringId ?? void 0 });
          return { paymentId: paymentId3, paymentUrl };
        } catch (err) {
          await updatePayment(paymentId3, { status: "failed" });
          throw new TRPCError8({
            code: "INTERNAL_SERVER_ERROR",
            message: `\u062A\u0639\u0630\u0651\u0631 \u0628\u062F\u0621 \u0627\u0644\u0627\u0634\u062A\u0631\u0627\u0643: ${err.message}`
          });
        }
      }
      const meta2 = { tier: input.tier, cycle: "yearly", action: "subscribe" };
      const paymentId2 = await createPayment({
        userId: user.id,
        purpose: "subscription",
        amount: amount2.toFixed(2),
        status: "pending",
        meta: JSON.stringify(meta2)
      });
      if (!paymentId2) {
        throw new TRPCError8({ code: "INTERNAL_SERVER_ERROR", message: "\u062A\u0639\u0630\u0651\u0631 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u062F\u0641\u0639\u0629" });
      }
      try {
        const { invoiceId, paymentUrl } = await sendPayment({
          amount: amount2,
          customerName: user.name || ctx.user.name || "Customer",
          customerEmail: user.email || void 0,
          customerReference: String(paymentId2),
          userDefinedField: "subscription",
          callbackUrl: `${base}/payment/result?pid=${paymentId2}`,
          errorUrl: `${base}/payment/result?pid=${paymentId2}`,
          language: "AR"
        });
        await updatePayment(paymentId2, { invoiceId, paymentUrl });
        return { paymentId: paymentId2, paymentUrl };
      } catch (err) {
        await updatePayment(paymentId2, { status: "failed" });
        throw new TRPCError8({
          code: "INTERNAL_SERVER_ERROR",
          message: `\u062A\u0639\u0630\u0651\u0631 \u0628\u062F\u0621 \u0627\u0644\u062F\u0641\u0639: ${err.message}`
        });
      }
    }
    let amount;
    let meta = {};
    if (input.purpose === "topup") {
      if (!TOPUP_PACKAGES3.includes(input.amount)) {
        throw new TRPCError8({ code: "BAD_REQUEST", message: "\u0628\u0627\u0642\u0629 \u062A\u0639\u0628\u0626\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D\u0629" });
      }
      amount = input.amount;
    } else {
      if (!user.planTier || user.planTier === "none") {
        throw new TRPCError8({
          code: "BAD_REQUEST",
          message: "\u064A\u062C\u0628 \u0627\u0644\u0627\u0634\u062A\u0631\u0627\u0643 \u0628\u0628\u0627\u0642\u0629 \u0623\u0648\u0644\u0627\u064B \u0642\u0628\u0644 \u0634\u0631\u0627\u0621 \u0635\u0648\u0631 \u0625\u0636\u0627\u0641\u064A\u0629"
        });
      }
      const unitPrice = await getSettingNumber("extraImagePrice", EXTRA_IMAGE_PRICE);
      amount = input.count * unitPrice;
      meta = { count: input.count };
    }
    if (amount <= 0) throw new TRPCError8({ code: "BAD_REQUEST", message: "\u0645\u0628\u0644\u063A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" });
    const paymentId = await createPayment({
      userId: user.id,
      purpose: input.purpose,
      amount: amount.toFixed(2),
      status: "pending",
      meta: JSON.stringify(meta)
    });
    if (!paymentId) {
      throw new TRPCError8({ code: "INTERNAL_SERVER_ERROR", message: "\u062A\u0639\u0630\u0651\u0631 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u062F\u0641\u0639\u0629" });
    }
    try {
      const { invoiceId, paymentUrl } = await sendPayment({
        amount,
        customerName: user.name || ctx.user.name || "Customer",
        customerEmail: user.email || void 0,
        customerReference: String(paymentId),
        userDefinedField: input.purpose,
        callbackUrl: `${base}/payment/result?pid=${paymentId}`,
        errorUrl: `${base}/payment/result?pid=${paymentId}`,
        language: "AR"
      });
      await updatePayment(paymentId, { invoiceId, paymentUrl });
      return { paymentId, paymentUrl };
    } catch (err) {
      await updatePayment(paymentId, { status: "failed" });
      throw new TRPCError8({
        code: "INTERNAL_SERVER_ERROR",
        message: `\u062A\u0639\u0630\u0651\u0631 \u0628\u062F\u0621 \u0627\u0644\u062F\u0641\u0639: ${err.message}`
      });
    }
  }),
  /**
   * التحقّق من حالة الدفع وتنفيذ الإيفاء.
   * مصدر الحقيقة = GetPaymentStatus. يُستدعى عند العودة لصفحة النتيجة.
   */
  verify: protectedProcedure.input(z10.object({ paymentId: z10.number().int().positive(), gatewayPaymentId: z10.string().optional() })).mutation(async ({ ctx, input }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    if (!user) throw new TRPCError8({ code: "UNAUTHORIZED" });
    let result;
    try {
      result = await verifyAndFulfillPayment(input.paymentId, input.gatewayPaymentId, user.id);
    } catch (err) {
      throw new TRPCError8({
        code: "INTERNAL_SERVER_ERROR",
        message: `\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u062A\u062D\u0642\u0642 \u0645\u0646 \u0627\u0644\u062F\u0641\u0639: ${err.message}`
      });
    }
    if (result.status === "not_found") {
      throw new TRPCError8({ code: "NOT_FOUND", message: "\u0627\u0644\u062F\u0641\u0639\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629" });
    }
    if (result.status === "mismatch") {
      throw new TRPCError8({ code: "BAD_REQUEST", message: "\u0639\u062F\u0645 \u062A\u0637\u0627\u0628\u0642 \u0645\u0631\u062C\u0639 \u0627\u0644\u062F\u0641\u0639\u0629" });
    }
    return result;
  }),
  /**
   * إلغاء التجديد التلقائي (يبقى الاشتراك فعّالاً حتى نهاية الدورة المدفوعة).
   * يُلغى التكرار لدى MyFatoorah ثم يُحدَّث محلياً؛ الوصول يبقى حتى renewsAt.
   */
  cancelAutoRenew: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    if (!user) throw new TRPCError8({ code: "UNAUTHORIZED" });
    if (!user.recurringId) {
      throw new TRPCError8({ code: "BAD_REQUEST", message: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0627\u0634\u062A\u0631\u0627\u0643 \u062A\u0643\u0631\u0627\u0631\u064A \u0646\u0634\u0637" });
    }
    try {
      await cancelRecurringPayment(user.recurringId);
    } catch (err) {
      throw new TRPCError8({
        code: "INTERNAL_SERVER_ERROR",
        message: `\u062A\u0639\u0630\u0651\u0631 \u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u062A\u062C\u062F\u064A\u062F: ${err.message}`
      });
    }
    await setAutoRenew(user.id, false);
    await setRecurringStatus(user.id, "canceled");
    await setPendingDowngrade(user.id, "none");
    return { success: true, accessUntil: user.renewsAt ?? null };
  }),
  /**
   * إعادة تفعيل التجديد التلقائي بعد إلغائه (إن كان لا يزال ضمن الدورة المدفوعة).
   * يتطلّب إنشاء تكرار جديد عبر دفعة جديدة (يُوجَّه عبر createCheckout)، لذا هنا
   * نكتفي بإرجاع توجيه للواجهة لإعادة الاشتراك بنفس الباقة الشهرية.
   */
  requestDowngrade: protectedProcedure.input(z10.object({ tier: z10.enum(PLAN_TIERS3) })).mutation(async ({ ctx, input }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    if (!user) throw new TRPCError8({ code: "UNAUTHORIZED" });
    if (user.planTier === "none" || user.billingCycle !== "monthly") {
      throw new TRPCError8({ code: "BAD_REQUEST", message: "\u0627\u0644\u062A\u062E\u0641\u064A\u0636 \u0645\u062A\u0627\u062D \u0644\u0644\u0627\u0634\u062A\u0631\u0627\u0643 \u0627\u0644\u0634\u0647\u0631\u064A \u0627\u0644\u0646\u0634\u0637 \u0641\u0642\u0637" });
    }
    if (TIER_ORDER[input.tier] >= TIER_ORDER[user.planTier]) {
      throw new TRPCError8({ code: "BAD_REQUEST", message: "\u0627\u062E\u062A\u0631 \u0628\u0627\u0642\u0629 \u0623\u062F\u0646\u0649 \u0645\u0646 \u0628\u0627\u0642\u062A\u0643 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0644\u0644\u062A\u062E\u0641\u064A\u0636" });
    }
    await setPendingDowngrade(user.id, input.tier);
    return {
      success: true,
      pendingDowngradeTier: input.tier,
      effectiveAt: user.renewsAt ?? null,
      plan: getPlan(input.tier).name
    };
  }),
  /** إلغاء طلب التخفيض المعلّق (العودة لإبقاء الباقة الحالية). */
  cancelPendingDowngrade: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    if (!user) throw new TRPCError8({ code: "UNAUTHORIZED" });
    await setPendingDowngrade(user.id, "none");
    return { success: true };
  }),
  /**
   * مزامنة حالة التكرار من MyFatoorah (للعرض الفوري في الواجهة عند الطلب).
   * مصدر الحقيقة لحالة التكرار = GetRecurringPayment.
   */
  recurringStatus: protectedProcedure.query(async ({ ctx }) => {
    const user = await getUserById(ctx.user.id);
    if (!user || !user.recurringId) {
      return { hasRecurring: false };
    }
    let remote = null;
    try {
      remote = await getRecurringStatus(user.recurringId);
    } catch {
    }
    return {
      hasRecurring: true,
      recurringId: user.recurringId,
      autoRenew: user.autoRenew,
      localStatus: user.recurringStatus,
      pendingDowngradeTier: user.pendingDowngradeTier === "none" ? null : user.pendingDowngradeTier,
      remoteStatus: remote?.recurringStatus ?? null,
      nextPayDate: remote?.nextPayDate ?? null,
      renewsAt: user.renewsAt ?? null
    };
  }),
  /**
   * iOS فقط: التحقّق من معاملة Apple In-App Purchase (StoreKit) والإيفاء.
   *
   * التطبيق يرسل `signedTransaction` (JWS) بعد إتمام الشراء عبر StoreKit.
   * الخطوات: (1) تحقّق توقيع آبل واستخرج productId/transactionId.
   * (2) idempotency: إن سُجّلت المعاملة وأُوفيت سابقاً نُرجع success بلا تكرار.
   * (3) حلّل productId إلى نيّة إيفاء، استدعِ applyFulfillment المشتركة، ثم علّمها مُوفّاة.
   *
   * ملاحظة: المنتجات الاستهلاكية (topup/extra_images) لها transactionId فريد لكل شراء،
   * أما الاشتراكات فلكل تجديد transactionId جديد أيضاً — ما يجعل الجدول مفتاحاً سليماً للـ idempotency.
   */
  verifyApple: protectedProcedure.input(z10.object({ signedTransaction: z10.string().min(1) })).mutation(async ({ ctx, input }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    if (!user) throw new TRPCError8({ code: "UNAUTHORIZED" });
    let info;
    try {
      info = await verifyAppleTransaction(input.signedTransaction);
    } catch (err) {
      throw new TRPCError8({
        code: "BAD_REQUEST",
        message: `\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u062A\u062D\u0642\u0651\u0642 \u0645\u0646 \u0625\u064A\u0635\u0627\u0644 \u0622\u0628\u0644: ${err.message}`
      });
    }
    const existing = await findAppleTransactionByTxId(info.transactionId);
    if (existing) {
      if (existing.fulfilled) {
        return { status: "paid", alreadyFulfilled: true, productId: info.productId };
      }
    }
    const intent = parseAppleProductId(info.productId);
    if (!intent) {
      throw new TRPCError8({
        code: "BAD_REQUEST",
        message: `\u0645\u0646\u062A\u062C \u0622\u0628\u0644 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641: ${info.productId}`
      });
    }
    let rowId = existing?.id ?? 0;
    if (!existing) {
      try {
        rowId = await insertAppleTransaction({
          userId: user.id,
          transactionId: info.transactionId,
          originalTransactionId: info.originalTransactionId,
          productId: info.productId,
          purpose: intent.purpose,
          environment: info.environment,
          fulfilled: false
        });
      } catch (err) {
        const again = await findAppleTransactionByTxId(info.transactionId);
        if (again?.fulfilled) {
          return { status: "paid", alreadyFulfilled: true, productId: info.productId };
        }
        rowId = again?.id ?? 0;
        if (!rowId) {
          throw new TRPCError8({
            code: "INTERNAL_SERVER_ERROR",
            message: `\u062A\u0639\u0630\u0651\u0631 \u062A\u0633\u062C\u064A\u0644 \u0645\u0639\u0627\u0645\u0644\u0629 \u0622\u0628\u0644: ${err.message}`
          });
        }
      }
    }
    try {
      if (intent.purpose === "subscription") {
        await applyFulfillment(
          user.id,
          "subscription",
          priceForCycle(intent.tier, intent.cycle),
          { tier: intent.tier, cycle: intent.cycle, action: "subscribe" }
        );
      } else if (intent.purpose === "topup") {
        await applyFulfillment(user.id, "topup", intent.amount, {});
      } else {
        await applyFulfillment(user.id, "extra_images", intent.count, { count: intent.count });
      }
    } catch (err) {
      throw new TRPCError8({
        code: "INTERNAL_SERVER_ERROR",
        message: `\u062A\u0639\u0630\u0651\u0631 \u0625\u062A\u0645\u0627\u0645 \u0627\u0644\u0625\u064A\u0641\u0627\u0621: ${err.message}`
      });
    }
    if (rowId) await markAppleTransactionFulfilled(rowId);
    return { status: "paid", alreadyFulfilled: false, productId: info.productId };
  }),
  /** سجل المدفوعات للمستخدم. */
  history: protectedProcedure.query(async ({ ctx }) => {
    const user = await getUserByOpenId(ctx.user.openId);
    if (!user) return [];
    return listPayments(user.id);
  })
});

// server/routers/products.ts
import { z as z11 } from "zod";
import { TRPCError as TRPCError9 } from "@trpc/server";
init_db();
var MAX_PRODUCTS_PER_BRAND = 100;
var productInput = z11.object({
  name: z11.string().min(1).max(255),
  description: z11.string().max(5e3).optional().nullable(),
  imageUrl: z11.string().max(2e3).optional().nullable(),
  imageKey: z11.string().max(512).optional().nullable(),
  // حقول التواصل الاختيارية التي تظهر أسفل يسار التصميم عند تعبئتها.
  price: z11.string().max(64).optional().nullable(),
  currency: z11.string().max(8).optional().nullable(),
  phone: z11.string().max(64).optional().nullable(),
  website: z11.string().max(255).optional().nullable(),
  // عند true: يُحفظ الهاتف/الموقع كافتراضي دائم على العلامة (ويُملأ تلقائياً في أي منتج جديد).
  saveContactDefaults: z11.boolean().optional()
});
var productsRouter = router({
  // سرد عناصر مكتبة علامة محددة (أو العلامة النشطة عند غياب brandId).
  list: protectedProcedure.input(z11.object({ brandId: z11.number().optional() }).optional()).query(async ({ ctx, input }) => {
    let brandId = input?.brandId;
    if (!brandId) {
      const active = await getBusinessByUser(ctx.user.id);
      brandId = active?.id;
    }
    if (!brandId) return [];
    const owned = await getBusinessById(ctx.user.id, brandId);
    if (!owned) return [];
    if (owned.heroType === "service") return [];
    return listProducts(ctx.user.id, brandId);
  }),
  // جلب معلومات التواصل الافتراضية المحفوظة على العلامة (للملء التلقائي في نموذج منتج جديد).
  contactDefaults: protectedProcedure.input(z11.object({ brandId: z11.number().optional() }).optional()).query(async ({ ctx, input }) => {
    let brandId = input?.brandId;
    if (!brandId) {
      const active = await getBusinessByUser(ctx.user.id);
      brandId = active?.id;
    }
    if (!brandId) return { defaultPhone: null, defaultWebsite: null };
    const owned = await getBusinessById(ctx.user.id, brandId);
    if (!owned) return { defaultPhone: null, defaultWebsite: null };
    return {
      defaultPhone: owned.defaultPhone ?? null,
      defaultWebsite: owned.defaultWebsite ?? null
    };
  }),
  // إنشاء عنصر جديد مرتبط بعلامة (النشطة افتراضياً).
  create: protectedProcedure.input(productInput.extend({ brandId: z11.number().optional() })).mutation(async ({ ctx, input }) => {
    const { brandId: inputBrandId, saveContactDefaults, ...data } = input;
    let brandId = inputBrandId;
    if (!brandId) {
      const active = await getBusinessByUser(ctx.user.id);
      brandId = active?.id;
    }
    if (!brandId) throw new TRPCError9({ code: "BAD_REQUEST", message: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0639\u0644\u0627\u0645\u0629 \u062A\u062C\u0627\u0631\u064A\u0629. \u0623\u0646\u0634\u0626 \u0639\u0644\u0627\u0645\u0629 \u0623\u0648\u0644\u0627\u064B." });
    const owned = await getBusinessById(ctx.user.id, brandId);
    if (!owned) throw new TRPCError9({ code: "NOT_FOUND", message: "\u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F\u0629" });
    if (owned.heroType === "service") {
      throw new TRPCError9({
        code: "FORBIDDEN",
        message: "\u0643\u062A\u0627\u0644\u0648\u062C \u0627\u0644\u0645\u0646\u062A\u062C\u0627\u062A \u0645\u062A\u0627\u062D \u0644\u0639\u0644\u0627\u0645\u0627\u062A \u0627\u0644\u0645\u0646\u062A\u062C\u0627\u062A \u0641\u0642\u0637. \u0639\u0644\u0627\u0645\u062A\u0643 \u0627\u0644\u062D\u0627\u0644\u064A\u0629 \u0645\u0646 \u0646\u0648\u0639 (\u062E\u062F\u0645\u0627\u062A). \u064A\u0645\u0643\u0646\u0643 \u062A\u063A\u064A\u064A\u0631 \u0646\u0648\u0639 \u0646\u0634\u0627\u0637 \u0627\u0644\u0639\u0644\u0627\u0645\u0629 \u0645\u0646 \u0625\u0639\u062F\u0627\u062F\u0627\u062A\u0647\u0627 \u0625\u0646 \u0643\u0646\u062A \u062A\u0628\u064A\u0639 \u0645\u0646\u062A\u062C\u0627\u062A."
      });
    }
    const existing = await listProducts(ctx.user.id, brandId);
    if (existing.length >= MAX_PRODUCTS_PER_BRAND) {
      throw new TRPCError9({ code: "FORBIDDEN", message: `\u0627\u0644\u062D\u062F \u0627\u0644\u0623\u0642\u0635\u0649 ${MAX_PRODUCTS_PER_BRAND} \u0639\u0646\u0635\u0631\u0627\u064B \u0644\u0643\u0644 \u0639\u0644\u0627\u0645\u0629.` });
    }
    const created = await createProduct(ctx.user.id, {
      businessId: brandId,
      name: data.name,
      description: data.description ?? null,
      imageUrl: data.imageUrl ?? null,
      imageKey: data.imageKey ?? null,
      price: data.price ?? null,
      currency: data.currency ?? null,
      phone: data.phone ?? null,
      website: data.website ?? null
    });
    await applyContactDefaults(ctx.user.id, brandId, saveContactDefaults, data.phone, data.website);
    return created;
  }),
  // تحديث عنصر محدد (مع تحقق الملكية).
  update: protectedProcedure.input(productInput.partial().extend({ id: z11.number() })).mutation(async ({ ctx, input }) => {
    const { id, saveContactDefaults, ...data } = input;
    const owned = await getProductById(ctx.user.id, id);
    if (!owned) throw new TRPCError9({ code: "NOT_FOUND", message: "\u0627\u0644\u0639\u0646\u0635\u0631 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
    const updated = await updateProduct(ctx.user.id, id, {
      ...data.name !== void 0 ? { name: data.name } : {},
      ...data.description !== void 0 ? { description: data.description ?? null } : {},
      ...data.imageUrl !== void 0 ? { imageUrl: data.imageUrl ?? null } : {},
      ...data.imageKey !== void 0 ? { imageKey: data.imageKey ?? null } : {},
      ...data.price !== void 0 ? { price: data.price ?? null } : {},
      ...data.currency !== void 0 ? { currency: data.currency ?? null } : {},
      ...data.phone !== void 0 ? { phone: data.phone ?? null } : {},
      ...data.website !== void 0 ? { website: data.website ?? null } : {}
    });
    await applyContactDefaults(ctx.user.id, owned.businessId, saveContactDefaults, data.phone, data.website);
    return updated;
  }),
  // حذف عنصر (مع تحقق الملكية).
  delete: protectedProcedure.input(z11.object({ id: z11.number() })).mutation(async ({ ctx, input }) => {
    const owned = await getProductById(ctx.user.id, input.id);
    if (!owned) throw new TRPCError9({ code: "NOT_FOUND", message: "\u0627\u0644\u0639\u0646\u0635\u0631 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
    await deleteProduct(ctx.user.id, input.id);
    return { success: true };
  })
});
async function applyContactDefaults(userId, businessId, saveContactDefaults, phone, website) {
  if (saveContactDefaults === void 0) return;
  if (saveContactDefaults) {
    const p = (phone ?? "").trim();
    const w = (website ?? "").trim();
    await setBusinessContactDefaults(userId, businessId, {
      defaultPhone: p.length > 0 ? p : null,
      defaultWebsite: w.length > 0 ? w : null
    });
  } else {
    await setBusinessContactDefaults(userId, businessId, { defaultPhone: null, defaultWebsite: null });
  }
}

// server/routers/admin.ts
import { z as z12 } from "zod";
import { TRPCError as TRPCError10 } from "@trpc/server";
init_env();
init_db();
init_webpush();
var adminRouter = router({
  // ===== وحدة 1: نظرة عامة =====
  overview: staffProcedure.query(async () => {
    const [stats, unreadContact] = await Promise.all([getOverviewStats(), countUnreadContact()]);
    return { ...stats, unreadContact };
  }),
  timeseries: staffProcedure.input(z12.object({ days: z12.number().int().min(7).max(60).default(14) }).optional()).query(async ({ input }) => getTimeseries(input?.days ?? 14)),
  // ===== وحدة 2: إدارة المستخدمين =====
  listUsers: staffProcedure.input(z12.object({ search: z12.string().optional(), limit: z12.number().int().min(1).max(200).default(50), offset: z12.number().int().min(0).default(0) })).query(async ({ input }) => listUsers(input)),
  userDetail: staffProcedure.input(z12.object({ userId: z12.number().int() })).query(async ({ input }) => {
    const detail = await getUserDetail(input.userId);
    if (!detail) throw new TRPCError10({ code: "NOT_FOUND", message: "\u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
    return detail;
  }),
  setRole: adminProcedure.input(z12.object({ userId: z12.number().int(), role: z12.enum(["admin", "user", "mediator"]) })).mutation(async ({ ctx, input }) => {
    if (input.userId === ctx.user.id && input.role === "user") {
      throw new TRPCError10({ code: "BAD_REQUEST", message: "\u0644\u0627 \u064A\u0645\u0643\u0646\u0643 \u0625\u0632\u0627\u0644\u0629 \u0635\u0644\u0627\u062D\u064A\u0629 \u0627\u0644\u0623\u062F\u0645\u0646 \u0639\u0646 \u0646\u0641\u0633\u0643" });
    }
    if (input.role === "user") {
      const target = await getUserById(input.userId);
      if (target?.role === "admin") {
        const admins = await countAdmins();
        if (admins <= 1) {
          throw new TRPCError10({ code: "BAD_REQUEST", message: "\u0644\u0627 \u064A\u0645\u0643\u0646 \u0625\u0632\u0627\u0644\u0629 \u0622\u062E\u0631 \u0623\u062F\u0645\u0646 \u0641\u064A \u0627\u0644\u0646\u0638\u0627\u0645" });
        }
      }
    }
    await setUserRole(input.userId, input.role);
    await logAdminAction({
      adminId: ctx.user.id,
      adminName: ctx.user.name,
      action: input.role === "admin" ? "promote_admin" : input.role === "mediator" ? "set_mediator" : "demote_admin",
      targetUserId: input.userId,
      detail: `\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u062F\u0648\u0631 \u0625\u0644\u0649 ${input.role}`
    });
    return { success: true };
  }),
  // حذف حساب مستخدم نهائياً مع كل بياناته (admin فقط) — إجراء حسّاس غير قابل للتراجع.
  deleteUser: adminProcedure.input(z12.object({ userId: z12.number().int() })).mutation(async ({ ctx, input }) => {
    if (input.userId === ctx.user.id) {
      throw new TRPCError10({ code: "BAD_REQUEST", message: "\u0644\u0627 \u064A\u0645\u0643\u0646\u0643 \u062D\u0630\u0641 \u062D\u0633\u0627\u0628\u0643 \u0627\u0644\u062E\u0627\u0635" });
    }
    const target = await getUserById(input.userId);
    if (!target) throw new TRPCError10({ code: "NOT_FOUND", message: "\u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
    if (ENV.ownerOpenId && target.openId === ENV.ownerOpenId) {
      throw new TRPCError10({ code: "BAD_REQUEST", message: "\u0644\u0627 \u064A\u0645\u0643\u0646 \u062D\u0630\u0641 \u062D\u0633\u0627\u0628 \u0645\u0627\u0644\u0643 \u0627\u0644\u0645\u0648\u0642\u0639" });
    }
    if (target.role === "admin") {
      const admins = await countAdmins();
      if (admins <= 1) {
        throw new TRPCError10({ code: "BAD_REQUEST", message: "\u0644\u0627 \u064A\u0645\u0643\u0646 \u062D\u0630\u0641 \u0622\u062E\u0631 \u0623\u062F\u0645\u0646 \u0641\u064A \u0627\u0644\u0646\u0638\u0627\u0645" });
      }
    }
    await logAdminAction({
      adminId: ctx.user.id,
      adminName: ctx.user.name,
      action: "delete_user",
      targetUserId: input.userId,
      detail: `\u062D\u0630\u0641 \u062D\u0633\u0627\u0628 \u0646\u0647\u0627\u0626\u064A: ${target.name ?? "\u0628\u0644\u0627 \u0627\u0633\u0645"} (${target.email ?? "\u0628\u0644\u0627 \u0628\u0631\u064A\u062F"})`
    });
    await deleteUserCascade(input.userId);
    return { success: true };
  }),
  // ===== إضافة عضو فريق بالإيميل (admin فقط) =====
  addTeamMember: adminProcedure.input(z12.object({ email: z12.string().trim().email("\u0628\u0631\u064A\u062F \u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D").max(320), role: z12.enum(["admin", "mediator"]) })).mutation(async ({ ctx, input }) => {
    const result = await addTeamMemberByEmail({
      email: input.email,
      role: input.role,
      invitedBy: ctx.user.id,
      invitedByName: ctx.user.name
    });
    await logAdminAction({
      adminId: ctx.user.id,
      adminName: ctx.user.name,
      action: result === "promoted" ? "add_team_promoted" : "add_team_invited",
      detail: `\u0625\u0636\u0627\u0641\u0629 ${input.role === "admin" ? "\u0623\u062F\u0645\u0646" : "\u0648\u0633\u064A\u0637"} \u0628\u0627\u0644\u0625\u064A\u0645\u064A\u0644 ${input.email} (${result === "promoted" ? "\u0631\u064F\u0642\u0651\u064A \u062D\u0627\u0644\u0627\u064B" : "\u062F\u0639\u0648\u0629 \u0645\u0639\u0644\u0651\u0642\u0629"})`
    });
    return { status: result };
  }),
  pendingInvites: adminProcedure.query(async () => listPendingInvites()),
  cancelInvite: adminProcedure.input(z12.object({ id: z12.number().int() })).mutation(async ({ ctx, input }) => {
    await deletePendingInvite(input.id);
    await logAdminAction({
      adminId: ctx.user.id,
      adminName: ctx.user.name,
      action: "cancel_team_invite",
      detail: `\u0625\u0644\u063A\u0627\u0621 \u062F\u0639\u0648\u0629 \u0641\u0631\u064A\u0642 #${input.id}`
    });
    return { success: true };
  }),
  adjustQuota: staffProcedure.input(z12.object({ userId: z12.number().int(), count: z12.number().int().min(1).max(1e4) })).mutation(async ({ ctx, input }) => {
    await grantExtraImages(input.userId, input.count);
    await logAdminAction({
      adminId: ctx.user.id,
      adminName: ctx.user.name,
      action: "adjust_quota",
      targetUserId: input.userId,
      detail: `\u0645\u0646\u062D ${input.count} \u0635\u0648\u0631\u0629 \u0625\u0636\u0627\u0641\u064A\u0629`
    });
    return { success: true };
  }),
  // ===== وحدة 8: إضافة رصيد بالإيميل + التعويض =====
  lookupByEmail: adminProcedure.input(z12.object({ email: z12.string().email() })).query(async ({ input }) => {
    const user = await findUserByEmail(input.email);
    if (!user) throw new TRPCError10({ code: "NOT_FOUND", message: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0645\u0633\u062A\u062E\u062F\u0645 \u0628\u0647\u0630\u0627 \u0627\u0644\u0628\u0631\u064A\u062F" });
    return user;
  }),
  grantCredit: adminProcedure.input(z12.object({ userId: z12.number().int(), amount: z12.number().positive().max(1e4), note: z12.string().max(255).optional() })).mutation(async ({ ctx, input }) => {
    const balance = await topupCredit(input.userId, input.amount, input.note ?? `\u0631\u0635\u064A\u062F \u0645\u064F\u0645\u0646\u0648\u062D \u0645\u0646 \u0627\u0644\u0625\u062F\u0627\u0631\u0629 (${input.amount}$)`);
    await logAdminAction({
      adminId: ctx.user.id,
      adminName: ctx.user.name,
      action: "grant_credit",
      targetUserId: input.userId,
      detail: `\u0645\u0646\u062D \u0631\u0635\u064A\u062F ${input.amount}$`,
      meta: { amount: input.amount, note: input.note }
    });
    return { success: true, balance };
  }),
  refund: adminProcedure.input(z12.object({ userId: z12.number().int(), amount: z12.number().positive().max(1e4), note: z12.string().max(255).optional() })).mutation(async ({ ctx, input }) => {
    const balance = await refundCredit(input.userId, input.amount, void 0, input.note ?? `\u062A\u0639\u0648\u064A\u0636/\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0645\u0646 \u0627\u0644\u0625\u062F\u0627\u0631\u0629 (${input.amount}$)`);
    await logAdminAction({
      adminId: ctx.user.id,
      adminName: ctx.user.name,
      action: "refund",
      targetUserId: input.userId,
      detail: `\u062A\u0639\u0648\u064A\u0636 ${input.amount}$`,
      meta: { amount: input.amount, note: input.note }
    });
    return { success: true, balance };
  }),
  // ===== وحدة 3: المالية =====
  payments: adminProcedure.input(z12.object({ status: z12.enum(["pending", "paid", "failed", "canceled"]).optional(), limit: z12.number().int().max(300).default(100) }).optional()).query(async ({ input }) => listPayments2({ status: input?.status, limit: input?.limit })),
  recurring: adminProcedure.query(async () => listRecurring()),
  // إلغاء الاشتراك التكراري لمستخدم (إلغاء فعلي لدى MyFatoorah + تعليم الحالة canceled)
  cancelUserRecurring: adminProcedure.input(z12.object({ userId: z12.number().int() })).mutation(async ({ ctx, input }) => {
    const target = await getUserById(input.userId);
    if (!target) throw new TRPCError10({ code: "NOT_FOUND", message: "\u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
    if (!target.recurringId) throw new TRPCError10({ code: "BAD_REQUEST", message: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0627\u0634\u062A\u0631\u0627\u0643 \u062A\u0643\u0631\u0627\u0631\u064A \u0644\u0647\u0630\u0627 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645" });
    let remoteOk = false;
    try {
      remoteOk = await cancelRecurringPayment(target.recurringId);
    } catch {
      remoteOk = false;
    }
    await setRecurringStatus(input.userId, "canceled");
    await logAdminAction({
      adminId: ctx.user.id,
      adminName: ctx.user.name,
      action: "cancel_recurring",
      targetUserId: input.userId,
      detail: `\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0627\u0634\u062A\u0631\u0627\u0643 \u0627\u0644\u062A\u0643\u0631\u0627\u0631\u064A (MyFatoorah: ${remoteOk ? "\u062A\u0645" : "\u062A\u0639\u0630\u0651\u0631 \u2014 \u062D\u064F\u062F\u0650\u0651\u062B\u062A \u0627\u0644\u062D\u0627\u0644\u0629 \u0645\u062D\u0644\u064A\u0627\u064B"})`
    });
    return { success: true, remoteOk };
  }),
  // معالجة حالة فاشلة: إعادة تعيين الحالة (active/canceled) يدوياً بعد التحقق
  setRecurringState: adminProcedure.input(z12.object({ userId: z12.number().int(), status: z12.enum(["active", "canceled", "none"]) })).mutation(async ({ ctx, input }) => {
    const target = await getUserById(input.userId);
    if (!target) throw new TRPCError10({ code: "NOT_FOUND", message: "\u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F" });
    await setRecurringStatus(input.userId, input.status);
    await logAdminAction({
      adminId: ctx.user.id,
      adminName: ctx.user.name,
      action: "set_recurring_state",
      targetUserId: input.userId,
      detail: `\u062A\u0639\u064A\u064A\u0646 \u062D\u0627\u0644\u0629 \u0627\u0644\u062A\u0643\u0631\u0627\u0631 \u0625\u0644\u0649 ${input.status}`
    });
    return { success: true };
  }),
  // ===== إعدادات النظام العامة =====
  settings: adminProcedure.query(async () => {
    const values = await getAllSettings();
    return { values, defaults: SETTING_DEFAULTS };
  }),
  updateSetting: adminProcedure.input(z12.object({ key: z12.enum(["freeTrialEnabled", "freeLimit", "extraImagePrice", "adminWhatsapp", "freeAbuseEnabled", "freeAbuseMaxPerFingerprint", "freeAbuseMaxPerIp"]), value: z12.string().trim().max(64) })).mutation(async ({ ctx, input }) => {
    if (input.key === "freeTrialEnabled") {
      const v = input.value.trim() === "0" ? "0" : "1";
      await setSetting(input.key, v, ctx.user.id);
      await logAdminAction({
        adminId: ctx.user.id,
        adminName: ctx.user.name,
        action: "update_setting",
        detail: `${v === "1" ? "\u062A\u0641\u0639\u064A\u0644" : "\u0625\u064A\u0642\u0627\u0641"} \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u0627\u0644\u0645\u062C\u0627\u0646\u064A\u0629 \u0644\u0644\u062C\u0645\u064A\u0639`
      });
      return { success: true };
    }
    if (input.key === "freeAbuseEnabled") {
      const v = input.value.trim() === "0" ? "0" : "1";
      await setSetting(input.key, v, ctx.user.id);
      await logAdminAction({
        adminId: ctx.user.id,
        adminName: ctx.user.name,
        action: "update_setting",
        detail: `${v === "1" ? "\u062A\u0641\u0639\u064A\u0644" : "\u062A\u0639\u0637\u064A\u0644"} \u062D\u0645\u0627\u064A\u0629 \u0627\u0633\u062A\u063A\u0644\u0627\u0644 \u0627\u0644\u0645\u062C\u0627\u0646\u064A`
      });
      return { success: true };
    }
    if (input.key === "adminWhatsapp") {
      const v = input.value.trim();
      if (v !== "" && !/^\+[1-9]\d{6,14}$/.test(v)) {
        throw new TRPCError10({ code: "BAD_REQUEST", message: "\u0623\u062F\u062E\u0644 \u0631\u0642\u0645 \u0648\u0627\u062A\u0633\u0627\u0628 \u0628\u0635\u064A\u063A\u0629 \u062F\u0648\u0644\u064A\u0629 \u0635\u062D\u064A\u062D\u0629\u060C \u0645\u062B\u0644 +9665XXXXXXXX" });
      }
      await setSetting(input.key, v, ctx.user.id);
      await logAdminAction({
        adminId: ctx.user.id,
        adminName: ctx.user.name,
        action: "update_setting",
        detail: `\u062A\u062D\u062F\u064A\u062B \u0631\u0642\u0645 \u0648\u0627\u062A\u0633\u0627\u0628 \u0627\u0644\u0623\u062F\u0645\u0646`
      });
      return { success: true };
    }
    if (input.value.trim() === "") {
      throw new TRPCError10({ code: "BAD_REQUEST", message: "\u0627\u0644\u0642\u064A\u0645\u0629 \u0645\u0637\u0644\u0648\u0628\u0629" });
    }
    const num = Number(input.value);
    if (!Number.isFinite(num) || num < 0) {
      throw new TRPCError10({ code: "BAD_REQUEST", message: "\u0627\u0644\u0642\u064A\u0645\u0629 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645\u0627\u064B \u0645\u0648\u062C\u0628\u0627\u064B" });
    }
    await setSetting(input.key, input.value, ctx.user.id);
    await logAdminAction({
      adminId: ctx.user.id,
      adminName: ctx.user.name,
      action: "update_setting",
      detail: `\u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0625\u0639\u062F\u0627\u062F ${input.key} = ${input.value}`
    });
    return { success: true };
  }),
  // ===== مراقبة استغلال المجاني (بصمة/شبكة بحسابات متعددة) =====
  suspiciousFree: staffProcedure.input(z12.object({ minAccounts: z12.number().int().min(2).max(50).default(2) }).optional()).query(async ({ input }) => listSuspiciousFreeGroups(input?.minAccounts ?? 2, 100)),
  // ===== وحدة 4: مراقبة التوليد =====
  generations: staffProcedure.input(z12.object({ status: z12.enum(["done", "failed", "pending"]).optional(), limit: z12.number().int().max(300).default(100) }).optional()).query(async ({ input }) => listGenerations({ status: input?.status, limit: input?.limit })),
  contentDetail: staffProcedure.input(z12.object({ id: z12.number().int() })).query(async ({ input }) => {
    const c = await getContentById2(input.id);
    if (!c) throw new TRPCError10({ code: "NOT_FOUND" });
    return c;
  }),
  setContentStatus: staffProcedure.input(z12.object({ id: z12.number().int(), status: z12.enum(["done", "failed", "pending"]) })).mutation(async ({ ctx, input }) => {
    await markContentStatus(input.id, input.status);
    await logAdminAction({
      adminId: ctx.user.id,
      adminName: ctx.user.name,
      action: "set_content_status",
      detail: `\u062A\u0639\u0644\u064A\u0645 \u0627\u0644\u062A\u0648\u0644\u064A\u062F #${input.id} \u0643\u0640 ${input.status}`
    });
    return { success: true };
  }),
  failedPosts: staffProcedure.input(z12.object({ limit: z12.number().int().max(300).default(100) }).optional()).query(async ({ input }) => listFailedPosts({ limit: input?.limit })),
  deleteFailedContents: adminProcedure.mutation(async ({ ctx }) => {
    const deleted = await deleteAllFailedContents();
    await logAdminAction({
      adminId: ctx.user.id,
      adminName: ctx.user.name,
      action: "delete_failed_contents",
      detail: `\u062D\u0630\u0641 ${deleted} \u0639\u0645\u0644\u064A\u0629 \u062A\u0648\u0644\u064A\u062F \u0641\u0627\u0634\u0644\u0629`
    });
    return { deleted };
  }),
  // ===== وحدة 5: المعرض العام =====
  gallery: staffProcedure.input(z12.object({ onlyPublic: z12.boolean().default(false), limit: z12.number().int().max(300).default(100) }).optional()).query(async ({ input }) => listGalleryItems({ onlyPublic: input?.onlyPublic, limit: input?.limit })),
  setGalleryVisibility: staffProcedure.input(z12.object({ id: z12.number().int(), isPublic: z12.union([z12.literal(0), z12.literal(1)]) })).mutation(async ({ ctx, input }) => {
    await setGalleryVisibility(input.id, input.isPublic);
    await logAdminAction({
      adminId: ctx.user.id,
      adminName: ctx.user.name,
      action: "hide_gallery",
      detail: `${input.isPublic ? "\u0625\u0638\u0647\u0627\u0631" : "\u0625\u062E\u0641\u0627\u0621"} \u0627\u0644\u062A\u0635\u0645\u064A\u0645 #${input.id} \u0641\u064A \u0627\u0644\u0645\u0639\u0631\u0636`
    });
    return { success: true };
  }),
  // ===== وحدة 7: أكواد الخصم =====
  coupons: staffProcedure.query(async () => listCoupons()),
  couponRedemptions: staffProcedure.input(z12.object({ couponId: z12.number().int() })).query(async ({ input }) => getCouponRedemptions(input.couponId)),
  createCoupon: staffProcedure.input(z12.object({
    code: z12.string().trim().min(3).max(64).regex(/^[A-Za-z0-9_-]+$/, "\u0623\u062D\u0631\u0641 \u0648\u0623\u0631\u0642\u0627\u0645 \u0641\u0642\u0637"),
    creditAmount: z12.number().positive().max(1e4),
    description: z12.string().max(255).optional(),
    maxRedemptions: z12.number().int().min(0).max(1e6).default(0),
    oncePerUser: z12.boolean().default(true),
    expiresAt: z12.number().int().optional()
  })).mutation(async ({ ctx, input }) => {
    const code = input.code.toUpperCase();
    const existing = await getCouponByCode(code);
    if (existing) throw new TRPCError10({ code: "CONFLICT", message: "\u0647\u0630\u0627 \u0627\u0644\u0643\u0648\u062F \u0645\u0648\u062C\u0648\u062F \u0645\u0633\u0628\u0642\u0627\u064B" });
    const coupon = await createCoupon({
      code,
      creditAmount: input.creditAmount.toFixed(2),
      description: input.description ?? null,
      maxRedemptions: input.maxRedemptions,
      oncePerUser: input.oncePerUser,
      active: true,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      createdBy: ctx.user.id
    });
    await logAdminAction({
      adminId: ctx.user.id,
      adminName: ctx.user.name,
      action: "create_coupon",
      detail: `\u0625\u0646\u0634\u0627\u0621 \u0643\u0648\u062F ${code} \u0628\u0642\u064A\u0645\u0629 ${input.creditAmount}$`
    });
    return coupon;
  }),
  toggleCoupon: staffProcedure.input(z12.object({ id: z12.number().int(), active: z12.boolean() })).mutation(async ({ ctx, input }) => {
    await setCouponActive(input.id, input.active);
    await logAdminAction({
      adminId: ctx.user.id,
      adminName: ctx.user.name,
      action: "toggle_coupon",
      detail: `${input.active ? "\u062A\u0641\u0639\u064A\u0644" : "\u062A\u0639\u0637\u064A\u0644"} \u0627\u0644\u0643\u0648\u062F #${input.id}`
    });
    return { success: true };
  }),
  // ===== وحدة 9: البثّ + التواصل + الاجتماعي =====
  broadcast: staffProcedure.input(z12.object({ title: z12.string().trim().min(2).max(120), body: z12.string().trim().min(2).max(500), url: z12.string().url().max(512).optional() })).mutation(async ({ ctx, input }) => {
    const { sent, failed } = await sendPushToAll({ title: input.title, body: input.body, url: input.url });
    await recordBroadcast({ adminId: ctx.user.id, title: input.title, body: input.body, url: input.url ?? null, sentCount: sent, failedCount: failed });
    await logAdminAction({
      adminId: ctx.user.id,
      adminName: ctx.user.name,
      action: "broadcast_push",
      detail: `\u0628\u062B\u0651 \u0625\u0634\u0639\u0627\u0631: ${input.title} (\u0648\u0635\u0644 ${sent}\u060C \u0641\u0634\u0644 ${failed})`
    });
    return { success: true, sent, failed };
  }),
  broadcasts: staffProcedure.query(async () => listBroadcasts()),
  contactMessages: staffProcedure.input(z12.object({ limit: z12.number().int().max(300).default(100) }).optional()).query(async ({ input }) => listContactMessages(input?.limit ?? 100)),
  markContactRead: staffProcedure.input(z12.object({ id: z12.number().int(), isRead: z12.boolean().default(true) })).mutation(async ({ input }) => {
    await markContactRead(input.id, input.isRead);
    return { success: true };
  }),
  socialConnections: staffProcedure.query(async () => listSocialConnections2()),
  // ===== وحدة 6: سجل التدقيق =====
  auditLog: staffProcedure.input(z12.object({ limit: z12.number().int().max(500).default(200) }).optional()).query(async ({ input }) => listAuditLog(input?.limit ?? 200))
});

// server/routers/emailAuth.ts
import { z as z13 } from "zod";
import { TRPCError as TRPCError11 } from "@trpc/server";

// server/_core/emailAuth.ts
import bcrypt from "bcryptjs";
import crypto2 from "crypto";

// server/_core/email.ts
init_env();
import nodemailer from "nodemailer";
function isEmailConfigured() {
  return !!ENV.smtpUser && !!ENV.smtpPassword && !!ENV.smtpHost;
}
var cachedTransporter = null;
function getTransporter() {
  if (cachedTransporter) return cachedTransporter;
  cachedTransporter = nodemailer.createTransport({
    host: ENV.smtpHost,
    port: ENV.smtpPort,
    // 465 = SMTPS مباشر، غيره (587) = STARTTLS عبر secure:false + requireTLS.
    secure: ENV.smtpPort === 465,
    requireTLS: ENV.smtpPort !== 465,
    auth: {
      user: ENV.smtpUser,
      pass: ENV.smtpPassword
    }
  });
  return cachedTransporter;
}
async function sendEmail(input) {
  if (!isEmailConfigured()) {
    return { success: false, error: "SMTP \u063A\u064A\u0631 \u0645\u0647\u064A\u0651\u0623" };
  }
  try {
    const info = await getTransporter().sendMail({
      from: ENV.mailFrom,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
      replyTo: input.replyTo
    });
    return { success: true, messageId: info.messageId };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    console.error("[email] \u0641\u0634\u0644 \u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0628\u0631\u064A\u062F:", error);
    return { success: false, error };
  }
}

// server/_core/emailAuth.ts
var BCRYPT_ROUNDS = 10;
async function hashPassword(plain) {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}
async function verifyPassword(plain, hash) {
  try {
    return await bcrypt.compare(plain, hash);
  } catch {
    return false;
  }
}
function emailOpenId(email) {
  const norm = email.trim().toLowerCase();
  const hash = crypto2.createHash("sha1").update(norm).digest("hex");
  return `email_${hash}`;
}
function generateResetToken() {
  return crypto2.randomBytes(32).toString("hex");
}
async function setSessionCookie(req, res, openId, name) {
  const sessionToken = await sdk.createSessionToken(openId, {
    name,
    expiresInMs: ONE_YEAR_MS
  });
  const cookieOptions = getSessionCookieOptions(req);
  res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });
}
async function sendResetEmail(to, token) {
  if (!isEmailConfigured()) {
    return { success: false, error: "SMTP \u063A\u064A\u0631 \u0645\u0647\u064A\u0651\u0623" };
  }
  const resetUrl = `https://app.postaura.ai/#/reset-password?token=${encodeURIComponent(token)}`;
  const html = `
  <div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1a1a1a">
    <h2 style="color:#EA5C3D;margin-bottom:8px">\u0625\u0639\u0627\u062F\u0629 \u062A\u0639\u064A\u064A\u0646 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631</h2>
    <p style="line-height:1.8;color:#444">
      \u062A\u0644\u0642\u0651\u064A\u0646\u0627 \u0637\u0644\u0628\u0627\u064B \u0644\u0625\u0639\u0627\u062F\u0629 \u062A\u0639\u064A\u064A\u0646 \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u062D\u0633\u0627\u0628\u0643 \u0641\u064A <strong>Postaura</strong>.
      \u0627\u0636\u063A\u0637 \u0627\u0644\u0632\u0631 \u0623\u062F\u0646\u0627\u0647 \u0644\u0627\u062E\u062A\u064A\u0627\u0631 \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u062C\u062F\u064A\u062F\u0629. \u0627\u0644\u0631\u0627\u0628\u0637 \u0635\u0627\u0644\u062D \u0644\u0645\u062F\u0629 \u0633\u0627\u0639\u0629 \u0648\u0627\u062D\u062F\u0629.
    </p>
    <p style="text-align:center;margin:28px 0">
      <a href="${resetUrl}" style="background:#EA5C3D;color:#fff;text-decoration:none;padding:14px 28px;border-radius:12px;font-weight:bold;display:inline-block">
        \u0625\u0639\u0627\u062F\u0629 \u062A\u0639\u064A\u064A\u0646 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631
      </a>
    </p>
    <p style="color:#888;font-size:13px;line-height:1.7">
      \u0625\u0646 \u0644\u0645 \u062A\u0637\u0644\u0628 \u0647\u0630\u0627\u060C \u062A\u062C\u0627\u0647\u0644 \u0647\u0630\u0647 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0648\u0633\u062A\u0628\u0642\u0649 \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631\u0643 \u0643\u0645\u0627 \u0647\u064A.<br>
      \u0623\u0648 \u0627\u0646\u0633\u062E \u0647\u0630\u0627 \u0627\u0644\u0631\u0627\u0628\u0637 \u0641\u064A \u0627\u0644\u0645\u062A\u0635\u0641\u062D:<br>
      <span style="color:#EA5C3D;word-break:break-all">${resetUrl}</span>
    </p>
  </div>`;
  const text2 = `\u0625\u0639\u0627\u062F\u0629 \u062A\u0639\u064A\u064A\u0646 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0644\u062D\u0633\u0627\u0628 Postaura

\u0627\u0641\u062A\u062D \u0627\u0644\u0631\u0627\u0628\u0637 \u0627\u0644\u062A\u0627\u0644\u064A \u0644\u0627\u062E\u062A\u064A\u0627\u0631 \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u062C\u062F\u064A\u062F\u0629 (\u0635\u0627\u0644\u062D \u0633\u0627\u0639\u0629 \u0648\u0627\u062D\u062F\u0629):
${resetUrl}

\u0625\u0646 \u0644\u0645 \u062A\u0637\u0644\u0628 \u0647\u0630\u0627\u060C \u062A\u062C\u0627\u0647\u0644 \u0627\u0644\u0631\u0633\u0627\u0644\u0629.`;
  const r = await sendEmail({
    to,
    subject: "\u0625\u0639\u0627\u062F\u0629 \u062A\u0639\u064A\u064A\u0646 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u2014 Postaura",
    html,
    text: text2
  });
  return { success: r.success, error: r.error };
}
async function sendWelcomeEmail(to, name) {
  if (!isEmailConfigured()) return;
  const html = `
  <div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1a1a1a">
    <h2 style="color:#EA5C3D">\u0645\u0631\u062D\u0628\u0627\u064B ${name} \u{1F44B}</h2>
    <p style="line-height:1.8;color:#444">
      \u0623\u0647\u0644\u0627\u064B \u0628\u0643 \u0641\u064A <strong>Postaura</strong>. \u062D\u0633\u0627\u0628\u0643 \u062C\u0627\u0647\u0632 \u0627\u0644\u0622\u0646 \u2014 \u064A\u0645\u0643\u0646\u0643 \u0627\u0644\u0628\u062F\u0621 \u0628\u0625\u0646\u0634\u0627\u0621 \u062A\u0635\u0627\u0645\u064A\u0645\u0643
      \u0627\u0644\u0630\u0643\u064A\u0629 \u0648\u0625\u062F\u0627\u0631\u0629 \u0639\u0644\u0627\u0645\u062A\u0643 \u0627\u0644\u062A\u062C\u0627\u0631\u064A\u0629 \u0645\u0646 \u0645\u0643\u0627\u0646 \u0648\u0627\u062D\u062F.
    </p>
    <p style="text-align:center;margin:24px 0">
      <a href="https://app.postaura.ai" style="background:#EA5C3D;color:#fff;text-decoration:none;padding:12px 24px;border-radius:12px;font-weight:bold;display:inline-block">
        \u0627\u0641\u062A\u062D Postaura
      </a>
    </p>
  </div>`;
  try {
    await sendEmail({ to, subject: "\u0645\u0631\u062D\u0628\u0627\u064B \u0628\u0643 \u0641\u064A Postaura", html, text: `\u0645\u0631\u062D\u0628\u0627\u064B ${name}\u060C \u062D\u0633\u0627\u0628\u0643 \u0641\u064A Postaura \u062C\u0627\u0647\u0632 \u0627\u0644\u0622\u0646.` });
  } catch {
  }
}

// server/routers/emailAuth.ts
init_db();
var emailAuthRouter = router({
  /** تسجيل حساب جديد بالبريد وكلمة المرور، ثم دخول فوري. */
  register: publicProcedure.input(
    z13.object({
      name: z13.string().trim().min(2, "\u0627\u0644\u0627\u0633\u0645 \u0642\u0635\u064A\u0631 \u062C\u062F\u0627\u064B").max(80),
      email: z13.string().trim().toLowerCase().email("\u0628\u0631\u064A\u062F \u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D").max(160),
      password: z13.string().min(8, "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 8 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644").max(200)
    })
  ).mutation(async ({ input, ctx }) => {
    const openId = emailOpenId(input.email);
    const existing = await getUserByOpenId(openId);
    if (existing && existing.passwordHash) {
      throw new TRPCError11({ code: "CONFLICT", message: "\u0647\u0630\u0627 \u0627\u0644\u0628\u0631\u064A\u062F \u0645\u0633\u062C\u0651\u0644 \u0645\u0633\u0628\u0642\u0627\u064B" });
    }
    const passwordHash = await hashPassword(input.password);
    await upsertEmailUser({
      openId,
      name: input.name,
      email: input.email,
      passwordHash
    });
    await setSessionCookie(ctx.req, ctx.res, openId, input.name);
    void sendWelcomeEmail(input.email, input.name);
    return { success: true };
  }),
  /** تسجيل الدخول بالبريد وكلمة المرور. */
  loginEmail: publicProcedure.input(
    z13.object({
      email: z13.string().trim().toLowerCase().email("\u0628\u0631\u064A\u062F \u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D").max(160),
      password: z13.string().min(1, "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0645\u0637\u0644\u0648\u0628\u0629").max(200)
    })
  ).mutation(async ({ input, ctx }) => {
    const openId = emailOpenId(input.email);
    const user = await getUserByOpenId(openId);
    if (!user || !user.passwordHash) {
      throw new TRPCError11({ code: "UNAUTHORIZED", message: "\u0627\u0644\u0628\u0631\u064A\u062F \u0623\u0648 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629" });
    }
    const ok = await verifyPassword(input.password, user.passwordHash);
    if (!ok) {
      throw new TRPCError11({ code: "UNAUTHORIZED", message: "\u0627\u0644\u0628\u0631\u064A\u062F \u0623\u0648 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629" });
    }
    await setSessionCookie(ctx.req, ctx.res, openId, user.name ?? input.email);
    return { success: true };
  }),
  /** طلب رابط إعادة تعيين كلمة المرور. يُعيد نجاحاً دائماً (لمنع تخمين البريد). */
  forgotPassword: publicProcedure.input(z13.object({ email: z13.string().trim().toLowerCase().email("\u0628\u0631\u064A\u062F \u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D").max(160) })).mutation(async ({ input }) => {
    const openId = emailOpenId(input.email);
    const user = await getUserByOpenId(openId);
    if (user && user.passwordHash) {
      const token = generateResetToken();
      const expiry = new Date(Date.now() + 60 * 60 * 1e3);
      await setResetToken(user.id, token, expiry);
      void sendResetEmail(input.email, token);
    }
    return { success: true };
  }),
  /** إعادة تعيين كلمة المرور برمز صالح، ثم دخول فوري. */
  resetPassword: publicProcedure.input(
    z13.object({
      token: z13.string().min(10, "\u0631\u0645\u0632 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D"),
      password: z13.string().min(8, "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 8 \u0623\u062D\u0631\u0641 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644").max(200)
    })
  ).mutation(async ({ input, ctx }) => {
    const user = await getUserByResetToken(input.token);
    if (!user || !user.resetTokenExpiry || /* @__PURE__ */ new Date() > new Date(user.resetTokenExpiry)) {
      throw new TRPCError11({ code: "BAD_REQUEST", message: "\u0627\u0644\u0631\u0627\u0628\u0637 \u0645\u0646\u062A\u0647\u064A \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0629 \u0623\u0648 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D" });
    }
    const passwordHash = await hashPassword(input.password);
    await clearResetToken(user.id, passwordHash);
    await setSessionCookie(ctx.req, ctx.res, user.openId, user.name ?? "");
    return { success: true };
  })
});

// server/routers.ts
var appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true
      };
    }),
    // حذف الحساب الذاتي — مطلب إلزامي من App Store (Guideline 5.1.1(v)).
    // يحذف المستخدم كل بياناته نهائياً ثم تُمحى الجلسة.
    deleteAccount: protectedProcedure.mutation(async ({ ctx }) => {
      if (ENV.ownerOpenId && ctx.user.openId === ENV.ownerOpenId) {
        throw new TRPCError12({
          code: "BAD_REQUEST",
          message: "\u0644\u0627 \u064A\u0645\u0643\u0646 \u062D\u0630\u0641 \u062D\u0633\u0627\u0628 \u0645\u0627\u0644\u0643 \u0627\u0644\u0645\u0648\u0642\u0639"
        });
      }
      if (ctx.user.role === "admin") {
        const admins = await countAdmins();
        if (admins <= 1) {
          throw new TRPCError12({
            code: "BAD_REQUEST",
            message: "\u0644\u0627 \u064A\u0645\u0643\u0646 \u062D\u0630\u0641 \u0622\u062E\u0631 \u0623\u062F\u0645\u0646 \u0641\u064A \u0627\u0644\u0646\u0638\u0627\u0645"
          });
        }
      }
      await deleteUserCascade(ctx.user.id);
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true };
    })
  }),
  business: businessRouter,
  content: contentRouter,
  uploads: uploadsRouter,
  account: accountRouter,
  gallery: galleryRouter,
  contact: contactRouter,
  social: socialRouter,
  push: pushRouter,
  payments: paymentsRouter,
  products: productsRouter,
  admin: adminRouter,
  authEmail: emailAuthRouter
});

// server/_core/context.ts
async function createContext(opts) {
  let user = null;
  try {
    user = await sdk.authenticateRequest(opts.req);
  } catch (error) {
    user = null;
  }
  return {
    req: opts.req,
    res: opts.res,
    user
  };
}

// server/_core/vite.ts
import express from "express";
import fs from "fs";
import { nanoid } from "nanoid";
import path2 from "path";
import { createServer as createViteServer } from "vite";

// vite.config.ts
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig } from "vite";
var PROJECT_ROOT = import.meta.dirname;
var LOG_DIR = path.join(PROJECT_ROOT, ".manus-logs");
var MAX_LOG_SIZE_BYTES = 1 * 1024 * 1024;
var TRIM_TARGET_BYTES = Math.floor(MAX_LOG_SIZE_BYTES * 0.6);
var plugins = [react(), tailwindcss()];
var vite_config_default = defineConfig({
  plugins,
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets")
    }
  },
  envDir: path.resolve(import.meta.dirname),
  root: path.resolve(import.meta.dirname, "client"),
  publicDir: path.resolve(import.meta.dirname, "client", "public"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
    chunkSizeWarningLimit: 1500,
    // لا نُحمّل أي حزمة مسبقاً (modulepreload) حتى لا تُسحب المكتبات الثقيلة مع الصفحة الأولى.
    // نترك تقسيم الحزم لـVite تلقائياً (مع React.lazy للصفحات) لتفادي كسر ترتيب تهيئة react الناتج عن التقسيم اليدوي.
    modulePreload: false
  },
  server: {
    host: true,
    allowedHosts: [
      ".manuspre.computer",
      ".manus.computer",
      ".manus-asia.computer",
      ".manuscomputer.ai",
      ".manusvm.computer",
      "localhost",
      "127.0.0.1"
    ],
    fs: {
      strict: true,
      deny: ["**/.*"]
    }
  }
});

// server/_core/vite.ts
async function setupVite(app, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    server: serverOptions,
    appType: "custom"
  });
  app.use(vite.middlewares);
  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path2.resolve(
        import.meta.dirname,
        "../..",
        "client",
        "index.html"
      );
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app) {
  const distPath = process.env.NODE_ENV === "development" ? path2.resolve(import.meta.dirname, "../..", "dist", "public") : path2.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    console.error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app.use(
    express.static(distPath, {
      // الأصول المُجزّأة بالهاش (Vite يضمّن hash في اسم الملف) آمنة للتخزين الأبدي.
      // index.html و sw.js يجب أن يبقيا طازجين دائماً ليلتقط المتصفح أي نشر جديد فوراً.
      setHeaders: (res, filePath) => {
        const base = path2.basename(filePath);
        const isHtml = filePath.endsWith(".html");
        const isServiceWorker = base === "sw.js";
        if (isHtml || isServiceWorker) {
          res.setHeader("Cache-Control", "no-cache");
        } else {
          res.setHeader(
            "Cache-Control",
            "public, max-age=31536000, immutable"
          );
        }
      }
    })
  );
  app.use("*", (_req, res) => {
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(path2.resolve(distPath, "index.html"));
  });
}

// server/_core/sitemap.ts
var ROUTES = [
  { path: "/", priority: "1.0", changefreq: "weekly" },
  { path: "/gallery", priority: "0.9", changefreq: "daily" },
  { path: "/about", priority: "0.7", changefreq: "monthly" },
  { path: "/faq", priority: "0.7", changefreq: "monthly" },
  { path: "/contact", priority: "0.6", changefreq: "monthly" },
  { path: "/privacy", priority: "0.3", changefreq: "yearly" },
  { path: "/terms", priority: "0.3", changefreq: "yearly" }
];
var FALLBACK_ORIGIN = "https://postaura.ai";
function originFromRequest(req) {
  const xfProto = req.headers["x-forwarded-proto"]?.split(",")[0]?.trim();
  const xfHost = req.headers["x-forwarded-host"]?.split(",")[0]?.trim();
  const host = xfHost || req.headers["host"];
  const proto = xfProto || req.protocol || "https";
  if (host) return `${proto}://${host}`.replace(/\/$/, "");
  return FALLBACK_ORIGIN;
}
function buildSitemapXml(origin = FALLBACK_ORIGIN, today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0]) {
  const base = origin.replace(/\/$/, "");
  const urls = ROUTES.map(
    (r) => `  <url>
    <loc>${base}${r.path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`
  ).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}
function buildRobotsTxt(origin = FALLBACK_ORIGIN) {
  const base = origin.replace(/\/$/, "");
  const aiBots = [
    "GPTBot",
    "OAI-SearchBot",
    "ChatGPT-User",
    "PerplexityBot",
    "Perplexity-User",
    "Google-Extended",
    "GoogleOther",
    "ClaudeBot",
    "Claude-Web",
    "anthropic-ai",
    "Bingbot",
    "Applebot",
    "Applebot-Extended",
    "Amazonbot",
    "meta-externalagent",
    "cohere-ai",
    "YouBot",
    "DuckAssistBot"
  ];
  const aiBlocks = aiBots.map((b) => `User-agent: ${b}
Allow: /`).join("\n\n");
  return `User-agent: *
Allow: /
Disallow: /app
Disallow: /onboarding

# \u0627\u0644\u0633\u0645\u0627\u062D \u0635\u0631\u0627\u062D\u0629\u064B \u0644\u0632\u0648\u0627\u062D\u0641 \u0646\u0645\u0627\u0630\u062C \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A (AEO/GEO)
${aiBlocks}

Sitemap: ${base}/sitemap.xml
# llms.txt \u064A\u0635\u0641 \u0627\u0644\u0645\u0646\u0635\u0629 \u0644\u0646\u0645\u0627\u0630\u062C \u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A (\u0645\u0639\u064A\u0627\u0631 GEO \u0627\u0644\u0646\u0627\u0634\u0626)
# ${base}/llms.txt
`;
}
function buildLlmsTxt(origin = FALLBACK_ORIGIN) {
  const base = origin.replace(/\/$/, "");
  return `# Postaura

> Postaura is a bilingual (Arabic & English) AI platform that turns a simple idea into professional marketing content, social posts, and advertisements for Instagram, TikTok, Snapchat, X and other platforms in seconds. It offers advanced creative minds for both products and services, writes the on-design text in the customer's own language, and requires no prior design experience.

> Postaura \u0645\u0646\u0635\u0629 \u0630\u0643\u0627\u0621 \u0627\u0635\u0637\u0646\u0627\u0639\u064A \u062B\u0646\u0627\u0626\u064A\u0629 \u0627\u0644\u0644\u063A\u0629 (\u0639\u0631\u0628\u064A/\u0625\u0646\u062C\u0644\u064A\u0632\u064A) \u062A\u062D\u0648\u0651\u0644 \u0641\u0643\u0631\u0629 \u0628\u0633\u064A\u0637\u0629 \u0625\u0644\u0649 \u0645\u062D\u062A\u0648\u0649 \u062A\u0633\u0648\u064A\u0642\u064A \u0648\u0625\u0639\u0644\u0627\u0646\u0627\u062A \u0627\u062D\u062A\u0631\u0627\u0641\u064A\u0629 \u0644\u0625\u0646\u0633\u062A\u0642\u0631\u0627\u0645 \u0648\u062A\u064A\u0643 \u062A\u0648\u0643 \u0648\u0633\u0646\u0627\u0628 \u0634\u0627\u062A \u0648\u063A\u064A\u0631\u0647\u0627 \u0641\u064A \u062B\u0648\u0627\u0646\u064D\u060C \u0628\u0639\u0642\u0648\u0644 \u0625\u0628\u062F\u0627\u0639\u064A\u0629 \u062A\u0646\u0627\u0633\u0628 \u0627\u0644\u0645\u0646\u062A\u062C\u0627\u062A \u0648\u0627\u0644\u062E\u062F\u0645\u0627\u062A\u060C \u0648\u0628\u0644\u063A\u0629 \u0639\u0645\u064A\u0644\u0643\u060C \u0648\u0628\u0644\u0627 \u062E\u0628\u0631\u0629 \u062A\u0635\u0645\u064A\u0645.

## Key pages
- [Home / \u0627\u0644\u0631\u0626\u064A\u0633\u064A\u0629](${base}/): Overview, creative minds, pricing.
- [Gallery / \u0627\u0644\u0645\u0639\u0631\u0636](${base}/gallery): Real community designs with their recipes.
- [About / \u0645\u0646 \u0646\u062D\u0646](${base}/about): Mission and what the platform does.
- [FAQ / \u0627\u0644\u0623\u0633\u0626\u0644\u0629 \u0627\u0644\u0634\u0627\u0626\u0639\u0629](${base}/faq): Common questions about features, pricing, and the free trial.
- [Contact / \u062A\u0648\u0627\u0635\u0644 \u0645\u0639\u0646\u0627](${base}/contact): Get in touch.

## How it works
1. Set up your business profile once (name, type, brand colors, logo).
2. Pick a creative mind, a content type, and a target platform.
3. Write your idea in plain language; Postaura generates a ready-to-publish design in seconds.

## Content types
Single design, carousel (multi-slide), price offer, customer testimonial, before/after, and Q&A.

## Supported platforms
Instagram (post, story, reels), TikTok, Snapchat, X (Twitter), Facebook, LinkedIn.

## Who it serves
Business owners, service providers, product sellers, online stores, freelance designers, and marketing agencies in the Arab world and beyond.

## Pricing
- Free welcome credit for every new user (full designs, no watermark; excludes promo & carousel types).
- Business plans with a monthly renewing image quota, no watermark, all minds and platforms.
- Pay-as-you-go balance top-up available to everyone.

## Notes
- The platform never fabricates customer reviews or testimonials; it uses only the real text the user provides.
- The on-design language is independent from the UI language.
`;
}
function registerSitemap(app) {
  app.get("/sitemap.xml", (req, res) => {
    res.set("Content-Type", "application/xml").send(buildSitemapXml(originFromRequest(req)));
  });
  app.get("/robots.txt", (req, res) => {
    res.set("Content-Type", "text/plain").send(buildRobotsTxt(originFromRequest(req)));
  });
  app.get("/llms.txt", (req, res) => {
    res.set("Content-Type", "text/plain; charset=utf-8").send(buildLlmsTxt(originFromRequest(req)));
  });
}

// server/_core/scheduledAdvance.ts
init_db();
init_webpush();
function platformLabel(p) {
  const map = {
    instagram: "\u0625\u0646\u0633\u062A\u0642\u0631\u0627\u0645",
    tiktok: "\u062A\u064A\u0643 \u062A\u0648\u0643",
    twitter: "\u062A\u0648\u064A\u062A\u0631/X",
    x: "\u062A\u0648\u064A\u062A\u0631/X",
    facebook: "\u0641\u064A\u0633\u0628\u0648\u0643",
    snapchat: "\u0633\u0646\u0627\u0628 \u0634\u0627\u062A"
  };
  return map[p?.toLowerCase?.()] ?? p ?? "";
}
function typeLabel(t2) {
  if (t2 === "carousel") return "\u0643\u0627\u0631\u0648\u0633\u064A\u0644";
  return "\u062A\u0635\u0645\u064A\u0645";
}
async function runAdvanceGenerations() {
  let staleFailed = 0;
  try {
    staleFailed = await failStaleContents(8);
  } catch (err) {
    console.error("[advanceGenerations] \u062A\u0639\u0630\u0651\u0631 \u062A\u0646\u0638\u064A\u0641 \u0627\u0644\u0633\u062C\u0644\u0627\u062A \u0627\u0644\u0639\u0627\u0644\u0642\u0629 (\u062E\u0637\u0623 \u0639\u0627\u0628\u0631\u060C \u0633\u062A\u064F\u0639\u0627\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0627\u0644\u062F\u0648\u0631\u0629 \u0627\u0644\u0642\u0627\u062F\u0645\u0629):", err);
  }
  let pending = [];
  try {
    pending = await listPendingContents(25);
  } catch (err) {
    console.error("[advanceGenerations] \u062A\u0639\u0630\u0651\u0631 \u062C\u0644\u0628 \u0627\u0644\u0633\u062C\u0644\u0627\u062A \u0627\u0644\u0645\u0639\u0644\u0642\u0629 (\u062E\u0637\u0623 \u0639\u0627\u0628\u0631\u060C \u0633\u062A\u064F\u0639\u0627\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0627\u0644\u062F\u0648\u0631\u0629 \u0627\u0644\u0642\u0627\u062F\u0645\u0629):", err);
  }
  let advanced = 0;
  let stillPending = 0;
  let done = 0;
  let failed = 0;
  for (const row of pending) {
    try {
      const full = await getContentById(row.id);
      if (!full) continue;
      const result = await advanceContent(full.userId, full);
      advanced++;
      if (result.status === "done") done++;
      else if (result.status === "failed") failed++;
      else stillPending++;
    } catch (err) {
      console.error(`[advanceGenerations] \u0641\u0634\u0644 \u0625\u0643\u0645\u0627\u0644 \u0627\u0644\u0633\u062C\u0644 ${row.id}:`, err);
    }
  }
  let retried = 0;
  let retryFailedCount = 0;
  try {
    const retryable = await listRetryableFailedContents(2, 24, 5);
    for (const c of retryable) {
      try {
        const ok = await retryFailedContent(c);
        if (ok) retried++;
        else retryFailedCount++;
      } catch (err) {
        retryFailedCount++;
        console.error(`[advanceGenerations] \u0641\u0634\u0644 \u0625\u0639\u0627\u062F\u0629 \u0645\u062D\u0627\u0648\u0644\u0629 \u0627\u0644\u0633\u062C\u0644 \u0627\u0644\u0641\u0627\u0634\u0644 ${c.id}:`, err);
      }
    }
  } catch (err) {
    console.error("[advanceGenerations] \u062A\u0639\u0630\u0651\u0631 \u062C\u0644\u0628 \u0627\u0644\u062A\u0635\u0627\u0645\u064A\u0645 \u0627\u0644\u0641\u0627\u0634\u0644\u0629 \u0644\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629:", err);
  }
  let finalRefunded = 0;
  try {
    finalRefunded = await refundFinalFailedContents(2, 20);
  } catch (err) {
    console.error("[advanceGenerations] \u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0627\u0644\u0645\u0631\u0643\u0632\u064A \u0644\u0644\u0641\u0627\u0634\u0644 \u0646\u0647\u0627\u0626\u064A\u0627\u064B:", err);
  }
  const awaiting = await listContentsAwaitingNotify(5, 30);
  let notified = 0;
  for (const item of awaiting) {
    try {
      const payload = item.status === "done" ? {
        title: "\u062A\u0635\u0645\u064A\u0645\u0643 \u062C\u0627\u0647\u0632",
        body: `\u0627\u0643\u062A\u0645\u0644 \u062A\u0648\u0644\u064A\u062F ${typeLabel(item.type)} \u0644\u0645\u0646\u0635\u0629 ${platformLabel(
          item.platform
        )}. \u0627\u0641\u062A\u062D \u0627\u0644\u0627\u0633\u062A\u0648\u062F\u064A\u0648 \u0644\u0639\u0631\u0636\u0647 \u0648\u062A\u0646\u0632\u064A\u0644\u0647.`,
        url: "/app/studio",
        tag: `content-${item.contentId}`
      } : {
        title: "\u062A\u0639\u0630\u0651\u0631 \u0625\u0643\u0645\u0627\u0644 \u0627\u0644\u062A\u0635\u0645\u064A\u0645",
        body: `\u0644\u0645 \u064A\u0643\u062A\u0645\u0644 \u062A\u0648\u0644\u064A\u062F ${typeLabel(item.type)} \u0644\u0645\u0646\u0635\u0629 ${platformLabel(
          item.platform
        )}.${item.refundedAt ? " \u0648\u062A\u0645\u0651 \u0627\u0633\u062A\u0631\u062F\u0627\u062F \u0645\u0627 \u062E\u064F\u0635\u0650\u0645 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B." : ""} \u064A\u0645\u0643\u0646\u0643 \u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629 \u0645\u0646 \u0627\u0644\u0627\u0633\u062A\u0648\u062F\u064A\u0648.`,
        url: "/app/studio",
        tag: `content-${item.contentId}`
      };
      const delivered = await sendPushToUser(item.userId, payload);
      await markContentNotified(item.contentId);
      if (delivered > 0) notified++;
    } catch (err) {
      console.error(`[advanceGenerations] \u0641\u0634\u0644 \u0625\u0634\u0639\u0627\u0631 \u0627\u0644\u0633\u062C\u0644 ${item.contentId}:`, err);
    }
  }
  let postsDispatched = 0;
  let postsFailed = 0;
  if (isZernioConfigured()) {
    const duePosts = await listDuePostsForDispatch(10);
    for (const p of duePosts) {
      try {
        await dispatchPostToZernio(p.id);
        postsDispatched++;
      } catch (err) {
        postsFailed++;
        console.error(`[advanceGenerations] \u0641\u0634\u0644 \u062F\u0641\u0639 \u0627\u0644\u0645\u0646\u0634\u0648\u0631 ${p.id}:`, err);
      }
    }
  }
  return {
    ok: true,
    pendingScanned: pending.length,
    staleFailed,
    retried,
    retryFailedCount,
    finalRefunded,
    advanced,
    done,
    failed,
    stillPending,
    notified,
    postsDispatched,
    postsFailed,
    timestamp: (/* @__PURE__ */ new Date()).toISOString()
  };
}
async function advanceGenerationsHandler(req, res) {
  try {
    const user = await sdk.authenticateRequest(req);
    if (!user.isCron || !user.taskUid) {
      return res.status(403).json({ error: "cron-only" });
    }
    const result = await runAdvanceGenerations();
    return res.json(result);
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    const stack = err instanceof Error ? err.stack : void 0;
    return res.status(500).json({
      error,
      stack,
      context: { url: req.originalUrl, taskUid: req.body?.taskUid },
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  }
}

// server/_core/recurringMaintenance.ts
init_db();
init_webpush();
init_plans();
var MAX_RECURRING_FAILURES = 5;
var RENEWAL_REMINDER_DAYS = 3;
var DAY_MS = 24 * 60 * 60 * 1e3;
function parseMfDate(value) {
  if (!value) return null;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}
function decideRecurringAction(args) {
  const { remoteStatus, nextPayDate, lastChargeAt, renewsAt, pendingDowngradeTier, now } = args;
  if (remoteStatus === "Uncompleted") return "fail";
  if (remoteStatus === "Canceled") {
    if (renewsAt && now >= renewsAt) return "canceled";
    return "none";
  }
  if (remoteStatus === "Active" || remoteStatus === "Draft") {
    const dueLocally = renewsAt != null && now >= renewsAt;
    const chargedAgain = nextPayDate != null && lastChargeAt != null && nextPayDate.getTime() > lastChargeAt.getTime() + DAY_MS;
    if ((dueLocally || chargedAgain) && remoteStatus === "Active") {
      return pendingDowngradeTier !== "none" ? "downgrade" : "renew";
    }
  }
  return "none";
}
async function runRecurringMaintenance() {
  const now = /* @__PURE__ */ new Date();
  const stats = { scanned: 0, renewed: 0, downgraded: 0, failed: 0, canceled: 0, reminded: 0, safetyNet: 0 };
  let remoteList = [];
  try {
    remoteList = await getRecurringPayments();
  } catch (err) {
    console.error("[recurringMaintenance] \u062A\u0639\u0630\u0651\u0631 \u062C\u0644\u0628 GetRecurringPayment:", err);
  }
  const remoteById = new Map(remoteList.map((r) => [r.recurringId, r]));
  const activeUsers = await listActiveRecurringUsers();
  for (const u of activeUsers) {
    stats.scanned++;
    try {
      if (!u.recurringId) continue;
      const remote = remoteById.get(u.recurringId);
      if (!remote) continue;
      const action = decideRecurringAction({
        remoteStatus: remote.recurringStatus,
        nextPayDate: parseMfDate(remote.nextPayDate),
        lastChargeAt: u.lastRecurringChargeAt ? new Date(u.lastRecurringChargeAt) : null,
        renewsAt: u.renewsAt ? new Date(u.renewsAt) : null,
        pendingDowngradeTier: u.pendingDowngradeTier ?? "none",
        now
      });
      if (action === "renew") {
        await applyRecurringRenewal(u.id, now);
        stats.renewed++;
        await safeNotify(u.id, {
          title: "\u062A\u0645 \u062A\u062C\u062F\u064A\u062F \u0627\u0634\u062A\u0631\u0627\u0643\u0643",
          body: `\u062A\u0645 \u062A\u062C\u062F\u064A\u062F \u0628\u0627\u0642\u062A\u0643 \u0628\u0646\u062C\u0627\u062D \u0648\u0625\u0639\u0627\u062F\u0629 \u062A\u0639\u0628\u0626\u0629 \u0631\u0635\u064A\u062F \u0635\u0648\u0631\u0643 \u0644\u0647\u0630\u0627 \u0627\u0644\u0634\u0647\u0631.`,
          url: "/app/subscription",
          tag: `renew-${u.id}`
        });
      } else if (action === "downgrade") {
        const target = u.pendingDowngradeTier;
        await applyDowngrade(u.id, target, now);
        stats.downgraded++;
        await safeNotify(u.id, {
          title: "\u062A\u0645 \u062A\u0637\u0628\u064A\u0642 \u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0628\u0627\u0642\u0629",
          body: `\u062A\u0645 \u062A\u062D\u0648\u064A\u0644\u0643 \u0625\u0644\u0649 \u0628\u0627\u0642\u0629 ${getPlan(target).name} \u0627\u0639\u062A\u0628\u0627\u0631\u0627\u064B \u0645\u0646 \u0627\u0644\u064A\u0648\u0645.`,
          url: "/app/subscription",
          tag: `downgrade-${u.id}`
        });
      } else if (action === "fail") {
        const attempts = await incrementRecurringFailure(u.id);
        if (attempts >= MAX_RECURRING_FAILURES) {
          await downgradeToFree(u.id);
          stats.failed++;
          await safeNotify(u.id, {
            title: "\u062A\u0639\u0630\u0651\u0631 \u062A\u062C\u062F\u064A\u062F \u0627\u0634\u062A\u0631\u0627\u0643\u0643",
            body: `\u0641\u0634\u0644 \u062E\u0635\u0645 \u0627\u0634\u062A\u0631\u0627\u0643\u0643 \u0628\u0639\u062F \u0639\u062F\u0651\u0629 \u0645\u062D\u0627\u0648\u0644\u0627\u062A\u060C \u0648\u062A\u0645 \u062A\u062D\u0648\u064A\u0644 \u062D\u0633\u0627\u0628\u0643 \u0644\u0644\u0628\u0627\u0642\u0629 \u0627\u0644\u0645\u062C\u0627\u0646\u064A\u0629. \u064A\u0645\u0643\u0646\u0643 \u0627\u0644\u0627\u0634\u062A\u0631\u0627\u0643 \u0645\u0646 \u062C\u062F\u064A\u062F \u0641\u064A \u0623\u064A \u0648\u0642\u062A.`,
            url: "/app/subscription",
            tag: `failed-${u.id}`
          });
        }
      } else if (action === "canceled") {
        await downgradeToFree(u.id);
        stats.canceled++;
        await safeNotify(u.id, {
          title: "\u0627\u0646\u062A\u0647\u0649 \u0627\u0634\u062A\u0631\u0627\u0643\u0643",
          body: `\u0627\u0646\u062A\u0647\u062A \u062F\u0648\u0631\u0629 \u0627\u0634\u062A\u0631\u0627\u0643\u0643 \u0627\u0644\u0645\u0644\u063A\u0649 \u0648\u062A\u0645 \u062A\u062D\u0648\u064A\u0644 \u062D\u0633\u0627\u0628\u0643 \u0644\u0644\u0628\u0627\u0642\u0629 \u0627\u0644\u0645\u062C\u0627\u0646\u064A\u0629.`,
          url: "/app/subscription",
          tag: `canceled-${u.id}`
        });
      } else {
        if (remote.recurringStatus === "Active" && u.recurringStatus !== "active") {
          await setRecurringStatus(u.id, "active");
        }
        await maybeRemind(u, now, stats);
      }
    } catch (err) {
      console.error(`[recurringMaintenance] \u0641\u0634\u0644 \u0645\u0639\u0627\u0644\u062C\u0629 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 ${u.id}:`, err);
    }
  }
  void listDueMonthlyRecurringUsers;
  void ensureQuotaFresh;
  return { ok: true, ...stats, timestamp: now.toISOString() };
}
async function recurringMaintenanceHandler(req, res) {
  try {
    const user = await sdk.authenticateRequest(req);
    if (!user.isCron || !user.taskUid) {
      return res.status(403).json({ error: "cron-only" });
    }
    const result = await runRecurringMaintenance();
    return res.json(result);
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    const stack = err instanceof Error ? err.stack : void 0;
    return res.status(500).json({ error, stack, timestamp: (/* @__PURE__ */ new Date()).toISOString() });
  }
}
async function maybeRemind(u, now, stats) {
  if (!u.renewsAt) return;
  const renews = new Date(u.renewsAt);
  const daysUntil = (renews.getTime() - now.getTime()) / DAY_MS;
  if (daysUntil < 0 || daysUntil > RENEWAL_REMINDER_DAYS) return;
  if (u.lastRenewalReminderAt) {
    const sinceReminder = (now.getTime() - new Date(u.lastRenewalReminderAt).getTime()) / DAY_MS;
    if (sinceReminder < 5) return;
  }
  const body = u.autoRenew ? `\u0633\u064A\u062A\u0645 \u062A\u062C\u062F\u064A\u062F \u0627\u0634\u062A\u0631\u0627\u0643\u0643 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B \u062E\u0644\u0627\u0644 ${Math.ceil(daysUntil)} \u064A\u0648\u0645/\u0623\u064A\u0627\u0645 \u0648\u0625\u0639\u0627\u062F\u0629 \u062A\u0639\u0628\u0626\u0629 \u0631\u0635\u064A\u062F \u0635\u0648\u0631\u0643.` : `\u064A\u0646\u062A\u0647\u064A \u0627\u0634\u062A\u0631\u0627\u0643\u0643 \u062E\u0644\u0627\u0644 ${Math.ceil(daysUntil)} \u064A\u0648\u0645/\u0623\u064A\u0627\u0645. \u0641\u0639\u0651\u0644 \u0627\u0644\u062A\u062C\u062F\u064A\u062F \u0627\u0644\u062A\u0644\u0642\u0627\u0626\u064A \u0644\u0644\u0627\u0633\u062A\u0645\u0631\u0627\u0631 \u062F\u0648\u0646 \u0627\u0646\u0642\u0637\u0627\u0639.`;
  const delivered = await sendPushToUser(u.id, {
    title: "\u062A\u0630\u0643\u064A\u0631 \u0628\u0627\u0634\u062A\u0631\u0627\u0643\u0643",
    body,
    url: "/app/subscription",
    tag: `reminder-${u.id}`
  });
  await markRenewalReminderSent(u.id, now);
  if (delivered > 0) stats.reminded++;
}
async function safeNotify(userId, payload) {
  try {
    await sendPushToUser(userId, payload);
  } catch (err) {
    console.error(`[recurringMaintenance] \u0641\u0634\u0644 \u0625\u0634\u0639\u0627\u0631 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 ${userId}:`, err);
  }
}

// server/_core/cron.ts
import cron from "node-cron";
var advanceRunning = false;
function startCronJobs() {
  cron.schedule("* * * * *", async () => {
    if (advanceRunning) return;
    advanceRunning = true;
    try {
      const result = await runAdvanceGenerations();
      if (result.advanced > 0 || result.staleFailed > 0 || result.notified > 0) {
        console.log("[cron:advance]", JSON.stringify(result));
      }
    } catch (err) {
      console.error("[cron:advance] \u062E\u0637\u0623:", err);
    } finally {
      advanceRunning = false;
    }
  });
  cron.schedule("0 3 * * *", async () => {
    try {
      const result = await runRecurringMaintenance();
      console.log("[cron:recurring]", JSON.stringify(result));
    } catch (err) {
      console.error("[cron:recurring] \u062E\u0637\u0623:", err);
    }
  });
  console.log("[cron] \u0645\u0647\u0627\u0645 Cron \u0645\u064F\u0641\u0639\u064E\u0651\u0644\u0629: advanceGenerations (\u0643\u0644 \u062F\u0642\u064A\u0642\u0629) + recurringMaintenance (\u064A\u0648\u0645\u064A\u0627\u064B 03:00 UTC)");
}

// server/_core/paymentWebhook.ts
function pick(obj, keys) {
  if (!obj || typeof obj !== "object") return void 0;
  const lowerMap = {};
  for (const key of Object.keys(obj)) lowerMap[key.toLowerCase()] = obj[key];
  for (const k of keys) {
    const v = lowerMap[k.toLowerCase()];
    if (v != null && v !== "") return String(v);
  }
  return void 0;
}
async function paymentWebhookHandler(req, res) {
  try {
    const body = req.body ?? {};
    const data = body.Data ?? body.data ?? body;
    const refRaw = pick(data, ["CustomerReference"]) ?? pick(body, ["CustomerReference"]);
    const paymentId = refRaw ? parseInt(refRaw, 10) : NaN;
    const gatewayPaymentId = pick(data, ["PaymentId"]) ?? pick(body, ["PaymentId"]) ?? void 0;
    if (!Number.isFinite(paymentId) || paymentId <= 0) {
      res.status(200).json({ ok: false, reason: "missing_reference" });
      return;
    }
    const result = await verifyAndFulfillPayment(paymentId, gatewayPaymentId);
    res.status(200).json({ ok: true, status: result.status });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
}

// server/_core/zernioWebhook.ts
init_env();
init_db();
function normalizePlatformResults(platforms) {
  if (!Array.isArray(platforms)) return [];
  return platforms.map((p) => {
    const designer = ZERNIO_PLATFORM_REVERSE[p.platform] ?? p.platform;
    const url = p.publishedUrl ?? p.url;
    const out = {
      platform: designer,
      status: (p.status ?? "pending").toLowerCase()
    };
    if (url) out.url = url;
    if (p.error) out.error = p.error;
    return out;
  });
}
function mapEventToStatus(event, results) {
  switch (event) {
    case "post.scheduled":
      return "scheduled";
    case "post.published":
      return "posted";
    case "post.failed":
      return "failed";
    case "post.partial":
      return "partial";
    default:
      break;
  }
  if (results.length > 0) {
    const ok = results.filter((r) => r.status === "published").length;
    if (ok === results.length) return "posted";
    if (ok === 0) return "failed";
    return "partial";
  }
  return null;
}
async function zernioWebhookHandler(req, res) {
  try {
    const raw = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : typeof req.body === "string" ? req.body : JSON.stringify(req.body ?? {});
    const signature = req.headers["x-zernio-signature"] ?? req.headers["x-webhook-signature"];
    const secret = ENV.zernioWebhookSecret;
    if (!verifyWebhookSignature(raw, signature, secret)) {
      res.status(401).json({ ok: false, reason: "invalid_signature" });
      return;
    }
    let payload;
    try {
      payload = JSON.parse(raw);
    } catch {
      res.status(400).json({ ok: false, reason: "invalid_json" });
      return;
    }
    const event = payload.event ?? "";
    if (event.startsWith("account.")) {
      const acc = payload.account;
      if (acc?.platform) {
        const designer = ZERNIO_PLATFORM_REVERSE[acc.platform] ?? acc.platform;
        const connected = event === "account.connected";
        try {
          await markSocialConnectionStatus(designer, connected ? "connected" : "disconnected");
        } catch {
        }
      }
      res.status(200).json({ ok: true });
      return;
    }
    if (event.startsWith("post.")) {
      const post = payload.post;
      const zid = post?.id ?? post?._id;
      if (!zid) {
        res.status(200).json({ ok: true, reason: "missing_post_id" });
        return;
      }
      const existing = await getScheduledPostByZernioId(String(zid));
      if (!existing) {
        res.status(200).json({ ok: true, reason: "post_not_found" });
        return;
      }
      const results = normalizePlatformResults(post?.platforms);
      const status = mapEventToStatus(event, results);
      if (!status) {
        res.status(200).json({ ok: true, reason: "unhandled_event" });
        return;
      }
      const failed = results.filter((r) => r.status === "failed");
      const errorMessage = status === "failed" || status === "partial" ? failed.map((f) => `${f.platform}: ${f.error ?? "failed"}`).join(" \xB7 ") || null : null;
      const postedAt = status === "posted" || status === "partial" ? post?.publishedAt ? new Date(post.publishedAt) : /* @__PURE__ */ new Date() : null;
      await applyWebhookToPost(String(zid), {
        status,
        platformResults: results.length > 0 ? JSON.stringify(results) : null,
        errorMessage,
        postedAt
      });
      res.status(200).json({ ok: true });
      return;
    }
    res.status(200).json({ ok: true, reason: "ignored_event" });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
}

// server/_core/index.ts
function isPortAvailable(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}
async function findAvailablePort(startPort = 3e3) {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}
async function startServer() {
  const app = express2();
  app.set("trust proxy", true);
  const server = createServer(app);
  app.post(
    "/api/webhooks/zernio",
    express2.raw({ type: "*/*", limit: "5mb" }),
    zernioWebhookHandler
  );
  app.use(express2.json({ limit: "50mb" }));
  app.use(express2.urlencoded({ limit: "50mb", extended: true }));
  registerStorageProxy(app);
  registerOAuthRoutes(app);
  registerGoogleOAuthRoutes(app);
  registerAppleOAuthRoutes(app);
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext
    })
  );
  app.post("/api/scheduled/advanceGenerations", advanceGenerationsHandler);
  app.post("/api/scheduled/recurringMaintenance", recurringMaintenanceHandler);
  app.post("/api/payments/webhook", paymentWebhookHandler);
  registerSitemap(app);
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);
  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }
  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
    startCronJobs();
  });
}
startServer().catch(console.error);
