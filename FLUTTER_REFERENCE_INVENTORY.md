# الجرد المرجعي الكامل لمشروع Postaura — أساس بناء تطبيق Flutter

> **الغرض:** هذه الوثيقة هي الجرد الكامل لكل شاشة وقسم وحقل ووظيفة في الموقع الحالي، مستخرجة **من الكود الفعلي** (لا من الذاكرة). تُستخدم كـ«مصدر الحقيقة» المتّفق عليه لبناء تطبيق Flutter دون زيادة ودون نقص. أي بند هنا = شاشة/عنصر يجب أن يظهر في التطبيق. أي بند غير موجود هنا = لا يُضاف.

---

## 1. الهوية البصرية (Brand & Theme)

| العنصر | القيمة الفعلية في الكود |
|---|---|
| اسم العلامة (عربي/إنجليزي) | **Postaura** (موحّد في اللغتين) |
| اللون الأساسي (Primary) | مرجاني **#E8503A** — `oklch(0.628 0.181 32.5)` |
| اللون الثانوي (Secondary) | كحلي **#1B2559** — `oklch(0.28 0.075 268)` |
| الخلفية | أبيض `oklch(1 0 0)` |
| النص الأساسي | كحلي داكن `oklch(0.21 0.04 264)` |
| نصف قطر الحواف (radius) | `0.85rem` |
| البريد الرسمي | info@postaura.ai |
| النطاق | postaura.ai |
| الاتجاه | **RTL** للعربية، LTR للإنجليزية (التطبيق ثنائي اللغة) |
| الثيم | فاتح (Light) |

---

## 2. خريطة المسارات الكاملة (من App.tsx)

### أ) مسارات عامة (لا تتطلب تسجيل دخول)
| المسار | الشاشة | الوصف |
|---|---|---|
| `/` | Home | صفحة الهبوط التسويقية |
| `/onboarding` | Onboarding | إعداد أولي للنشاط |
| `/gallery` | Gallery | معرض عام للتصاميم |
| `/about` | About | عن المنصة |
| `/contact` | Contact | نموذج تواصل |
| `/privacy` | Privacy | سياسة الخصوصية |
| `/terms` | Terms | الشروط والأحكام |
| `/faq` | Faq | الأسئلة الشائعة |
| `/payment/result` | PaymentResult | نتيجة الدفع |

### ب) مسارات التطبيق (تتطلب تسجيل دخول — داخل AppLayout)
| المسار | الشاشة | الوصف |
|---|---|---|
| `/app` | Generator | **الاستوديو/المولّد** (الشاشة الرئيسية بعد الدخول) |
| `/app/studio` | Studio | استوديو التصاميم المولّدة |
| `/app/history` | History | سجل التصاميم |
| `/app/business` | BusinessSetup | إعداد النشاط التجاري |
| `/app/products` | Products | مكتبة المنتجات |
| `/app/brands` | Brands | العلامات/الأنشطة المحفوظة |
| `/app/credits` | Credits | الرصيد والمعاملات |
| `/app/subscription` | Subscription | الاشتراك والباقات |
| `/app/social` | SocialConnect | ربط الحسابات الاجتماعية |
| `/app/posts` | PostsSchedule | المنشورات المجدولة |

### ج) مسارات لوحة الإدارة (للمسؤولين فقط — داخل AdminLayout)
| المسار | الشاشة | adminOnly |
|---|---|---|
| `/admin` | AdminOverview | نظرة عامة |
| `/admin/users` | AdminUsers | المستخدمون |
| `/admin/users/:id` | AdminUserDetail | تفاصيل مستخدم |
| `/admin/credit` | AdminCredit | الرصيد ✓ |
| `/admin/finance` | AdminFinance | المالية ✓ |
| `/admin/subscriptions` | AdminSubscriptions | الاشتراكات ✓ |
| `/admin/generations` | AdminGenerations | التوليدات |
| `/admin/gallery` | AdminGallery | المعرض |
| `/admin/coupons` | AdminCoupons | الكوبونات |
| `/admin/broadcast` | AdminBroadcast | البث/الإشعارات |
| `/admin/fraud` | AdminFraud | مراقبة الاحتيال ✓ |
| `/admin/audit` | AdminAudit | سجل التدقيق |
| `/admin/settings` | AdminSettings | الإعدادات ✓ |

