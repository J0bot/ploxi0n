package ch.j0bot.ploxi0n;

import static ch.j0bot.ploxi0n.PloxiAppareil.o;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.pdf.PdfDocument;
import android.net.Uri;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintDocumentInfo;
import android.print.PrintManager;
import android.util.Base64;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.activity.result.ActivityResult;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import com.getcapacitor.JSArray;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.documentscanner.GmsDocumentScannerOptions;
import com.google.mlkit.vision.documentscanner.GmsDocumentScanning;
import com.google.mlkit.vision.documentscanner.GmsDocumentScanningResult;
import com.google.mlkit.vision.segmentation.subject.SubjectSegmentation;
import com.google.mlkit.vision.segmentation.subject.SubjectSegmenterOptions;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

/* ▤ PloxiDocument sur Android (2.1.0) : le contrat de l'iPhone (scanner du papier, PDF, imprimer, détourer). Le scanner et le détourage passent par les services Google Play. */
@CapacitorPlugin(name = "PloxiDocument")
public class PloxiDocument extends Plugin {
    private ActivityResultLauncher<IntentSenderRequest> lanceur; private PluginCall attente = null; private WebView impression = null;
    private File fichier(String ext) { File d = new File(getContext().getCacheDir(), "documents"); d.mkdirs(); return new File(d, UUID.randomUUID() + "." + ext); }

    @Override
    public void load() { lanceur = bridge.registerForActivityResult(new ActivityResultContracts.StartIntentSenderForResult(), this::scanne); }

