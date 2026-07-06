/* Service Worker لإشعارات Web Push — يعرض الإشعار حتى لو كان الموقع مغلقاً. */

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let data = { title: "المصمم", body: "", url: "/app/studio", tag: "default" };
  try {
    if (event.data) {
      data = { ...data, ...event.data.json() };
    }
  } catch (e) {
    if (event.data) data.body = event.data.text();
  }

  const ICON = "https://files.manuscdn.com/user_upload_by_module/web_dev_logo/310519663263941486/TusuZsZgvwyxLhTW.png";
  const options = {
    body: data.body,
    icon: data.icon || ICON,
    badge: data.badge || ICON,
    tag: data.tag,
    dir: "rtl",
    lang: "ar",
    data: { url: data.url || "/app/studio" },
    renotify: false,
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/app/studio";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      // إن كان هناك تبويب مفتوح للموقع، ركّز عليه وانتقل للاستوديو.
      for (const client of clientList) {
        if ("focus" in client) {
          client.focus();
          if ("navigate" in client) client.navigate(targetUrl);
          return;
        }
      }
      // وإلا افتح تبويباً جديداً.
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    }),
  );
});
