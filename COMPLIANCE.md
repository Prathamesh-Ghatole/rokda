# Rokda — Compliance, Privacy & Judge Q&A Playbook

Rokda is architected from Day 1 to be **real, Play-Store-safe, and DPDP-compliant** — without taking shortcuts that break in production.

## 1. Android SMS & App-Open Detection (Google Play Policy)
- **Why not `READ_SMS` / `RECEIVE_SMS`?** Google Play restricts `READ_SMS` to default SMS handlers and rejects consumer expense apps.
- **Rokda's compliant design:** Uses Android's **`NotificationListenerService`** (`BIND_NOTIFICATION_LISTENER_SERVICE`) + **`UsageStatsManager`** (with explicit in-app user disclosure). Bank UPI debit SMS, GPay, PhonePe, Swiggy, and Zepto alerts all arrive as Android notifications — captured with one user-granted permission and zero restricted SMS policy violations.

## 2. On-Device Privacy & India DPDP Act
- **On-device pre-filtering:** Only notifications matching financial debit markers (`debited`, `UPI`, `Rs.`, `INR`, `VPA`) are parsed. Personal messages and chats never leave the device.
- **Mandatory OTP scrubbing:** Any 4–8 digit OTP/PIN or 12–16 digit account/card number is stripped locally *before* any payload reaches the backend or Sarvam APIs.
- **Zero raw audio retention:** 2-second Hinglish/Hindi/Marathi voice confessions are sent to `Saaras v4` in memory and discarded immediately after transcription.
- **Right to erasure:** 1-tap `Wipe Bahi-Khata` (`DELETE /api/user/wipe`) permanently deletes all stored transactions, UPI habit memory, and roast logs.

## 3. Gmail Receipt Sync (Google OAuth & CASA Tier 2)
- **Hackathon / Closed Beta (<100 users):** Google OAuth Testing mode with strict sender filtering (`alerts@hdfcbank.net`, `swiggy.in`, `zomato.com`, `amazon.in`, `blinkit.com`).
- **Public Launch (Zero CASA Audit & Zero Personal-Email Access):** Each user gets a private forwarding alias (`<handle>@in.rokda.app`) + a 1-step Gmail auto-forward filter strictly for bank/order receipts. Rokda never requests full inbox access.
- **Scale Upgrade:** Native integration with RBI-licensed **Account Aggregator (Setu / Finvu)** for regulated bank feeds.

## 4. Original IP & Mascot
- Rokda's Desi Gunda mascot (**Dhanraj / Chunnilal / Galla Prasad**) is 100% original artwork. Indian animated storytime comedy is purely stylistic inspiration for sarcastic Hinglish cadence — zero third-party likeness, logos, or trademarks are used.
