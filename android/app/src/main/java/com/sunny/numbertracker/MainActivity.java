package com.sunny.numbertracker;

import android.Manifest;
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
                String payload = intent.getStringExtra("payload");
                if (payload != null && !payload.isEmpty()) {
                    deliverSyncPayloadToWeb(payload);
                }
            }
        }
    };

    public class SunnyNativeBridge {
        @JavascriptInterface
        public void returnToPreviousApp() {
            runOnUiThread(() -> moveTaskToBack(true));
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
                        "Google Drive / WhatsApp में बैकअप सेव करें"
                );
                chooser.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
                runOnUiThread(() -> startActivity(chooser));
                return true;
            } catch (Exception e) {
                return false;
            }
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
        public String consumePendingBackgroundSync() {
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

        /**
         * JS can read the auto-backup schedule setting.
         * Returns JSON: {"enabled":true,"hour":6,"min":0}
         */
        @JavascriptInterface
        public String getAutoBackupSettings() {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
            boolean en = prefs.getBoolean("auto_backup_enabled", true);
            int h    = prefs.getInt("auto_backup_hour", 6);
            int m    = prefs.getInt("auto_backup_min",  0);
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
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().addJavascriptInterface(new SunnyNativeBridge(), "SunnyNativeBridge");
        }
        IntentFilter filter = new IntentFilter(ACTION_CLIP_COPIED);
        filter.addAction(SunnySyncService.ACTION_SYNC_RECEIVED);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(clipReceiver, filter, Context.RECEIVER_EXPORTED);
        } else {
            registerReceiver(clipReceiver, filter);
        }
        handleIncomingIntent(getIntent());
        // Schedule daily 6 AM auto-backup (safe to call repeatedly — always overwrites)
        SunnyBackupReceiver.scheduleNextAlarm(this);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handleIncomingIntent(intent);
    }

    private boolean forceReadClipboardOnResume = false;

    @Override
    public void onResume() {
        super.onResume();
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().post(() -> {
                deliverPendingClipToWeb();
                String bgSync = getSharedPreferences(PREFS_NAME, MODE_PRIVATE).getString(KEY_PENDING_SYNC_JSON, "");
                if (bgSync != null && !bgSync.isEmpty()) {
                    deliverSyncPayloadToWeb(bgSync);
                }
            });
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus && getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().post(() -> {
                deliverPendingClipToWeb();
                checkSystemClipboardFallback(forceReadClipboardOnResume);
                forceReadClipboardOnResume = false;
            });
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
            if (!text.matches("(?s).*\\d.*")) {
                return;
            }
            storePendingClip(text);
            deliverPendingClipToWeb();
        } else if (intent.getBooleanExtra("from_copy_trigger", false)) {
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
            .putString(KEY_LAST_CLIP, text.trim())
            .apply();
    }

    private void deliverPendingClipToWeb() {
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
            }
        }));
    }

    private void deliverSyncPayloadToWeb(String payload) {
        if (getBridge() == null || getBridge().getWebView() == null) return;
        WebView webView = getBridge().getWebView();
        String quoted = JSONObject.quote(payload);
        String js = "(function(){ return typeof window.receiveSunnySyncPayload === 'function' ? window.receiveSunnySyncPayload(" + quoted + ") : 'WAIT'; })();";
        webView.post(() -> webView.evaluateJavascript(js, value -> {
            if (value != null && value.contains("OK")) {
                getSharedPreferences(PREFS_NAME, MODE_PRIVATE).edit().remove(KEY_PENDING_SYNC_JSON).apply();
            }
        }));
    }

    private void checkSystemClipboardFallback(boolean force) {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        if (!prefs.getBoolean(KEY_AUTO_ENABLED, true)) return;
        if (!force && prefs.getString(KEY_PENDING_CLIP, null) != null) return;

        ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
        if (cm == null || !cm.hasPrimaryClip()) return;
        ClipData clip = cm.getPrimaryClip();
        if (clip == null || clip.getItemCount() == 0) return;

        CharSequence cs = clip.getItemAt(0).coerceToText(this);
        if (cs == null) return;
        String text = cs.toString().trim();
        if (text.isEmpty()) return;

        String lastClip = prefs.getString(KEY_LAST_CLIP, "");
        if (!force && text.equals(lastClip)) return;
        if (!text.matches("(?s).*\\d.*")) return;

        if (getBridge() == null || getBridge().getWebView() == null) return;
        WebView webView = getBridge().getWebView();
        String quoted = JSONObject.quote(text);
        String js = "(function(){ return typeof window.receiveSunnyClip === 'function' ? window.receiveSunnyClip(" + quoted + ") : 'WAIT'; })();";
        webView.evaluateJavascript(js, value -> {
            if (value != null && value.contains("OK")) {
                prefs.edit().putString(KEY_LAST_CLIP, text).apply();
            } else if (force) {
                storePendingClip(text);
            }
        });
    }
}
