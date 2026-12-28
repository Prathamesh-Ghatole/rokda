"use client";

import React, { useState } from "react";
import { PRIMARY_TAGS, type PaymentMethod, type PrimaryTag } from "@/lib/expense";
import { useRokda, type RecentTransaction } from "@/lib/store";
import { formatWhen } from "@/lib/streak";

const METHODS: Record<PaymentMethod, string> = {
  upi: "UPI",
  card: "Card",
  cash: "Cash",
  netbanking: "Net banking",
  wallet: "Wallet",
};

const inr = (n: number) =>
  `₹${n.toLocaleString("en-IN", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;

/** One ledger line. Tap it to correct or delete the expense. */
export function ExpenseRow({ tx }: { tx: RecentTransaction }) {
  const { updateTransaction, deleteTransaction } = useRokda();
  const [editing, setEditing] = useState(false);
  const review = tx.status === "needs_review";
  const store = tx.storeName ?? (tx.merchant !== tx.label ? tx.merchant : "");

  if (!editing) {
    const details = [store, tx.paymentMethod && METHODS[tx.paymentMethod], formatWhen(tx.createdAt)].filter(Boolean);
    return (
      <button type="button" className="expense-row" onClick={() => setEditing(true)} aria-label={`Edit ${tx.label}`}>
        <span className="expense-row-item">{tx.label}</span>
        <span className="expense-row-amount">{review ? "₹?" : inr(tx.amountInr)}</span>
        <span className={review ? "expense-row-ask" : "expense-row-details"}>
          {review ? tx.question : details.join(", ")}
        </span>
      </button>
    );
  }

  const save = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const label = get("item") || tx.label;
    updateTransaction(tx.id, {
      label,
      amountInr: Math.round(Number(get("amount")) * 100) / 100,
      storeName: get("store") || undefined,
      merchant: get("store") || label,
      paymentMethod: (get("method") || undefined) as PaymentMethod | undefined,
      primaryTag: (get("tag") || undefined) as PrimaryTag | undefined,
      status: "confirmed",
      question: undefined,
    });
    setEditing(false);
  };

  return (
    <form className="expense-edit" onSubmit={save}>
      <label>
        Kya liya
        <input name="item" defaultValue={tx.label} maxLength={60} required />
      </label>
      <label>
        Kitne ka
        <input
          name="amount"
          type="number"
          inputMode="decimal"
          min="0.01"
          max="500000"
          step="0.01"
          required
          autoFocus={review}
          defaultValue={review ? "" : tx.amountInr}
        />
      </label>
      <label>
        Kahan se
        <input name="store" defaultValue={store} maxLength={60} />
      </label>
      <label>
        Kaise diya
        <select name="method" defaultValue={tx.paymentMethod ?? ""}>
          <option value="">Pata nahi</option>
          {Object.entries(METHODS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label className="wide">
        Kis cheez ka kharcha
        <select name="tag" defaultValue={tx.primaryTag ?? "Other"}>
          {PRIMARY_TAGS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <div className="expense-edit-actions">
        <button type="button" className="expense-delete" onClick={() => deleteTransaction(tx.id)}>
          Delete
        </button>
        <button type="button" onClick={() => setEditing(false)}>
          Cancel
        </button>
        <button type="submit" className="primary">
          Save
        </button>
      </div>
    </form>
  );
}
