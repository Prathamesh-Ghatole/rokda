import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/requireUser";
import { getGmailTokens, markGmailDisconnected, saveGmailTokens } from "@/lib/firestoreStore";
import { extractGmailMessageText, type GmailApiMessage } from "@/lib/gmailExtract";
import { runMessagePipeline, type IngestMessageInput } from "@/lib/messagePipeline";

class GmailAuthError extends Error {
  constructor(status: number) {
    super(`Gmail auth failed (${status})`);
    this.name = "GmailAuthError";
  }
}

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
    '(debited OR spent OR paid OR UPI OR VPA OR refunded OR Swiggy OR Zomato OR Zepto OR Blinkit OR Amazon) newer_than:7d'
  );
  const listRes = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=25&q=${q}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (listRes.status === 401 || listRes.status === 403) {
    throw new GmailAuthError(listRes.status);
  }
  if (!listRes.ok) throw new Error(`Gmail list failed (${listRes.status})`);
  const listData = await listRes.json();
  const ids: string[] = Array.isArray(listData.messages)
    ? listData.messages.map((m: { id: string }) => m.id).filter(Boolean)
    : [];

  const messages = await Promise.all(
    ids.map(async (id): Promise<IngestMessageInput | null> => {
      const msgRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=full`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (msgRes.status === 401) { // a 403 here is Google slowing us down, so skip this one until the next check
        throw new GmailAuthError(msgRes.status);
      }
      if (!msgRes.ok) return null;
      const msg = (await msgRes.json()) as GmailApiMessage;
      const extracted = extractGmailMessageText(msg);
      return {
        id: `gmail_${id}`,
        sender: extracted.sender,
        text: extracted.text,
        receivedAt: extracted.receivedAt,
      };
    })
  );
  return messages.filter((m): m is IngestMessageInput => m !== null);
}

export async function POST() {
  try {
    const userId = await requireUser();
    const tokens = await getGmailTokens(userId);

    if (!tokens || (!tokens.refreshToken && !tokens.accessToken)) {
      return NextResponse.json({ error: "gmail_not_connected" }, { status: 409 });
    }

    let accessToken = tokens.accessToken || "";
    let refreshedInThisCall = false;
    const isExpired = !tokens.expiryDateMs || Date.now() > tokens.expiryDateMs - 60_000;

    if (!accessToken || isExpired) {
      // Google ends test logins after 7 days, so this is expected: the user has to connect again.
      refreshedInThisCall = true;
      const refreshed = tokens.refreshToken ? await refreshAccessToken(tokens.refreshToken) : null;
      if (!refreshed) {
        await markGmailDisconnected(userId);
        return NextResponse.json({ error: "gmail_reconnect" }, { status: 409 });
      }
      accessToken = refreshed.accessToken;
      await saveGmailTokens(userId, {
        ...tokens,
        accessToken,
        expiryDateMs: Date.now() + refreshed.expiresIn * 1000,
        updatedAt: new Date().toISOString(),
      });
    }

    let messages: IngestMessageInput[];
    try {
      messages = await fetchGmailBankMessages(accessToken);
    } catch (err) {
      if (!(err instanceof GmailAuthError)) throw err;
      // Access token may have been revoked before expiry; try one refresh before declaring gmail_reconnect.
      if (!refreshedInThisCall && tokens.refreshToken) {
        const refreshed = await refreshAccessToken(tokens.refreshToken);
        if (refreshed) {
          accessToken = refreshed.accessToken;
          await saveGmailTokens(userId, {
            ...tokens,
            accessToken,
            expiryDateMs: Date.now() + refreshed.expiresIn * 1000,
            updatedAt: new Date().toISOString(),
          });
          try {
            messages = await fetchGmailBankMessages(accessToken);
          } catch (retryErr) {
            if (retryErr instanceof GmailAuthError) {
              await markGmailDisconnected(userId);
              return NextResponse.json({ error: "gmail_reconnect" }, { status: 409 });
            }
            throw retryErr;
          }
        } else {
          await markGmailDisconnected(userId);
          return NextResponse.json({ error: "gmail_reconnect" }, { status: 409 });
        }
      } else {
        await markGmailDisconnected(userId);
        return NextResponse.json({ error: "gmail_reconnect" }, { status: 409 });
      }
    }

    const result = await runMessagePipeline({ userId, source: "email", messages });
    const now = new Date().toISOString();
    // Tokens were saved when they changed. Writing the old ones here would bring back a passed expiry date.
    await saveGmailTokens(userId, { lastSyncedAt: now, updatedAt: now });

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
