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
  const credPath = process.env.FIREBASE_ADMIN_CREDENTIALS_PATH || "./.firebase-admin.json";
  const absPath = path.isAbsolute(credPath) ? credPath : path.join(process.cwd(), credPath);
  const raw = readFileSync(absPath, "utf-8");
  const serviceAccount = JSON.parse(raw);
  adminAppInstance = initializeApp({ credential: cert(serviceAccount) });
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
