package ch.j0bot.ploxi0n;

import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
import android.os.Looper;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.List;
import java.util.function.BiConsumer;
import org.json.JSONObject;

/*
 * ◷ la veille et la balade d'Android (2.1.0) : un service au premier plan, avec sa notification toujours visible (jamais en cachette).
 * Il écrit les mêmes lignes que l'iPhone (veille.jsonl, dans le dossier privé de l'app) : { t, la, lo, acc, v, c?, x?, r? } et les visites { a, d, la, lo, acc }.
 * Une visite : dix minutes dans le même rayon de 60 m. Une balade seule ne garde aucune trace.
 */
@SuppressLint("MissingPermission")
public class VeilleService extends Service implements LocationListener, SensorEventListener {
    static BiConsumer<String, JSONObject> dire = null;
    static double metres = 0; static boolean tourne = false;
    private static final Object VERROU = new Object();
    private Location der = null, ancre = null; private long depuis = 0; private boolean dit = false; private SensorManager sm;
    private double agit = 0, rota = 0; private int n = 0; private float pas0 = -1, pas = 0; private long tPas = 0;

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("ploxi0n.veille", Context.MODE_PRIVATE); }
    static File fichier(Context c) { return new File(c.getFilesDir(), "veille.jsonl"); }
    static void regler(Context c) {
        SharedPreferences p = prefs(c); Intent i = new Intent(c, VeilleService.class);
        if (p.getBoolean("actif", false) || p.getBoolean("balade", false)) c.startForegroundService(i); else c.stopService(i);
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent i, int f, int id) {
        try { if (Build.VERSION.SDK_INT >= 29) startForeground(31, notif(), ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION); else startForeground(31, notif()); } catch (Exception e) { stopSelf(); return START_NOT_STICKY; }   // Android refuse de repartir du fond sans « toujours » : on ne force pas
        SharedPreferences p = prefs(this); boolean fine = p.getBoolean("fine", true) || p.getBoolean("balade", false), capteurs = p.getBoolean("capteurs", false); LocationManager m = getSystemService(LocationManager.class);
        if (sm == null) sm = getSystemService(SensorManager.class);
        try {
            m.removeUpdates(this); sm.unregisterListener(this); String par = Build.VERSION.SDK_INT >= 31 && m.isProviderEnabled(LocationManager.FUSED_PROVIDER) ? LocationManager.FUSED_PROVIDER : m.isProviderEnabled(LocationManager.GPS_PROVIDER) && fine ? LocationManager.GPS_PROVIDER : LocationManager.NETWORK_PROVIDER;
            m.requestLocationUpdates(par, fine ? 4000 : 60000, fine ? 5 : 100, this, Looper.getMainLooper()); tourne = true;
        } catch (Exception e) { stopSelf(); return START_NOT_STICKY; }
        ecouter(Sensor.TYPE_STEP_COUNTER, 1_000_000); if (capteurs) { ecouter(Sensor.TYPE_LINEAR_ACCELERATION, 200_000); ecouter(Sensor.TYPE_GYROSCOPE, 200_000); }
        return START_STICKY;
    }
    private void ecouter(int t, int us) { Sensor s = sm.getDefaultSensor(t); if (s != null) try { sm.registerListener(this, s, us); } catch (Exception e) { /* l'activité physique est refusée : sans les pas */ } }

    private Notification notif() {
        NotificationManager n = getSystemService(NotificationManager.class); n.createNotificationChannel(new NotificationChannel("veille", "Veille et balade", NotificationManager.IMPORTANCE_LOW)); SharedPreferences p = prefs(this); boolean b = p.getBoolean("balade", false); String px = p.getString("ploxion", "mappion");
        PendingIntent i = PendingIntent.getActivity(this, 31, new Intent(Intent.ACTION_VIEW, Uri.parse("ploxi0n://px/" + Uri.encode(px)), this, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        String sous = Math.round(metres) + " m";
        if (b && p.contains("cLa") && der != null) { float[] r = new float[2]; Location.distanceBetween(der.getLatitude(), der.getLongitude(), Double.parseDouble(p.getString("cLa", "0")), Double.parseDouble(p.getString("cLo", "0")), r); sous += " · " + (r[0] < 25 ? "◎ tu y es : " + p.getString("cNom", "") : p.getString("cNom", "") + " " + Math.round(r[0]) + " m " + "↑↗→↘↓↙←↖".charAt((int) Math.round(((r[1] + 360) % 360) / 45) % 8)); }
        Notification.Builder o = new Notification.Builder(this, "veille").setSmallIcon(android.R.drawable.ic_menu_mylocation).setContentTitle(b ? p.getString("titre", "balade") : "La veille note où tu passes").setContentText(b ? sous : "sur ce téléphone seulement").setContentIntent(i).setOngoing(true).setOnlyAlertOnce(true);
        if (b) o.setUsesChronometer(true).setShowWhen(true).setWhen(p.getLong("debut", System.currentTimeMillis())); return o.build();
    }

    @Override
    public void onLocationChanged(Location l) {
        if (!l.hasAccuracy() || l.getAccuracy() >= 100) return; SharedPreferences p = prefs(this); long t = l.getTime();
        try {
            JSONObject o = new JSONObject().put("t", t).put("la", l.getLatitude()).put("lo", l.getLongitude()).put("acc", l.getAccuracy()).put("v", l.hasSpeed() ? Math.max(0, l.getSpeed()) : 0);
            boolean actif = p.getBoolean("actif", false);
            if (tPas > 0 && t > tPas) { double c = pas * 1000.0 / (t - tPas); if (c > 0) o.put("c", Math.round(c * 100) / 100.0); double v = o.getDouble("v"); o.put("m", c > 2.3 ? "course" : c > 0.4 ? "pied" : v > 7 ? "voiture" : v > 2 ? "velo" : "immobile"); } pas = 0; tPas = t;
            if (n > 0) { o.put("x", Math.round(agit / n * 1000) / 1000.0); o.put("r", Math.round(rota / n * 1000) / 1000.0); agit = rota = 0; n = 0; }
            if (actif) ecrire(o); if (dire != null) dire.accept("position", o);
            if (der != null && l.distanceTo(der) > Math.max(3, l.getAccuracy() / 3) && l.distanceTo(der) < 2000) metres += l.distanceTo(der);
            if (actif) visite(l, t);
        } catch (Exception e) { /* un point perdu */ }
        der = l; getSystemService(NotificationManager.class).notify(31, notif());
    }
    private void visite(Location l, long t) throws Exception {
        if (ancre == null || l.distanceTo(ancre) > 60 + l.getAccuracy()) {
            if (dit) { JSONObject v = new JSONObject().put("a", depuis).put("d", t).put("la", ancre.getLatitude()).put("lo", ancre.getLongitude()).put("acc", ancre.getAccuracy()); ecrire(v); if (dire != null) dire.accept("visite", v); }
            ancre = l; depuis = t; dit = false;
        } else if (!dit && t - depuis > 600_000) { dit = true; if (dire != null) dire.accept("visite", new JSONObject().put("a", depuis).put("la", ancre.getLatitude()).put("lo", ancre.getLongitude()).put("acc", ancre.getAccuracy())); }
    }
    private void ecrire(JSONObject o) throws Exception {
        synchronized (VERROU) {
            File f = fichier(this); try (FileOutputStream w = new FileOutputStream(f, true)) { w.write((o + "\n").getBytes(StandardCharsets.UTF_8)); }
            if (f.length() > 8_000_000) { List<String> l = Files.readAllLines(f.toPath()); Files.write(f.toPath(), l.subList(l.size() / 2, l.size())); }   // la seconde moitié (les mois récents)
        }
    }
    static List<String> lignes(Context c) throws Exception { synchronized (VERROU) { File f = fichier(c); return f.exists() ? Files.readAllLines(f.toPath()) : new java.util.ArrayList<>(); } }
    static void vider(Context c) { synchronized (VERROU) { fichier(c).delete(); } }

    @Override
    public void onSensorChanged(SensorEvent e) {
        if (e.sensor.getType() == Sensor.TYPE_STEP_COUNTER) { if (pas0 >= 0) pas += Math.max(0, e.values[0] - pas0); pas0 = e.values[0]; PloxiVeille.noterPas(this, e.values[0]); return; }
        double v = Math.sqrt(e.values[0] * e.values[0] + e.values[1] * e.values[1] + e.values[2] * e.values[2]); if (e.sensor.getType() == Sensor.TYPE_GYROSCOPE) rota += v; else { agit += v / SensorManager.GRAVITY_EARTH; n++; }
    }
    @Override public void onAccuracyChanged(Sensor s, int a) {} @Override public void onProviderEnabled(String p) {} @Override public void onProviderDisabled(String p) {} @Override public void onStatusChanged(String p, int s, Bundle b) {}
    @Override
    public void onDestroy() { tourne = false; try { getSystemService(LocationManager.class).removeUpdates(this); if (sm != null) sm.unregisterListener(this); if (dit && der != null) ecrire(new JSONObject().put("a", depuis).put("d", der.getTime()).put("la", ancre.getLatitude()).put("lo", ancre.getLongitude()).put("acc", ancre.getAccuracy())); } catch (Exception e) { /* */ } super.onDestroy(); }
}
