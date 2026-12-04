package com.sunny.numbertracker;

import android.app.Service;
import android.content.Intent;
import android.os.IBinder;

/**
 * Legacy MQTT service stub — sync is now 100% pure Firebase Realtime Database.
 */
public class SunnySyncService extends Service {
    public static final String ACTION_START = "com.sunny.numbertracker.SYNC_START";
    public static final String ACTION_STOP = "com.sunny.numbertracker.SYNC_STOP";
    public static final String ACTION_UPDATE_STATS = "com.sunny.numbertracker.UPDATE_STATS";
    public static final String ACTION_SYNC_RECEIVED = "com.sunny.numbertracker.SYNC_DATA_RECEIVED";

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        stopForeground(true);
        stopSelf();
        return START_NOT_STICKY;
    }
}
