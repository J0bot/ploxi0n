package ch.j0bot.ploxi0n;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.ExifInterface;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Size;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;

/*
 * ▦ PloxiGalerie sur Android (2.1.0) : toute la galerie, en lecture, le contrat de l'iPhone.
 *   lister({ debut, n, lieux? }) → { total, limite, items: [{ id, t, type, l, h, fav, duree?, lat?, lng? }] }, la plus récente d'abord
 *       lieux: true lit aussi l'EXIF de chaque photo (Android ne range plus le lieu dans son index) : plus lent, demandé seulement par qui en a besoin
 *   vignettes({ ids, taille }) → { vignettes: { id: base64 JPEG } }      original({ id }) → { chemin, type }
 * Rien n'est copié ni envoyé ; l'original passe par le cache de l'app.
 */
@CapacitorPlugin(name = "PloxiGalerie", permissions = {
    @Permission(alias = "photos", strings = { Manifest.permission.READ_MEDIA_IMAGES, Manifest.permission.READ_MEDIA_VIDEO }),
    @Permission(alias = "anciennes", strings = { Manifest.permission.READ_EXTERNAL_STORAGE }),
    @Permission(alias = "lieux", strings = { Manifest.permission.ACCESS_MEDIA_LOCATION })
})
public class PloxiGalerie extends Plugin {
    private static final Uri TOUT = MediaStore.Files.getContentUri("external");

    private boolean a(String p) { return getContext().checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }
    /** « limite » : Android 14, la personne n'a choisi que quelques photos */
    private boolean choisies() { return Build.VERSION.SDK_INT >= 34 && !a(Manifest.permission.READ_MEDIA_IMAGES) && a("android.permission.READ_MEDIA_VISUAL_USER_SELECTED"); }
    private boolean permis() { return Build.VERSION.SDK_INT >= 33 ? a(Manifest.permission.READ_MEDIA_IMAGES) || choisies() : a(Manifest.permission.READ_EXTERNAL_STORAGE); }

    @PluginMethod
    public void lister(PluginCall call) {
        if (!permis()) { requestPermissionForAlias(Build.VERSION.SDK_INT >= 33 ? "photos" : "anciennes", call, "apres"); return; }
        if (Boolean.TRUE.equals(call.getBoolean("lieux", false)) && Build.VERSION.SDK_INT >= 29 && !a(Manifest.permission.ACCESS_MEDIA_LOCATION) && !Boolean.TRUE.equals(call.getBoolean("__vu", false))) {
            call.getData().put("__vu", true); requestPermissionForAlias("lieux", call, "apres"); return;
        }
        execute(() -> lire(call));
    }

    @PermissionCallback
    private void apres(PluginCall call) { if (permis()) execute(() -> lire(call)); else call.reject("accès aux photos refusé"); }

    private void lire(PluginCall call) {
        int debut = Math.max(0, call.getInt("debut", 0)), n = Math.min(Math.max(1, call.getInt("n", 500)), 3000);
        boolean lieux = Boolean.TRUE.equals(call.getBoolean("lieux", false)), fav = Build.VERSION.SDK_INT >= 30;
        String F = MediaStore.Files.FileColumns.MEDIA_TYPE, quand = MediaStore.MediaColumns.DATE_TAKEN;
        String[] col = fav ? new String[] { "_id", F, quand, "date_added", "width", "height", "duration", "is_favorite" } : new String[] { "_id", F, quand, "date_added", "width", "height", "duration" };
        JSArray items = new JSArray(); int total = 0;
        try (Cursor c = getContext().getContentResolver().query(TOUT, col, F + " IN (1,3)", null, "CASE WHEN " + quand + " > 0 THEN " + quand + " ELSE date_added * 1000 END DESC")) {
            if (c != null) {
                total = c.getCount();
                for (int i = debut; i < Math.min(total, debut + n); i++) {
                    if (!c.moveToPosition(i)) break;
                    boolean video = c.getInt(1) == 3; long t = c.getLong(2) > 0 ? c.getLong(2) : c.getLong(3) * 1000;
                    JSObject o = new JSObject(); o.put("id", (video ? "v:" : "i:") + c.getLong(0)); o.put("t", t); o.put("type", video ? "video" : "photo");
                    o.put("l", c.getInt(4)); o.put("h", c.getInt(5)); o.put("fav", fav && c.getInt(7) == 1); if (video) o.put("duree", c.getLong(6) / 1000.0);
                    if (lieux && !video) lieu(uri("i:" + c.getLong(0)), o);
                    items.put(o);
                }
            }
        } catch (Exception e) { call.reject("la galerie : " + e.getMessage()); return; }
        JSObject r = new JSObject(); r.put("total", total); r.put("limite", choisies()); r.put("items", items); call.resolve(r);
    }

