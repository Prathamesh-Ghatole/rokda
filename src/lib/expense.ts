export const PRIMARY_TAGS = [
  "Food & drinks",
  "Groceries",
  "Travel",
  "Shopping",
  "Bills",
  "Health",
  "Fun",
  "Smoking & alcohol",
  "Home",
  "Education",
  "People",
  "Other",
] as const;

export type PrimaryTag = (typeof PRIMARY_TAGS)[number];
/** Was it worth it? "vasool" is money well spent, "barbaad" is money wasted. Unset means the user has not judged it. */
export type Mark = "vasool" | "barbaad";
export type PaymentMethod = "upi" | "card" | "cash" | "netbanking" | "wallet";
export type ExpenseKind = "expense" | "refund" | "income";
export type ExpenseSource = "voice" | "email" | "sms" | "manual" | "bill" | "demo";
export type ExpenseStatus = "confirmed" | "needs_review";

export const VOICE_CALLER_KEYS = ["mummy", "papa", "dadi", "partner", "friend"] as const;
export type VoiceCallerKey = (typeof VOICE_CALLER_KEYS)[number];

/** One spoken expense before it is saved. A null amount means Rokda bhai still has to ask. */
export interface ExpenseDraft {
  item: string;
  amountInr: number | null;
  storeName?: string;
  paymentMethod?: PaymentMethod;
  primaryTag: PrimaryTag;
  secondaryTags: string[];
  mark?: Mark;
  status: ExpenseStatus;
  question?: string;
}

export interface Expense {
  id: string;
  kind: ExpenseKind;
  amountInr: number; // paise allowed, e.g. 124.5
  item?: string;
  storeId?: string;
  storeName?: string;
  paymentMethod?: PaymentMethod;
  upiId?: string;
  primaryTag: PrimaryTag | string;
  secondaryTags: string[];
  mark?: Mark | null; // null once the user clears it
  source: ExpenseSource;
  status: ExpenseStatus;
  question?: string;
  occurredAt: string; // ISO time
  createdAt: string; // ISO time
  sourceMessageId?: string;
}

export interface StoreIdentity {
  type: "upi" | "card" | "cash";
  value: string;
}

export interface Store {
  id: string;
  name: string;
  identities: StoreIdentity[];
  primaryTag?: PrimaryTag | string;
  confirmed?: boolean; // the user has told us what this store is
  updatedAt?: string;
}

export function normalizeVoiceCaller(raw: unknown): VoiceCallerKey {
  const s = String(raw || "").trim().toLowerCase();
  if ((VOICE_CALLER_KEYS as readonly string[]).includes(s)) {
    return s as VoiceCallerKey;
  }
  if (/papa|dad|baba|pitaji/.test(s)) return "papa";
  if (/dadi|nani|grandma/.test(s)) return "dadi";
  if (/partner|gf|bf|wife|husband|bae/.test(s)) return "partner";
  if (/friend|bestie|bro|dost/.test(s)) return "friend";
  return "mummy";
}
