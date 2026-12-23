package ch.j0bot.ploxi0n;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Person;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONObject;

/*
 * 🔔 la sonnette d'Android (2.2.0, docs/SONNETTE.md) : l'app fermée garde une question ouverte à TON boxion (« ecoute »), et sonne quand il répond. Ni Firebase, ni Google.
 * Un service au premier plan, avec sa notification toujours visible (jamais en cachette), seulement si la personne a dit « être joignable ». Pendant que l'app est devant, elle
 * écoute elle-même : le service se tait. L'adresse et la clé restent dans les réglages privés de l'app.
 */
public class SonnetteService extends Service {
    private static final int TEMOIN = 41; static volatile boolean devant = false;   // l'app est à l'écran (MainActivity)
    private volatile boolean vivant = false; private volatile HttpURLConnection lien = null; private Thread fil = null; private ConnectivityManager.NetworkCallback reseau = null; private final Object reveil = new Object();

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("ploxi0n.sonnette", Context.MODE_PRIVATE); }
    static void regler(Context c) {
        Intent i = new Intent(c, SonnetteService.class);
        try { if (prefs(c).getBoolean("active", false)) c.startForegroundService(i); else c.stopService(i); } catch (Exception e) { /* Android refuse au démarrage en arrière-plan : l'alarme de quart d'heure réessaie */ }
        PendingIntent p = PendingIntent.getBroadcast(c, TEMOIN, new Intent(c, Bouton.class).setAction("ch.j0bot.ploxi0n.SONNETTE_VERIFIER"), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE); AlarmManager a = c.getSystemService(AlarmManager.class);
        if (prefs(c).getBoolean("active", false)) a.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, System.currentTimeMillis() + 15 * 60000, p); else a.cancel(p);
    }
    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent i, int f, int id) {
        try { Notification n = temoin(); if (Build.VERSION.SDK_INT >= 34) startForeground(TEMOIN, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE); else startForeground(TEMOIN, n); } catch (Exception e) { stopSelf(); return START_NOT_STICKY; }
        if (fil == null) {
            vivant = true; fil = new Thread(this::ecouter, "sonnette"); fil.start();
            reseau = new ConnectivityManager.NetworkCallback() { @Override public void onAvailable(Network n) { reveiller(); } };   // un autre réseau : on n'attend pas la prochaine tentative
            try { getSystemService(ConnectivityManager.class).registerDefaultNetworkCallback(reseau); } catch (Exception e) { reseau = null; }
        }
        return START_STICKY;
    }
    @Override
    public void onDestroy() {
        vivant = false; HttpURLConnection l = lien; if (l != null) new Thread(l::disconnect).start(); synchronized (reveil) { reveil.notifyAll(); }
        if (reseau != null) try { getSystemService(ConnectivityManager.class).unregisterNetworkCallback(reseau); } catch (Exception e) { /* */ } super.onDestroy();
    }
    /** jusqu'où on a lu, l'app ou le service : rien ne sonne deux fois */
    static synchronized void vu(Context c, long n) { SharedPreferences p = prefs(c); if (n > p.getLong("n", 0)) p.edit().putLong("n", n).commit(); }
    private void reveiller() { synchronized (reveil) { reveil.notifyAll(); } }
    private void dormir(long ms) { synchronized (reveil) { try { reveil.wait(ms); } catch (InterruptedException e) { /* */ } } }

    private void ecouter() {
        int rate = 0; PowerManager.WakeLock eveil = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "ploxi0n:sonnette");
        while (vivant) {
            if (devant) { dormir(3000); rate = 0; continue; }
            SharedPreferences p = prefs(this);
            try {
                JSONObject r = demander(this, "GET", "/ecoute?id=" + Uri.encode(p.getString("id", "")) + "&de=" + p.getLong("n", 0) + "&attente=50", null, 65000); if (r == null) throw new Exception("pas de réponse");
                if (devant) continue;   // l'app est passée devant pendant qu'on attendait : c'est elle qui lit, et rien n'est perdu (n n'a pas bougé)
                rate = 0; JSONArray l = r.optJSONArray("l"); if (r.has("n")) vu(this, r.optLong("n"));
                if (l != null && l.length() > 0) { eveil.acquire(20000); for (int k = 0; k < l.length(); k++) try { recevoir(this, l.getJSONObject(k)); } catch (Exception e) { /* un message illisible ne bloque pas les autres */ } } else dormir(200);
            } catch (Exception e) { rate = Math.min(rate + 1, 9); dormir(Math.min(300000L, 1000L << rate)); }   // éteint, hors réseau : de plus en plus rarement, cinq minutes au plus
        }
    }
    /** une question au boxion ; null s'il ne répond pas 200 */
    private JSONObject demander(Context c, String methode, String chemin, JSONObject corps, int delai) throws Exception { HttpURLConnection h = ouvrir(c, methode, chemin, corps, delai); lien = h; try { return lire(h); } finally { lien = null; h.disconnect(); } }
    private static String sha(String s) throws Exception { StringBuilder o = new StringBuilder(); for (byte b : java.security.MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8))) o.append(String.format("%02x", b)); return o.toString(); }
    /** est-ce bien LUI ? En https, le certificat le dit. En http, 192.168.1.20 existe dans toutes les maisons : la preuve de docs/BOXION-V1.md d'abord, sans la clé */
    static void estLui(String url, String cle) throws Exception {
        if (url.startsWith("https://")) return; byte[] h = new byte[16]; new java.security.SecureRandom().nextBytes(h); StringBuilder d = new StringBuilder(); for (byte b : h) d.append(String.format("%02x", b));
        String e = sha(cle), hote = url.substring("http://".length()); HttpURLConnection c = (HttpURLConnection) new URL(url + "/healthz?qui=" + sha("ploxi-qui|" + e).substring(0, 12) + "&defi=" + d).openConnection(); c.setConnectTimeout(6000); c.setReadTimeout(6000); c.setInstanceFollowRedirects(false);
        try { JSONObject o = lire(c); if (o == null || !sha(sha("ploxi-chemin|" + e + "|" + d + "|" + hote)).equals(o.optString("preuve"))) throw new Exception("à cette adresse, ce n'est pas lui"); } finally { c.disconnect(); }
    }
    private static HttpURLConnection ouvrir(Context c, String methode, String chemin, JSONObject corps, int delai) throws Exception {
        SharedPreferences p = prefs(c); estLui(p.getString("url", ""), p.getString("cle", "")); HttpURLConnection h = (HttpURLConnection) new URL(p.getString("url", "") + "/px/boxion/sonnette" + chemin).openConnection(); h.setRequestMethod(methode); h.setConnectTimeout(10000); h.setReadTimeout(delai); h.setInstanceFollowRedirects(false);   // la clé ne suit jamais une redirection
        h.setRequestProperty("Authorization", "Bearer " + p.getString("cle", "")); h.setRequestProperty("X-Ploxi0n", "1"); h.setRequestProperty("Accept", "application/json");
        if (corps != null) { h.setDoOutput(true); h.setRequestProperty("Content-Type", "application/json"); h.getOutputStream().write(corps.toString().getBytes(StandardCharsets.UTF_8)); } return h;
    }
    private static JSONObject lire(HttpURLConnection h) throws Exception { if (h.getResponseCode() != 200) return null; try (InputStream s = h.getInputStream()) { java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream(); byte[] b = new byte[8192]; int n; while ((n = s.read(b)) > 0 && o.size() < 2_000_000) o.write(b, 0, n); return new JSONObject(o.toString("UTF-8")); } }

    // ---- ce qui arrive ----
    static void recevoir(Context c, JSONObject m) {
        String t = m.optString("type"); NotificationManager n = c.getSystemService(NotificationManager.class);
        if (t.equals("fin")) { n.cancel(m.optString("appel").hashCode()); oublier(c, m.optString("appel")); return; }
        if (t.equals("appel")) { if (!devant) sonner(c, m); return; }   // trop vieux : le boxion ne le donne plus (45 s)
        if (!t.equals("note")) return; NotificationChannel k = new NotificationChannel("boxion", "Ton boxion", NotificationManager.IMPORTANCE_DEFAULT); n.createNotificationChannel(k);
        String ouvrir = m.optString("ouvrir", ""); PendingIntent i = PendingIntent.getActivity(c, (int) m.optLong("n"), new Intent(Intent.ACTION_VIEW, Uri.parse(ouvrir.matches("[a-z0-9][a-z0-9-]{0,60}") ? "ploxi0n://px/" + ouvrir : "ploxi0n://"), c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        n.notify("note", (int) m.optLong("n"), new Notification.Builder(c, "boxion").setGroup("boxion").setSmallIcon(android.R.drawable.ic_popup_reminder).setContentTitle(m.optString("titre", "ploxi0n")).setContentText(m.optString("texte", "")).setStyle(new Notification.BigTextStyle().bigText(m.optString("texte", ""))).setContentIntent(i).setAutoCancel(true).build());
    }
    /** l'appel qui sonne en ce moment, s'il y en a un (deux minutes au plus) */
    static JSONObject sonne(Context c) { try { JSONObject o = new JSONObject(prefs(c).getString("sonne", "{}")); return o.has("appel") && System.currentTimeMillis() - o.optLong("le") < 120000 ? o : null; } catch (Exception e) { return null; } }
    static void oublier(Context c, String appel) { JSONObject o = sonne(c); if (o == null || o.optString("appel").equals(appel)) prefs(c).edit().remove("sonne").apply(); }
    private static Intent page(Context c, JSONObject m, boolean repondre) {
        return new Intent(Intent.ACTION_VIEW, Uri.parse("ploxi0n://px/appel").buildUpon().appendQueryParameter("sonne", m.optString("appel")).appendQueryParameter("repondu", repondre ? "1" : "0").build(), c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    }
    private static void sonner(Context c, JSONObject m) {
        try { prefs(c).edit().putString("sonne", new JSONObject().put("appel", m.optString("appel")).put("de", m.optString("de")).put("nom", m.optString("nom")).put("video", m.optBoolean("video")).put("le", System.currentTimeMillis()).toString()).apply(); } catch (Exception e) { /* */ }   // la page ne croit que ça, pas le lien
        NotificationManager n = c.getSystemService(NotificationManager.class); int id = m.optString("appel").hashCode(); String nom = m.optString("nom", "quelqu'un");
        NotificationChannel k = new NotificationChannel("appel", "Appels", NotificationManager.IMPORTANCE_HIGH); k.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE), new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE).build()); k.enableVibration(true); k.setVibrationPattern(new long[] { 0, 900, 700, 900, 700 }); n.createNotificationChannel(k);
        int f = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE; PendingIntent voir = PendingIntent.getActivity(c, id, page(c, m, false), f), oui = PendingIntent.getActivity(c, id + 1, page(c, m, true), f), non = PendingIntent.getBroadcast(c, id + 2, new Intent(c, Bouton.class).setAction("ch.j0bot.ploxi0n.SONNETTE_REFUSER").putExtra("appel", m.optString("appel")).putExtra("de", m.optString("de")), f);
        Notification.Builder o = new Notification.Builder(c, "appel").setGroup("appel").setSmallIcon(android.R.drawable.sym_action_call).setContentTitle(nom).setContentText((m.optBoolean("video") ? "appel vidéo" : "appel") + " de ploxi0n").setCategory(Notification.CATEGORY_CALL).setOngoing(true).setContentIntent(voir).setFullScreenIntent(voir, true).setTimeoutAfter(45000);
        if (Build.VERSION.SDK_INT >= 31) o.setStyle(Notification.CallStyle.forIncomingCall(new Person.Builder().setName(nom).setImportant(true).build(), non, oui)); else o.addAction(new Notification.Action.Builder(null, "refuser", non).build()).addAction(new Notification.Action.Builder(null, "répondre", oui).build());
        Notification x = o.build(); x.flags |= Notification.FLAG_INSISTENT; n.notify(id, x);
    }
    private Notification temoin() {
        NotificationChannel k = new NotificationChannel("sonnette", "Être joignable", NotificationManager.IMPORTANCE_MIN); getSystemService(NotificationManager.class).createNotificationChannel(k);
        PendingIntent i = PendingIntent.getActivity(this, TEMOIN, new Intent(Intent.ACTION_VIEW, Uri.parse("ploxi0n://px/appel"), this, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = new Notification.Builder(this, "sonnette").setGroup("sonnette"); /* chacune son groupe : sinon Android en fait un paquet, qui reste affiché quand l'appel est fini */ if (Build.VERSION.SDK_INT >= 31) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);   // visible tout de suite, pas dix secondes après
        return b.setSmallIcon(android.R.drawable.stat_sys_phone_call).setContentTitle("ton boxion peut te joindre").setContentText("appels et messages, sans Google").setContentIntent(i).setOngoing(true).build();
    }

    /* « refuser » sans ouvrir l'app ; le téléphone redémarré ; le quart d'heure : l'écoute tourne-t-elle toujours ? */
    public static class Bouton extends BroadcastReceiver {
        @Override
        public void onReceive(Context c, Intent i) {
            if (!String.valueOf(i.getAction()).endsWith("SONNETTE_REFUSER")) { if (prefs(c).getBoolean("active", false)) regler(c); return; }
            String appel = i.getStringExtra("appel"), de = i.getStringExtra("de"); if (appel == null) return; c.getSystemService(NotificationManager.class).cancel(appel.hashCode()); oublier(c, appel); PendingResult r = goAsync();
            new Thread(() -> { try { HttpURLConnection h = ouvrir(c, "POST", "/envoyer", new JSONObject().put("a", de).put("de", prefs(c).getString("id", "")).put("type", "fin").put("appel", appel).put("raison", "refusé"), 8000); h.getResponseCode(); h.disconnect(); } catch (Exception e) { /* l'autre verra « pas de réponse » */ } finally { r.finish(); } }).start();
        }
    }
}
