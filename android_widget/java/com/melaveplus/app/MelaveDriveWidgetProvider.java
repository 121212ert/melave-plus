package com.melaveplus.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONObject;

public class MelaveDriveWidgetProvider extends AppWidgetProvider {

    public static final String ACTION_START_DRIVE = "com.melaveplus.app.ACTION_START_DRIVE";
    private static final String CAPACITOR_PREFS = "CapacitorStorage";
    private static final String ACTIVE_DRIVE_KEY = "melave_plus_active_drive_v1";
    private static final String CHANNEL_ID = "melave_active_drive";
    private static final int NOTIFICATION_ID = 1001;

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateSingleWidget(context, appWidgetManager, appWidgetId);
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (ACTION_START_DRIVE.equals(intent.getAction())) {
            SharedPreferences prefs = context.getSharedPreferences(CAPACITOR_PREFS, Context.MODE_PRIVATE);
            String existing = prefs.getString(ACTIVE_DRIVE_KEY, null);
            long startTs = 0L;
            if (existing == null || existing.trim().isEmpty()) {
                try {
                    startTs = System.currentTimeMillis();
                    JSONObject json = new JSONObject();
                    json.put("id", "drv_" + startTs);
                    json.put("startTimestamp", startTs);
                    prefs.edit().putString(ACTIVE_DRIVE_KEY, json.toString()).commit();
                } catch (Exception ignored) {
                }
            } else {
                Long parsed = parseStartTimestamp(context);
                if (parsed != null) startTs = parsed;
            }
            if (startTs > 0L) {
                showOngoingNotification(context, startTs);
            }
            updateAllWidgets(context);
        }
    }

    public static void updateAllWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        ComponentName component = new ComponentName(context, MelaveDriveWidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(component);
        for (int id : ids) {
            updateSingleWidget(context, manager, id);
        }
    }

    public static void showOngoingNotification(Context context, long startTimestamp) {
        try {
            NotificationManager manager =
                (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (manager == null) return;

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "נסיעה פעילה",
                    NotificationManager.IMPORTANCE_LOW
                );
                channel.setDescription("התראה קבועה בשורת המצב בזמן נסיעת מלווה");
                channel.setShowBadge(false);
                manager.createNotificationChannel(channel);
            }

            int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
                ? PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                : PendingIntent.FLAG_UPDATE_CURRENT;

            Intent openIntent = new Intent(context, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent openPending = PendingIntent.getActivity(context, 21, openIntent, flags);

            Intent stopIntent = new Intent(context, MainActivity.class);
            stopIntent.setAction(Intent.ACTION_VIEW);
            stopIntent.setData(Uri.parse("melaveplus://stop-drive"));
            stopIntent.setFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK
                    | Intent.FLAG_ACTIVITY_SINGLE_TOP
                    | Intent.FLAG_ACTIVITY_CLEAR_TOP
            );
            PendingIntent stopPending = PendingIntent.getActivity(context, 22, stopIntent, flags);

            Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(context, CHANNEL_ID)
                : new Notification.Builder(context);

            builder
                .setSmallIcon(R.drawable.ic_stat_drive)
                .setContentTitle("מלווה פלוס · נסיעה פעילה")
                .setContentText("מתעד זמן נהיגה · לחץ לפתיחה או סיום")
                .setOngoing(true)
                .setAutoCancel(false)
                .setOnlyAlertOnce(true)
                .setUsesChronometer(true)
                .setWhen(startTimestamp)
                .setContentIntent(openPending)
                .addAction(
                    new Notification.Action.Builder(
                        R.drawable.ic_stat_drive,
                        "סיום נסיעה",
                        stopPending
                    ).build()
                );

            manager.notify(NOTIFICATION_ID, builder.build());
        } catch (Exception ignored) {
        }
    }

    public static void dismissOngoingNotification(Context context) {
        try {
            NotificationManager manager =
                (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (manager != null) {
                manager.cancel(NOTIFICATION_ID);
            }
        } catch (Exception ignored) {
        }
    }

    private static Long parseStartTimestamp(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(CAPACITOR_PREFS, Context.MODE_PRIVATE);
        String raw = prefs.getString(ACTIVE_DRIVE_KEY, null);
        if (raw == null || raw.trim().isEmpty()) {
            return null;
        }
        try {
            JSONObject obj = new JSONObject(raw);
            long ts = obj.optLong("startTimestamp", 0L);
            return ts > 0L ? ts : null;
        } catch (Exception ignored) {
            return null;
        }
    }

    private static void updateSingleWidget(
        Context context,
        AppWidgetManager appWidgetManager,
        int appWidgetId
    ) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_melave_drive);
        Long startTs = parseStartTimestamp(context);
        int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
            ? PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            : PendingIntent.FLAG_UPDATE_CURRENT;

        if (startTs != null) {
            long elapsedMs = Math.max(0L, System.currentTimeMillis() - startTs);
            long base = SystemClock.elapsedRealtime() - elapsedMs;

            views.setViewVisibility(R.id.widget_btn_start, View.GONE);
            views.setViewVisibility(R.id.widget_btn_stop, View.VISIBLE);
            views.setChronometer(R.id.widget_chronometer, base, null, true);

            Intent stopIntent = new Intent(context, MainActivity.class);
            stopIntent.setAction(Intent.ACTION_VIEW);
            stopIntent.setData(Uri.parse("melaveplus://stop-drive"));
            stopIntent.setFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK
                    | Intent.FLAG_ACTIVITY_SINGLE_TOP
                    | Intent.FLAG_ACTIVITY_CLEAR_TOP
            );
            PendingIntent stopPending = PendingIntent.getActivity(context, 12, stopIntent, flags);
            views.setOnClickPendingIntent(R.id.widget_btn_stop, stopPending);
        } else {
            views.setChronometer(R.id.widget_chronometer, SystemClock.elapsedRealtime(), null, false);
            views.setViewVisibility(R.id.widget_btn_stop, View.GONE);
            views.setViewVisibility(R.id.widget_btn_start, View.VISIBLE);

            Intent startIntent = new Intent(context, MelaveDriveWidgetProvider.class);
            startIntent.setAction(ACTION_START_DRIVE);
            PendingIntent startPending = PendingIntent.getBroadcast(context, 11, startIntent, flags);
            views.setOnClickPendingIntent(R.id.widget_btn_start, startPending);
        }

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }
}
