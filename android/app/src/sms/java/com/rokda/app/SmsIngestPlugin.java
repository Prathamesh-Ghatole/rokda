package com.rokda.app;

import android.Manifest;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Telephony;
import android.telephony.SmsMessage;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.HashMap;
import java.util.Map;

/**
 * SMS-flavor Capacitor plugin (`RokdaSms`):
 * - Reads recent bank SMS from the inbox (filtered + masked on-device)
 * - Listens for new incoming bank SMS while the app is open and emits `smsReceived`
 * - Degrades cleanly if permission is refused
 */
@CapacitorPlugin(
    name = "RokdaSms",
    permissions = {
        @Permission(
            alias = "sms",
            strings = {
                Manifest.permission.READ_SMS,
                Manifest.permission.RECEIVE_SMS
            }
        )
    }
)
public class SmsIngestPlugin extends Plugin {

    private BroadcastReceiver smsReceiver;

    @PluginMethod
    public void isSupported(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("supported", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void checkPermission(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("status", permissionStatusString());
        call.resolve(ret);
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        if (getPermissionState("sms") == PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("status", "granted");
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias("sms", call, "onSmsPermissionResult");
    }

    @PermissionCallback
    private void onSmsPermissionResult(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("status", permissionStatusString());
        call.resolve(ret);
    }

    @PluginMethod
    public void readRecent(PluginCall call) {
        JSObject ret = new JSObject();
        JSArray arr = new JSArray();
        if (getPermissionState("sms") != PermissionState.GRANTED) {
            ret.put("messages", arr);
            ret.put("permissionDenied", true);
            call.resolve(ret);
            return;
        }

        int days = Math.max(1, Math.min(30, call.getInt("days", 7)));
        int limit = Math.max(1, Math.min(40, call.getInt("limit", 40)));
        long cutoffMs = System.currentTimeMillis() - (days * 86_400_000L);

        Uri uri = Uri.parse("content://sms/inbox");
        String[] projection = new String[] { "address", "body", "date" };
        String selection = "date >= ?";
        String[] selectionArgs = new String[] { String.valueOf(cutoffMs) };

        try (Cursor cursor = getContext().getContentResolver().query(
                uri, projection, selection, selectionArgs, "date DESC")) {
            if (cursor != null) {
                int addrIdx = cursor.getColumnIndex("address");
                int bodyIdx = cursor.getColumnIndex("body");
                int dateIdx = cursor.getColumnIndex("date");

                int scanned = 0;
                while (cursor.moveToNext() && arr.length() < limit && scanned < 300) {
                    scanned++;
                    String sender = addrIdx >= 0 ? cursor.getString(addrIdx) : "";
                    String body = bodyIdx >= 0 ? cursor.getString(bodyIdx) : "";
                    long ts = dateIdx >= 0 ? cursor.getLong(dateIdx) : System.currentTimeMillis();

                    BankSmsFilter.FilteredSms filtered = BankSmsFilter.filterAndMask(sender, body, ts);
                    if (filtered != null) {
                        arr.put(toJsObject(filtered));
                    }
                }
            }
        } catch (SecurityException se) {
            ret.put("permissionDenied", true);
        } catch (Exception ignored) {
            // Never crash the app on malformed SMS rows
        }

        ret.put("messages", arr);
        call.resolve(ret);
    }

    @PluginMethod
    public void startListening(PluginCall call) {
        JSObject ret = new JSObject();
        if (getPermissionState("sms") != PermissionState.GRANTED) {
            ret.put("listening", false);
            ret.put("permissionDenied", true);
            call.resolve(ret);
            return;
        }
        if (smsReceiver == null) {
            smsReceiver = new BroadcastReceiver() {
                @Override
                public void onReceive(Context context, Intent intent) {
                    if (intent == null || !Telephony.Sms.Intents.SMS_RECEIVED_ACTION.equals(intent.getAction())) {
                        return;
                    }
                    handleIncomingSms(intent);
                }
            };
            IntentFilter filter = new IntentFilter(Telephony.Sms.Intents.SMS_RECEIVED_ACTION);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                getContext().registerReceiver(smsReceiver, filter, Context.RECEIVER_EXPORTED);
            } else {
                getContext().registerReceiver(smsReceiver, filter);
            }
        }
        ret.put("listening", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void stopListening(PluginCall call) {
        unregisterReceiverSafe();
        JSObject ret = new JSObject();
        ret.put("listening", false);
        call.resolve(ret);
    }

    @Override
    protected void handleOnDestroy() {
        unregisterReceiverSafe();
        super.handleOnDestroy();
    }

    private void unregisterReceiverSafe() {
        if (smsReceiver != null) {
            try {
                getContext().unregisterReceiver(smsReceiver);
            } catch (Exception ignored) {
                // already unregistered
            }
            smsReceiver = null;
        }
    }

    private void handleIncomingSms(Intent intent) {
        SmsMessage[] parts = Telephony.Sms.Intents.getMessagesFromIntent(intent);
        if (parts == null || parts.length == 0) return;

        // Reassemble multi-part SMS by sender before filtering
        Map<String, StringBuilder> bodies = new HashMap<>();
        Map<String, Long> timestamps = new HashMap<>();
        for (SmsMessage part : parts) {
            if (part == null) continue;
            String sender = part.getDisplayOriginatingAddress();
            if (sender == null) sender = "";
            String body = part.getDisplayMessageBody();
            if (body == null) body = "";
            bodies.computeIfAbsent(sender, k -> new StringBuilder()).append(body);
            timestamps.putIfAbsent(sender, part.getTimestampMillis());
        }

        for (Map.Entry<String, StringBuilder> entry : bodies.entrySet()) {
            String sender = entry.getKey();
            String fullBody = entry.getValue().toString();
            long ts = timestamps.getOrDefault(sender, System.currentTimeMillis());
            BankSmsFilter.FilteredSms filtered = BankSmsFilter.filterAndMask(sender, fullBody, ts);
            if (filtered != null) {
                JSObject payload = new JSObject();
                payload.put("message", toJsObject(filtered));
                notifyListeners("smsReceived", payload);
            }
        }
    }

    private JSObject toJsObject(BankSmsFilter.FilteredSms sms) {
        JSObject obj = new JSObject();
        obj.put("id", sms.id);
        obj.put("sender", sms.sender);
        obj.put("text", sms.text);
        obj.put("receivedAt", sms.receivedAt);
        return obj;
    }

    private String permissionStatusString() {
        PermissionState state = getPermissionState("sms");
        if (state == PermissionState.GRANTED) return "granted";
        if (state == PermissionState.DENIED) return "denied";
        return "prompt";
    }
}
