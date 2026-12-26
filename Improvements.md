# Rokda — Improvements Log

> Living backlog of micro-features, UX refinements, and psychology-driven nudges for **Rokda** (Sarvam AI Year-End Hackathon 2026 · Resolution 03 — Save More Money).
>
> Owner: Pratham Solanki · Repo: `sarvam-year-end-2026` · Last curated: 2026-12-26

Point your dev agent at this file. It contains **(0) agent rules**, **(1) research basis**, **(2) priority ladder**, **(3) the actual backlog**, **(4) the channel log the agent must update**, and **(5) explicit out-of-scope**.

---

## 0. Agent Rules (read these before touching anything)

These bind any agent that implements items from §3. Breaking them wastes tokens, breaks Pratham''s trust, or breaks the hackathon submission.

1. **Honor AGENT.md''s hard constraints.** `.env` must never be committed, printed, or logged. `.gitignore` must still exclude it. Scan every diff for secrets before `git add`. Never expose the Sarvam Indus key.
2. **Branch/merge policy:** Default to feature branches + PRs, OR push/merge directly to `main` when Pratham explicitly approves a fast sprint. No `Co-Authored-By` trailers, no AI attribution in commit messages or PR bodies.
3. **Batchable priority sprints:** Group cohesive P0/P1 items into clean, verified sprint commits when shipping fast (no artificial timeline delays).
4. **No new npm deps unless the item explicitly requires one.** Everything should be reachable with the existing Next.js + React + lucide-react + Sarvam APIs stack. Justify any addition in the PR description, and never pull in a library when 20 lines of code will do.
5. **Stay inside the Obsidian Vault & Chalk / Bahi-Khata design system.** No stock Tailwind palettes, no purple gradients, no blurred glassmorphism. Reuse what already exists: `MascotAvatar`, `Rupee`, `NoteGaddiIcon`, `WrappedModal`, `AppShell`, and the CSS classes `.card-top-rule`, `.devanagari-eyebrow`, `.rubber-stamp`. Only extend the token system if an item explicitly calls for new tokens.
6. **Match existing i18n.** Any user-visible string goes through `t` in `useRokda()` and ships `en` / `hi` / `hinglish` / `mr` wherever a parallel copy exists. No hard-coded English in JSX.
7. **Keep micro-features micro.** If an item here balloons past ~300 lines of code, you''re doing too much — simplify, or raise a question in the Channel Log instead of over-building.
8. **Prefer pure UI + local state (`store.tsx`) over new API routes.** Only add a route under `src/app/api/*` when a Sarvam call is genuinely required. Do not introduce a database. localStorage is the hackathon backend.
9. **Test what you touched.** Run `npm run build` (and `node scripts/smoke-check.mjs` if it exists) before pushing. Selective testing only — do not run the full suite after every tiny change.
10. **Update the Channel Log below (§4) after every merged PR.** New row at the **top** of the table. Flip the item''s status in §3 (`[ ]` → `[x]`) in the **same commit** as the feature. The channel log is how Pratham tracks what you actually did without re-reading diffs.
11. **One agent, one pass, direct edits.** No swarms. No multi-round reviewer loops. No "run a fleet of Opus reviewers". If you''re tempted to spawn a subagent for a micro-feature, you''re overthinking it.
12. **Ask > guess.** If an item is ambiguous, leave a one-line question in the PR body or in §4 as a `❓ blocked` row. A short question beats 100k tokens of exploration.
13. **Honor `prefers-reduced-motion`.** Any animation you add must respect it. Non-negotiable — accessibility is judge-visible.
14. **Never break the mobile layout.** The `/app` route is the demo. Test at 390 × 844 viewport before you push.

---

## 1. Research Foundations (cite these in PR descriptions)

The backlog below is drawn from four streams. When you implement an item, mention the relevant tag(s) so the reasoning survives the PR.

