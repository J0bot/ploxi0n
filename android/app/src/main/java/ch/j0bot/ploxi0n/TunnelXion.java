package ch.j0bot.ploxi0n;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.VpnService;
import android.os.ParcelFileDescriptor;
import android.system.ErrnoException;
import android.system.Os;
import android.system.OsConstants;
import android.system.StructPollfd;
import android.util.Base64;
import com.getcapacitor.JSObject;
import java.io.FileDescriptor;
import java.io.IOException;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.SocketTimeoutException;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicLong;

/*
 * ⌁ LE TUNNEL DU XION SUR ANDROID (0.99.106, RS-7 : « et pour Android ? »). Le pendant de PacketTunnelProvider.swift (l'iPhone) : un VpnService
 * qui parle WireGuard au hub du xion par le MÊME cœur Rust (Ploxiwg, JNI). La configuration (hub, hubCle, adresse, mode) vient du plugin
 * PloxiTunnel par les préférences « ploxi0n.xion » (aussi relues si Android relance le VPN tout seul : le VPN permanent) ; la clé privée, de
 * PloxiTunnel.lireSecret (chiffrée par le trousseau d'Android), jamais de l'intent.
 *   mode « xion » : seulement 10.77.0.0/16 dans le tunnel ; mode « tout » : internet par le boxion, SAUF les réseaux locaux (10/8 hors du
 *   xion, 172.16/12, 192.168/16, 169.254/16). Le hub, lui, ne passe jamais dans le tunnel : sa socket est protégée (protect), ce qu'iOS fait
 *   en excluant son IP. Si le hub ne répond plus (30 s sans poignée de main, ou plus rien depuis 3 min), le tunnel revient au xion seul.
 * Passer de « xion » à « tout » garde la session WireGuard (seule l'interface change) : la poignée de main n'est pas refaite.
 * La socket UDP n'est pas « connectée » : le noyau choisit la route à chaque envoi, alors le Wi-Fi → la 4G passe sans rien refaire
 * (WireGuard suit l'adresse, le keepalive de 25 s prévient le hub).
 */
public class TunnelXion extends VpnService {
    static final String ALLUMER = "ch.j0bot.ploxi0n.xion.ALLUMER";
    static final String ETEINDRE = "ch.j0bot.ploxi0n.xion.ETEINDRE";
    static final String PREFS = "ploxi0n.xion";
    static final int MTU = 1280;
    static final String[] DNS = { "1.1.1.1", "9.9.9.9" };
    // les réseaux locaux, hors du tunnel en mode « tout » (comme les excludedRoutes de l'iPhone)
    static final String[][] LOCAUX = { { "10.0.0.0", "8" }, { "172.16.0.0", "12" }, { "192.168.0.0", "16" }, { "169.254.0.0", "16" } };

    /** le service vivant (le plugin lit son état : même processus) */
    static volatile TunnelXion courant;
    private volatile Moteur moteur;
    private volatile String derniereErreur = "";
    // les demandes (allumer, changer de mode) une à une : un « tout » qui suit un « xion » attend que le hub soit trouvé
    private final ExecutorService file = Executors.newSingleThreadExecutor();

    @Override
    public void onCreate() {
        super.onCreate();
        courant = this;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : null;
        if (ETEINDRE.equals(action)) {
            eteindre();
            return START_NOT_STICKY;
        }
        // ALLUMER (le plugin), ou android.net.VpnService / null (Android relance le VPN : VPN permanent, ou le service recréé)
        final SharedPreferences p = getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        final String point = p.getString("hub", null), hubCle = p.getString("hubCle", null), adresse = p.getString("adresse", null);
        final boolean tout = "tout".equals(p.getString("mode", "xion"));
        if (point == null || hubCle == null || adresse == null) {
            derniereErreur = "la configuration du xion est incomplète : rouvre ploxi0n";
            stopSelf();
            return START_NOT_STICKY;
        }
        file.execute(() -> {
            Moteur m = moteur;
            if (m != null && m.actif && m.memeHub(point, hubCle, adresse)) {
                m.changerMode(tout);   // la même session WireGuard, une autre interface
                return;
            }
            if (m != null) m.arreter();
            Moteur n = new Moteur(point, hubCle, adresse, tout);
            moteur = n;
            n.demarrer();
        });
        return START_STICKY;
    }

    /** éteindre le tunnel et le service (le plugin, ou l'intent ETEINDRE) */
    void eteindre() {
        Moteur m = moteur;
        moteur = null;
        if (m != null) m.arreter();
        stopSelf();
    }

