package ch.j0bot.ploxi0n;

import android.content.Context;
import android.net.nsd.NsdManager;
import android.net.nsd.NsdServiceInfo;
import android.os.Build;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.Collections;
import java.util.Iterator;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

/*
 * ⬡ PloxiReseau (2.0.5) : deux tuyaux, et rien qui décide. Les mêmes méthodes et les mêmes réponses que le Swift (AppDelegate.swift).
 *
 *   LE SERVEUR (RS-7 : « avec ploxi0n, on a déjà un labo local qu'on peut serve ») : il écoute, lit une requête HTTP/1.1, la donne au JS
 *   (événement « requete » { id, methode, chemin, entetes, corps, de }) et porte sa réponse. Qui a le droit de quoi : src/boxion-local/serveur.js.
 *     servir({ port, nom })  → { port, adresses: [{ ip, sorte, interface }] }    et s'annonce en Bonjour (_xion._tcp)
 *     repondre({ id, statut, entetes, corps | corps64 })   ·   cesser()   ·   etat()
 *
 *   L'ÉCOUTE (bion-1) : en UDP, il envoie « suivre » à un bion, qui répond ses mesures en direct ; elles arrivent au JS par paquets de 50 ms.
 *     chercher({ type, duree })        → { services: [{ nom, hote, port }] }   qui s'annonce (Bonjour)
 *     suivre({ hote, port, message })  → événement « mesures » { paquets: [texte…] }   ·   lacher()
 *
 * Bornes : 32 Ko d'en-têtes, 8,5 Mo de corps, 12 demandes à la fois, 15 s pour écrire sa demande, 30 s pour la réponse.
 */
@CapacitorPlugin(name = "PloxiReseau")
public class PloxiReseau extends Plugin {

    static final int ENTETES_MAX = 32 * 1024, CORPS_MAX = 8_500_000, A_LA_FOIS = 12;

    static class Reponse { int statut; JSObject entetes; byte[] corps; }

    private volatile ServerSocket ecoute;
    private ExecutorService ouvriers;
    private final AtomicInteger numero = new AtomicInteger();
    private final Map<String, CompletableFuture<Reponse>> attente = new ConcurrentHashMap<>();
    private NsdManager.RegistrationListener annonce;
    private volatile DatagramSocket udp;

    // ---- le serveur ----
    @PluginMethod
    public synchronized void servir(PluginCall call) {
        if (ecoute != null && !ecoute.isClosed()) { call.resolve(lire()); return; }
        int port = call.getInt("port", 8730);
        try {
            ServerSocket s = new ServerSocket();
            s.setReuseAddress(true);
            s.bind(new InetSocketAddress(port), 50);   // toutes les interfaces : le Wi-Fi, le partage de connexion, le tunnel du xion
            ecoute = s;
            ouvriers = Executors.newFixedThreadPool(A_LA_FOIS);
            Thread t = new Thread(() -> accepter(s), "ploxi-serveur");
            t.setDaemon(true);
            t.start();
            annoncer(call.getString("nom", "ploxi0n"), port);
            call.resolve(lire());
        } catch (IOException e) {
            ecoute = null;
            call.reject("le port " + port + " est pris : " + e.getMessage());
        }
    }

    private void accepter(ServerSocket s) {
        while (!s.isClosed()) {
            try {
                Socket c = s.accept();
                ExecutorService o = ouvriers;
                if (o == null || o.isShutdown()) { fermer(c); return; }
                o.execute(() -> traiter(c));
            } catch (IOException e) {
                return;   // fermé
            } catch (java.util.concurrent.RejectedExecutionException e) {
                return;
            }
        }
    }

    private static void fermer(Socket c) { try { c.close(); } catch (IOException e) { /* déjà */ } }

