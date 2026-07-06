import { describe, expect, it } from "vitest";
import { verifyFalKey } from "./_core/falImage";

/**
 * Validates that the configured FAL_KEY is accepted by fal.ai.
 * This performs a real lightweight request to the fal queue endpoint.
 */
describe("fal.ai credentials", () => {
  it("FAL_KEY is configured", () => {
    expect(process.env.FAL_KEY, "FAL_KEY must be set").toBeTruthy();
  });

  it("FAL_KEY is accepted by fal.ai queue", async () => {
    const ok = await verifyFalKey();
    expect(ok, "fal.ai should accept the provided FAL_KEY").toBe(true);
  }, 30_000);
});