    @Override
    public void onRevoke() {   // l'accord retiré dans les réglages d'Android, ou un autre VPN a pris la place
        derniereErreur = "le VPN a été repris par Android (un autre VPN, ou l'accord retiré)";
        eteindre();
        super.onRevoke();
    }

    @Override
    public void onDestroy() {
        Moteur m = moteur;
        moteur = null;
        if (m != null) m.arreter();
        file.shutdownNow();
        if (courant == this) courant = null;
        super.onDestroy();
    }

    /** l'état pour le koin ⌁ xion : { statut, recu, envoye, poignee, mode, replie, hub, adresse, erreur } (les mêmes noms que l'iPhone) */
    static JSObject etat(Context c) {
        JSObject o = new JSObject();
        TunnelXion s = courant;
        Moteur m = s != null ? s.moteur : null;
        if (m != null) {
            o.put("statut", m.statut);
            o.put("recu", m.recu.get());
            o.put("envoye", m.envoye.get());
            o.put("poignee", m.poignee());
            o.put("mode", m.tout && !m.replie ? "tout" : "xion");
            o.put("replie", m.replie);
            o.put("hub", m.ipHub);
            o.put("adresse", m.adresse);
            o.put("erreur", m.erreur);
            return o;
        }
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        o.put("statut", p.contains("hub") ? "eteint" : "absent");
        o.put("erreur", s != null ? s.derniereErreur : "");
        return o;
    }

    /** une session WireGuard : la socket vers le hub, le tunnel Rust, l'interface (TUN), trois fils (la TUN, l'UDP, la minuterie) */
    private final class Moteur {
        final String point, hubCle, adresse;
        volatile boolean tout, replie, actif = true;
        volatile String statut = "connexion", erreur = "", ipHub = "";
        final AtomicLong recu = new AtomicLong(), envoye = new AtomicLong();
        private final Object verrou = new Object();     // boringtun veut un accès exclusif au tunnel
        private final Object verrouTun = new Object();  // une seule interface à la fois
        private long tunnel;
        private DatagramSocket udp;
        private InetSocketAddress hub;
        private volatile ParcelFileDescriptor tun;
        private int tics;

        Moteur(String point, String hubCle, String adresse, boolean tout) {
            this.point = point; this.hubCle = hubCle; this.adresse = adresse; this.tout = tout;
        }

        boolean memeHub(String p, String c, String a) { return point.equals(p) && hubCle.equals(c) && adresse.equals(a); }

        long poignee() {
            synchronized (verrou) { return tunnel == 0 ? -1 : Ploxiwg.depuisPoignee(tunnel); }
        }

        void echec(String m) {
            erreur = m;
            derniereErreur = m;
            arreter();
            if (moteur == this) { moteur = null; stopSelf(); }
        }

        void demarrer() {
            if (!Ploxiwg.present()) { echec("le cœur WireGuard manque dans cet APK (" + Ploxiwg.ABSENCE + ")"); return; }
            byte[] secret = PloxiTunnel.lireSecret(TunnelXion.this);
            if (secret == null) { echec("la clé du xion est absente : rouvre ploxi0n"); return; }
            byte[] pair;
            try { pair = Base64.decode(hubCle, Base64.NO_WRAP); } catch (IllegalArgumentException e) { pair = null; }
            if (pair == null || pair.length != 32) { echec("la clé du hub n'est pas une clé WireGuard"); return; }
            int index = 1 + new SecureRandom().nextInt(0xFFFFFE);
            synchronized (verrou) { tunnel = Ploxiwg.nouveau(secret, pair, 25, index); }
            java.util.Arrays.fill(secret, (byte) 0);
            if (tunnel == 0) { echec("le tunnel WireGuard n'a pas démarré"); return; }
            try {
                // le hub d'abord (le DNS de ton réseau, avant que le tunnel ne prenne la route), puis la socket protégée
                String[] hp = decouper(point);
                InetAddress a = InetAddress.getByName(hp[0]);
                hub = new InetSocketAddress(a, Integer.parseInt(hp[1]));
                ipHub = a.getHostAddress();
                udp = new DatagramSocket();
                if (!protect(udp)) throw new IOException("Android refuse de protéger la socket du hub");
                udp.setSoTimeout(1000);
            } catch (Exception e) {
                echec("le hub du xion est injoignable : " + e.getMessage());
                return;
            }
            if (!actif) return;
            if (!etablir()) return;
            new Thread(this::recevoir, "xion-udp").start();
            new Thread(this::minuterie, "xion-minuterie").start();
        }

