package ch.j0bot.ploxi0n;

import android.Manifest;
import android.annotation.SuppressLint;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothManager;
import android.bluetooth.le.AdvertiseCallback;
import android.bluetooth.le.AdvertiseData;
import android.bluetooth.le.AdvertiseSettings;
import android.bluetooth.le.BluetoothLeAdvertiser;
import android.bluetooth.le.BluetoothLeScanner;
import android.bluetooth.le.ScanCallback;
import android.bluetooth.le.ScanRecord;
import android.bluetooth.le.ScanResult;
import android.bluetooth.le.ScanSettings;
import android.content.Context;
import android.os.Build;
import android.os.ParcelUuid;
import android.util.SparseArray;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.HashMap;
import java.util.Map;

/*
 * ᛒ PloxiOndes sur Android (2.1.0) : le Bluetooth bas niveau, le contrat de l'iPhone. scanner({ doublons }) → { etat }, puis l'événement « appareil »
 * { id, rssi, nom, connectable, services, tx?, fabricant? } au plus deux fois par seconde et par appareil ; annoncer({ nom }) avec le service xerboxion.
 */
@SuppressLint("MissingPermission")
@CapacitorPlugin(name = "PloxiOndes", permissions = {
    @Permission(alias = "ondes", strings = { Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.BLUETOOTH_CONNECT, Manifest.permission.BLUETOOTH_ADVERTISE }),
    @Permission(alias = "avant", strings = { Manifest.permission.ACCESS_FINE_LOCATION })
})
public class PloxiOndes extends Plugin {
    private static final ParcelUuid SERVICE = ParcelUuid.fromString("6E1D0000-0000-4000-8000-0000000C0DE0");
    private final Map<String, Long> dernier = new HashMap<>();
    private boolean doublons = true;
    private ScanCallback ecoute = null;
    private AdvertiseCallback annonce = null;

    private String alias() { return Build.VERSION.SDK_INT >= 31 ? "ondes" : "avant"; }
    private BluetoothAdapter radio() { BluetoothManager m = (BluetoothManager) getContext().getSystemService(Context.BLUETOOTH_SERVICE); return m == null ? null : m.getAdapter(); }
    private String etat() { BluetoothAdapter a = radio(); return a == null ? "absent" : getPermissionState(alias()) != PermissionState.GRANTED ? "refuse" : a.isEnabled() ? "allume" : "eteint"; }

    @PluginMethod
    public void scanner(PluginCall call) { doublons = Boolean.TRUE.equals(call.getBoolean("doublons", true)); if (getPermissionState(alias()) != PermissionState.GRANTED) requestPermissionForAlias(alias(), call, "apresScan"); else apresScan(call); }

    @PermissionCallback
    private void apresScan(PluginCall call) {
        String e = etat();
        if ("allume".equals(e)) { arreter(); synchronized (dernier) { dernier.clear(); }
            BluetoothLeScanner s = radio().getBluetoothLeScanner();
            if (s != null) { ecoute = new ScanCallback() { @Override public void onScanResult(int t, ScanResult r) { vu(r); } @Override public void onScanFailed(int c) { JSObject o = new JSObject(); o.put("etat", "raté " + c); notifyListeners("etat", o); } };
                s.startScan(null, new ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).setLegacy(false).build(), ecoute); } }
        JSObject o = new JSObject(); o.put("etat", e); call.resolve(o);
    }

    private void vu(ScanResult r) {
        String id = r.getDevice().getAddress(); long t = System.currentTimeMillis();
        synchronized (dernier) { Long d = dernier.get(id); if (d != null && (!doublons || t - d < 500)) return; dernier.put(id, t); }
        ScanRecord s = r.getScanRecord(); JSObject o = new JSObject(); String nom = s == null ? null : s.getDeviceName(); JSArray sv = new JSArray();
        if (s != null && s.getServiceUuids() != null) for (ParcelUuid u : s.getServiceUuids()) sv.put(u.toString().toUpperCase());
        o.put("id", id); o.put("rssi", r.getRssi()); o.put("nom", nom == null ? "" : nom); o.put("connectable", r.isConnectable()); o.put("services", sv);
        if (r.getTxPower() != ScanResult.TX_POWER_NOT_PRESENT) o.put("tx", r.getTxPower());
        SparseArray<byte[]> f = s == null ? null : s.getManufacturerSpecificData();
        if (f != null && f.size() > 0) { int c = f.keyAt(0); byte[] v = f.valueAt(0); StringBuilder b = new StringBuilder(String.format("%02x%02x", c & 255, (c >> 8) & 255)); for (int i = 0; i < Math.min(22, v.length); i++) b.append(String.format("%02x", v[i])); o.put("fabricant", b.toString()); }
        notifyListeners("appareil", o);
    }

    private void arreter() { try { if (ecoute != null && radio() != null && radio().getBluetoothLeScanner() != null) radio().getBluetoothLeScanner().stopScan(ecoute); } catch (Exception e) { /* la radio s'est éteinte */ } ecoute = null; }
    @PluginMethod
    public void arreterScan(PluginCall call) { arreter(); call.resolve(); }

    @PluginMethod
    public void annoncer(PluginCall call) { if (getPermissionState(alias()) != PermissionState.GRANTED) requestPermissionForAlias(alias(), call, "apresAnnonce"); else apresAnnonce(call); }

    @PermissionCallback
    private void apresAnnonce(PluginCall call) {
        if (!"allume".equals(etat())) { call.reject("le Bluetooth est " + etat()); return; }
        BluetoothLeAdvertiser a = radio().getBluetoothLeAdvertiser(); if (a == null) { call.reject("ce téléphone ne sait pas s'annoncer en Bluetooth"); return; }
        finAnnonce(); annonce = new AdvertiseCallback() { @Override public void onStartFailure(int c) { annonce = null; } };
        // le nom dans la réponse au scan : avec le service (16 octets), il ne tient pas dans l'annonce ; c'est le nom Bluetooth du téléphone, Android n'en laisse pas choisir un autre
        a.startAdvertising(new AdvertiseSettings.Builder().setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_BALANCED).setConnectable(false).build(), new AdvertiseData.Builder().addServiceUuid(SERVICE).build(), new AdvertiseData.Builder().setIncludeDeviceName(true).build(), annonce);
        call.resolve();
    }
    private void finAnnonce() { try { if (annonce != null && radio() != null && radio().getBluetoothLeAdvertiser() != null) radio().getBluetoothLeAdvertiser().stopAdvertising(annonce); } catch (Exception e) { /* éteinte */ } annonce = null; }
    @PluginMethod
    public void arreterAnnonce(PluginCall call) { finAnnonce(); call.resolve(); }
    @Override
    protected void handleOnDestroy() { arreter(); finAnnonce(); }
}
