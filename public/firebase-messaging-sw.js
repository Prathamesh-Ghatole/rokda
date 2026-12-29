/* eslint-disable no-undef */
// Firebase Cloud Messaging service worker.
// Runs standalone (not bundled by Next.js) — served from /public at origin root
// so its scope covers the whole app. Config must be inline; service workers
// cannot read process.env.
importScripts("https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyBb4paLAh4W_fydzd05gaOhG6h7bqfcngc",
  authDomain: "rokdaapp-10f44.firebaseapp.com",
  projectId: "rokdaapp-10f44",
  storageBucket: "rokdaapp-10f44.firebasestorage.app",
  messagingSenderId: "596816419968",
  appId: "1:596816419968:web:d27ca1da2e3a0b6d4f1a65",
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
