import { useCallback, useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";

/**
 * خطّاف اشتراك Web Push — يطلب الإذن، يسجّل Service Worker، وينشئ اشتراكاً
 * يُرسَل للخادم ليصل الإشعار للجهاز مباشرةً (مثل التطبيقات) حتى لو كان الموقع مغلقاً.
 */

function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const view = new Uint8Array(buffer);
  for (let i = 0; i < raw.length; i++) view[i] = raw.charCodeAt(i);
  return buffer;
}

export type PushState =
  | "unsupported" // المتصفح لا يدعم Push
  | "default" // لم يُطلب الإذن بعد
  | "denied" // المستخدم رفض الإذن
  | "subscribed" // مشترك فعلاً
  | "loading";

export function usePushNotifications() {
  const [state, setState] = useState<PushState>("loading");
  const [error, setError] = useState<string | null>(null);

  const publicKeyQuery = trpc.push.publicKey.useQuery(undefined, {
    staleTime: Infinity,
  });
  const subscribeMutation = trpc.push.subscribe.useMutation();
  const unsubscribeMutation = trpc.push.unsubscribe.useMutation();

  const supported =
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window;

  // فحص الحالة الأولية.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!supported) {
        if (!cancelled) setState("unsupported");
        return;
      }
      try {
        const perm = Notification.permission;
        if (perm === "denied") {
          if (!cancelled) setState("denied");
          return;
        }
        const reg = await navigator.serviceWorker.getRegistration();
        const existing = reg ? await reg.pushManager.getSubscription() : null;
        if (!cancelled) {
          setState(existing && perm === "granted" ? "subscribed" : "default");
        }
      } catch {
        if (!cancelled) setState("default");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [supported]);

  const subscribe = useCallback(async (): Promise<boolean> => {
    setError(null);
    if (!supported) {
      setState("unsupported");
      return false;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "default");
        return false;
      }

      const publicKey = publicKeyQuery.data?.publicKey;
      if (!publicKey) {
        setError("مفتاح الإشعارات غير متاح بعد، حاول مجدداً.");
        return false;
      }

      const reg =
        (await navigator.serviceWorker.getRegistration()) ||
        (await navigator.serviceWorker.register("/sw.js"));
      await navigator.serviceWorker.ready;

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }

      const json = sub.toJSON();
      await subscribeMutation.mutateAsync({
        endpoint: sub.endpoint,
        p256dh: json.keys?.p256dh ?? "",
        auth: json.keys?.auth ?? "",
      });

      setState("subscribed");
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذّر تفعيل الإشعارات.");
      return false;
    }
  }, [supported, publicKeyQuery.data, subscribeMutation]);

  const unsubscribe = useCallback(async (): Promise<void> => {
    setError(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      if (sub) {
        await unsubscribeMutation.mutateAsync({ endpoint: sub.endpoint });
        await sub.unsubscribe();
      }
      setState("default");
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذّر إيقاف الإشعارات.");
    }
  }, [unsubscribeMutation]);

  return {
    state,
    supported,
    error,
    isBusy: subscribeMutation.isPending || unsubscribeMutation.isPending,
    subscribe,
    unsubscribe,
  };
}
