/* eslint-disable no-undef */
// Firebase Cloud Messaging service worker.
// Runs standalone (not bundled by Next.js) — served from /public at origin root
// so its scope covers the whole app. Config must be inline; service workers
// cannot read process.env.
importScripts("https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyAUWJCHhnHP09Omkv6UJvJQg0z-lJQbwV4",
  authDomain: "rokda-7306f.firebaseapp.com",
  projectId: "rokda-7306f",
  storageBucket: "rokda-7306f.firebasestorage.app",
  messagingSenderId: "282396430066",
  appId: "1:282396430066:web:23b31ff8dec4042c9b4a6b",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = (payload && payload.notification && payload.notification.title) || "Rokda";
  const options = {
    body: (payload && payload.notification && payload.notification.body) || "",
    icon: "/icon.svg",
    badge: "/icon.svg",
    data: (payload && payload.data) || {},
  };
  self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.deepLink) || "/home";
  event.waitUntil(clients.openWindow(url));
});
