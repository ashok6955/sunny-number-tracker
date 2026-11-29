package com.sunny.numbertracker;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/**
 * OneDriveUploader
 * -------------------------------------------------
 * Connects Microsoft OneDrive via OAuth 2.0 Device Code Flow
 * and silently uploads JSON backups to /SunnyTrackerBackup/
 * using refresh_token + Microsoft Graph REST API.
 * -------------------------------------------------
 */
public class OneDriveUploader {

    private static final String PREFS_NAME = "sunny_bridge_prefs";
    private static final String KEY_CLIENT_ID = "onedrive_client_id";
    private static final String KEY_REFRESH_TOKEN = "onedrive_refresh_token";
    private static final String KEY_ACCESS_TOKEN = "onedrive_access_token";
    private static final String KEY_EXPIRES_AT = "onedrive_expires_at";
    private static final String KEY_ACCOUNT = "onedrive_account";

    private static final String TENANT_BASE = "https://login.microsoftonline.com/common/oauth2/v2.0";
    private static final String GRAPH_BASE = "https://graph.microsoft.com/v1.0";
    private static final String SCOPE = "Files.ReadWrite offline_access User.Read";
    private static final String FOLDER_NAME = "SunnyTrackerBackup";

    public static String getStoredClientId(Context ctx) {
        return ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .getString(KEY_CLIENT_ID, "");
    }

    public static String getStoredAccount(Context ctx) {
        return ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .getString(KEY_ACCOUNT, null);
    }

    public static boolean isConnected(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String rt = p.getString(KEY_REFRESH_TOKEN, null);
        String cid = p.getString(KEY_CLIENT_ID, "");
        return rt != null && !rt.isEmpty() && cid != null && !cid.isEmpty();
    }

    public static String getStatusJson(Context ctx) {
        try {
            JSONObject obj = new JSONObject();
            boolean conn = isConnected(ctx);
            String acc = getStoredAccount(ctx);
            obj.put("connected", conn);
            obj.put("account", acc != null ? acc : "");
            obj.put("clientId", getStoredClientId(ctx));
            return obj.toString();
        } catch (Exception e) {
            return "{\"connected\":false,\"account\":\"\",\"clientId\":\"\"}";
        }
    }

    public static void clearAccount(Context ctx) {
        ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .remove(KEY_REFRESH_TOKEN)
                .remove(KEY_ACCESS_TOKEN)
                .remove(KEY_EXPIRES_AT)
                .remove(KEY_ACCOUNT)
                .apply();
    }

    public static JSONObject startDeviceCode(Context ctx, String clientId) throws Exception {
        String cleanId = clientId != null ? clientId.trim() : "";
        if (cleanId.isEmpty()) throw new Exception("Client ID required");
        ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putString(KEY_CLIENT_ID, cleanId)
                .apply();

        String body = "client_id=" + URLEncoder.encode(cleanId, "UTF-8")
                + "&scope=" + URLEncoder.encode(SCOPE, "UTF-8");
        return postForm(TENANT_BASE + "/devicecode", body);
    }

    public static boolean pollForToken(Context ctx, String clientId, String deviceCode, int intervalSec, int expiresInSec) throws Exception {
        long deadline = System.currentTimeMillis() + Math.min(expiresInSec, 300) * 1000L;
        int waitMs = Math.max(intervalSec, 3) * 1000;
        while (System.currentTimeMillis() < deadline) {
            Thread.sleep(waitMs);
            String body = "grant_type=" + URLEncoder.encode("urn:ietf:params:oauth:grant-type:device_code", "UTF-8")
                    + "&client_id=" + URLEncoder.encode(clientId, "UTF-8")
                    + "&device_code=" + URLEncoder.encode(deviceCode, "UTF-8");
            JSONObject resp = postFormAllowError(TENANT_BASE + "/token", body);
            if (resp.has("access_token") && resp.has("refresh_token")) {
                saveTokens(ctx, resp);
                String email = fetchUserEmail(resp.getString("access_token"));
                ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                        .edit()
                        .putString(KEY_ACCOUNT, email)
                        .apply();
                return true;
            }
            String err = resp.optString("error", "");
            if ("authorization_pending".equals(err) || "slow_down".equals(err)) {
                if ("slow_down".equals(err)) waitMs += 2000;
                continue;
            }
            throw new Exception(resp.optString("error_description", err));
        }
        return false;
    }

