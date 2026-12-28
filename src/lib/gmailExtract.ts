/**
 * Extracts readable text from a Gmail API message (`format=full` or `format=metadata`).
 * Prefers `text/plain` MIME parts, falls back to stripped `text/html`, then `snippet`.
 */

export interface GmailHeader {
  name?: string;
  value?: string;
}

export interface GmailPayloadPart {
  mimeType?: string;
  headers?: GmailHeader[];
  body?: { data?: string; size?: number };
  parts?: GmailPayloadPart[];
}

export interface GmailApiMessage {
  id?: string;
  snippet?: string;
  internalDate?: string;
  payload?: GmailPayloadPart;
}

export function decodeBase64Url(data: string): string {
  if (!data) return "";
  try {
    const normalized = data.replace(/-/g, "+").replace(/_/g, "/");
    return Buffer.from(normalized, "base64").toString("utf8");
  } catch {
    return "";
  }
}

export function stripHtmlToText(html: string): string {
  return html
    .replace(/<(style|script|head|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|tr|li|h[1-6]|table|section)>/gi, "\n")
    .replace(/<\/(?:td|th)>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&#8377;|&#x20b9;/gi, "₹")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/[ \t\r]+/g, " ")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function collectParts(
  part: GmailPayloadPart | undefined,
  plainOut: string[],
  htmlOut: string[]
): void {
  if (!part) return;
  const mime = (part.mimeType || "").toLowerCase();
  if (part.body?.data) {
    if (mime === "text/plain") {
      plainOut.push(decodeBase64Url(part.body.data));
    } else if (mime === "text/html") {
      htmlOut.push(decodeBase64Url(part.body.data));
    }
  }
  if (Array.isArray(part.parts)) {
    for (const child of part.parts) {
      collectParts(child, plainOut, htmlOut);
    }
  }
}

export function extractGmailMessageText(msg: GmailApiMessage): {
  sender: string;
  subject: string;
  text: string;
  receivedAt: string;
} {
  const headers = msg.payload?.headers || [];
  const header = (name: string) =>
    headers.find((h) => h.name?.toLowerCase() === name)?.value || "";

  const sender = header("from");
  const subject = header("subject");

  const plainParts: string[] = [];
  const htmlParts: string[] = [];
  collectParts(msg.payload, plainParts, htmlParts);

  const plain = plainParts.join("\n").replace(/\r\n?/g, "\n").trim();
  const html = htmlParts.length > 0 ? stripHtmlToText(htmlParts.join("\n")) : "";
  const snippet = String(msg.snippet || "").trim();

  const body = (plain || html || snippet).slice(0, 2500);
  const text = subject && !body.toLowerCase().includes(subject.toLowerCase())
    ? `${subject}\n${body}`.trim()
    : (body || subject).trim();

  const ts = Number(msg.internalDate);
  const receivedAt = Number.isFinite(ts) && ts > 0
    ? new Date(ts).toISOString()
    : new Date().toISOString();

  return { sender, subject, text, receivedAt };
}
