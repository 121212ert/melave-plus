package com.melaveplus.app;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {

    @PluginMethod
    public void syncWidgetState(PluginCall call) {
        Boolean isActive = call.getBoolean("isActive", false);
        Long startTimestamp = call.getLong("startTimestamp", 0L);

        if (Boolean.TRUE.equals(isActive) && startTimestamp != null && startTimestamp > 0L) {
            MelaveDriveWidgetProvider.showOngoingNotification(getContext(), startTimestamp);
        } else {
            MelaveDriveWidgetProvider.dismissOngoingNotification(getContext());
        }

        MelaveDriveWidgetProvider.updateAllWidgets(getContext());
        call.resolve();
    }
}
