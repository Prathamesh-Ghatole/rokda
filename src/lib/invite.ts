/** Shares the user's invite link. Returns "copied", the link itself if neither worked, or null when the share sheet handled it. */
export async function shareInvite(handle: string): Promise<string | null> {
  const url = `${location.origin}/join?ref=${encodeURIComponent(handle)}`;
  try {
    if (navigator.share) {
      await navigator.share({ url });
      return null;
    }
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch (e) {
    return (e as Error).name === "AbortError" ? null : url;
  }
}