    private void lieu(Uri u, JSObject o) {
        try {
            Uri v = Build.VERSION.SDK_INT >= 29 && a(Manifest.permission.ACCESS_MEDIA_LOCATION) ? MediaStore.setRequireOriginal(u) : u;
            try (InputStream s = getContext().getContentResolver().openInputStream(v)) { float[] p = new float[2]; if (s != null && new ExifInterface(s).getLatLong(p) && (p[0] != 0 || p[1] != 0)) { o.put("lat", (double) p[0]); o.put("lng", (double) p[1]); } }
        } catch (Exception | Error e) { /* pas d'EXIF, ou pas le droit : sans lieu */ }
    }

    private static Uri uri(String id) {
        long n = Long.parseLong(id.substring(2));
        return ContentUris.withAppendedId(id.startsWith("v:") ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI : MediaStore.Images.Media.EXTERNAL_CONTENT_URI, n);
    }

    private Bitmap petite(String id, int cote) throws Exception {
        Uri u = uri(id); ContentResolver r = getContext().getContentResolver();
        if (Build.VERSION.SDK_INT >= 29) return r.loadThumbnail(u, new Size(cote, cote), null);
        long n = Long.parseLong(id.substring(2));
        return id.startsWith("v:") ? MediaStore.Video.Thumbnails.getThumbnail(r, n, MediaStore.Video.Thumbnails.MINI_KIND, null) : MediaStore.Images.Thumbnails.getThumbnail(r, n, MediaStore.Images.Thumbnails.MINI_KIND, null);
    }

    @PluginMethod
    public void vignettes(PluginCall call) {
        execute(() -> {
            int cote = Math.min(Math.max(call.getInt("taille", 240), 60), 800); JSObject v = new JSObject(); JSArray ids = call.getArray("ids", new JSArray());
            for (int i = 0; i < Math.min(80, ids.length()); i++) {
                String id = ids.optString(i);
                try {
                    Bitmap b = petite(id, cote); if (b == null) continue;
                    int m = Math.min(b.getWidth(), b.getHeight()); Bitmap k = Bitmap.createBitmap(b, (b.getWidth() - m) / 2, (b.getHeight() - m) / 2, m, m);
                    ByteArrayOutputStream s = new ByteArrayOutputStream(); k.compress(Bitmap.CompressFormat.JPEG, 72, s); v.put(id, Base64.encodeToString(s.toByteArray(), Base64.NO_WRAP));
                } catch (Exception | OutOfMemoryError e) { /* une photo illisible ne casse pas les autres */ }
            }
            JSObject r = new JSObject(); r.put("vignettes", v); call.resolve(r);
        });
    }

    @PluginMethod
    public void original(PluginCall call) {
        execute(() -> {
            String id = call.getString("id", ""); if (!id.matches("[iv]:\\d+")) { call.reject("photo introuvable"); return; }
            try {
                Uri u = uri(id); ContentResolver r = getContext().getContentResolver(); String t = String.valueOf(r.getType(u)); boolean video = id.startsWith("v:"), heic = t.contains("heic") || t.contains("heif");
                File d = new File(getContext().getCacheDir(), "galerie"); d.mkdirs();
                String ext = heic ? "jpg" : video ? (t.contains("webm") ? "webm" : t.contains("quicktime") ? "mov" : "mp4") : t.contains("png") ? "png" : t.contains("gif") ? "gif" : t.contains("webp") ? "webp" : "jpg";
                File f = new File(d, id.replace(':', '_') + "." + ext);
                try (InputStream s = r.openInputStream(u); OutputStream w = new FileOutputStream(f)) {
                    if (s == null) throw new Exception("vide");
                    if (heic) { Bitmap b = BitmapFactory.decodeStream(s); if (b == null) throw new Exception("HEIC illisible"); b.compress(Bitmap.CompressFormat.JPEG, 90, w); }
                    else { byte[] o = new byte[1 << 16]; int k; while ((k = s.read(o)) > 0) w.write(o, 0, k); }
                }
                JSObject o = new JSObject(); o.put("chemin", f.getAbsolutePath()); o.put("type", video ? "video" : "photo"); call.resolve(o);
            } catch (Exception | OutOfMemoryError e) { call.reject((id.startsWith("v:") ? "la vidéo : " : "la photo : ") + e.getMessage()); }
        });
    }
}
