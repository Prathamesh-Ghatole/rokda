"use client";

import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { shareFile } from "@/lib/invite";
import { useRokda } from "@/lib/store";
import { balances, rupees, settle, settleUpText, type VasooliEvent } from "@/lib/vasooli";
import { useShell } from "../Shell";
import { CloseButton, Sheet } from "../Sheets";
import { drawBill } from "./bill";
import { useName } from "./People";

/** Who pays whom, as the same picture that gets shared. */
export function SettleSheet({ event, onClose }: { event: VasooliEvent; onClose: () => void }) {
  const { t } = useShell();
  const { state } = useRokda();
  const name = useName(event);
  const [bill, setBill] = useState<{ file: File; url: string } | null>(null);
  const [broke, setBroke] = useState(false);
  const [copied, setCopied] = useState(false);
  const text = settleUpText(event, state.appLang);

  // The picture is ready before anyone taps, because browsers only open the share menu straight from a tap.
  useEffect(() => {
    let url = "";
    let gone = false;
    drawBill(event, { total: t.vTotal, even: t.vEven, by: t.vBy, name }).then(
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
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };

  return (
    <Sheet label={t.vSettle} onClose={onClose}>
      {(close) => (
        <div className="ed">
          <div className="hd2 end">
            <CloseButton onClick={close} />
          </div>
          <div className="bill">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {bill && <img src={bill.url} alt="" />}
            <ul className={broke ? "" : "sr"}>
              {settle(balances(event)).map((m) => (
                <li key={m.from + m.to}>{t.vPays(name(m.from), name(m.to), rupees(m.paise))}</li>
              ))}
            </ul>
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