    public static void uploadBackup(Context ctx, String fileName, byte[] data) throws Exception {
        if (!isConnected(ctx)) throw new Exception("ONEDRIVE_NOT_CONNECTED");
        String token = getValidAccessToken(ctx);
        String encodedPath = URLEncoder.encode(FOLDER_NAME, "UTF-8") + "/" + URLEncoder.encode(fileName, "UTF-8");
        URL url = new URL(GRAPH_BASE + "/me/drive/root:/" + encodedPath + ":/content");
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestMethod("PUT");
        conn.setRequestProperty("Authorization", "Bearer " + token);
        conn.setRequestProperty("Content-Type", "application/json");
        conn.setDoOutput(true);
        conn.setConnectTimeout(15000);
        conn.setReadTimeout(30000);
        try (OutputStream os = conn.getOutputStream()) {
            os.write(data);
        }
        int code = conn.getResponseCode();
        if (code < 200 || code >= 300) {
            String err = readStream(conn.getErrorStream());
            throw new Exception("OneDrive HTTP " + code + ": " + err);
        }
    }

    private static String getValidAccessToken(Context ctx) throws Exception {
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String cached = prefs.getString(KEY_ACCESS_TOKEN, null);
        long exp = prefs.getLong(KEY_EXPIRES_AT, 0L);
        if (cached != null && !cached.isEmpty() && System.currentTimeMillis() < exp - 60000L) {
            return cached;
        }
        String clientId = prefs.getString(KEY_CLIENT_ID, "");
        String refreshToken = prefs.getString(KEY_REFRESH_TOKEN, "");
        if (clientId.isEmpty() || refreshToken.isEmpty()) {
            throw new Exception("ONEDRIVE_NO_TOKEN");
        }
        String body = "client_id=" + URLEncoder.encode(clientId, "UTF-8")
                + "&grant_type=refresh_token"
                + "&refresh_token=" + URLEncoder.encode(refreshToken, "UTF-8")
                + "&scope=" + URLEncoder.encode(SCOPE, "UTF-8");
        JSONObject resp = postForm(TENANT_BASE + "/token", body);
        saveTokens(ctx, resp);
        return resp.getString("access_token");
    }

    private static void saveTokens(Context ctx, JSONObject resp) throws Exception {
        String access = resp.getString("access_token");
        String refresh = resp.optString("refresh_token", "");
        long expiresIn = resp.optLong("expires_in", 3600L);
        SharedPreferences.Editor ed = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit();
        ed.putString(KEY_ACCESS_TOKEN, access);
        ed.putLong(KEY_EXPIRES_AT, System.currentTimeMillis() + expiresIn * 1000L);
        if (!refresh.isEmpty()) ed.putString(KEY_REFRESH_TOKEN, refresh);
        ed.apply();
    }

    private static String fetchUserEmail(String accessToken) {
        try {
            URL url = new URL(GRAPH_BASE + "/me");
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setRequestProperty("Authorization", "Bearer " + accessToken);
            conn.setConnectTimeout(10000);
            conn.setReadTimeout(10000);
            if (conn.getResponseCode() == 200) {
                JSONObject me = new JSONObject(readStream(conn.getInputStream()));
                String mail = me.optString("userPrincipalName", "");
                if (mail.isEmpty()) mail = me.optString("mail", "OneDrive");
                return mail;
            }
        } catch (Exception ignored) {}
        return "OneDrive Connected";
    }

    private static JSONObject postForm(String urlStr, String formBody) throws Exception {
        JSONObject res = postFormAllowError(urlStr, formBody);
        if (res.has("error") && !res.has("access_token") && !res.has("device_code")) {
            throw new Exception(res.optString("error_description", res.optString("error")));
        }
        return res;
    }

    private static JSONObject postFormAllowError(String urlStr, String formBody) throws Exception {
        URL url = new URL(urlStr);
        HttpURLConnection conn = (HttpURLConnection) url.openConnection();
        conn.setRequestMethod("POST");
        conn.setRequestProperty("Content-Type", "application/x-www-form-urlencoded");
        conn.setDoOutput(true);
        conn.setConnectTimeout(15000);
        conn.setReadTimeout(20000);
        try (OutputStream os = conn.getOutputStream()) {
            os.write(formBody.getBytes(StandardCharsets.UTF_8));
        }
        int code = conn.getResponseCode();
        InputStream is = (code >= 200 && code < 300) ? conn.getInputStream() : conn.getErrorStream();
        return new JSONObject(readStream(is));
    }

    private static String readStream(InputStream is) throws Exception {
        if (is == null) return "";
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        int n;
        while ((n = is.read(buf)) != -1) bos.write(buf, 0, n);
        return bos.toString("UTF-8");
    }
}
