package ch.j0bot.ploxi0n;

import static ch.j0bot.ploxi0n.PloxiAppareil.o;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.PictureInPictureParams;
import android.content.Intent;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Rational;
import android.view.View;
import android.view.WindowManager;
import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MediaMetadata;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.datasource.DefaultDataSource;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import androidx.media3.ui.PlayerView;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;

/*
 * 🎞 PloxiLecteur sur Android (2.1.0) : le contrat de l'iPhone, avec le lecteur d'Android (ExoPlayer, media3) : MKV, HLS, DASH, sous-titres, petite fenêtre quand on sort.
 *   ouvrir({ url, titre, position, entetes, sousTitres }) → { moteur }    fermer()    moteurs()    l'événement « lecteur » { etat, moteur, position, duree, raison? }
 */
@CapacitorPlugin(name = "PloxiLecteur")
public class PloxiLecteur extends Plugin {
    static PloxiLecteur ici = null; static Ecran ecran = null;
    @Override public void load() { ici = this; }
    @Override protected void handleOnDestroy() { if (ici == this) ici = null; }
    static void dire(String etat, double position, double duree, String raison) { PloxiLecteur p = ici; if (p == null) return; JSObject d = o("etat", etat, "moteur", "android", "position", position, "duree", duree); if (raison != null) d.put("raison", raison); p.notifyListeners("lecteur", d); }
    @PluginMethod public void moteurs(PluginCall c) { c.resolve(o("apple", false, "vlc", false, "android", true)); }
    @PluginMethod
    public void ouvrir(PluginCall c) {
        String u = c.getString("url", ""); if (!u.matches("(?i)(https?|file|content)://.*")) { c.reject("url manquante ou illisible"); return; } Intent i = new Intent(getContext(), Ecran.class).putExtra("url", u).putExtra("titre", c.getString("titre", "")).putExtra("position", c.getDouble("position", 0.0));
        Bundle b = new Bundle(); JSObject e = c.getObject("entetes", new JSObject()); for (Iterator<String> k = e.keys(); k.hasNext();) { String n = k.next(); b.putString(n, e.optString(n)); } i.putExtra("entetes", b); JSArray s = c.getArray("sousTitres", new JSArray()); ArrayList<String> l = new ArrayList<>(); for (int k = 0; k < Math.min(20, s.length()); k++) l.add(s.optString(k)); i.putStringArrayListExtra("sousTitres", l);
        getActivity().startActivity(i); c.resolve(o("moteur", "android"));
    }
    @PluginMethod public void fermer(PluginCall c) { getBridge().executeOnMainThread(() -> { if (ecran != null) ecran.finish(); c.resolve(); }); }

    /** l'écran du lecteur */
    @SuppressLint("UnsafeOptInUsageError")
    public static class Ecran extends Activity {
        private ExoPlayer j = null; private PlayerView v = null; private boolean lu = false, dit = false; private final Handler fil = new Handler(Looper.getMainLooper());
        private double p() { return j == null ? 0 : j.getCurrentPosition() / 1000.0; } private double d() { return j == null || j.getDuration() == C.TIME_UNSET ? 0 : j.getDuration() / 1000.0; }
        private final Runnable tic = new Runnable() { @Override public void run() { if (j != null && j.isPlaying()) dire("position", p(), d(), null); fil.postDelayed(this, 5000); } };
        @Override
        protected void onCreate(Bundle b) {
            super.onCreate(b); ecran = this; getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); v = new PlayerView(this); v.setBackgroundColor(0xFF000000); setContentView(v); v.setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN); lancer(getIntent());
        }
        @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); lancer(i); }
        private void lancer(Intent i) {
            if (j != null) j.release(); lu = false; dit = false; Map<String, String> h = new HashMap<>(); Bundle e = i.getBundleExtra("entetes"); if (e != null) for (String k : e.keySet()) h.put(k, e.getString(k));
            j = new ExoPlayer.Builder(this).setMediaSourceFactory(new DefaultMediaSourceFactory(new DefaultDataSource.Factory(this, new DefaultHttpDataSource.Factory().setAllowCrossProtocolRedirects(true).setDefaultRequestProperties(h)))).build();
            List<MediaItem.SubtitleConfiguration> s = new ArrayList<>(); ArrayList<String> l = i.getStringArrayListExtra("sousTitres"); if (l != null) for (String u : l) s.add(new MediaItem.SubtitleConfiguration.Builder(Uri.parse(u)).setMimeType(u.contains(".vtt") ? MimeTypes.TEXT_VTT : u.contains(".ass") || u.contains(".ssa") ? MimeTypes.TEXT_SSA : MimeTypes.APPLICATION_SUBRIP).build());
            j.addListener(new Player.Listener() {
                @Override public void onPlaybackStateChanged(int x) { if (x == Player.STATE_READY && !lu) { lu = true; dire("lecture", p(), d(), null); } if (x == Player.STATE_ENDED) { dit = true; dire("fin", d(), d(), null); finish(); } }
                @Override public void onPlayerError(PlaybackException x) { dit = true; dire("erreur", p(), d(), x.getErrorCodeName()); finish(); }
            });
            v.setPlayer(j); j.setMediaItem(new MediaItem.Builder().setUri(i.getStringExtra("url")).setSubtitleConfigurations(s).setMediaMetadata(new MediaMetadata.Builder().setTitle(i.getStringExtra("titre")).build()).build(), (long) (i.getDoubleExtra("position", 0) * 1000)); j.prepare(); j.play(); fil.removeCallbacks(tic); fil.postDelayed(tic, 5000);
        }
        @Override protected void onUserLeaveHint() { super.onUserLeaveHint(); if (j != null && j.isPlaying()) try { enterPictureInPictureMode(new PictureInPictureParams.Builder().setAspectRatio(new Rational(16, 9)).build()); } catch (Exception e) { /* cet Android n'a pas la petite fenêtre */ } }
        @Override public void onPictureInPictureModeChanged(boolean x, Configuration c) { super.onPictureInPictureModeChanged(x, c); v.setUseController(!x); }
        @Override protected void onStop() { super.onStop(); if (!isInPictureInPictureMode() && j != null) j.pause(); if (isFinishing() || !isInPictureInPictureMode() && !isChangingConfigurations()) dire("position", p(), d(), null); }
        @Override protected void onDestroy() { fil.removeCallbacks(tic); if (!dit) dire("ferme", p(), d(), null); if (j != null) j.release(); j = null; if (ecran == this) ecran = null; super.onDestroy(); }
    }
}
