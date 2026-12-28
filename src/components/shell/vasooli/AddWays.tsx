"use client";

import { useState } from "react";
import { useRokda } from "@/lib/store";
import { fromLedger, rupees, validPaise, type VasooliEvent, type VasooliExpense } from "@/lib/vasooli";
import { Icon } from "../art";
import { useShell } from "../Shell";
import { CloseButton, Sheet } from "../Sheets";
import { DEMO_USER } from "./events";

export interface Scanned {
  title: string;
  items: { name: string; paise: number }[];
  totalPaise: number;
}

const MAX_SIDE = 2000;
/** A phone photo as a small enough JPEG. Anything the browser cannot open goes to the server as it is. */
async function shrink(file: Blob): Promise<Blob> {
  try {
    const photo = await createImageBitmap(file);
    const k = Math.min(1, MAX_SIDE / Math.max(photo.width, photo.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(photo.width * k);
    canvas.height = Math.round(photo.height * k);
    canvas.getContext("2d")!.drawImage(photo, 0, 0, canvas.width, canvas.height);
    return (await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.88))) ?? file;
  } catch {
    return file;
  }
}

/** Bills are often printed in capitals. */
const calm = (s: string) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s(-])\p{L}/gu, (c) => c.toUpperCase()) : s);

/** Quicker than typing: a photo of the bill, or what is already in the ledger. */
export function AddWays({ onLedger, onScan }: { onLedger: () => void; onScan: (bill: Scanned) => void }) {
  const { t, say } = useShell();
  const { state } = useRokda();
  const [busy, setBusy] = useState(false);

  const scan = async (get: () => Promise<Blob>) => {
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", await shrink(await get()), "bill.jpg");
      const res = await fetch("/api/scan-bill", { method: "POST", body: form });
      const data = await res.json();
      const items = ((data.items ?? []) as { name: string; priceInr: number }[]).map((i) => ({ name: calm(String(i.name).slice(0, 60)), paise: Math.round(i.priceInr * 100) }));
      const totalPaise = Math.round((data.totalInr || 0) * 100) || items.reduce((n, i) => n + i.paise, 0);
      if (!res.ok || !validPaise(totalPaise)) say(res.ok || data.error === "not_a_bill" ? t.vNotBill : t.failed, "peer");
      else onScan({ title: calm(String(data.title || t.vScanName).slice(0, 60)), items, totalPaise });
    } catch {
      say(t.offline, "peer");
    }
    setBusy(false);
  };

  if (busy) {
    return (
      <p className="chip busy" role="status">
        {t.vScanning}
      </p>
    );
  }
  return (
    <>
      <label className="chip">
        <Icon name="camera" />
        <span aria-hidden="true">{t.vScanName}</span>
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="sr"
          aria-label={t.vScan}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void scan(async () => file);
          }}
        />
      </label>
      <button type="button" className="chip" onClick={onLedger} aria-label={t.vPull} aria-haspopup="dialog">
        <Icon name="bkl" />
        {t.vBook}
      </button>
      {DEMO_USER.test(state.userEmail) && (
        <button type="button" className="sample q" onClick={() => void scan(async () => (await fetch("/demo/bill-on-table.jpg")).blob())}>
          {t.vSampleBill}
        </button>
      )}
    </>
  );
}

const localTime = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

/** Ledger expenses between two times, to tick one by one. */
export function LedgerSheet({ event, onClose, onAdd }: { event: VasooliEvent; onClose: () => void; onAdd: (list: VasooliExpense[]) => void }) {
  const { t } = useShell();
  const { state } = useRokda();
  // Starts on the event's day, or on the last day with spending that is not in it yet.
  const [from, setFrom] = useState(() => {
    const midnight = (at: string | number) => new Date(new Date(at).setHours(0, 0, 0, 0));
    const open = fromLedger(state.transactions, new Date(0), new Date(), event.expenses);
    const last = state.transactions.find((x) => `l_${x.id}` === open.at(-1)?.id)?.createdAt ?? Date.now();
    const day = fromLedger(state.transactions, midnight(event.createdAt), new Date(), event.expenses).length ? midnight(event.createdAt) : midnight(last);
    return localTime(day);
  });
  const [to, setTo] = useState(() => localTime(new Date(Date.now() + 60_000)));
  const [on, setOn] = useState<string[]>([]);
  const found = from && to ? fromLedger(state.transactions, new Date(from), new Date(to), event.expenses) : [];
  const chosen = found.filter((x) => on.includes(x.id));

  return (
    <Sheet label={t.vPull} onClose={onClose}>
      {(close) => (
        <div className="ed">
          <div className="hd2">
            <h2>{t.vPull}</h2>
            <CloseButton onClick={close} />
          </div>
          <div className="deep">
            <label>
              <span className="q">{t.vFrom}</span>
              <input type="datetime-local" value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label>
              <span className="q">{t.vTo}</span>
              <input type="datetime-local" value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
          </div>
          {found.length ? (
            <div>
              {found.map((x) => (
                <label key={x.id} className="tick">
                  <input type="checkbox" checked={on.includes(x.id)} onChange={() => setOn(on.includes(x.id) ? on.filter((i) => i !== x.id) : [...on, x.id])} />
                  <span className="tx cut">{x.name}</span>
                  <span className="num">{rupees(x.amountPaise)}</span>
                </label>
              ))}
            </div>
          ) : (
            <p className="q" role="status">
              {t.vNoRows}
            </p>
          )}
          <button
            type="button"
            className="btn num"
            disabled={!chosen.length}
            onClick={() => {
              close();
              onAdd(chosen);
            }}
          >
            {t.vAdd} {chosen.length > 0 && rupees(chosen.reduce((n, x) => n + x.amountPaise, 0))}
          </button>
        </div>
      )}
    </Sheet>
  );
}
