// Owner notification via WebPush (replaces Manus Forge WebDevService/SendNotification)
import { TRPCError } from "@trpc/server";
import { ENV } from "./env";
import { sendPushToAll } from "./webpush";
import { getUserByOpenId } from "../db";

export type NotificationPayload = {
  title: string;
  content: string;
};

const TITLE_MAX_LENGTH = 1200;
const CONTENT_MAX_LENGTH = 20000;

const isNonEmptyString = (v: unknown): v is string =>
  typeof v === "string" && v.trim().length > 0;

const validate = (input: NotificationPayload): NotificationPayload => {
  if (!isNonEmptyString(input.title)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Notification title is required." });
  }
  if (!isNonEmptyString(input.content)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Notification content is required." });
  }
  const title = input.title.trim();
  const content = input.content.trim();
  if (title.length > TITLE_MAX_LENGTH) {
    throw new TRPCError({ code: "BAD_REQUEST", message: `Title must be at most ${TITLE_MAX_LENGTH} chars.` });
  }
  if (content.length > CONTENT_MAX_LENGTH) {
    throw new TRPCError({ code: "BAD_REQUEST", message: `Content must be at most ${CONTENT_MAX_LENGTH} chars.` });
  }
  return { title, content };
};

/**
 * Sends an owner notification via WebPush.
 * If the owner has no push subscriptions, logs to console (still returns true).
 * Returns false only on a hard error, so callers can fall back to email.
 */
export async function notifyOwner(payload: NotificationPayload): Promise<boolean> {
  const { title, content } = validate(payload);

  try {
    if (ENV.ownerOpenId) {
      const owner = await getUserByOpenId(ENV.ownerOpenId);
      if (owner) {
        const { sendPushToUser } = await import("./webpush");
        const delivered = await sendPushToUser(owner.id, { title, body: content, url: "/app" });
        if (delivered > 0) return true;
      }
    }
    // Fallback: broadcast to all (catches admin push subscriptions)
    const { sent } = await sendPushToAll({ title, body: content, url: "/app" });
    if (sent > 0) return true;

    // No push subs — log so the owner sees it in server logs
    console.log(`[notification] ${title}: ${content}`);
    return true;
  } catch (err) {
    console.warn("[notification] failed:", err);
    return false;
  }
}
