package ch.j0bot.ploxi0n;

import static ch.j0bot.ploxi0n.PloxiAppareil.o;

import android.Manifest;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import com.getcapacitor.JSArray;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;

/* 〰 PloxiEcoute sur Android (2.1.0) : dicter({ langue, mots }) → « texte » { texte, fini }, mot après mot, sur le téléphone quand il le sait. Nommer les sons : l'iPhone seulement. */
@CapacitorPlugin(name = "PloxiEcoute", permissions = @Permission(alias = "micro", strings = { Manifest.permission.RECORD_AUDIO }))
public class PloxiEcoute extends Plugin {
    private SpeechRecognizer r = null;
    @PluginMethod public void sons(PluginCall c) { c.reject("nommer les sons est une fonction de l'iPhone", "SEULEMENT_IPHONE"); }
    @PluginMethod public void debut(PluginCall c) { sons(c); }
    @PluginMethod public void dicter(PluginCall c) { if (getPermissionState("micro") != PermissionState.GRANTED) requestPermissionForAlias("micro", c, "apres"); else apres(c); }
    @PermissionCallback
    private void apres(PluginCall c) {
        if (getPermissionState("micro") != PermissionState.GRANTED) { c.reject("micro refusé : Réglages › Applications › ploxi0n › Micro"); return; } if (!SpeechRecognizer.isRecognitionAvailable(getContext())) { c.reject("ce téléphone n'a pas de reconnaissance vocale"); return; }
        getBridge().executeOnMainThread(() -> {
            if (r != null) { c.reject("le micro sert déjà"); return; } boolean ici = Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(getContext()); r = ici ? SpeechRecognizer.createOnDeviceSpeechRecognizer(getContext()) : SpeechRecognizer.createSpeechRecognizer(getContext());
            r.setRecognitionListener(new RecognitionListener() {
                private void dire(Bundle b, boolean fini) { ArrayList<String> l = b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); String t = l == null || l.isEmpty() ? "" : l.get(0); if (fini || !t.isEmpty()) notifyListeners("texte", o("texte", t, "fini", fini)); }
                @Override public void onPartialResults(Bundle b) { dire(b, false); } @Override public void onResults(Bundle b) { dire(b, true); fermer(); } @Override public void onError(int e) { dire(null, true); fermer(); }
                @Override public void onReadyForSpeech(Bundle b) {} @Override public void onBeginningOfSpeech() {} @Override public void onRmsChanged(float v) {} @Override public void onBufferReceived(byte[] b) {} @Override public void onEndOfSpeech() {} @Override public void onEvent(int t, Bundle b) {}
            });
            Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE, c.getString("langue", "fr-FR")).putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            if (Build.VERSION.SDK_INT >= 33) { JSArray m = c.getArray("mots", new JSArray()); ArrayList<String> v = new ArrayList<>(); for (int k = 0; k < Math.min(100, m.length()); k++) v.add(m.optString(k)); if (!v.isEmpty()) i.putStringArrayListExtra(RecognizerIntent.EXTRA_BIASING_STRINGS, v); }
            r.startListening(i); c.resolve(o("surLeTelephone", ici));
        });
    }
    private void fermer() { if (r != null) { r.destroy(); r = null; } }
    @PluginMethod public void fin(PluginCall c) { getBridge().executeOnMainThread(() -> { if (r != null) r.stopListening(); c.resolve(); }); }
    @Override protected void handleOnDestroy() { fermer(); }
}
