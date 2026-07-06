// ═══════════════════════════════════════════════════════════════════════════
// شبكة أمان: إصلاح تلقائي لأي محتوى خُزِّن بمسار التخزين القديم /manus-storage/.
//
// السبب الجذري: قاعدة TiDB مشتركة، وقد تكتب بيئة قديمة (قبل هجرة R2) مساراً
// يبدأ بـ /manus-storage/ مباشرةً في القاعدة، متجاوزةً حماية updateContentImage.
// هذه الدالة تكتشف تلك السجلّات كل دقيقة، تجلب الصورة الأصلية من fal.ai،
// ترفعها إلى R2 تحت نفس المفتاح، ثم تصحّح المسار إلى /r2-storage/.
//
// خصائص الأمان:
//  - idempotent: إعادة التشغيل آمنة (إن كان الملف موجوداً في R2 نصحّح المسار فقط).
//  - معزولة: أي خطأ في سجل لا يوقف الباقي، ولا يُسقِط دورة cron.
//  - محدودة: حدّ أقصى للسجلّات المعالَجة في كل دورة لتفادي أي حمل.
// ═══════════════════════════════════════════════════════════════════════════
import { getDb } from "../db";
import { contents } from "../../drizzle/schema";
import { eq, or, like } from "drizzle-orm";
import { fetchFalImageResult } from "./falImage";
import { storagePutExactKey, storageObjectExists } from "../storage";

const MANUS_PREFIX = "/manus-storage/";
const R2_PREFIX = "/r2-storage/";

function toKey(url: string): string {
  return url.replace(/^\/(manus|r2)-storage\//, "");
}

/** ينزّل بايتات صورة من رابط عام (fal.media) ويعيدها مع نوع المحتوى. */
async function downloadBytes(url: string): Promise<{ buf: Buffer; contentType: string }> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`تنزيل صورة fal فشل (${res.status})`);
  const buf = Buffer.from(new Uint8Array(await res.arrayBuffer()));
  const contentType = res.headers.get("content-type") ?? "image/png";
  return { buf, contentType };
}

/**
 * يصلح مساراً واحداً (manus-storage) إلى r2-storage:
 *  - إن كان الملف موجوداً مسبقاً في R2: يكتفي بإرجاع المسار المصحّح.
 *  - وإلا: يجلبه من fal.ai (إن توفّر requestId) ويرفعه ثم يعيد المسار المصحّح.
 * يعيد null إذا تعذّر الإصلاح (فيُترك السجل كما هو ليُعاد لاحقاً).
 */
async function repairOneUrl(
  manusUrl: string,
  falRequestId: string | null,
): Promise<string | null> {
  const key = toKey(manusUrl);

  // 1) إن كان الملف موجوداً في R2 بالفعل، صحّح المسار فقط.
  if (await storageObjectExists(key)) {
    return `${R2_PREFIX}${key}`;
  }

  // 2) وإلا، نحتاج جلبه من fal.ai.
  if (!falRequestId) return null;
  const poll = await fetchFalImageResult(falRequestId);
  if (poll.status !== "completed" || !poll.image?.url) return null;

  const { buf, contentType } = await downloadBytes(poll.image.url);
  const { url } = await storagePutExactKey(key, buf, contentType);
  return url;
}

/**
 * يفحص سجلّات contents التي تحمل /manus-storage/ في resultImageUrl أو carouselSlides،
 * ويصلحها. يعيد عدد السجلّات التي أُصلحت بنجاح.
 */
export async function repairManusStorageContents(limit = 10): Promise<number> {
  let repaired = 0;

  const db = await getDb();
  if (!db) return 0;

  let rows: Array<{
    id: number;
    falRequestId: string | null;
    resultImageUrl: string | null;
    carouselSlides: string | null;
  }> = [];
  try {
    rows = await db
      .select({
        id: contents.id,
        falRequestId: contents.falRequestId,
        resultImageUrl: contents.resultImageUrl,
        carouselSlides: contents.carouselSlides,
      })
      .from(contents)
      .where(
        or(
          like(contents.resultImageUrl, `${MANUS_PREFIX}%`),
          like(contents.carouselSlides, `%${MANUS_PREFIX}%`),
        ),
      )
      .limit(limit);
  } catch (err) {
    console.error("[manusRepair] تعذّر جلب السجلّات المعطوبة (خطأ عابر):", err);
    return 0;
  }

  for (const row of rows) {
    try {
      const patch: Partial<{ resultImageUrl: string; resultImageKey: string; carouselSlides: string }> = {};

      // (أ) المسار الأحادي
      if (row.resultImageUrl && row.resultImageUrl.startsWith(MANUS_PREFIX)) {
        const fixed = await repairOneUrl(row.resultImageUrl, row.falRequestId);
        if (fixed) {
          patch.resultImageUrl = fixed;
          patch.resultImageKey = toKey(fixed);
        }
      }

      // (ب) شرائح الكاروسيل (JSON يحوي url/key/falRequestId لكل شريحة)
      if (row.carouselSlides && row.carouselSlides.includes(MANUS_PREFIX)) {
        try {
          const slides = JSON.parse(row.carouselSlides) as Array<{
            url?: string | null;
            key?: string | null;
            falRequestId?: string | null;
          }>;
          let changed = false;
          for (const s of slides) {
            if (s.url && s.url.startsWith(MANUS_PREFIX)) {
              const fixed = await repairOneUrl(s.url, s.falRequestId ?? row.falRequestId ?? null);
              if (fixed) {
                s.url = fixed;
                s.key = toKey(fixed);
                changed = true;
              }
            }
          }
          if (changed && !slides.some((s) => s.url && s.url.startsWith(MANUS_PREFIX))) {
            patch.carouselSlides = JSON.stringify(slides);
          } else if (changed) {
            // أُصلح بعضها وليس كلها: نحفظ التقدّم لكن نترك الباقي للدورة القادمة.
            patch.carouselSlides = JSON.stringify(slides);
          }
        } catch (e) {
          console.error(`[manusRepair] فشل تحليل carouselSlides للسجل ${row.id}:`, e);
        }
      }

      if (Object.keys(patch).length > 0) {
        await db.update(contents).set(patch).where(eq(contents.id, row.id));
        repaired++;
        console.log(`[manusRepair] أُصلح السجل ${row.id} ->`, JSON.stringify(patch.resultImageUrl ?? "(carousel)"));
      }
    } catch (err) {
      console.error(`[manusRepair] فشل إصلاح السجل ${row.id}:`, err);
    }
  }

  return repaired;
}
