"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getCopy } from "@/lib/copy";
import { useRokda } from "@/lib/store";
import type { VasooliPerson } from "@/lib/vasooli";
import { FONTS } from "../Shell";
import { Welcome } from "../Welcome";

type Invite = { title: string; by: string; people: VasooliPerson[]; mine?: string; signedIn: boolean };

/** Behind an event's invite link: sign in, say which person you are, and you are in it. */
export function JoinEvent({ by, token }: { by: string; token: string }) {
  const { state, hydrated } = useRokda();
  const t = getCopy(state.appLang);
  const router = useRouter();
  const [invite, setInvite] = useState<Invite | "dead" | "offline" | null>(null);
  const [fresh, setFresh] = useState(false);
  const [typed, setName] = useState<string | null>(null);
  const name = typed ?? state.userName.slice(0, 40);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    const res = await fetch(`/api/vasooli/join?e=${encodeURIComponent(token)}`).catch(() => null);
    const found = res?.ok ? ((await res.json()) as Invite) : res?.status === 404 ? "dead" : "offline";
    if (typeof found === "object" && found.mine) return router.replace(`/vasooli/${found.mine}`);
    setInvite(found);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => void load(), [token]);

  const join = async (as: { person: string } | { name: string }) => {
    setBusy(true);
    setError("");
    const res = await fetch("/api/vasooli/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ e: token, ...as }) }).catch(() => null);
    if (res?.ok) return router.replace(`/vasooli/${(await res.json()).id}`);
    setBusy(false);
    if (res?.status === 404) return setInvite("dead");
    setError(res?.status === 400 ? t.vTaken : t.offline);
    if (res?.status === 400) void load(); // the list has changed
  };

  if (!hydrated || !invite) return <div className="rk" />;
  if (typeof invite === "object" && !invite.signedIn) {
    return <Welcome invitedBy={by} event={{ line: t.vInvited(invite.by, invite.title), next: `/join?ref=${encodeURIComponent(by)}&e=${token}`, onJoined: () => void load() }} />;
  }
  return (
    <div className={`rk ${FONTS}`} lang={t.html} data-voice="idle">
      <main className="which">
        {typeof invite === "string" ? (
          <>
            <h1 className="hero small">{invite === "dead" ? t.vDead : t.offline}</h1>
            {invite === "dead" ? (
              <Link className="btn" href="/home">
                {t.nav[0]}
              </Link>
            ) : (
              <button type="button" className="btn" onClick={() => void load()}>
                {t.resend}
              </button>
            )}
          </>
        ) : (
          <>
            <p className="q">{t.vInvited(invite.by, invite.title)}</p>
            <h1 className="hero small">{invite.people.length ? t.vWhich1 : t.yourName}</h1>
            {invite.people.map((p) => (
              <button key={p.id} type="button" className="btn soft" disabled={busy} onClick={() => void join({ person: p.id })}>
                {p.name}
              </button>
            ))}
            {fresh || !invite.people.length ? (
              <form
                className="hd2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (name.trim()) void join({ name: name.trim() });
                }}
              >
                <input type="text" autoFocus={fresh} value={name} onChange={(e) => setName(e.target.value)} aria-label={t.yourName} placeholder={t.yourName} maxLength={40} autoComplete="given-name" />
                <button className="btn" disabled={busy || !name.trim()}>
                  {t.join}
                </button>
              </form>
            ) : (
              <button type="button" className="quiet-btn" disabled={busy} onClick={() => setFresh(true)}>
                {t.vNew1}
              </button>
            )}
            {error && <p className="err" role="alert">{error}</p>}
          </>
        )}
      </main>
    </div>
  );
}