        /** l'interface du VPN, pour le mode courant ; l'ancienne (s'il y en a une) fermée après : son fil de lecture s'arrête de lui-même */
        boolean etablir() {
            synchronized (verrouTun) {
                if (!actif) return false;
                Builder b = TunnelXion.this.new Builder().setSession("xion").setMtu(MTU).addAddress(adresse, 32).addRoute("10.77.0.0", 16);
                if (tout && !replie) {
                    for (String[] r : routesTout()) b.addRoute(r[0], Integer.parseInt(r[1]));
                    for (String d : DNS) b.addDnsServer(d);
                }
                // toucher le VPN dans les réglages d'Android : ploxi0n s'ouvre sur le koin ⌁ xion (le lien ploxi0n://px/xion, src/natif/liens.js)
                Intent ouvrir = new Intent(Intent.ACTION_VIEW, android.net.Uri.parse("ploxi0n://px/xion"), TunnelXion.this, MainActivity.class);
                b.setConfigureIntent(PendingIntent.getActivity(TunnelXion.this, 0, ouvrir, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
                ParcelFileDescriptor neuf;
                try { neuf = b.establish(); } catch (Exception e) { echec("l'interface du VPN : " + e.getMessage()); return false; }
                if (neuf == null) { echec("le VPN n'est plus autorisé : rallume-le depuis ploxi0n"); return false; }
                ParcelFileDescriptor ancien = tun;
                tun = neuf;
                Thread t = new Thread(() -> lireTun(neuf), "xion-tun");
                t.start();
                fermer(ancien);
                statut = "connecte";
                return true;
            }
        }

        void changerMode(boolean t) {
            tout = t;
            replie = false;
            tics = 0;
            etablir();
        }

        // ---- les paquets du téléphone → chiffrés → le hub ----
        private void lireTun(ParcelFileDescriptor pfd) {
            FileDescriptor fd = pfd.getFileDescriptor();
            byte[] p = new byte[65535], d = new byte[65535 + 64];
            int[] op = new int[1];
            StructPollfd pf = new StructPollfd();
            pf.fd = fd;
            pf.events = (short) OsConstants.POLLIN;
            while (actif && tun == pfd) {
                int n;
                try {
                    pf.revents = 0;
                    if (Os.poll(new StructPollfd[] { pf }, 1000) <= 0) continue;   // une seconde au plus : le fil voit qu'on a changé d'interface
                    if ((pf.revents & (OsConstants.POLLERR | OsConstants.POLLHUP | OsConstants.POLLNVAL)) != 0) break;
                    n = Os.read(fd, p, 0, p.length);
                } catch (ErrnoException e) {
                    if (e.errno == OsConstants.EAGAIN || e.errno == OsConstants.EINTR) continue;
                    break;
                } catch (Exception e) {
                    break;
                }
                if (n <= 0) continue;
                synchronized (verrou) {
                    if (tunnel == 0) break;
                    int r = Ploxiwg.ecrire(tunnel, p, n, d, op);
                    if (op[0] == Ploxiwg.OP_RESEAU && r > 0) envoyer(d, r);
                }
            }
        }

        private void envoyer(byte[] d, int n) {
            DatagramSocket s = udp;
            if (s == null || hub == null) return;
            try {
                s.send(new DatagramPacket(d, 0, n, hub));
                envoye.addAndGet(n);
            } catch (IOException e) {
                // pas de réseau pour l'instant (avion, entre deux réseaux) : la minuterie de WireGuard réessaiera
            }
        }

        // ---- le hub → déchiffré → le téléphone ----
        private void recevoir() {
            byte[] b = new byte[65535], d = new byte[65535];
            int[] op = new int[1];
            DatagramPacket pk = new DatagramPacket(b, b.length);
            while (actif) {
                DatagramSocket s = udp;
                if (s == null) break;
                try {
                    pk.setLength(b.length);
                    s.receive(pk);
                } catch (SocketTimeoutException e) {
                    continue;
                } catch (IOException e) {
                    if (!actif) break;
                    try { Thread.sleep(200); } catch (InterruptedException ie) { break; }
                    continue;
                }
                int n = pk.getLength();
                if (n <= 0) continue;
                recu.addAndGet(n);
                synchronized (verrou) {
                    if (tunnel == 0) break;
                    int r = Ploxiwg.lire(tunnel, b, n, d, op);
                    // une réponse pour le hub (la poignée de main) : l'envoyer, puis vider la file des paquets qui attendaient
                    while (op[0] == Ploxiwg.OP_RESEAU && r > 0) {
                        envoyer(d, r);
                        r = Ploxiwg.lire(tunnel, null, 0, d, op);
                    }
                    if ((op[0] == Ploxiwg.OP_TUNNEL4 || op[0] == Ploxiwg.OP_TUNNEL6) && r > 0) versTelephone(d, r);
                }
            }
        }

        private void versTelephone(byte[] d, int n) {
            ParcelFileDescriptor pfd = tun;
            if (pfd == null) return;
            try { Os.write(pfd.getFileDescriptor(), d, 0, n); } catch (Exception e) { /* l'interface change : le paquet est perdu, TCP le renverra */ }
        }

        // ---- les minuteries de WireGuard (250 ms), et le repli au xion seul si le hub ne répond plus ----
        private void minuterie() {
            byte[] d = new byte[2048];
            int[] op = new int[1];
            while (actif) {
                try { Thread.sleep(250); } catch (InterruptedException e) { break; }
                long p;
                synchronized (verrou) {
                    if (tunnel == 0) break;
                    int r = Ploxiwg.tic(tunnel, d, op);
                    if (op[0] == Ploxiwg.OP_RESEAU && r > 0) envoyer(d, r);
                    p = Ploxiwg.depuisPoignee(tunnel);
                }
                tics++;
                if (tout && !replie && tics % 40 == 0) {   // toutes les 10 s
                    if ((p < 0 && tics >= 120) || p > 180) {   // 30 s sans aucune poignée de main, ou plus rien depuis 3 min
                        replie = true;
                        etablir();
                    }
                }
            }
        }

        void arreter() {
            actif = false;
            statut = "deconnexion";
            DatagramSocket s = udp;
            udp = null;
            if (s != null) s.close();
            synchronized (verrouTun) {
                fermer(tun);
                tun = null;
            }
            synchronized (verrou) {
                if (tunnel != 0) { Ploxiwg.liberer(tunnel); tunnel = 0; }
            }
            statut = "eteint";
        }
    }

    private static void fermer(ParcelFileDescriptor p) {
        if (p != null) { try { p.close(); } catch (IOException e) { /* déjà fermée */ } }
    }

    /** « labo.j0bot.ch:4500 » → [hôte, port] (4500 par défaut ; « [::1]:4500 » aussi) */
    static String[] decouper(String point) {
        String h = point, port = "4500";
        int i = point.lastIndexOf(':');
        boolean seul = i > 0 && point.indexOf(':') == i;                                   // hôte:port, une seule fois « : »
        boolean crochets = i > 0 && point.startsWith("[") && point.charAt(i - 1) == ']';   // [IPv6]:port
        if (seul || crochets) {
            h = point.substring(0, i);
            port = point.substring(i + 1);
        }
        if (h.startsWith("[") && h.endsWith("]")) h = h.substring(1, h.length() - 1);
        try { int n = Integer.parseInt(port); if (n < 1 || n > 65535) port = "4500"; } catch (NumberFormatException e) { port = "4500"; }
        return new String[] { h, port };
    }

    /** le mode « tout » : 0.0.0.0/0 moins les réseaux locaux, en préfixes (Android n'a excludeRoute qu'à partir de l'API 33) */
    static List<String[]> routesTout() {
        long[][] exclus = new long[LOCAUX.length][];
        for (int i = 0; i < LOCAUX.length; i++) exclus[i] = new long[] { ip(LOCAUX[i][0]), Integer.parseInt(LOCAUX[i][1]) };
        List<String[]> r = new ArrayList<>();
        couvrir(0L, 0, exclus, r);
        return r;
    }

    private static void couvrir(long base, int lg, long[][] exclus, List<String[]> r) {
        boolean touche = false;
        for (long[] e : exclus) {
            int m = (int) Math.min(lg, e[1]);
            if (prefixe(base, m) != prefixe(e[0], m)) continue;
            if (e[1] <= lg) return;   // tout ce préfixe est local
            touche = true;
        }
        if (!touche) { r.add(new String[] { texte(base), String.valueOf(lg) }); return; }
        couvrir(base, lg + 1, exclus, r);
        couvrir(base | (1L << (31 - lg)), lg + 1, exclus, r);
    }

    private static long prefixe(long a, int m) { return m == 0 ? 0 : a >>> (32 - m); }
    private static long ip(String s) {
        String[] p = s.split("\\.");
        return (Long.parseLong(p[0]) << 24) | (Long.parseLong(p[1]) << 16) | (Long.parseLong(p[2]) << 8) | Long.parseLong(p[3]);
    }
    private static String texte(long a) { return ((a >>> 24) & 255) + "." + ((a >>> 16) & 255) + "." + ((a >>> 8) & 255) + "." + (a & 255); }
}
