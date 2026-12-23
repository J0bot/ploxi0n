package ch.j0bot.ploxi0n;

import android.Manifest;
import android.app.ActivityManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Rect;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.net.Uri;
import android.net.nsd.NsdManager;
import android.net.nsd.NsdServiceInfo;
import android.os.Build;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.os.StatFs;
import android.os.SystemClock;
import android.util.Base64;
import android.view.PixelCopy;
import android.view.View;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityManager;
import android.webkit.MimeTypeMap;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.Inet4Address;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

/*
 * ◈ PloxiApple, côté Android (2.1.0) : les mêmes noms et les mêmes réponses que PloxiApple en Swift, pour que la page n'ait qu'un seul code.
 * Ce qui n'existe que chez Apple (WeatherKit, ShazamKit, MusicKit, HomeKit, Game Center) est refusé en clair ; capacites() le dit d'avance.
 */
@CapacitorPlugin(name = "PloxiApple")
public class PloxiAppareil extends Plugin {
    private static final String CANAL = "direct", CANAL_LECTURE = "lecture";
    private final Handler fil = new Handler(Looper.getMainLooper());
    static JSObject o(Object... kv) { JSObject r = new JSObject(); for (int i = 0; i + 1 < kv.length; i += 2) r.put(String.valueOf(kv[i]), kv[i + 1]); return r; }
    private <T> T service(Class<T> c) { return getContext().getSystemService(c); }

    @PluginMethod
    public void capacites(PluginCall call) {
        JSArray l = new JSArray(); for (String s : new String[] { "lampe", "apercu", "capturerXer", "qr", "systeme", "assistance", "taille", "activites", "icone", "reseauChercher", "reseauResoudre", "httpFlux", "lecture", "ecranEveille", "mouvement" }) l.put(s);
        call.resolve(o("systeme", "android", "capacites", l));
    }
    // ---- seulement chez Apple ----
    private void seulement(PluginCall call, String quoi) { call.reject(quoi + " est un service d'Apple : pas sur Android", "SEULEMENT_IPHONE"); }
    @PluginMethod public void meteo(PluginCall c) { seulement(c, "WeatherKit"); }
    @PluginMethod public void shazam(PluginCall c) { seulement(c, "Shazam"); }
    @PluginMethod public void musiqueChercher(PluginCall c) { seulement(c, "Apple Music"); }
    @PluginMethod public void musiqueJouer(PluginCall c) { seulement(c, "Apple Music"); }
    @PluginMethod public void musiquePause(PluginCall c) { c.resolve(); }
    @PluginMethod public void maisonListe(PluginCall c) { seulement(c, "HomeKit"); }
    @PluginMethod public void maisonBasculer(PluginCall c) { seulement(c, "HomeKit"); }
    @PluginMethod public void gameCenter(PluginCall c) { c.resolve(o("connecte", false, "nom", "")); }
    @PluginMethod public void gameCenterScore(PluginCall c) { seulement(c, "Game Center"); }
    @PluginMethod public void gameCenterClassements(PluginCall c) { c.resolve(o("classements", new JSArray())); }
    @PluginMethod public void gameCenterOuvrir(PluginCall c) { seulement(c, "Game Center"); }
    @PluginMethod
    public void wifiRejoindre(PluginCall call) {
        String ssid = call.getString("ssid", ""), mdp = call.getString("mdp", ""); if (ssid.isEmpty()) { call.reject("wifi : un nom de réseau"); return; }
        if (Build.VERSION.SDK_INT < 30) { call.reject("rejoindre un Wi-Fi demande Android 11"); return; }
        android.net.wifi.WifiNetworkSuggestion.Builder b = new android.net.wifi.WifiNetworkSuggestion.Builder().setSsid(ssid); if (!mdp.isEmpty()) b.setWpa2Passphrase(mdp);
        ArrayList<android.net.wifi.WifiNetworkSuggestion> l = new ArrayList<>(); l.add(b.build());
        try { getActivity().startActivity(new Intent(android.provider.Settings.ACTION_WIFI_ADD_NETWORKS).putParcelableArrayListExtra(android.provider.Settings.EXTRA_WIFI_NETWORK_LIST, l)); call.resolve(o("ok", true, "ssid", ssid)); } catch (Exception e) { call.reject("wifi : " + e.getMessage()); }
    }

