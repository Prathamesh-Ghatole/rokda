import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/requireUser";
import { getGmailTokens, saveGmailTokens } from "@/lib/firestoreStore";
import { runMessagePipeline, type IngestMessageInput } from "@/lib/messagePipeline";

async function refreshAccessToken(refreshToken: string): Promise<{ accessToken: string; expiresIn: number } | null> {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret || !refreshToken) return null;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  if (!data.access_token) return null;
  return { accessToken: String(data.access_token), expiresIn: Number(data.expires_in || 3600) };
}

async function fetchGmailBankMessages(accessToken: string): Promise<IngestMessageInput[]> {
  const q = encodeURIComponent(
    '(debited OR spent OR paid OR UPI OR refunded OR Swiggy OR Zomato OR Zepto OR Blinkit OR Amazon) newer_than:7d'
  );
  const listRes = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=15&q=${q}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!listRes.ok) throw new Error(`Gmail list failed (${listRes.status})`);
  const listData = await listRes.json();
  const ids: string[] = Array.isArray(listData.messages)
    ? listData.messages.map((m: { id: string }) => m.id).filter(Boolean)
    : [];

  const messages = await Promise.all(
    ids.map(async (id): Promise<IngestMessageInput | null> => {
      const msgRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=metadata&metadataHeaders=From&metadataHeaders=Subject`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!msgRes.ok) return null;
      const msg = await msgRes.json();
      const headers: { name: string; value: string }[] = msg.payload?.headers || [];
      const header = (name: string) => headers.find((h) => h.name.toLowerCase() === name)?.value || "";
      return {
        id: `gmail_${id}`,
        sender: header("from"),
        text: `${header("subject")} ${String(msg.snippet || "")}`.trim(),
        receivedAt: new Date(Number(msg.internalDate) || Date.now()).toISOString(),
      };
    })
  );
  return messages.filter((m) => m !== null);
}

export async function POST() {
  try {
    const userId = await requireUser();
    const tokens = await getGmailTokens(userId);

    if (!tokens || (!tokens.refreshToken && !tokens.accessToken)) {
      return NextResponse.json({ error: "gmail_not_connected" }, { status: 409 });
    }

    let accessToken = tokens.accessToken || "";
    let messagesAllowed = Boolean(accessToken);
    const isExpired = !tokens.expiryDateMs || Date.now() > tokens.expiryDateMs - 60_000;
    if (isExpired) {
      // Google ends test logins after 7 days, so this is expected: the user has to connect again.
      const refreshed = tokens.refreshToken ? await refreshAccessToken(tokens.refreshToken) : null;
      messagesAllowed = Boolean(refreshed);
      if (refreshed) {
        accessToken = refreshed.accessToken;
        await saveGmailTokens(userId, {
          ...tokens,
          accessToken,
          expiryDateMs: Date.now() + refreshed.expiresIn * 1000,
          lastSyncedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
    }

    if (!messagesAllowed) {
      return NextResponse.json({ error: "gmail_reconnect" }, { status: 409 });
    }

    const messages = await fetchGmailBankMessages(accessToken);
    const result = await runMessagePipeline({ userId, source: "email", messages });
    return NextResponse.json({
      mode: "gmail",
      fetchedCount: messages.length,
      savedCount: result.saved.length,
      mergedCount: result.merged,
      ignoredCount: result.ignored.length,
      expenses: result.saved,
      ignored: result.ignored,
    });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
    }
    console.error("gmail sync error:", e);
    return NextResponse.json({ error: "operation_failed" }, { status: 500 });
  }
}
