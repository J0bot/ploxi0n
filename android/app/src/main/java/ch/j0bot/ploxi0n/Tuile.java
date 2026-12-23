package ch.j0bot.ploxi0n;

import android.annotation.SuppressLint;
import android.app.PendingIntent;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.service.quicksettings.TileService;

/* ⊞ les tuiles des réglages rapides (2.1.0), comme les contrôles du Centre de contrôle sur l'iPhone : un geste, un lien ploxi0n:// */
public abstract class Tuile extends TileService {
    abstract String lien();
    @Override
    @SuppressLint("StartActivityAndCollapseDeprecated")
    @SuppressWarnings("deprecation")
    public void onClick() { Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("ploxi0n://" + lien()), this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); if (Build.VERSION.SDK_INT >= 34) startActivityAndCollapse(PendingIntent.getActivity(this, lien().hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)); else startActivityAndCollapse(i); }
    public static class Tsoin extends Tuile { @Override String lien() { return "tsoin"; } }
    public static class Vocal extends Tuile { @Override String lien() { return "vocal"; } }
    public static class Scanner extends Tuile { @Override String lien() { return "px/scanner"; } }
    public static class Balade extends Tuile { @Override String lien() { return "balade"; } }
}
