import sharp from "sharp";

/**
 * تركيب علامة مائية نصية "Postaura" فوق الصورة الناتجة.
 * تُستخدم للتوليدات المجانية فقط.
 * تعتمد على sharp (متوافقة مع بيئة النشر Node-only).
 */

const WATERMARK_TEXT = "Postaura";

/**
 * يبني SVG لعلامة مائية مكررة بشكل قطري خفيف + علامة بارزة في الزاوية.
 */
function buildWatermarkSvg(width: number, height: number): Buffer {
  const fontSize = Math.max(20, Math.round(Math.min(width, height) * 0.05));
  const cornerFont = Math.max(16, Math.round(Math.min(width, height) * 0.035));

  // علامة مائية مائلة مكررة في منتصف الصورة (شفافة)
  const tile = `
    <text x="50%" y="50%" font-family="Tajawal, Arial, sans-serif"
      font-size="${fontSize}" fill="rgba(255,255,255,0.30)"
      stroke="rgba(0,0,0,0.12)" stroke-width="1"
      text-anchor="middle" dominant-baseline="middle"
      transform="rotate(-30 ${width / 2} ${height / 2})"
      font-weight="700">${WATERMARK_TEXT}</text>`;

  // شارة بارزة في الزاوية السفلية
  const badgeW = Math.round(cornerFont * 5.2);
  const badgeH = Math.round(cornerFont * 2);
  const badgeX = width - badgeW - Math.round(width * 0.03);
  const badgeY = height - badgeH - Math.round(height * 0.03);

  const corner = `
    <g>
      <rect x="${badgeX}" y="${badgeY}" rx="${Math.round(badgeH / 4)}" ry="${Math.round(badgeH / 4)}"
        width="${badgeW}" height="${badgeH}" fill="rgba(15,23,42,0.55)" />
      <text x="${badgeX + badgeW / 2}" y="${badgeY + badgeH / 2}"
        font-family="Tajawal, Arial, sans-serif" font-size="${cornerFont}"
        fill="rgba(255,255,255,0.92)" text-anchor="middle" dominant-baseline="middle"
        font-weight="700">${WATERMARK_TEXT} • نسخة مجانية</text>
    </g>`;

  const svg = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      ${tile}
      ${corner}
    </svg>`;
  return Buffer.from(svg);
}

/**
 * يطبّق العلامة المائية على بايتات صورة ويُرجع بايتات PNG ناتجة.
 */
export async function applyWatermark(imageBytes: Buffer): Promise<Buffer> {
  const base = sharp(imageBytes);
  const meta = await base.metadata();
  const width = meta.width ?? 1024;
  const height = meta.height ?? 1024;

  const svg = buildWatermarkSvg(width, height);

  return base
    .composite([{ input: svg, top: 0, left: 0 }])
    .png()
    .toBuffer();
}
