import { NextResponse } from "next/server";
import { AuthError, requireUser } from "@/lib/requireUser";
import { getGmailTokens, saveGmailTokens } from "@/lib/firestoreStore";
import { runMessagePipeline, type IngestMessageInput } from "@/lib/messagePipeline";

function buildSampleBankEmails(): IngestMessageInput[] {
  const now = Date.now();
  return [
    {
      id: "sample_hdfc_tapri",
      sender: "alerts@hdfcbank.net",
      text: "HDFC Bank: Rs.18.00 has been debited from account XX4821 to VPA raju.tapri@okaxis Raju Tapri on 28-12-26. Your UPI transaction reference number is 636219481201.",
      receivedAt: new Date(now - 35 * 60 * 1000).toISOString(),
    },
    {
      id: "sample_swiggy_biryani",
      sender: "alerts@hdfcbank.net",
      text: "HDFC Bank: Rs.420.00 debited from a/c XX4821 via UPI to swiggy.upi@axisbank Swiggy Behrouz on 28-12-26.",
      receivedAt: new Date(now - 4 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "sample_zepto_snacks",
      sender: "alerts@icicibank.com",
      text: "ICICI Bank Acct XX9012 debited for Rs 238.00 on 28-Dec-26; ZEPTO credited. UPI: zepto.pay@icici.",
      receivedAt: new Date(now - 18 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "sample_otp_ignored",
      sender: "alerts@hdfcbank.net",
      text: "Your OTP is 492811 for Rs.1,500.00 transaction at Amazon. Never share your OTP with anyone.",
      receivedAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: "sample_refund_separate",
      sender: "alerts@axisbank.com",
      text: "Axis Bank: Rs.149.00 has been refunded and credited to your a/c XX3310 from Zomato.",
      receivedAt: new Date(now - 9 * 60 * 60 * 1000).toISOString(),
    },
  ];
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

  const out: IngestMessageInput[] = [];
  for (const id of ids) {
    const msgRes = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (!msgRes.ok) continue;
    const msg = await msgRes.json();
    const headers: { name: string; value: string }[] = msg.payload?.headers || [];
    const from = headers.find((h) => h.name.toLowerCase() === "from")?.value || "";
    const subject = headers.find((h) => h.name.toLowerCase() === "subject")?.value || "";
    const dateHdr = headers.find((h) => h.name.toLowerCase() === "date")?.value;
    const snippet = String(msg.snippet || "");
    const internalMs = Number(msg.internalDate || 0);
    const receivedAt = internalMs
      ? new Date(internalMs).toISOString()
      : dateHdr && !Number.isNaN(Date.parse(dateHdr))
        ? new Date(dateHdr).toISOString()
        : new Date().toISOString();

    out.push({
      id: `gmail_${id}`,
      sender: from,
      text: `${subject} ${snippet}`.trim(),
      receivedAt,
    });
  }
  return out;
}

export async function POST() {
  try {
    const userId = await requireUser();
    const tokens = await getGmailTokens(userId);

    // If user is not Gmail-connected (e.g. judges/demo accounts outside Google Testing allowlist),
    // run realistic sample bank emails through the exact same message pipeline.
    if (!tokens || (!tokens.refreshToken && !tokens.accessToken)) {
      const sample = buildSampleBankEmails();
      const result = await runMessagePipeline({ userId, source: "email", messages: sample });
      return NextResponse.json({
        mode: "sample",
        savedCount: result.saved.length,
        mergedCount: result.merged,
        ignoredCount: result.ignored.length,
        expenses: result.saved,
        ignored: result.ignored,
      });
    }

    let accessToken = tokens.accessToken || "";
    const isExpired = !tokens.expiryDateMs || Date.now() > tokens.expiryDateMs - 60_000;
    if (isExpired && tokens.refreshToken) {
      const refreshed = await refreshAccessToken(tokens.refreshToken);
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

    if (!accessToken) {
      const sample = buildSampleBankEmails();
      const result = await runMessagePipeline({ userId, source: "email", messages: sample });
      return NextResponse.json({
        mode: "sample_fallback",
        savedCount: result.saved.length,
        mergedCount: result.merged,
        ignoredCount: result.ignored.length,
        expenses: result.saved,
        ignored: result.ignored,
      });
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
