package ch.j0bot.ploxi0n;

import static ch.j0bot.ploxi0n.PloxiAppareil.o;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.hardware.usb.UsbConstants;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbDeviceConnection;
import android.hardware.usb.UsbEndpoint;
import android.hardware.usb.UsbInterface;
import android.hardware.usb.UsbManager;
import android.os.Build;
import android.util.Base64;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/*
 * ⎓ PloxiUsb (2.1.0), Android seulement : le port série d'une carte branchée par câble (bion-1 : une D1 mini, sa puce est une CH340 ; et toute carte USB « CDC », ESP32-S3, Arduino…).
 *   appareils() → { appareils: [{ id, nom, vendeur, produit, serie }] }    ouvrir({ id, vitesse }) → « octets » { base64 }    ecrire({ base64 | texte })    fermer()
 * Android demande lui-même la permission, à chaque appareil. L'iPhone n'ouvre pas son port aux cartes : il parle à bion-1 par le Wi-Fi.
 */
@CapacitorPlugin(name = "PloxiUsb")
public class PloxiUsb extends Plugin {
    private static final String ACCORD = "ch.j0bot.ploxi0n.USB"; private static final int CH340 = 0x1a86;
    private UsbDeviceConnection lien = null; private UsbInterface face = null; private UsbEndpoint entree = null, sortie = null; private volatile boolean vivant = false; private PluginCall attente = null;
    private UsbManager m() { return getContext().getSystemService(UsbManager.class); }
    private final BroadcastReceiver oreille = new BroadcastReceiver() { @Override public void onReceive(Context c, Intent i) {
        if (ACCORD.equals(i.getAction())) { PluginCall a = attente; attente = null; if (a == null) return; UsbDevice d = trouver(a.getString("id", "")); if (d != null && m().hasPermission(d)) execute(() -> brancher(a, d)); else a.reject("câble : refusé"); return; }
        boolean la = UsbManager.ACTION_USB_DEVICE_ATTACHED.equals(i.getAction()); if (!la) { UsbDevice d = i.getParcelableExtra(UsbManager.EXTRA_DEVICE); if (d != null && lien != null && d.getDeviceName().equals(ouvert)) couper(); } notifyListeners(la ? "branche" : "debranche", o());
    } };
    private String ouvert = "";
    @Override public void load() { IntentFilter f = new IntentFilter(ACCORD); f.addAction(UsbManager.ACTION_USB_DEVICE_ATTACHED); f.addAction(UsbManager.ACTION_USB_DEVICE_DETACHED); ContextCompat.registerReceiver(getContext(), oreille, f, ContextCompat.RECEIVER_NOT_EXPORTED); }
    @Override protected void handleOnDestroy() { couper(); try { getContext().unregisterReceiver(oreille); } catch (Exception e) { /* */ } }
    private UsbDevice trouver(String id) { return m() == null ? null : m().getDeviceList().get(id); }
    /** l'interface qui porte les données : deux tuyaux « bulk » */
    private static UsbInterface donnees(UsbDevice d) { for (int i = 0; i < d.getInterfaceCount(); i++) { UsbInterface f = d.getInterface(i); if (f.getInterfaceClass() != UsbConstants.USB_CLASS_CDC_DATA && !(d.getVendorId() == CH340 && f.getInterfaceClass() == UsbConstants.USB_CLASS_VENDOR_SPEC)) continue; int n = 0; for (int k = 0; k < f.getEndpointCount(); k++) if (f.getEndpoint(k).getType() == UsbConstants.USB_ENDPOINT_XFER_BULK) n++; if (n >= 2) return f; } return null; }
    @PluginMethod public void appareils(PluginCall c) { JSArray l = new JSArray(); if (m() != null) for (UsbDevice d : m().getDeviceList().values()) l.put(o("id", d.getDeviceName(), "nom", d.getProductName() == null ? (d.getVendorId() == CH340 ? "une carte (CH340)" : "appareil USB") : d.getProductName(), "vendeur", d.getVendorId(), "produit", d.getProductId(), "serie", donnees(d) != null)); c.resolve(o("appareils", l)); }
    @PluginMethod
    public void ouvrir(PluginCall c) {
        UsbDevice d = trouver(c.getString("id", "")); if (d == null) { c.reject("câble : rien à cet endroit"); return; } if (donnees(d) == null) { c.reject("câble : cet appareil n'a pas de port série connu"); return; }
        if (m().hasPermission(d)) { execute(() -> brancher(c, d)); return; } if (attente != null) attente.reject("câble : un autre a commencé"); attente = c; m().requestPermission(d, PendingIntent.getBroadcast(getContext(), 0, new Intent(ACCORD).setPackage(getContext().getPackageName()), Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0));
    }
    /** la CH340 : le diviseur de sa vitesse (d'après le pilote ch341 de Linux) → { facteur, reste } */
    static int[] vitesseCH340(int v) { long f = 1532620800L / v, d = 3; while (f > 0xfff0 && d > 0) { f >>= 3; d--; } f = 0x10000 - f; return new int[] { (int) ((f & 0xff00) | d), (int) (f & 0xff) }; }
    private void brancher(PluginCall c, UsbDevice d) {
        couper(); int v = Math.min(2_000_000, Math.max(300, c.getInt("vitesse", 115200)));
        try {
            UsbInterface f = donnees(d); UsbDeviceConnection l = m().openDevice(d); if (l == null || f == null) throw new Exception("il ne s'ouvre pas"); for (int i = 0; i < d.getInterfaceCount(); i++) l.claimInterface(d.getInterface(i), true);
            for (int k = 0; k < f.getEndpointCount(); k++) { UsbEndpoint e = f.getEndpoint(k); if (e.getType() != UsbConstants.USB_ENDPOINT_XFER_BULK) continue; if (e.getDirection() == UsbConstants.USB_DIR_IN) entree = e; else sortie = e; }
            if (d.getVendorId() == CH340) { byte[] b = new byte[8]; int[] q = vitesseCH340(v); l.controlTransfer(0xC0, 0x5f, 0, 0, b, 2, 1000); l.controlTransfer(0x40, 0xa1, 0, 0, null, 0, 1000); l.controlTransfer(0x40, 0x9a, 0x1312, q[0] | 0x80, null, 0, 1000); l.controlTransfer(0x40, 0x9a, 0x0f2c, q[1], null, 0, 1000); l.controlTransfer(0x40, 0x9a, 0x2518, 0xc3, null, 0, 1000); l.controlTransfer(0x40, 0xa4, ~0 & 0xffff, 0, null, 0, 1000); }
            else { int face0 = d.getInterface(0).getId(); byte[] b = { (byte) v, (byte) (v >> 8), (byte) (v >> 16), (byte) (v >> 24), 0, 0, 8 }; l.controlTransfer(0x21, 0x20, 0, face0, b, 7, 1000); l.controlTransfer(0x21, 0x22, 3, face0, null, 0, 1000); }
            lien = l; face = f; ouvert = d.getDeviceName(); vivant = true; new Thread(() -> { byte[] b = new byte[4096]; while (vivant && lien == l) { int n = l.bulkTransfer(entree, b, b.length, 250); if (n > 0) notifyListeners("octets", o("base64", Base64.encodeToString(b, 0, n, Base64.NO_WRAP))); } }).start(); c.resolve(o("id", ouvert, "vitesse", v));
        } catch (Exception e) { couper(); c.reject("câble : " + e.getMessage()); }
    }
    @PluginMethod
    public void ecrire(PluginCall c) {
        UsbDeviceConnection l = lien; if (l == null) { c.reject("câble : rien n'est ouvert"); return; } String t = c.getString("texte"); byte[] b = t != null ? t.getBytes(java.nio.charset.StandardCharsets.UTF_8) : Base64.decode(c.getString("base64", ""), Base64.DEFAULT);
        execute(() -> { int k = 0; while (k < b.length) { byte[] x = java.util.Arrays.copyOfRange(b, k, Math.min(b.length, k + 4096)); int n = l.bulkTransfer(sortie, x, x.length, 2000); if (n <= 0) { c.reject("câble : coupé"); return; } k += n; } c.resolve(o("n", k)); });
    }
    private void couper() { vivant = false; UsbDeviceConnection l = lien; lien = null; ouvert = ""; if (l != null) { try { if (face != null) l.releaseInterface(face); } catch (Exception e) { /* */ } l.close(); } face = null; }
    @PluginMethod public void fermer(PluginCall c) { couper(); c.resolve(); }
}
