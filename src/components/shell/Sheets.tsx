"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getCopy, LANGS, METHODS, tagIndex } from "@/lib/copy";
import { PRIMARY_TAGS, type Mark, type PaymentMethod, type PrimaryTag } from "@/lib/expense";
import { guessTag, monthKey } from "@/lib/ledger-view";
import { play } from "@/lib/sounds";
import { useRokda, type RecentTransaction } from "@/lib/store";
import { eventOf, justMe, loadEvents, useEvents } from "./vasooli/events";
import { Chevron, Cross, Icon, TagIcon } from "./art";
import { BigLine, Shape } from "./Line";
import { useShell } from "./Shell";

export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: (close: () => void) => React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const opened = useRef(0);
  useEffect(() => {
    opened.current = performance.now();
    if (!ref.current!.open) ref.current!.showModal();
    ref.current!.querySelector<HTMLElement>("[data-first]")?.focus();
    // Back closes the sheet, not the page under it. The timer skips React's development double-mount.
    const id = Math.random();
    const mine = () => history.state?.sheet === id;
    let added = false;
    const timer = window.setTimeout(() => {
      history.pushState({ ...history.state, sheet: id }, "");
      added = true;
    });
    const onPop = () => added && !mine() && (added = false, ref.current?.close());
    window.addEventListener("popstate", onPop);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("popstate", onPop);
      if (added && mine()) history.back();
    };
  }, []);
  const close = () => ref.current?.close(); // also gives focus back to whatever opened the sheet
  // The second tap of a double tap lands outside the new sheet, and must not close it.
  return (
    <dialog ref={ref} aria-label={label} onClose={onClose} onClick={(e) => e.target === ref.current && e.timeStamp - opened.current > 500 && close()}>
      {children(close)}
    </dialog>
  );
}

/** Resolves once a closed sheet has taken its history entry back. Wait for it before navigating or opening another sheet. */
export const sheetGone = () =>
  new Promise<void>((done) => {
    window.addEventListener("popstate", () => setTimeout(done), { once: true });
    window.setTimeout(done, 500);
  });

export const CloseButton = ({ onClick }: { onClick: () => void }) => {
  const { t } = useShell();
  return (
    <button type="button" className="sq x" onClick={onClick} aria-label={t.close}>
      <Cross />
    </button>
  );
};

/** Asks once more before doing something that cannot be taken back. */
export function SureButton({ label, sure, onSure }: { label: string; sure: string; onSure: () => void }) {
  const [asked, setAsked] = useState(false);
  const at = useRef(0);
  // iPhones don't focus a tapped button, so there is no blur to take the question back.
  useEffect(() => {
    if (!asked) return;
    const id = window.setTimeout(() => setAsked(false), 6000);
    return () => window.clearTimeout(id);
  }, [asked]);
  return (
    <button
      type="button"
      className={`btn ${asked ? "" : "soft"}`}
      aria-live="polite"
      style={{ whiteSpace: "normal", lineHeight: 1.2 }} // the question can be longer than a small phone is wide
      onKeyDown={(e) => e.repeat && e.preventDefault()} // nor is a held key
      onClick={(e) => {
        if (!asked) {
          at.current = e.timeStamp;
          setAsked(true);
        } else if (e.timeStamp - at.current > 600) onSure(); // a double tap is not an answer
      }}
      onBlur={() => setAsked(false)}
    >
      {asked ? sure : label}
    </button>
  );
}