---

## 3. تنقّل التطبيق (AppLayout — الشريط الجانبي)

عناصر التنقّل الرئيسية داخل منطقة `/app` (ستتحول في الجوال إلى Bottom Navigation + قائمة جانبية/Drawer):
- الاستوديو (Generator) `/app`
- تصاميمي (Studio) `/app/studio`
- السجل (History) `/app/history`
- النشاط (BusinessSetup) `/app/business`
- المنتجات (Products) `/app/products`
- العلامات (Brands) `/app/brands`
- الرصيد (Credits) `/app/credits`
- الاشتراك (Subscription) `/app/subscription`
- الربط الاجتماعي (SocialConnect) `/app/social`
- المنشورات (PostsSchedule) `/app/posts`

---

## 4. الكتالوج الإبداعي (catalog.ts) — جوهر المنتج

### العقول (MODES) — بالترتيب الفعلي الحالي
| # | المعرّف الداخلي | الاسم المعروض | الوصف القصير | لِمَن |
|---|---|---|---|---|
| 1 (افتراضي) | `inqilab` | **الإعلاني** | تحول جسدي بصري — عقل مبني على قواعد الفيزياء في علم التصميم | الكل |
| 2 | `conceptual_services` | إبداعي | إعلان عاطفي مفاهيمي — قواعد احترافية عالمية | الكل |
| 3 | `dawaran` | بلا حدود | تحول فيزيائي شامل — قواعد فازت بجوائز الأوسكار | الكل |
| 4 | `conceptual` | المفاهيمي | إعلان عاطفي مفاهيمي — قواعد نفسية | الكل |
| 5 | `hurr` | بلا قيود | إعلان فاخر بألوان حرة (20 لوناً يختار العميل أحدها) | الكل |

### أنواع المحتوى (TYPES) — من واجهة الاستوديو
كاروسيل (carousel) · ترويجي (promotional) · إبداعي · قبل/بعد (beforeafter) · شهادة عميل (testimonial) · عرض سعري (offer) · تصحيح خرافة (myth) · إطلاق منتج (launch) · سؤال وجواب (faq) · تهنئة (occasion) · سناب (snap)
> ملاحظة: لكل نوع حقول إدخال مشروطة خاصة (مفصّلة في قسم الاستوديو).

### المنصات (PLATS) — كل منصة لها نسبة أبعاد وأبعاد وتلميحات
انستقرام ستوري · انستقرام ريلز · انستقرام بوست · تويتر/X · (وغيرها حسب catalog.ts)

### النبرات (TONES) — الأولى الافتراضية
الأولى المعروضة **«إبداعية»** (قيمتها الداخلية `"مضحكة وخفيفة"`) — ثم بقية النبرات.

---

## 5. الشاشات بالتفصيل (الحقول والوظائف)

### 5.1 الاستوديو/المولّد (Generator) — `/app`
**أهم شاشة.** التدفق:
1. **اختيار نوع المحتوى** (`gen.type.label`) — شبكة أنواع (كاروسيل/ترويجي/إبداعي...).
2. **اختيار المنصة** (`gen.platform.label`).
3. **اختيار النبرة** (`gen.tone.label`).
4. **اختيار العقل** (MODES) — افتراضي «الإعلاني».
5. **لون الهوية** (`gen.color.label`) — مطلوب لبعض الأنماط (نمط hurr يفرض اختيار لون من 20).
6. **المنتج** (اختياري) — رفع صورة / اختيار من المكتبة / التقاط بالكاميرا.
7. حقول مشروطة حسب النوع:
   - **offer (عرض سعري):** اسم المنتج، إضافات، السعر قبل/بعد، العملة (مع «أخرى»).
   - **promotional (ترويجي):** الجمهور، الهدف، العرض، CTA، رابط المتجر، اسم التطبيق، جهة التواصل، قيمة الخصم.
   - **testimonial (شهادة):** نص الشهادة.
   - حقول نصية مخصّصة لـ snap/beforeafter/faq/launch/myth/occasion.