    @PluginMethod
    public void scanner(PluginCall c) {
        if (attente != null) attente.reject("scanner : un autre a commencé"); attente = c;
        GmsDocumentScanning.getClient(new GmsDocumentScannerOptions.Builder().setGalleryImportAllowed(true).setResultFormats(GmsDocumentScannerOptions.RESULT_FORMAT_JPEG).setScannerMode(GmsDocumentScannerOptions.SCANNER_MODE_FULL).build()).getStartScanIntent(getActivity())
            .addOnSuccessListener((s) -> lanceur.launch(new IntentSenderRequest.Builder(s).build())).addOnFailureListener((e) -> { attente = null; c.reject("scanner : " + e.getMessage()); });
    }
    private void scanne(ActivityResult r) {
        PluginCall c = attente; attente = null; if (c == null) return; GmsDocumentScanningResult d = GmsDocumentScanningResult.fromActivityResultIntent(r.getData());
        if (r.getResultCode() != Activity.RESULT_OK || d == null || d.getPages() == null) { c.resolve(o("pages", new JSArray(), "annule", true)); return; }
        execute(() -> {
            JSArray l = new JSArray();
            for (GmsDocumentScanningResult.Page p : d.getPages()) try {
                File f = fichier("jpg"); try (InputStream s = getContext().getContentResolver().openInputStream(p.getImageUri()); OutputStream w = new FileOutputStream(f)) { byte[] k = new byte[1 << 16]; int n; while ((n = s.read(k)) > 0) w.write(k, 0, n); }
                String t = ""; try { t = Tasks.await(TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS).process(InputImage.fromFilePath(getContext(), Uri.fromFile(f))), 15, TimeUnit.SECONDS).getText(); } catch (Exception e) { /* sans texte */ }
                BitmapFactory.Options z = new BitmapFactory.Options(); z.inJustDecodeBounds = true; BitmapFactory.decodeFile(f.getPath(), z); l.put(o("chemin", f.getAbsolutePath(), "l", z.outWidth, "h", z.outHeight, "texte", t));
            } catch (Exception e) { /* une page illisible */ }
            c.resolve(o("pages", l));
        });
    }

    private static Bitmap image(String s) { if (s == null) return null; if (s.startsWith("/")) return BitmapFactory.decodeFile(s); byte[] b = Base64.decode(s.substring(s.indexOf(',') + 1), Base64.DEFAULT); return BitmapFactory.decodeByteArray(b, 0, b.length); }

    @PluginMethod
    public void pdf(PluginCall c) {
        execute(() -> {
            JSArray l = c.getArray("images", new JSArray()); PdfDocument d = new PdfDocument(); int n = 0;
            try {
                for (int i = 0; i < Math.min(200, l.length()); i++) { Bitmap b = image(l.optString(i)); if (b == null) continue; PdfDocument.Page p = d.startPage(new PdfDocument.PageInfo.Builder(b.getWidth(), b.getHeight(), ++n).create()); p.getCanvas().drawBitmap(b, 0, 0, null); d.finishPage(p); b.recycle(); }
                if (n == 0) { c.reject("pdf : des images"); return; } File f = fichier("pdf"); try (FileOutputStream w = new FileOutputStream(f)) { d.writeTo(w); } c.resolve(o("chemin", f.getAbsolutePath(), "pages", n));
            } catch (Exception | OutOfMemoryError e) { c.reject("pdf : " + e.getMessage()); } finally { d.close(); }
        });
    }

    @PluginMethod
    public void imprimer(PluginCall c) {
        String chemin = c.getString("chemin"), html = c.getString("html"), nom = c.getString("nom", "ploxi0n");
        getBridge().executeOnMainThread(() -> {
            PrintManager m = getActivity().getSystemService(PrintManager.class); PrintAttributes a = new PrintAttributes.Builder().build();
            if (chemin != null) m.print(nom, new PrintDocumentAdapter() {
                @Override public void onLayout(PrintAttributes x, PrintAttributes y, CancellationSignal s, LayoutResultCallback r, Bundle b) { r.onLayoutFinished(new PrintDocumentInfo.Builder(nom).setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).build(), true); }
                @Override public void onWrite(PageRange[] p, ParcelFileDescriptor f, CancellationSignal s, WriteResultCallback r) { try (InputStream e = new FileInputStream(chemin); OutputStream w = new FileOutputStream(f.getFileDescriptor())) { byte[] k = new byte[1 << 16]; int n; while ((n = e.read(k)) > 0) w.write(k, 0, n); r.onWriteFinished(new PageRange[] { PageRange.ALL_PAGES }); } catch (Exception e) { r.onWriteFailed(e.getMessage()); } }
            }, a);
            else if (html != null) { impression = new WebView(getActivity()); impression.setWebViewClient(new WebViewClient() { @Override public void onPageFinished(WebView v, String u) { m.print(nom, v.createPrintDocumentAdapter(nom), a); impression = null; } }); impression.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null); }
            else m.print(nom, getBridge().getWebView().createPrintDocumentAdapter(nom), a);
            c.resolve(o("imprime", true));
        });
    }

    /** garder({ chemin | image, video }) : une image ou un film, dans la galerie du téléphone */
    @PluginMethod
    public void garder(PluginCall c) {
        execute(() -> {
            String chemin = c.getString("chemin"), b64 = c.getString("image"); if (chemin == null && b64 == null) { c.reject("garder : une image ou un film"); return; } boolean film = chemin != null && Boolean.TRUE.equals(c.getBoolean("video", chemin.matches("(?i).*\\.(mp4|mov|webm)$")));
            android.content.ContentValues v = new android.content.ContentValues(); v.put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, "ploxi0n-" + System.currentTimeMillis()); v.put(android.provider.MediaStore.MediaColumns.MIME_TYPE, film ? "video/mp4" : b64 != null && !b64.contains("image/jpeg") || chemin != null && chemin.endsWith(".png") ? "image/png" : "image/jpeg"); if (android.os.Build.VERSION.SDK_INT >= 29) v.put(android.provider.MediaStore.MediaColumns.RELATIVE_PATH, (film ? "Movies" : "Pictures") + "/ploxi0n");
            android.content.ContentResolver r = getContext().getContentResolver(); Uri u = null;
            try {
                u = r.insert(film ? android.provider.MediaStore.Video.Media.EXTERNAL_CONTENT_URI : android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v); if (u == null) throw new Exception("la galerie a refusé");
                try (InputStream s = chemin != null ? new FileInputStream(chemin) : new java.io.ByteArrayInputStream(Base64.decode(b64.substring(b64.indexOf(',') + 1), Base64.DEFAULT)); OutputStream w = r.openOutputStream(u)) { byte[] k = new byte[1 << 16]; int n; while ((n = s.read(k)) > 0) w.write(k, 0, n); } c.resolve();
            } catch (Exception e) { if (u != null) r.delete(u, null, null); c.reject("garder : " + e.getMessage()); }
        });
    }

    @PluginMethod
    public void detourer(PluginCall c) {
        execute(() -> {
            try {
                Bitmap b = image(c.getString("image")); if (b == null) { c.reject("détourer : une image"); return; }
                Bitmap s = Tasks.await(SubjectSegmentation.getClient(new SubjectSegmenterOptions.Builder().enableForegroundBitmap().build()).process(InputImage.fromBitmap(b, 0)), 60, TimeUnit.SECONDS).getForegroundBitmap(); if (s == null) { c.reject("je ne vois pas de sujet"); return; }
                ByteArrayOutputStream w = new ByteArrayOutputStream(); s.compress(Bitmap.CompressFormat.PNG, 100, w); c.resolve(o("base64", Base64.encodeToString(w.toByteArray(), Base64.NO_WRAP), "l", s.getWidth(), "h", s.getHeight()));
            } catch (Exception | OutOfMemoryError e) { c.reject("détourer : " + e.getMessage()); }
        });
    }
}