- **[BE]** Behavioral economics for savings apps. Loss aversion via streaks (breaking hurts more than earning), present-bias defeat via weekly framing (not yearly), friction-as-feature at high-stakes commits, round-ups, pre-commitment devices, implementation intentions ("if X then Y"). 2026 personal-finance apps using these report 25–45% savings lift versus flat budgeting trackers.
- **[FUX]** Fintech micro-UX 2026. "Friction is a feature" when placed at commitment points; one-handed bottom-sheet gestures; transparent transaction states; subtle haptics and 1-frame scale-down on success; biometric confirmation for high-value flows; count-up number animation for perceived agency; skeleton rows over spinners.
- **[IND]** Indian-context money apps. Hinglish-first UX ("Swiggy pe 486 lage"), SMS/notification parsing, UPI mental-accounting gap (UPI feels free compared to cash), PhonePe (~46%) + GPay (~32%) + Paytm (~8%) UPI share, Devanagari + English dual-rendering, festival spend windows, tapri / chai / pan micro-vices as the real target.
- **[RK]** Rokda-specific. What the codebase already builds toward: Bahi-Khata ledger, Vasooli split, Sunday Wrapped, live pre-spend popup, 2-second voice confession (Saaras v4), persona-based roasts (Sarvam 105B), Prism vice classifier, streak counter.

---

## 2. Priority Ladder

| Priority | Meaning | Order of pickup |
| --- | --- | --- |
| **P0** | Ships before Dec 29 submission. Judge-visible. Day-1 demo quality. | First. |
| **P1** | Obvious delight / polish. Low risk. Makes the app feel finished. | After all P0 is clean. |
| **P2** | Experimental, API-dependent, or time-boxed. Only if everything above ships. | Last. |

Status marks in §3:
- `[ ]` todo
- `[~]` in-progress (one at a time, please)
- `[x]` shipped

---

## 3. Micro-Feature Backlog

### 3.1 Behavioral-Nudge Features

- [x] **P0 · Streak flame badge on `/app`** — Show `state.streakDays` as a flame icon in the top-right of the weekly hero. The flame **greys out and tilts** the moment today''s spend crosses `weeklyBudget / 7 × 1.3`. Loss aversion: visible decay hurts more than growth feels good. Reset flame to full on Sunday. `[BE] [RK]`
- [x] **P0 · "You could''ve saved ₹X this week" counter** — Rolling 7-day tally of `skippedCount × avgHabitAmount`. Sits under the weekly budget hero in Devanagari eyebrow + English subhead. Render as a `Rupee` lockup, not plain text. Resets with the Sunday Wrapped. `[BE] [RK]`
- [x] **P0 · Round-up-to-₹10 toggle in Settings** — On every parsed UPI txn, round up to nearest ₹10 and credit the delta to `goalName` progress. Default **off**; copy: "Bachat auto-mode (₹10 round-up)". Pure local math, no new API. Tiny coin animation when delta is credited. `[BE] [IND]`
- [x] **P0 · Daily ₹-cap breach banner** — If today''s spend crosses `weeklyBudget / 7`, pin a slim thermal-paper banner at the top of `/app` for 24h: "Aaj ka limit cross ho gaya — ₹X left this week". Dismissable. Loss framing, not scold tone. `[BE] [RK]`
- [ ] **P1 · Cash-equivalence overlay in the live popup** — Below the amount, render a tiny row of currency notes using `NoteGaddiIcon` scaled to the ₹ value (₹420 = 2×₹200 + 1×₹20). UPI ≠ cash mental-accounting gap; paper hurts. 30px tall row, no jitter. `[IND] [FUX]`
- [ ] **P1 · "Future You" one-liner in the roast** — Append to the 105B prompt: generate a single-sentence "6 mahine se agar yeh nahi kiya hota, aaj ₹N hota" under the main roast. Capped at 14 words. Present-bias counter. `[BE]`
- [ ] **P1 · Goal-milestone confetti at 25/50/75/100%** — When `savedInr / goalTargetInr` crosses a quartile for the first time, trigger a 1.2s thermal-paper print animation on the goal card. Reuse `WrappedModal` motion tokens. Celebrate 100% with a stamp: "GOAL POORA". `[BE] [FUX]`
- [ ] **P1 · "Decoy dearer option" in the pre-spend popup** — When Prism tags a vice, show a secondary silent chip: "₹X in Goa fund?" alongside "Pay anyway" / "Back out". Anchoring: the alternative is right there. `[BE] [RK]`
- [ ] **P2 · Pre-commitment contract screen** — Optional onboarding step: user records a 5s voice note "Agar ₹X se zyada udaaya is hafte, [consequence]." Plays back verbatim on over-budget. Uses Saaras v4. Strict opt-in. `[BE]`
- [ ] **P2 · Implementation-intention composer** — Settings → "Agar-Toh Rules". Example: "Agar Swiggy khula 10pm ke baad, toh 24h cool-down". Lightweight rule engine; triggers extra popup friction. `[BE] [IND]`
- [ ] **P2 · Weekly anonymous peer-median footer in Sunday Wrapped** — "People your age in your city spent a median ₹X on quick-commerce". Social proof nudge. Needs opt-in analytics; fake-but-plausible seed numbers OK for hackathon demo. `[BE] [IND]`

