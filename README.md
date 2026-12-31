# Rokda

**Sarvam AI Year-End Hackathon 2026 | Resolution 03: Save More Money**

**Live App:** https://rokda-preview.vercel.app

Pause before you tap Pay. Open GPay, Swiggy, Zepto, or Amazon and **Rokda Bhai** pops up before the PIN screen with a sharp, non-repeating one-liner (spoken aloud via **Bulbul v3**) across **10 Indian languages** (Hindi, Marathi, Gujarati, Bengali, Punjabi, Tamil, Telugu, Kannada, Malayalam, Odia). Track repeat micro-leaks in your **Bahi-Khata Ledger (BKL)** and split group bills free with WhatsApp reminders.

## Why Now: The RBI <= ₹500 SMS Cliff
Banks stopped sending SMS alerts for UPI transactions under ₹500. Legacy SMS-only expense trackers are now blind to ₹18 tapri trips, ₹125 snacks, and ₹420 food orders. Rokda tracks every ₹1+ spend via mandatory bank email alerts, UPI app notifications, and 2-second voice notes.

## Sarvam AI Stack (6 Live Products)
1. **Sarvam 105B (`POST /v2/chat/completions`, `reasoning_effort: "none"`):** Generates non-repeating, taste-gated (`<= 74 chars`) Indian one-liners across 10 regional accents, powers the 1-tap **"Why am I broke?"** ledger diagnosis (`/api/why-broke`), and parses pasted bills.
2. **Sarvam Prism (`POST /v2/systemone`, `sarvam-prism`):** 50ms calibrated System-1 vice classifier and brand-safety gate for our live viral Indian meme scraper (`/api/cron/scrape-memes`).
3. **Bulbul v3 (`POST /text-to-speech`, `bulbul:v3`):** Speaks Rokda Bhai's popup roasts aloud in the user's regional Indian language (`/api/tts`) with an inline **Voice ON / Muted** toggle right inside the popup and Settings.
4. **Saaras (`POST /speech-to-text`, `mode: "codemix"`):** 2-second Hinglish/regional voice expense logging (`/api/voice`) processed in memory with zero raw audio retention.
5. **Document AI (`POST /doc-ai/v1/job/extract`):** Extracts merchant name, line items, and totals from uploaded receipt photos and PDFs in **Vasooli** (`/api/scan-bill`).
6. **Mayura (`POST /translate`, `mayura:v1`):** Colloquial translation across all 10 supported Indian languages (`hi-IN`, `mr-IN`, `gu-IN`, `bn-IN`, `pa-IN`, `ta-IN`, `te-IN`, `kn-IN`, `ml-IN`, `od-IN`).

## Shipped Features
- **Pre-Spend Intervention + Bulbul Voice Toggle (`/app`):** Non-repeating IST-clock-aware popups for GPay, Swiggy, Zepto, and Amazon with spoken **Bulbul v3** roasts (1-tap mute/unmute), rolling weekly budget, and **Sunday Wrapped** WhatsApp card.
- **Bahi-Khata Ledger (`/bkl`):** Repeat UPI-ID habit memory, 1-tap **"Why am I broke?"** (`Sarvam 105B`), 2-second voice logging (`Saaras`), and automated recent transactions feed.
- **Vasooli (`/vasooli`):** Free group bill splitting with **Document AI** photo/PDF receipt scanning, saved friends graph, and collective-pressure WhatsApp reminders with auto-friend invite links (`/join?ref=`).
- **Google OAuth 2.0 & 10-Language Settings (`/settings`):** Real Google Sign-In (`/api/auth/google`), HTTP-only session cookie, full app language switcher, 10 regional Rokda Bhai accents, watched apps, and DPDP 18+ age gate.
- **Live Viral Meme Engine (`/api/cron/scrape-memes`):** Pulls live Indian trends, filters via `Sarvam Prism`, and mints fresh taste-checked lines via `Sarvam 105B`.

## Privacy & Compliance
See [COMPLIANCE.md](./COMPLIANCE.md) for our Play-Store-safe `NotificationListenerService` design (no banned `READ_SMS`), on-device OTP redaction, and India DPDP Act 18+ compliance.

## Local Setup & Verification
```bash
# Configure SARVAM_API_KEY (or Sarvam_key), GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET in .env
# Rokda is closed by default. Add ROKDA_OPEN=1 to let anyone in, or ROKDA_APPROVED=a@gmail.com,b@gmail.com for approved people only (* is everyone on Google's tester list)
npm install
npm run check
npm run typecheck
npm run build
```

## Team
- Pratham Solanki (`@Pratham-Solanki911`)
- Prathamesh Ghatole (`@Prathamesh-Ghatole`)
- Monalisa Burma (`@monalisaburma-78`)
