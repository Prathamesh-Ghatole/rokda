# रोकड़ा · Rokda

**Sarvam AI Year-End Hackathon 2026 — Resolution 03: Save More Money**

Rokda is a lightweight, Indian-native spend guard that interrupts impulse UPI & quick-commerce spending **before you pay** with silent, non-repeating, age-calibrated Indian 1-liner roasts — and learns your repeat micro-habits (`₹18` panthela, `₹125` Monster can) via 2-second voice confessions.

## Sarvam AI Stack (3 Core APIs)
1. **Sarvam Prism (`POST /v2/systemone`, `sarvam-prism`):** 50ms calibrated System-1 vice/habit classifier (`cigarette_pan`, `late_night_food`, `quick_commerce`, `drinks_party`, `subscription_trap`, `essential_need` + roast intensity `0–4`) and meme brand-safety router.
2. **Sarvam 105B (`POST /v2/chat/completions`, `reasoning_effort: "none"`):** Generates strictly non-repeating, age-calibrated Indian 1-liner notifications across 9 regional accents into a pre-warmed `<50ms` cache.
3. **Saaras v4 (`POST /speech-to-text`, `mode: "codemix"`):** 2-second Hinglish/Hindi/Marathi post-spend voice confessions processed in memory with zero raw audio retention.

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
