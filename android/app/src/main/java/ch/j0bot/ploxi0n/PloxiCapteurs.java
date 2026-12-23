package ch.j0bot.ploxi0n;

import static ch.j0bot.ploxi0n.PloxiAppareil.o;

import android.app.NotificationManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import com.getcapacitor.JSArray;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.LinkedHashMap;
import java.util.Map;

/* ⌇ PloxiCapteurs sur Android (2.1.0) : baromètre, proximité, et en plus la lumière, le champ magnétique, la température et l'humidité quand le téléphone les a */
@CapacitorPlugin(name = "PloxiCapteurs")
public class PloxiCapteurs extends Plugin implements SensorEventListener {
    private static final Map<String, Integer> T = new LinkedHashMap<>();
    static { T.put("barometre", Sensor.TYPE_PRESSURE); T.put("proximite", Sensor.TYPE_PROXIMITY); T.put("lumiere", Sensor.TYPE_LIGHT); T.put("aimant", Sensor.TYPE_MAGNETIC_FIELD); T.put("temperature", Sensor.TYPE_AMBIENT_TEMPERATURE); T.put("humidite", Sensor.TYPE_RELATIVE_HUMIDITY); }
    private double p0 = 0; private final Map<Integer, Long> der = new java.util.HashMap<>();
    private SensorManager m() { return getContext().getSystemService(SensorManager.class); }
    @PluginMethod public void disponibles(PluginCall c) { JSArray l = new JSArray(); for (Map.Entry<String, Integer> e : T.entrySet()) if (m().getDefaultSensor(e.getValue()) != null) l.put(e.getKey()); c.resolve(o("capteurs", l)); }
    @PluginMethod public void debut(PluginCall c) { p0 = 0; JSArray q = c.getArray("quoi", new JSArray()); for (int i = 0; i < q.length(); i++) { Integer t = T.get(q.optString(i)); Sensor s = t == null ? null : m().getDefaultSensor(t); if (s != null) m().registerListener(this, s, SensorManager.SENSOR_DELAY_UI); } c.resolve(); }
    @PluginMethod public void fin(PluginCall c) { m().unregisterListener(this); c.resolve(); }
    @PluginMethod public void concentration(PluginCall c) { int f = getContext().getSystemService(NotificationManager.class).getCurrentInterruptionFilter(); c.resolve(o("active", f > NotificationManager.INTERRUPTION_FILTER_ALL)); }
    @Override public void onAccuracyChanged(Sensor s, int a) {}
    @Override
    public void onSensorChanged(SensorEvent e) {
        int t = e.sensor.getType(); long n = System.currentTimeMillis(); Long d = der.get(t); if (d != null && n - d < 200) return; der.put(t, n); double v = e.values[0]; String q = ""; for (Map.Entry<String, Integer> x : T.entrySet()) if (x.getValue() == t) q = x.getKey();
        if (t == Sensor.TYPE_PRESSURE) { if (p0 == 0) p0 = v; notifyListeners("mesure", o("quoi", q, "hPa", v, "monte", (double) SensorManager.getAltitude((float) p0, (float) v))); }
        else if (t == Sensor.TYPE_PROXIMITY) notifyListeners("mesure", o("quoi", q, "pres", v < Math.min(5, e.sensor.getMaximumRange())));
        else if (t == Sensor.TYPE_MAGNETIC_FIELD) notifyListeners("mesure", o("quoi", q, "valeur", Math.sqrt(v * v + e.values[1] * e.values[1] + e.values[2] * e.values[2]), "unite", "µT"));
        else notifyListeners("mesure", o("quoi", q, "valeur", v, "unite", t == Sensor.TYPE_LIGHT ? "lux" : t == Sensor.TYPE_AMBIENT_TEMPERATURE ? "°C" : "%"));
    }
    @Override protected void handleOnDestroy() { m().unregisterListener(this); }
}
