"use client";

import { FONTS } from "@/components/shell/Shell";
import { Lines, useWords } from "./Landing";

const Steps = ({ of }: { of: string[] }) => (
  <ol>
    {of.map((s) => (
      <li key={s}>{s}</li>
    ))}
  </ol>
);

/** Where people get the apps. The files come from scripts/build-android.sh. */
export function Install() {
  const { t, l } = useWords();
  return (
    <div className={`rk ld ${FONTS}`} lang={t.html} data-voice="idle">
      <header className="top">
        <a className="lab" href="/">
          Rokda
        </a>
      </header>
      <main className="get">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-512.png" alt="" width={96} height={96} />
        <h1>
          <Lines text={l.appTitle} />
        </h1>
        <a className="btn" href="/download/rokda.apk" download>
          {l.apk}
        </a>
        <Steps of={l.steps} />
        <h2>{l.smsTitle}</h2>
        <p>{l.smsText}</p>
        <a className="go" href="/download/rokda-sms.apk" download>
          {l.smsApk}
        </a>
        <p>{l.smsFix}</p>
        <h2>{l.iosTitle}</h2>
        <Steps of={l.iosSteps} />
      </main>
    </div>
  );
}
