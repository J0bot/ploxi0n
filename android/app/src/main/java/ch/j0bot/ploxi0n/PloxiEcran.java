package ch.j0bot.ploxi0n;

import static ch.j0bot.ploxi0n.PloxiAppareil.o;

import android.Manifest;
import android.app.Activity;
import android.app.AppOpsManager;
import android.app.PictureInPictureParams;
import android.app.usage.UsageStats;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.hardware.ConsumerIrManager;
import android.media.projection.MediaProjectionManager;
import android.os.Build;
import android.os.Process;
import android.util.Rational;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/*
 * ▣ PloxiEcran sur Android (2.1.0) : filmer({ micro }), arreter() → { chemin }, airplay() (la fenêtre « diffuser ») ; et ce qu'Android a en plus :
 *   bulle({ l, h })              ploxi0n en petite fenêtre par-dessus les autres apps
 *   infrarouge({ hz, motif })    une télécommande (motif en µs, allumé / éteint) ; infrarougeDispo()
 *   usage({ depuis })            le temps passé dans chaque app (Android demande un accès spécial, dans ses réglages) ; rien ne sort du téléphone
 */
@CapacitorPlugin(name = "PloxiEcran", permissions = @Permission(alias = "micro", strings = { Manifest.permission.RECORD_AUDIO }))
public class PloxiEcran extends Plugin {
    @PluginMethod
    public void filmer(PluginCall c) { if (FilmService.filme) { c.reject("ça filme déjà"); return; } if (Boolean.TRUE.equals(c.getBoolean("micro", false)) && getPermissionState("micro") != PermissionState.GRANTED) requestPermissionForAlias("micro", c, "apresMicro"); else apresMicro(c); }
    @PermissionCallback private void apresMicro(PluginCall c) { startActivityForResult(c, getContext().getSystemService(MediaProjectionManager.class).createScreenCaptureIntent(), "apresAccord"); }
    @ActivityCallback
    private void apresAccord(PluginCall c, ActivityResult r) {
        if (c == null) return; if (r.getResultCode() != Activity.RESULT_OK || r.getData() == null) { c.reject("filmer : refusé"); return; } FilmService.suite = (x) -> { if (x == null) c.resolve(); else c.reject("filmer : " + x); };
        getContext().startForegroundService(new Intent(getContext(), FilmService.class).putExtra("code", r.getResultCode()).putExtra("data", r.getData()).putExtra("micro", Boolean.TRUE.equals(c.getBoolean("micro", false)) && getPermissionState("micro") == PermissionState.GRANTED));
    }
    @PluginMethod public void arreter(PluginCall c) { if (!FilmService.filme) { c.reject("rien ne filme"); return; } FilmService.suite = (x) -> { if (FilmService.film != null && FilmService.film.length() > 0) c.resolve(o("chemin", FilmService.film.getAbsolutePath())); else c.reject("filmer : rien n'a été gardé"); }; getContext().stopService(new Intent(getContext(), FilmService.class)); }
    @PluginMethod public void airplay(PluginCall c) { try { getActivity().startActivity(new Intent("android.settings.CAST_SETTINGS")); c.resolve(); } catch (Exception e) { c.reject("diffuser : pas sur ce téléphone"); } }
    @PluginMethod
    public void bulle(PluginCall c) { getBridge().executeOnMainThread(() -> { try { boolean ok = getActivity().enterPictureInPictureMode(new PictureInPictureParams.Builder().setAspectRatio(new Rational(Math.max(1, c.getInt("l", 9)), Math.max(1, c.getInt("h", 16)))).build()); if (ok) c.resolve(); else c.reject("bulle : Android a refusé"); } catch (Exception e) { c.reject("bulle : " + e.getMessage()); } }); }
    @PluginMethod public void infrarougeDispo(PluginCall c) { ConsumerIrManager i = getContext().getSystemService(ConsumerIrManager.class); c.resolve(o("disponible", i != null && i.hasIrEmitter())); }
    @PluginMethod
    public void infrarouge(PluginCall c) { ConsumerIrManager i = getContext().getSystemService(ConsumerIrManager.class); if (i == null || !i.hasIrEmitter()) { c.reject("ce téléphone n'a pas d'infrarouge"); return; } JSArray a = c.getArray("motif", new JSArray()); int[] m = new int[Math.min(1024, a.length())]; for (int k = 0; k < m.length; k++) m[k] = Math.max(1, a.optInt(k)); execute(() -> { try { i.transmit(c.getInt("hz", 38000), m); c.resolve(); } catch (Exception e) { c.reject("infrarouge : " + e.getMessage()); } }); }
    @PluginMethod
    @SuppressWarnings("deprecation")
    public void usage(PluginCall c) {
        AppOpsManager a = getContext().getSystemService(AppOpsManager.class); int m = a.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), getContext().getPackageName());
        if (m != AppOpsManager.MODE_ALLOWED) { if (Boolean.TRUE.equals(c.getBoolean("demander", false))) try { getActivity().startActivity(new Intent(android.provider.Settings.ACTION_USAGE_ACCESS_SETTINGS)); } catch (Exception e) { /* */ } c.reject("Android demande un accès spécial : « Accès aux données d'utilisation »", "A_AUTORISER"); return; }
        execute(() -> { long b = System.currentTimeMillis(); PackageManager p = getContext().getPackageManager(); List<UsageStats> l = new ArrayList<>(getContext().getSystemService(UsageStatsManager.class).queryAndAggregateUsageStats(c.getDouble("depuis", b - 86400000.0).longValue(), b).values()); l.sort((x, y) -> Long.compare(y.getTotalTimeInForeground(), x.getTotalTimeInForeground())); JSArray r = new JSArray(); for (UsageStats u : l) { if (u.getTotalTimeInForeground() < 60000 || r.length() >= 100) break; String n = u.getPackageName(); try { n = String.valueOf(p.getApplicationLabel(p.getApplicationInfo(n, 0))); } catch (Exception e) { /* une app partie */ } r.put(o("paquet", u.getPackageName(), "nom", n, "ms", u.getTotalTimeInForeground())); } c.resolve(o("applis", r)); });
    }
}
