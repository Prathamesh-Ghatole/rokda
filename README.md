# Rokda

**Sarvam AI Year-End Hackathon 2026 — Resolution 03: Save More Money**

**Live App:** https://rokda-nu.vercel.app

Pause before you tap Pay. Open GPay, Swiggy, Zepto, or Amazon and **Rokda Bhai** pops up with a sharp, non-repeating one-liner in your city's slang — across **10 Indian languages** (Hindi, Marathi, Gujarati, Bengali, Punjabi, Tamil, Telugu, Kannada, Malayalam, Odia). Track repeat micro-leaks in your Bahi-Khata Ledger (BKL) and split group bills free with instant WhatsApp reminders.

## Sarvam AI Stack (4 Core APIs)
1. **Sarvam Prism (`POST /v2/systemone`, `sarvam-prism`):** 50ms calibrated System-1 vice classifier and brand-safety gate for our live viral Indian meme scraper (`/api/cron/scrape-memes`).
2. **Sarvam 105B (`POST /v2/chat/completions`, `reasoning_effort: "none"`):** Generates strictly non-repeating, taste-gated (`≤74 chars`) Indian one-liners across 10 regional accents + parses scanned restaurant/chai bills for instant Vasooli splits.
3. **Saaras v4 (`POST /speech-to-text`, `mode: "codemix"`):** 2-second voice expense notes processed in memory with zero raw audio retention.
4. **Mayura (`POST /translate`, `mayura:v1`):** Colloquial translation across all 10 supported Indian languages (`hi-IN`, `mr-IN`, `gu-IN`, `bn-IN`, `pa-IN`, `ta-IN`, `te-IN`, `kn-IN`, `ml-IN`, `od-IN`).

## Core Modules (Build Week Roadmap)
- **Day 1 (Dec 25):** Core Sarvam 3-API engine (`src/lib/sarvam.ts`), DPDP OTP scrubber, UPI SMS/Gmail parser, tripwire smoke checks, and [COMPLIANCE.md](./COMPLIANCE.md).
- **Day 2 (Dec 26):** `<50ms` Pre-Spend Roast Popup + `BKL` (Bahi-Khata Ledger) & UPI-ID Habit Memory.
- **Day 3 (Dec 27):** Automatic Viral Meme-to-Roast Engine + `वसूली` (Vasooli — Unlimited Free Splitwise).
- **Day 4 (Dec 28):** `Rokda Wrapped` 9:16 share card + Play-Store-compliant Android Kotlin `NotificationListenerService`.
- **Day 5 (Dec 29):** Live deployment, end-to-end polish, and demo video.

## Privacy & Compliance
See [COMPLIANCE.md](./COMPLIANCE.md) for our Play-Store-safe `NotificationListenerService` design (no banned `READ_SMS`), on-device OTP redaction, and India DPDP Act compliance.

## Local Setup & Smoke Check
```bash
# Set SARVAM_API_KEY (or Sarvam_key) in .env (never committed)
npm run check
```

## Team
- Pratham Solanki (`@Pratham-Solanki911`)
- Prathamesh Ghatole (`@Prathamesh-Ghatole`)
