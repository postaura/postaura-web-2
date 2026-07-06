import cron from "node-cron";
import { runAdvanceGenerations } from "./scheduledAdvance";
import { runRecurringMaintenance } from "./recurringMaintenance";

let advanceRunning = false;

export function startCronJobs() {
  // كل دقيقة: إكمال التوليد + إشعارات + دفع منشورات Zernio
  cron.schedule("* * * * *", async () => {
    if (advanceRunning) return; // تجنّب تراكم التشغيل
    advanceRunning = true;
    try {
      const result = await runAdvanceGenerations();
      if (result.advanced > 0 || result.staleFailed > 0 || result.notified > 0 || result.manusRepaired > 0) {
        console.log("[cron:advance]", JSON.stringify(result));
      }
    } catch (err) {
      console.error("[cron:advance] خطأ:", err);
    } finally {
      advanceRunning = false;
    }
  });

  // يومياً الساعة 03:00 UTC: صيانة الاشتراكات التكرارية
  cron.schedule("0 3 * * *", async () => {
    try {
      const result = await runRecurringMaintenance();
      console.log("[cron:recurring]", JSON.stringify(result));
    } catch (err) {
      console.error("[cron:recurring] خطأ:", err);
    }
  });

  console.log("[cron] مهام Cron مُفعَّلة: advanceGenerations (كل دقيقة) + recurringMaintenance (يومياً 03:00 UTC)");
}
