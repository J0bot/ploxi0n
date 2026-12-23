package ch.j0bot.ploxi0n;

import android.Manifest;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import org.json.JSONObject;

/*
 * ◷ PloxiVeille sur Android (2.1.0) : le contrat de l'iPhone (AppDelegate.swift), au-dessus de VeilleService.
 * Les pas : le compteur du téléphone (il compte depuis l'allumage) ; chaque jour garde son début, donc le premier jour commence quand on ouvre ploxi0n.
 */
@CapacitorPlugin(name = "PloxiVeille", permissions = {
    @Permission(alias = "lieu", strings = { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }),
    @Permission(alias = "toujours", strings = { "android.permission.ACCESS_BACKGROUND_LOCATION" }),
    @Permission(alias = "corps", strings = { "android.permission.ACTIVITY_RECOGNITION" }),
    @Permission(alias = "notifs", strings = { "android.permission.POST_NOTIFICATIONS" })
})
public class PloxiVeille extends Plugin {
    private SharedPreferences p() { return VeilleService.prefs(getContext()); }
    private boolean a(String x) { return getContext().checkSelfPermission(x) == PackageManager.PERMISSION_GRANTED; }
    private String statut() { return !a(Manifest.permission.ACCESS_FINE_LOCATION) && !a(Manifest.permission.ACCESS_COARSE_LOCATION) ? (getPermissionState("lieu") == PermissionState.DENIED ? "refuse" : "a-demander") : Build.VERSION.SDK_INT < 29 || a("android.permission.ACCESS_BACKGROUND_LOCATION") ? "toujours" : "pendant-utilisation"; }

    @Override
    public void load() {
        VeilleService.dire = (ev, o) -> { try { notifyListeners(ev, new JSObject(o.toString())); } catch (Exception e) { /* */ } };
        if (p().getBoolean("actif", false) || p().getBoolean("balade", false)) try { VeilleService.regler(getContext()); } catch (Exception e) { /* Android attend que l'app soit devant */ }
    }
    @Override
    protected void handleOnDestroy() { VeilleService.dire = null; }

    @PluginMethod
    public void demarrer(PluginCall call) {
        if (!statut().equals("toujours") && !statut().equals("pendant-utilisation")) { requestPermissionForAlias("lieu", call, "apresLieu"); return; } apresLieu(call);
    }
    @PermissionCallback
    private void apresLieu(PluginCall call) {
        if (statut().equals("refuse") || statut().equals("a-demander")) { call.reject("la position est refusée : Réglages › Applications › ploxi0n"); return; }
        if (Build.VERSION.SDK_INT >= 29 && !a("android.permission.ACTIVITY_RECOGNITION") && !Boolean.TRUE.equals(call.getBoolean("__corps", false))) { call.getData().put("__corps", true); requestPermissionForAlias("corps", call, "apresLieu"); return; }
        if (Build.VERSION.SDK_INT >= 33 && !a("android.permission.POST_NOTIFICATIONS") && !Boolean.TRUE.equals(call.getBoolean("__notifs", false))) { call.getData().put("__notifs", true); requestPermissionForAlias("notifs", call, "apresLieu"); return; }
        if (call.getMethodName().equals("baladeDebut")) { lancerBalade(call); return; }
        boolean f = Boolean.TRUE.equals(call.getBoolean("fine", true)), c = Boolean.TRUE.equals(call.getBoolean("capteurs", false)); p().edit().putBoolean("actif", true).putBoolean("fine", f).putBoolean("capteurs", c).apply();
        try { VeilleService.regler(getContext()); } catch (Exception e) { call.reject("la veille : " + e.getMessage()); return; }
        JSObject o = new JSObject(); o.put("etat", statut()); o.put("fine", f); o.put("capteurs", c); call.resolve(o);
    }
    @PluginMethod
    public void arreter(PluginCall call) { p().edit().putBoolean("actif", false).apply(); VeilleService.regler(getContext()); call.resolve(); }
    @PluginMethod
    public void etat(PluginCall call) {
        execute(() -> { int n = 0; try { n = VeilleService.lignes(getContext()).size(); } catch (Exception e) { /* */ } JSObject o = new JSObject(); o.put("etat", statut()); o.put("actif", p().getBoolean("actif", false)); o.put("fine", p().getBoolean("fine", true)); o.put("capteurs", p().getBoolean("capteurs", false)); o.put("points", n); o.put("balade", p().getBoolean("balade", false)); o.put("metres", VeilleService.metres); o.put("activite", ""); call.resolve(o); });
    }
    @PluginMethod
    public void lire(PluginCall call) {
        execute(() -> {
            double depuis = call.getDouble("depuis", 0.0); List<JSONObject> pts = new ArrayList<>(), vis = new ArrayList<>();
            try { for (String l : VeilleService.lignes(getContext())) try { JSONObject o = new JSONObject(l); if (o.has("a")) { if (o.optDouble("d", o.optDouble("a")) > depuis || !o.has("d")) vis.add(o); } else if (o.optDouble("t") > depuis) pts.add(o); } catch (Exception e) { /* une ligne coupée */ } } catch (Exception e) { call.reject("la veille : " + e.getMessage()); return; }
            JSArray a = new JSArray(), b = new JSArray(); for (JSONObject o : pts.subList(Math.max(0, pts.size() - 20000), pts.size())) a.put(o); for (JSONObject o : vis.subList(Math.max(0, vis.size() - 2000), vis.size())) b.put(o); JSObject r = new JSObject(); r.put("points", a); r.put("visites", b); call.resolve(r);
        });
    }
    @PluginMethod
    public void vider(PluginCall call) { VeilleService.vider(getContext()); call.resolve(); }

