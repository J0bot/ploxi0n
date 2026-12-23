package ch.j0bot.ploxi0n;

import static ch.j0bot.ploxi0n.PloxiAppareil.o;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.MessageDigest;
import java.util.Iterator;
import org.json.JSONObject;

/*
 * ⟳ PloxiMaj sur Android (2.1.0), comme sur l'iPhone (Plugions.swift) : une nouvelle version de la partie web, prise chez TON boxion quand tu le demandes, sans nouvel APK.
 * Chaque fichier est vérifié (sha256). Une version qui ne démarre pas deux fois de suite s'en va toute seule ; un nouvel APK la remplace toujours (Capacitor, isNewBinary).
 */
@CapacitorPlugin(name = "PloxiMaj")
public class PloxiMaj extends Plugin {
    static final int NATIF = 1;
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("ploxi0n.maj", Context.MODE_PRIVATE); }
    static SharedPreferences web(Context c) { return c.getSharedPreferences("CapWebViewSettings", Context.MODE_PRIVATE); }
    static File base(Context c) { return new File(c.getFilesDir(), "versions"); }
    private static void retour(Context c) { web(c).edit().putString("serverBasePath", "").commit(); prefs(c).edit().remove("id").commit(); }

    /** avant que la page se charge (MainActivity.onCreate) */
    static void garde(Context c) {
        String p = web(c).getString("serverBasePath", ""); if (p == null || p.isEmpty()) return; SharedPreferences q = prefs(c);
        if (!new File(p, "index.html").exists()) { retour(c); return; } if (q.getBoolean("confirme", false)) return;
        int n = q.getInt("lancements", 0) + 1; q.edit().putInt("lancements", n).commit(); if (n >= 2) { q.edit().putString("ratee", new File(p).getName()).commit(); retour(c); }
    }

    private static String hex(byte[] b) { StringBuilder s = new StringBuilder(); for (byte x : b) s.append(String.format("%02x", x)); return s.toString(); }
    private static String sha(InputStream s) throws Exception { MessageDigest m = MessageDigest.getInstance("SHA-256"); byte[] k = new byte[1 << 16]; int n; while ((n = s.read(k)) > 0) m.update(k, 0, n); return hex(m.digest()); }
    private static String sha(File f) { if (!f.isFile()) return ""; try (InputStream s = new FileInputStream(f)) { return sha(s); } catch (Exception e) { return ""; } }
    private static boolean bon(String id) { return id != null && id.matches("[A-Za-z0-9_-][A-Za-z0-9._-]{0,39}"); }
    static boolean nom(String n) { if (n.isEmpty() || n.length() >= 240 || n.startsWith("/") || n.contains("\\")) return false; for (String x : n.split("/", -1)) if (x.isEmpty() || x.equals(".") || x.equals("..")) return false; return true; }
    private JSONObject manifeste(String id) { try { return new JSONObject(new String(Files.readAllBytes(new File(base(getContext()), id + ".json").toPath()), StandardCharsets.UTF_8)); } catch (Exception e) { return new JSONObject(); } }
    /** un fichier de la version en cours : celle reçue, ou celle de l'APK */
    private InputStream enCours(String n) throws IOException { String p = web(getContext()).getString("serverBasePath", ""); return p == null || p.isEmpty() ? getContext().getAssets().open("public/" + n) : new FileInputStream(new File(p, n)); }

    @PluginMethod public void etat(PluginCall c) { SharedPreferences q = prefs(getContext()); c.resolve(o("natif", NATIF, "id", q.getString("id", ""), "confirme", q.getBoolean("confirme", false), "ratee", q.getString("ratee", ""))); }
    @PluginMethod
    public void preparer(PluginCall c) {
        String id = c.getString("id"); JSObject f = c.getObject("fichiers"); if (!bon(id) || f == null || !f.has("index.html") || f.length() > 5000) { c.reject("préparer : une version et ses fichiers"); return; }
        execute(() -> {
            try {
                File d = new File(base(getContext()), id); d.mkdirs(); JSArray m = new JSArray();
                for (Iterator<String> i = f.keys(); i.hasNext();) {
                    String n = i.next(), h = f.optString(n); if (!nom(n)) { c.reject("préparer : un nom de fichier refusé"); return; } File u = new File(d, n); if (sha(u).equals(h)) continue;
                    String a = ""; try (InputStream s = enCours(n)) { a = sha(s); } catch (IOException e) { /* un nouveau fichier */ }
                    if (!a.equals(h)) { m.put(n); continue; } u.getParentFile().mkdirs(); try (InputStream s = enCours(n); OutputStream w = new FileOutputStream(u)) { byte[] k = new byte[1 << 16]; int q; while ((q = s.read(k)) > 0) w.write(k, 0, q); }
                }
                Files.write(new File(base(getContext()), id + ".json").toPath(), f.toString().getBytes(StandardCharsets.UTF_8)); c.resolve(o("manquants", m));
            } catch (Exception e) { c.reject("préparer : " + e.getMessage()); }
        });
    }
    @PluginMethod
    public void ecrire(PluginCall c) {
        String id = c.getString("id"), n = c.getString("nom", ""); if (!bon(id) || !nom(n)) { c.reject("écrire : un fichier"); return; }
        execute(() -> {
            try {
                String h = manifeste(id).optString(n); if (h.isEmpty()) { c.reject("écrire : ce fichier n'est pas dans la version"); return; } byte[] b = Base64.decode(c.getString("base64", ""), Base64.DEFAULT); if (!sha(new ByteArrayInputStream(b)).equals(h)) { c.reject("ce fichier n'est pas celui annoncé : " + n); return; }
                File u = new File(new File(base(getContext()), id), n); u.getParentFile().mkdirs(); Files.write(u.toPath(), b); c.resolve();
            } catch (Exception e) { c.reject("écrire : " + e.getMessage()); }
        });
    }
    @PluginMethod
    public void activer(PluginCall c) {
        String id = c.getString("id"); if (!bon(id)) { c.reject("activer : une version"); return; }
        execute(() -> {
            File d = new File(base(getContext()), id); JSONObject f = manifeste(id); boolean ok = f.has("index.html"); for (Iterator<String> i = f.keys(); ok && i.hasNext();) { String n = i.next(); ok = nom(n) && sha(new File(d, n)).equals(f.optString(n)); }
            if (!ok) { c.reject("cette version n'est pas complète"); return; }
            prefs(getContext()).edit().putString("id", id).putBoolean("confirme", false).putInt("lancements", 0).remove("ratee").commit(); web(getContext()).edit().putString("serverBasePath", d.getAbsolutePath()).commit(); c.resolve(); getBridge().executeOnMainThread(() -> getBridge().setServerBasePath(d.getAbsolutePath()));
        });
    }
    /** la page a démarré : on garde cette version, et on enlève les anciennes (seulement les dossiers que PloxiMaj a faits) */
    @PluginMethod
    public void confirmer(PluginCall c) { prefs(getContext()).edit().putBoolean("confirme", true).commit(); String id = prefs(getContext()).getString("id", ""); execute(() -> { File[] l = base(getContext()).listFiles(); if (l != null) for (File x : l) { String n = x.getName(); if (n.endsWith(".json") && !n.equals(id + ".json")) { PloxiPartage.vider(new File(base(getContext()), n.substring(0, n.length() - 5))); x.delete(); } } c.resolve(); }); }
    @PluginMethod public void revenir(PluginCall c) { retour(getContext()); c.resolve(); getBridge().executeOnMainThread(() -> getBridge().setServerAssetPath("public")); }
}
