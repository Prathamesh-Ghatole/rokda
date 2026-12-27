"use client";
import { getToken, deleteToken, onMessage } from "firebase/messaging";
import { getClientMessaging } from "./firebase-client";

export async function requestAndRegisterFcm(userId: string): Promise<string | null> {
  if (typeof window === "undefined") return null;
  if (!("Notification" in window) || !("serviceWorker" in navigator)) return null;
  if (!userId) return null;

  const permission = await Notification.requestPermission();
  if (permission !== "granted") return null;

  const messaging = await getClientMessaging();
  if (!messaging) return null;

  const reg = await navigator.serviceWorker.register("/firebase-messaging-sw.js");

  const token = await getToken(messaging, {
    vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: reg,
  });
  if (!token) return null;

  await fetch("/api/fcm/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });

  // Foreground message handler — InviteBell (Track J) owns the UI hook,
  // we just keep a dev log here so the stream is visible during the demo.
  onMessage(messaging, (payload) => {
    console.log("[fcm foreground]", payload);
  });

  return token;
}

export async function unregisterFcm(): Promise<void> {
  try {
    if (typeof window === "undefined") return;
    const messaging = await getClientMessaging();
    if (!messaging) return;
    const token = await getToken(messaging, {
      vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
    });
    if (token) {
      await fetch("/api/fcm/unregister", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      await deleteToken(messaging);
    }
  } catch {
    // ignore — unregister is best-effort on sign-out
  }
}