    private void traiter(Socket c) {
        String id = null;
        try {
            c.setSoTimeout(15000);
            InputStream in = new BufferedInputStream(c.getInputStream());
            String tete = lireEntetes(in);
            if (tete == null) { fermer(c); return; }
            String[] lignes = tete.split("\r\n");
            String[] p = lignes[0].split(" ");
            if (p.length < 3 || !p[2].startsWith("HTTP/1.")) { ecrire(c, simple(400)); return; }
            JSObject h = new JSObject();
            for (int i = 1; i < lignes.length; i++) {
                int k = lignes[i].indexOf(':');
                if (k > 0) h.put(lignes[i].substring(0, k).trim().toLowerCase(Locale.ROOT), lignes[i].substring(k + 1).trim());
            }
            if (h.has("transfer-encoding")) { ecrire(c, simple(411)); return; }
            long n = 0;
            try { n = h.has("content-length") ? Long.parseLong(h.getString("content-length", "0")) : 0; } catch (NumberFormatException e) { n = -1; }
            if (n < 0) { ecrire(c, simple(400)); return; }
            if (n > CORPS_MAX) { ecrire(c, simple(413)); return; }
            if ("100-continue".equalsIgnoreCase(h.getString("expect", ""))) c.getOutputStream().write("HTTP/1.1 100 Continue\r\n\r\n".getBytes(StandardCharsets.US_ASCII));
            byte[] corps = new byte[(int) n];
            int lu = 0;
            while (lu < n) { int r = in.read(corps, lu, (int) n - lu); if (r < 0) { fermer(c); return; } lu += r; }

            id = String.valueOf(numero.incrementAndGet());
            CompletableFuture<Reponse> f = new CompletableFuture<>();
            attente.put(id, f);
            JSObject o = new JSObject();
            o.put("id", id);
            o.put("methode", p[0]);
            o.put("chemin", p[1]);
            o.put("entetes", h);
            o.put("corps", new String(corps, StandardCharsets.UTF_8));
            o.put("de", c.getInetAddress().getHostAddress());
            { String moi = c.getLocalAddress().getHostAddress(); o.put("ici", (moi.contains(":") ? "[" + moi + "]" : moi) + ":" + c.getLocalPort()); }   // (2.0.12, RS-B) où cette connexion est arrivée
            notifyListeners("requete", o);
            Reponse r;
            try { r = f.get(30, TimeUnit.SECONDS); } catch (Exception e) { r = simple(504); }
            ecrire(c, r);
        } catch (IOException e) {
            /* l'autre est parti */
        } finally {
            if (id != null) attente.remove(id);
            fermer(c);
        }
    }

    /** la ligne de demande et les en-têtes ; null : trop long, ou coupé */
    static String lireEntetes(InputStream in) throws IOException {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        int etat = 0;
        while (b.size() < ENTETES_MAX) {
            int o = in.read();
            if (o < 0) return null;
            b.write(o);
            etat = (o == '\r' && (etat == 0 || etat == 2)) || (o == '\n' && (etat == 1 || etat == 3)) ? etat + 1 : (o == '\r' ? 1 : 0);
            if (etat == 4) { String s = new String(b.toByteArray(), StandardCharsets.ISO_8859_1); return s.substring(0, s.length() - 4); }
        }
        return null;
    }

    static Reponse simple(int statut) { Reponse r = new Reponse(); r.statut = statut; r.entetes = new JSObject(); r.corps = new byte[0]; return r; }

    private static void ecrire(Socket c, Reponse r) throws IOException {
        StringBuilder s = new StringBuilder("HTTP/1.1 ").append(r.statut).append(' ').append(r.statut < 400 ? "OK" : "Non").append("\r\n");
        for (Iterator<String> it = r.entetes.keys(); it.hasNext(); ) {
            String k = it.next(), v = r.entetes.getString(k, "");
            if (k.matches("[A-Za-z0-9-]+") && v != null && v.indexOf('\r') < 0 && v.indexOf('\n') < 0) s.append(k).append(": ").append(v).append("\r\n");
        }
        s.append("Content-Length: ").append(r.corps.length).append("\r\nConnection: close\r\n\r\n");
        OutputStream o = c.getOutputStream();
        o.write(s.toString().getBytes(StandardCharsets.ISO_8859_1));
        o.write(r.corps);
        o.flush();
    }

    @PluginMethod
    public void repondre(PluginCall call) {
        CompletableFuture<Reponse> f = attente.remove(call.getString("id", ""));
        if (f != null) {
            Reponse r = new Reponse();
            r.statut = call.getInt("statut", 200);
            r.entetes = call.getObject("entetes", new JSObject());
            String b64 = call.getString("corps64");
            try { r.corps = b64 != null ? Base64.decode(b64, Base64.DEFAULT) : call.getString("corps", "").getBytes(StandardCharsets.UTF_8); }
            catch (IllegalArgumentException e) { r = simple(500); }
            f.complete(r);
        }
        call.resolve();
    }

    @PluginMethod
    public synchronized void cesser(PluginCall call) { arreter(); call.resolve(); }