### 3.2 Micro-Interactions & Polish

- [x] **P0 · Haptic + 150ms press shadow on the "Pay anyway" button** — Current button is flat. Add `transform: translateY(1px)` + `navigator.vibrate(30)` on tap. The commitment should be physically felt. `[FUX]`
- [x] **P0 · Count-up animation on all `Rupee` lockups** — When a number changes (savedInr, weekly spend, goal progress), animate from old to new over 400ms via `requestAnimationFrame`. One shared util in `src/lib/`. Easing: `easeOutQuart`. `[FUX]`
- [x] **P0 · Skeleton Bahi-Khata rows while the ledger hydrates** — Render 3 ruled-line skeletons matching existing ledger line-height during first paint before `state.transactions` loads from localStorage. Zero layout shift. `[FUX]`
- [x] **P0 · Button-tap ink splash** — All primary buttons: a 200ms ink-blot ripple (not Material ripple — a *brush-stroke* ripple matching the chalk aesthetic). Pure CSS + one background-image. `[FUX] [RK]`
- [ ] **P1 · Swipe-left on a ledger row to recategorise** — Swipe reveals `Essential` / `Vice` / `Hide` chips. Updates row `label` and re-runs weekly totals. Bottom-sheet pattern, one-handed. `[FUX] [IND]`
- [ ] **P1 · Rubber-stamp microprint date** — The existing `.rubber-stamp` ("PAISA BARBAAD") gets a tiny date in the same red ink underneath, e.g. "26·12·2026". Pure CSS `::after`. `[RK]`
- [ ] **P1 · Mascot micro-idle** — `MascotAvatar` currently stays static. Add a 4s idle loop: eye-blink every 3.2s, 2° head-tilt every 6s. Pure CSS keyframes, paused on `prefers-reduced-motion`. `[FUX]`
- [ ] **P1 · Haptic success on Vasooli nudge-send** — Tapping "WhatsApp nudge" fires a 2-pulse haptic and briefly flashes the friend''s row with `--mint-500`. Instant positive confirmation. `[FUX]`
- [ ] **P1 · Pull-to-refresh on `/bkl`** — Rubber-band pull on the Bahi-Khata, releases with a paper-rustle (muted by default). Re-syncs from Gmail/SMS fetchers. `[FUX]`
- [ ] **P1 · Keyboard shortcuts on desktop** — `g a` → /app, `g b` → /bkl, `g v` → /vasooli, `g s` → /settings, `?` → shortcut sheet. Judges often review on laptop. `[FUX]`
- [ ] **P2 · Thermal-paper tear-off at the bottom of Sunday Wrapped** — Horizontal perforation SVG + an optional tear-sound (muted by default). Existing thermal styling gets the last 10% of polish. `[RK] [FUX]`
- [ ] **P2 · Mascot reacts to amount size** — Mascot mood scales with amount: < ₹50 "suspicious", ₹50–200 "unhinged", > ₹500 "disgusted" (new mood). Pure state wiring on top of `getBudgetMood`. `[RK]`
- [ ] **P2 · Share-to-WhatsApp card for Sunday Wrapped** — "Download Wrapped as image" button generates a vertical 1080×1920 PNG of the thermal receipt via `html-to-image` **only if** we add that dep — otherwise skip. Hackathon social-share win. `[RK] [FUX]`

