package com.sunny.numbertracker;

import android.accounts.Account;
import android.content.Context;
import android.content.SharedPreferences;

import com.google.android.gms.auth.GoogleAuthUtil;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.DataOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/**
 * DriveUploader
 * -------------------------------------------------
 * Silently uploads a JSON backup to the user's Google
 * Drive inside a folder named "SunnyTrackerBackup".
 *
 * Requires: play-services-auth (GoogleAuthUtil).
 * No extra SDK — uses Drive REST API v3 over HTTPS.
 * -------------------------------------------------
 */
public class DriveUploader {

    public static final String DRIVE_SCOPE =
            "oauth2:https://www.googleapis.com/auth/drive.file";

    private static final String PREFS_NAME        = "sunny_bridge_prefs";
    private static final String KEY_DRIVE_ACCOUNT = "drive_google_account";
    private static final String KEY_DRIVE_FOLDER  = "drive_folder_id";

    private static final String API_BASE = "https://www.googleapis.com";
    private static final String FOLDER_NAME = "SunnyTrackerBackup";
    private static final String BOUNDARY = "sunny_backup_boundary_xyz";

    // ---- Public API ------------------------------------------------

    /** Store which Google account the user chose. */
    public static void saveAccount(Context ctx, String accountName) {
        ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putString(KEY_DRIVE_ACCOUNT, accountName)
                // Reset cached folder id whenever account changes
                .remove(KEY_DRIVE_FOLDER)
                .apply();
    }

    /** Returns stored account name, or null if not connected. */
    public static String getStoredAccount(Context ctx) {
        return ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .getString(KEY_DRIVE_ACCOUNT, null);
    }

    public static void clearAccount(Context ctx) {
        ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .remove(KEY_DRIVE_ACCOUNT)
                .remove(KEY_DRIVE_FOLDER)
                .apply();
    }

    /**
     * Full silent upload. Throws on error (caller decides how to handle).
     * Must be called on a background thread (network + GoogleAuthUtil block).
     *
     * @return Drive file ID of the uploaded file.
     */
    public static String uploadBackup(Context ctx, String fileName, byte[] data)
            throws Exception {

        String accountName = getStoredAccount(ctx);
        if (accountName == null || accountName.isEmpty()) {
            throw new Exception("NO_ACCOUNT");
        }

        Account account = new Account(accountName, "com.google");

        // 1. Get a fresh OAuth2 access token (silent — no UI)
        String accessToken = GoogleAuthUtil.getToken(ctx, account, DRIVE_SCOPE);

        // 2. Find or create the SunnyTrackerBackup folder in Drive
        String folderId = getOrCreateFolder(ctx, accessToken);

        // 3. Delete existing file with the same name in that folder (avoid duplicates)
        deleteExistingFile(accessToken, folderId, fileName);

        // 4. Upload via multipart
        return uploadMultipart(accessToken, folderId, fileName, data);
    }

    // ---- Private helpers -------------------------------------------

    private static String getOrCreateFolder(Context ctx, String token) throws Exception {
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String cached = prefs.getString(KEY_DRIVE_FOLDER, null);
        if (cached != null && !cached.isEmpty()) return cached;

        // Search for existing folder
        String query = "mimeType='application/vnd.google-apps.folder'"
                + " and name='" + FOLDER_NAME + "'"
                + " and trashed=false";
        URL url = new URL(API_BASE + "/drive/v3/files"
                + "?q=" + java.net.URLEncoder.encode(query, "UTF-8")
                + "&fields=files(id)");
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestProperty("Authorization", "Bearer " + token);
        conn.setConnectTimeout(15000);
        conn.setReadTimeout(20000);

        JSONObject resp = readJson(conn);
        JSONArray files = resp.optJSONArray("files");
        String folderId = null;
        if (files != null && files.length() > 0) {
            folderId = files.getJSONObject(0).optString("id");
        }

        if (folderId == null || folderId.isEmpty()) {
            // Create the folder
            folderId = createFolder(token);
        }

        prefs.edit().putString(KEY_DRIVE_FOLDER, folderId).apply();
        return folderId;
    }