    private synchronized void arreter() {
        try { if (ecoute != null) ecoute.close(); } catch (IOException e) { /* déjà */ }
        ecoute = null;
        if (ouvriers != null) ouvriers.shutdownNow();
        ouvriers = null;
        for (CompletableFuture<Reponse> f : attente.values()) f.complete(simple(503));
        attente.clear();
        if (annonce != null) { try { ((NsdManager) getContext().getSystemService(Context.NSD_SERVICE)).unregisterService(annonce); } catch (Exception e) { /* pas annoncé */ } annonce = null; }
    }

    private void annoncer(String nom, int port) {
        try {
            NsdServiceInfo i = new NsdServiceInfo();
            i.setServiceName(nom.length() > 60 ? nom.substring(0, 60) : nom);
            i.setServiceType("_xion._tcp");
            i.setPort(port);
            annonce = new NsdManager.RegistrationListener() {
                @Override public void onServiceRegistered(NsdServiceInfo s) { }
                @Override public void onRegistrationFailed(NsdServiceInfo s, int e) { annonce = null; }
                @Override public void onServiceUnregistered(NsdServiceInfo s) { }
                @Override public void onUnregistrationFailed(NsdServiceInfo s, int e) { }
            };
            ((NsdManager) getContext().getSystemService(Context.NSD_SERVICE)).registerService(i, NsdManager.PROTOCOL_DNS_SD, annonce);
        } catch (Exception e) {
            annonce = null;   // sans annonce, l'adresse suffit
        }
    }

    @PluginMethod
    public void etat(PluginCall call) { call.resolve(lire()); }

    private JSObject lire() {
        JSObject o = new JSObject();
        ServerSocket s = ecoute;
        o.put("actif", s != null && !s.isClosed());
        o.put("port", s != null ? s.getLocalPort() : 0);
        o.put("adresses", adresses());
        return o;
    }

