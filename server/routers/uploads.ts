import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { storagePut } from "../storage";
import { TRPCError } from "@trpc/server";

const ALLOWED = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif", "image/svg+xml"];
const MAX_BYTES = 6 * 1024 * 1024; // 6MB

export const uploadsRouter = router({
  // يستقبل ملف صورة بصيغة base64 data URL، ويرفعه إلى التخزين الآمن المرتبط بالمستخدم
  uploadImage: protectedProcedure
    .input(
      z.object({
        dataUrl: z.string().min(1),
        kind: z.enum(["logo", "product"]),
        fileName: z.string().max(200).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const match = input.dataUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (!match) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "صيغة ملف غير صالحة" });
      }
      const mime = match[1];
      if (!ALLOWED.includes(mime)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "نوع الصورة غير مدعوم" });
      }
      const buffer = Buffer.from(match[2], "base64");
      if (buffer.length > MAX_BYTES) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "حجم الصورة يتجاوز 6 ميجابايت" });
      }
      const ext = mime.split("/")[1].replace("+xml", "");
      const safeName = (input.fileName || input.kind).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 40);
      const relKey = `user-${ctx.user.id}/${input.kind}/${safeName}.${ext}`;
      const { key, url } = await storagePut(relKey, buffer, mime);
      return { key, url };
    }),
});
