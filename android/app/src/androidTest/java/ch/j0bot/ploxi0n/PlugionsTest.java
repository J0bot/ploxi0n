package ch.j0bot.ploxi0n;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.util.Log;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import com.getcapacitor.Bridge;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import org.junit.After;
import org.junit.Before;
import org.junit.FixMethodOrder;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.junit.runners.MethodSorters;

/*
 * ◈ (2.1.0) chaque plugion d'Android, appelé par le vrai pont de Capacitor, sur un vrai Android (téléphone ou émulateur) :
 *   cd android && ./gradlew connectedDebugAndroidTest       (l'app installée avec ses permissions : adb install -g)
 */
@RunWith(AndroidJUnit4.class)
@FixMethodOrder(MethodSorters.NAME_ASCENDING)
public class PlugionsTest {
    private static ActivityScenario<MainActivity> scene; private static Bridge pont;
    private static final Context C = InstrumentationRegistry.getInstrumentation().getTargetContext();

    /** un écran neuf à chaque essai : AndroidX ferme les écrans entre deux essais, et un pont fermé ne répond plus */
    @Before public void ouvrir() { scene = ActivityScenario.launch(MainActivity.class); scene.onActivity((a) -> pont = a.getBridge()); }
    @After public void fermer() { scene.close(); }

    private static JSObject o(Object... kv) { return PloxiAppareil.o(kv); }
    /** le résultat, ou l'erreur en exception */
    private static JSObject dire(String plugin, String geste, JSObject donnees) throws Exception {
        CompletableFuture<JSObject> f = new CompletableFuture<>();
        PluginCall c = new PluginCall(null, plugin, "1", geste, donnees) {
            @Override public void resolve(JSObject d) { f.complete(d); } @Override public void resolve() { f.complete(new JSObject()); }
            @Override public void reject(String m, String code, Exception e, JSObject d) { f.completeExceptionally(new Exception(m)); } @Override public void reject(String m) { reject(m, null, null, null); } @Override public void reject(String m, String code) { reject(m, code, null, null); } @Override public void reject(String m, Exception e) { reject(m, null, e, null); }
        };
        pont.callPluginMethod(plugin, geste, c); JSObject r = f.get(40, TimeUnit.SECONDS); Log.i("PLUGIONS", plugin + "." + geste + " → " + (r.toString().length() > 300 ? r.toString().substring(0, 300) + "…" : r)); return r;
    }
    private static String refus(String plugin, String geste, JSObject d) { try { dire(plugin, geste, d); return ""; } catch (Exception e) { String m = String.valueOf(e.getCause() == null ? e.getMessage() : e.getCause().getMessage()); Log.i("PLUGIONS", plugin + "." + geste + " ✗ " + m); return m; } }

