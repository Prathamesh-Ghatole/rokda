import { readFileSync } from "node:fs";
import path from "node:path";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getMessaging, type Messaging } from "firebase-admin/messaging";

let adminAppInstance: App | null = null;
export function getAdminApp(): App {
  if (adminAppInstance) return adminAppInstance;
  const apps = getApps();
  if (apps.length) {
    adminAppInstance = apps[0];
    return adminAppInstance;
  }
  // Credentials load order:
  //   1. FIREBASE_ADMIN_CREDENTIALS_JSON — raw JSON string (Vercel-friendly)
  //   2. FIREBASE_ADMIN_CREDENTIALS_PATH — filesystem path (local dev)
  const credJson = process.env.FIREBASE_ADMIN_CREDENTIALS_JSON;
  let serviceAccount: unknown;
  if (credJson && credJson.trim().startsWith("{")) {
    serviceAccount = JSON.parse(credJson);
  } else {
    const credPath = process.env.FIREBASE_ADMIN_CREDENTIALS_PATH || "./.firebase-admin.json";
    const absPath = path.isAbsolute(credPath) ? credPath : path.join(process.cwd(), credPath);
    const raw = readFileSync(absPath, "utf-8");
    serviceAccount = JSON.parse(raw);
  }
  adminAppInstance = initializeApp({ credential: cert(serviceAccount as Parameters<typeof cert>[0]) });
  return adminAppInstance;
}

let adminFsInstance: Firestore | null = null;
export function getAdminFirestore(): Firestore {
  if (adminFsInstance) return adminFsInstance;
  adminFsInstance = getFirestore(getAdminApp());
  return adminFsInstance;
}

let adminMsgInstance: Messaging | null = null;
export function getAdminMessaging(): Messaging {
  if (adminMsgInstance) return adminMsgInstance;
  adminMsgInstance = getMessaging(getAdminApp());
  return adminMsgInstance;
}
