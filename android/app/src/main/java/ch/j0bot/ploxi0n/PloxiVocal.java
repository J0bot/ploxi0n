package ch.j0bot.ploxi0n;

import android.Manifest;
import android.content.Intent;
import android.media.AudioFormat;
import android.media.MediaCodec;
import android.media.MediaExtractor;
import android.media.MediaFormat;
import android.media.MediaRecorder;
import android.os.Build;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.file.Files;
import java.util.ArrayList;

/*
 * 🎙 PloxiVocal sur Android (2.1.0), le contrat de l'iPhone :
 *   commencer() → { chemin }      arreter() → { chemin, duree, base64, type }      transcrire({ chemin, langue, vocabulaire }) → { texte, langue, surLeTelephone }
 * Transcrire un fichier demande Android 13 : le son est décodé ici (AAC → PCM 16 kHz) et donné au moteur du téléphone, sur l'appareil quand il le sait.
 */
@CapacitorPlugin(name = "PloxiVocal", permissions = @Permission(alias = "micro", strings = { Manifest.permission.RECORD_AUDIO }))
public class PloxiVocal extends Plugin {
    private MediaRecorder rec = null;
    private File fichier = null;
    private long debut = 0;

    @PluginMethod
    public void commencer(PluginCall call) { if (getPermissionState("micro") != PermissionState.GRANTED) requestPermissionForAlias("micro", call, "apresMicro"); else apresMicro(call); }

