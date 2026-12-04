package com.sunny.numbertracker;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

public class SunnyBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action) && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            return;
        }
        // Re-schedule the daily 5:30 AM auto-backup alarm & catch up if missed after reboot
        SunnyBackupReceiver.scheduleNextAlarm(context);
        SunnyBackupReceiver.triggerCatchUpIfMissed(context, "Phone On Catch-up");
    }
}
