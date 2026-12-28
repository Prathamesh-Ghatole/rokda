import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";

export interface MaskedBankSms {
  id: string;
  sender: string;
  text: string;
  receivedAt: string;
}

export type SmsPermissionStatus = "granted" | "denied" | "prompt" | "unsupported";

export interface RokdaSmsPlugin {
  isSupported(): Promise<{ supported: boolean }>;
  checkPermission(): Promise<{ status: SmsPermissionStatus }>;
  requestPermission(): Promise<{ status: SmsPermissionStatus }>;
  readRecent(options?: { days?: number; limit?: number }): Promise<{
    messages: MaskedBankSms[];
    permissionDenied?: boolean;
  }>;
  startListening(): Promise<{ listening: boolean; permissionDenied?: boolean }>;
  stopListening(): Promise<{ listening: boolean }>;
  addListener(
    eventName: "smsReceived",
    listenerFunc: (event: { message: MaskedBankSms }) => void
  ): Promise<PluginListenerHandle>;
}

export const RokdaSms = registerPlugin<RokdaSmsPlugin>("RokdaSms");

export async function isSmsSupported(): Promise<boolean> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") return false;
  try {
    const res = await RokdaSms.isSupported();
    return Boolean(res?.supported);
  } catch {
    return false;
  }
}

export async function getSmsPermission(): Promise<SmsPermissionStatus> {
  if (!(await isSmsSupported())) return "unsupported";
  try {
    const res = await RokdaSms.checkPermission();
    return res?.status ?? "unsupported";
  } catch {
    return "unsupported";
  }
}

export async function requestSmsPermission(): Promise<SmsPermissionStatus> {
  if (!(await isSmsSupported())) return "unsupported";
  try {
    const res = await RokdaSms.requestPermission();
    return res?.status ?? "denied";
  } catch {
    return "denied";
  }
}

export async function ingestMaskedSms(messages: MaskedBankSms[]): Promise<{
  savedCount: number;
  mergedCount: number;
  ignoredCount: number;
}> {
  if (messages.length === 0) return { savedCount: 0, mergedCount: 0, ignoredCount: 0 };
  const res = await fetch("/api/ingest", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source: "sms", messages }),
  });
  if (!res.ok) throw new Error(`SMS ingest failed (${res.status})`);
  const data = await res.json();
  return {
    savedCount: Number(data?.savedCount) || 0,
    mergedCount: Number(data?.mergedCount) || 0,
    ignoredCount: Number(data?.ignoredCount) || 0,
  };
}

/**
 * Reads recent masked bank SMS on-device and sends them to POST /api/ingest.
 * Safe when permission is refused: returns `{ permissionDenied: true }` without throwing.
 */
export async function syncRecentBankSms(days = 7): Promise<{
  fetchedCount: number;
  savedCount: number;
  mergedCount: number;
  ignoredCount: number;
  permissionDenied?: boolean;
}> {
  if (!(await isSmsSupported())) {
    return { fetchedCount: 0, savedCount: 0, mergedCount: 0, ignoredCount: 0 };
  }
  const { messages, permissionDenied } = await RokdaSms.readRecent({ days, limit: 40 });
  if (permissionDenied) {
    return { fetchedCount: 0, savedCount: 0, mergedCount: 0, ignoredCount: 0, permissionDenied: true };
  }
  if (!messages || messages.length === 0) {
    return { fetchedCount: 0, savedCount: 0, mergedCount: 0, ignoredCount: 0 };
  }
  const res = await ingestMaskedSms(messages);
  return { fetchedCount: messages.length, ...res };
}

/**
 * Starts listening for live incoming bank SMS while the app is open.
 * Returns an async cleanup function. Safe when permission is refused.
 */
export async function startLiveBankSmsSync(
  onIngested?: (result: { savedCount: number; mergedCount: number }) => void
): Promise<() => Promise<void>> {
  if (!(await isSmsSupported())) return async () => {};
  const { listening } = await RokdaSms.startListening();
  if (!listening) return async () => {};

  const handle = await RokdaSms.addListener("smsReceived", async ({ message }) => {
    if (!message?.text) return;
    try {
      const res = await ingestMaskedSms([message]);
      onIngested?.(res);
    } catch {
      // Offline or unauthenticated; next inbox sync will pick it up via stable ID
    }
  });

  return async () => {
    await handle.remove();
    await RokdaSms.stopListening();
  };
}
