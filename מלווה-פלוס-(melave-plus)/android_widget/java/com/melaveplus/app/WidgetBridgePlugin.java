package com.melaveplus.app;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {

    @PluginMethod
    public void syncWidgetState(PluginCall call) {
        MelaveDriveWidgetProvider.updateAllWidgets(getContext());
        call.resolve();
    }
}
