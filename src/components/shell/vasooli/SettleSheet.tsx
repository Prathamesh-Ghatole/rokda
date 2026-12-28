"use client";

import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { shareFile } from "@/lib/invite";
import { play } from "@/lib/sounds";
import { useRokda } from "@/lib/store";
import { dues, rupees, sameTransfer, settleUpText, sharedName, type VasooliEvent, type VasooliTransfer } from "@/lib/vasooli";
import { useShell } from "../Shell";
import { CloseButton, Sheet } from "../Sheets";
import { drawBill } from "./bill";
import { whatsapp } from "./events";
import { Avatar, useName } from "./People";

/** Who pays whom, to tick off as the money moves, and the same as a picture to share. */
export function SettleSheet({ event, onClose, onPay }: { event: VasooliEvent; onClose: () => void; onPay: (payments: VasooliTransfer[]) => void }) {
  const { t } = useShell();
  const { state } = useRokda();
  const name = useName(event);
  const [bill, setBill] = useState<{ file: File; url: string } | null>(null);
  const [broke, setBroke] = useState(false);
  const [copied, setCopied] = useState(false);
  const text = settleUpText(event, state.appLang);
  const rows = dues(event);

  // The picture is ready before anyone taps, because browsers only open the share menu straight from a tap.
  useEffect(() => {
    let url = "";
    let gone = false;
    drawBill(event, { total: t.vTotal, even: t.vEven, by: t.vBy, stamp: t.vasool, name: (id) => sharedName(event, id, state.appLang) }).then(
      (blob) => {
        if (gone) return;
        url = URL.createObjectURL(blob);
        setBill({ file: new File([blob], "rokda-hisaab.png", { type: "image/png" }), url });
      },
      () => setBroke(true),
    );
    return () => {
      gone = true;
      URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event, t]);

  const share = async () => {
    try {
      if (bill && Capacitor.isNativePlatform()) return await shareFile(bill.file, text);
    } catch {
      // An app installed before sharing was added still gets the text below.
    }
    const files = bill && navigator.canShare?.({ files: [bill.file] }) ? [bill.file] : undefined;
    try {
      if (files) return await navigator.share({ files, text });
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
    }
    whatsapp(text);
  };

  return (
    <Sheet label={t.vSettle} onClose={onClose}>
      {(close) => (
        <div className="ed">
          <div className="hd2">
            <h2>
              {rows.every((r) => r.paid) ? t.vEven : t.vSettle}
              {!rows.every((r) => r.paid) && <span className="q">{t.vTick}</span>}
            </h2>
            <CloseButton onClick={close} />
          </div>
          <ul className="pays">
            {rows.map(({ paid, ...m }) => (
              <li key={m.from + m.to + m.paise + paid}>
                <label className="tick">
                  <input
                    type="checkbox"
                    checked={paid}
                    aria-label={t.vPays(name(m.from), name(m.to), rupees(m.paise))}
                    onChange={() => {
                      const done = event.payments ?? [];
                      navigator.vibrate?.(12);
                      play(!paid && rows.filter((r) => !r.paid).length === 1 ? "stamp" : "tick");
                      onPay(paid ? done.filter((p) => !sameTransfer(p, m)) : [...done, m]);
                    }}
                  />
                  <Avatar people={event.people} id={m.from} small />
                  <span className="tx cut">
                    {name(m.from)} → {name(m.to)}
                  </span>
                  <b className="num">{rupees(m.paise)}</b>
                </label>
              </li>
            ))}
          </ul>
          <div className="bill">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {bill && !broke && <img src={bill.url} alt="" />}
          </div>
          <button type="button" className="btn" onClick={() => void share()}>
            {t.vWhats}
          </button>
          <div className="two-up">
            {/* The phone apps cannot download, but their share menu can save the picture. */}
            {bill && !Capacitor.isNativePlatform() && (
              <a className="btn soft" href={bill.url} download={bill.file.name}>
                {t.vSave}
              </a>
            )}
            <button type="button" className="btn soft" onClick={() => void navigator.clipboard.writeText(text).then(() => setCopied(true), () => {})}>
              {copied ? t.vCopied : t.vCopy}
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
