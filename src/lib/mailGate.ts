import { maskSensitiveKeepUpi } from "./mask.ts";

/**
 * Decides which emails are opened. Only the sender, subject and Gmail's short preview are read here.
 * Most are settled by code. What is left goes to Jev with numbers masked and only the sender's domain,
 * through servers that keep nothing.
 */
export interface MailPeek {
  id: string;
  from: string;
  subject: string;
  preview: string;
}
/** "alert" is a bank's own message, which code can read. "receipt" is a shop's, which needs the model to find the total. */
export type MailKind = "alert" | "receipt" | "received" | "code" | "other";

/** Gmail runs this itself, so anything it leaves out never reaches us. */
export const gmailQuery = (since?: Date) =>
  `(debited OR credited OR spent OR paid OR payment OR UPI OR refund OR receipt OR invoice OR order OR booking OR transaction) -category:promotions -category:social -in:chats -from:me ${since ? `after:${Math.floor(since.getTime() / 1000)}` : "newer_than:30d"}`;

const PEOPLE = /^(?:gmail|googlemail|outlook|hotmail|live|yahoo|ymail|icloud|me|proton|protonmail|rediffmail)\./i;
const BANKS = /bank|hdfc|icici|kotak|axis|\bsbi|sbicard|idfc|indusind|yesbank|rblbank|aubank|federal|paytm|phonepe|onecard|amex|americanexpress|slice|jupiter|\bcred\b/i;
const MONEY = /₹|\brs\b|\brs\.|\binr\b|paid|payment|debit|credit|spent|order|receipt|invoice|booking|ticket|\btrip\b|\btxn|transaction|refund|\bupi\b|salary|purchase|subscription/i;
const CODE = /\b(?:otp|one[- ]time pass\w*|verification code|passcode)\b/i;
const MOVED = /\b(?:debited|spent|sent|withdrawn|credited|refunded|(?:upi )?(?:txn|transaction) (?:alert|of|for))\b/i;
const AMOUNT = /(?:₹|\brs\.?|\binr)\s*\d/i;

export const senderDomain = (from: string) => from.match(/@([\w.-]+)/)?.[1].toLowerCase() ?? "";

/** The answer when code alone is sure, else null. */
export function gateByRule({ from, subject, preview }: MailPeek): MailKind | null {
  const text = `${subject}\n${preview}`;
  const domain = senderDomain(from);
  if (CODE.test(subject) || /\b(?:is|as) (?:your|the) (?:otp|one[- ]time)/i.test(preview)) return "code";
  if (!domain || PEOPLE.test(domain) || !MONEY.test(text)) return "other"; // people's own mail is never opened or sent anywhere
  if (BANKS.test(domain) && MOVED.test(text) && AMOUNT.test(text)) return "alert";
  return null;
}

const KINDS = {
  paid: "Says that a payment, purchase, bill or bank debit by the reader has completed, with or without the amount in the preview. Includes receipts, order confirmations that were paid, bank and card alerts, and paid tickets.",
  received: "Says that money came to the reader: a refund, salary, or credit to their account.",
  code: "Carries a one-time password or code.",
  other: "Anything else: offers, newsletters, delivery or shipping updates, statements, bills or renewals still to be paid, failed payments, security alerts, personal and work mail.",
};

/** Null when there is no answer, so the email is looked at again next time. */
async function askJev(mail: MailPeek, key: string): Promise<MailKind | null> {
  const clean = (s: string) => maskSensitiveKeepUpi(s).replace(/\b(dear|hi|hello|hey)\s+[^,!\n]{1,40}/gi, "$1").slice(0, 300);
  try {
    const res = await fetch("https://openrouter.ai/api/v1/decisions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "typesafe/jev-1.16",
        state: { sender_domain: senderDomain(mail.from), subject: clean(mail.subject), preview: clean(mail.preview) },
        questions: { kind: { type: "choice", instructions: "What does this email tell its reader?", criteria: KINDS } },
        provider: { data_collection: "deny", zdr: true },
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.warn("mail gate:", res.status);
      return null;
    }
    const kind = (await res.json())?.answers?.kind?.choice as keyof typeof KINDS | undefined;
    if (kind === "paid") return BANKS.test(senderDomain(mail.from)) ? "alert" : "receipt";
    return kind && kind in KINDS ? kind : null;
  } catch {
    return null;
  }
}

/** Without a key only bank alerts that code is sure about are opened. */
export async function gateMail(mail: MailPeek): Promise<MailKind | null> {
  const key = process.env.OPENROUTER_API_KEY?.trim();
  return gateByRule(mail) ?? (key ? askJev(mail, key) : "other");
}
