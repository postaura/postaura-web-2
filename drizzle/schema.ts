import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal, boolean, customType } from "drizzle-orm/mysql-core";

/**
 * نوع MEDIUMTEXT (حد 16MB) — عمود carouselSlides يخزّن JSON لثلاثة برومبتات
 * كبيرة (الإبداعي/الانقلاب ~14KB لكل إعلان) فيتجاوز حد TEXT (64KB).
 */
const mediumtext = customType<{ data: string }>({
  dataType() {
    return "mediumtext";
  },
});

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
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
  // ===== MyFatoorah v3 Vendor-Managed Recurring (التوكنة والخصم الذاتي) =====
  /**
   * نمط التكرار المعتمد للمستخدم:
   * managed = الطريقة القديمة (MyFatoorah تخصم) — متروك للتوافق الخلفي.
   * vendor  = الطريقة الجديدة (نخصم نحن عبر التوكن المحفوظ).
   */
  recurringMode: mysqlEnum("recurringMode", ["managed", "vendor"]).default("vendor").notNull(),
  /**
   * توكن البطاقة المحفوظة لدى MyFatoorah (mftoken) — يُستخدم للخصم الشهري الذاتي.
   * null = لا توجد بطاقة محفوظة (لم يشترك شهرياً بـ vendor بعد / أُلغيت).
   */
  cardToken: varchar("cardToken", { length: 128 }),
  /** رقم البطاقة المُقنّع للعرض في لوحة التحكم وصفحة المستخدم (مثل 4242xxxxxx4242). */
  cardMasked: varchar("cardMasked", { length: 32 }),
  /** علامة البطاقة المحفوظة (Visa/Master/...). */
  cardBrand: varchar("cardBrand", { length: 32 }),
  /**
   * هوية العميل الثابتة لدى MyFatoorah (CustomerIdentifier) لربط بطاقاته المحفوظة.
   * تُبنى من معرّف المستخدم (postaura-user-{id}).
   */
  mfCustomerReference: varchar("mfCustomerReference", { length: 64 }),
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
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * النشاط التجاري المرتبط بكل مستخدم.
 * يخزن بيانات الإعداد المستخدمة في محرك الأوامر (Biz).
 */
