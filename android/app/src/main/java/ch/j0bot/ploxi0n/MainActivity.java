package ch.j0bot.ploxi0n;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

/*
 * ploxi0n sur Android (0.99.32). Le plugin de l'app (PloxiAccueil : ploxion comme écran d'accueil, les applis du téléphone) s'enregistre
 * avant super.onCreate, comme Capacitor le demande. Quand ploxion EST l'écran d'accueil, le bouton maison d'Android renvoie un intent
 * HOME à l'activité déjà ouverte : on le dit au JS (window « ploxiAccueil »), qui revient à l'accueil du xer.
 */
public class MainActivity extends BridgeActivity {
    private boolean pret = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        try { PloxiMaj.garde(this); } catch (Exception e) { /* */ }   // ⟳ (2.1.0) une version reçue qui ne démarre pas s'en va
        registerPlugin(PloxiAccueil.class);
        registerPlugin(PloxiBLE.class);   // 〰 (0.99.41) Proche en Bluetooth, comme sur l'iPhone
        registerPlugin(PloxiTunnel.class);   // ⌁ (0.99.106) le VPN du xion, comme sur l'iPhone (TunnelXion, le cœur Rust par JNI)
        registerPlugin(PloxiReseau.class);   // ⬡ (2.0.5) servir ce téléphone, et écouter un bion
        // (2.1.0) les plugions que l'iPhone avait déjà
        for (Class<? extends com.getcapacitor.Plugin> p : java.util.List.of(PloxiAppareil.class, PloxiContacts.class, PloxiGalerie.class, PloxiVocal.class, PloxiOndes.class, PloxiReveil.class, PloxiPartage.class, PloxiOeil.class, PloxiVeille.class,
                PloxiAgenda.class, PloxiLangue.class, PloxiDocument.class, PloxiCapteurs.class, PloxiToucher.class, PloxiMidi.class, PloxiLieux.class, PloxiEcran.class, PloxiEcoute.class, PloxiUsb.class, PloxiLecteur.class, PloxiMaj.class, PloxiSonnette.class)) registerPlugin(p);
        super.onCreate(savedInstanceState);
        pret = true;
    }

    @Override
    public void onResume() { super.onResume(); SonnetteService.devant = true; }   // 🔔 (2.2.0) l'app devant écoute elle-même

    @Override
    public void onPause() { SonnetteService.devant = false; super.onPause(); try { Widgets.rafraichir(this); } catch (Exception e) { /* un widget ne casse jamais l'app */ } }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (pret && bridge != null && intent != null && intent.hasCategory(Intent.CATEGORY_HOME)) {
            bridge.triggerWindowJSEvent("ploxiAccueil");
        }
    }
}
