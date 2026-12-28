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

/** One spoken expense before it is saved. A null amount means Rokda bhai still has to ask. */
export interface ExpenseDraft {
  item: string;
  amountInr: number | null;
  storeName?: string;
  paymentMethod?: PaymentMethod;
  primaryTag: PrimaryTag;
  secondaryTags: string[];
  mark?: Mark;
  status: "confirmed" | "needs_review";
  question?: string;
}
