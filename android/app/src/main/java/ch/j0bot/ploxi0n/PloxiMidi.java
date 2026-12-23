package ch.j0bot.ploxi0n;

import static ch.j0bot.ploxi0n.PloxiAppareil.o;

import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.midi.MidiDevice;
import android.media.midi.MidiDeviceInfo;
import android.media.midi.MidiInputPort;
import android.media.midi.MidiManager;
import android.media.midi.MidiOutputPort;
import android.media.midi.MidiReceiver;
import android.os.Handler;
import android.os.Looper;
import com.getcapacitor.JSArray;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.HashMap;
import java.util.Map;

/* ♪ PloxiMidi sur Android (2.1.0) : le contrat de l'iPhone ; un clavier USB ou Bluetooth */
@CapacitorPlugin(name = "PloxiMidi")
public class PloxiMidi extends Plugin {
    private final Handler fil = new Handler(Looper.getMainLooper()); private final Map<Integer, MidiDevice> ouverts = new HashMap<>(); private final Map<Integer, MidiInputPort> sorties = new HashMap<>(); private final Map<Integer, MidiOutputPort> entrees = new HashMap<>(); private boolean ecoute = false;
    private MidiManager m() { return getContext().getPackageManager().hasSystemFeature(PackageManager.FEATURE_MIDI) ? getContext().getSystemService(MidiManager.class) : null; }
    private static String nom(MidiDeviceInfo i) { String n = i.getProperties().getString(MidiDeviceInfo.PROPERTY_NAME); return n == null ? "MIDI" : n; }
    @Override
    @SuppressWarnings("deprecation")
    public void load() { if (m() != null) m().registerDeviceCallback(new MidiManager.DeviceCallback() { @Override public void onDeviceAdded(MidiDeviceInfo i) { notifyListeners("appareils", o()); if (ecoute) ouvrir(i, null); } @Override public void onDeviceRemoved(MidiDeviceInfo i) { fermer(i.getId()); notifyListeners("appareils", o()); } }, fil); }
    @PluginMethod
    @SuppressWarnings("deprecation")
    public void appareils(PluginCall c) { if (m() == null) { c.reject("MIDI indisponible"); return; } JSArray e = new JSArray(), s = new JSArray(); for (MidiDeviceInfo i : m().getDevices()) { if (i.getOutputPortCount() > 0) e.put(o("id", i.getId(), "nom", nom(i))); if (i.getInputPortCount() > 0) s.put(o("id", i.getId(), "nom", nom(i))); } c.resolve(o("entrees", e, "sorties", s)); }
    private void ouvrir(MidiDeviceInfo i, Runnable apres) {
        int id = i.getId(); if (ouverts.containsKey(id)) { if (apres != null) apres.run(); return; }
        m().openDevice(i, (d) -> { if (d != null) { ouverts.put(id, d); if (i.getInputPortCount() > 0) { MidiInputPort p = d.openInputPort(0); if (p != null) sorties.put(id, p); } if (ecoute && i.getOutputPortCount() > 0) brancher(id, d); } if (apres != null) apres.run(); }, fil);
    }
    private void brancher(int id, MidiDevice d) {
        if (entrees.containsKey(id)) return; MidiOutputPort p = d.openOutputPort(0); if (p == null) return; entrees.put(id, p);
        p.connect(new MidiReceiver() { @Override public void onSend(byte[] b, int de, int n, long t) { if (n > 0 && ((b[de] & 255) == 0xFE || (b[de] & 255) == 0xF8)) return; JSArray l = new JSArray(); for (int i = 0; i < Math.min(256, n); i++) l.put(b[de + i] & 255); notifyListeners("note", o("id", id, "octets", l)); } });
    }
    @PluginMethod
    @SuppressWarnings("deprecation")
    public void ecouter(PluginCall c) { if (m() == null) { c.reject("MIDI indisponible"); return; } ecoute = true; int n = 0; for (MidiDeviceInfo i : m().getDevices()) if (i.getOutputPortCount() > 0) { n++; MidiDevice d = ouverts.get(i.getId()); if (d != null) brancher(i.getId(), d); else ouvrir(i, null); } c.resolve(o("entrees", n)); }
    private void fermer(int id) { try { MidiOutputPort e = entrees.remove(id); if (e != null) e.close(); MidiInputPort s = sorties.remove(id); if (s != null) s.close(); MidiDevice d = ouverts.remove(id); if (d != null) d.close(); } catch (Exception x) { /* débranché */ } }
    @PluginMethod public void arreter(PluginCall c) { ecoute = false; for (Integer i : new java.util.ArrayList<>(ouverts.keySet())) fermer(i); c.resolve(); }
    @PluginMethod
    @SuppressWarnings("deprecation")
    public void envoyer(PluginCall c) {
        JSArray a = c.getArray("octets", new JSArray()); Integer voulu = c.getInt("id"); if (a.length() == 0 || a.length() > 200) { c.reject("envoyer : 1 à 200 octets"); return; } if (m() == null) { c.reject("MIDI indisponible"); return; } byte[] b = new byte[a.length()]; for (int i = 0; i < b.length; i++) b[i] = (byte) a.optInt(i); int n = 0;
        for (MidiDeviceInfo i : m().getDevices()) if (i.getInputPortCount() > 0 && (voulu == null || voulu == i.getId())) { n++; ouvrir(i, () -> { MidiInputPort p = sorties.get(i.getId()); if (p != null) try { p.send(b, 0, b.length); } catch (Exception e) { /* débranché */ } }); } c.resolve(o("envoye", n));
    }
    @PluginMethod public void bluetooth(PluginCall c) { try { getActivity().startActivity(new Intent(android.provider.Settings.ACTION_BLUETOOTH_SETTINGS)); c.resolve(); } catch (Exception e) { c.reject("Bluetooth : " + e.getMessage()); } }
    @Override protected void handleOnDestroy() { for (Integer i : new java.util.ArrayList<>(ouverts.keySet())) fermer(i); }
}