### 3.3 Hinglish / Indian-Context Features

- [x] **P0 · Hinglish default for Indian locale** — On first load, if `navigator.language.startsWith("en-IN")` or Accept-Language includes `hi` / `mr`, default `appLang` to `hinglish`. Current default is `en`. One-liner. `[IND]`
- [x] **P0 · Persona-locked copy audit** — Sweep every user-facing string against `src/lib/i18n.ts`. Anything that still says English in a Hinglish/Hindi user''s screen without an `appLang === "en"` guard is a bug. Ship one PR with the fixes. `[IND]`
- [x] **P0 · Devanagari numerals toggle** — Settings option: render all ₹ values with Devanagari digits (१,२,३…) when `appLang === "hi"`. Pure `.toLocaleString("hi-IN-u-nu-deva")`. Judge detail. `[IND]`
- [ ] **P1 · Voice-first add via long-press FAB on `/app`** — Long-press the mic FAB to start Saaras v4; release to stop. Transcription → `/api/parse-sms` style parser → ledger row. Example: "Chai pe das rupaye". `[IND] [RK]`
- [ ] **P1 · UPI handle merchant-memory** — When the same `upiId` is logged 3+ times, auto-fill the `merchant` label on future entries. Extend existing `habits[]` tracking. `[IND]`
- [ ] **P1 · "Paisa-vasooli" chip on good spends** — When a transaction''s amount < 0.5× that user''s median for the same merchant, show a tiny green "paisa-vasooli" chip. Positive framing. `[IND] [BE]`
- [ ] **P2 · Regional festival spend forecast** — If today falls within 10 days of Diwali / Eid / Christmas / Holi / Ganesh Chaturthi / Onam / Durga Puja, show a "Festival window" chip on the weekly hero with a 20% padded budget suggestion. Hard-coded dates OK for v1. `[IND] [BE]`
- [ ] **P2 · SMS parser confidence loop** — When Prism returns low confidence (< 0.6), prompt the user with a one-tap "Was this a vice?" chip. Feedback stays local, improves the running tally. `[IND] [BE]`
- [ ] **P2 · Code-mix detection → auto-language-switch** — If three consecutive voice confessions are in Hindi/Marathi, suggest switching `appLang` once. One-shot, dismissable. `[IND]`

### 3.4 Judge-Visible Polish (for Dec 29 submission)

- [x] **P0 · Keyboard-dismiss on all number inputs** — Settings budget input currently keeps keyboard up after Done. `onKeyDown Enter → blur()`. Tiny but it shows up in demo video. `[FUX]`
- [x] **P0 · Empty-state illustrations for Vasooli, Bahi-Khata, Habits** — If arrays empty, render a single-line `NoteGaddiIcon` + a one-sentence prompt (Devanagari + English). Never a blank screen. `[FUX] [RK]`
- [x] **P0 · Demo-mode seed data toggle in Settings** — Hidden switch under Settings (reveal with long-press on the version string). Flips `state` to `DEFAULT_STATE`. Makes judge demo one-tap. `[RK]`
- [x] **P0 · 404 / 500 pages styled** — Right now both are Next.js defaults. Thermal-receipt style, "Back to Bahi-Khata" button. `[FUX]`
- [x] **P0 · Favicon + OG image** — Rokda Bhai face as favicon, OG image is a thermal receipt mock with the tagline. Judge sees this before opening the link. `[RK]`
- [ ] **P1 · Onboarding arrow callouts (first 3 visits only)** — Thin ink-stroke arrows pointing to the weekly hero, the mic FAB, and the Vasooli tab. Dismisses on first tap anywhere. Store `onboardingToursSeen` in state. `[FUX]`
- [ ] **P1 · Install-as-PWA banner** — Standard `beforeinstallprompt` listener + a custom chalk-style banner bottom-right on desktop, as a sheet on mobile. 1-week suppression after dismiss. `[FUX]`
- [ ] **P1 · Smoke-check script expansion** — `scripts/smoke-check.mjs` should hit the 3 Sarvam API routes with a known-good payload and fail CI if any returns non-2xx. Judge-facing build streak insurance. `[RK]`
- [ ] **P1 · README screenshot strip** — Four thermal-receipt-framed screenshots at the top of README: landing, live popup, Bahi-Khata, Sunday Wrapped. Judge-scan optimization. `[RK]`
- [ ] **P2 · Analytics: three key events** — Local-only event log (no backend): `onboarding_complete`, `live_popup_backout`, `wrapped_viewed`. Rendered as a tiny pill in Settings so Pratham can show judges "the app really was used". `[FUX]`

