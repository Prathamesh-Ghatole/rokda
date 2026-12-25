# Product

<!-- impeccable:product-schema 1 -->

## Platform

android + web (Next.js Web/PWA + Play-Store-compliant Android Kotlin companion; iOS and macOS explicitly dropped for v1)

## Users

- **Primary users:** Young Indian UPI users (college students and early-career adults in their 20s) on Android who make frequent micro-impulse payments on GPay, PhonePe, Swiggy, Zepto, or local tapri/kirana shops (`₹18` cigarette, `₹125` Monster can, midnight Swiggy) and want real behavioral friction that actually helps them save money.
- **Secondary evaluators:** Sarvam AI Year-End Hackathon 2026 judges evaluating the live web app, real Android companion architecture, compliance posture, and Indian-language utility.

## Product Purpose

Rokda (रोकड़ा) helps young Indians spend smarter and save more money (Sarvam AI Year-End Hackathon — Resolution 03: Save More Money) around one razor-sharp hero hook and three lightweight loops:
1. **#1 Hero Feature — Blazing-Fast Pre-Spend Roast Popup (`<50ms`, Zero Loader):** The instant you open GPay, PhonePe, Swiggy, or Zepto, an ultra-lightweight heads-up popup fires a fresh, non-repeating, age-calibrated Indian 1-liner from a pre-warmed `Sarvam 105B` cache — zero loading spinner, zero need to open the Rokda app.
2. **Zero-App-Open Post-Spend Popup + UPI-ID Habit Memory:** After a UPI debit notification, a lightweight quick-reply popup offers 1-tap habit chips (`Tapri`, `Monster`, `Food`, `2s Voice via Saaras v4`) that permanently map that UPI ID + amount (`raju.pan@okaxis + ₹18 = Cigarette`) and dismiss in <100ms.
3. **Automatic Viral Meme-to-Roast Engine:** Background pipeline ingests trending Indian meme templates & catchphrases (public Reddit/trend feeds), filters for brand-safety and maps each meme to a spending vice via `Sarvam Prism`, then uses `Sarvam 105B` to mint fresh, non-repeating 1-liner dialogs straight into the `<50ms` pre-warmed popup cache (e.g. *"Dekh raha hai Binod? ₹26-₹26 karke mahine ka ₹1,560 dhuein me uda diya."*).
4. **Rokda Wrapped (Weekly Bezatti / BKL Card):** A shareable, screenshot-ready Desi Bahi-Khata roast card (Spotify Wrapped style: ₹ saved by closing apps, top repeat leak, and a savage `Sarvam 105B` verdict) built for Instagram Stories, WhatsApp groups, and X.
5. **वसूली (Vasooli — Free Splitwise):** Unlimited group bill splitting with zero daily paywall plus 1-tap **WhatsApp Reminder** (`wa.me/?text=...`) that redirects straight to WhatsApp with the pre-filled message.

## Positioning

Unlike passive English expense trackers (CRED, Fold, Axio) that show rear-view pie charts after money is already gone, Rokda acts as a street-smart, culturally native Indian money guard that intervenes *before* impulse spends and permanently remembers your repeat UPI micro-habits — powered by three Sarvam AI APIs.

## Operating Context

- **Repository:** `https://github.com/Prathamesh-Ghatole/rokda` (Team: Pratham Solanki & Prathamesh Ghatole; public from Dec 25 for Sarvam AI Year-End Hackathon `Dec 25 – Dec 30, 2026`).
- **Architecture:**
  - **Next.js (Web/PWA + API Backend):** Deployed live on Vercel for instant zero-login judge access and shared backend APIs (`Sarvam Prism`, `Sarvam 105B`, `Saaras v4`, DPDP OTP scrubber, pre-warmed `<50ms` roast queue).
  - **Android Kotlin Companion:** Real `NotificationListenerService` (Play-Store-compliant, zero banned `READ_SMS`) + `UsageStatsManager` (GPay/PhonePe/Swiggy/Zepto app-open watcher) + on-device financial filter & OTP scrubber.
