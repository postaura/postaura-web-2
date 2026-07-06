// Image generation via fal.ai (replaces Manus Forge ImageService)
import { storagePut } from "server/storage";
import { submitFalImage, fetchFalImageResult } from "./falImage";

export type GenerateImageOptions = {
  prompt: string;
  originalImages?: Array<{
    url?: string;
    b64Json?: string;
    mimeType?: string;
  }>;
};

export type GenerateImageResponse = {
  url?: string;
};

export async function generateImage(
  options: GenerateImageOptions
): Promise<GenerateImageResponse> {
  const imageUrls = (options.originalImages ?? [])
    .map((img) => img.url)
    .filter((u): u is string => !!u);

  const { requestId } = await submitFalImage({
    prompt: options.prompt,
    imageUrls: imageUrls.length > 0 ? imageUrls : undefined,
  });

  // Poll until completed (max ~3 minutes)
  const maxAttempts = 36;
  const intervalMs = 5000;
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((r) => setTimeout(r, intervalMs));
    const poll = await fetchFalImageResult(requestId);
    if (poll.status === "failed") throw new Error(`Image generation failed: ${poll.error}`);
    if (poll.status === "completed") {
      const res = await fetch(poll.image.url);
      if (!res.ok) throw new Error(`Failed to download generated image (${res.status})`);
      const buffer = Buffer.from(await res.arrayBuffer());
      const contentType = poll.image.contentType || res.headers.get("content-type") || "image/png";
      const ext = contentType.includes("jpeg") ? "jpg" : contentType.includes("webp") ? "webp" : "png";
      const { url } = await storagePut(`generated/${Date.now()}.${ext}`, buffer, contentType);
      return { url };
    }
  }
  throw new Error("Image generation timed out");
}
