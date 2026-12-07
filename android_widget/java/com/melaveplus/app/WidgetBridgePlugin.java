package com.melaveplus.app;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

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

    @PluginMethod
    public void exportBackupFile(PluginCall call) {
        String filename = call.getString("filename", "avarti-backup.json");
        String content = call.getString("content", "");
        if (content == null || content.isEmpty()) {
            call.reject("Backup content is empty");
            return;
        }

        byte[] bytes = content.getBytes(StandardCharsets.UTF_8);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            try {
                ContentResolver resolver = getContext().getContentResolver();
                ContentValues values = new ContentValues();
                values.put(MediaStore.Downloads.DISPLAY_NAME, filename);
                values.put(MediaStore.Downloads.MIME_TYPE, "application/json");
                values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                values.put(MediaStore.Downloads.IS_PENDING, 1);

                Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (uri != null) {
                    try (OutputStream out = resolver.openOutputStream(uri)) {
                        if (out != null) {
                            out.write(bytes);
                            out.flush();
                        }
                    }
                    values.clear();
                    values.put(MediaStore.Downloads.IS_PENDING, 0);
                    resolver.update(uri, values, null, null);

                    JSObject ret = new JSObject();
                    ret.put("method", "downloads");
                    ret.put("filename", filename);
                    call.resolve(ret);
                    return;
                }
            } catch (Exception ignored) {
                // Fall back to Share sheet below
            }
        }

        if (openShareChooser(filename, bytes)) {
            JSObject ret = new JSObject();
            ret.put("method", "share");
            ret.put("filename", filename);
            call.resolve(ret);
        } else {
            call.reject("Could not export backup file");
        }
    }

    @PluginMethod
    public void shareBackupFile(PluginCall call) {
        String filename = call.getString("filename", "avarti-backup.json");
        String content = call.getString("content", "");
        if (content == null || content.isEmpty()) {
            call.reject("Backup content is empty");
            return;
        }

        if (openShareChooser(filename, content.getBytes(StandardCharsets.UTF_8))) {
            JSObject ret = new JSObject();
            ret.put("method", "share");
            ret.put("filename", filename);
            call.resolve(ret);
        } else {
            call.reject("Could not share backup file");
        }
    }

    private boolean openShareChooser(String filename, byte[] bytes) {
        try {
            File outFile = new File(getContext().getCacheDir(), filename);
            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                fos.write(bytes);
                fos.flush();
            }

            Uri uri = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                outFile
            );

            Intent shareIntent = new Intent(Intent.ACTION_SEND);
            shareIntent.setType("application/json");
            shareIntent.putExtra(Intent.EXTRA_STREAM, uri);
            shareIntent.putExtra(Intent.EXTRA_SUBJECT, filename);
            shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            Intent chooser = Intent.createChooser(shareIntent, "שמור או שתף קובץ גיבוי");
            Activity activity = getActivity();
            if (activity != null) {
                activity.startActivity(chooser);
            } else {
                chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(chooser);
            }
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
