package ch.j0bot.ploxi0n;

import static ch.j0bot.ploxi0n.PloxiAppareil.o;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.location.Address;
import android.location.Geocoder;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.List;
import java.util.Map;
import org.json.JSONObject;

/* ◎ PloxiLieux sur Android (2.1.0) : chercher une adresse, et prévenir en arrivant ou en partant, app fermée. Le chemin se demande à l'app de cartes du téléphone. */
@SuppressLint("MissingPermission")
@CapacitorPlugin(name = "PloxiLieux", permissions = { @Permission(alias = "lieu", strings = { Manifest.permission.ACCESS_FINE_LOCATION }), @Permission(alias = "toujours", strings = { "android.permission.ACCESS_BACKGROUND_LOCATION" }), @Permission(alias = "notifs", strings = { "android.permission.POST_NOTIFICATIONS" }) })
public class PloxiLieux extends Plugin {
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("ploxi0n.lieux", Context.MODE_PRIVATE); }
    private boolean a(String p) { return getContext().checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }

    @PluginMethod
    @SuppressWarnings("deprecation")
    public void chercher(PluginCall c) {
        String q = c.getString("q", ""); if (q.isEmpty()) { c.reject("chercher : quoi ?"); return; } if (!Geocoder.isPresent()) { c.reject("ce téléphone ne sait pas chercher une adresse"); return; }
        execute(() -> {
            try {
                JSObject p = c.getObject("autour"); double r = Math.min(100000, Math.max(200, c.getDouble("rayon", 3000.0))) / 111000; Geocoder g = new Geocoder(getContext()); List<Address> l = p == null ? g.getFromLocationName(q, 20) : g.getFromLocationName(q, 20, p.optDouble("lat") - r, p.optDouble("lng") - r, p.optDouble("lat") + r, p.optDouble("lng") + r); JSArray s = new JSArray();
                if (l != null) for (Address x : l) s.put(o("nom", x.getFeatureName() == null ? "" : x.getFeatureName(), "adresse", x.getMaxAddressLineIndex() >= 0 ? x.getAddressLine(0) : "", "tel", x.getPhone() == null ? "" : x.getPhone(), "site", x.getUrl() == null ? "" : x.getUrl(), "lat", x.getLatitude(), "lng", x.getLongitude())); c.resolve(o("lieux", s));
            } catch (Exception e) { c.reject("chercher : " + e.getMessage()); }
        });
    }
    @PluginMethod
    public void chemin(PluginCall c) {
        JSObject v = c.getObject("vers"); if (v == null) { c.reject("chemin : vers où ?"); return; } String p = v.optDouble("lat") + "," + v.optDouble("lng");
        try { getActivity().startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("geo:" + p + "?q=" + p))); c.resolve(o("ouvert", true)); } catch (Exception e) { c.reject("aucune app de cartes ici"); }
    }

    @PluginMethod
    public void prevenir(PluginCall c) { if (c.getString("id", "").isEmpty() || c.getDouble("lat") == null || c.getDouble("lng") == null) { c.reject("prevenir : id, lat, lng"); return; } demander(c); }
    @PermissionCallback
    private void demander(PluginCall c) {
        String[][] l = { { "lieu", Manifest.permission.ACCESS_FINE_LOCATION, "23" }, { "notifs", "android.permission.POST_NOTIFICATIONS", "33" }, { "toujours", "android.permission.ACCESS_BACKGROUND_LOCATION", "29" } };
        for (String[] x : l) if (Build.VERSION.SDK_INT >= Integer.parseInt(x[2]) && !a(x[1])) { if (Boolean.TRUE.equals(c.getBoolean("__" + x[0], false))) { c.reject(x[0].equals("notifs") ? "notifications refusées" : "la position « toujours » est nécessaire pour prévenir app fermée : Réglages › Applications › ploxi0n"); return; } c.getData().put("__" + x[0], true); requestPermissionForAlias(x[0], c, "demander"); return; }
        try {
            String id = c.getString("id"); JSONObject z = new JSONObject().put("lat", c.getDouble("lat")).put("lng", c.getDouble("lng")).put("rayon", Math.min(5000, Math.max(100, c.getDouble("rayon", 150.0)))).put("titre", c.getString("titre", "tu y es")).put("texte", c.getString("texte", "")).put("partant", Boolean.TRUE.equals(c.getBoolean("partant", false))).put("toujours", Boolean.TRUE.equals(c.getBoolean("toujours", false))).put("ploxion", c.getString("ploxion", "mappion"));
            prefs(getContext()).edit().putString(id, z.toString()).apply(); poser(getContext(), id, z); c.resolve(o("id", id));
        } catch (Exception e) { c.reject("prevenir : " + e.getMessage()); }
    }
    static PendingIntent intention(Context c, String id) { return PendingIntent.getBroadcast(c, ("lieu." + id).hashCode(), new Intent(c, Arrivee.class).setAction("ch.j0bot.ploxi0n.LIEU").setData(Uri.parse("lieu:" + Uri.encode(id))), PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0)); }
    static void poser(Context c, String id, JSONObject z) { c.getSystemService(LocationManager.class).addProximityAlert(z.optDouble("lat"), z.optDouble("lng"), (float) z.optDouble("rayon", 150), -1, intention(c, id)); }
    @PluginMethod public void prevus(PluginCall c) { JSArray l = new JSArray(); for (Map.Entry<String, ?> e : prefs(getContext()).getAll().entrySet()) try { JSObject x = new JSObject(String.valueOf(e.getValue())); x.put("id", e.getKey()); l.put(x); } catch (Exception x) { /* */ } c.resolve(o("lieux", l)); }
    @PluginMethod public void oublier(PluginCall c) { String id = c.getString("id", ""); prefs(getContext()).edit().remove(id).apply(); getContext().getSystemService(LocationManager.class).removeProximityAlert(intention(getContext(), id)); c.resolve(); }

    /** l'arrivée (ou le départ), même app fermée ; et tout reposer après un redémarrage */
    public static class Arrivee extends BroadcastReceiver {
        @Override
        public void onReceive(Context c, Intent i) {
            if (!"ch.j0bot.ploxi0n.LIEU".equals(i.getAction())) { if (Intent.ACTION_BOOT_COMPLETED.equals(i.getAction()) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(i.getAction())) for (Map.Entry<String, ?> e : prefs(c).getAll().entrySet()) try { poser(c, e.getKey(), new JSONObject(String.valueOf(e.getValue()))); } catch (Exception x) { /* */ } return; }
            String id = i.getData() == null ? null : Uri.decode(i.getData().getSchemeSpecificPart()), brut = id == null ? null : prefs(c).getString(id, null); if (brut == null) return;
            try {
                JSONObject z = new JSONObject(brut); if (i.getBooleanExtra(LocationManager.KEY_PROXIMITY_ENTERING, true) == z.optBoolean("partant")) return;
                NotificationManager n = c.getSystemService(NotificationManager.class); n.createNotificationChannel(new NotificationChannel("lieux", "Lieux", NotificationManager.IMPORTANCE_HIGH));
                PendingIntent p = PendingIntent.getActivity(c, ("lieu." + id).hashCode(), new Intent(Intent.ACTION_VIEW, Uri.parse("ploxi0n://px/" + Uri.encode(z.optString("ploxion", "mappion"))), c, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                n.notify("lieu." + id, 1, new android.app.Notification.Builder(c, "lieux").setSmallIcon(android.R.drawable.ic_menu_mylocation).setContentTitle(z.optString("titre")).setContentText(z.optString("texte")).setContentIntent(p).setAutoCancel(true).build());
                if (!z.optBoolean("toujours")) { prefs(c).edit().remove(id).apply(); c.getSystemService(LocationManager.class).removeProximityAlert(intention(c, id)); }
            } catch (Exception e) { /* */ }
        }
    }
}
