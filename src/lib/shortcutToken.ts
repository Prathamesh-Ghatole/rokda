import crypto from "node:crypto";

// Bearer token for the iOS Shortcut. Same payload.signature style as session.ts,
// but signed with a key derived from SESSION_SECRET, so neither kind of token
// can ever verify as the other.
const PREFIX = "rokda_sc_";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

function sign(encoded: string): Buffer {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) throw new Error("SESSION_SECRET env var is required.");
  const key = crypto.createHmac("sha256", secret).update("rokda:ios-shortcut-token:v1").digest();
  return crypto.createHmac("sha256", key).update(encoded).digest();
}

// ponytail: stateless, so one token can't be revoked before it expires (rotating
// SESSION_SECRET kills all of them). Store the nonce per user once the DB is durable.
export function createShortcutToken(userId: string): string {
  const payload = {
    userId,
    iat: Math.floor(Date.now() / 1000),
    nonce: crypto.randomBytes(24).toString("base64url"),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${PREFIX}${encoded}.${sign(encoded).toString("base64url")}`;
}

/** Returns the user ID, or null if the token is invalid or expired. */
export function verifyShortcutToken(token: string): string | null {
  if (!token.startsWith(PREFIX)) return null;
  const [encoded, sig, extra] = token.slice(PREFIX.length).split(".");
  if (!encoded || !sig || extra !== undefined) return null;
  const given = Buffer.from(sig, "base64url");
  const expected = sign(encoded);
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  try {
    const { userId, iat } = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (typeof userId !== "string" || !userId || typeof iat !== "number") return null;
    return Date.now() / 1000 - iat <= MAX_AGE_SECONDS ? userId : null;
  } catch {
    return null;
  }
}
