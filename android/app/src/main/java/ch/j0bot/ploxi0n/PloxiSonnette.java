package ch.j0bot.ploxi0n;

import android.annotation.SuppressLint;
import android.app.NotificationManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.PermissionState;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/* 🔔 être joignable app fermée (2.2.0) : SonnetteService garde l'écoute de ton boxion. L'iPhone, lui, passe par Apple et CallKit (Plugions.swift). */
@CapacitorPlugin(name = "PloxiSonnette", permissions = @Permission(alias = "notifs", strings = { "android.permission.POST_NOTIFICATIONS" }))
public class PloxiSonnette extends Plugin {
    private JSObject dire() { JSObject o = new JSObject(); o.put("active", SonnetteService.prefs(getContext()).getBoolean("active", false)); o.put("voip", ""); PowerManager p = getContext().getSystemService(PowerManager.class); o.put("batterie", p != null && p.isIgnoringBatteryOptimizations(getContext().getPackageName())); org.json.JSONObject s = SonnetteService.sonne(getContext()); if (s != null) o.put("sonne", s); return o; }
    @PluginMethod public void etat(PluginCall c) { c.resolve(dire()); }
    @SuppressLint("BatteryLife")   // un APK à soi : l'écoute doit vivre quand le téléphone dort (Doze coupe le réseau des autres) ; la question d'Android est posée une fois, on peut dire non
    @PluginMethod
    public void activer(PluginCall c) {
        if (Build.VERSION.SDK_INT >= 33 && c.getBoolean("demander", false) && getPermissionState("notifs") != PermissionState.GRANTED) { requestPermissionForAlias("notifs", c, "poser"); return; } poser(c);   // sans elle, Android jette l'appel sans rien dire
    }
    @SuppressLint("BatteryLife") @PermissionCallback
    private void poser(PluginCall c) {
        if (Build.VERSION.SDK_INT >= 33 && c.getBoolean("demander", false) && getPermissionState("notifs") != PermissionState.GRANTED) { c.reject("sans les notifications, Android ne peut pas te dire qu'on t'appelle : Réglages › ploxi0n › Notifications"); return; }
        String url = c.getString("url", ""), cle = c.getString("cle", ""), id = c.getString("id", ""); if (!url.startsWith("http") || cle.isEmpty() || id.isEmpty()) { c.reject("sonnette : l'adresse, la clé et l'id"); return; }
        SonnetteService.prefs(getContext()).edit().putString("url", url).putString("cle", cle).putString("id", id).putBoolean("active", true).apply(); SonnetteService.vu(getContext(), c.getData().optLong("n", 0)); SonnetteService.regler(getContext());
        PowerManager p = getContext().getSystemService(PowerManager.class);
        if (c.getBoolean("demander", false) && p != null && !p.isIgnoringBatteryOptimizations(getContext().getPackageName())) try { getActivity().startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getContext().getPackageName()))); } catch (Exception e) { /* cette marque n'a pas l'écran */ }
        if (Build.VERSION.SDK_INT >= 34 && c.getBoolean("demander", false)) { NotificationManager n = getContext().getSystemService(NotificationManager.class); if (n != null && !n.canUseFullScreenIntent()) try { getActivity().startActivity(new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + getContext().getPackageName()))); } catch (Exception e) { /* la notification sonne quand même */ } }
        c.resolve(dire());
    }
    /** la page a lu jusque-là : le service ne le redira pas */
    @PluginMethod public void vu(PluginCall c) { SonnetteService.vu(getContext(), c.getData().optLong("n", 0)); c.resolve(); }
    @PluginMethod public void arreter(PluginCall c) { SonnetteService.prefs(getContext()).edit().clear().apply(); SonnetteService.regler(getContext()); c.resolve(); }
    @PluginMethod public void fin(PluginCall c) { NotificationManager n = getContext().getSystemService(NotificationManager.class); if (n != null) n.cancel(c.getString("appel", "").hashCode()); SonnetteService.oublier(getContext(), c.getString("appel", "")); c.resolve(); }
}
