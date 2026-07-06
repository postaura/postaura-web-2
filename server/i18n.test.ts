import { describe, it, expect } from "vitest";
import { ar, en, BASE_KEYS } from "../client/src/lib/i18n/base";
import { translations } from "../client/src/lib/i18n/translations";
import { LANGUAGES } from "../shared/languages";

// استبدال المتغيرات (نسخة مطابقة لمنطق interpolate في I18nContext)
function interpolate(text: string, vars?: Record<string, string | number>): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (m, k) =>
    Object.prototype.hasOwnProperty.call(vars, k) ? String(vars[k]) : m,
  );
}

describe("نظام التدويل (i18n)", () => {
  it("القاموس العربي والإنجليزي يحتويان نفس عدد المفاتيح", () => {
    const arKeys = Object.keys(ar);
    const enKeys = Object.keys(en);
    expect(arKeys.length).toBe(enKeys.length);
    expect(arKeys.length).toBeGreaterThan(400);
  });

  it("كل مفتاح عربي له نظير إنجليزي والعكس (لا نواقص)", () => {
    const arKeys = new Set(Object.keys(ar));
    const enKeys = new Set(Object.keys(en));
    const missingInEn = [...arKeys].filter((k) => !enKeys.has(k));
    const missingInAr = [...enKeys].filter((k) => !arKeys.has(k));
    expect(missingInEn).toEqual([]);
    expect(missingInAr).toEqual([]);
  });

  it("لا توجد قيم فارغة في أي من القاموسين", () => {
    const emptyAr = Object.entries(ar).filter(([, v]) => !v || v.trim() === "");
    const emptyEn = Object.entries(en).filter(([, v]) => !v || v.trim() === "");
    expect(emptyAr).toEqual([]);
    expect(emptyEn).toEqual([]);
  });

  it("BASE_KEYS يطابق مفاتيح القاموس العربي", () => {
    expect(BASE_KEYS.length).toBe(Object.keys(ar).length);
  });

  it("اللغات المدعومة هي العربية والإنجليزية فقط", () => {
    expect(LANGUAGES.map((l) => l.code).sort()).toEqual(["ar", "en"]);
  });

  it("translations يحتوي ar و en فقط", () => {
    expect(Object.keys(translations).sort()).toEqual(["ar", "en"]);
  });

  it("العربية لغة RTL والإنجليزية LTR", () => {
    const arLang = LANGUAGES.find((l) => l.code === "ar");
    const enLang = LANGUAGES.find((l) => l.code === "en");
    expect(arLang?.direction).toBe("rtl");
    expect(enLang?.direction).toBe("ltr");
  });

  it("استبدال المتغيرات يستبدل المتغيرات الموجودة فعلاً", () => {
    // اختبار مباشر لدالة الاستبدال مع متغير واحد
    expect(interpolate("You have {n} images", { n: 5 })).toBe("You have 5 images");
    expect(interpolate("{remaining} / {total} left", { remaining: 3, total: 10 })).toBe("3 / 10 left");
    // المتغير غير الموجود يبقى كما هو
    expect(interpolate("Hello {name}", {})).toBe("Hello {name}");
  });

  it("مفاتيح الدفعة A (لوحة التحكم) موجودة في القاموسين", () => {
    const required = [
      "admin.userDetail.back",
      "admin.userDetail.balance",
      "admin.userDetail.transactions",
      "admin.userDetail.payments",
      "admin.userDetail.contents",
      "admin.gen.preview",
      "admin.gen.noImage",
      "admin.coupon.redemptions",
      "admin.coupon.redeemEmpty",
      "admin.bc.tab.history",
      "admin.bc.historyEmpty",
      "admin.credit.recentTx",
      "admin.credit.viewFullProfile",
    ];
    for (const k of required) {
      expect(ar[k], `ar missing ${k}`).toBeTruthy();
      expect(en[k], `en missing ${k}`).toBeTruthy();
    }
  });

  it("مفاتيح الدفعة B (الاشتراكات والإعدادات) موجودة في القاموسين", () => {
    const required = [
      "admin.nav.subscriptions",
      "admin.nav.settings",
      "admin.subs.title",
      "admin.subs.cancel",
      "admin.subs.cancelConfirm",
      "admin.subs.statusFailed",
      "admin.subs.empty",
      "admin.settings.title",
      "admin.settings.freeLimit",
      "admin.settings.extraImagePrice",
      "admin.settings.save",
    ];
    for (const k of required) {
      expect(ar[k], `ar missing ${k}`).toBeTruthy();
      expect(en[k], `en missing ${k}`).toBeTruthy();
    }
  });

  it("مفاتيح حماية استغلال المجاني (المراقبة + الإعدادات) موجودة في القاموسين", () => {
    const required = [
      "admin.nav.fraud",
      "admin.fraud.title",
      "admin.fraud.desc",
      "admin.fraud.fingerprint",
      "admin.fraud.ipPrefix",
      "admin.fraud.accountCount",
      "admin.fraud.lastSeen",
      "admin.fraud.empty",
      "admin.fraud.minAccounts",
      "admin.settings.abuseTitle",
      "admin.settings.abuseDesc",
      "admin.settings.freeAbuseEnabled",
      "admin.settings.freeAbuseEnabledHint",
      "admin.settings.freeAbuseMaxPerFingerprint",
      "admin.settings.freeAbuseMaxPerFingerprintHint",
      "admin.settings.freeAbuseMaxPerIp",
      "admin.settings.freeAbuseMaxPerIpHint",
    ];
    for (const k of required) {
      expect(ar[k], `ar missing ${k}`).toBeTruthy();
      expect(en[k], `en missing ${k}`).toBeTruthy();
    }
  });

  it("مفاتيح وضوح حالة ربط وسائل التواصل (SocialStrip/PublishPanel) موجودة في القاموسين", () => {
    const required = [
      "social.tapToConnect",
      "social.tapLocked",
      "social.connectedCount",
      "social.stConnected",
      "social.stPending",
      "social.stBusy",
      "social.stTapToConnect",
      "social.stLocked",
      "social.tDisconnectHint",
      "publish.notConnected",
    ];
    for (const k of required) {
      expect(ar[k], `ar missing ${k}`).toBeTruthy();
      expect(en[k], `en missing ${k}`).toBeTruthy();
    }
    // المفاتيح ذات المتغيّرات تحوي العنصر النائب المتوقّع
    expect(ar["social.connectedCount"]).toContain("{n}");
    expect(ar["social.connectedCount"]).toContain("{total}");
    expect(en["social.connectedCount"]).toContain("{n}");
    expect(en["social.connectedCount"]).toContain("{total}");
    expect(ar["social.tDisconnectHint"]).toContain("{name}");
    expect(en["social.tDisconnectHint"]).toContain("{name}");
  });

  it("المتغيرات في القيم العربية تطابق نظيرتها الإنجليزية لكل مفتاح", () => {
    const extractVars = (s: string) => (s.match(/\{(\w+)\}/g) ?? []).sort();
    const mismatches: string[] = [];
    for (const k of Object.keys(ar)) {
      const arVars = extractVars(ar[k]);
      const enVars = extractVars(en[k] ?? "");
      if (JSON.stringify(arVars) !== JSON.stringify(enVars)) mismatches.push(k);
    }
    expect(mismatches).toEqual([]);
  });
});