export function LanguageSheet({ onClose }: { onClose: () => void }) {
  const { t, kick } = useShell();
  const { state, setAppLang } = useRokda();
  return (
    <Sheet label={t.lang} onClose={onClose}>
      {(close) => (
        <div className="ed">
          <div className="hd2 end">
            <CloseButton onClick={close} />
          </div>
          <div className="g3">
            {LANGS.map((l) => (
              <button
                key={l.code}
                type="button"
                className="chip"
                lang={l.lang}
                aria-pressed={getCopy(l.code) === getCopy(state.appLang)}
                onClick={() => {
                  setAppLang(l.code);
                  kick(0.3, 5);
                  close();
                }}
              >
                {l.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </Sheet>
  );
}

/** The two ways to judge an expense. Tapping the chosen one again clears it. */
export function MarkPair({ mark, onPick }: { mark?: Mark; onPick: (mark?: Mark) => void }) {
  const { t } = useShell();
  return (
    <div className="pair">
      {(["vasool", "barbaad"] as const).map((k) => (
        <button key={k} type="button" className={k} aria-pressed={mark === k} onClick={() => onPick(mark === k ? undefined : k)}>
          <Shape cut={k} />
          {t[k]}
        </button>
      ))}
    </div>
  );
}

const MAX_TAGS = 6;
const localTime = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

/** Every field of one expense. Only the name, amount and mark show at first. */
export function ExpenseSheet({ tx, onClose }: { tx?: RecentTransaction; onClose: () => void }) {
  const { t, say, kick, tell } = useShell();
  const { state, updateTransaction, deleteTransaction, restoreTransaction } = useRokda();
  const events = useEvents();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => void (events || loadEvents(state.userEmail).catch(() => {})), []);
  const router = useRouter();
  const [item, setItem] = useState(tx?.label ?? "");
  const [amount, setAmount] = useState(tx?.amountInr ? String(tx.amountInr) : "");
  const [store, setStore] = useState(tx?.storeName ?? "");
  const [method, setMethod] = useState<PaymentMethod | undefined>(tx?.paymentMethod);
  const [picked, setTag] = useState<PrimaryTag | undefined>(tx && PRIMARY_TAGS[tagIndex(tx.primaryTag)]);
  const tag = picked ?? guessTag(item); // a new expense follows its name until the user picks a tag
  const [extra, setExtra] = useState(tx?.secondaryTags ?? []);
  const [draftTag, setDraftTag] = useState("");
  const [mark, setMark] = useState(tx?.mark);
  const [when, setWhen] = useState(() => localTime(tx ? new Date(tx.createdAt) : new Date()));
  const [chosen, setChosen] = useState<string | null>(); // undefined until touched
  const eventId = chosen === undefined ? (tx && eventOf(tx, events)?.id) : chosen;
  const event = events?.find((e) => e.id === eventId);
  const split = !!tx && !!event?.expenses.some((x) => x.id === `l_${tx.id}`);
  const [openTags, setOpenTags] = useState(false);
  const [more, setMore] = useState(false);
  const [error, setError] = useState("");
  const itemRef = useRef<HTMLInputElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const spend = (tx?.kind ?? "expense") === "expense";

  const withDraftTag = () => {
    const v = draftTag.trim();
    return v && extra.length < MAX_TAGS && !extra.some((s) => s.toLowerCase() === v.toLowerCase()) ? [...extra, v] : extra;
  };
  const addTag = () => {
    setExtra(withDraftTag());
    setDraftTag("");
  };

  const quiet = tx
    ? [
        store,
        event?.title,
        method && t.pay[METHODS.indexOf(method)],
        new Date(tx.createdAt).toLocaleTimeString(`${t.loc}-u-nu-latn`, { hour: "numeric", minute: "2-digit" }),
        ...extra,
      ].filter(Boolean).join(", ")
    : t.more;

  const save = (close: () => void) => {
    const label = item.trim();
    const raw = amount.replace(/[₹,\s]/g, "");
    // "samosa 60 and auto 120" has its amounts in the words, so Bhai reads it like something said.
    if (!tx && !raw && /\p{Nd}/u.test(label)) {
      close();
      return tell(label);
    }
    const value = /^\d+(\.\d{1,2})?$/.test(raw) ? Number(raw) : 0;
    if (!label) {
      setError(t.needItem);
      return itemRef.current?.focus();
    }
    if (!(value > 0 && value <= 1e7)) {
      setError(Number(raw) > 1e7 ? t.tooBig : t.needAmt);
      return amountRef.current?.focus();
    }
    const moved = when && !(tx && when === localTime(new Date(tx.createdAt)));
    const fields = {
      createdAt: moved ? new Date(when).toISOString() : (tx?.createdAt ?? new Date().toISOString()),
      label,
      amountInr: value,
      storeName: store.trim() || undefined,
      merchant: store.trim() || label,
      paymentMethod: method,
      primaryTag: tag,
      secondaryTags: withDraftTag(),
      mark,
      eventId: chosen === undefined ? tx?.eventId : (chosen ?? undefined),
      status: "confirmed" as const,
      question: undefined,
    };
    close();
    kick(mark === "barbaad" ? -0.9 : 0.25, mark === "barbaad" ? 16 : -10);
    if (tx) {
      updateTransaction(tx.id, fields);
      return say(t.saved, mark === "barbaad" && tx.mark !== "barbaad" ? "peer" : "happy", () => {
        // Lists every changed field, so ones that were empty before become empty again.
        updateTransaction(tx.id, Object.fromEntries(Object.keys(fields).map((k) => [k, tx[k as keyof typeof tx]])));
        say(t.undone);
      });
    }
    play("added");
    const id = `tx_${crypto.randomUUID()}`;
    restoreTransaction({ id, upiId: "", source: "manual", kind: "expense", ...fields });
    const past = monthKey(fields.createdAt) !== monthKey(new Date());
    say(past ? t.inMonth(new Date(fields.createdAt).toLocaleDateString(t.loc, { month: "long" })) : t.added, "happy", () => {
      deleteTransaction(id);
      say(t.undone);
    });
  };

  return (
    <Sheet label={tx ? t.ed : t.nw} onClose={onClose}>
      {(close) => (
        <form
          className="ed"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            save(close);
          }}
        >
          <div className="hd2">
            <button type="button" className="sq tint" aria-expanded={openTags} aria-label={`${t.tag}: ${t.tags[tagIndex(tag)]}`} onClick={() => setOpenTags(!openTags)}>
              <TagIcon tag={tag} />
            </button>
            <input ref={itemRef} type="text" value={item} onChange={(e) => setItem(e.target.value)} aria-label={t.item} placeholder={t.item} maxLength={tx ? 80 : 300} autoComplete="off" data-first={tx ? undefined : ""} />
            <CloseButton onClick={close} />
          </div>
          {openTags && (
            <div className="g4" role="group" aria-label={t.tag}>
              {PRIMARY_TAGS.map((k, i) => (
                <button key={k} type="button" className="tg" aria-pressed={tag === k} onClick={() => setTag(k)}>
                  <TagIcon tag={k} />
                  {t.tags[i]}
                </button>
              ))}
            </div>
          )}

          <div className={`money big num ${mark === "barbaad" ? "waste" : ""}`}>
            <span aria-hidden="true">₹</span>
            <input
              ref={amountRef}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              style={{ width: `${Math.max(1, amount.length * 0.52 + 0.12)}em` }}
              aria-label={t.amount}
              inputMode="decimal"
              placeholder="0"
              maxLength={12}
              autoComplete="off"
            />
            {spend && <BigLine cut={mark ?? "none"} />}
          </div>
          {error && (
            <p className="err" role="alert">
              {error}
            </p>
          )}
          {spend && <MarkPair mark={mark} onPick={setMark} />}

          <div>
            <button type="button" className="more" aria-expanded={more} aria-label={`${t.more}: ${quiet}`} onClick={() => setMore(!more)}>
              <span className="cut">{quiet}</span>
              <Chevron />
            </button>
            {more && (
              <div className="deep">
                <input type="text" value={store} onChange={(e) => setStore(e.target.value)} aria-label={t.store} placeholder={t.store} maxLength={60} autoComplete="off" />
                <input type="datetime-local" value={when} max={localTime(new Date())} onChange={(e) => setWhen(e.target.value)} aria-label={t.when} />
                <div className="wrap">
                  {METHODS.map((k, i) => (
                    <button key={k} type="button" className="chip" aria-pressed={method === k} onClick={() => setMethod(method === k ? undefined : k)}>
                      {t.pay[i]}
                    </button>
                  ))}
                </div>
                <div className="wrap">
                  {extra.map((s) => (
                    <button key={s} type="button" className="chip" aria-label={`${s} ×`} onClick={() => setExtra(extra.filter((x) => x !== s))}>
                      {s}
                      <Cross />
                    </button>
                  ))}
                </div>
                {events && events.length > 0 && (
                  <div>
                    <p className="q">{t.evPick}</p>
                    <div className="wrap">
                      {/* Once it is split there, it is taken out in the event itself. */}
                      {(split ? [event!] : events.slice(0, 8)).map((e) => (
                        <button key={e.id} type="button" className="chip" aria-pressed={e.id === eventId} disabled={split} onClick={() => setChosen(e.id === eventId ? null : e.id)}>
                          {e.title}
                        </button>
                      ))}
                    </div>
                    {event && !split && !justMe(event) && <p className="q">{t.evNoSplit}</p>}
                  </div>
                )}
                {tx && (tx.payee || tx.upiId || tx.refId) && (
                  <dl className="facts">
                    {(tx.upiId || tx.payee) && (
                      <div>
                        <dt>{t.paidTo}</dt>
                        <dd>{tx.upiId || tx.payee}</dd>
                      </div>
                    )}
                    {tx.refId && tx.refType && (
                      <div>
                        <dt>{t.refs[tx.refType]}</dt>
                        <dd className="num">{tx.refId}</dd>
                      </div>
                    )}
                  </dl>
                )}
                {extra.length < MAX_TAGS && (
                  <div className="hd2">
                    <input
                      type="text"
                      value={draftTag}
                      onChange={(e) => setDraftTag(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key !== "Enter") return;
                        e.preventDefault();
                        addTag();
                      }}
                      aria-label={t.addsec}
                      placeholder={t.addsec}
                      maxLength={24}
                      autoComplete="off"
                    />
                    <button type="button" className="sq tint" onClick={addTag} aria-label={t.add}>
                      +
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {tx && spend && !split && tx.amountInr > 0 && (
            <button
              type="button"
              className="more"
              onClick={() => {
                close();
                void sheetGone().then(() => router.push(`/vasooli?split=${encodeURIComponent(tx.id)}`));
              }}
            >
              {t.vBaato}
              <Icon name="people" />
            </button>
          )}
          <div className="ft">
            {tx && (
              <button
                type="button"
                className="sq"
                aria-label={t.del}
                onClick={() => {
                  close();
                  deleteTransaction(tx.id);
                  kick(-0.5, -8);
                  say(t.deleted, "cool", () => {
                    restoreTransaction(tx);
                    say(t.undone);
                  });
                }}
              >
                <Icon name="bin" />
              </button>
            )}
            <button className="btn">{t.ok}</button>
          </div>
        </form>
      )}
    </Sheet>
  );
}