    @PluginMethod
    public void baladeDebut(PluginCall call) { demarrer(call); }
    private void lancerBalade(PluginCall call) {
        boolean deja = p().getBoolean("balade", false); SharedPreferences.Editor e = p().edit().putBoolean("balade", true).putString("titre", call.getString("titre", "balade")).putString("ploxion", call.getString("ploxion", "mappion")); if (!deja) { e.putLong("debut", System.currentTimeMillis()); VeilleService.metres = 0; } cible(e, call); e.apply();
        try { VeilleService.regler(getContext()); } catch (Exception x) { p().edit().putBoolean("balade", false).apply(); call.reject("la balade : " + x.getMessage()); return; } JSObject o = new JSObject(); o.put("id", "balade"); o.put("deja", deja); call.resolve(o);
    }
    private void cible(SharedPreferences.Editor e, PluginCall call) { JSObject c = call.getObject("cible"); if (c == null) e.remove("cLa").remove("cLo").remove("cNom"); else e.putString("cLa", String.valueOf(c.optDouble("lat"))).putString("cLo", String.valueOf(c.optDouble("lng"))).putString("cNom", c.optString("nom", "là-bas")); }
    @PluginMethod
    public void baladeCible(PluginCall call) { SharedPreferences.Editor e = p().edit(); cible(e, call); e.apply(); if (p().getBoolean("balade", false)) VeilleService.regler(getContext()); call.resolve(); }
    @PluginMethod
    public void baladeFin(PluginCall call) { long d = p().getLong("debut", System.currentTimeMillis()); boolean b = p().getBoolean("balade", false); p().edit().putBoolean("balade", false).remove("cLa").remove("cLo").remove("cNom").apply(); VeilleService.regler(getContext()); JSObject o = new JSObject(); o.put("metres", b ? VeilleService.metres : 0); o.put("secondes", b ? (System.currentTimeMillis() - d) / 1000.0 : 0); call.resolve(o); }

    private static String jour(long t) { return new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(new Date(t)); }
    /** le compteur d'Android ne fait que monter depuis l'allumage : on range le total de chaque jour */
    static synchronized void noterPas(Context c, float total) {
        SharedPreferences q = c.getSharedPreferences("ploxi0n.pas", Context.MODE_PRIVATE); float der = q.getFloat("der", -1); String j = jour(System.currentTimeMillis()); int plus = der < 0 ? 0 : (int) (total >= der ? total - der : total);
        q.edit().putFloat("der", total).putInt(j, q.getInt(j, 0) + plus).apply();
    }
    @PluginMethod
    public void pas(PluginCall call) { if (Build.VERSION.SDK_INT >= 29 && !a("android.permission.ACTIVITY_RECOGNITION")) requestPermissionForAlias("corps", call, "apresPas"); else apresPas(call); }
    @PermissionCallback
    private void apresPas(PluginCall call) {
        SensorManager m = getContext().getSystemService(SensorManager.class); Sensor s = m.getDefaultSensor(Sensor.TYPE_STEP_COUNTER); if (s == null || (Build.VERSION.SDK_INT >= 29 && !a("android.permission.ACTIVITY_RECOGNITION"))) { call.reject("pas de podomètre ici"); return; }
        long fin = call.getDouble("jusqua", (double) System.currentTimeMillis()).longValue(), deb = call.getData().has("depuis") ? call.getDouble("depuis", 0.0).longValue() : fin; boolean[] fini = { false };
        Runnable rendre = () -> { if (fini[0]) return; fini[0] = true; SharedPreferences q = getContext().getSharedPreferences("ploxi0n.pas", Context.MODE_PRIVATE); int n = 0; for (long t = deb; ; t += 86_400_000L) { n += q.getInt(jour(Math.min(t, fin)), 0); if (t >= fin || jour(t).equals(jour(fin))) break; } JSObject o = new JSObject(); o.put("pas", n); o.put("parJour", true); call.resolve(o); };
        SensorEventListener e = new SensorEventListener() { @Override public void onAccuracyChanged(Sensor x, int v) {} @Override public void onSensorChanged(SensorEvent v) { m.unregisterListener(this); noterPas(getContext(), v.values[0]); rendre.run(); } };
        getBridge().executeOnMainThread(() -> { m.registerListener(e, s, SensorManager.SENSOR_DELAY_FASTEST); new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> { m.unregisterListener(e); rendre.run(); }, 1500); });
    }
    /** les activités, relues dans la veille (Android ne garde pas d'historique) */
    @PluginMethod
    public void activites(PluginCall call) {
        execute(() -> { double depuis = call.getDouble("depuis", (double) System.currentTimeMillis() - 86_400_000); JSArray l = new JSArray(); String der = ""; try { for (String x : VeilleService.lignes(getContext())) try { JSONObject o = new JSONObject(x); String m = o.optString("m", ""); if (m.isEmpty() || m.equals(der) || o.optDouble("t") <= depuis) continue; der = m; JSObject y = new JSObject(); y.put("t", o.optDouble("t")); y.put("m", m); y.put("sur", 1); l.put(y); } catch (Exception e) { /* */ } } catch (Exception e) { /* */ } JSObject r = new JSObject(); r.put("activites", l); call.resolve(r); });
    }
}
