package com.sunny.numbertracker;

import android.app.job.JobParameters;
import android.app.job.JobService;

/**
 * SunnyBackupJobService
 * --------------------------------------------------
 * Triggered automatically by Android OS JobScheduler whenever
 * internet becomes available after a missed 5:30 AM backup
 * (e.g., phone was off at 5:30 AM and turned on at 9-10 AM,
 * or mobile data / Wi-Fi was off at 5:30 AM).
 */
public class SunnyBackupJobService extends JobService {

    @Override
    public boolean onStartJob(final JobParameters params) {
        new Thread(() -> {
            boolean needsReschedule = false;
            try {
                needsReschedule = SunnyBackupReceiver.runCatchUpSync(
                        getApplicationContext(), "Internet On Catch-up");
            } catch (Exception ignored) {
                needsReschedule = true;
            }
            jobFinished(params, needsReschedule);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return true;
    }
}
