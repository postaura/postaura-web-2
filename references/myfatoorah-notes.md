# ملاحظات تكامل MyFatoorah (مرجع البناء)

## المصادقة
- Header: `Authorization: Bearer {API_KEY}`
- API Key يُولّد من البوابة: Integration Settings → API Key (V2 token).
- Multi-country: لكل دولة مفتاح مختلف.

## عناوين API (Base URLs)
| البيئة | API URL |
|---|---|
| Test (Sandbox) | https://apitest.myfatoorah.com/ |
| الكويت/البحرين/الأردن/عُمان | https://api.myfatoorah.com/ |
| الإمارات | https://api-ae.myfatoorah.com/ |
| السعودية | https://api-sa.myfatoorah.com/ |

- الحساب كويتي → الإنتاج يستخدم `https://api.myfatoorah.com/`.
- **العرض والتحصيل بالدولار (USD)** عبر `DisplayCurrencyIso` (لا تحويل).

---

## القرار المعماري النهائي (نظام الاشتراك التكراري — Production، بلا Webhook)

### مساران للدفع
1. **الاشتراك الشهري (تكرار تلقائي)** = **Recurring with Redirection**:
   - `ExecutePayment` + `PaymentMethodId` (فيزا/ماستر فقط = id 2 عادةً، يُجلب ديناميكياً عبر InitiatePayment) + `RecurringModel`.
   - `RecurringModel = { RecurringType: "Monthly", Iteration: 0 (لا نهائي), RetryCount: 5 }`.
   - الرد يحتوي `RecurringId` + `PaymentURL` (نوجّه العميل إليه — صفحة مستضافة PCI آمنة).
   - بعد دفع أول فاتورة: حالة التكرار تتحوّل من Draft إلى Active، وتُخصم القيمة نفسها شهرياً.
2. **الدفعات لمرّة واحدة** (السنوي، topup، extra_images) = **SendPayment** كما هي:
   - صفحة موحّدة بكل طرق الدفع (فيزا/ماستر/Apple Pay/Google Pay) عبر إعدادات الحساب.
   - بلا RecurringModel.

### جلب طرق الدفع الداعمة للتكرار (InitiatePayment)
- `POST /v2/InitiatePayment { InvoiceAmount, CurrencyIso: "USD" }`.
- الرد: `Data.PaymentMethods[]` كلٌّ به `PaymentMethodId`, `PaymentMethodEn`, `PaymentMethodCode` (vm = فيزا/ماستر).
- نختار طريقة الفيزا/ماستر القياسية (PaymentMethodCode === "vm" و IsDirectPayment === false) لاستخدامها مع التكرار.

### استعلام حالة التكرار (GetRecurringPayment)
- `GET /v2/GetRecurringPayment` (بلا بارامترات) → يُرجع كل اشتراكات التكرار في الحساب.
- `Data.RecurringPayment[]` كل عنصر: `RecurringId`, `RecurringStatus`, `ExecutedTimes`, `LastPayDate`, `NextPayDate`, `IsActive`, `RecurringInvoices[]`.
- نُطابق على `RecurringId` المخزّن لدينا.
- `RecurringStatus` القيم: **Active** (يعمل) / **Uncompleted** (فشل نهائي بعد استنفاد RetryCount) / **Completed** (انتهت التكرارات — لا يحدث مع Iteration=0) / **Canceled** (أُلغي) / **Draft** (قبل أول دفعة).

### إلغاء التكرار (CancelRecurringPayment)
- `POST /v2/CancelRecurringPayment?recurringId=RECUR2175` (query string).
- الرد: `Data: true`.

### التحقق من الدفعة الفردية (GetPaymentStatus) — مصدر الحقيقة
- `POST /v2/GetPaymentStatus { Key, KeyType: "PaymentId" | "InvoiceId" }`.
- الرد: `Data.InvoiceStatus` ∈ {Pending, Paid, Canceled, Failed}, `Data.CustomerReference`, `Data.UserDefinedField`, `Data.InvoiceValue`, `Data.RecurringId` (إن وُجد).
- **نتحقق دائماً عبره من الخادم قبل منح المزايا** (لا نثق بالـredirect وحده).

---

## بلا Webhook — استراتيجية التحقق
1. **الدفعة الأولى (عند redirect):** `payments.verify` يستدعي `GetPaymentStatus` ويُفعّل الاشتراك + يخزّن `RecurringId`.
2. **الخصومات الشهرية اللاحقة:** مهمة يومية (Heartbeat) تستعلم `GetRecurringPayment`، تطابق `RecurringId`، وتكتشف:
   - خصم جديد ناجح (ExecutedTimes ازداد / NextPayDate تقدّم) → تجدّد الحصة وتصفّر النقاط.
   - `Uncompleted` → فشل نهائي → خفض للمجاني فوراً.
   - `Canceled` → احترام طلب الإلغاء.

## الأمان
- `CustomerReference` = معرّف الدفعة الداخلي (payment row id) للربط.
- `UserDefinedField` = نوع الدفعة + بيانات (tier/cycle/count).
- منع المعالجة المزدوجة: `markPaymentFulfilled` ذرّي (fulfilled=false→true).
- سرّ في رابط العودة + تحقق توقيع HMAC جاهز للتفعيل (إن لزم لاحقاً).

## أكواد الاختبار (Sandbox)
- VISA/MASTER (يدعم التكرار): 4508750015741019 / أي تاريخ / أي CVC. الاسم "test test".
- لاختبار التكرار على المفتاح العام: استخدم PaymentMethodId=2.

## العملة
- العرض والتحصيل بالدولار (USD) عبر DisplayCurrencyIso=USD. لا تحويل يدوي.
