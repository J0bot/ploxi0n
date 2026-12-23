package ch.j0bot.ploxi0n;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import android.app.Notification;
import android.app.NotificationManager;
import android.content.Context;
import android.os.Bundle;
import android.service.notification.StatusBarNotification;
import android.util.Log;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Scanner;
import java.util.function.Supplier;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;

/*
 * 🔔 (2.2.0) la sonnette, app FERMÉE (aucun écran n'est ouvert ici), sur un vrai Android, contre la référence qui tourne sur l'ordinateur :
 *   node tools/boxion/sonnette-serveur.mjs 8788 cle-essai      puis    … am instrument -e class ch.j0bot.ploxi0n.SonnetteTest -e boxion http://10.0.2.2:8788
 */
@RunWith(AndroidJUnit4.class)
public class SonnetteTest {
    private static final Context C = InstrumentationRegistry.getInstrumentation().getTargetContext(); private static final Bundle A = InstrumentationRegistry.getArguments();
    private static final String URL0 = A.getString("boxion", "http://10.0.2.2:8788"), MOI = "android-essai", AMI = "ami-telephone"; private static final long DELAI = 90000; private NotificationManager n;

    private static JSONObject parler(String methode, String chemin, JSONObject corps) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(URL0 + "/px/boxion/sonnette" + chemin).openConnection(); h.setRequestMethod(methode); h.setRequestProperty("Authorization", "Bearer cle-essai"); h.setConnectTimeout(20000); h.setReadTimeout(60000);
        if (corps != null) { h.setDoOutput(true); h.getOutputStream().write(corps.toString().getBytes(StandardCharsets.UTF_8)); } int s = h.getResponseCode(); try (InputStream i = s < 400 ? h.getInputStream() : h.getErrorStream(); Scanner k = new Scanner(i, "UTF-8").useDelimiter("\\A")) { return new JSONObject(k.hasNext() ? k.next() : "{}").put("status", s); }
    }
    private static JSONObject ami(String type, String appel, Object... kv) throws Exception { JSONObject o = new JSONObject().put("a", MOI).put("de", AMI).put("type", type); if (appel != null) o.put("appel", appel); for (int i = 0; i < kv.length; i += 2) o.put(String.valueOf(kv[i]), kv[i + 1]); return parler("POST", "/envoyer", o); }
    private void dire(String quoi) { StringBuilder o = new StringBuilder(); for (StatusBarNotification s : n.getActiveNotifications()) o.append(s.getId()).append('/').append(s.getTag()).append('/').append(s.getNotification().getChannelId()).append('/').append(Integer.toHexString(s.getNotification().flags)).append(' '); Log.i("PLUGIONS", "sonnette " + quoi + " : " + o); }
    private Notification vue(String canal) { for (StatusBarNotification s : n.getActiveNotifications()) if (canal.equals(s.getNotification().getChannelId())) return s.getNotification(); return null; }
    private static <T> T jusqua(String quoi, Supplier<T> f) throws Exception { long t = System.currentTimeMillis(); while (System.currentTimeMillis() - t < DELAI) { T x = f.get(); if (x != null && !Boolean.FALSE.equals(x)) { Log.i("PLUGIONS", "sonnette : " + quoi + " en " + (System.currentTimeMillis() - t) + " ms"); return x; } Thread.sleep(150); } throw new AssertionError("jamais : " + quoi); }
    private static boolean ecoute() { try { JSONArray l = parler("GET", "/appareils", null).getJSONArray("appareils"); for (int i = 0; i < l.length(); i++) if (MOI.equals(l.getJSONObject(i).getString("id"))) return l.getJSONObject(i).getBoolean("ecoute"); } catch (Exception e) { /* */ } return false; }
    private static JSONArray recuParAmi() { try { return parler("GET", "/ecoute?id=" + AMI + "&de=0", null).getJSONArray("l"); } catch (Exception e) { return new JSONArray(); } }

    @Before public void allumer() throws Exception {
        n = C.getSystemService(NotificationManager.class); n.cancelAll(); parler("POST", "/appareils", new JSONObject().put("id", MOI).put("nom", "Android").put("plateforme", "android")); parler("POST", "/appareils", new JSONObject().put("id", AMI).put("nom", "RS-3").put("plateforme", "web"));
        SonnetteService.devant = false; SonnetteService.prefs(C).edit().clear().putString("url", URL0).putString("cle", "cle-essai").putString("id", MOI).putBoolean("active", true).commit(); SonnetteService.regler(C); jusqua("il écoute", () -> ecoute());
    }
    @After public void eteindre() throws Exception { SonnetteService.prefs(C).edit().clear().commit(); SonnetteService.regler(C); n.cancelAll(); parler("POST", "/oublier", new JSONObject().put("id", MOI)); parler("POST", "/oublier", new JSONObject().put("id", AMI)); }

    @Test public void unAppelSonneAppFermeeEtSArreteQuandLAutreRaccroche() throws Exception {
        jusqua("le témoin est visible", () -> vue("sonnette")); ami("appel", "appel-0001", "nom", "RS-3", "video", true); Notification a = jusqua("ça sonne", () -> vue("appel"));
        assertEquals(Notification.CATEGORY_CALL, a.category); assertNotNull("plein écran", a.fullScreenIntent); assertTrue("insiste", (a.flags & Notification.FLAG_INSISTENT) != 0); assertEquals("RS-3", String.valueOf(a.extras.getCharSequence(Notification.EXTRA_TITLE)));
        dire("avant la fin (" + "appel-0001".hashCode() + ")"); ami("fin", "appel-0001"); Thread.sleep(12000); dire("après la fin"); jusqua("ça s'arrête", () -> vue("appel") == null);
    }
    @Test public void refuserLeDitALAutreSansOuvrirLApp() throws Exception {
        ami("appel", "appel-0002", "nom", "RS-3"); jusqua("ça sonne", () -> vue("appel")); C.sendBroadcast(new android.content.Intent(C, SonnetteService.Bouton.class).setAction("ch.j0bot.ploxi0n.SONNETTE_REFUSER").putExtra("appel", "appel-0002").putExtra("de", AMI));
        jusqua("la notification part", () -> vue("appel") == null); JSONArray l = jusqua("l'autre le sait", () -> { JSONArray x = recuParAmi(); return x.length() > 0 ? x : null; }); assertEquals("fin", l.getJSONObject(0).getString("type")); assertEquals("refusé", l.getJSONObject(0).getString("raison"));
    }
    @Test public void uneNoteArriveUneSeuleFoisEtUnSignalNeMontreRien() throws Exception {
        ami("signal", "appel-0003", "d", new JSONObject().put("oui", 1)); ami("note", null, "titre", "le lac", "texte", "19 h", "ouvrir", "agenda"); Notification x = jusqua("la note", () -> vue("boxion")); assertEquals("le lac", String.valueOf(x.extras.getCharSequence(Notification.EXTRA_TITLE))); assertNull(vue("appel"));
        n.cancel("note", 0); for (StatusBarNotification s : n.getActiveNotifications()) if ("boxion".equals(s.getNotification().getChannelId())) n.cancel(s.getTag(), s.getId()); jusqua("rangée", () -> vue("boxion") == null); jusqua("il réécoute", () -> ecoute()); Thread.sleep(3000); assertNull("pas deux fois", vue("boxion"));
    }
    @Test public void lAppDevantLeServiceSeTait() throws Exception {
        SonnetteService.devant = true; ami("appel", "appel-0004", "nom", "RS-3"); Thread.sleep(6000); assertNull("c'est l'écran de l'app qui sonne", vue("appel"));
    }
    @Test public void uneAutreMachineALaMemeAdresseNeRecoitJamaisLaCle() throws Exception {
        parler("POST", "/essai-faux", new JSONObject().put("faux", true)); try { SonnetteService.prefs(C).edit().putBoolean("active", false).commit(); SonnetteService.regler(C); Thread.sleep(3000); parler("POST", "/essai-faux", new JSONObject().put("faux", true)); SonnetteService.prefs(C).edit().putBoolean("active", true).commit(); SonnetteService.regler(C);
            Thread.sleep(12000); assertEquals("aucune clé donnée", 0, parler("GET", "/essai-cles", null).getInt("recues")); } finally { parler("POST", "/essai-faux", new JSONObject().put("faux", false)); }
    }
    @Test public void laPageALuLeServiceNeLeReditPas() throws Exception {
        SonnetteService.devant = true; ami("note", null, "titre", "déjà lue"); long lu = parler("GET", "/ecoute?id=" + MOI + "&de=0", null).getLong("n"); SonnetteService.vu(C, lu); SonnetteService.devant = false; jusqua("il réécoute", () -> ecoute()); Thread.sleep(3000); assertNull(vue("boxion"));
    }
    @Test public void leBoxionEteintPuisRallume() throws Exception {
        parler("POST", "/essai-panne", new JSONObject().put("ms", 6000)); Thread.sleep(8000); ami("appel", "appel-0005", "nom", "RS-3"); jusqua("ça sonne après la panne", () -> vue("appel")); assertFalse(SonnetteService.devant);
    }
}
