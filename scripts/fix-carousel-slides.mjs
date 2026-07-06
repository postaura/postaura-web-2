/**
 * إصلاح روابط /manus-storage/ داخل عمود carouselSlides JSON
 * تحويلها إلى الرابط العام لـ R2
 */
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { readFileSync } from "fs";
import mysql from "mysql2/promise";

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

const [rows] = await conn.query(
  "SELECT id, carouselSlides FROM contents WHERE carouselSlides LIKE '%manus-storage%'"
);
console.log(`\n📦 سجلات carouselSlides تحتوي manus-storage: ${rows.length}`);

async function getForgeSignedUrl(key) {
  const url = `${FORGE_URL}/v1/storage/presign/get?path=${encodeURIComponent(key)}`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${FORGE_KEY}` } });
  if (!res.ok) throw new Error(`Forge presign failed (${res.status}) for key: ${key}`);
  const { url: signedUrl } = await res.json();
  return signedUrl;
}

async function downloadAndUpload(key) {
  const signedUrl = await getForgeSignedUrl(key);
  const res = await fetch(signedUrl);
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  const buffer = Buffer.from(await res.arrayBuffer());
  const contentType = res.headers.get("content-type") || "image/png";
  await r2.send(new PutObjectCommand({
    Bucket: env.R2_BUCKET_NAME,
    Key: key,
    Body: buffer,
    ContentType: contentType,
  }));
  return `${R2_PUBLIC_URL}/${key}`;
}

let totalFixed = 0, totalFailed = 0;

for (const row of rows) {
  let slides;
  try {
    slides = JSON.parse(row.carouselSlides);
  } catch {
    console.error(`  ❌ تعذّر parse JSON للسجل ${row.id}`);
    continue;
  }

  let changed = false;
  for (const slide of slides) {
    // البحث في جميع حقول الـ slide (string وأيضاً string[] مثل refImageUrls)
    for (const field of Object.keys(slide)) {
      const val = slide[field];

      if (typeof val === "string" && val.startsWith("/manus-storage/")) {
        const key = val.replace("/manus-storage/", "");
        try {
          slide[field] = await downloadAndUpload(key);
          changed = true;
          totalFixed++;
          console.log(`  ✅ slide.${field} id=${row.id} → R2`);
        } catch (err) {
          console.error(`  ❌ فشل slide.${field} [${key}]:`, err.message);
          totalFailed++;
        }
        await new Promise(r => setTimeout(r, 100));

      } else if (Array.isArray(val)) {
        for (let i = 0; i < val.length; i++) {
          if (typeof val[i] === "string" && val[i].startsWith("/manus-storage/")) {
            const key = val[i].replace("/manus-storage/", "");
            try {
              val[i] = await downloadAndUpload(key);
              changed = true;
              totalFixed++;
              console.log(`  ✅ slide.${field}[${i}] id=${row.id} → R2`);
            } catch (err) {
              console.error(`  ❌ فشل slide.${field}[${i}] [${key}]:`, err.message);
              totalFailed++;
            }
            await new Promise(r => setTimeout(r, 100));
          }
        }
      }
    }
  }

  if (changed) {
    await conn.query(
      "UPDATE contents SET carouselSlides = ? WHERE id = ?",
      [JSON.stringify(slides), row.id]
    );
    console.log(`  💾 حُدِّث السجل ${row.id}`);
  }
}

await conn.end();
console.log(`\n🎉 اكتملت عملية إصلاح carouselSlides`);
console.log(`   صور نُقلت: ${totalFixed}  فاشل: ${totalFailed}`);
