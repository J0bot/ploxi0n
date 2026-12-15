package ch.j0bot.ploxi0n;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.VpnService;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.ByteBuffer;
import java.security.Key;
import java.security.KeyStore;
import java.security.SecureRandom;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/*
 * ⌁ LE VPN DU XION SUR ANDROID (0.99.106) : le même plugin que sur l'iPhone (AppDelegate.swift, PloxiTunnel), les mêmes méthodes et les mêmes
 * réponses, alors src/natif/xion-vpn.js marche tel quel.
 *   cle() : la clé x25519 du xion, née ICI (SecureRandom, la publique par le cœur Rust) ; la privée chiffrée (AES-GCM) par une clé du trousseau
 *     d'Android (AndroidKeyStore : elle ne sort jamais du téléphone), dans les préférences privées de l'app (pas de sauvegarde : allowBackup=false)
 *     → { publique, neuve }, que l'app annonce au labo (infos.vpn_cle, comme xb).
 *   allumer({ hub, hubCle, adresse, mode }) : l'accord d'Android pour un VPN (une fois, sa fenêtre), puis TunnelXion ; eteindre() ;
 *   etat() → { statut, recu, envoye, poignee, mode, replie, hub, adresse }.
 */
@CapacitorPlugin(name = "PloxiTunnel")
public class PloxiTunnel extends Plugin {
    private static final String ALIAS = "ploxi0n.xion";
    private static final String CLE = "cle";

    // ---- la clé privée : chiffrée par le trousseau d'Android ----
    private static SecretKey cleMaitre() throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        Key k = ks.getKey(ALIAS, null);
        if (k instanceof SecretKey) return (SecretKey) k;
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        g.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .build());
        return g.generateKey();
    }

    /** la clé privée du xion (32 octets), ou null (jamais née, ou illisible : une autre naîtra) */
    static byte[] lireSecret(Context c) {
        String b = c.getSharedPreferences(TunnelXion.PREFS, Context.MODE_PRIVATE).getString(CLE, null);
        if (b == null) return null;
        try {
            ByteBuffer bb = ByteBuffer.wrap(Base64.decode(b, Base64.NO_WRAP));
            byte[] iv = new byte[bb.get() & 0xff];
            bb.get(iv);
            byte[] ct = new byte[bb.remaining()];
            bb.get(ct);
            Cipher ci = Cipher.getInstance("AES/GCM/NoPadding");
            ci.init(Cipher.DECRYPT_MODE, cleMaitre(), new GCMParameterSpec(128, iv));
            byte[] s = ci.doFinal(ct);
            return s.length == 32 ? s : null;
        } catch (Exception e) {
            return null;
        }
    }

    private static void ecrireSecret(Context c, byte[] s) throws Exception {
        Cipher ci = Cipher.getInstance("AES/GCM/NoPadding");
        ci.init(Cipher.ENCRYPT_MODE, cleMaitre());
        byte[] iv = ci.getIV(), ct = ci.doFinal(s);
        ByteBuffer bb = ByteBuffer.allocate(1 + iv.length + ct.length);
        bb.put((byte) iv.length).put(iv).put(ct);
        if (!c.getSharedPreferences(TunnelXion.PREFS, Context.MODE_PRIVATE).edit().putString(CLE, Base64.encodeToString(bb.array(), Base64.NO_WRAP)).commit()) {
            throw new Exception("les préférences refusent l'écriture");
        }
    }

    @PluginMethod
    public void cle(PluginCall call) {
        if (!Ploxiwg.present()) { call.reject("le cœur WireGuard manque dans cet APK (" + Ploxiwg.ABSENCE + ")"); return; }
        Context c = getContext();
        byte[] s = lireSecret(c);
        boolean neuve = false;
        if (s == null) {
            s = new byte[32];
            new SecureRandom().nextBytes(s);
            s[0] &= (byte) 248; s[31] &= 127; s[31] |= 64;   // une clé x25519 « bridée », comme wg genkey
            try { ecrireSecret(c, s); } catch (Exception e) { call.reject("le trousseau d'Android refuse la clé du xion : " + e.getMessage()); return; }
            neuve = true;
        }
        byte[] p = Ploxiwg.publique(s);
        java.util.Arrays.fill(s, (byte) 0);
        if (p == null) { call.reject("la clé du xion n'a pas pu naître"); return; }
        JSObject o = new JSObject();
        o.put("publique", Base64.encodeToString(p, Base64.NO_WRAP));
        o.put("neuve", neuve);
        call.resolve(o);
    }

    @PluginMethod
    public void allumer(PluginCall call) {
        String hub = call.getString("hub"), hubCle = call.getString("hubCle"), adresse = call.getString("adresse");
        if (hub == null || hubCle == null || adresse == null) { call.reject("hub, hubCle, adresse"); return; }
        if (!Ploxiwg.present()) { call.reject("le cœur WireGuard manque dans cet APK (" + Ploxiwg.ABSENCE + ")"); return; }
        if (lireSecret(getContext()) == null) { call.reject("la clé du xion d'abord (cle)"); return; }
        String mode = "tout".equals(call.getString("mode")) ? "tout" : "xion";
        SharedPreferences.Editor e = getContext().getSharedPreferences(TunnelXion.PREFS, Context.MODE_PRIVATE).edit();
        e.putString("hub", hub).putString("hubCle", hubCle).putString("adresse", adresse).putString("mode", mode).apply();
        Intent accord = VpnService.prepare(getContext());
        if (accord != null) {
            startActivityForResult(call, accord, "apresAccord");   // la fenêtre d'Android : « ploxi0n veut créer une connexion VPN »
            return;
        }
        lancer(call);
    }

    @ActivityCallback
    private void apresAccord(PluginCall call, ActivityResult r) {
        if (call == null) return;
        if (r.getResultCode() != Activity.RESULT_OK) { call.reject("le VPN n'a pas été autorisé"); return; }
        lancer(call);
    }

    private void lancer(PluginCall call) {
        try {
            getContext().startService(new Intent(getContext(), TunnelXion.class).setAction(TunnelXion.ALLUMER));
        } catch (Exception e) {
            call.reject("VPN : " + e.getMessage());
            return;
        }
        JSObject o = new JSObject();
        o.put("ok", true);
        call.resolve(o);
    }

    @PluginMethod
    public void eteindre(PluginCall call) {
        TunnelXion s = TunnelXion.courant;
        if (s != null) s.eteindre();
        JSObject o = new JSObject();
        o.put("ok", true);
        call.resolve(o);
    }

    @PluginMethod
    public void etat(PluginCall call) {
        call.resolve(TunnelXion.etat(getContext()));
    }
}
