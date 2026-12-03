package com.sunny.numbertracker;

import android.Manifest;
import android.accounts.Account;
import android.accounts.AccountManager;
import android.content.BroadcastReceiver;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static final String ACTION_CLIP_COPIED = "com.sunny.numbertracker.CLIP_COPIED";
    private static final String PREFS_NAME = "sunny_bridge_prefs";
    private static final String KEY_PENDING_CLIP = "pending_clip";
    private static final String KEY_AUTO_ENABLED = "auto_clipboard_enabled";
    private static final String KEY_LAST_CLIP = "last_seen_clip";
    private static final String KEY_LAST_CLIP_TIME = "last_seen_clip_time";
    private static final String KEY_PENDING_SYNC_JSON = "bg_pending_sync_json";

    private final BroadcastReceiver clipReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (intent == null) return;
            String act = intent.getAction();
            if (ACTION_CLIP_COPIED.equals(act)) {
                String text = intent.getStringExtra("clip_text");
                if (text != null && !text.trim().isEmpty()) {
                    storePendingClip(text);
                    deliverPendingClipToWeb();
                }
            } else if (SunnySyncService.ACTION_SYNC_RECEIVED.equals(act)) {
                if (hasWindowFocus()) {
                    getSharedPreferences(PREFS_NAME, MODE_PRIVATE).edit().remove(KEY_PENDING_SYNC_JSON).apply();
                    clearPendingSyncFile();
                    return;
                }
                String payload = intent.getStringExtra("payload");
                if ((payload == null || payload.isEmpty()) && intent.getBooleanExtra("from_file", false)) {
                    payload = readPendingSyncFile();
                }
                if (payload != null && !payload.isEmpty()) {
                    deliverSyncPayloadToWeb(payload);
                }
            }
        }
    };

    public class SunnyNativeBridge {
        @JavascriptInterface
        public void returnToPreviousApp() {
            runOnUiThread(() -> {
                boolean moved = moveTaskToBack(true);
                if (!moved) {
                    finish();
                }
            });
        }

        @JavascriptInterface
        public void setAutoEnabled(boolean enabled) {
            getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
                .edit()
                .putBoolean(KEY_AUTO_ENABLED, enabled)
                .apply();
        }

        @JavascriptInterface
        public String consumePendingClip() {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
            String pending = prefs.getString(KEY_PENDING_CLIP, null);
            if (pending != null && !pending.trim().isEmpty()) {
                prefs.edit().remove(KEY_PENDING_CLIP).apply();
                return pending;
            }
            return "";
        }

        @JavascriptInterface
        public void readClipboardIfNew() {
            runOnUiThread(() -> checkSystemClipboardFallback(false));
        }

        @JavascriptInterface
        public void markClipHandled(String text) {
            SharedPreferences.Editor ed = getSharedPreferences(PREFS_NAME, MODE_PRIVATE).edit();
            ed.remove(KEY_PENDING_CLIP);
            if (text != null && !text.trim().isEmpty()) {
                ed.putString(KEY_LAST_CLIP, text.trim());
            }
            long recordedTs = System.currentTimeMillis();
            try {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null && cm.hasPrimaryClip()) {
                    ClipData clip = cm.getPrimaryClip();
                    if (clip != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && clip.getDescription() != null) {
                        long ts = clip.getDescription().getTimestamp();
                        if (ts > recordedTs) recordedTs = ts;
                    }
                }
            } catch (Exception ignored) {}
            ed.putLong(KEY_LAST_CLIP_TIME, recordedTs);
            ed.commit();
        }

        @JavascriptInterface
        public boolean exportBackupJson(String fileName, String jsonContent) {
            if (jsonContent == null || jsonContent.isEmpty()) return false;
            try {
                String safeName = (fileName != null && !fileName.trim().isEmpty())
                        ? fileName.trim()
                        : "sunny-khata-backup.json";
                byte[] data = jsonContent.getBytes(java.nio.charset.StandardCharsets.UTF_8);

                // 1. Save to cache dir and share via FileProvider (Google Drive / WhatsApp / Files)
                java.io.File cacheFile = new java.io.File(getCacheDir(), safeName);
                try (java.io.FileOutputStream fos = new java.io.FileOutputStream(cacheFile, false)) {
                    fos.write(data);
                }

                // 2. Also save a copy in Documents/SunnyTrackerBackup/ on Android Q+
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    try {
                        android.content.ContentResolver resolver = getContentResolver();
                        String relPath = android.os.Environment.DIRECTORY_DOCUMENTS + "/SunnyTrackerBackup";
                        android.net.Uri collection = android.provider.MediaStore.Files.getContentUri("external");
                        android.content.ContentValues values = new android.content.ContentValues();
                        values.put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, safeName);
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

                android.net.Uri shareUri = androidx.core.content.FileProvider.getUriForFile(
                        MainActivity.this,
                        getPackageName() + ".fileprovider",
                        cacheFile
                );
                android.content.Intent shareIntent = new android.content.Intent(android.content.Intent.ACTION_SEND);
                shareIntent.setType("application/json");
                shareIntent.putExtra(android.content.Intent.EXTRA_STREAM, shareUri);
                shareIntent.putExtra(android.content.Intent.EXTRA_SUBJECT, safeName);
                shareIntent.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
                android.content.Intent chooser = android.content.Intent.createChooser(
                        shareIntent,
                        "Save Backup to Google Drive / WhatsApp"
                );
                chooser.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
                runOnUiThread(() -> startActivity(chooser));
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean saveImageToGallery(String base64DataUrl, String fileName) {
            if (base64DataUrl == null || base64DataUrl.isEmpty()) return false;
            try {
                String b64 = base64DataUrl;
                int commaIdx = b64.indexOf(',');
                if (commaIdx >= 0) b64 = b64.substring(commaIdx + 1);
                byte[] bytes = android.util.Base64.decode(b64, android.util.Base64.DEFAULT);
                String safeName = (fileName != null && !fileName.trim().isEmpty())
                        ? fileName.trim()
                        : ("SunnyGroup_" + System.currentTimeMillis() + ".png");

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    android.content.ContentResolver resolver = getContentResolver();
                    android.content.ContentValues values = new android.content.ContentValues();
                    values.put(android.provider.MediaStore.Images.Media.DISPLAY_NAME, safeName);
                    values.put(android.provider.MediaStore.Images.Media.MIME_TYPE, "image/png");
                    values.put(
                            android.provider.MediaStore.Images.Media.RELATIVE_PATH,
                            android.os.Environment.DIRECTORY_PICTURES + "/Sunny Group"
                    );
                    values.put(android.provider.MediaStore.Images.Media.IS_PENDING, 1);
                    android.net.Uri uri = resolver.insert(
                            android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                            values
                    );
                    if (uri == null) return false;
                    try (java.io.OutputStream os = resolver.openOutputStream(uri)) {
                        if (os != null) os.write(bytes);
                    }
                    values.clear();
                    values.put(android.provider.MediaStore.Images.Media.IS_PENDING, 0);
                    resolver.update(uri, values, null, null);
                    return true;
                } else {
                    java.io.File picDir = new java.io.File(
                            android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_PICTURES),
                            "Sunny Group"
                    );
                    if (!picDir.exists()) picDir.mkdirs();
                    java.io.File outFile = new java.io.File(picDir, safeName);
                    try (java.io.FileOutputStream fos = new java.io.FileOutputStream(outFile, false)) {
                        fos.write(bytes);
                    }
                    android.media.MediaScannerConnection.scanFile(
                            MainActivity.this,
                            new String[]{outFile.getAbsolutePath()},
                            new String[]{"image/png"},
                            null
                    );
                    return true;
                }
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean shareImageBase64(String base64DataUrl, String fileName, String title) {
            if (base64DataUrl == null || base64DataUrl.isEmpty()) return false;
            try {
                String b64 = base64DataUrl;
                int commaIdx = b64.indexOf(',');
                if (commaIdx >= 0) b64 = b64.substring(commaIdx + 1);
                byte[] bytes = android.util.Base64.decode(b64, android.util.Base64.DEFAULT);
                String safeName = (fileName != null && !fileName.trim().isEmpty())
                        ? fileName.trim()
                        : ("SunnyGroup_" + System.currentTimeMillis() + ".png");
                java.io.File cacheFile = new java.io.File(getCacheDir(), safeName);
                try (java.io.FileOutputStream fos = new java.io.FileOutputStream(cacheFile, false)) {
                    fos.write(bytes);
                }
                android.net.Uri shareUri = androidx.core.content.FileProvider.getUriForFile(
                        MainActivity.this,
                        getPackageName() + ".fileprovider",
                        cacheFile
                );
                android.content.Intent shareIntent = new android.content.Intent(android.content.Intent.ACTION_SEND);
                shareIntent.setType("image/png");
                shareIntent.putExtra(android.content.Intent.EXTRA_STREAM, shareUri);
                shareIntent.putExtra(android.content.Intent.EXTRA_SUBJECT, title != null ? title : safeName);
                shareIntent.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION);
                android.content.Intent chooser = android.content.Intent.createChooser(
                        shareIntent,
                        title != null ? title : "Share Bill Image"
                );
                chooser.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
                runOnUiThread(() -> startActivity(chooser));
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean copyTextToClipboard(String text) {
            if (text == null) return false;
            try {
                ClipboardManager cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
                if (cm == null) return false;
                cm.setPrimaryClip(android.content.ClipData.newPlainText("Sunny Tracker", text));
                // Prevent auto-paste from re-triggering on text we just copied ourselves
                getSharedPreferences(PREFS_NAME, MODE_PRIVATE).edit()
                        .putString(KEY_LAST_CLIP, text.trim())
                        .putLong(KEY_LAST_CLIP_TIME, System.currentTimeMillis())
                        .apply();
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void showCashAlertNotification(String cat, String copyText, String timeLabel) {
            if (cat == null || copyText == null || copyText.isEmpty()) return;
            try {
                String chId = "sunny_cash_alert_ch";
                android.app.NotificationManager nm = (android.app.NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                if (nm == null) return;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    android.app.NotificationChannel ch = new android.app.NotificationChannel(
                            chId,
                            "Cash Punter Alerts",
                            android.app.NotificationManager.IMPORTANCE_HIGH
                    );
                    nm.createNotificationChannel(ch);
                }
                Intent copyIntent = new Intent(MainActivity.this, CashCopyReceiver.class);
                copyIntent.putExtra("copyText", copyText);
                copyIntent.putExtra("cat", cat);
                android.app.PendingIntent copyPi = android.app.PendingIntent.getBroadcast(
                        MainActivity.this,
                        cat.hashCode(),
                        copyIntent,
                        android.app.PendingIntent.FLAG_UPDATE_CURRENT | android.app.PendingIntent.FLAG_IMMUTABLE
                );
                androidx.core.app.NotificationCompat.Builder nb =
                        new androidx.core.app.NotificationCompat.Builder(MainActivity.this, chId)
                                .setSmallIcon(android.R.drawable.ic_dialog_info)
                                .setContentTitle("🚨 " + cat + " Cash Punter Time! (" + (timeLabel != null ? timeLabel : "") + ")")
                                .setContentText("नीचे 'Copy Cash Data' दबाएँ — बिना ऐप खोले WhatsApp पर भेजें")
                                .setPriority(androidx.core.app.NotificationCompat.PRIORITY_HIGH)
                                .setAutoCancel(true)
                                .addAction(android.R.drawable.ic_menu_save, "📋 Copy Cash Data", copyPi);
                nm.notify(9100 + Math.abs(cat.hashCode() % 100), nb.build());
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public void cancelCashAlertNotification(String cat) {
            if (cat == null || cat.isEmpty()) return;
            try {
                android.app.NotificationManager nm = (android.app.NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                if (nm != null) {
                    nm.cancel(9100 + Math.abs(cat.hashCode() % 100));
                }
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public void saveFailedPatternsJson(String json) {
            if (json == null) return;
            try {
                // Only overwrite non-empty failedPatterns backup so uninstall/accidental clear never wipes history
                org.json.JSONObject obj = new org.json.JSONObject(json);
                org.json.JSONArray arr = obj.optJSONArray("failedPatterns");
                if (arr == null || arr.length() == 0) return;

                byte[] data = json.getBytes(java.nio.charset.StandardCharsets.UTF_8);
                java.io.File outFile = new java.io.File(getFilesDir(), "sunny_failed_patterns.json");
                java.io.FileOutputStream fos = new java.io.FileOutputStream(outFile, false);
                fos.write(data);
                fos.close();

                // Uninstall-proof public backup in Documents/SunnyTrackerBackup/sunny_failed_backup.json
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    android.content.ContentResolver resolver = getContentResolver();
                    String relPath = android.os.Environment.DIRECTORY_DOCUMENTS + "/SunnyTrackerBackup";
                    android.net.Uri collection = android.provider.MediaStore.Files.getContentUri("external");
                    String selection = android.provider.MediaStore.MediaColumns.DISPLAY_NAME + "=? AND " +
                            android.provider.MediaStore.MediaColumns.RELATIVE_PATH + "=?";
                    String[] args = new String[]{"sunny_failed_backup.json", relPath + "/"};
                    android.net.Uri targetUri = null;
                    try (android.database.Cursor c = resolver.query(collection,
                            new String[]{android.provider.MediaStore.MediaColumns._ID}, selection, args, null)) {
                        if (c != null && c.moveToFirst()) {
                            long id = c.getLong(0);
                            targetUri = android.content.ContentUris.withAppendedId(collection, id);
                        }
                    }
                    if (targetUri == null) {
                        android.content.ContentValues cv = new android.content.ContentValues();
                        cv.put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, "sunny_failed_backup.json");
                        cv.put(android.provider.MediaStore.MediaColumns.MIME_TYPE, "application/json");
                        cv.put(android.provider.MediaStore.MediaColumns.RELATIVE_PATH, relPath);
                        targetUri = resolver.insert(collection, cv);
                    }
                    if (targetUri != null) {
                        try (java.io.OutputStream os = resolver.openOutputStream(targetUri, "wt")) {
                            if (os != null) os.write(data);
                        }
                    }
                } else {
                    java.io.File pubDir = new java.io.File(
                            android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_DOCUMENTS),
                            "SunnyTrackerBackup"
                    );
                    if (!pubDir.exists()) pubDir.mkdirs();
                    java.io.File pubFile = new java.io.File(pubDir, "sunny_failed_backup.json");
                    try (java.io.FileOutputStream pfos = new java.io.FileOutputStream(pubFile, false)) {
                        pfos.write(data);
                    }
                }
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public void startBackgroundSync(String topic) {
            startBackgroundSync(topic, "");
        }

        @JavascriptInterface
        public void startBackgroundSync(String topic, String deviceId) {
            if (topic == null || topic.trim().isEmpty()) return;
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                    ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                    ActivityCompat.requestPermissions(MainActivity.this, new String[]{Manifest.permission.POST_NOTIFICATIONS}, 201);
                }
                requestBatteryExemptionOnce();
                Intent svc = new Intent(MainActivity.this, SunnySyncService.class);
                svc.setAction(SunnySyncService.ACTION_START);
                svc.putExtra("topic", topic.trim());
                if (deviceId != null && !deviceId.trim().isEmpty()) {
                    svc.putExtra("deviceId", deviceId.trim());
                }
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    startForegroundService(svc);
                } else {
                    startService(svc);
                }
            });
        }

        @JavascriptInterface
        public void stopBackgroundSync() {
            runOnUiThread(() -> {
                Intent svc = new Intent(MainActivity.this, SunnySyncService.class);
                svc.setAction(SunnySyncService.ACTION_STOP);
                startService(svc);
            });
        }

        @JavascriptInterface
        public void publishMqttNative(String topic, String payload, boolean retain) {
            if (topic == null || topic.trim().isEmpty() || payload == null) return;
            new Thread(() -> {
                try {
                    Intent svc = new Intent(MainActivity.this, SunnySyncService.class);
                    svc.setAction(SunnySyncService.ACTION_PUBLISH);
                    svc.putExtra("pub_topic", topic.trim());
                    svc.putExtra("pub_retain", retain);
                    if (payload.length() > 16000) {
                        String fname = "pub_" + System.currentTimeMillis() + "_" + Math.abs(topic.hashCode()) + ".json";
                        try (java.io.FileOutputStream fos = new java.io.FileOutputStream(new java.io.File(getFilesDir(), fname), false)) {
                            fos.write(payload.getBytes(java.nio.charset.StandardCharsets.UTF_8));
                        }
                        svc.putExtra("pub_file", fname);
                    } else {
                        svc.putExtra("pub_payload", payload);
                    }
                    startService(svc);
                } catch (Exception ignored) {}
            }).start();
        }

        @JavascriptInterface
        public void updateLiveNotificationStats(String summary) {
            if (summary == null || summary.trim().isEmpty()) return;
            String clean = summary.trim();
            getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
                    .edit()
                    .putString("live_stats_summary", clean)
                    .apply();
            Intent kb = new Intent("com.sunny.numbertracker.LIVE_STATS");
            kb.putExtra("summary", clean);
            sendBroadcast(kb);
            runOnUiThread(() -> {
                try {
                    Intent svc = new Intent(MainActivity.this, SunnySyncService.class);
                    svc.setAction(SunnySyncService.ACTION_UPDATE_STATS);
                    svc.putExtra("summary", clean);
                    startService(svc);
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public void saveSyncCache(String syncJson, String khataJson) {
            new Thread(() -> {
                try {
                    if (syncJson != null && !syncJson.isEmpty()) {
                        try (java.io.FileOutputStream fos = new java.io.FileOutputStream(new java.io.File(getFilesDir(), "latest_sync_cache.json"), false)) {
                            fos.write(syncJson.getBytes(java.nio.charset.StandardCharsets.UTF_8));
                        }
                    }
                    if (khataJson != null && !khataJson.isEmpty()) {
                        try (java.io.FileOutputStream fos = new java.io.FileOutputStream(new java.io.File(getFilesDir(), "latest_khata_cache.json"), false)) {
                            fos.write(khataJson.getBytes(java.nio.charset.StandardCharsets.UTF_8));
                        }
                    }
                } catch (Exception ignored) {}
            }).start();
        }

        @JavascriptInterface
        public String consumePendingBackgroundSync() {
            String fileRaw = readPendingSyncFile();
            if (fileRaw != null && !fileRaw.isEmpty()) {
                clearPendingSyncFile();
                return fileRaw;
            }
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
            String raw = prefs.getString(KEY_PENDING_SYNC_JSON, "");
            if (raw != null && !raw.isEmpty()) {
                prefs.edit().remove(KEY_PENDING_SYNC_JSON).apply();
                return raw;
            }
            return "";
        }

        /**
         * JS calls this whenever state changes (customers / batches / plHistory).
         * We persist the full JSON snapshot so the 6 AM AlarmManager worker can
         * read it even when the app is closed.
         */
        @JavascriptInterface
        public void saveKhataSnapshot(String json) {
            if (json == null || json.trim().isEmpty()) return;
            getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
                    .edit()
                    .putString("khata_snapshot_json", json)
                    .putLong("khata_snapshot_ts", System.currentTimeMillis())
                    .apply();
        }

        @JavascriptInterface
        public String getDeviceInfo() {
            try {
                String mfg = Build.MANUFACTURER != null ? Build.MANUFACTURER.trim() : "";
                String mod = Build.MODEL != null ? Build.MODEL.trim() : "Android";
                String full = mod.toLowerCase().startsWith(mfg.toLowerCase()) ? mod : (mfg + " " + mod).trim();
                JSONObject obj = new JSONObject();
                obj.put("model", full);
                obj.put("manufacturer", mfg);
                obj.put("rawModel", mod);
                return obj.toString();
            } catch (Exception e) {
                return "{\"model\":\"Android Phone\"}";
            }
        }

        /**
         * JS can read the auto-backup schedule setting.
         * Returns JSON: {"enabled":true,"hour":6,"min":0}
         */
        @JavascriptInterface
        public String getAutoBackupSettings() {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
            boolean en = prefs.getBoolean("auto_backup_enabled", true);
            int h    = prefs.getInt("auto_backup_hour", 5);
            int m    = prefs.getInt("auto_backup_min",  30);
            return "{\"enabled\":" + en + ",\"hour\":" + h + ",\"min\":" + m + "}";
        }

        /**
         * JS calls this to toggle / change the auto-backup schedule.
         * @param enabled true = on
         * @param hour    0-23
         * @param min     0-59
         */
        @JavascriptInterface
        public void setAutoBackupSchedule(boolean enabled, int hour, int min) {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
            prefs.edit()
                    .putBoolean("auto_backup_enabled", enabled)
                    .putInt("auto_backup_hour", hour)
                    .putInt("auto_backup_min",  min)
                    .apply();
            if (enabled) {
                SunnyBackupReceiver.scheduleNextAlarm(MainActivity.this);
            } else {
                SunnyBackupReceiver.cancelAlarm(MainActivity.this);
            }
        }

        /**
         * Returns JSON with Drive connection info:
         * {"connected": true/false, "account": "user@gmail.com"}
         */
        @JavascriptInterface
        public String getDriveStatus() {
            String acc = DriveUploader.getStoredAccount(MainActivity.this);
            boolean connected = acc != null && !acc.isEmpty();
            return "{\"connected\":" + connected + ",\"account\":\""
                    + (connected ? acc : "") + "\"}";
        }

        /**
         * Shows Android account picker so user can choose their Google account.
         * On selection, the account is saved and all future backups are silent.
         */
        @JavascriptInterface
        public void connectGoogleDrive() {
            runOnUiThread(() -> {
                AccountManager am = AccountManager.get(MainActivity.this);
                Account[] accounts = am.getAccountsByType("com.google");
                if (accounts.length == 0) {
                    showToastOnUiThread("No Google account found. Please add a Google account first.");
                    return;
                }
                if (accounts.length == 1) {
                    // Only one account — use it directly, ask Drive permission
                    driveSignIn(accounts[0]);
                } else {
                    // Multiple accounts — let user pick via system intent
                    Intent pick = AccountManager.newChooseAccountIntent(
                            null, null,
                            new String[]{"com.google"},
                            null, null, null, null);
                    startActivityForResult(pick, REQ_PICK_ACCOUNT);
                }
            });
        }

        /**
         * Disconnect Google Drive — next backup will fall back to local only.
         */
        @JavascriptInterface
        public void disconnectGoogleDrive() {
            DriveUploader.clearAccount(MainActivity.this);
            notifyDriveStatusToWeb();
        }

        /**
         * JS calls this to trigger an immediate test backup to Drive.
         */
        @JavascriptInterface
        public void triggerDriveBackupNow() {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
            String snapshot = prefs.getString("khata_snapshot_json", null);
            if (snapshot == null || snapshot.trim().isEmpty()) {
                showToastJs("❌ No data yet. Please add some data first.");
                return;
            }
            final String snap = snapshot;
            new Thread(() -> {
                String fileName = "sunny-khata-backup.json";
                byte[] data = snap.getBytes(java.nio.charset.StandardCharsets.UTF_8);
                try {
                    DriveUploader.uploadBackup(MainActivity.this, fileName, data);
                    SunnyBackupReceiver.recordBackupHistory(MainActivity.this, "Google Drive", "Manual", true, "Uploaded " + fileName + " (" + (data.length / 1024) + " KB)");
                    notifyCloudBackupResult(true, "✅ Backup saved to Google Drive (" + fileName + ")");
                    showToastJs("✅ Backup saved to Google Drive!");
                } catch (Exception e) {
                    SunnyBackupReceiver.recordBackupHistory(MainActivity.this, "Google Drive", "Manual", false, e.getMessage());
                    notifyCloudBackupResult(false, "❌ Google Drive failed: " + e.getMessage());
                    showToastJs("❌ Upload failed: " + e.getMessage());
                }
            }).start();
        }

        @JavascriptInterface
        public String getOneDriveStatus() {
            return OneDriveUploader.getStatusJson(MainActivity.this);
        }

        @JavascriptInterface
        public void connectOneDrive(String clientId) {
            new Thread(() -> {
                try {
                    JSONObject dc = OneDriveUploader.startDeviceCode(MainActivity.this, clientId);
                    String userCode = dc.optString("user_code", "");
                    String verifyUrl = dc.optString("verification_uri", "https://microsoft.com/devicelogin");
                    String deviceCode = dc.optString("device_code", "");
                    int interval = dc.optInt("interval", 5);
                    int expiresIn = dc.optInt("expires_in", 300);

                    runOnUiThread(() -> {
                        try {
                            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                            if (cm != null) {
                                cm.setPrimaryClip(ClipData.newPlainText("OneDrive Code", userCode));
                            }
                        } catch (Exception ignored) {}
                        if (getBridge() != null && getBridge().getWebView() != null) {
                            String js = "window.onOneDriveDeviceCode && window.onOneDriveDeviceCode("
                                    + JSONObject.quote(userCode) + "," + JSONObject.quote(verifyUrl) + ");";
                            getBridge().getWebView().evaluateJavascript(js, null);
                        }
                        try {
                            new android.app.AlertDialog.Builder(MainActivity.this)
                                    .setTitle("OneDrive Login Code")
                                    .setMessage("Your 8-digit code:\n\n" + userCode + "\n\n(Copied to clipboard! Tap 'Open Login Page', paste this code, and sign in.)")
                                    .setPositiveButton("Open Login Page", (d, w) -> {
                                        try {
                                            Intent browserIntent = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(verifyUrl));
                                            startActivity(browserIntent);
                                        } catch (Exception ignored) {}
                                    })
                                    .setNegativeButton("Close", null)
                                    .show();
                        } catch (Exception e) {
                            try {
                                Intent browserIntent = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse(verifyUrl));
                                startActivity(browserIntent);
                            } catch (Exception ignored) {}
                        }
                    });

                    boolean ok = OneDriveUploader.pollForToken(MainActivity.this, clientId.trim(), deviceCode, interval, expiresIn);
                    if (ok) {
                        notifyOneDriveStatusToWeb();
                        showToastJs("✅ OneDrive connected! Daily 5:30 AM auto-backup enabled.");
                    } else {
                        showToastJs("⚠️ OneDrive login timed out — please try again.");
                    }
                } catch (Exception e) {
                    showToastJs("❌ OneDrive error: " + e.getMessage());
                }
            }).start();
        }

        @JavascriptInterface
        public void disconnectOneDrive() {
            OneDriveUploader.clearAccount(MainActivity.this);
            notifyOneDriveStatusToWeb();
            showToastJs("OneDrive Disconnected");
        }

        @JavascriptInterface
        public void triggerOneDriveBackupNow() {
            new Thread(() -> {
                try {
                    SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
                    String snapshot = prefs.getString("khata_snapshot_json", null);
                    if (snapshot == null || snapshot.isEmpty()) {
                        notifyCloudBackupResult(false, "⚠️ No data yet — please add some entries first.");
                        showToastJs("No data yet — please add some entries first.");
                        return;
                    }
                    String fileName = "sunny-khata-backup.json";
                    byte[] data = snapshot.getBytes(java.nio.charset.StandardCharsets.UTF_8);
                    OneDriveUploader.uploadBackup(MainActivity.this, fileName, data);
                    SunnyBackupReceiver.recordBackupHistory(MainActivity.this, "OneDrive", "Manual", true, "Uploaded " + fileName + " (" + (data.length / 1024) + " KB)");
                    notifyCloudBackupResult(true, "✅ Backup saved to OneDrive (" + fileName + ")");
                    showToastJs("✅ Backup saved to OneDrive!");
                } catch (Exception e) {
                    SunnyBackupReceiver.recordBackupHistory(MainActivity.this, "OneDrive", "Manual", false, e.getMessage());
                    notifyCloudBackupResult(false, "❌ OneDrive Backup Failed: " + e.getMessage());
                    showToastJs("❌ OneDrive Backup Failed: " + e.getMessage());
                }
            }).start();
        }

        @JavascriptInterface
        public String getBackupHistory() {
            return getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
                    .getString("backup_history_json", "[]");
        }
    }

    private static final int REQ_PICK_ACCOUNT = 7001;
    private static final int REQ_DRIVE_AUTH   = 7002;

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_PICK_ACCOUNT && resultCode == RESULT_OK && data != null) {
            String accountName = data.getStringExtra(AccountManager.KEY_ACCOUNT_NAME);
            if (accountName != null && !accountName.isEmpty()) {
                driveSignIn(new Account(accountName, "com.google"));
            }
        } else if (requestCode == REQ_DRIVE_AUTH && resultCode == RESULT_OK) {
            String acc = DriveUploader.getStoredAccount(this);
            if (acc != null) {
                notifyDriveStatusToWeb();
                showToastJs("✅ Google Drive connected! Daily 5:30 AM auto-backup enabled.");
            }
        }
    }

    private void driveSignIn(Account account) {
        DriveUploader.saveAccount(this, account.name);
        new Thread(() -> {
            try {
                com.google.android.gms.auth.GoogleAuthUtil.getToken(
                        MainActivity.this, account, DriveUploader.DRIVE_SCOPE);
                notifyDriveStatusToWeb();
                showToastJs("✅ Google Drive connected! Daily 5:30 AM auto-backup enabled.");
            } catch (com.google.android.gms.auth.UserRecoverableAuthException e) {
                runOnUiThread(() ->
                        startActivityForResult(e.getIntent(), REQ_DRIVE_AUTH));
            } catch (Exception e) {
                showToastJs("❌ Drive connect failed: " + e.getMessage());
            }
        }).start();
    }

    private void notifyDriveStatusToWeb() {
        if (getBridge() == null || getBridge().getWebView() == null) return;
        WebView wv = getBridge().getWebView();
        String status = getDriveStatusJson();
        String js = "window.onDriveStatusChanged && window.onDriveStatusChanged(" + status + ");";
        wv.post(() -> wv.evaluateJavascript(js, null));
    }

    private void notifyOneDriveStatusToWeb() {
        if (getBridge() == null || getBridge().getWebView() == null) return;
        WebView wv = getBridge().getWebView();
        String status = OneDriveUploader.getStatusJson(this);
        String js = "window.onOneDriveStatusChanged && window.onOneDriveStatusChanged(" + status + ");";
        wv.post(() -> wv.evaluateJavascript(js, null));
    }

    private void notifyCloudBackupResult(boolean ok, String msg) {
        if (getBridge() == null || getBridge().getWebView() == null) return;
        WebView wv = getBridge().getWebView();
        String js = "window.onCloudBackupResult && window.onCloudBackupResult(" + ok + "," + JSONObject.quote(msg) + ");";
        wv.post(() -> wv.evaluateJavascript(js, null));
    }

    private String getDriveStatusJson() {
        String acc = DriveUploader.getStoredAccount(this);
        boolean connected = acc != null && !acc.isEmpty();
        return "{\"connected\":" + connected + ",\"account\":\""
                + (connected ? acc : "") + "\"}";
    }

    private void showToastJs(String msg) {
        if (getBridge() == null || getBridge().getWebView() == null) return;
        WebView wv = getBridge().getWebView();
        String js = "window.showSunnyToast && window.showSunnyToast("
                + JSONObject.quote(msg) + ");";
        wv.post(() -> wv.evaluateJavascript(js, null));
    }

    private void showToastOnUiThread(String msg) {
        runOnUiThread(() ->
                android.widget.Toast.makeText(this, msg, android.widget.Toast.LENGTH_LONG).show());
    }

    private void requestBatteryExemptionOnce() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return;
        try {
            android.os.PowerManager pm = (android.os.PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null && !pm.isIgnoringBatteryOptimizations(getPackageName())) {
                SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
                if (!prefs.getBoolean("battery_opt_prompted", false)) {
                    prefs.edit().putBoolean("battery_opt_prompted", true).apply();
                    Intent i = new Intent(android.provider.Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                    i.setData(android.net.Uri.parse("package:" + getPackageName()));
                    startActivity(i);
                }
            }
        } catch (Exception ignored) {}
    }

        @Override
        public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().getDecorView().setBackgroundColor(0xFF0F172A);
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setBackgroundColor(0xFF0F172A);
            getBridge().getWebView().addJavascriptInterface(new SunnyNativeBridge(), "SunnyNativeBridge");
        }
        try {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm != null) {
                cm.addPrimaryClipChangedListener(() -> {
                    if (hasWindowFocus()) {
                        checkSystemClipboardFallback(false);
                    }
                });
            }
        } catch (Exception ignored) {}
        IntentFilter filter = new IntentFilter(ACTION_CLIP_COPIED);
        filter.addAction(SunnySyncService.ACTION_SYNC_RECEIVED);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(clipReceiver, filter, Context.RECEIVER_EXPORTED);
        } else {
            registerReceiver(clipReceiver, filter);
        }
        handleIncomingIntent(getIntent());
        // Schedule daily 5:30 AM auto-backup & catch up if phone was off at 5:30 AM
        SunnyBackupReceiver.scheduleNextAlarm(this);
        SunnyBackupReceiver.triggerCatchUpIfMissed(this, "App Open Catch-up");
        requestBatteryExemptionOnce();

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() == null || getBridge().getWebView() == null) {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                    setEnabled(true);
                    return;
                }
                WebView wv = getBridge().getWebView();
                wv.evaluateJavascript(
                    "(function(){ return typeof window.handleSunnyBack === 'function' ? window.handleSunnyBack() : 'EXIT'; })();",
                    value -> {
                        if (value == null || value.contains("EXIT")) {
                            runOnUiThread(() -> {
                                setEnabled(false);
                                getOnBackPressedDispatcher().onBackPressed();
                                setEnabled(true);
                            });
                        }
                    }
                );
            }
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIncomingIntent(intent);
    }

    private boolean forceReadClipboardOnResume = false;

        @Override
    public void onResume() {
        super.onResume();
        if (getBridge() != null && getBridge().getWebView() != null) {
            String pendingClip = getSharedPreferences(PREFS_NAME, MODE_PRIVATE).getString(KEY_PENDING_CLIP, null);
            boolean hasClip = pendingClip != null && !pendingClip.trim().isEmpty();
            getBridge().getWebView().post(() -> deliverPendingClipToWeb());
            Runnable deliverSync = () -> {
                String fileSync = readPendingSyncFile();
                if (fileSync != null && !fileSync.isEmpty()) {
                    deliverSyncPayloadToWeb(fileSync);
                } else {
                    String bgSync = getSharedPreferences(PREFS_NAME, MODE_PRIVATE).getString(KEY_PENDING_SYNC_JSON, "");
                    if (bgSync != null && !bgSync.isEmpty()) {
                        deliverSyncPayloadToWeb(bgSync);
                    }
                }
            };
            if (hasClip) {
                getBridge().getWebView().postDelayed(deliverSync, 280L);
            } else {
                getBridge().getWebView().post(deliverSync);
            }
        }
    }

    private long lastFocusClipCheckAt = 0L;

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus && getBridge() != null && getBridge().getWebView() != null) {
            long now = System.currentTimeMillis();
            if (!forceReadClipboardOnResume && now - lastFocusClipCheckAt < 250L) {
                return;
            }
            lastFocusClipCheckAt = now;
            final boolean wasForced = forceReadClipboardOnResume;
            forceReadClipboardOnResume = false;
            WebView wv = getBridge().getWebView();
            wv.post(() -> {
                deliverPendingClipToWeb();
                checkSystemClipboardFallback(wasForced);
            });
            // Island Work Profile cross-profile clipboard sync can lag 100-500ms after focus
            wv.postDelayed(() -> {
                if (hasWindowFocus()) {
                    deliverPendingClipToWeb();
                    checkSystemClipboardFallback(false);
                }
            }, 280L);
            wv.postDelayed(() -> {
                if (hasWindowFocus()) {
                    deliverPendingClipToWeb();
                    checkSystemClipboardFallback(false);
                }
            }, 650L);
        }
    }

    @Override
    public void onDestroy() {
        try {
            unregisterReceiver(clipReceiver);
        } catch (IllegalArgumentException ignored) {}
        super.onDestroy();
    }

    private void handleIncomingIntent(Intent intent) {
        if (intent == null) return;
        String text = intent.getStringExtra("clip_text");
        if (text == null || text.trim().isEmpty()) {
            String action = intent.getAction();
            if (Intent.ACTION_SEND.equals(action)) {
                CharSequence shared = intent.getCharSequenceExtra(Intent.EXTRA_TEXT);
                if (shared != null) text = shared.toString();
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && Intent.ACTION_PROCESS_TEXT.equals(action)) {
                CharSequence proc = intent.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT);
                if (proc != null) text = proc.toString();
            }
        }
        if (text != null && !text.trim().isEmpty()) {
            intent.removeExtra("clip_text");
            intent.removeExtra(Intent.EXTRA_TEXT);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                intent.removeExtra(Intent.EXTRA_PROCESS_TEXT);
            }
            if (!text.matches("(?s).*\\d.*")) {
                return;
            }
            storePendingClip(text);
            deliverPendingClipToWeb();
        } else if (intent.getBooleanExtra("from_copy_trigger", false)) {
            intent.removeExtra("from_copy_trigger");
            forceReadClipboardOnResume = true;
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().post(() -> {
                    checkSystemClipboardFallback(true);
                    forceReadClipboardOnResume = false;
                });
            }
        }
    }

    private void storePendingClip(String text) {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        prefs.edit()
            .putString(KEY_PENDING_CLIP, text)
            .apply();
    }

    private void deliverPendingClipToWeb() {
        deliverPendingClipToWeb(0);
    }

    private void deliverPendingClipToWeb(int attempt) {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        if (!prefs.getBoolean(KEY_AUTO_ENABLED, true)) return;

        String pending = prefs.getString(KEY_PENDING_CLIP, null);
        if (pending == null || pending.trim().isEmpty()) return;

        if (getBridge() == null || getBridge().getWebView() == null) return;
        WebView webView = getBridge().getWebView();
        String quoted = JSONObject.quote(pending);
        String js = "(function(){ return typeof window.receiveSunnyClip === 'function' ? window.receiveSunnyClip(" + quoted + ") : 'WAIT'; })();";
        webView.post(() -> webView.evaluateJavascript(js, value -> {
            if (value != null && value.contains("OK")) {
                prefs.edit().remove(KEY_PENDING_CLIP).apply();
            } else if ((value == null || value.contains("WAIT")) && attempt < 6) {
                webView.postDelayed(() -> deliverPendingClipToWeb(attempt + 1), 400L);
            }
        }));
    }

    private String readPendingSyncFile() {
        try {
            java.io.File qf = new java.io.File(getFilesDir(), "pending_sync_queue.jsonl");
            java.io.File f = (qf.exists() && qf.length() > 0)
                    ? qf
                    : new java.io.File(getFilesDir(), "pending_sync_payload.json");
            if (!f.exists() || f.length() == 0) return "";
            byte[] bytes = new byte[(int) f.length()];
            try (java.io.FileInputStream fis = new java.io.FileInputStream(f)) {
                int read = 0;
                while (read < bytes.length) {
                    int n = fis.read(bytes, read, bytes.length - read);
                    if (n < 0) break;
                    read += n;
                }
            }
            return new String(bytes, java.nio.charset.StandardCharsets.UTF_8);
        } catch (Exception e) {
            return "";
        }
    }

    private void clearPendingSyncFile() {
        try {
            java.io.File f = new java.io.File(getFilesDir(), "pending_sync_payload.json");
            if (f.exists()) f.delete();
            java.io.File qf = new java.io.File(getFilesDir(), "pending_sync_queue.jsonl");
            if (qf.exists()) qf.delete();
        } catch (Exception ignored) {}
    }

    private void deliverSyncPayloadToWeb(String payload) {
        if (getBridge() == null || getBridge().getWebView() == null) return;
        WebView webView = getBridge().getWebView();
        String quoted = JSONObject.quote(payload);
        String js = "(function(){ return typeof window.receiveSunnySyncPayload === 'function' ? window.receiveSunnySyncPayload(" + quoted + ") : 'WAIT'; })();";
        webView.post(() -> webView.evaluateJavascript(js, value -> {
            if (value != null && value.contains("OK")) {
                getSharedPreferences(PREFS_NAME, MODE_PRIVATE).edit().remove(KEY_PENDING_SYNC_JSON).apply();
                clearPendingSyncFile();
            }
        }));
    }

    private void checkSystemClipboardFallback(boolean force) {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        if (!prefs.getBoolean(KEY_AUTO_ENABLED, true)) return;

        ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
        if (cm == null || !cm.hasPrimaryClip()) return;
        ClipData clip = cm.getPrimaryClip();
        if (clip == null || clip.getItemCount() == 0) return;

        CharSequence cs = clip.getItemAt(0).coerceToText(this);
        if (cs == null) return;
        String text = cs.toString().trim();
        if (text.isEmpty()) return;

        long clipTime = 0L;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && clip.getDescription() != null) {
            clipTime = clip.getDescription().getTimestamp();
        }
        String lastClip = prefs.getString(KEY_LAST_CLIP, "");
        long lastClipTime = prefs.getLong(KEY_LAST_CLIP_TIME, 0L);
        boolean isNewTimestamp = clipTime > 0L && clipTime > lastClipTime;
        if (!isNewTimestamp && !force && prefs.getString(KEY_PENDING_CLIP, null) != null) return;
        if (!isNewTimestamp && text.equals(lastClip)) return;
        if (!force && clipTime > 0L && clipTime <= lastClipTime) return;
        if (!text.matches("(?s).*\\d.*")) return;

        if (getBridge() == null || getBridge().getWebView() == null) return;
        WebView webView = getBridge().getWebView();
        String quoted = JSONObject.quote(text);
        String js = "(function(){ return typeof window.receiveSunnyClip === 'function' ? window.receiveSunnyClip(" + quoted + ") : 'WAIT'; })();";
        final long finalClipTime = clipTime;
        webView.evaluateJavascript(js, value -> {
            if (value != null && value.contains("OK")) {
                SharedPreferences.Editor ed = prefs.edit().putString(KEY_LAST_CLIP, text);
                if (finalClipTime > 0L) ed.putLong(KEY_LAST_CLIP_TIME, finalClipTime);
                ed.apply();
            } else if (value == null || !value.contains("LOCKED")) {
                storePendingClip(text);
                webView.postDelayed(this::deliverPendingClipToWeb, 450L);
            }
        });
    }

    public static class CashCopyReceiver extends android.content.BroadcastReceiver {
        @Override
        public void onReceive(android.content.Context context, Intent intent) {
            if (intent == null) return;
            String txt = intent.getStringExtra("copyText");
            String cat = intent.getStringExtra("cat");
            if (txt == null || txt.isEmpty()) return;
            ClipboardManager cm = (ClipboardManager) context.getSystemService(CLIPBOARD_SERVICE);
            if (cm != null) {
                cm.setPrimaryClip(android.content.ClipData.newPlainText("Sunny Cash", txt));
                context.getSharedPreferences(PREFS_NAME, MODE_PRIVATE).edit()
                        .putString(KEY_LAST_CLIP, txt.trim())
                        .putLong(KEY_LAST_CLIP_TIME, System.currentTimeMillis() + 3000L)
                        .apply();
            }
            android.widget.Toast.makeText(
                    context,
                    "✅ " + (cat != null ? cat : "Cash") + " Punter Data Copied!",
                    android.widget.Toast.LENGTH_LONG
            ).show();
        }
    }
}
