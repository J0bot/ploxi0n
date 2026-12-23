package ch.j0bot.ploxi0n;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.util.Log;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import com.getcapacitor.JSObject;
import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.nl.languageid.LanguageIdentification;
import java.util.concurrent.TimeUnit;
import org.junit.Test;
import org.junit.runner.RunWith;

/* ◎ あ (2.1.0) ML Kit sans écran et sans réseau, et sans son service de statistiques (retiré du manifeste) : lire un texte, un code, reconnaître une langue */
@RunWith(AndroidJUnit4.class)
public class OeilTest {
    @Test public void leTexte() throws Exception {
        Bitmap b = Bitmap.createBitmap(800, 300, Bitmap.Config.ARGB_8888); Canvas k = new Canvas(b); k.drawColor(0xFFFFFFFF); Paint p = new Paint(); p.setTextSize(110); p.setColor(0xFF000000); k.drawText("PLOXION 42", 60, 180, p);
        JSObject r = PloxiOeil.voir(b, 100); Log.i("PLUGIONS", "l'œil → " + r); assertTrue(r.toString(), r.getJSONArray("textes").toString().contains("42"));
    }
    @Test public void leCode() throws Exception {
        com.google.zxing.common.BitMatrix m = new com.google.zxing.qrcode.QRCodeWriter().encode("bion-1", com.google.zxing.BarcodeFormat.QR_CODE, 400, 400); Bitmap b = Bitmap.createBitmap(400, 400, Bitmap.Config.ARGB_8888); for (int i = 0; i < 160000; i++) b.setPixel(i % 400, i / 400, m.get(i % 400, i / 400) ? 0xFF000000 : 0xFFFFFFFF);
        JSObject r = PloxiOeil.voir(b, 100); Log.i("PLUGIONS", "le code → " + r); assertEquals("[\"bion-1\"]", r.getJSONArray("codes").toString());
    }
    @Test public void laLangue() throws Exception { String l = Tasks.await(LanguageIdentification.getClient().identifyLanguage("Demain, on construit une map où chaque endroit a sa musique."), 100, TimeUnit.SECONDS); Log.i("PLUGIONS", "la langue → " + l); assertEquals("fr", l); }
}