    private static String createFolder(String token) throws Exception {
        URL url = new URL(API_BASE + "/drive/v3/files");
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestMethod("POST");
        conn.setDoOutput(true);
        conn.setRequestProperty("Authorization", "Bearer " + token);
        conn.setRequestProperty("Content-Type", "application/json; charset=UTF-8");
        conn.setConnectTimeout(15000);
        conn.setReadTimeout(20000);

        JSONObject body = new JSONObject();
        body.put("name", FOLDER_NAME);
        body.put("mimeType", "application/vnd.google-apps.folder");
        byte[] bodyBytes = body.toString().getBytes(StandardCharsets.UTF_8);
        conn.setFixedLengthStreamingMode(bodyBytes.length);
        try (OutputStream os = conn.getOutputStream()) {
            os.write(bodyBytes);
        }

        JSONObject resp = readJson(conn);
        String id = resp.optString("id");
        if (id == null || id.isEmpty()) throw new Exception("Failed to create Drive folder");
        return id;
    }

    private static void deleteExistingFile(String token, String folderId, String fileName)
            throws Exception {
        String query = "name='" + fileName + "'"
                + " and '" + folderId + "' in parents"
                + " and trashed=false";
        URL url = new URL(API_BASE + "/drive/v3/files"
                + "?q=" + java.net.URLEncoder.encode(query, "UTF-8")
                + "&fields=files(id)");
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestProperty("Authorization", "Bearer " + token);
        conn.setConnectTimeout(10000);
        conn.setReadTimeout(15000);

        JSONObject resp = readJson(conn);
        JSONArray files = resp.optJSONArray("files");
        if (files == null) return;
        for (int i = 0; i < files.length(); i++) {
            String fileId = files.getJSONObject(i).optString("id");
            if (fileId != null && !fileId.isEmpty()) {
                URL del = new URL(API_BASE + "/drive/v3/files/" + fileId);
                HttpURLConnection dc = (HttpURLConnection) del.openConnection();
                dc.setRequestMethod("DELETE");
                dc.setRequestProperty("Authorization", "Bearer " + token);
                dc.setConnectTimeout(10000);
                dc.getResponseCode(); // fire and ignore
                dc.disconnect();
            }
        }
    }

    private static String uploadMultipart(String token, String folderId,
                                          String fileName, byte[] data) throws Exception {
        URL url = new URL(API_BASE
                + "/upload/drive/v3/files?uploadType=multipart&fields=id");
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestMethod("POST");
        conn.setDoOutput(true);
        conn.setRequestProperty("Authorization", "Bearer " + token);
        conn.setRequestProperty("Content-Type",
                "multipart/related; boundary=" + BOUNDARY);
        conn.setConnectTimeout(20000);
        conn.setReadTimeout(30000);

        // Build multipart body
        JSONObject meta = new JSONObject();
        meta.put("name", fileName);
        meta.put("mimeType", "application/json");
        JSONArray parents = new JSONArray();
        parents.put(folderId);
        meta.put("parents", parents);
        byte[] metaBytes = meta.toString().getBytes(StandardCharsets.UTF_8);

        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        DataOutputStream dos = new DataOutputStream(bos);
        dos.writeBytes("--" + BOUNDARY + "\r\n");
        dos.writeBytes("Content-Type: application/json; charset=UTF-8\r\n\r\n");
        dos.write(metaBytes);
        dos.writeBytes("\r\n--" + BOUNDARY + "\r\n");
        dos.writeBytes("Content-Type: application/json\r\n\r\n");
        dos.write(data);
        dos.writeBytes("\r\n--" + BOUNDARY + "--");
        dos.flush();
        byte[] body = bos.toByteArray();

        conn.setFixedLengthStreamingMode(body.length);
        try (OutputStream os = conn.getOutputStream()) {
            os.write(body);
        }

        JSONObject resp = readJson(conn);
        String id = resp.optString("id");
        if (id == null || id.isEmpty()) throw new Exception("Upload failed: " + resp);
        return id;
    }

    private static JSONObject readJson(HttpURLConnection conn) throws Exception {
        int code = conn.getResponseCode();
        InputStream is = code >= 400 ? conn.getErrorStream() : conn.getInputStream();
        ByteArrayOutputStream buf = new ByteArrayOutputStream();
        byte[] tmp = new byte[4096];
        int n;
        while ((n = is.read(tmp)) != -1) buf.write(tmp, 0, n);
        is.close();
        conn.disconnect();
        String raw = buf.toString("UTF-8");
        return new JSONObject(raw.isEmpty() ? "{}" : raw);
    }
}
