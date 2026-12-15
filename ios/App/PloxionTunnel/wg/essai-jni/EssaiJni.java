import ch.j0bot.ploxi0n.Ploxiwg;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/*
 * ⌁ (0.99.106) l'essai JNI de ploxiwg, sur Linux (la CI Android, lancer.sh) : la VRAIE classe Java de l'app (Ploxiwg.java) charge le
 * cœur Rust compilé pour la machine, et deux tunnels (le téléphone, le hub) font la poignée de main puis passent un paquet IPv4 intact.
 * Ce que ça prouve : les noms JNI (Java_ch_j0bot_ploxi0n_Ploxiwg_*), les signatures, les tableaux, l'op — tout ce qu'Android appellera.
 */
public class EssaiJni {
    static void verifier(boolean ok, String quoi) { if (!ok) { System.err.println("✗ " + quoi); System.exit(1); } System.out.println("✓ " + quoi); }

    static byte[] secret(int n) { byte[] s = new byte[32]; Arrays.fill(s, (byte) n); s[0] &= (byte) 248; s[31] &= 127; s[31] |= 64; return s; }

    public static void main(String[] a) {
        verifier(Ploxiwg.present(), "la bibliothèque se charge (" + Ploxiwg.ABSENCE + ")");
        byte[] sTel = secret(7), sHub = secret(9);
        byte[] pTel = Ploxiwg.publique(sTel), pHub = Ploxiwg.publique(sHub);
        verifier(pTel != null && pTel.length == 32 && pHub != null && !Arrays.equals(pTel, pHub), "les clés publiques (32 octets, distinctes)");
        verifier(Ploxiwg.publique(new byte[5]) == null, "une clé de 5 octets : null");
        long tel = Ploxiwg.nouveau(sTel, pHub, 25, 1), hub = Ploxiwg.nouveau(sHub, pTel, 0, 2);
        verifier(tel != 0 && hub != 0, "deux tunnels");
        verifier(Ploxiwg.nouveau(new byte[3], pHub, 25, 3) == 0, "une clé invalide : pas de tunnel");
        byte[] p = { 0x45, 0, 0, 28, 0, 0, 0, 0, 64, 17, 0, 0, 10, 77, 5, 9, 10, 77, 0, 1, 1, 2, 3, 4, 5, 6, 7, 8 };
        byte[] x = new byte[2048], y = new byte[2048];
        int[] op = new int[1];
        int n = Ploxiwg.ecrire(tel, p, p.length, x, op);
        verifier(op[0] == Ploxiwg.OP_RESEAU && n > 0, "l'initiation part vers le hub (" + n + " octets)");
        int n2 = Ploxiwg.lire(hub, x, n, y, op);
        verifier(op[0] == Ploxiwg.OP_RESEAU && n2 > 0, "le hub répond");
        List<byte[]> envoyes = new ArrayList<>();
        int m = Ploxiwg.lire(tel, y, n2, x, op);
        while (op[0] == Ploxiwg.OP_RESEAU) { envoyes.add(Arrays.copyOf(x, m)); m = Ploxiwg.lire(tel, null, 0, x, op); }
        verifier(Ploxiwg.depuisPoignee(tel) >= 0, "la poignée de main a eu lieu");
        int n3 = Ploxiwg.ecrire(tel, p, p.length, x, op);
        verifier(op[0] == Ploxiwg.OP_RESEAU && n3 > 0, "un paquet après la poignée de main : chiffré tout de suite");
        envoyes.add(Arrays.copyOf(x, n3));
        int intacts = 0;
        for (byte[] d : envoyes) {
            int k = Ploxiwg.lire(hub, d, d.length, y, op);
            if (op[0] == Ploxiwg.OP_TUNNEL4) { verifier(Arrays.equals(Arrays.copyOf(y, k), p), "le hub déchiffre le paquet, intact"); intacts++; }
        }
        verifier(intacts >= 1, "au moins un paquet arrive");
        Ploxiwg.tic(tel, x, op);
        verifier(op[0] == Ploxiwg.OP_RIEN || op[0] == Ploxiwg.OP_RESEAU, "le tic");
        verifier(Ploxiwg.ecrire(tel, p, p.length, new byte[0], op) < 0 && op[0] == Ploxiwg.OP_ERREUR, "un tampon vide : une erreur, pas un plantage");
        verifier(Ploxiwg.ecrire(0, p, p.length, x, op) < 0, "un tunnel nul : une erreur");
        Ploxiwg.liberer(tel);
        Ploxiwg.liberer(hub);
        Ploxiwg.liberer(0);
        System.out.println("⌁ ploxiwg par JNI : tout va bien");
    }
}
