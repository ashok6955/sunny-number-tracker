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
    private static final String PREFS_NAME         = "sunny_bridge_prefs";
    private static final String KEY_SNAPSHOT       = "khata_snapshot_json";
    private static final String KEY_BACKUP_ENABLED = "auto_backup_enabled";
    private static final String KEY_BACKUP_HOUR    = "auto_backup_hour";
    private static final String KEY_BACKUP_MIN     = "auto_backup_min";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();

        if (ACTION_SCHEDULE.equals(action)
                || Intent.ACTION_BOOT_COMPLETED.equals(action)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            scheduleNextAlarm(context);
            return;
        }

        if (!ACTION_AUTO_BACKUP.equals(action)) return;

        // ---- It is 6 AM ----
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean enabled = prefs.getBoolean(KEY_BACKUP_ENABLED, true);
        if (!enabled) {
            scheduleNextAlarm(context);
            return;
        }

        String snapshot = prefs.getString(KEY_SNAPSHOT, null);
        if (snapshot == null || snapshot.trim().isEmpty()) {
            showNotif(context, NOTIF_WARN_ID,
                    "📂 Backup के लिए ऐप खोलें",
                    "कल से auto-backup चालू होगा। आज एक बार ऐप खोलें।",
                    false);
            scheduleNextAlarm(context);
            return;
        }

        // Run upload on a background thread (network I/O)
        final String snap = snapshot;
        new Thread(() -> doBackup(context, snap)).start();

        scheduleNextAlarm(context);
    }

    // -------------------------------------------------------
    private void doBackup(Context context, String snapshot) {
        String today = new java.text.SimpleDateFormat("yyyy-MM-dd",
                java.util.Locale.getDefault()).format(new java.util.Date());
        String fileName = "sunny-khata-backup-" + today + ".json";
        byte[] data = snapshot.getBytes(java.nio.charset.StandardCharsets.UTF_8);

        // 1. Save locally to Documents/SunnyTrackerBackup/ (always)
        saveLocal(context, fileName, data);

        // 2. Upload to Google Drive and/or OneDrive if connected
        String driveAccount = DriveUploader.getStoredAccount(context);
        boolean hasGoogle = driveAccount != null && !driveAccount.isEmpty();
        boolean hasOneDrive = OneDriveUploader.isConnected(context);

        if (!hasGoogle && !hasOneDrive) {
            // No cloud drive connected — notify user to connect once
            showNotif(context, NOTIF_WARN_ID,
                    "☁️ Google Drive / OneDrive कनेक्ट करें",
                    "ऐप खोलें → Customer Khata → Settings से Drive जोड़ें — रोज़ 5:30 AM पर Auto Backup होगा",
                    true);
            return;
        }

        if (hasOneDrive) {
            try {
                OneDriveUploader.uploadBackup(context, fileName, data);
                showNotif(context, NOTIF_OK_ID + 1,
                        "✅ बैकअप OneDrive में Save हो गया",
                        "फ़ाइल: " + fileName + " | OneDrive: SunnyTrackerBackup/",
                        false);
            } catch (Exception e) {
                showNotif(context, NOTIF_WARN_ID + 1,
                        "⚠️ OneDrive Upload Failed",
                        "Local backup safe है। Error: " + e.getMessage(),
                        false);
            }
        }

        if (!hasGoogle) return;

        try {
            DriveUploader.uploadBackup(context, fileName, data);
            showNotif(context, NOTIF_OK_ID,
                    "✅ बैकअप Google Drive में Save हो गया",
                    "फ़ाइल: " + fileName + " | Drive: SunnyTrackerBackup/",
                    false);
        } catch (UserRecoverableAuthException e) {
            // Drive permission revoked — user needs to re-authorize
            Intent reauth = e.getIntent();
            reauth.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            PendingIntent pi = PendingIntent.getActivity(context, 2010, reauth,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            createChannel(context);
            NotificationCompat.Builder nb = new NotificationCompat.Builder(context, CHANNEL_ID)
                    .setSmallIcon(android.R.drawable.ic_dialog_alert)
                    .setContentTitle("⚠️ Drive Permission चाहिए")
                    .setContentText("टैप करें और Google Drive को फिर से Allow करें")
                    .setAutoCancel(true)
                    .setPriority(NotificationCompat.PRIORITY_HIGH)
                    .setContentIntent(pi);
            NotificationManager nm = (NotificationManager)
                    context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.notify(NOTIF_WARN_ID, nb.build());
        } catch (Exception e) {
            showNotif(context, NOTIF_WARN_ID,
                    "⚠️ Drive Upload Failed",
                    "Local backup safe है। Error: " + e.getMessage(),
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
    private void showNotif(Context ctx, int id, String title, String body,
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

    private void createChannel(Context ctx) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID, "Auto Backup",
                    NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription("रोज़ 6 बजे खाता बैकअप Google Drive");
            NotificationManager nm = (NotificationManager)
                    ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.createNotificationChannel(ch);
        }
    }
}
