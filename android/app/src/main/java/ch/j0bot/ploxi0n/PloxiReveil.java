package ch.j0bot.ploxi0n;

import android.Manifest;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.Calendar;
import org.json.JSONArray;
import org.json.JSONObject;

/*
 * ☀ PloxiReveil sur Android (2.1.0) : une vraie alarme (AlarmManager.setAlarmClock), le contrat de l'iPhone.
 *   dispo() → { alarmkit, etat }   autoriser() → { etat }   poser({ id, h, m, jours, titre })   retirer({ id })
 * Elle sonne app fermée, en silencieux (le canal « alarme »), en mode veille, et revient après un redémarrage (ReveilSonne reçoit BOOT_COMPLETED).
 */
@CapacitorPlugin(name = "PloxiReveil", permissions = @Permission(alias = "notifs", strings = { "android.permission.POST_NOTIFICATIONS" }))
public class PloxiReveil extends Plugin {
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("ploxi0n.reveil", Context.MODE_PRIVATE); }

    private String etat() {
        AlarmManager a = getContext().getSystemService(AlarmManager.class);
        boolean exact = Build.VERSION.SDK_INT < 31 || a.canScheduleExactAlarms(), notifs = Build.VERSION.SDK_INT < 33 || getPermissionState("notifs") == PermissionState.GRANTED;
        return exact && notifs ? "oui" : Build.VERSION.SDK_INT >= 33 && getPermissionState("notifs") == PermissionState.DENIED ? "non" : "a-demander";
    }

    @PluginMethod
    public void dispo(PluginCall call) { JSObject o = new JSObject(); o.put("alarmkit", true); o.put("etat", etat()); call.resolve(o); }

    @PluginMethod
    public void autoriser(PluginCall call) { if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifs") != PermissionState.GRANTED) requestPermissionForAlias("notifs", call, "apres"); else apres(call); }

    @PermissionCallback
    private void apres(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 31 && !getContext().getSystemService(AlarmManager.class).canScheduleExactAlarms()) {
            try { getActivity().startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getContext().getPackageName()))); } catch (Exception e) { /* cet Android n'a pas la page */ }
        }
        JSObject o = new JSObject(); o.put("etat", etat()); call.resolve(o);
    }

    @PluginMethod
    public void poser(PluginCall call) {
        String id = call.getString("id", ""); if (id.isEmpty()) { call.reject("id : un UUID"); return; }
        try {
            JSArray jours = call.getArray("jours", new JSArray());
            JSONObject a = new JSONObject().put("h", call.getInt("h", 7)).put("m", call.getInt("m", 0)).put("jours", new JSONArray(jours.toString())).put("titre", call.getString("titre", "réveil"));
            prefs(getContext()).edit().putString(id, a.toString()).apply();
            JSObject o = new JSObject(); o.put("ok", planifier(getContext(), id, a)); call.resolve(o);
        } catch (Exception e) { call.reject("poser : " + e.getMessage()); }
    }

    @PluginMethod
    public void retirer(PluginCall call) {
        String id = call.getString("id", ""); prefs(getContext()).edit().remove(id).apply();
        getContext().getSystemService(AlarmManager.class).cancel(intention(getContext(), id));
        JSObject o = new JSObject(); o.put("ok", true); call.resolve(o);
    }

    static PendingIntent intention(Context c, String id) {
        return PendingIntent.getBroadcast(c, id.hashCode(), new Intent(c, ReveilSonne.class).setAction("ch.j0bot.ploxi0n.REVEIL").putExtra("id", id), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** la prochaine sonnerie, en ms (jours : 0 = dimanche … 6 ; vide = une fois) */
    static long prochaine(int h, int m, JSONArray jours, long maintenant) {
        for (int j = 0; j < 8; j++) {
            Calendar c = Calendar.getInstance(); c.setTimeInMillis(maintenant); c.add(Calendar.DATE, j); c.set(Calendar.HOUR_OF_DAY, h); c.set(Calendar.MINUTE, m); c.set(Calendar.SECOND, 0); c.set(Calendar.MILLISECOND, 0);
            if (c.getTimeInMillis() <= maintenant) continue;
            boolean bon = jours == null || jours.length() == 0; for (int k = 0; !bon && k < jours.length(); k++) bon = jours.optInt(k, -1) == c.get(Calendar.DAY_OF_WEEK) - 1;
            if (bon) return c.getTimeInMillis();
        }
        return 0;
    }

    static boolean planifier(Context c, String id, JSONObject a) {
        long t = prochaine(a.optInt("h"), a.optInt("m"), a.optJSONArray("jours"), System.currentTimeMillis()); AlarmManager g = c.getSystemService(AlarmManager.class);
        if (t == 0 || (Build.VERSION.SDK_INT >= 31 && !g.canScheduleExactAlarms())) return false;
        PendingIntent ouvrir = PendingIntent.getActivity(c, 1, new Intent(Intent.ACTION_VIEW, Uri.parse("ploxi0n://px/reveil"), c, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        g.setAlarmClock(new AlarmManager.AlarmClockInfo(t, ouvrir), intention(c, id)); return true;
    }
}