    @Test public void appareil() throws Exception {
        JSObject s = dire("PloxiApple", "systeme", o()); assertTrue(s.getDouble("memoire") > 1e8 && s.getInt("coeurs") > 0 && s.getDouble("disqueTotal") > s.getDouble("disqueLibre"));
        assertTrue(dire("PloxiApple", "assistance", o()).has("grandTexte")); assertTrue(refus("PloxiApple", "shazam", o()).contains("pas sur Android"));
        JSObject q = dire("PloxiApple", "qr", o("texte", "ploxi0n://px/piano", "echelle", 4)); assertTrue(Base64.decode(q.getString("base64"), 0).length > 100);
        assertEquals("", dire("PloxiApple", "iconeActuelle", o()).getString("nom")); dire("PloxiApple", "icone", o("nom", "AppIcon-Xeroction")); assertEquals("AppIcon-Xeroction", dire("PloxiApple", "iconeActuelle", o()).getString("nom")); dire("PloxiApple", "icone", o("nom", "")); assertEquals("", dire("PloxiApple", "iconeActuelle", o()).getString("nom"));
        String id = dire("PloxiApple", "activiteDebut", o("titre", "essai", "ploxion", "piano", "progression", 0.5)).getString("id"); dire("PloxiApple", "activiteMaj", o("id", id, "titre", "encore")); assertEquals(1, dire("PloxiApple", "activiteFin", o("id", id)).getInt("n"));
        dire("PloxiApple", "lecture", o("titre", "un morceau", "artiste", "moi", "duree", 60, "position", 3)); dire("PloxiApple", "lectureFin", o());
    }
    @Test public void contactsEtGalerie() throws Exception {
        assertTrue(dire("PloxiContacts", "lister", o()).getJSONArray("contacts").length() >= 0);
        dire("PloxiDocument", "garder", o("image", dire("PloxiApple", "qr", o("texte", "garde-moi")).getString("base64"))); JSObject g = dire("PloxiGalerie", "lister", o("n", 5)); assertTrue(g.getInt("total") >= 1);
        String id = g.getJSONArray("items").getJSONObject(0).getString("id"); assertTrue(dire("PloxiGalerie", "vignettes", o("ids", new JSArray().put(id), "taille", 120)).getJSONObject("vignettes").has(id)); File f = new File(dire("PloxiGalerie", "original", o("id", id)).getString("chemin")); assertTrue(f.length() > 0);
        assertFalse(refus("PloxiGalerie", "original", o("id", "../x")).isEmpty());
    }
    @Test public void agenda() throws Exception { dire("PloxiAgenda", "evenements", o()); assertTrue(refus("PloxiAgenda", "rappels", o()).contains("iPhone")); String m = refus("PloxiAgenda", "retirer", o("id", "999999")); assertTrue(m, m.contains("n'enlève que"));
        // un agenda sur ce téléphone, comme le fait n'importe quelle app de calendrier : ajouter, retrouver, enlever le sien, jamais celui d'un autre
        android.content.ContentResolver r = C.getContentResolver(); Uri ag = android.provider.CalendarContract.Calendars.CONTENT_URI.buildUpon().appendQueryParameter("caller_is_syncadapter", "true").appendQueryParameter("account_name", "essai").appendQueryParameter("account_type", "LOCAL").build();
        android.content.ContentValues v = new android.content.ContentValues(); v.put("account_name", "essai"); v.put("account_type", "LOCAL"); v.put("name", "essai"); v.put("calendar_displayName", "essai"); v.put("calendar_access_level", 700); v.put("ownerAccount", "essai"); v.put("visible", 1); v.put("sync_events", 1); Uri a = r.insert(ag, v);
        try {
            double t = System.currentTimeMillis() + 3600000.0; String id = dire("PloxiAgenda", "ajouter", o("titre", "le lac", "debut", t, "rappelMin", 10)).getString("id"); org.json.JSONArray l = dire("PloxiAgenda", "evenements", o("debut", t - 7200000, "fin", t + 7200000)).getJSONArray("evenements"); assertEquals("le lac", l.getJSONObject(0).getString("titre")); assertTrue(l.getJSONObject(0).getBoolean("ploxi0n"));
            android.content.ContentValues w = new android.content.ContentValues(); w.put("calendar_id", android.content.ContentUris.parseId(a)); w.put("title", "à un autre"); w.put("dtstart", (long) t); w.put("dtend", (long) t + 1000); w.put("eventTimezone", "UTC"); String autre = String.valueOf(android.content.ContentUris.parseId(r.insert(android.provider.CalendarContract.Events.CONTENT_URI, w)));
            assertFalse(refus("PloxiAgenda", "retirer", o("id", autre)).isEmpty()); dire("PloxiAgenda", "retirer", o("id", id)); assertEquals(1, dire("PloxiAgenda", "evenements", o("debut", t - 7200000, "fin", t + 7200000)).getJSONArray("evenements").length());
        } finally { r.delete(android.content.ContentUris.withAppendedId(ag, android.content.ContentUris.parseId(a)), null, null); }
    }
    @Test public void reveil() throws Exception {
        String id = java.util.UUID.randomUUID().toString(); assertTrue(dire("PloxiReveil", "dispo", o()).getBoolean("alarmkit")); assertTrue(dire("PloxiReveil", "poser", o("id", id, "h", 7, "m", 5, "jours", new JSArray().put(1).put(3), "titre", "essai")).getBoolean("ok")); assertTrue(PloxiReveil.prefs(C).contains(id)); dire("PloxiReveil", "retirer", o("id", id)); assertFalse(PloxiReveil.prefs(C).contains(id));
        long lundi = 1766361600000L; assertEquals(0, PloxiReveil.prochaine(7, 0, new org.json.JSONArray().put(9), lundi)); assertTrue(PloxiReveil.prochaine(7, 0, null, lundi) > lundi);
    }
    @Test public void capteursToucherMidi() throws Exception {
        JSObject c = dire("PloxiCapteurs", "disponibles", o()); dire("PloxiCapteurs", "debut", o("quoi", c.getJSONArray("capteurs"))); dire("PloxiCapteurs", "fin", o()); dire("PloxiCapteurs", "concentration", o());
        if (dire("PloxiToucher", "disponible", o()).getBoolean("disponible")) dire("PloxiToucher", "jouer", o("motif", new JSArray().put(o("t", 0, "force", 1)).put(o("t", 0.2, "d", 0.1)))); assertFalse(refus("PloxiToucher", "jouer", o()).isEmpty());
        refus("PloxiMidi", "appareils", o()); dire("PloxiUsb", "appareils", o()); assertFalse(refus("PloxiUsb", "ecrire", o("texte", "?")).isEmpty()); int[] v = PloxiUsb.vitesseCH340(115200); assertEquals(0xcc03, v[0]); assertEquals(0x08, v[1]); dire("PloxiEcran", "infrarougeDispo", o()); refus("PloxiEcran", "usage", o());
    }
    @Test public void oeilEtPdf() throws Exception {
        android.graphics.Bitmap b = android.graphics.Bitmap.createBitmap(800, 300, android.graphics.Bitmap.Config.ARGB_8888); android.graphics.Canvas k = new android.graphics.Canvas(b); k.drawColor(0xFFFFFFFF); android.graphics.Paint p = new android.graphics.Paint(); p.setTextSize(110); p.setColor(0xFF000000); k.drawText("PLOXION 42", 60, 180, p);
        java.io.ByteArrayOutputStream s = new java.io.ByteArrayOutputStream(); b.compress(android.graphics.Bitmap.CompressFormat.PNG, 100, s); String i = Base64.encodeToString(s.toByteArray(), Base64.NO_WRAP);
        File f = new File(dire("PloxiDocument", "pdf", o("images", new JSArray().put(i).put(i))).getString("chemin")); assertTrue(new String(java.nio.file.Files.readAllBytes(f.toPath()), 0, 5, StandardCharsets.ISO_8859_1).startsWith("%PDF"));
        JSObject r = dire("PloxiOeil", "regarder", o("image", i)); assertTrue(r.toString(), r.getJSONArray("textes").toString().contains("42"));
        assertTrue(dire("PloxiOeil", "regarder", o("image", dire("PloxiApple", "qr", o("texte", "bion-1", "echelle", 12)).getString("base64"))).getJSONArray("codes").toString().contains("bion-1"));
    }
    @Test public void unPartage() throws Exception {
        C.startActivity(new Intent(Intent.ACTION_SEND).setClass(C, PloxiPartage.Reception.class).setType("text/plain").putExtra(Intent.EXTRA_TEXT, "regarde https://exemple.ch/a ça").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); JSObject r = null; for (int i = 0; i < 30; i++) { Thread.sleep(500); r = dire("PloxiPartage", "recus", o()); if (r.getJSONArray("recus").length() > 0) break; }
        org.json.JSONObject x = r.getJSONArray("recus").getJSONObject(0); assertEquals("https://exemple.ch/a", x.getJSONArray("liens").getString(0)); assertEquals("regarde  ça", x.getString("texte")); dire("PloxiPartage", "effacer", o("id", x.getString("id"))); assertEquals(0, dire("PloxiPartage", "recus", o()).getJSONArray("recus").length()); assertFalse(refus("PloxiPartage", "effacer", o("id", "../x")).isEmpty()); assertFalse("l'app ouverte n'est pas rechargée", pont.getActivity().isDestroyed());
    }
    @Test public void veille() throws Exception { dire("PloxiVeille", "etat", o()); JSObject d = dire("PloxiVeille", "demarrer", o("fine", true)); Log.i("PLUGIONS", d.toString()); Thread.sleep(3000); assertTrue(VeilleService.tourne); assertTrue(dire("PloxiVeille", "etat", o()).getBoolean("actif")); dire("PloxiVeille", "arreter", o()); dire("PloxiVeille", "lire", o()); }
    private static String sha(String s) throws Exception { StringBuilder b = new StringBuilder(); for (byte x : MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8))) b.append(String.format("%02x", x)); return b.toString(); }
    @Test public void laPartieWeb() throws Exception {
        String neuf = "<b>neuf</b>"; JSObject f = o("index.html", sha(neuf)); dire("PloxiMaj", "revenir", o()); assertEquals("[\"index.html\"]", dire("PloxiMaj", "preparer", o("id", "9.9.9-essai", "fichiers", f)).getJSONArray("manquants").toString());
        assertTrue(refus("PloxiMaj", "activer", o("id", "9.9.9-essai")).contains("complète")); assertTrue(refus("PloxiMaj", "ecrire", o("id", "9.9.9-essai", "nom", "index.html", "base64", Base64.encodeToString("autre".getBytes(), 0))).contains("annoncé")); assertFalse(refus("PloxiMaj", "ecrire", o("id", "9.9.9-essai", "nom", "../x", "base64", "")).isEmpty());
        dire("PloxiMaj", "ecrire", o("id", "9.9.9-essai", "nom", "index.html", "base64", Base64.encodeToString(neuf.getBytes(StandardCharsets.UTF_8), 0))); dire("PloxiMaj", "activer", o("id", "9.9.9-essai")); assertTrue(PloxiMaj.web(C).getString("serverBasePath", "").endsWith("9.9.9-essai"));
        // elle ne se confirme pas : au deuxième lancement, retour à celle du build
        PloxiMaj.garde(C); assertFalse(PloxiMaj.web(C).getString("serverBasePath", "").isEmpty()); PloxiMaj.garde(C); assertEquals("", PloxiMaj.web(C).getString("serverBasePath", "")); assertEquals("9.9.9-essai", dire("PloxiMaj", "etat", o()).getString("ratee"));
        dire("PloxiMaj", "activer", o("id", "9.9.9-essai")); dire("PloxiMaj", "confirmer", o()); for (int i = 0; i < 4; i++) PloxiMaj.garde(C); assertFalse(PloxiMaj.web(C).getString("serverBasePath", "").isEmpty()); dire("PloxiMaj", "revenir", o()); assertEquals("", PloxiMaj.web(C).getString("serverBasePath", ""));
    }
}