- **Core Navigation (3 Clean Bottom Tabs + User Profile):**
  1. `Home` — Weekly budget vs. verified spend, streak, PhonePe-style Big Square `Scan Bill`, voice shortcut, pending Vasooli, Sunday Wrapped.
  2. `BKL` (Bahi-Khata Ledger) — `Why am I broke?` 1-tap Sarvam 105B diagnosis, Repeat Spends, 2-second voice note, automated Recent Transactions (RBI mandatory bank email alerts + app notifications).
  3. `Vasooli` — Itemized receipt scanner, saved friends chips, collective-pressure WhatsApp Reminders with auto-friend invite links.
  4. `Profile` (top-right avatar) — Google Sign-In, App Language (10 Indian languages), Watched Apps, Rokda Bhai Accent, Profession, Spend Alerts.

## Capabilities and Constraints

- **Three required Sarvam APIs (30/30 leaderboard max):**
  1. `Saaras v4` (`POST /speech-to-text`, `mode: codemix`) for 2-second post-payment Hinglish/Hindi/Marathi voice confessions.
  2. `Sarvam Prism` (`POST /v2/systemone`, `model: sarvam-prism`) for 50ms calibrated repeat-vice & trigger classification (`cigarette_pan`, `late_night_food`, `quick_commerce`, `drinks_party`, `subscription_trap`, `essential_need`, roast intensity `1–5`).
  3. `Sarvam 105B` (`POST /v2/chat/completions`, `reasoning_effort: "none"`) for strictly non-repeating, age-calibrated, 9-accent Indian 1-liner roasts.
- **Compliance by design (see `COMPLIANCE.md`):**
  - Uses Android `NotificationListenerService` instead of Play-Store-banned `READ_SMS`.
  - Filters non-financial chats on-device and strips all 4–8 digit OTPs and 12–16 digit account numbers before any payload leaves the phone.
  - Zero raw audio persistence (in-memory `Saaras v4` transcription) + 1-tap `Wipe Bahi-Khata` DPDP erasure.
  - Gmail uses OAuth Testing mode (<100 users) for hackathon and private forwarding aliases (`<handle>@in.rokda.app`) at public scale to avoid CASA Tier 2 audit and personal-email access.
- **Secret hygiene:** `.env` holds the Sarvam API key (`Sarvam_key`) and must never be committed, printed, or exposed.
- **Open Ideation / v2 Backlog:**
  - **Animated Desi Gunda Mascot** (**Dhanraj** / **Chunnilal** / **Galla Prasad** / **Bachatlal** / **Munimji**): Parked for v2 iteration to keep v1 ultra-lightweight and blazing fast.

## Open Ideation / Next Backend Sprint (LOCKED NOTES)

1. **Auth & User Profile (Google Sign-In):**
   - Add Login with Google (captures Name, Email, Avatar, Handle) + optional 1-tap Guest preview for hackathon judges.
   - Move **Settings** inside the **User Profile** view (top-right Profile avatar replaces the Settings pill).
2. **Friends Graph & Viral Invite Loop for Vasooli:**
   - Users add friends inside Rokda so Vasooli splits let you pick saved friends in 1 tap.
   - If a friend is not on Rokda yet, sending a **WhatsApp Reminder** includes a personal invite link (`/join?ref=<sender>`). When the friend opens/installs and signs in, Rokda **automatically adds the sender as their friend** and attaches the split.
3. **Automated Recent Transactions (No Manual SMS Paste Box):**
   - Remove `"Paste Bank SMS or Receipt"` from `/bkl`. Replace with a clean **Recent Transactions** feed synced from the backend (auto-ingested via Android `NotificationListenerService` + Gmail receipt sync).
4. **Realistic Multi-App Pre-Spend Signals (No Unknown Amount Guessing):**
   - Pre-spend triggers do NOT assume an unknown rupee amount.
   - Use **2-signal context**: (a) App category (`UPI`: GPay/PhonePe/Paytm, `Food`: Swiggy/Zomato, `Quick-Commerce`: Zepto/Blinkit, `Shopping`: Amazon/Flipkart/Myntra) + (b) Behavioral signal (time of day, opens-today count, month-end window, and past BKL habits).
