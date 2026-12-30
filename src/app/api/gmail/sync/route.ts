import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/requireUser";
import { addSeenMail, getGmailTokens, listSeenMail, markGmailDisconnected, saveGmailTokens } from "@/lib/firestoreStore";
import { extractGmailMessageText, type GmailApiMessage } from "@/lib/gmailExtract";
import { gateByRule, gateMail, gmailQuery } from "@/lib/mailGate";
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
  if (res.status >= 500 || res.status === 429) throw new Error(`Google token refresh failed (${res.status})`); // a bad moment, not a lost login
  if (!res.ok) return null;
  const data = await res.json();
  if (!data.access_token) return null;
  return { accessToken: String(data.access_token), expiresIn: Number(data.expires_in || 3600) };
}

const PER_CHECK = 40; // one request stays well under the time limit; the app asks again while there is more
const AT_ONCE = 8; // Google slows down accounts that ask for more

async function inBatches<T, R>(list: T[], run: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < list.length; i += AT_ONCE) out.push(...(await Promise.all(list.slice(i, i + AT_ONCE).map(run))));
  return out;
}

async function gmailGet<T>(accessToken: string, path: string): Promise<T | null> {
  const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/${path}`, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (res.status === 401) throw new GmailAuthError(401);
  return res.ok ? res.json() : null; // slowed down or gone: left for the next check
}

/** Newest emails that may be about money, opened only when the gate says they are. */
async function fetchPaymentMail(accessToken: string, seen: Set<string>, since?: Date) {
  const listRes = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=300&fields=messages/id&q=${encodeURIComponent(gmailQuery(since))}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (listRes.status === 401 || listRes.status === 403) throw new GmailAuthError(listRes.status);
  if (!listRes.ok) throw new Error(`Gmail list failed (${listRes.status})`);
  const ids = (((await listRes.json()).messages ?? []) as { id: string }[]).map((m) => m.id).filter((id) => !seen.has(id));

  const done: string[] = [];
  const messages: IngestMessageInput[] = [];
  await inBatches(ids.slice(0, PER_CHECK), async (id) => {
    const top = await gmailGet<GmailApiMessage>(accessToken, `messages/${encodeURIComponent(id)}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&fields=id,snippet,payload/headers`);
    if (!top) return;
    const header = (name: string) => top.payload?.headers?.find((h) => h.name?.toLowerCase() === name)?.value ?? "";
    const kind = await gateMail({ id, from: header("from"), subject: header("subject"), preview: top.snippet ?? "" });
    if (!kind) return;
    if (kind === "code" || kind === "other") return void done.push(id);
    const mail = await gmailGet<GmailApiMessage>(accessToken, `messages/${encodeURIComponent(id)}?format=full`);
    if (!mail) return;
    const { sender, text, receivedAt } = extractGmailMessageText(mail);
    // A bank's "money received" is read by code like its other alerts. A shop's refund needs the model.
    const from = kind === "received" ? (gateByRule({ id, from: sender, subject: "", preview: text }) === "alert" ? "alert" : "receipt") : kind;
    messages.push({ id: `gmail_${id}`, sender, text, receivedAt, from });
  });
  return { messages, done, looked: Math.min(ids.length, PER_CHECK), more: ids.length > PER_CHECK };
}

/** The model could not be asked, which says nothing about the email. */
const TRY_AGAIN = new Set(["llm_failed", "llm_error", "llm_invalid_json", "unparsed_no_key"]);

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

    const before = await listSeenMail(userId);
    const seen = new Set(before);
    // Two days of overlap, for emails that came late or could not be read last time.
    const since = tokens.lastSyncedAt && before.length ? new Date(Date.parse(tokens.lastSyncedAt) - 2 * 864e5) : undefined;
    let mail: Awaited<ReturnType<typeof fetchPaymentMail>>;
    try {
      mail = await fetchPaymentMail(accessToken, seen, since);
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
            mail = await fetchPaymentMail(accessToken, seen, since);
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

    const result = await runMessagePipeline({ userId, source: "email", messages: mail.messages });
    const again = new Set(result.ignored.filter((m) => TRY_AGAIN.has(m.reason)).map((m) => m.id));
    await addSeenMail(userId, before, [...mail.done, ...mail.messages.filter((m) => !again.has(m.id)).map((m) => m.id!.slice("gmail_".length))]);
    const now = new Date().toISOString();
    // Tokens were saved when they changed. Writing the old ones here would bring back a passed expiry date.
    await saveGmailTokens(userId, { ...(!mail.more && { lastSyncedAt: now }), updatedAt: now });

    return NextResponse.json({
      mode: "gmail",
      lookedCount: mail.looked,
      openedCount: mail.messages.length,
      more: mail.more,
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
