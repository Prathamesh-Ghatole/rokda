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
export type PaymentMethod = "upi" | "card" | "cash" | "netbanking" | "wallet";

/** One spoken expense before it is saved. A null amount means Rokda bhai still has to ask. */
export interface ExpenseDraft {
  item: string;
  amountInr: number | null;
  storeName?: string;
  paymentMethod?: PaymentMethod;
  primaryTag: PrimaryTag;
  secondaryTags: string[];
  status: "confirmed" | "needs_review";
  question?: string;
}
