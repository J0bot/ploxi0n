package ch.j0bot.ploxi0n;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.vision.barcode.BarcodeScanning;
import com.google.mlkit.vision.barcode.common.Barcode;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.label.ImageLabel;
import com.google.mlkit.vision.label.ImageLabeling;
import com.google.mlkit.vision.label.defaults.ImageLabelerOptions;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import java.util.concurrent.TimeUnit;

/*
 * ◎ PloxiOeil sur Android (2.1.0) : les yeux du scanner, le contrat de l'iPhone. regarder({ image }) → { classes: [{ n, s }], textes, codes }
 * ML Kit, modèles DANS l'app : l'image ne sort pas, et le service qui envoie des statistiques d'usage à Google est retiré du manifeste.
 */
@CapacitorPlugin(name = "PloxiOeil")
public class PloxiOeil extends Plugin {
    @PluginMethod
    public void regarder(PluginCall call) {
        String b64 = call.getString("image", ""); if (b64.isEmpty() || b64.length() > 12_000_000) { call.reject("regarder : une image"); return; }
        execute(() -> { Bitmap b; try { byte[] o = Base64.decode(b64, Base64.DEFAULT); b = BitmapFactory.decodeByteArray(o, 0, o.length); } catch (Exception e) { b = null; } if (b == null) call.reject("regarder : une image"); else call.resolve(voir(b, 8)); });
    }
    /** ce qu'on voit, ce qui est écrit, les codes ; delai : secondes pour chacun */
    static JSObject voir(Bitmap b, int delai) {
        JSArray classes = new JSArray(), textes = new JSArray(), codes = new JSArray(); InputImage im = InputImage.fromBitmap(b, 0);
        // chacun à part : si l'un échoue, les autres répondent quand même
        try { int k = 0; for (ImageLabel l : Tasks.await(ImageLabeling.getClient(ImageLabelerOptions.DEFAULT_OPTIONS).process(im), delai, TimeUnit.SECONDS)) if (k++ < 8) { JSObject c = new JSObject(); c.put("n", l.getText().toLowerCase()); c.put("s", (double) l.getConfidence()); classes.put(c); } } catch (Exception e) { /* */ }
        try { int k = 0; for (Text.TextBlock t : Tasks.await(TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS).process(im), delai, TimeUnit.SECONDS).getTextBlocks()) for (Text.Line l : t.getLines()) if (k++ < 60) textes.put(l.getText()); } catch (Exception e) { /* */ }
        try { for (Barcode c : Tasks.await(BarcodeScanning.getClient().process(im), delai, TimeUnit.SECONDS)) if (c.getRawValue() != null) codes.put(c.getRawValue()); } catch (Exception e) { /* */ }
        JSObject r = new JSObject(); r.put("classes", classes); r.put("textes", textes); r.put("codes", codes); return r;
    }
}
