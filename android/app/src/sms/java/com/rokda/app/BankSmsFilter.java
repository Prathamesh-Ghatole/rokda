package com.rokda.app;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Pure on-device bank SMS filter and PII masker.
 * Personal SMS, OTPs, promos, failed txns, and payment requests are dropped on the phone
 * and NEVER returned to the WebView or sent to the server.
 */
public final class BankSmsFilter {

    public static final class FilteredSms {
        public final String id;
        public final String sender;
        public final String text;
        public final String receivedAt;

        public FilteredSms(String id, String sender, String text, String receivedAt) {
            this.id = id;
            this.sender = sender;
            this.text = text;
            this.receivedAt = receivedAt;
        }
    }

    // Keeps UPI handles (raju.tapri@okaxis) while excluding email domains (.com, .in, etc.)
    private static final Pattern UPI_ID_RE = Pattern.compile(
        "(?<![\\w.-])[a-z0-9][a-z0-9._-]{1,100}@[a-z][a-z0-9]{1,30}(?![a-z0-9]|\\.(?:com|co|in|net|org|bank|npci)\\b)",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern LONG_NUMBER_RE = Pattern.compile("(?<!\\d)\\d(?:[ -]?\\d){11,18}(?!\\d)");
    private static final Pattern ACCT_CARD_RE = Pattern.compile(
        "\\b((?:a/?c|acct|account|card)(?:\\s*(?:no\\.?|number|ending(?:\\s+(?:with|in))?))?[\\s:.]*)[x*.\\d]*\\d{3,}",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern MASKED_DIGITS_RE = Pattern.compile("(?:\\b[x]+|\\*+)\\d{3,}", Pattern.CASE_INSENSITIVE);
    private static final Pattern OTP_AFTER_RE = Pattern.compile(
        "\\b((?:otp|one[- ]time pass\\w*|passcode|pin|verification code|code)\\b\\D{0,20})\\d{4,8}\\b",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern OTP_BEFORE_RE = Pattern.compile(
        "\\b\\d{4,8}(?=\\s+(?:is|as)\\b[^.\\n]{0,30}\\b(?:otp|one[- ]time|passcode|code)\\b)",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern NUMERIC_UPI_RE = Pattern.compile("^\\d{12,}@");

    private static final Pattern NEVER_SHARE_RE = Pattern.compile(
        "\\b(?:never|not|don['’]?t)\\s+(?:share|disclose|reveal|ask)[^.!\\n]*",
        Pattern.CASE_INSENSITIVE
    );

    private static final Pattern OTP_RE = Pattern.compile(
        "\\b(?:otp|one[- ]time pass\\w*|verification code|passcode)\\b",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern FAILED_RE = Pattern.compile(
        "\\b(?:failed|failure|declined|unsuccessful|rejected|cancelled|reversed|pending|insufficient|could not|not (?:been )?(?:processed|completed|debited|successful))\\b",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern REQUESTED_RE = Pattern.compile(
        "\\b(?:has requested|requested (?:money|payment|rs|inr|₹)|requesting|(?:collect|payment|money) request|(?:will|to) be (?:auto-?)?(?:debited|deducted|charged|paid)|is due|due (?:on|date|by))|\\brequested ₹",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern PROMO_RE = Pattern.compile(
        "\\b(?:offers?|up ?to|pre-?approved|apply now|shop now|chance to win|vouchers?|coupons?|hurry|cashback (?:on|of|when)|(?:get|earn|win) (?:flat|up|rs|inr|\\d))\\b|% off|\\b(?:get|earn|win) ₹|\\bt&c",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern TX_SIGNAL_RE = Pattern.compile(
        "\\b(?:debited|spent|paid|sent|withdrawn|deducted|transferred|charged|used (?:for|at)|refund(?:ed)?|credited|received|deposited)\\b",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern AMOUNT_RE = Pattern.compile(
        "(?<![a-z])(?:rs\\.?|inr|₹)\\s*\\d[\\d,]*(?:\\.\\d{1,2})?|\\b(?:debited|credited|refunded)\\s+(?:by|for|with)\\s+\\d[\\d,]*(?:\\.\\d{1,2})?",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern BALANCE_STRIP_RE = Pattern.compile(
        "\\b(?:bal(?:ance)?|limit|lmt|outstanding)\\b[^\\d\\n]{0,20}\\d[\\d,]*(?:\\.\\d+)?",
        Pattern.CASE_INSENSITIVE
    );

    // Banks send from a header such as VM-HDFCBK. A phone number is a person, whatever the message says.
    private static final Pattern BANK_SENDER_RE = Pattern.compile("^(?=.*[A-Za-z])[A-Za-z0-9-]{5,15}$");

    private BankSmsFilter() {}

    /**
     * Masks card/account/Aadhaar numbers and OTPs while preserving UPI IDs, amounts, and merchant names.
     */
    public static String maskSensitiveKeepUpi(String raw) {
        if (raw == null || raw.isEmpty()) return "";
        StringBuilder out = new StringBuilder(raw.length());
        Matcher m = UPI_ID_RE.matcher(raw);
        int last = 0;
        while (m.find()) {
            out.append(maskNonUpiSegment(raw.substring(last, m.start())));
            String handle = m.group();
            out.append(NUMERIC_UPI_RE.matcher(handle).find() ? "[NUMBER]" : handle);
            last = m.end();
        }
        out.append(maskNonUpiSegment(raw.substring(last)));
        return out.toString();
    }

    private static String maskNonUpiSegment(String s) {
        if (s.isEmpty()) return s;
        String res = LONG_NUMBER_RE.matcher(s).replaceAll("[NUMBER]");
        res = ACCT_CARD_RE.matcher(res).replaceAll("$1[NUMBER]");
        res = MASKED_DIGITS_RE.matcher(res).replaceAll("[NUMBER]");
        res = OTP_AFTER_RE.matcher(res).replaceAll("$1[OTP]");
        res = OTP_BEFORE_RE.matcher(res).replaceAll("[OTP]");
        return res;
    }

    /**
     * Stable deterministic message ID shared between inbox reads and live BroadcastReceiver events.
     */
    public static String stableId(String sender, String rawBody) {
        String normSender = sender == null ? "" : sender.trim().toUpperCase(Locale.ROOT);
        String normBody = rawBody == null ? "" : rawBody.trim().replaceAll("\\s+", " ");
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest((normSender + "\n" + normBody).getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(20);
            hex.append("sms_");
            for (int i = 0; i < 8; i++) {
                hex.append(String.format(Locale.ROOT, "%02x", digest[i] & 0xff));
            }
            return hex.toString();
        } catch (Exception e) {
            return "sms_" + Integer.toHexString((normSender + "\n" + normBody).hashCode());
        }
    }

    /**
     * Returns a masked FilteredSms if and only if this is a completed bank/UPI transaction SMS.
     * Returns null for all personal SMS, OTPs, promos, failed payments, and requests.
     */
    public static FilteredSms filterAndMask(String sender, String rawBody, long timestampMs) {
        if (rawBody == null || sender == null || !BANK_SENDER_RE.matcher(sender.trim()).matches()) return null;
        String trimmed = rawBody.trim();
        if (trimmed.length() < 12) return null;

        String masked = maskSensitiveKeepUpi(trimmed);
        String cleaned = NEVER_SHARE_RE.matcher(masked).replaceAll("");

        if (OTP_RE.matcher(cleaned).find()) return null;
        if (FAILED_RE.matcher(cleaned).find()) return null;
        if (REQUESTED_RE.matcher(cleaned).find()) return null;
        if (PROMO_RE.matcher(cleaned).find()) return null;
        if (!TX_SIGNAL_RE.matcher(cleaned).find()) return null;

        String withoutBal = BALANCE_STRIP_RE.matcher(cleaned).replaceAll("");
        if (!AMOUNT_RE.matcher(withoutBal).find()) return null;

        String safeSender = sender == null ? "" : sender.trim();
        if (safeSender.length() > 40) safeSender = safeSender.substring(0, 40);

        String id = stableId(safeSender, trimmed);
        String isoTime = toIsoUtc(timestampMs > 0 ? timestampMs : System.currentTimeMillis());
        return new FilteredSms(id, safeSender, masked, isoTime);
    }

    private static String toIsoUtc(long epochMs) {
        SimpleDateFormat fmt = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.ROOT);
        fmt.setTimeZone(TimeZone.getTimeZone("UTC"));
        return fmt.format(new Date(epochMs));
    }
}
