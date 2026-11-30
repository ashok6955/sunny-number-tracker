package com.sunny.numbertracker;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import androidx.core.app.NotificationCompat;

import com.google.android.gms.auth.UserRecoverableAuthException;

import java.io.File;
import java.io.FileOutputStream;
import java.util.Calendar;

/**
 * SunnyBackupReceiver
 * --------------------------------------------------
 * Triggered daily at 6:00 AM via AlarmManager.
 *
 * Flow:
 *   1. Read khata snapshot saved by JS bridge.
 *   2. Upload silently to Google Drive (SunnyTrackerBackup folder).
 *   3. Also save locally to Documents/SunnyTrackerBackup/.
 *   4. Show a silent success notification (no action needed).
 *
 * First-time setup:
 *   User taps "Google Drive जोड़ें" in app settings → grants Drive
 *   permission once → after that every backup is 100% silent.
 * --------------------------------------------------
 */
public class SunnyBackupReceiver extends BroadcastReceiver {

    public static final String ACTION_AUTO_BACKUP  = "com.sunny.numbertracker.AUTO_BACKUP";
    public static final String ACTION_SCHEDULE     = "com.sunny.numbertracker.SCHEDULE_BACKUP";

    private static final String CHANNEL_ID         = "sunny_auto_backup";
    private static final int    NOTIF_OK_ID        = 2001;
    private static final int    NOTIF_WARN_ID      = 2002;
    private static final String PREFS_NAME              = "sunny_bridge_prefs";
    private static final String KEY_SNAPSHOT            = "khata_snapshot_json";
    private static final String KEY_BACKUP_ENABLED      = "auto_backup_enabled";
    private static final String KEY_BACKUP_HOUR         = "auto_backup_hour";
    private static final String KEY_BACKUP_MIN          = "auto_backup_min";
    private static final String KEY_LAST_SUCCESS_DATE   = "last_backup_success_date";
    private static final String KEY_LAST_ATTEMPT_TS     = "last_backup_attempt_ts";
    private static final String KEY_BACKUP_HISTORY      = "backup_history_json";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();

        if (ACTION_SCHEDULE.equals(action)
                || Intent.ACTION_BOOT_COMPLETED.equals(action)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            scheduleNextAlarm(context);
            if (Intent.ACTION_BOOT_COMPLETED.equals(action)
                    || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
                triggerCatchUpIfMissed(context, "Boot Catch-up");
            }
            return;
        }

        if (!ACTION_AUTO_BACKUP.equals(action)) return;

        // ---- It is 5:30 AM ----
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean enabled = prefs.getBoolean(KEY_BACKUP_ENABLED, true);
        if (!enabled) {
            scheduleNextAlarm(context);
            return;
        }

        String snapshot = prefs.getString(KEY_SNAPSHOT, null);
        if (snapshot == null || snapshot.trim().isEmpty()) {
            recordBackupHistory(context, "Cloud", "5:30 AM Auto", false, "No data snapshot yet — open app once");
            showNotif(context, NOTIF_WARN_ID,
                    "📂 Open App for Backup",
                    "Auto-backup will start tomorrow. Open the app once today.",
                    false);
            scheduleNextAlarm(context);
            return;
        }

        // Run upload on a background thread (network I/O)
        final String snap = snapshot;
        new Thread(() -> doBackup(context, snap, "5:30 AM Auto", false)).start();