8. **زر التوليد** → حالة توليد (pending) → استطلاع `pollStatus` → نتيجة.

**الاستعلامات الخلفية:** `account.status`, `business.get`, `content.eligibility`, `content.generate`, `content.pollStatus`, `products.list`, `uploads.uploadImage`.

> **ملاحظة مهمة:** أُزيل بانر «وضع التجربة المجانية» (لم يعد يُعرض).

### 5.2 تصاميمي (Studio) — `/app/studio`
عرض التصاميم المولّدة، مع: حالة التوليد (تحضير/رسم/إنهاء)، **تحميل** الصورة، **إعادة توليد** (regenerate)، **حذف**. حالة فارغة + زر «توليد جديد».
**الخلفية:** `content.delete`, `content.pollStatus`, `content.regenerate`.

### 5.3 السجل (History) — `/app/history`
قائمة التصاميم، **تحميل**، **نشر/إلغاء نشر** (publish/unpublish)، حذف، دعم شرائح الكاروسيل (slides). استطلاع المعلّقة تلقائياً.
**الخلفية:** `content.list`, `content.delete`, `content.pollStatus`, `content.publish`, `content.unpublish`.

### 5.4 إعداد النشاط (BusinessSetup) — `/app/business`
الحقول: نوع النشاط (خدمة/منتج)، اسم النشاط، وصف النشاط (نص حسب النوع)، ألوان الهوية، شعار (رفع logo)، خيار «استخدام ألوان الشعار».
**الخلفية:** `business.get/list/save/setActive/delete`.

### 5.5 المنتجات (Products) — `/app/products`
قائمة المنتجات + نموذج إضافة/تعديل: الاسم، الوصف، السعر + العملة، الهاتف، الموقع الإلكتروني، صورة المنتج، «حفظ كافتراضي للتواصل». حذف.
**الخلفية:** `products.list/contactDefaults/create/update/delete`.

### 5.6 العلامات (Brands) — `/app/brands`
إدارة الأنشطة/العلامات المحفوظة (قائمة + تفعيل + حذف) — تعتمد على `business.*`.

### 5.7 الرصيد (Credits) — `/app/credits`
عرض الرصيد، باقات الشحن (`topupPackages`)، شراء، **استبدال كوبون** (`redeemCoupon`)، سجل المعاملات (`transactions`).
**الخلفية:** `account.status/topupPackages/transactions/redeemCoupon`, `payments.createCheckout`.

### 5.8 الاشتراك (Subscription) — `/app/subscription`
عرض الباقات، الاشتراك، **إلغاء التجديد التلقائي**، **طلب تخفيض الباقة** (requestDowngrade) وإلغاؤه.
**الخلفية:** `account.status`, `payments.createCheckout/cancelAutoRenew/requestDowngrade/cancelPendingDowngrade`.

### 5.9 الربط الاجتماعي (SocialConnect) — `/app/social`
ربط/فصل الحسابات، مزامنة، ضبط الإشعارات، النشر.
**الخلفية:** `social.list/connect/syncAccounts/disconnect/setNotify/publish/registerWebhook`.

### 5.10 المنشورات المجدولة (PostsSchedule) — `/app/posts`
قائمة المنشورات، تسجيل webhook، **إعادة محاولة** منشور فاشل.
**الخلفية:** `social.listPosts/registerWebhook/retryPost`.

---

## 6. الصفحات العامة

