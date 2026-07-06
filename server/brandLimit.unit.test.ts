import { describe, it, expect } from "vitest";
import {
  maxBrandsFor,
  isMonthlySubscriber,
  MAX_BRANDS_FREE,
  MAX_BRANDS_SUBSCRIBER,
} from "./db";

describe("حد العلامات التجارية", () => {
  it("غير المشترك يُسمح له بعلامة واحدة فقط", () => {
    expect(MAX_BRANDS_FREE).toBe(1);
    expect(maxBrandsFor(null)).toBe(1);
    expect(maxBrandsFor(undefined)).toBe(1);
    expect(maxBrandsFor({ planTier: null })).toBe(1);
    expect(maxBrandsFor({ planTier: "none" })).toBe(1);
  });

  it("المشترك يُسمح له بحتى 6 علامات", () => {
    expect(MAX_BRANDS_SUBSCRIBER).toBe(6);
    expect(maxBrandsFor({ planTier: "starter" })).toBe(6);
    expect(maxBrandsFor({ planTier: "pro" })).toBe(6);
    expect(maxBrandsFor({ planTier: "business" })).toBe(6);
  });

  it("isMonthlySubscriber يميّز المشترك من غيره", () => {
    expect(isMonthlySubscriber(null)).toBe(false);
    expect(isMonthlySubscriber({ planTier: "none" })).toBe(false);
    expect(isMonthlySubscriber({ planTier: null })).toBe(false);
    expect(isMonthlySubscriber({ planTier: "pro" })).toBe(true);
  });
});
