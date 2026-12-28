# Rokda SMS Shortcut (iPhone)

iOS apps can't read SMS, so this Shortcut sends matching bank messages to Rokda. Rokda logs completed payments and replies with a one-line notification.

## Build the file (Mac, once)

The Mac must be online and signed in to iCloud:

```sh
./shortcuts/build.sh
```

This creates `shortcuts/Rokda-SMS.shortcut`. It contains no token or web address.

## Set up the iPhone

1. In Safari, sign in to Rokda, then open `https://<your Rokda address>/api/shortcut/token`. Copy the value that starts with `rokda_sc_`, without the quotes.
2. AirDrop `Rokda-SMS.shortcut` to the iPhone and open it. Tap **Set Up Shortcut**.
3. Enter the Rokda web address (`https://...`, no slash at the end), then paste the token. Tap **Add Shortcut**.
4. Open **Shortcuts > Automation**, tap **+** (or **New Automation**) and choose **Message**.
5. Leave **Sender** empty. Under **Message Contains**, enter `debited`.
6. Choose **Run Immediately**, then tap **Next**.
7. Choose **Rokda SMS**. If the action shows an input field, set it to **Shortcut Input**.
8. Repeat steps 4 to 7 for `spent`, `UPI` and, for HDFC or Kotak, `Sent Rs`. If one SMS triggers two automations, Rokda saves it once.
9. The first time it runs, allow it to connect to your Rokda address and show notifications.

To test without waiting for a payment, have someone text you:
`Rs.125.00 debited from a/c **1234 to VPA 3946579679@gpay RAMESH KIRANA on 28-12-26`

## Good to know

- The full text of every matching message goes to your Rokda server, including any OTP message that contains one of these words. The server doesn't store or log the message text. It saves only the amount, merchant, UPI ID, category and time.
- Anyone with the token can add expenses to your account, but can't read anything or sign in. It lasts a year. Don't share the Shortcut after adding your token.
- "Token galat ya purana hai" means the token is wrong or expired. Repeat step 1 and paste the new token into the Shortcut's second Text box.
