package ch.j0bot.ploxi0n;

import static ch.j0bot.ploxi0n.PloxiAppareil.o;

import android.os.VibrationEffect;
import android.os.Vibrator;
import com.getcapacitor.JSArray;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONObject;

/* ▓ PloxiToucher sur Android (2.1.0) : jouer({ motif: [{ t, d, force, nettete }] }) ; un coup net est plus court qu'un coup sourd */
@CapacitorPlugin(name = "PloxiToucher")
public class PloxiToucher extends Plugin {
    @SuppressWarnings("deprecation") private Vibrator v() { return (Vibrator) getContext().getSystemService(android.content.Context.VIBRATOR_SERVICE); }
    @PluginMethod public void disponible(PluginCall c) { c.resolve(o("disponible", v() != null && v().hasVibrator(), "force", v() != null && v().hasAmplitudeControl())); }
    /** le motif → des durées et des forces qui se suivent (Android n'a qu'une voix : un coup coupe celui d'avant) */
    static long[][] ligne(List<double[]> m) {
        m.sort((a, b) -> Double.compare(a[0], b[0])); List<long[]> l = new ArrayList<>(); long t = 0;
        for (int i = 0; i < m.size(); i++) { double[] x = m.get(i); long a = Math.round(x[0] * 1000), d = x[1] > 0 ? Math.round(x[1] * 1000) : Math.round(28 - 18 * x[3]), suite = i + 1 < m.size() ? Math.round(m.get(i + 1)[0] * 1000) : Long.MAX_VALUE; d = Math.min(d, suite - a); if (d <= 0) continue; if (a > t) l.add(new long[] { a - t, 0 }); l.add(new long[] { d, Math.max(1, Math.round(x[2] * 255)) }); t = a + d; }
        long[] d = new long[l.size()], f = new long[l.size()]; for (int i = 0; i < d.length; i++) { d[i] = l.get(i)[0]; f[i] = l.get(i)[1]; } return new long[][] { d, f };
    }
    private static double b(double v, double a, double z) { return Math.min(z, Math.max(a, v)); }
    @PluginMethod
    public void jouer(PluginCall c) {
        JSArray a = c.getArray("motif", new JSArray()); List<double[]> m = new ArrayList<>(); for (int i = 0; i < Math.min(256, a.length()); i++) { JSONObject x = a.optJSONObject(i); if (x != null) m.add(new double[] { b(x.optDouble("t", 0), 0, 60), b(x.optDouble("d", 0), 0, 30), b(x.optDouble("force", 0.6), 0, 1), b(x.optDouble("nettete", 0.5), 0, 1) }); }
        long[][] l = ligne(m); if (l[0].length == 0) { c.reject("jouer : un motif"); return; } int[] f = new int[l[1].length]; for (int i = 0; i < f.length; i++) f[i] = (int) l[1][i];
        try { v().vibrate(VibrationEffect.createWaveform(l[0], f, -1)); c.resolve(); } catch (Exception e) { c.reject("haptique : " + e.getMessage()); }
    }
    @PluginMethod public void arreter(PluginCall c) { v().cancel(); c.resolve(); }
}
