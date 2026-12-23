package ch.j0bot.ploxi0n;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

/*
 * ⇪ PloxiPartage sur Android (2.1.0) : « partager avec ploxi0n », comme l'extension de l'iPhone (PloxionPartage).
 *   recus() → { recus: [{ id, le, liens, texte, fichiers: [{ nom, type, taille, chemin }] }] }      effacer({ id })
 * L'écran Reception (invisible) copie ce qui arrive dans le dossier privé de l'app puis ouvre ploxi0n sur ploxi0n://partage.
 */
@CapacitorPlugin(name = "PloxiPartage")
public class PloxiPartage extends Plugin {
    static final long MAX = 512L << 20;
    static File racine(Context c) { File d = new File(c.getFilesDir(), "Partage"); d.mkdirs(); return d; }
    static void vider(File f) { File[] l = f.listFiles(); if (l != null) for (File x : l) vider(x); f.delete(); }

    @PluginMethod
    public void recus(PluginCall call) {
        execute(() -> {
            JSArray l = new JSArray(); String[] ids = racine(getContext()).list(); if (ids == null) ids = new String[0]; Arrays.sort(ids);
            for (String id : ids) try {
                File d = new File(racine(getContext()), id); JSONObject o = new JSONObject(new String(Files.readAllBytes(new File(d, "recu.json").toPath()), StandardCharsets.UTF_8)); o.put("id", id);
                JSONArray f = o.optJSONArray("fichiers"); for (int i = 0; f != null && i < f.length(); i++) f.getJSONObject(i).put("chemin", new File(d, f.getJSONObject(i).getString("nom")).getAbsolutePath());
                l.put(o);
            } catch (Exception e) { /* en cours d'écriture, ou abîmé */ }
            JSObject r = new JSObject(); r.put("recus", l); call.resolve(r);
        });
    }

    @PluginMethod
    public void effacer(PluginCall call) {
        String id = call.getString("id", ""); if (!id.matches("[A-Za-z0-9-]+")) { call.reject("id"); return; }
        vider(new File(racine(getContext()), id)); call.resolve();
    }

    /** l'écran qui reçoit (AndroidManifest : ACTION_SEND, SEND_MULTIPLE) */
    public static class Reception extends Activity {
        @Override
        protected void onCreate(Bundle b) {
            super.onCreate(b); Intent i = getIntent(); ArrayList<Uri> flux = new ArrayList<>();
            if (Intent.ACTION_SEND_MULTIPLE.equals(i.getAction())) { ArrayList<Uri> l = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM); if (l != null) flux.addAll(l); }
            else { Uri u = i.getParcelableExtra(Intent.EXTRA_STREAM); if (u != null) flux.add(u); }
            CharSequence texte = i.getCharSequenceExtra(Intent.EXTRA_TEXT), sujet = i.getCharSequenceExtra(Intent.EXTRA_SUBJECT); Context app = getApplicationContext();
            new Thread(() -> { boolean ok = ecrire(app, i.getType(), flux, texte == null ? "" : texte.toString(), sujet == null ? "" : sujet.toString()); runOnUiThread(() -> { if (ok) startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("ploxi0n://partage"), app, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); finish(); }); }).start();
        }

        private boolean ecrire(Context c, String type, ArrayList<Uri> flux, String texte, String sujet) {
            String id = java.util.UUID.randomUUID().toString(); File d = new File(racine(c), id); d.mkdirs(); Set<String> noms = new HashSet<>(Arrays.asList("recu.json")); JSONArray fichiers = new JSONArray(), liens = new JSONArray(); long total = 0;
            for (Uri u : flux) {
                // un autre programme ne peut pas nous faire lire nos propres fichiers : seulement ce qu'il prête (content://), jamais le nôtre
                if (!"content".equals(u.getScheme()) || String.valueOf(u.getAuthority()).startsWith(c.getPackageName())) continue;
                String nom = null; try (Cursor q = c.getContentResolver().query(u, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) { if (q != null && q.moveToFirst()) nom = q.getString(0); } catch (Exception e) { /* sans nom */ }
                nom = nom == null ? "fichier" : nom.replaceAll("[/\\\\:\\x00-\\x1f]", "-"); if (nom.isEmpty() || nom.startsWith(".")) nom = "fichier" + nom; if (nom.length() > 120) nom = nom.substring(nom.length() - 120);
                String libre = nom; for (int k = 2; noms.contains(libre); k++) libre = k + "-" + nom; noms.add(libre); File f = new File(d, libre);
                try (InputStream s = c.getContentResolver().openInputStream(u); OutputStream w = new FileOutputStream(f)) {
                    if (s == null) continue; byte[] o = new byte[1 << 16]; int k; while ((k = s.read(o)) > 0) { total += k; if (total > MAX) throw new Exception("trop gros"); w.write(o, 0, k); }
                    String t = c.getContentResolver().getType(u); fichiers.put(new JSONObject().put("nom", libre).put("type", t == null ? String.valueOf(type) : t).put("taille", f.length()));
                } catch (Exception e) { f.delete(); }
            }
            try {
                Matcher m = Pattern.compile("https?://\\S+").matcher(texte); while (m.find()) liens.put(m.group());
                String reste = texte.replaceAll("https?://\\S+", "").trim(); if (!sujet.isEmpty() && !reste.contains(sujet)) reste = (sujet + "\n" + reste).trim();
                if (fichiers.length() == 0 && liens.length() == 0 && reste.isEmpty()) { vider(d); return false; }
                Files.write(new File(d, "recu.json").toPath(), new JSONObject().put("le", System.currentTimeMillis()).put("liens", liens).put("texte", reste).put("fichiers", fichiers).toString().getBytes(StandardCharsets.UTF_8)); return true;
            } catch (Exception e) { vider(d); return false; }
        }
    }
}
