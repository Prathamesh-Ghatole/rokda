/** The number a bank or shop gave a payment. The same number in an SMS and an email means it is the same payment. */
export const REF_TYPES = ["upi", "bank", "payment", "order", "booking", "invoice"] as const;
export type RefType = (typeof REF_TYPES)[number];
export interface PaymentRef {
  refType: RefType;
  refId: string;
}

const ID = String.raw`([A-Z0-9](?:[A-Z0-9_/-]{4,34})[A-Z0-9])`;
const LINK = String.raw`\s*(?:id|no\.?|num(?:ber)?|#)?\s*(?:is|:|#|-)?\s*#?\s*`;
const RULES: [RefType, RegExp][] = [
  ["upi", /\bUPI\/(?:P2[AM]\/)?(\d{12})\b/i],
  ["upi", /\b(?:UPI|RRN)\b[^\n\d]{0,60}?\b(\d{12})\b/i],
  ["payment", /\b(pay_[A-Za-z0-9]{8,24})\b/],
  ["booking", new RegExp(String.raw`\b(?:PNR|booking)\b${LINK}${ID}\b`, "i")],
  ["order", new RegExp(String.raw`\border\b${LINK}${ID}\b`, "i")],
  ["invoice", new RegExp(String.raw`\binvoice\b${LINK}${ID}\b`, "i")],
  ["bank", new RegExp(String.raw`\b(?:ref(?:erence)?|txn|transaction)\b(?:\s+(?:id|no\.?|number))?\s*(?:is|:|#)?\s*${ID}\b`, "i")],
];

/** Read this before masking, which hides long numbers. */
export function findReference(text: string): PaymentRef | null {
  for (const [refType, rule] of RULES) {
    const id = text.match(rule)?.[1];
    if (id && (refType === "payment" || /\d{3}/.test(id)) && !/^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/.test(id)) return { refType, refId: id.toUpperCase().startsWith("PAY_") ? id : id.toUpperCase() };
  }
  return null;
}