### 6.1 صفحة الهبوط (Home) — أقسامها
- **Hero:** شارة، عنوان مزدوج، وصف، زر CTA رئيسي + ثانوي، ملاحظة المجاني (5 تصاميم/5$).
- شريط إحصائي.
- **features (#features):** عرض العقول/الميزات.
- **inspire (#inspire):** إلهام/أمثلة.
- **how (#how):** كيف يعمل (3 خطوات).
- **pricing (#pricing):** الباقات (شهري/سنوي) + الدفع حسب الاستخدام (PAYG) + ملاحظة المجاني.
- **faq (#faq):** أسئلة شائعة.
- فوتر.

### 6.2 الباقات (shared/plans.ts)
| المعرّف | الاسم | السعر الشهري ($) | صور/شهر | ملاحظة |
|---|---|---|---|---|
| starter | المبتدئة | 40 | 45 | — |
| growth | النمو | 80 | 90 | — |
| pro | الاحترافية | 99 | 120 | الأكثر طلباً (highlight) |
| business | الأعمال | 150 | 200 | — |
| advanced | المتقدمة | 199 | 250 | — |

- **الخصم السنوي:** 20% (`YEARLY_DISCOUNT = 0.2`).
- **سعر الصورة الإضافية:** 1$ (`EXTRA_IMAGE_PRICE = 1`).
- **الرصيد الترحيبي المجاني:** 5 تصاميم (`FREE_LIMIT = 5`) — قابل للتعديل من لوحة التحكم.

### 6.3 صفحات أخرى
About / Contact (نموذج `contact.submit`) / Privacy / Terms / FAQ / PaymentResult (`payments.verify`).

---

## 7. لوحة الإدارة (AdminLayout) — الفروع والوظائف

| الفرع | الوظائف الخلفية الرئيسية |
|---|---|
| نظرة عامة (overview) | إحصائيات عامة |
| المستخدمون (users) | `lookupByEmail`, `setRole`, `addTeamMember`, `pendingInvites`, `cancelInvite` |
| الرصيد (credit) ✓ | `grantCredit`, `refund` |
| المالية (finance) ✓ | `payments` |
| الاشتراكات (subscriptions) ✓ | `recurring`, `cancelUserRecurring`, `setRecurringState` |
| التوليدات (generations) | `deleteFailedContents` |
| المعرض (gallery) | إدارة المعرض العام |
| الكوبونات (coupons) | إنشاء/تفعيل/تعطيل كوبونات |
| البث (broadcast) | إرسال إشعارات + سجل |
| الاحتيال (fraud) ✓ | مراقبة |
| التدقيق (audit) | سجل الإجراءات |
| الإعدادات (settings) ✓ | `settings`, `updateSetting` (منها freeLimit) |

> **ملاحظة قرار:** عادةً لوحة الإدارة لا تُبنى في تطبيق العميل (الجوال) — تبقى على الويب. سنناقش في المرحلة التالية هل نضمّنها في التطبيق أم نقصرها على الويب.

---

## 8. المصادقة (Authentication)
- الدخول عبر **بوابة Manus OAuth** (Apple / Google / Microsoft) — لا يوجد إيميل+كلمة مرور.
- في Flutter سيتطلب ذلك تدفّق OAuth عبر متصفح داخلي (WebView/Custom Tabs) ثم redirect — **نقطة تقنية تحتاج معالجة خاصة في الجوال** (سنفصّلها في مرحلة التصميم).

---

## 9. نقاط تقنية حرجة للجوال (تحتاج قراراً في المرحلة 2)
1. **المصادقة (OAuth):** كيفية تنفيذ تدفّق Manus OAuth داخل تطبيق Flutter (deep link / redirect).
2. **الـ API:** التطبيق سيستهلك نفس راوترات tRPC عبر HTTP — يحتاج طبقة شبكة في Flutter.
3. **رفع الصور والكاميرا:** التقاط/رفع صور المنتج.
4. **الدفع (MyFatoorah):** تدفّق الدفع داخل التطبيق (WebView أو redirect).
5. **الإشعارات (Push):** الحالي Web Push (VAPID) — في الجوال يحتاج FCM/APNs.
6. **التحميل (تنزيل الصور):** حفظ في معرض الجهاز.
7. **ثنائية اللغة + RTL:** دعم كامل في Flutter.

---

## 10. ملخص الإحصاء
- **شاشات عامة:** 9
- **شاشات تطبيق (مستخدم):** 10
- **شاشات إدارة:** 13
- **راوترات خلفية:** 12 (business, content, uploads, account, gallery, contact, social, push, payments, products, admin, system)
- **مفاتيح ترجمة:** ~2353 (عربي + إنجليزي)