5. **Deep Content Engine + Automated Viral Meme Scraper (NON-NEGOTIABLE CORE MOAT):**
   - **Live Viral Meme Scraper (`/api/cron/scrape-memes`):** Pulls live trending Indian meme hooks daily from public JSON/RSS feeds (`r/indiamemes`, `r/desimemes`, `r/bollywoodmemes`, `r/IndiaSocial`, and Google Trends India RSS).
   - **Safety + App-Fit Gate (`Sarvam Prism`):** Automatically filters out politics, religion, NSFW, and slurs; maps every clean meme to `UPI`, `Food`, `Quick-Commerce`, or `Shopping`.
   - **Batch Roast Minting (`Sarvam 105B`):** Converts each viral meme into natural, non-repeating Indian 1-liners across all personalities and writes them straight into the `content_bank` DB table.
   - **Zero-Repeat + Taste Gate:** `seen_line_ids` per user in DB ensures no user ever sees the same roast twice; every line must pass a strict **6–10 word / ≤74 char** taste gate (one breath, zero corporate/preachy advice, zero broken Hinglish) before entering the bank.

## Brand Commitments

- **Name:** Rokda (`रोकड़ा · ROKDA`)
- **Visual Direction:** Crisp Pure White (`#FFFFFF` / `#F6F8F7`) + **RBI ₹500 Emerald Green (`#059669` / `#065F46`)** + Deep Emerald Ink (`#0F1F18`) + Sindoor Red (`#DC2626`) strictly for leaks/overdue Vasooli. Clean 1px hairline structure, minimum 12px type floor, tabular rupee numerals (`JetBrains Mono`), `Bricolage Grotesque` + `Plus Jakarta Sans`. Zero dark-mint crypto slop, zero beige/cream parchment slop.
- **Mascot Design (LOCKED — One Mascot All Along: `Rokda Bhai`):**
  - **Unified Brand Mascot — `Rokda Bhai`:** One unmistakable personality across the entire product (Onboarding, Pre-Spend Popups, BKL, Vasooli, Wrapped) — just like Duo for Duolingo.
  - **10 Regional Outfits & Accents:** Same **`Rokda Bhai`**, switching outfit and slang across 10 Indian vibes (`Mumbaiya`, `Gujarati`, `Bihari`, `Punjabi`, `Hyderabadi`, `Tamil`, `Bengali`, `Kannadiga`, `Malayali`, `Odia`).
  - **Animation Logic:** Studied from `@NOTYOURTYPE` — squishy round heads, huge oval eyes with tiny pinprick stress pupils, wavy clenched-teeth meltdown, stepped `steps(2)` boiling-line rage jitter, and 4 reactive states (`smug`, `suspicious`, `unhinged`, `proud`) + `swagat`.
  - **Zero-Lag Rule:** Pure inline modular SVG (`~4 KB`, `0ms` load) so the `<50ms` floating popup never shows a spinner.
- **Voice & Accents:** 9 authentic Indian accents (`Desi Storytime`, `Mumbai · Kya Bolti Public`, `Hyderabadi · Baigan`, `Bihari · Ka Ho Babua`, `Delhi · Kothi Bangle`, `Pune · Kay Re Bhau`, `Punjabi · Oye Paaji`, `Kolkata · Ki Dada`, `Bangalore · Ayyo Macha`), silent-first notifications only, strictly non-repeating.

## Product Principles

- **Real product, zero compliance shortcuts:** Every architectural decision must hold up to Google Play, DPDP Act, and judge scrutiny.
- **Intervene before the spend:** Catch impulse triggers early rather than only showing rear-view pie charts.
- **Near-zero friction:** Pre-warmed `<50ms` silent notifications, 1-tap habit chips, 2-second Hinglish voice confession, and zero-login live web testing for judges.
- **Never repeat a roast:** Track sent lines persistently so every nudge feels fresh and alive.
- **Raw Indian first:** Design, slang, ledger metaphors (`BKL · बही-खाता Ledger`, `वसूली`, `खर्चा रोक`), and humor built natively for India — never a reskinned Western SaaS app.
