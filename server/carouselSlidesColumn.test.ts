import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * يثبت أن عمود carouselSlides عُرّف بنوع MEDIUMTEXT (16MB) وليس TEXT (64KB)،
 * إذ كان نمطا «الإبداعي/الانقلاب» ينتجان 3 برومبتات كبيرة قد تتجاوز حد TEXT
 * عند تخزينها JSON بترميز UTF-8 العربي → «تعذّر بدء التوليد».
 */
describe("schema: carouselSlides يجب أن يكون MEDIUMTEXT", () => {
  const schemaPath = resolve(__dirname, "../drizzle/schema.ts");
  const schema = readFileSync(schemaPath, "utf8");

  it("العمود carouselSlides يستخدم نوع mediumtext المخصّص", () => {
    expect(schema).toMatch(/carouselSlides:\s*mediumtext\("carouselSlides"\)/);
  });

  it("لا يزال نوع mediumtext المخصّص يعيد \"mediumtext\"", () => {
    expect(schema).toMatch(/dataType\(\)\s*\{\s*return\s*"mediumtext";/);
  });

  it("لم يعد carouselSlides معرّفاً بنوع text المحدود", () => {
    expect(schema).not.toMatch(/carouselSlides:\s*text\(/);
  });

  it("أحدث migration يرقّي العمود إلى mediumtext", () => {
    const migPath = resolve(__dirname, "../drizzle/0009_slim_lilith.sql");
    const mig = readFileSync(migPath, "utf8");
    expect(mig).toMatch(/MODIFY COLUMN `carouselSlides` mediumtext/i);
  });
});
