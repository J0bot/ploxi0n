package ch.j0bot.ploxi0n;

/*
 * ⌁ (0.99.106) ploxiwg vu de Java : le cœur WireGuard du xion (Rust, boringtun), le MÊME que celui de l'iPhone
 * (ios/App/PloxionTunnel/wg : lib.rs pour le C, jni.rs pour ces fonctions). La CI Android le compile en libploxiwg.so pour chaque ABI
 * (android.yml). Rien d'Android ici : la CI essaie cette classe telle quelle sur Linux (wg/essai-jni), deux tunnels qui se parlent.
 *
 * Chaque appel rend le nombre d'octets écrits dans dst (0 : rien ; < 0 : une erreur) et op[0] dit où ils vont (OP_*).
 * boringtun veut un accès exclusif : l'appelant tient un verrou autour des appels sur un même tunnel (TunnelXion le fait).
 */
public final class Ploxiwg {
    public static final int OP_RIEN = 0;
    public static final int OP_RESEAU = 1;    // vers le hub (UDP)
    public static final int OP_TUNNEL4 = 4;   // vers le téléphone, IPv4
    public static final int OP_TUNNEL6 = 6;   // vers le téléphone, IPv6
    public static final int OP_ERREUR = -1;

    /** null : la bibliothèque est là ; sinon pourquoi elle manque (un APK sans le .so de cette ABI) */
    public static final String ABSENCE;
    static {
        String a = null;
        try { System.loadLibrary("ploxiwg"); } catch (Throwable e) { a = String.valueOf(e.getMessage()); }
        ABSENCE = a;
    }
    public static boolean present() { return ABSENCE == null; }

    private Ploxiwg() {}

    /** un tunnel vers le hub (0 : clés invalides) ; secret : notre clé privée, pair : la clé publique du hub (32 octets chacune) */
    public static native long nouveau(byte[] secret, byte[] pair, int keepalive, int index);
    public static native void liberer(long t);
    /** un paquet IP du téléphone → le datagramme chiffré pour le hub (op RESEAU), ou rien (la poignée de main d'abord) */
    public static native int ecrire(long t, byte[] src, int n, byte[] dst, int[] op);
    /** un datagramme du hub (src null, n 0 : vider la file) → un paquet pour le téléphone (TUNNEL4/6) ou une réponse au hub (RESEAU) */
    public static native int lire(long t, byte[] src, int n, byte[] dst, int[] op);
    /** les minuteries de WireGuard (poignée de main, keepalive) : toutes les ~250 ms */
    public static native int tic(long t, byte[] dst, int[] op);
    /** les secondes depuis la dernière poignée de main réussie (-1 : jamais) */
    public static native long depuisPoignee(long t);
    /** la clé publique (32 octets) d'une clé privée (32 octets) ; null si la clé n'a pas 32 octets */
    public static native byte[] publique(byte[] secret);
}
