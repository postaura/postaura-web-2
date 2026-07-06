/**
 * نقل جميع الصور من Manus Forge إلى Cloudflare R2
 * ثم تحديث المسارات في قاعدة البيانات
 */
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { readFileSync } from "fs";
import mysql from "mysql2/promise";

// Load .env
const envContent = readFileSync(new URL("../.env", import.meta.url), "utf-8");
const env = Object.fromEntries(
  envContent.split("\n")
    .filter(l => l.includes("=") && !l.startsWith("#") && l.trim())
    .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })
);

const FORGE_KEY = "oHLXGHtdUzQLXXXW9U6Xxr";
const FORGE_URL = "https://forge.manus.ai";
const R2_PUBLIC_URL = env.R2_PUBLIC_URL.replace(/\/+$/, "");

const r2 = new S3Client({
  region: "auto",
  endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
  },
});

const conn = await mysql.createConnection(env.DATABASE_URL);
console.log("✅ Connected to DB");

// ─── جمع كل السجلات التي تحتاج نقل ───────────────────────────────────────

const [contentRows] = await conn.query(
  "SELECT id, resultImageUrl, resultImageKey FROM contents WHERE resultImageUrl LIKE '/manus-storage/%'"
);
const [businessRows] = await conn.query(
  "SELECT id, logoUrl, logoKey, productImageUrl, productImageKey FROM businesses WHERE logoUrl LIKE '/manus-storage/%' OR productImageUrl LIKE '/manus-storage/%'"
);

const totalImages = contentRows.length + businessRows.reduce((n, r) => n + (r.logoUrl ? 1 : 0) + (r.productImageUrl ? 1 : 0), 0);
console.log(`\n📦 إجمالي الصور للنقل: ${totalImages}`);
console.log(`   - محتويات: ${contentRows.length}`);
console.log(`   - شعارات: ${businessRows.length}\n`);

// ─── دوال المساعدة ──────────────────────────────────────────────────────────

async function getForgeSignedUrl(key) {
  const url = `${FORGE_URL}/v1/storage/presign/get?path=${encodeURIComponent(key)}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${FORGE_KEY}` } });
  if (!res.ok) throw new Error(`Forge presign failed (${res.status}) for key: ${key}`);
  const { url: signedUrl } = await res.json();
  return signedUrl;
}

async function downloadImage(signedUrl) {
  const res = await fetch(signedUrl);
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  const buffer = Buffer.from(await res.arrayBuffer());
  const contentType = res.headers.get("content-type") || "image/png";
  return { buffer, contentType };
}

async function uploadToR2(key, buffer, contentType) {
  await r2.send(new PutObjectCommand({
    Bucket: env.R2_BUCKET_NAME,
    Key: key,
    Body: buffer,
    ContentType: contentType,
  }));
  return `${R2_PUBLIC_URL}/${key}`;
}

async function migrateImage(key, label) {
  try {
    const signedUrl = await getForgeSignedUrl(key);
    const { buffer, contentType } = await downloadImage(signedUrl);
    const newUrl = await uploadToR2(key, buffer, contentType);
    return { success: true, newUrl };
  } catch (err) {
    console.error(`  ❌ فشل [${label}]: ${err.message}`);
    return { success: false, newUrl: null };
  }
}

// ─── نقل صور المحتويات ──────────────────────────────────────────────────────

console.log("🖼️  نقل صور المحتويات...");
let done = 0, failed = 0;

for (const row of contentRows) {
  const key = row.resultImageKey || row.resultImageUrl.replace("/manus-storage/", "");
  const { success, newUrl } = await migrateImage(key, `content-${row.id}`);

  if (success) {
    await conn.query(
      "UPDATE contents SET resultImageUrl = ? WHERE id = ?",
      [newUrl, row.id]
    );
    done++;
    process.stdout.write(`\r  ✅ ${done}/${contentRows.length} (${failed} فشل)`);
  } else {
    failed++;
  }

  // تأخير بسيط لتفادي rate limiting
  await new Promise(r => setTimeout(r, 100));
}

console.log(`\n  ✅ محتويات: ${done} ناجح، ${failed} فاشل`);

// ─── نقل شعارات الأعمال ─────────────────────────────────────────────────────

console.log("\n🏢 نقل شعارات الأعمال...");
let bizDone = 0, bizFailed = 0;

for (const row of businessRows) {
  if (row.logoUrl?.startsWith("/manus-storage/")) {
    const key = row.logoKey || row.logoUrl.replace("/manus-storage/", "");
    const { success, newUrl } = await migrateImage(key, `business-logo-${row.id}`);
    if (success) {
      await conn.query("UPDATE businesses SET logoUrl = ? WHERE id = ?", [newUrl, row.id]);
      bizDone++;
    } else {
      bizFailed++;
    }
    await new Promise(r => setTimeout(r, 100));
  }

  if (row.productImageUrl?.startsWith("/manus-storage/")) {
    const key = row.productImageKey || row.productImageUrl.replace("/manus-storage/", "");
    const { success, newUrl } = await migrateImage(key, `business-product-${row.id}`);
    if (success) {
      await conn.query("UPDATE businesses SET productImageUrl = ? WHERE id = ?", [newUrl, row.id]);
      bizDone++;
    } else {
      bizFailed++;
    }
    await new Promise(r => setTimeout(r, 100));
  }
}

console.log(`  ✅ شعارات: ${bizDone} ناجح، ${bizFailed} فاشل`);

await conn.end();
console.log("\n🎉 اكتملت عملية النقل!");
console.log(`   إجمالي: ${done + bizDone} ناجح، ${failed + bizFailed} فاشل`);
