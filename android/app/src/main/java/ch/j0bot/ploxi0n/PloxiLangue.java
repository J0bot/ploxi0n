package ch.j0bot.ploxi0n;

import static ch.j0bot.ploxi0n.PloxiAppareil.o;

import com.getcapacitor.JSArray;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.common.model.DownloadConditions;
import com.google.mlkit.nl.languageid.IdentifiedLanguage;
import com.google.mlkit.nl.languageid.LanguageIdentification;
import com.google.mlkit.nl.translate.TranslateLanguage;
import com.google.mlkit.nl.translate.Translation;
import com.google.mlkit.nl.translate.Translator;
import com.google.mlkit.nl.translate.TranslatorOptions;
import java.util.concurrent.TimeUnit;

/* あ PloxiLangue sur Android (2.1.0) : ML Kit, sur le téléphone. La première fois qu'une langue sert, Android télécharge son modèle (~30 Mo) ; le texte, lui, ne sort jamais. */
@CapacitorPlugin(name = "PloxiLangue")
public class PloxiLangue extends Plugin {
    @PluginMethod public void capacites(PluginCall c) { c.resolve(o("detecter", true, "analyser", false, "traduire", true, "demander", "non")); }
    @PluginMethod public void analyser(PluginCall c) { c.reject("l'analyse des phrases est une fonction de l'iPhone", "SEULEMENT_IPHONE"); }
    @PluginMethod public void demander(PluginCall c) { c.reject("le modèle du téléphone est une fonction de l'iPhone (Apple Intelligence)", "SEULEMENT_IPHONE"); }
    @PluginMethod
    public void detecter(PluginCall c) {
        LanguageIdentification.getClient().identifyPossibleLanguages(c.getString("texte", "")).addOnSuccessListener((l) -> { JSArray h = new JSArray(); String p = ""; for (IdentifiedLanguage x : l) if (!"und".equals(x.getLanguageTag()) && h.length() < 3) { if (p.isEmpty()) p = x.getLanguageTag(); h.put(o("langue", x.getLanguageTag(), "sur", (double) x.getConfidence())); } c.resolve(o("langue", p, "hypotheses", h)); }).addOnFailureListener((e) -> c.reject("détecter : " + e.getMessage()));
    }
    @PluginMethod
    public void traduire(PluginCall c) {
        JSArray l = c.getArray("textes", new JSArray()); if (l.length() == 0 && !c.getString("texte", "").isEmpty()) l.put(c.getString("texte")); if (l.length() == 0) { c.reject("traduire : un texte"); return; }
        execute(() -> {
            try {
                String de = c.getString("de"), vers = TranslateLanguage.fromLanguageTag(c.getString("vers", "fr").split("-")[0]); if (de == null) de = Tasks.await(LanguageIdentification.getClient().identifyLanguage(l.optString(0)), 10, TimeUnit.SECONDS); de = TranslateLanguage.fromLanguageTag(de.split("-")[0]);
                if (de == null || vers == null) { c.reject("traduire : je ne connais pas cette langue"); return; }
                try (Translator t = Translation.getClient(new TranslatorOptions.Builder().setSourceLanguage(de).setTargetLanguage(vers).build())) {
                    Tasks.await(t.downloadModelIfNeeded(new DownloadConditions.Builder().build()), 180, TimeUnit.SECONDS); JSArray r = new JSArray(); for (int i = 0; i < Math.min(200, l.length()); i++) r.put(Tasks.await(t.translate(l.optString(i)), 30, TimeUnit.SECONDS)); c.resolve(o("textes", r));
                }
            } catch (Exception e) { c.reject("traduire : " + (e instanceof java.util.concurrent.TimeoutException ? "la langue n'a pas pu se télécharger" : e.getMessage())); }
        });
    }
}
