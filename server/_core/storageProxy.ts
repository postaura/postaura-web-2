import type { Express } from "express";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { ENV } from "./env";

function getR2Client(): S3Client {
  return new S3Client({
    region: "auto",
    endpoint: `https://${ENV.r2AccountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: ENV.r2AccessKeyId,
      secretAccessKey: ENV.r2SecretAccessKey,
    },
  });
}

/** يجلب الملف من R2 مباشرةً ويُرسله للمتصفح مع كاش 7 أيام. */
async function streamFromR2(key: string, res: import("express").Response): Promise<void> {
  const r2 = getR2Client();
  const cmd = new GetObjectCommand({ Bucket: ENV.r2BucketName, Key: key });
  const obj = await r2.send(cmd);
  const contentType = obj.ContentType ?? "application/octet-stream";
  res.set("Content-Type", contentType);
  res.set("Cache-Control", "public, max-age=604800, immutable");
  if (obj.ContentLength) res.set("Content-Length", String(obj.ContentLength));
  (obj.Body as NodeJS.ReadableStream).pipe(res);
}

export function registerStorageProxy(app: Express) {
  // R2 storage proxy — يجلب الملف مباشرة من R2 (لا يعتمد على Public URL)
  app.get("/r2-storage/*", async (req, res) => {
    const key = (req.params as Record<string, string>)[0];
    if (!key) { res.status(400).send("Missing storage key"); return; }
    try {
      await streamFromR2(key, res);
    } catch (err: unknown) {
      const status = (err as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode;
      if (status === 404 || (err instanceof Error && err.name === "NoSuchKey")) {
        res.status(404).send("Not found");
      } else {
        console.error("[StorageProxy/r2] failed:", err);
        res.status(502).send("Storage error");
      }
    }
  });

  // Legacy /manus-storage/ — نجلبه من R2 بنفس المسار (الملفات نُقلت سابقاً)
  app.get("/manus-storage/*", async (req, res) => {
    const key = (req.params as Record<string, string>)[0];
    if (!key) { res.status(400).send("Missing storage key"); return; }
    try {
      await streamFromR2(key, res);
    } catch (err: unknown) {
      const status = (err as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode;
      if (status === 404 || (err instanceof Error && err.name === "NoSuchKey")) {
        res.status(404).send("Not found");
      } else {
        console.error("[StorageProxy/manus] failed:", err);
        res.status(502).send("Storage error");
      }
    }
  });
}
