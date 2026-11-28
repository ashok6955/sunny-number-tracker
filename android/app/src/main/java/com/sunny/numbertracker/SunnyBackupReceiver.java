package com.sunny.numbertracker;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import androidx.core.app.NotificationCompat;

import java.io.File;
import java.io.FileOutputStream;
import java.util.Calendar;

/**
 * SunnyBackupReceiver
 * --------------------------------------------------
 * 1. Scheduled daily at 6:00 AM via AlarmManager.
 * 2. On alarm: reads the last JS-saved snapshot from
 *    SharedPreferences, writes it to a cache file, and
 *    fires an ACTION_SEND chooser (Google Drive / WhatsApp).
 * 3. If snapshot is empty / stale, shows a reminder
 *    notification to open the app once so the snapshot
 *    can be refreshed.
 * --------------------------------------------------
 */
public class SunnyBackupReceiver extends BroadcastReceiver {

    public static final String ACTION_AUTO_BACKUP  = "com.sunny.numbertracker.AUTO_BACKUP";
    public static final String ACTION_SCHEDULE     = "com.sunny.numbertracker.SCHEDULE_BACKUP";

    private static final String CHANNEL_ID         = "sunny_auto_backup";
    private static final int    NOTIF_ID           = 2001;
    private static final String PREFS_NAME         = "sunny_bridge_prefs";
    private static final String KEY_SNAPSHOT       = "khata_snapshot_json";
    private static final String KEY_SNAPSHOT_TS    = "khata_snapshot_ts";
    private static final String KEY_BACKUP_ENABLED = "auto_backup_enabled";
    private static final String KEY_BACKUP_HOUR    = "auto_backup_hour";   // default 6
    private static final String KEY_BACKUP_MIN     = "auto_backup_min";    // default 0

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

        // ---- It is 6 AM — do the backup ----
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean enabled = prefs.getBoolean(KEY_BACKUP_ENABLED, true);
        if (!enabled) {
            scheduleNextAlarm(context); // keep future alarms alive even if disabled now
            return;
        }

        String snapshot = prefs.getString(KEY_SNAPSHOT, null);
        if (snapshot == null || snapshot.trim().isEmpty()) {
            // No snapshot yet — show a notification asking user to open the app once
            showReminderNotification(context,
                    "📂 बैकअप के लिए ऐप खोलें",
                    "कल से auto-backup चालू होगा। आज एक बार ऐप खोलें।");
            scheduleNextAlarm(context);
            return;
        }

        // Write snapshot to cache and share
        try {
            String today = new java.text.SimpleDateFormat("yyyy-MM-dd",
                    java.util.Locale.getDefault()).format(new java.util.Date());
            String fileName = "sunny-khata-backup-" + today + ".json";
            File cacheFile = new File(context.getCacheDir(), fileName);
            byte[] data = snapshot.getBytes(java.nio.charset.StandardCharsets.UTF_8);
            try (FileOutputStream fos = new FileOutputStream(cacheFile, false)) {
                fos.write(data);
            }

            // Also write to Documents/SunnyTrackerBackup/ on Android Q+
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                try {
                    android.content.ContentResolver resolver = context.getContentResolver();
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

            // Share via Google Drive / WhatsApp chooser
            android.net.Uri shareUri = androidx.core.content.FileProvider.getUriForFile(
                    context,
                    context.getPackageName() + ".fileprovider",
                    cacheFile
            );
            Intent shareIntent = new Intent(Intent.ACTION_SEND);
            shareIntent.setType("application/json");
            shareIntent.putExtra(Intent.EXTRA_STREAM, shareUri);
            shareIntent.putExtra(Intent.EXTRA_SUBJECT, fileName);
            shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            Intent chooser = Intent.createChooser(shareIntent,
                    "☁️ Google Drive में बैकअप सेव करें");
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);

            // Show notification that fires this chooser on tap
            createChannel(context);
            PendingIntent pi = PendingIntent.getActivity(
                    context, NOTIF_ID, chooser,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

            NotificationCompat.Builder nb = new NotificationCompat.Builder(context, CHANNEL_ID)
                    .setSmallIcon(android.R.drawable.ic_menu_save)
                    .setContentTitle("☁️ बैकअप तैयार है")
                    .setContentText("Google Drive में सेव करने के लिए यहाँ टैप करें")
                    .setAutoCancel(true)
                    .setPriority(NotificationCompat.PRIORITY_HIGH)
                    .setContentIntent(pi)
                    // Also offer a quick-save action button
                    .addAction(android.R.drawable.ic_menu_upload,
                            "Google Drive में Save करें", pi);

            NotificationManager nm = (NotificationManager)
                    context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.notify(NOTIF_ID, nb.build());

        } catch (Exception e) {
            showReminderNotification(context,
                    "⚠️ Auto-Backup में समस्या",
                    "ऐप खोलें और मैन्युअल बैकअप लें: " + e.getMessage());
        }

        // Schedule next alarm (tomorrow 6 AM)
        scheduleNextAlarm(context);
    }

    // -------------------------------------------------------
    // Public static helper — call from MainActivity / JS bridge
    // -------------------------------------------------------
    public static void scheduleNextAlarm(Context context) {
        SharedPreferences prefs =
                context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean enabled = prefs.getBoolean(KEY_BACKUP_ENABLED, true);
        if (!enabled) return;

        int hour = prefs.getInt(KEY_BACKUP_HOUR, 6);
        int min  = prefs.getInt(KEY_BACKUP_MIN,  0);

        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        Intent i = new Intent(context, SunnyBackupReceiver.class);
        i.setAction(ACTION_AUTO_BACKUP);
        PendingIntent pi = PendingIntent.getBroadcast(
                context, 6001, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        // Next occurrence of HH:MM
        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, hour);
        cal.set(Calendar.MINUTE, min);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        if (cal.getTimeInMillis() <= System.currentTimeMillis()) {
            cal.add(Calendar.DAY_OF_YEAR, 1); // already past today, schedule tomorrow
        }

        // Use setExactAndAllowWhileIdle so it fires even in Doze mode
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
    private void showReminderNotification(Context ctx, String title, String body) {
        createChannel(ctx);
        NotificationCompat.Builder nb = new NotificationCompat.Builder(ctx, CHANNEL_ID)
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle(title)
                .setContentText(body)
                .setAutoCancel(true)
                .setPriority(NotificationCompat.PRIORITY_DEFAULT);
        NotificationManager nm =
                (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.notify(NOTIF_ID + 1, nb.build());
    }

    private void createChannel(Context ctx) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID, "Auto Backup",
                    NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("रोज़ 6 बजे खाता बैकअप");
            NotificationManager nm =
                    (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.createNotificationChannel(ch);
        }
    }
}