    /** où ce téléphone se joint : le Wi-Fi, le partage de connexion, le xion (10.77.… ou fd77:…), une IPv6 */
    static JSArray adresses() {
        JSArray l = new JSArray();
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp() || n.isLoopback()) continue;
                for (InetAddress a : Collections.list(n.getInetAddresses())) {
                    if (a.isLoopbackAddress() || a.isLinkLocalAddress() || a.isMulticastAddress()) continue;
                    String ip = a.getHostAddress();
                    if (ip == null) continue;
                    int z = ip.indexOf('%');
                    if (z >= 0) ip = ip.substring(0, z);
                    JSObject o = new JSObject();
                    o.put("ip", ip);
                    o.put("interface", n.getName());
                    o.put("sorte", sorte(n.getName(), ip, a instanceof Inet4Address));
                    l.put(o);
                }
            }
        } catch (Exception e) { /* aucune interface */ }
        return l;
    }

    static String sorte(String n, String ip, boolean v4) {
        if (ip.startsWith("10.77.") || ip.toLowerCase(Locale.ROOT).startsWith("fd77:")) return "xion";
        if (n.startsWith("wlan")) return v4 ? "wifi" : "ipv6";
        if (n.startsWith("ap") || n.startsWith("swlan") || n.startsWith("rndis") || n.startsWith("ncm")) return "partage";
        if (n.startsWith("rmnet") || n.startsWith("ccmni")) return "mobile";
        return v4 ? "reseau" : "ipv6";
    }

    // ---- qui s'annonce ----
    @PluginMethod
    public void chercher(PluginCall call) {
        String type = call.getString("type", "_xion._tcp");
        long duree = Math.max(500, Math.min(10000, call.getInt("duree", 3000)));
        NsdManager m = (NsdManager) getContext().getSystemService(Context.NSD_SERVICE);
        Map<String, JSObject> vus = new ConcurrentHashMap<>();
        java.util.concurrent.LinkedBlockingQueue<NsdServiceInfo> file = new java.util.concurrent.LinkedBlockingQueue<>();
        NsdManager.DiscoveryListener l = new NsdManager.DiscoveryListener() {
            @Override public void onServiceFound(NsdServiceInfo s) { file.offer(s); }
            @Override public void onServiceLost(NsdServiceInfo s) { }
            @Override public void onDiscoveryStarted(String t) { }
            @Override public void onDiscoveryStopped(String t) { }
            @Override public void onStartDiscoveryFailed(String t, int e) { }
            @Override public void onStopDiscoveryFailed(String t, int e) { }
        };
        new Thread(() -> {
            boolean parti = false;
            try { m.discoverServices(type, NsdManager.PROTOCOL_DNS_SD, l); parti = true; } catch (Exception e) { /* pas de Bonjour ici */ }
            long fin = System.currentTimeMillis() + duree;
            while (parti && System.currentTimeMillis() < fin) {
                try {
                    NsdServiceInfo s = file.poll(100, TimeUnit.MILLISECONDS);
                    if (s != null) resoudre(m, s, vus);   // une à la fois : Android refuse deux résolutions en même temps
                } catch (InterruptedException e) { break; }
            }
            if (parti) { try { m.stopServiceDiscovery(l); } catch (Exception e) { /* déjà arrêtée */ } }
            JSObject o = new JSObject();
            JSArray r = new JSArray();
            for (JSObject x : vus.values()) r.put(x);
            o.put("services", r);
            call.resolve(o);
        }, "ploxi-chercher").start();
    }

    @SuppressWarnings("deprecation")
    private static void resoudre(NsdManager m, NsdServiceInfo s, Map<String, JSObject> vus) throws InterruptedException {
        java.util.concurrent.CountDownLatch fait = new java.util.concurrent.CountDownLatch(1);
        try {
            m.resolveService(s, new NsdManager.ResolveListener() {
                @Override public void onResolveFailed(NsdServiceInfo i, int e) { fait.countDown(); }
                @Override public void onServiceResolved(NsdServiceInfo i) {
                    InetAddress a = i.getHost();
                    if (a != null && a.getHostAddress() != null) {
                        JSObject o = new JSObject();
                        o.put("nom", i.getServiceName());
                        o.put("hote", a.getHostAddress());
                        o.put("port", i.getPort());
                        vus.put(i.getServiceName(), o);
                    }
                    fait.countDown();
                }
            });
            fait.await(2, TimeUnit.SECONDS);
        } catch (IllegalArgumentException e) { /* déjà en cours */ }
    }

    // ---- l'écoute en UDP ----
    @PluginMethod
    public synchronized void suivre(PluginCall call) {
        String hote = call.getString("hote", "");
        int port = call.getInt("port", 8733);
        byte[] m = call.getString("message", "suivre").getBytes(StandardCharsets.UTF_8);
        lacherUdp();
        try {
            DatagramSocket s = new DatagramSocket();
            s.setSoTimeout(50);
            udp = s;
            Thread t = new Thread(() -> ecouter(s, hote, port, m), "ploxi-mesures");
            t.setDaemon(true);
            t.start();
            call.resolve();
        } catch (IOException e) {
            call.reject("l'écoute n'a pas pu s'ouvrir : " + e.getMessage());
        }
    }

    private void ecouter(DatagramSocket s, String hote, int port, byte[] message) {
        ArrayDeque<String> recus = new ArrayDeque<>();
        byte[] b = new byte[2048];
        long demande = 0, rendu = System.currentTimeMillis();
        InetAddress a = null;
        while (!s.isClosed() && udp == s) {
            long t = System.currentTimeMillis();
            try {
                if (a == null) a = InetAddress.getByName(hote);
                if (t - demande > 2000) { s.send(new DatagramPacket(message, message.length, a, port)); demande = t; }   // redemandé : il a pu redémarrer
                DatagramPacket p = new DatagramPacket(b, b.length);
                s.receive(p);
                if (p.getAddress().equals(a)) { recus.add(new String(p.getData(), 0, p.getLength(), StandardCharsets.UTF_8)); while (recus.size() > 20) recus.poll(); }
            } catch (java.net.SocketTimeoutException e) {
                /* rien en 50 ms */
            } catch (IOException e) {
                if (s.isClosed()) return;
                try { Thread.sleep(500); } catch (InterruptedException x) { return; }
            }
            if (System.currentTimeMillis() - rendu >= 50 && !recus.isEmpty()) {
                rendu = System.currentTimeMillis();
                JSObject o = new JSObject();
                JSArray l = new JSArray();
                for (String x : recus) l.put(x);
                recus.clear();
                o.put("paquets", l);
                notifyListeners("mesures", o);
            }
        }
    }

    @PluginMethod
    public void lacher(PluginCall call) { lacherUdp(); call.resolve(); }

    private synchronized void lacherUdp() { DatagramSocket s = udp; udp = null; if (s != null) s.close(); }

    @Override
    protected void handleOnDestroy() { arreter(); lacherUdp(); }
}