        scheduleNextAlarm(context);
    }

    public static void triggerCatchUpIfMissed(Context context, String triggerLabel) {
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            boolean enabled = prefs.getBoolean(KEY_BACKUP_ENABLED, true);
            if (!enabled) return;

            int hour = prefs.getInt(KEY_BACKUP_HOUR, 5);
            int min  = prefs.getInt(KEY_BACKUP_MIN,  30);

            Calendar now = Calendar.getInstance();
            int curMinOfDay = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE);
            int schedMinOfDay = hour * 60 + min;
            if (curMinOfDay < schedMinOfDay) {
                // Before 5:30 AM today — scheduled alarm will handle it
                return;
            }

            String todayDate = new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US)
                    .format(now.getTime());
            String lastSuccessDate = prefs.getString(KEY_LAST_SUCCESS_DATE, "");
            if (todayDate.equals(lastSuccessDate)) {
                return; // Today's backup after 5:30 AM already succeeded
            }

            long lastAttempt = prefs.getLong(KEY_LAST_ATTEMPT_TS, 0L);
            if (System.currentTimeMillis() - lastAttempt < 60_000L) {
                return; // Avoid duplicate concurrent trigger
            }

            String snapshot = prefs.getString(KEY_SNAPSHOT, null);
            if (snapshot == null || snapshot.trim().isEmpty()) {
                return;
            }

            prefs.edit().putLong(KEY_LAST_ATTEMPT_TS, System.currentTimeMillis()).apply();
            final String snap = snapshot;
            new Thread(() -> doBackup(context, snap, triggerLabel, true)).start();
        } catch (Exception ignored) {}
    }

    public static void recordBackupHistory(Context ctx, String target, String trigger, boolean success, String detail) {
        try {
            SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String raw = prefs.getString(KEY_BACKUP_HISTORY, "[]");
            org.json.JSONArray arr = new org.json.JSONArray(raw);
            org.json.JSONArray next = new org.json.JSONArray();

            long nowMs = System.currentTimeMillis();
            java.util.Date d = new java.util.Date(nowMs);
            String timeStr = new java.text.SimpleDateFormat("dd MMM, hh:mm a", java.util.Locale.ENGLISH).format(d);
            String dateKey = new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(d);

            org.json.JSONObject item = new org.json.JSONObject();
            item.put("ts", nowMs);
            item.put("timeStr", timeStr);
            item.put("dateKey", dateKey);
            item.put("target", target);
            item.put("trigger", trigger);
            item.put("status", success ? "Success" : "Failed");
            item.put("detail", detail != null ? detail : "");
            next.put(item);

            for (int i = 0; i < arr.length() && next.length() < 30; i++) {
                next.put(arr.get(i));
            }

            SharedPreferences.Editor ed = prefs.edit().putString(KEY_BACKUP_HISTORY, next.toString());
            if (success && ("OneDrive".equals(target) || "Google Drive".equals(target))) {
                ed.putString(KEY_LAST_SUCCESS_DATE, dateKey);
            }
            ed.apply();
        } catch (Exception ignored) {}
    }

    // -------------------------------------------------------
    private static void doBackup(Context context, String snapshot, String triggerLabel, boolean allowRetry) {
        String fileName = "sunny-khata-backup.json";
        byte[] data = snapshot.getBytes(java.nio.charset.StandardCharsets.UTF_8);

        // 1. Save locally to Documents/SunnyTrackerBackup/ (always)
        saveLocal(context, fileName, data);

        // 2. Upload to Google Drive and/or OneDrive if connected
        String driveAccount = DriveUploader.getStoredAccount(context);
        boolean hasGoogle = driveAccount != null && !driveAccount.isEmpty();
        boolean hasOneDrive = OneDriveUploader.isConnected(context);

        if (!hasGoogle && !hasOneDrive) {
            recordBackupHistory(context, "Local", triggerLabel, true, "Saved locally (No Cloud connected)");
            showNotif(context, NOTIF_WARN_ID,
                    "☁️ Connect Google Drive / OneDrive",
                    "Open App → Menu → Cloud Auto-Backup to connect Drive for daily 5:30 AM backup",
                    true);
            return;
        }

        if (hasOneDrive) {
            Exception lastErr = null;
            int maxTries = allowRetry ? 3 : 1;
            boolean uploaded = false;
            for (int attempt = 1; attempt <= maxTries; attempt++) {
                try {
                    if (attempt > 1) Thread.sleep(15_000L);
                    OneDriveUploader.uploadBackup(context, fileName, data);
                    uploaded = true;
                    break;
                } catch (Exception e) {
                    lastErr = e;
                }
            }
            if (uploaded) {
                recordBackupHistory(context, "OneDrive", triggerLabel, true, "Uploaded " + fileName + " (" + (data.length / 1024) + " KB)");
                showNotif(context, NOTIF_OK_ID + 1,
                        "✅ Backup Saved to OneDrive",
                        triggerLabel + " | File: " + fileName,
                        false);
            } else {
                String errMsg = lastErr != null ? lastErr.getMessage() : "Upload error";
                recordBackupHistory(context, "OneDrive", triggerLabel, false, errMsg);
                showNotif(context, NOTIF_WARN_ID + 1,
                        "⚠️ OneDrive Upload Failed",
                        "Local backup is safe. Error: " + errMsg,
                        false);
            }
        }

        if (!hasGoogle) return;

        try {
            DriveUploader.uploadBackup(context, fileName, data);
            recordBackupHistory(context, "Google Drive", triggerLabel, true, "Uploaded " + fileName + " (" + (data.length / 1024) + " KB)");
            showNotif(context, NOTIF_OK_ID,
                    "✅ Backup Saved to Google Drive",
                    triggerLabel + " | File: " + fileName,
                    false);
        } catch (UserRecoverableAuthException e) {
            recordBackupHistory(context, "Google Drive", triggerLabel, false, "Permission needed — re-authorize Drive");
            // Drive permission revoked — user needs to re-authorize
            Intent reauth = e.getIntent();
            reauth.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            PendingIntent pi = PendingIntent.getActivity(context, 2010, reauth,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            createChannel(context);
            NotificationCompat.Builder nb = new NotificationCompat.Builder(context, CHANNEL_ID)
                    .setSmallIcon(android.R.drawable.ic_dialog_alert)
                    .setContentTitle("⚠️ Drive Permission Needed")
                    .setContentText("Tap to re-allow Google Drive access")
                    .setAutoCancel(true)
                    .setPriority(NotificationCompat.PRIORITY_HIGH)
                    .setContentIntent(pi);
            NotificationManager nm = (NotificationManager)
                    context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.notify(NOTIF_WARN_ID, nb.build());
        } catch (Exception e) {
            recordBackupHistory(context, "Google Drive", triggerLabel, false, e.getMessage());
            showNotif(context, NOTIF_WARN_ID,
                    "⚠️ Drive Upload Failed",
                    "Local backup is safe. Error: " + e.getMessage(),
                    false);
        }
    }

    private static void saveLocal(Context ctx, String fileName, byte[] data) {
        // Cache dir copy (FileProvider safe)
        try {
            File cacheFile = new File(ctx.getCacheDir(), fileName);
            try (FileOutputStream fos = new FileOutputStream(cacheFile, false)) {
                fos.write(data);
            }
        } catch (Exception ignored) {}

        // MediaStore Documents/SunnyTrackerBackup/ on Android Q+
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            try {
                android.content.ContentResolver resolver = ctx.getContentResolver();
                String relPath = android.os.Environment.DIRECTORY_DOCUMENTS
                        + "/SunnyTrackerBackup";
                android.net.Uri collection =
                        android.provider.MediaStore.Files.getContentUri("external");
                android.content.ContentValues values = new android.content.ContentValues();
                values.put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, fileName);
                values.put(android.provider.MediaStore.MediaColumns.MIME_TYPE, "application/json");
                values.put(android.provider.MediaStore.MediaColumns.RELATIVE_PATH, relPath);
                android.net.Uri docUri = resolver.insert(collection, values);
                if (docUri != null) {
                    try (java.io.OutputStream os = resolver.openOutputStream(docUri)) {
                        if (os != null) os.write(data);
                    }
                }
            } catch (Exception ignored) {}
        }
    }

    // -------------------------------------------------------
    // Public static helpers
    // -------------------------------------------------------
    public static void scheduleNextAlarm(Context context) {
        SharedPreferences prefs =
                context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean enabled = prefs.getBoolean(KEY_BACKUP_ENABLED, true);
        if (!enabled) return;

        int hour = prefs.getInt(KEY_BACKUP_HOUR, 5);
        int min  = prefs.getInt(KEY_BACKUP_MIN,  30);

        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        Intent i = new Intent(context, SunnyBackupReceiver.class);
        i.setAction(ACTION_AUTO_BACKUP);
        PendingIntent pi = PendingIntent.getBroadcast(
                context, 6001, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, hour);
        cal.set(Calendar.MINUTE, min);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        if (cal.getTimeInMillis() <= System.currentTimeMillis()) {
            cal.add(Calendar.DAY_OF_YEAR, 1);
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
        } else {
            am.setExact(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
        }
    }

    public static void cancelAlarm(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent i = new Intent(context, SunnyBackupReceiver.class);
        i.setAction(ACTION_AUTO_BACKUP);
        PendingIntent pi = PendingIntent.getBroadcast(
                context, 6001, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);
    }

    // -------------------------------------------------------
    private static void showNotif(Context ctx, int id, String title, String body,
                                  boolean openApp) {
        createChannel(ctx);
        PendingIntent pi = null;
        if (openApp) {
            Intent launch = ctx.getPackageManager()
                    .getLaunchIntentForPackage(ctx.getPackageName());
            if (launch != null) {
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                pi = PendingIntent.getActivity(ctx, id, launch,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            }
        }
        NotificationCompat.Builder nb = new NotificationCompat.Builder(ctx, CHANNEL_ID)
                .setSmallIcon(id == NOTIF_OK_ID
                        ? android.R.drawable.ic_menu_save
                        : android.R.drawable.ic_dialog_info)
                .setContentTitle(title)
                .setContentText(body)
                .setAutoCancel(true)
                .setPriority(id == NOTIF_OK_ID
                        ? NotificationCompat.PRIORITY_DEFAULT
                        : NotificationCompat.PRIORITY_HIGH);
        if (pi != null) nb.setContentIntent(pi);
        NotificationManager nm = (NotificationManager)
                ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.notify(id, nb.build());
    }

    private static void createChannel(Context ctx) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID, "Auto Backup",
                    NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription("Daily 5:30 AM auto-backup to Google Drive / OneDrive");
            NotificationManager nm = (NotificationManager)
                    ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.createNotificationChannel(ch);
        }
    }
}
