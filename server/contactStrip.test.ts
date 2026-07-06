import { describe, it, expect } from "vitest";
import { buildPrompt, currencySymbol, CURRENCY_OPTIONS, type Biz } from "../shared/promptEngine";

/**
 * يثبّت سلوك طبقة "شريط معلومات التواصل" أسفل يسار التصميم:
 * - تظهر فقط عند وجود سعر/هاتف/موقع (وإلا صفر أثر).
 * - تعرض القيم حرفياً كما أدخلها العميل.
 * - رمز العملة يُحقن مع السعر.
 * - وجود سعر حقيقي يرفع منع عرض السعر داخل طبقة عرض المنتج.
 */

const baseBiz = (overrides: Partial<Biz> = {}): Biz => ({
  name: "سملي جوس",
  field: "عصائر",
  desc: "عصائر طازجة",
  tone: "friendly",
  heroType: "product",
  colors: { p: "#0aa", s: "#fff", a: "#f50" },
  logo: "https://example.com/logo.png",
  selectedProduct: "عصير فراولة",
  ...overrides,
});

const build = (biz: Biz) =>
  buildPrompt("عصير منعش", "post", "conceptual", "instagram", biz);

describe("Contact / price strip layer", () => {
  it("injects nothing when no price/phone/website is provided", () => {
    const out = build(baseBiz());
    expect(out).not.toContain("CONTACT / PRICE STRIP");
  });

  it("renders the strip with verbatim phone and website at bottom-left", () => {
    const out = build(baseBiz({ contactPhone: "1811121", contactWebsite: "simplyjuiceq8.com" }));
    expect(out).toContain("CONTACT / PRICE STRIP");
    expect(out).toContain("BOTTOM-LEFT");
    expect(out).toContain("1811121");
    expect(out).toContain("simplyjuiceq8.com");
  });

  it("renders the price with its currency symbol", () => {
    const out = build(baseBiz({ contactPrice: "1.500", contactCurrency: "KWD" }));
    expect(out).toContain("CONTACT / PRICE STRIP");
    // 1.500 د.ك
    expect(out).toContain("1.500 د.ك");
  });

  it("requires the logo together with contact info when a logo exists", () => {
    const out = build(baseBiz({ contactPhone: "999" }));
    expect(out).toContain("logo here is REQUIRED");
  });

  it("falls back to a clean footer lockup when no logo is set", () => {
    const out = build(baseBiz({ logo: undefined, contactPhone: "999" }));
    expect(out).toContain("clean small footer lockup");
  });

  it("keeps the price-ban active when no price is provided", () => {
    const out = build(baseBiz({ contactPhone: "999" }));
    expect(out).toContain("A price was NOT provided");
  });

  it("lifts the price-ban when a real price is provided", () => {
    const out = build(baseBiz({ contactPrice: "10", contactCurrency: "SAR" }));
    expect(out).not.toContain("A price was NOT provided");
    expect(out).toContain("a REAL price was provided");
  });

  it("does not inject the strip when there is no selected product but contact values exist (post type)", () => {
    // الشريط مستقل عن المنتج المختار: يظهر متى وُجدت قيم تواصل، حتى دون منتج.
    const out = build(baseBiz({ selectedProduct: undefined, contactPhone: "555" }));
    expect(out).toContain("CONTACT / PRICE STRIP");
    expect(out).toContain("555");
  });
});

describe("currencySymbol helper", () => {
  it("maps known currency ids to their symbol", () => {
    expect(currencySymbol("SAR")).toBe("ر.س");
    expect(currencySymbol("USD")).toBe("$");
    expect(currencySymbol("EUR")).toBe("€");
  });

  it("returns empty string for empty input and id itself for unknown", () => {
    expect(currencySymbol("")).toBe("");
    expect(currencySymbol(undefined)).toBe("");
    expect(currencySymbol("ZZZ")).toBe("ZZZ");
  });

  it("exposes a complete GCC + USD + EUR currency list", () => {
    const ids = CURRENCY_OPTIONS.map((c) => c.id);
    expect(ids).toEqual(["SAR", "AED", "KWD", "QAR", "BHD", "OMR", "USD", "EUR"]);
  });
});
