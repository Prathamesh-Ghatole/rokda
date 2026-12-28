package com.rokda.app;

import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;
import org.junit.runner.RunWith;

import static org.junit.Assert.*;

/**
 * Verifies on-device inbox query (with READ_SMS) and BankSmsFilter execution on Android ART.
 */
@RunWith(AndroidJUnit4.class)
public class SmsInboxInstrumentedTest {

    @Test
    public void readsInboxAndFiltersBankSmsOnDevice() {
        Context ctx = InstrumentationRegistry.getInstrumentation().getTargetContext();

        try (Cursor cursor = ctx.getContentResolver().query(
                Uri.parse("content://sms/inbox"),
                new String[] { "address", "body", "date" },
                null,
                null,
                "date DESC"
        )) {
            assertNotNull("content://sms/inbox cursor should be readable when READ_SMS is granted", cursor);
            int scanned = 0;
            while (cursor.moveToNext() && scanned < 50) {
                scanned++;
                String addr = cursor.getString(0);
                String body = cursor.getString(1);
                long ts = cursor.getLong(2);
                BankSmsFilter.FilteredSms filtered = BankSmsFilter.filterAndMask(addr, body, ts);
                if (filtered != null) {
                    assertTrue(filtered.id.startsWith("sms_"));
                    assertFalse("Raw 12-19 digit numbers must never leak", filtered.text.contains("50100123456789"));
                }
            }
        }

        // Verify filter + masking on Android ART runtime
        BankSmsFilter.FilteredSms kept = BankSmsFilter.filterAndMask(
            "VM-HDFCBK",
            "Rs.18.00 debited from a/c 50100123456789 to VPA raju.tapri@okaxis RAJU TAPRI on 28-12-26. Ref 636212345678.",
            System.currentTimeMillis()
        );
        assertNotNull(kept);
        assertTrue(kept.text.contains("raju.tapri@okaxis"));
        assertFalse(kept.text.contains("50100123456789"));

        assertNull(BankSmsFilter.filterAndMask("9876543210", "Hey bro where are you? Come downstairs", System.currentTimeMillis()));
        assertNull(BankSmsFilter.filterAndMask("AD-HDFCBK", "482913 is your OTP for Rs. 500 at AMAZON. Do not share.", System.currentTimeMillis()));
    }
}
