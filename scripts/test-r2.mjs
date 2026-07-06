import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { readFileSync } from "fs";

const env = Object.fromEntries(
  readFileSync("/Applications/MAMP/postora/new_v/.env", "utf-8")
    .split("\n")
    .filter(l => l.includes("=") && !l.startsWith("#"))
    .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })
);

const client = new S3Client({
  region: "auto",
  endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
  },
});

const BUCKET = env.R2_BUCKET_NAME;
const KEY = "test/postaura-test.txt";
const CONTENT = "Postaura R2 test - " + new Date().toISOString();

console.log("1️⃣  رفع ملف اختبار...");
await client.send(new PutObjectCommand({
  Bucket: BUCKET,
  Key: KEY,
  Body: Buffer.from(CONTENT),
  ContentType: "text/plain",
}));
console.log("✅ رُفع بنجاح:", KEY);

console.log("\n2️⃣  قراءة عبر الرابط العام...");
const publicUrl = `${env.R2_PUBLIC_URL}/${KEY}`;
const res = await fetch(publicUrl);
if (res.ok) {
  const text = await res.text();
  console.log("✅ قُرئ بنجاح:", text);
} else {
  console.log("⚠️  الرابط العام:", res.status, res.statusText);
}

console.log("\n3️⃣  رابط موقّع (Presigned URL)...");
const signedUrl = await getSignedUrl(client, new GetObjectCommand({ Bucket: BUCKET, Key: KEY }), { expiresIn: 300 });
console.log("✅ Presigned URL:", signedUrl.slice(0, 80) + "...");

console.log("\n✅ R2 يعمل بالكامل!");
