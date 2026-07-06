import { describe, it, expect } from "vitest";
import { formatDateSafe, formatDateTimeSafe } from "../client/src/lib/format";

describe("formatDateSafe", () => {
  it("returns empty string for null/undefined", () => {
    expect(formatDateSafe(null)).toBe("");
    expect(formatDateSafe(undefined)).toBe("");
  });

  it("returns empty string for invalid dates", () => {
    expect(formatDateSafe("not-a-date")).toBe("");
    expect(formatDateSafe(NaN)).toBe("");
  });

  it("formats a valid timestamp without throwing", () => {
    const ts = Date.UTC(2026, 0, 15, 12, 0, 0);
    const out = formatDateSafe(ts);
    expect(typeof out).toBe("string");
    expect(out.length).toBeGreaterThan(0);
  });

  it("formats a Date instance without throwing", () => {
    const out = formatDateSafe(new Date(Date.UTC(2026, 5, 6)));
    expect(typeof out).toBe("string");
    expect(out.length).toBeGreaterThan(0);
  });
});

describe("formatDateTimeSafe", () => {
  it("returns empty string for null/undefined/invalid", () => {
    expect(formatDateTimeSafe(null)).toBe("");
    expect(formatDateTimeSafe(undefined)).toBe("");
    expect(formatDateTimeSafe("nope")).toBe("");
  });

  it("formats a valid timestamp without throwing", () => {
    const ts = Date.UTC(2026, 0, 15, 9, 30, 0);
    const out = formatDateTimeSafe(ts);
    expect(typeof out).toBe("string");
    expect(out.length).toBeGreaterThan(0);
  });
});
