package ch.j0bot.ploxi0n;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.util.Base64;
import android.view.View;
import android.widget.RemoteViews;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

/* ▦ les widgets d'Android (2.1.0) : ils lisent ce que l'app publie déjà pour ceux de l'iPhone (ploxi0n.epingles, ploxi0n.valeurs) ; rien d'autre, rien du réseau */
public class Widgets {
    private static String lire(Context c, String k) { return c.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE).getString("ploxi0n." + k, ""); }
    private static PendingIntent vers(Context c, String lien) { return PendingIntent.getActivity(c, lien.hashCode(), new Intent(Intent.ACTION_VIEW, Uri.parse("ploxi0n://" + lien), c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE); }
    /** l'app part au fond : les widgets se redessinent */
    static void rafraichir(Context c) { AppWidgetManager m = AppWidgetManager.getInstance(c); if (m == null) return; int[] a = m.getAppWidgetIds(new ComponentName(c, Ploxions.class)), b = m.getAppWidgetIds(new ComponentName(c, Valeurs.class)); if (a.length > 0) new Ploxions().onUpdate(c, m, a); if (b.length > 0) new Valeurs().onUpdate(c, m, b); }

    public static class Ploxions extends AppWidgetProvider {
        private static final int[] CASES = { R.id.p0, R.id.p1, R.id.p2, R.id.p3, R.id.p4, R.id.p5, R.id.p6, R.id.p7 }, IMAGES = { R.id.i0, R.id.i1, R.id.i2, R.id.i3, R.id.i4, R.id.i5, R.id.i6, R.id.i7 }, NOMS = { R.id.n0, R.id.n1, R.id.n2, R.id.n3, R.id.n4, R.id.n5, R.id.n6, R.id.n7 };
        @Override
        public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_ploxions); JSONArray l; try { l = new JSONArray(lire(c, "epingles")); } catch (Exception e) { l = new JSONArray(); }
            v.setViewVisibility(R.id.vide, l.length() == 0 ? View.VISIBLE : View.GONE); v.setOnClickPendingIntent(R.id.vide, vers(c, "px/accueil"));
            for (int i = 0; i < 8; i++) {
                JSONObject p = l.optJSONObject(i); v.setViewVisibility(CASES[i], p == null ? View.INVISIBLE : View.VISIBLE); if (p == null) continue; Bitmap b = null; try { byte[] o = Base64.decode(p.optString("g64").replaceFirst("^data:[^,]*,", ""), Base64.DEFAULT); b = BitmapFactory.decodeByteArray(o, 0, o.length); if (b != null && b.getWidth() > 144) b = Bitmap.createScaledBitmap(b, 144, 144, true); } catch (Exception e) { /* sans glyphe */ }
                if (b != null) v.setImageViewBitmap(IMAGES[i], b); else v.setImageViewResource(IMAGES[i], R.mipmap.ic_launcher); v.setTextViewText(NOMS[i], p.optString("nom")); v.setOnClickPendingIntent(CASES[i], vers(c, "px/" + Uri.encode(p.optString("id"))));
            }
            m.updateAppWidget(ids, v);
        }
    }
    public static class Valeurs extends AppWidgetProvider {
        @Override
        public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_valeurs); List<JSONObject> l = new ArrayList<>(); try { JSONObject o = new JSONObject(lire(c, "valeurs")); for (Iterator<String> i = o.keys(); i.hasNext();) l.add(o.getJSONObject(i.next())); } catch (Exception e) { /* rien encore */ }
            l.sort((a, b) -> Long.compare(b.optLong("le"), a.optLong("le"))); v.setTextViewText(R.id.grand, l.isEmpty() ? "—" : l.get(0).optString("valeur")); v.setTextViewText(R.id.titre, l.isEmpty() ? "ouvre ploxi0n une fois" : l.get(0).optString("titre")); StringBuilder s = new StringBuilder(); for (int i = 1; i < Math.min(4, l.size()); i++) s.append(i > 1 ? "\n" : "").append(l.get(i).optString("titre")).append("  ").append(l.get(i).optString("valeur")); v.setTextViewText(R.id.suite, s);
            v.setOnClickPendingIntent(R.id.fond, vers(c, "px/accueil")); v.setOnClickPendingIntent(R.id.noter, vers(c, "tsoin")); m.updateAppWidget(ids, v);
        }
    }
}