    // ---- 🔦 la lampe ----
    private boolean allumee = false;
    @PluginMethod
    public void lampe(PluginCall call) {
        CameraManager m = service(CameraManager.class); boolean v = call.getData().has("allume") ? Boolean.TRUE.equals(call.getBoolean("allume")) : !allumee; double niveau = Math.max(0.05, Math.min(1, call.getDouble("niveau", 1.0)));
        try {
            for (String id : m.getCameraIdList()) {
                CameraCharacteristics c = m.getCameraCharacteristics(id); if (!Boolean.TRUE.equals(c.get(CameraCharacteristics.FLASH_INFO_AVAILABLE))) continue;
                Integer max = Build.VERSION.SDK_INT >= 33 ? c.get(CameraCharacteristics.FLASH_INFO_STRENGTH_MAXIMUM_LEVEL) : null;
                if (v && max != null && max > 1) m.turnOnTorchWithStrengthLevel(id, Math.max(1, (int) Math.round(niveau * max))); else m.setTorchMode(id, v);
                allumee = v; call.resolve(o("allume", v)); return;
            }
            call.reject("pas de lampe sur cet appareil");
        } catch (Exception e) { call.reject("lampe : " + e.getMessage()); }
    }

    // ---- 👁 un fichier, dans l'app qui sait le lire ; ⌗ la capture d'un xer ; ↗ le QR ----
    @PluginMethod
    public void apercu(PluginCall call) {
        execute(() -> {
            try {
                String b64 = call.getString("base64"), chemin = call.getString("chemin"), url = call.getString("url"), nom = call.getString("nom", "fichier"); nom = nom.replaceAll("[/\\\\\\x00-\\x1f]", "-"); if (nom.startsWith(".")) nom = "fichier" + nom;
                File d = new File(getContext().getCacheDir(), "apercu"), f; d.mkdirs();
                if (b64 != null) { f = new File(d, nom); try (FileOutputStream w = new FileOutputStream(f)) { w.write(Base64.decode(b64, Base64.DEFAULT)); } }
                else if (chemin != null) { f = new File(chemin.replaceFirst("^file://", "")); String racine = getContext().getDataDir().getCanonicalPath(); File g = f.getCanonicalFile(); if (!g.isFile()) throw new Exception("introuvable"); if (g.getPath().startsWith(racine)) { f = new File(d, g.getName()); if (!f.getCanonicalPath().equals(g.getPath())) java.nio.file.Files.copy(g.toPath(), f.toPath(), java.nio.file.StandardCopyOption.REPLACE_EXISTING); } }
                else if (url != null && url.matches("(?i)https?://.*")) { String n = Uri.parse(url).getLastPathSegment(); f = new File(d, n == null || n.isEmpty() ? nom : n.replaceAll("[/\\\\]", "-")); HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection(); c.setConnectTimeout(10000); c.setReadTimeout(20000); try (InputStream s = c.getInputStream(); FileOutputStream w = new FileOutputStream(f)) { byte[] k = new byte[1 << 16]; int q; while ((q = s.read(k)) > 0) w.write(k, 0, q); } finally { c.disconnect(); } }
                else { call.reject("aperçu : base64, chemin ou url"); return; }
                int p = f.getName().lastIndexOf('.'); String t = p < 0 ? null : MimeTypeMap.getSingleton().getMimeTypeFromExtension(f.getName().substring(p + 1).toLowerCase());
                Uri u = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
                Intent i = new Intent(Intent.ACTION_VIEW).setDataAndType(u, t == null ? "*/*" : t).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); getActivity().startActivity(Intent.createChooser(i, f.getName())); call.resolve(o("ok", true));
            } catch (Exception e) { call.reject("aperçu : " + e.getMessage()); }
        });
    }

    @PluginMethod
    public void capturerXer(PluginCall call) {
        String propre = call.getString("id", "accueil").replaceAll("[^\\p{L}\\p{N}_-]", "-"), id = propre.substring(0, Math.min(80, propre.length()));
        fil.post(() -> {
            View w = getBridge().getWebView(); int l = w.getWidth(), h = w.getHeight(); if (l <= 0 || h <= 0) { call.reject("capture : pas de page"); return; }
            int[] p = new int[2]; w.getLocationInWindow(p); Bitmap b = Bitmap.createBitmap(l / 2, h / 2, Bitmap.Config.ARGB_8888);
            try { PixelCopy.request(getActivity().getWindow(), new Rect(p[0], p[1], p[0] + l, p[1] + h), b, (r) -> {
                if (r != PixelCopy.SUCCESS) { call.reject("capture : " + r); return; }
                execute(() -> { try { File d = new File(getContext().getCacheDir(), "xers"); d.mkdirs(); File f = new File(d, id + ".jpg"); try (FileOutputStream s = new FileOutputStream(f)) { b.compress(Bitmap.CompressFormat.JPEG, 72, s); } call.resolve(o("chemin", f.getAbsolutePath(), "largeur", b.getWidth(), "hauteur", b.getHeight())); } catch (Exception e) { call.reject("capture : " + e.getMessage()); } });
            }, fil); } catch (IllegalArgumentException e) { call.reject("capture : l'écran n'est pas là"); }
        });
    }

    @PluginMethod
    public void qr(PluginCall call) {
        String t = call.getString("texte", ""); if (t.isEmpty()) { call.reject("qr : un texte"); return; } int e = Math.max(4, Math.min(24, call.getInt("echelle", 12)));
        try {
            Map<com.google.zxing.EncodeHintType, Object> k = new java.util.EnumMap<>(com.google.zxing.EncodeHintType.class); k.put(com.google.zxing.EncodeHintType.MARGIN, 1); k.put(com.google.zxing.EncodeHintType.CHARACTER_SET, "UTF-8"); k.put(com.google.zxing.EncodeHintType.ERROR_CORRECTION, com.google.zxing.qrcode.decoder.ErrorCorrectionLevel.M);
            com.google.zxing.common.BitMatrix m = new com.google.zxing.qrcode.QRCodeWriter().encode(t, com.google.zxing.BarcodeFormat.QR_CODE, 0, 0, k); int n = m.getWidth(); int[] c = new int[n * n]; for (int i = 0; i < c.length; i++) c[i] = m.get(i % n, i / n) ? 0xFF000000 : 0xFFFFFFFF;
            ByteArrayOutputStream s = new ByteArrayOutputStream(); Bitmap.createScaledBitmap(Bitmap.createBitmap(c, n, n, Bitmap.Config.ARGB_8888), n * e, n * e, false).compress(Bitmap.CompressFormat.PNG, 100, s);
            call.resolve(o("base64", Base64.encodeToString(s.toByteArray(), Base64.NO_WRAP), "cote", n * e));
        } catch (Exception x) { call.reject("qr : " + x.getMessage()); }
    }

    // ---- ◆ l'icône, ⊕ la taille, ♿ les aides, ▤ le système, ☀ l'écran ----
    @PluginMethod
    public void icone(PluginCall call) {
        String nom = call.getString("nom", ""); boolean x = nom.equals("AppIcon-Xeroction"); if (!nom.isEmpty() && !x) { call.reject("icône inconnue"); return; }
        PackageManager p = getContext().getPackageManager(); String base = MainActivity.class.getPackage().getName();
        // d'abord allumer la nouvelle, puis éteindre l'autre : l'app ne disparaît jamais de l'écran d'accueil
        p.setComponentEnabledSetting(new ComponentName(getContext(), base + (x ? ".IconeXeroction" : ".IconeBase")), PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);
        p.setComponentEnabledSetting(new ComponentName(getContext(), base + (x ? ".IconeBase" : ".IconeXeroction")), PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
        call.resolve(o("nom", nom));
    }
    @PluginMethod
    public void iconeActuelle(PluginCall call) { boolean x = getContext().getPackageManager().getComponentEnabledSetting(new ComponentName(getContext(), MainActivity.class.getPackage().getName() + ".IconeXeroction")) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED; call.resolve(o("nom", x ? "AppIcon-Xeroction" : "", "possible", true)); }
    @PluginMethod
    public void taille(PluginCall call) { double z = Math.min(1.6, Math.max(0.8, call.getDouble("zoom", 1.0))); fil.post(() -> { getBridge().getWebView().getSettings().setTextZoom((int) Math.round(z * 100)); call.resolve(o("zoom", z)); }); }
    @PluginMethod
    public void assistance(PluginCall call) {
        AccessibilityManager a = service(AccessibilityManager.class); android.content.res.Configuration c = getContext().getResources().getConfiguration(); float anim = android.provider.Settings.Global.getFloat(getContext().getContentResolver(), android.provider.Settings.Global.ANIMATOR_DURATION_SCALE, 1f);
        call.resolve(o("voiceOver", a.isTouchExplorationEnabled(), "selection", a.isEnabled() && !a.isTouchExplorationEnabled(), "assistiveTouch", false, "texteGras", Build.VERSION.SDK_INT >= 31 && c.fontWeightAdjustment >= 300 && c.fontWeightAdjustment < 1000, "mouvementReduit", anim == 0f, "grandTexte", c.fontScale >= 1.5f));
    }
    @PluginMethod
    public void systeme(PluginCall call) {
        PowerManager p = service(PowerManager.class); int t = Build.VERSION.SDK_INT >= 29 ? p.getCurrentThermalStatus() : -1; ActivityManager.MemoryInfo m = new ActivityManager.MemoryInfo(); service(ActivityManager.class).getMemoryInfo(m); StatFs s = new StatFs(Environment.getDataDirectory().getPath());
        call.resolve(o("thermique", t < 0 ? "inconnu" : t == 0 ? "nominal" : t <= 2 ? "tiede" : t == 3 ? "chaud" : "critique", "economie", p.isPowerSaveMode(), "memoire", (double) m.totalMem, "coeurs", Runtime.getRuntime().availableProcessors(), "depuis", SystemClock.elapsedRealtime() / 1000.0, "disqueLibre", (double) s.getAvailableBytes(), "disqueTotal", (double) s.getTotalBytes()));
    }
    @PluginMethod
    public void ecranEveille(PluginCall call) { boolean v = Boolean.TRUE.equals(call.getBoolean("actif", true)); fil.post(() -> { if (v) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); call.resolve(o("actif", v)); }); }

    // ---- 🏝 les activités en direct : une notification qui reste (chrono, progression) ----
    private Notification direct(PluginCall c, String px) {
        NotificationManager n = service(NotificationManager.class); n.createNotificationChannel(new NotificationChannel(CANAL, "En direct", NotificationManager.IMPORTANCE_LOW));
        PendingIntent p = PendingIntent.getActivity(getContext(), px.hashCode(), new Intent(Intent.ACTION_VIEW, Uri.parse("ploxi0n://px/" + Uri.encode(px)), getContext(), MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Double debut = c.getDouble("debut"), fin = c.getDouble("fin"), pr = c.getDouble("progression"), m = c.getDouble("cibleM"); String cible = c.getString("cible"), sous = c.getString("sous", "") + (cible == null ? "" : " · " + cible + (m == null ? "" : " " + Math.round(m) + " m"));
        Notification.Builder b = new Notification.Builder(getContext(), CANAL).setSmallIcon(android.R.drawable.ic_popup_sync).setContentTitle(c.getString("titre", "ploxi0n")).setContentText(sous).setContentIntent(p).setOngoing(true).setOnlyAlertOnce(true).setVisibility(Notification.VISIBILITY_PUBLIC);
        if (fin != null && fin > System.currentTimeMillis()) b.setUsesChronometer(true).setChronometerCountDown(true).setShowWhen(true).setWhen(fin.longValue()); else if (debut != null) b.setUsesChronometer(true).setShowWhen(true).setWhen(debut.longValue());
        if (pr != null) b.setProgress(1000, (int) Math.round(Math.max(0, Math.min(1, pr)) * 1000), false); return b.build();
    }
    private final Map<String, String> enDirect = new ConcurrentHashMap<>();
    @PluginMethod
    public void activiteDebut(PluginCall call) {
        if (!service(NotificationManager.class).areNotificationsEnabled()) { call.reject("notifications coupées : Réglages › Applications › ploxi0n"); return; }
        String id = java.util.UUID.randomUUID().toString(), px = call.getString("ploxion", "accueil"); enDirect.put(id, px); service(NotificationManager.class).notify(id, 1, direct(call, px)); call.resolve(o("id", id));
    }
    @PluginMethod
    public void activiteMaj(PluginCall call) { String id = call.getString("id", ""), px = enDirect.get(id); if (px == null) { call.reject("activité inconnue"); return; } service(NotificationManager.class).notify(id, 1, direct(call, px)); call.resolve(); }
    @PluginMethod
    public void activiteFin(PluginCall call) { String id = call.getString("id"); NotificationManager n = service(NotificationManager.class); int k = 0; if (id != null) { n.cancel(id, 1); k = enDirect.remove(id) == null ? 0 : 1; } else { for (String x : enDirect.keySet()) { n.cancel(x, 1); k++; } enDirect.clear(); } call.resolve(o("n", k)); }

    // ---- 🤖 le réseau local ----
    @PluginMethod
    public void reseauChercher(PluginCall call) {
        NsdManager m = service(NsdManager.class); long duree = (long) Math.max(1000, Math.min(15000, call.getDouble("duree", 4000.0))); Map<String, JSObject> vus = new ConcurrentHashMap<>(); List<NsdManager.DiscoveryListener> l = new ArrayList<>(); JSArray types = call.getArray("types", new JSArray());
        for (int i = 0; i < Math.min(16, types.length()); i++) {
            String t = types.optString(i); if (!t.startsWith("_") || !t.endsWith("._tcp")) continue;
            NsdManager.DiscoveryListener d = new NsdManager.DiscoveryListener() {
                @Override public void onServiceFound(NsdServiceInfo s) { vus.put(t + "|" + s.getServiceName(), o("nom", s.getServiceName(), "type", t, "domaine", "local.", "txt", new JSObject())); }
                @Override public void onServiceLost(NsdServiceInfo s) {} @Override public void onDiscoveryStarted(String x) {} @Override public void onDiscoveryStopped(String x) {} @Override public void onStartDiscoveryFailed(String x, int e) {} @Override public void onStopDiscoveryFailed(String x, int e) {}
            };
            try { m.discoverServices(t, NsdManager.PROTOCOL_DNS_SD, d); l.add(d); } catch (Exception e) { /* un type refusé n'arrête pas les autres */ }
        }
        fil.postDelayed(() -> { for (NsdManager.DiscoveryListener d : l) try { m.stopServiceDiscovery(d); } catch (Exception e) { /* */ } JSArray r = new JSArray(); for (JSObject s : vus.values()) r.put(s); call.resolve(o("services", r)); }, duree);
    }
    @PluginMethod
    public void reseauResoudre(PluginCall call) {
        String nom = call.getString("nom"), type = call.getString("type"); if (nom == null || type == null) { call.reject("résoudre : nom et type"); return; }
        NsdServiceInfo s = new NsdServiceInfo(); s.setServiceName(nom); s.setServiceType(type); AtomicBoolean fini = new AtomicBoolean();
        service(NsdManager.class).resolveService(s, new NsdManager.ResolveListener() {
            @Override public void onResolveFailed(NsdServiceInfo x, int e) { if (fini.compareAndSet(false, true)) call.reject("résoudre : erreur " + e); }
            @Override public void onServiceResolved(NsdServiceInfo x) {
                java.net.InetAddress a = x.getHost(); if (Build.VERSION.SDK_INT >= 34) for (java.net.InetAddress y : x.getHostAddresses()) if (y instanceof Inet4Address) a = y;
                if (fini.compareAndSet(false, true)) { if (a instanceof Inet4Address) call.resolve(o("hote", a.getHostAddress(), "port", x.getPort())); else call.reject("résoudre : pas d'adresse IPv4"); }
            }
        });
        fil.postDelayed(() -> { if (fini.compareAndSet(false, true)) call.reject("résoudre : délai dépassé"); }, 6000);
    }
    @PluginMethod
    public void httpFlux(PluginCall call) {
        String u = call.getString("url", ""); if (!u.matches("(?i)https?://.*")) { call.reject("flux : une url http"); return; } long duree = (long) Math.max(300, Math.min(10000, call.getDouble("duree", 2000.0)));
        new Thread(() -> {
            JSArray l = new JSArray(); int statut = 0; HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL(u).openConnection(); c.setConnectTimeout((int) duree + 3000); c.setReadTimeout((int) duree); c.setRequestProperty("Accept", "text/event-stream"); JSObject e = call.getObject("entetes", new JSObject()); for (Iterator<String> i = e.keys(); i.hasNext();) { String k = i.next(); c.setRequestProperty(k, e.optString(k)); }
                statut = c.getResponseCode(); HttpURLConnection f = c; fil.postDelayed(() -> new Thread(f::disconnect).start(), duree);
                InputStream s = statut >= 400 ? c.getErrorStream() : c.getInputStream(); if (s != null) { BufferedReader r = new BufferedReader(new InputStreamReader(s, StandardCharsets.UTF_8)); String x; while (l.length() < 3000 && (x = r.readLine()) != null) l.put(x); }
            } catch (Exception e) { /* la fin voulue (la durée écoulée) arrive ici aussi : on rend ce qui a été lu */ } finally { if (c != null) c.disconnect(); }
            call.resolve(o("lignes", l, "statut", statut));
        }).start();
    }

    // ---- ♫ à l'écoute : l'écran verrouillé, les écouteurs ----
    private MediaSession session = null; private String pochetteUrl = ""; private Bitmap pochette = null;
    private void commande(String c, Long position) { JSObject d = o("commande", c); if (position != null) d.put("position", position / 1000.0); notifyListeners("lecture", d); }
    @PluginMethod
    public void lecture(PluginCall call) {
        fil.post(() -> {
            if (session == null) {
                session = new MediaSession(getContext(), "ploxi0n"); session.setCallback(new MediaSession.Callback() {
                    @Override public void onPlay() { commande("play", null); } @Override public void onPause() { commande("pause", null); } @Override public void onSkipToNext() { commande("suivant", null); } @Override public void onSkipToPrevious() { commande("precedent", null); } @Override public void onSeekTo(long p) { commande("seekto", p); } @Override public void onStop() { commande("pause", null); }
                });
            }
            boolean joue = Boolean.TRUE.equals(call.getBoolean("enLecture", true)), suiv = Boolean.TRUE.equals(call.getBoolean("suivant", true)), prec = Boolean.TRUE.equals(call.getBoolean("precedent", true)); String image = call.getString("image", "");
            session.setPlaybackState(new PlaybackState.Builder().setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_SEEK_TO | (suiv ? PlaybackState.ACTION_SKIP_TO_NEXT : 0) | (prec ? PlaybackState.ACTION_SKIP_TO_PREVIOUS : 0)).setState(joue ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED, (long) (call.getDouble("position", 0.0) * 1000), joue ? 1f : 0f).build());
            montrer(call.getString("titre", ""), call.getString("artiste", ""), call.getString("album", ""), (long) (call.getDouble("duree", 0.0) * 1000), joue); session.setActive(true); call.resolve();
            if (!image.equals(pochetteUrl)) { pochetteUrl = image; pochette = null; if (image.startsWith("https://")) execute(() -> { try (InputStream s = new URL(image).openStream()) { Bitmap b = BitmapFactory.decodeStream(s); fil.post(() -> { if (image.equals(pochetteUrl) && session != null) { pochette = b; montrer(call.getString("titre", ""), call.getString("artiste", ""), call.getString("album", ""), (long) (call.getDouble("duree", 0.0) * 1000), joue); } }); } catch (Exception e) { /* sans pochette */ } }); }
        });
    }
    private void montrer(String titre, String artiste, String album, long duree, boolean joue) {
        MediaMetadata.Builder b = new MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, titre).putString(MediaMetadata.METADATA_KEY_ARTIST, artiste).putString(MediaMetadata.METADATA_KEY_ALBUM, album); if (duree > 0) b.putLong(MediaMetadata.METADATA_KEY_DURATION, duree); if (pochette != null) b.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, pochette); session.setMetadata(b.build());
        NotificationManager n = service(NotificationManager.class); if (!n.areNotificationsEnabled()) return; n.createNotificationChannel(new NotificationChannel(CANAL_LECTURE, "À l'écoute", NotificationManager.IMPORTANCE_LOW));
        PendingIntent p = PendingIntent.getActivity(getContext(), 7, new Intent(getContext(), MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        n.notify("lecture", 2, new Notification.Builder(getContext(), CANAL_LECTURE).setSmallIcon(android.R.drawable.ic_media_play).setContentTitle(titre).setContentText(artiste).setLargeIcon(pochette).setContentIntent(p).setOngoing(joue).setVisibility(Notification.VISIBILITY_PUBLIC).setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken())).build());
    }
    @PluginMethod
    public void lectureFin(PluginCall call) { fil.post(() -> { fermerLecture(); call.resolve(); }); }
    private void fermerLecture() { service(NotificationManager.class).cancel("lecture", 2); if (session != null) { session.setActive(false); session.release(); session = null; } pochetteUrl = ""; pochette = null; }

    // ---- le mouvement ----
    private SensorEventListener mouvement = null;
    private final float[] g = new float[3], a = new float[3], r = new float[3], rot = new float[9], att = new float[3]; private boolean nord = false;
    @PluginMethod
    public void mouvementDebut(PluginCall call) {
        SensorManager m = service(SensorManager.class); double hz = Math.max(5, Math.min(60, call.getDouble("hz", 30.0))); int pas = (int) (1e6 / hz); Sensor grav = m.getDefaultSensor(Sensor.TYPE_GRAVITY);
        if (grav == null) { call.reject("pas de gyroscope sur cet appareil"); return; } if (mouvement != null) { call.resolve(); return; }
        long[] der = { 0 }; mouvement = new SensorEventListener() {
            @Override public void onAccuracyChanged(Sensor s, int v) {}
            @Override public void onSensorChanged(SensorEvent e) {
                int t = e.sensor.getType();
                if (t == Sensor.TYPE_LINEAR_ACCELERATION) { System.arraycopy(e.values, 0, a, 0, 3); return; } if (t == Sensor.TYPE_GYROSCOPE) { System.arraycopy(e.values, 0, r, 0, 3); return; }
                if (t == Sensor.TYPE_ROTATION_VECTOR) { SensorManager.getRotationMatrixFromVector(rot, e.values); SensorManager.getOrientation(rot, att); nord = true; return; }
                System.arraycopy(e.values, 0, g, 0, 3); if (e.timestamp - der[0] < pas * 900L) return; der[0] = e.timestamp; float G = SensorManager.GRAVITY_EARTH;
                // Android et iOS ont des signes opposés pour la gravité : on rend celui d'iOS (posé à plat, écran vers le haut : gz = -1)
                double cap = nord ? (Math.toDegrees(att[0]) + 360) % 360 : -1; double gx = -g[0] / G, gy = -g[1] / G, gz = -g[2] / G;
                notifyListeners("mouvement", o("cap", cap, "roll", Math.atan2(gx, -gz), "pitch", Math.atan2(-gy, Math.hypot(gx, gz)), "yaw", nord ? -att[0] : 0, "gx", gx, "gy", gy, "gz", gz, "ax", a[0] / G, "ay", a[1] / G, "az", a[2] / G, "rx", r[0], "ry", r[1], "rz", r[2]));
            }
        };
        for (int t : new int[] { Sensor.TYPE_LINEAR_ACCELERATION, Sensor.TYPE_GYROSCOPE, Sensor.TYPE_ROTATION_VECTOR }) { Sensor s = m.getDefaultSensor(t); if (s != null) m.registerListener(mouvement, s, pas, fil); }
        m.registerListener(mouvement, grav, pas, fil); call.resolve();
    }
    @PluginMethod
    public void mouvementFin(PluginCall call) { if (mouvement != null) service(SensorManager.class).unregisterListener(mouvement); mouvement = null; call.resolve(); }
    @Override
    protected void handleOnDestroy() { if (mouvement != null) service(SensorManager.class).unregisterListener(mouvement); mouvement = null; fermerLecture(); for (String x : enDirect.keySet()) service(NotificationManager.class).cancel(x, 1); }
}