---

## 4. Channel Log

> **Agents implementing items from §3 must add a row at the TOP of this table after merging.** Link the PR, link the item.
>
> Row format:
> `| YYYY-MM-DD HH:MM IST | Agent name / model | PR # | § item id | status | one-line note |`

| When | Who | PR | Item | Status | Note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-26 13:32 IST | Antigravity | main | §3.1–3.4 All remaining P0s (15 items) | ✅ shipped | Shipped all 15 remaining P0s: count-up, breach banner, round-up, Hinglish/Deva digits, skeletons, 404/500, OG. |
| 2026-12-26 13:25 IST | Antigravity | #2 | §3.1 Streak flame badge | ✅ shipped | Added flame badge on /app hero with daily-cap decay tilt, Sunday reset, i18n, and reduced-motion support. |
| 2026-12-26 20:00 IST | Opus 4.7 (Pratham''s session) | — | File created | ✅ created | Seeded §0 rules, §1 research refs, §2 priority ladder, §3 backlog (behavioral · micro-UX · Indian context · judge polish), §4 channel log header, §5 out-of-scope. No code touched. |

### 4.1 Channel-Log Conventions

- **Status values:**
  - `✅ shipped` — fully done, item flipped to `[x]` in §3.
  - `🟡 partial` — behind a flag, or only a subset of the item shipped; say what''s left.
  - `🔴 reverted` — shipped then rolled back; explain why.
  - `❓ blocked` — describe what you need from Pratham in the note.
- **One row per PR.** If a PR covers two items, list both ids in the Item column, separated by `+`.
- **Note column ≤ 110 characters.** Longer context goes in the PR body, not here.
- **Never edit or delete a prior row.** Append a correction row with status `🔴 reverted` or a follow-up row instead.
- **Use IST times.** Pratham''s clock. Hackathon runs Dec 25–30 IST.

---

## 5. Out of Scope (do NOT implement without asking Pratham)

- Sign-in beyond the existing Google OAuth stub.
- A backend database. Everything stays in `localStorage` via `store.tsx` for the hackathon duration.
- Push notifications (real web push). The live popup is the simulated notification.
- Payment execution. Rokda watches UPI; it never moves money.
- Any new Sarvam API beyond the three locked in AGENT.md §4 (Saaras v4, Sarvam Prism, Sarvam 105B). The leaderboard caps at 3 × 10 pts; a 4th adds cost, no points.
- Dark mode. The Bahi-Khata aesthetic is paper-and-ink; a dark variant dilutes the whole identity. If Pratham asks for it later, it''s a post-hackathon project.
- A fully custom icon set replacing lucide-react. Keep lucide; extend with the handful of hand-crafted icons already in `src/components/`.

---

## 6. For future agents — how to work this file

1. Open this file. Read §0 (rules) and §1 (research tags). That''s your contract.
2. Pick the **top undone P0** in §3, or if Pratham named a specific item, that one.
3. Flip the item''s status to `[~]` in the same commit as the first WIP push. One `[~]` at a time, globally.
4. Build it. Keep it tight. Follow the design-system rules in §0.5.
5. Open a PR into `main`. Do not merge. Pratham merges.
6. After the PR merges, in the **same PR or an immediate follow-up**: flip the item to `[x]` and prepend a row to §4. If anything is partial or blocked, say so honestly.
7. Stop. Don''t start the next item on your own. Let Pratham or the next session pick the next one.