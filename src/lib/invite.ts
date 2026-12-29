import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

const cancelled = (e: unknown) => (e as Error).name === "AbortError" || /cancel/i.test((e as Error).message);

/** Opens the phone's share menu with a file. Only for the phone apps. */
export async function shareFile(file: File, text: string) {
  const data = await new Promise<string>((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result).split(",")[1]);
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(file);
  });
  // Android only lets other apps read this one folder (file_paths.xml).
  const { uri } = await Filesystem.writeFile({ path: `shared/${file.name}`, data, directory: Directory.Cache, recursive: true });
  await Share.share({ files: [uri], text }).catch((e) => {
    if (!cancelled(e)) throw e;
  });
}

/** Shares the user's invite link; with `event`, a link straight into that shared event. Returns "copied", the link itself if neither worked, or null when the share sheet handled it. */
export async function shareInvite(handle: string, event?: { token: string; text: string }): Promise<string | null> {
  const url = `${location.origin}/join?ref=${encodeURIComponent(handle)}${event ? `&e=${event.token}` : ""}`;
  const what = { url, ...(event && { text: event.text }) };
  try {
    if (Capacitor.isPluginAvailable("Share") && Capacitor.isNativePlatform()) {
      await Share.share(what);
      return null;
    }
    if (navigator.share) {
      await navigator.share(what);
      return null;
    }
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch (e) {
    return cancelled(e) ? null : url;
  }
}
