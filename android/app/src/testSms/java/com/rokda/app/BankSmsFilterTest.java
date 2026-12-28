package com.rokda.app;

import org.junit.Test;
import static org.junit.Assert.*;

public class BankSmsFilterTest {

    @Test
    public void parsesAndMasksBankDebitsKeepingUpiAndMerchant() {
        BankSmsFilter.FilteredSms sms = BankSmsFilter.filterAndMask(
            "VM-HDFCBK",
            "Rs.18.00 debited from a/c 50100123456789 to VPA raju.tapri@okaxis RAJU TAPRI on 28-12-26. Ref 636212345678.",
            1798468200000L
        );
        assertNotNull(sms);
        assertTrue(sms.id.startsWith("sms_"));
        assertEquals("VM-HDFCBK", sms.sender);
        assertTrue(sms.text.contains("Rs.18.00"));
        assertTrue(sms.text.contains("raju.tapri@okaxis"));
        assertTrue(sms.text.contains("RAJU TAPRI"));
        assertFalse("Account number must be masked", sms.text.contains("50100123456789"));
        assertFalse("12-digit ref must be masked", sms.text.contains("636212345678"));
    }

    @Test
    public void masksCardAadhaarAndAccountNumbers() {
        String masked = BankSmsFilter.maskSensitiveKeepUpi(
            "Card 4111 2222 3333 4444, A/c XX9876, Aadhaar 1234 5678 9012, paid to swiggy@icici"
        );
        assertFalse(masked.contains("4111"));
        assertFalse(masked.contains("9876"));
        assertFalse(masked.contains("5678"));
        assertTrue(masked.contains("swiggy@icici"));
    }

    @Test
    public void dropsPersonalSmsSoTheyNeverLeaveDevice() {
        assertNull(BankSmsFilter.filterAndMask("+919876543210", "Hey bro where are you? Come downstairs", 1798468200000L));
        assertNull(BankSmsFilter.filterAndMask("Mom", "Reached home safely? Eat dinner", 1798468200000L));
        assertNull(BankSmsFilter.filterAndMask("+919876543210", "Can you send me 500 tomorrow?", 1798468200000L));
        // About real money, but from a person
        assertNull(BankSmsFilter.filterAndMask("+919876543210", "Bhai I sent you Rs 500 for dinner, received?", 1798468200000L));
        assertNull(BankSmsFilter.filterAndMask("98765 43210", "Papa paid Rs. 12,000 rent", 1798468200000L));
        assertNull(BankSmsFilter.filterAndMask(null, "Rs. 500 debited", 1798468200000L));
    }

    @Test
    public void dropsOtpsPromosFailedAndRequests() {
        assertNull(BankSmsFilter.filterAndMask("AD-HDFCBK", "482913 is your OTP for Rs. 500 at AMAZON. Do not share.", 1798468200000L));
        assertNull(BankSmsFilter.filterAndMask("AX-SWIGGY", "Get up to Rs. 500 cashback on Swiggy orders. T&C apply.", 1798468200000L));
        assertNull(BankSmsFilter.filterAndMask("VM-ICICIB", "Your UPI payment of Rs. 250 to shop@okaxis failed.", 1798468200000L));
        assertNull(BankSmsFilter.filterAndMask("JX-GPAY", "friend@okaxis has requested Rs. 350 on UPI.", 1798468200000L));
    }

    @Test
    public void stableIdMatchesAcrossInboxAndBroadcastReceiver() {
        String body = "Sent Rs.125.00 from Kotak Bank AC X1234 to 9876543210@ybl on 28-12-26. UPI Ref 636212345678.";
        BankSmsFilter.FilteredSms fromReceiver = BankSmsFilter.filterAndMask("AX-KOTAKB", body, 1798468200000L);
        BankSmsFilter.FilteredSms fromInbox = BankSmsFilter.filterAndMask("ax-kotakb", "  " + body + "  ", 1798468204000L);
        assertNotNull(fromReceiver);
        assertNotNull(fromInbox);
        assertEquals(fromReceiver.id, fromInbox.id);
    }
}
