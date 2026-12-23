package ch.j0bot.ploxi0n;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.media.MediaRecorder;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.util.DisplayMetrics;
import java.io.File;
import java.util.function.Consumer;

/* ▣ filmer l'écran (2.1.0) : au premier plan, avec sa notification ; Android montre lui-même la fenêtre « partager l'écran ? » avant */
public class FilmService extends Service {
    static Consumer<String> suite = null;   // reçoit null quand ça filme, sinon l'erreur
    static File film = null; static boolean filme = false;
    private MediaProjection p = null; private VirtualDisplay e = null; private MediaRecorder r = null;
    @Override public IBinder onBind(Intent i) { return null; }
    @Override
    @SuppressWarnings("deprecation")
    public int onStartCommand(Intent i, int f, int id) {
        try {
            boolean micro = i.getBooleanExtra("micro", false); getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel("film", "Filmer l'écran", NotificationManager.IMPORTANCE_LOW)); Notification n = new Notification.Builder(this, "film").setSmallIcon(android.R.drawable.presence_video_online).setContentTitle("ploxi0n filme l'écran").setOngoing(true).build();
            if (Build.VERSION.SDK_INT >= 29) startForeground(32, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION | (micro && Build.VERSION.SDK_INT >= 30 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE : 0)); else startForeground(32, n);
            p = getSystemService(MediaProjectionManager.class).getMediaProjection(i.getIntExtra("code", 0), i.getParcelableExtra("data")); p.registerCallback(new MediaProjection.Callback() { @Override public void onStop() { fermer(); stopSelf(); } }, new Handler(Looper.getMainLooper()));
            DisplayMetrics m = getResources().getDisplayMetrics(); double k = Math.min(1, 1920.0 / Math.max(m.widthPixels, m.heightPixels)); int l = (int) (m.widthPixels * k) / 2 * 2, h = (int) (m.heightPixels * k) / 2 * 2; File d = new File(getCacheDir(), "films"); d.mkdirs(); film = new File(d, "film-" + System.currentTimeMillis() + ".mp4");
            r = Build.VERSION.SDK_INT >= 31 ? new MediaRecorder(this) : new MediaRecorder(); if (micro) r.setAudioSource(MediaRecorder.AudioSource.MIC); r.setVideoSource(MediaRecorder.VideoSource.SURFACE); r.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4); r.setVideoEncoder(MediaRecorder.VideoEncoder.H264); if (micro) { r.setAudioEncoder(MediaRecorder.AudioEncoder.AAC); r.setAudioSamplingRate(44100); r.setAudioEncodingBitRate(96000); }
            r.setVideoSize(l, h); r.setVideoFrameRate(30); r.setVideoEncodingBitRate(6_000_000); r.setOutputFile(film.getAbsolutePath()); r.prepare(); e = p.createVirtualDisplay("ploxi0n", l, h, m.densityDpi, DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR, r.getSurface(), null, null); r.start(); filme = true; dire(null);
        } catch (Exception x) { fermer(); dire(String.valueOf(x.getMessage())); stopSelf(); }
        return START_NOT_STICKY;
    }
    private static void dire(String s) { Consumer<String> f = suite; suite = null; if (f != null) f.accept(s); }
    private void fermer() { filme = false; if (r != null) { try { r.stop(); } catch (RuntimeException x) { if (film != null) film.delete(); } r.release(); r = null; } if (e != null) { e.release(); e = null; } if (p != null) { MediaProjection q = p; p = null; q.stop(); } }
    @Override public void onDestroy() { fermer(); Consumer<String> f = suite; suite = null; if (f != null) f.accept(null); super.onDestroy(); }
}
