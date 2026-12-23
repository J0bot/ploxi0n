package ch.j0bot.ploxi0n;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import java.util.Map;
import org.json.JSONObject;

/* ☀ l'alarme arrive ici (app fermée ou non) : la notification qui sonne sans s'arrêter, avec « arrêter » et « encore 9 min » ; après un redémarrage, tout est reposé */
public class ReveilSonne extends BroadcastReceiver {
    static final String CANAL = "reveil";

    @Override
    public void onReceive(Context c, Intent i) {
        SharedPreferences p = PloxiReveil.prefs(c); String action = String.valueOf(i.getAction()), id = i.getStringExtra("id"); NotificationManager n = c.getSystemService(NotificationManager.class);
        if (action.equals(Intent.ACTION_BOOT_COMPLETED) || action.equals(Intent.ACTION_MY_PACKAGE_REPLACED) || action.equals(Intent.ACTION_TIMEZONE_CHANGED) || action.equals(AlarmManager.ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED)) {
            for (Map.Entry<String, ?> e : p.getAll().entrySet()) try { PloxiReveil.planifier(c, e.getKey(), new JSONObject(String.valueOf(e.getValue()))); } catch (Exception x) { /* une alarme illisible ne bloque pas les autres */ }
            return;
        }
        if (id == null) return;
        if (action.endsWith(".ARRETER")) { n.cancel(id.hashCode()); return; }
        if (action.endsWith(".ENCORE")) {
            n.cancel(id.hashCode()); AlarmManager g = c.getSystemService(AlarmManager.class); long t = System.currentTimeMillis() + 9 * 60000;
            PendingIntent s = PendingIntent.getBroadcast(c, id.hashCode() + 1, new Intent(c, ReveilSonne.class).setAction("ch.j0bot.ploxi0n.REVEIL").putExtra("id", id).putExtra("encore", true), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            try { g.setAlarmClock(new AlarmManager.AlarmClockInfo(t, s), s); } catch (SecurityException e) { /* le droit a été retiré */ } return;
        }
        String titre = "réveil";
        try {
            JSONObject a = new JSONObject(p.getString(id, "{}")); titre = a.optString("titre", titre);
            if (!i.getBooleanExtra("encore", false)) { if (a.optJSONArray("jours") != null && a.optJSONArray("jours").length() > 0) PloxiReveil.planifier(c, id, a); else p.edit().remove(id).apply(); }
        } catch (Exception e) { /* */ }
        NotificationChannel k = new NotificationChannel(CANAL, "Réveil", NotificationManager.IMPORTANCE_HIGH);
        k.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM), new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build()); k.enableVibration(true); k.setBypassDnd(true); n.createNotificationChannel(k);
        PendingIntent ouvrir = PendingIntent.getActivity(c, id.hashCode(), new Intent(Intent.ACTION_VIEW, Uri.parse("ploxi0n://px/reveil"), c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification o = new Notification.Builder(c, CANAL).setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle("☀ " + titre).setContentText("ploxi0n").setCategory(Notification.CATEGORY_ALARM).setOngoing(true).setContentIntent(ouvrir).setFullScreenIntent(ouvrir, true)
                .setTimeoutAfter(10 * 60000).addAction(bouton(c, id, ".ENCORE", "encore 9 min")).addAction(bouton(c, id, ".ARRETER", "arrêter")).build();
        o.flags |= Notification.FLAG_INSISTENT; n.notify(id.hashCode(), o);
    }

    private static Notification.Action bouton(Context c, String id, String suite, String texte) {
        PendingIntent p = PendingIntent.getBroadcast(c, (id + suite).hashCode(), new Intent(c, ReveilSonne.class).setAction("ch.j0bot.ploxi0n" + suite).putExtra("id", id), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new Notification.Action.Builder(null, texte, p).build();
    }
}