    @PermissionCallback
    private void apresMicro(PluginCall call) {
        if (getPermissionState("micro") != PermissionState.GRANTED) { call.reject("micro refusé : Réglages › Applications › ploxi0n › Micro"); return; }
        try {
            if (rec != null) { try { rec.release(); } catch (Exception e) { /* */ } }
            fichier = new File(getContext().getCacheDir(), "vocal-" + System.currentTimeMillis() / 1000 + ".m4a");
            rec = Build.VERSION.SDK_INT >= 31 ? new MediaRecorder(getContext()) : new MediaRecorder();
            rec.setAudioSource(MediaRecorder.AudioSource.MIC); rec.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4); rec.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);
            rec.setAudioSamplingRate(44100); rec.setAudioChannels(1); rec.setAudioEncodingBitRate(96000); rec.setOutputFile(fichier.getAbsolutePath());
            rec.prepare(); rec.start(); debut = System.currentTimeMillis();
            JSObject o = new JSObject(); o.put("chemin", fichier.getAbsolutePath()); call.resolve(o);
        } catch (Exception e) { rec = null; call.reject("enregistrement impossible : " + e.getMessage()); }
    }

    @PluginMethod
    public void arreter(PluginCall call) {
        if (rec == null) { call.reject("aucun enregistrement en cours"); return; }
        try { rec.stop(); } catch (RuntimeException e) { /* arrêté tout de suite : un fichier vide */ } rec.release(); rec = null;
        double duree = (System.currentTimeMillis() - debut) / 1000.0;
        execute(() -> { try { JSObject o = new JSObject(); o.put("chemin", fichier.getAbsolutePath()); o.put("duree", duree); o.put("base64", Base64.encodeToString(Files.readAllBytes(fichier.toPath()), Base64.NO_WRAP)); o.put("type", "audio/mp4"); call.resolve(o); } catch (Exception e) { call.reject("le vocal : " + e.getMessage()); } });
    }

    /** le son d'un fichier, en PCM 16 bits, mono, 16 kHz */
    static byte[] pcm16k(String chemin) throws Exception {
        MediaExtractor x = new MediaExtractor(); x.setDataSource(chemin); MediaFormat f = null;
        for (int i = 0; i < x.getTrackCount(); i++) { MediaFormat g = x.getTrackFormat(i); if (String.valueOf(g.getString(MediaFormat.KEY_MIME)).startsWith("audio/")) { f = g; x.selectTrack(i); break; } }
        if (f == null) throw new Exception("pas de son dans ce fichier");
        MediaCodec c = MediaCodec.createDecoderByType(f.getString(MediaFormat.KEY_MIME)); c.configure(f, null, null, 0); c.start();
        ByteArrayOutputStream s = new ByteArrayOutputStream(); MediaCodec.BufferInfo b = new MediaCodec.BufferInfo(); boolean lu = false, fini = false; int hz = f.getInteger(MediaFormat.KEY_SAMPLE_RATE), voies = f.getInteger(MediaFormat.KEY_CHANNEL_COUNT);
        while (!fini) {
            if (!lu) { int i = c.dequeueInputBuffer(10000); if (i >= 0) { ByteBuffer t = c.getInputBuffer(i); int n = t == null ? -1 : x.readSampleData(t, 0); if (n < 0) { c.queueInputBuffer(i, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM); lu = true; } else { c.queueInputBuffer(i, 0, n, x.getSampleTime(), 0); x.advance(); } } }
            int o = c.dequeueOutputBuffer(b, 10000);
            if (o == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) { hz = c.getOutputFormat().getInteger(MediaFormat.KEY_SAMPLE_RATE); voies = c.getOutputFormat().getInteger(MediaFormat.KEY_CHANNEL_COUNT); }
            else if (o >= 0) { ByteBuffer t = c.getOutputBuffer(o); if (t != null && b.size > 0) { byte[] k = new byte[b.size]; t.position(b.offset); t.get(k); s.write(k); } c.releaseOutputBuffer(o, false); fini = (b.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0; }
        }
        c.stop(); c.release(); x.release();
        java.nio.ShortBuffer e = ByteBuffer.wrap(s.toByteArray()).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer(); int n = e.remaining() / Math.max(1, voies), m = (int) ((long) n * 16000 / hz); ByteBuffer r = ByteBuffer.allocate(m * 2).order(ByteOrder.LITTLE_ENDIAN);
        for (int i = 0; i < m; i++) { double p = (double) i * hz / 16000; int a = (int) p; double v = 0; for (int k = 0; k < voies; k++) { double u = e.get(Math.min(n - 1, a) * voies + k), w = e.get(Math.min(n - 1, a + 1) * voies + k); v += u + (w - u) * (p - a); } r.putShort((short) (v / voies)); }
        return r.array();
    }

    @PluginMethod
    public void transcrire(PluginCall call) {
        String chemin = call.getString("chemin", ""), langue = call.getString("langue", "fr-FR"); JSArray mots = call.getArray("vocabulaire", new JSArray());
        if (chemin.isEmpty()) { call.reject("chemin manquant"); return; }
        if (Build.VERSION.SDK_INT < 33) { call.reject("transcrire un vocal demande Android 13 ; le son est gardé"); return; }
        if (!SpeechRecognizer.isRecognitionAvailable(getContext())) { call.reject("ce téléphone n'a pas de reconnaissance vocale"); return; }
        execute(() -> {
            final byte[] son; final ParcelFileDescriptor[] tuyau;
            try { son = pcm16k(chemin); tuyau = ParcelFileDescriptor.createPipe(); } catch (Exception e) { call.reject("transcription : " + e.getMessage()); return; }
            boolean ici = SpeechRecognizer.isOnDeviceRecognitionAvailable(getContext());
            getBridge().executeOnMainThread(() -> {
                SpeechRecognizer r = ici ? SpeechRecognizer.createOnDeviceSpeechRecognizer(getContext()) : SpeechRecognizer.createSpeechRecognizer(getContext()); boolean[] fini = { false }; StringBuilder texte = new StringBuilder();
                Runnable finir = () -> { if (fini[0]) return; fini[0] = true; r.destroy(); JSObject o = new JSObject(); o.put("texte", texte.toString().trim()); o.put("langue", langue); o.put("surLeTelephone", ici); call.resolve(o); };
                r.setRecognitionListener(new RecognitionListener() {
                    private void ajouter(Bundle b) { ArrayList<String> l = b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); if (l != null && !l.isEmpty()) texte.append(l.get(0)).append(' '); }
                    @Override public void onResults(Bundle b) { ajouter(b); finir.run(); }
                    @Override public void onSegmentResults(Bundle b) { ajouter(b); }
                    @Override public void onEndOfSegmentedSession() { finir.run(); }
                    @Override public void onError(int c) { if (fini[0]) return; if (texte.length() > 0) { finir.run(); return; } fini[0] = true; r.destroy(); call.reject(c == SpeechRecognizer.ERROR_NO_MATCH ? "transcription : je n'ai rien compris" : c == SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE || c == SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED ? "la langue " + langue + " n'est pas installée sur ce téléphone" : "transcription : erreur " + c); }
                    @Override public void onReadyForSpeech(Bundle b) {} @Override public void onBeginningOfSpeech() {} @Override public void onRmsChanged(float v) {} @Override public void onBufferReceived(byte[] b) {} @Override public void onEndOfSpeech() {} @Override public void onPartialResults(Bundle b) {} @Override public void onEvent(int t, Bundle b) {}
                });
                Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH); i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM); i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, langue);
                i.putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE, tuyau[0]); i.putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_CHANNEL_COUNT, 1); i.putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_ENCODING, AudioFormat.ENCODING_PCM_16BIT); i.putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_SAMPLING_RATE, 16000); i.putExtra(RecognizerIntent.EXTRA_SEGMENTED_SESSION, RecognizerIntent.EXTRA_AUDIO_SOURCE);
                ArrayList<String> v = new ArrayList<>(); for (int k = 0; k < Math.min(100, mots.length()); k++) v.add(mots.optString(k)); if (!v.isEmpty()) i.putStringArrayListExtra(RecognizerIntent.EXTRA_BIASING_STRINGS, v);
                r.startListening(i);
            });
            try (FileOutputStream w = new ParcelFileDescriptor.AutoCloseOutputStream(tuyau[1])) { w.write(son); } catch (Exception e) { /* le moteur a fermé le tuyau : il a fini, ou l'erreur est dite par lui */ }
        });
    }
}