export const businesses = mysqlTable("businesses", {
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
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Business = typeof businesses.$inferSelect;
export type InsertBusiness = typeof businesses.$inferInsert;

/**
 * مكتبة المنتجات/الخدمات لكل علامة تجارية.
 * عناصر قابلة لإعادة الاستخدام (اسم + وصف + صورة اختيارية) تُحقن في محرك البرومبت
 * ليصمّم النظام للمنتج الحقيقي للعميل بدل صنف متخيّل.
 */
export const products = mysqlTable("products", {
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
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;

/**
 * سجل المحتوى المولّد لكل مستخدم.
 * يخزن الأمر (prompt) الناتج عن المحرك الأصلي والنتيجة المولّدة من LLM.
 */
export const contents = mysqlTable("contents", {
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
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Content = typeof contents.$inferSelect;
export type InsertContent = typeof contents.$inferInsert;

/**
 * معاملات الرصيد (تعبئة / خصم) للحر/الوكالة.
 * topup = تعبئة رصيد، charge = خصم عند التوليد.
 */
export const creditTransactions = mysqlTable("credit_transactions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  kind: mysqlEnum("kind", ["topup", "charge", "refund"]).notNull(),
  /** المبلغ بالدولار (موجب للتعبئة، موجب للخصم ويُفهم حسب kind). */
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  /** الرصيد بعد المعاملة. */
  balanceAfter: decimal("balanceAfter", { precision: 10, scale: 2 }).notNull(),
  note: varchar("note", { length: 255 }),
  contentId: int("contentId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type CreditTransaction = typeof creditTransactions.$inferSelect;
export type InsertCreditTransaction = typeof creditTransactions.$inferInsert;


/**
 * ربط حسابات المنصات الاجتماعية لكل مستخدم (عبر Later لاحقاً).
 * تظهر واجهة الربط للجميع، لكن الربط الفعلي محدود لمشتركي الباقة الشهرية.
 * status: pending = قيد الإعداد (Later غير مهيّأ بعد) / connected = مربوط فعلياً / error = فشل.
 */
export const socialConnections = mysqlTable("social_connections", {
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
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SocialConnection = typeof socialConnections.$inferSelect;
export type InsertSocialConnection = typeof socialConnections.$inferInsert;


/**
 * اشتراكات Web Push — كل اشتراك يمثّل جهازاً/متصفحاً وافق على الإشعارات.
 * يُرسَل إليها إشعار اكتمال التوليد مباشرةً (مثل إشعارات التطبيقات) حتى لو كان الموقع مغلقاً.
 * endpoint فريد لكل اشتراك (هو معرّف المتصفح لدى خدمة Push).
 */
export const pushSubscriptions = mysqlTable("push_subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  /** عنوان نقطة الدفع الفريد من المتصفح (يُستخدم كمفتاح فريد). */
  endpoint: varchar("endpoint", { length: 512 }).notNull().unique(),
  /** مفتاح p256dh لتشفير الحمولة. */
  p256dh: varchar("p256dh", { length: 255 }).notNull(),
  /** مفتاح auth لتشفير الحمولة. */
  auth: varchar("auth", { length: 255 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type PushSubscription = typeof pushSubscriptions.$inferSelect;
export type InsertPushSubscription = typeof pushSubscriptions.$inferInsert;

/**
 * منشورات النشر/الجدولة إلى وسائل التواصل (عبر Later).
 * تربط صورة مولّدة (content) بنص caption يكتبه العميل ومنصات مستهدفة ووقت النشر.
 * حصري للمشتركين شهرياً (يُفرَض في الراوتر).
 */
export const scheduledPosts = mysqlTable("scheduled_posts", {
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
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type ScheduledPost = typeof scheduledPosts.$inferSelect;
export type InsertScheduledPost = typeof scheduledPosts.$inferInsert;


/**
 * سجل المدفوعات عبر بوابة MyFatoorah.
 * كل صف يمثّل عملية دفع واحدة (اشتراك/تعبئة رصيد/شراء صور إضافية).
 * مصدر الحقيقة لحالة الدفع هو GetPaymentStatus من MyFatoorah (لا نثق بالـredirect وحده).
 */
export const payments = mysqlTable("payments", {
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
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Payment = typeof payments.$inferSelect;
export type InsertPayment = typeof payments.$inferInsert;

/**
 * معاملات Apple In-App Purchase المتحقّق منها (iOS فقط).
 * الدفع على iOS يتم عبر StoreKit؛ الخادم يتحقّق من الإيصال ثم ينفّذ الإيفاء.
 * transactionId فريد ويمنع منح نفس المعاملة مرتين (idempotency).
 */
export const appleTransactions = mysqlTable("appleTransactions", {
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
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type AppleTransaction = typeof appleTransactions.$inferSelect;
export type InsertAppleTransaction = typeof appleTransactions.$inferInsert;


/**
 * أكواد الخصم (الكوبونات) — رصيد مجاني يُمنح لمحفظة المستخدم عند الاستبدال.
 * قابلة للطباعة والنشر. كل كود فريد. يُنشئها/يديرها الأدمن من لوحة التحكم.
 */
export const coupons = mysqlTable("coupons", {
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
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type Coupon = typeof coupons.$inferSelect;
export type InsertCoupon = typeof coupons.$inferInsert;

/**
 * سجل استبدالات الكوبونات — كل صف = استبدال مستخدم واحد لكود واحد.
 * يمنع التكرار (oncePerUser) ويوثّق المبلغ الممنوح.
 */
export const couponRedemptions = mysqlTable("coupon_redemptions", {
  id: int("id").autoincrement().primaryKey(),
  couponId: int("couponId").notNull(),
  userId: int("userId").notNull(),
  /** الكود وقت الاستبدال (لقطة للتاريخ). */
  code: varchar("code", { length: 64 }).notNull(),
  /** المبلغ الممنوح فعلياً بالدولار. */
  creditAmount: decimal("creditAmount", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type CouponRedemption = typeof couponRedemptions.$inferSelect;
export type InsertCouponRedemption = typeof couponRedemptions.$inferInsert;

/**
 * سجل التدقيق الإداري — يوثّق كل إجراء حسّاس يقوم به الأدمن.
 * ضروري للمساءلة والاحترافية (مَن فعل ماذا، على مَن، ومتى).
 */
export const adminAuditLog = mysqlTable("admin_audit_log", {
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
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type AdminAuditLog = typeof adminAuditLog.$inferSelect;
export type InsertAdminAuditLog = typeof adminAuditLog.$inferInsert;

/**
 * صندوق وارد إعلانات البثّ — سجل الإعلانات الجماعية المُرسَلة عبر Push.
 * يوثّق ما أُرسل ومتى وكم وصل.
 */
export const broadcasts = mysqlTable("broadcasts", {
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
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type Broadcast = typeof broadcasts.$inferSelect;
export type InsertBroadcast = typeof broadcasts.$inferInsert;


/**
 * رسائل نموذج «تواصل معنا» — تُخزَّن لعرضها في صندوق وارد لوحة التحكم.
 * تُرسَل أيضاً كإشعار لمالك المشروع (notifyOwner) لحظة الاستلام.
 */
export const contactMessages = mysqlTable("contact_messages", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  subject: varchar("subject", { length: 160 }).notNull(),
  message: text("message").notNull(),
  /** هل قرأها الأدمن. */
  isRead: boolean("isRead").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type ContactMessage = typeof contactMessages.$inferSelect;
export type InsertContactMessage = typeof contactMessages.$inferInsert;

/**
 * إعدادات النظام العامة — مخزّن مفتاح/قيمة بسيط يديره الأدمن من اللوحة.
 * يُستخدم لتجاوز القيم المُرمّزة في الكود دون الحاجة إلى نشر جديد:
 * - welcomeCredit: الرصيد الترحيبي المجاني بالدولار (افتراضي 3).
 * - extraImagePrice: سعر الصورة الإضافية بالدولار (افتراضي 1).
 * - plan.<tier>.monthlyPrice / plan.<tier>.monthlyImages / plan.<tier>.active: تجاوزات الباقات.
 * القيمة تُخزَّن كنص (string) ويُفسَّر النوع عند القراءة.
 */
export const systemSettings = mysqlTable("system_settings", {
  id: int("id").autoincrement().primaryKey(),
  settingKey: varchar("settingKey", { length: 128 }).notNull().unique(),
  settingValue: text("settingValue").notNull(),
  updatedBy: int("updatedBy"),
  updatedAt: timestamp("updatedAt").defaultNow().notNull().onUpdateNow(),
});
export type SystemSetting = typeof systemSettings.$inferSelect;
export type InsertSystemSetting = typeof systemSettings.$inferInsert;


/**
 * إشارات منح الرصيد المجاني (مكافحة الاستغلال).
 * يُسجَّل عند منح المجاني لأول مرة لكل حساب: بصمة الجهاز + IP + userId.
 * يُستخدم لكشف إنشاء عدة حسابات من نفس الجهاز/الشبكة لاستنزاف المجاني.
 * لا يُخزَّن أي محتوى حسّاس — فقط تجزئة (hash) للبصمة وعنوان IP.
 */
export const freeGrantSignals = mysqlTable("free_grant_signals", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  /** تجزئة بصمة الجهاز/المتصفح (SHA-256، 64 محرفاً hex). */
  fingerprint: varchar("fingerprint", { length: 64 }).notNull(),
  /** عنوان IP المستخرج من الطلب (IPv4/IPv6). */
  ip: varchar("ip", { length: 64 }).notNull(),
  /** أول جزء من شبكة IP (للتجميع التقريبي حسب الشبكة، مثل /24). */
  ipPrefix: varchar("ipPrefix", { length: 64 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type FreeGrantSignal = typeof freeGrantSignals.$inferSelect;
export type InsertFreeGrantSignal = typeof freeGrantSignals.$inferInsert;


/**
 * دعوات أعضاء الفريق المعلّقة — عند إضافة أدمن/وسيط بالإيميل قبل أن يسجّل دخوله.
 * يُطبَّق الدور تلقائياً عند أول دخول للمستخدم (مطابقة بالبريد، غير حساس لحالة الأحرف).
 */
export const teamInvites = mysqlTable("team_invites", {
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
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type TeamInvite = typeof teamInvites.$inferSelect;
export type InsertTeamInvite = typeof teamInvites.$inferInsert;
