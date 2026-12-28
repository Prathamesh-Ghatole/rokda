package com.rokda.app;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Standard (Play-safe) flavor stub: no SMS permissions, no Telephony reads.
 * Keeps the JS bridge contract identical so the app degrades cleanly.
 */
@CapacitorPlugin(name = "RokdaSms")
public class SmsIngestPlugin extends Plugin {

    @PluginMethod
    public void isSupported(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("supported", false);
        call.resolve(ret);
    }

    @PluginMethod
    public void checkPermission(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("status", "unsupported");
        call.resolve(ret);
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("status", "unsupported");
        call.resolve(ret);
    }

    @PluginMethod
    public void readRecent(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("messages", new JSArray());
        call.resolve(ret);
    }

    @PluginMethod
    public void startListening(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("listening", false);
        call.resolve(ret);
    }

    @PluginMethod
    public void stopListening(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("listening", false);
        call.resolve(ret);
    }
}
