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

/** The ways to add an expense without talking. */
export function AddSheet({ onClose, onType, onLedger, onScan }: { onClose: () => void; onType: () => void; onLedger: () => void; onScan: (bill: Scanned) => void }) {
  const { t } = useShell();
  const { state } = useRokda();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const scan = async (get: () => Promise<Blob>, close: () => void) => {
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", await shrink(await get()), "bill.jpg");
      const res = await fetch("/api/scan-bill", { method: "POST", body: form });
      const data = await res.json();
      const items = ((data.items ?? []) as { name: string; priceInr: number }[]).map((i) => ({ name: String(i.name).slice(0, 60), paise: Math.round(i.priceInr * 100) }));
      const totalPaise = Math.round((data.totalInr || 0) * 100) || items.reduce((n, i) => n + i.paise, 0);
      if (!res.ok || !validPaise(totalPaise)) setError(res.ok || data.error === "not_a_bill" ? t.vNotBill : t.failed);
      else {
        close();
        return onScan({ title: String(data.title || t.vScanName).slice(0, 60), items, totalPaise });
      }
    } catch {
      setError(t.offline);
    }
    setBusy(false);
  };

  return (
    <Sheet label={t.vAdd} onClose={onClose}>
      {(close) => (
        <div className="ed">
          <div className="hd2 end">
            <CloseButton onClick={close} />
          </div>
          {busy ? (
            <p className="hero small" role="status">
              {t.vScanning}
            </p>
          ) : (
            <div className="ways">
              <label className="way">
                <Icon name="camera" />
                {t.vScan}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="sr"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void scan(async () => file, close);
                  }}
                />
              </label>
              <button type="button" className="way" onClick={() => (close(), onLedger())}>
                <Icon name="bkl" />
                {t.vPull}
              </button>
              <button type="button" className="way" onClick={() => (close(), onType())}>
                <Icon name="pen" />
                {t.vType}
              </button>
            </div>
          )}
          {error && (
            <p className="err" role="alert">
              {error}
            </p>
          )}
          {!busy && DEMO_USER.test(state.userEmail) && (
            <button type="button" className="more mid-text" onClick={() => void scan(async () => (await fetch("/demo/bill-on-table.jpg")).blob(), close)}>
              {t.vSampleBill}
            </button>
          )}
        </div>
      )}
    </Sheet>
  );
}

const localTime = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

/** Ledger expenses between two times. Everything found starts chosen. */
export function LedgerSheet({ event, onClose, onAdd }: { event: VasooliEvent; onClose: () => void; onAdd: (list: VasooliExpense[]) => void }) {
  const { t } = useShell();
  const { state } = useRokda();
  // Starts on the last day with spending that is not in this event yet.
  const [from, setFrom] = useState(() => {
    const last = fromLedger(state.transactions, new Date(0), new Date(), event.expenses).at(-1);
    const day = new Date(state.transactions.find((x) => `l_${x.id}` === last?.id)?.createdAt ?? Date.now());
    day.setHours(0, 0, 0, 0);
    return localTime(day);
  });
  const [to, setTo] = useState(() => localTime(new Date(Date.now() + 60_000)));
  const [off, setOff] = useState<string[]>([]);
  const found = from && to ? fromLedger(state.transactions, new Date(from), new Date(to), event.expenses) : [];
  const chosen = found.filter((x) => !off.includes(x.id));

  return (
    <Sheet label={t.vPull} onClose={onClose}>
      {(close) => (
        <div className="ed">
          <div className="hd2 end">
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
                  <input type="checkbox" checked={!off.includes(x.id)} onChange={() => setOff(off.includes(x.id) ? off.filter((i) => i !== x.id) : [...off, x.id])} />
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
