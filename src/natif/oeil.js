// @bion oeil — les yeux du scanner : une image → ce qu'on y voit, ce qui y est écrit, les codes, et son empreinte ; rien ne sort du téléphone | api: creerOeil, enBase64
// ◎ (2.0.8) Deux paires d'yeux, le même résultat { classes: [{ n, s }], textes, codes, v } :
//   l'iPhone      PloxiOeil (AppDelegate.swift) : Vision d'Apple, déjà dans iOS ; il lit aussi le texte et les codes-barres
//   partout       public/oeil/ : deux petits réseaux en WebAssembly (classer 1000 choses, l'empreinte d'une image), chargés à la première ouverture
// L'empreinte vient toujours du WebAssembly : ce que tu apprends sur un téléphone vaut sur l'autre.
export const enBase64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const COTE = 480;
export function creerOeil({ W = globalThis.window, plugin = null, base = 'oeil/', charger = null }) {
  const D = W.document; let V = null, classeur = null, empreinte = null, enVol = null, codeurs, natif = !!plugin, rates = 0; const url = (f) => new URL(base + f, W.document.baseURI).href;
  async function ouvrir() {
    if (classeur && empreinte) return; if (enVol) return enVol;
    enVol = (async () => { V = await (charger ? charger() : import(/* @vite-ignore */ url('vision_bundle.js'))); const f = { wasmLoaderPath: url('vision_wasm_internal.js'), wasmBinaryPath: url('vision_wasm_internal.wasm') }, o = (m) => ({ modelAssetPath: url(m), delegate: 'CPU' }); empreinte = await V.ImageEmbedder.createFromOptions(f, { baseOptions: o('empreinte.tflite'), quantize: true }); classeur = await V.ImageClassifier.createFromOptions(f, { baseOptions: o('classer.tflite'), maxResults: 5 }); })();
    try { await enVol; } finally { enVol = null; }
  }
  /** le carré du milieu (part : 1 = tout, 0.6 = de plus près) ; source : <video>, <img> ou <canvas> */
  function carre(source, part = 1, cote = COTE) { const l = source.videoWidth || source.naturalWidth || source.width, h = source.videoHeight || source.naturalHeight || source.height, c = Math.min(l, h) * part, k = D.createElement('canvas'); k.width = k.height = cote; k.getContext('2d').drawImage(source, (l - c) / 2, (h - c) / 2, c, c, 0, 0, cote, cote); return k; }
  const lireClasses = (k) => { const r = classeur.classify(k); return ((r.classifications[0] || {}).categories || []).map((c) => ({ n: String(c.categoryName || c.displayName || ''), s: +c.score || 0 })); };
  async function codes(k) { if (codeurs === undefined) { try { codeurs = W.BarcodeDetector ? new W.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'qr_code'] }) : null; } catch (e) { try { codeurs = new W.BarcodeDetector(); } catch (e2) { codeurs = null; } } } if (!codeurs) return []; try { return (await codeurs.detect(k)).map((c) => String(c.rawValue || '')).filter(Boolean); } catch (e) { return []; } }
  return {
    /** à chaque fois qu'on rouvre l'œil, celui d'Apple a une nouvelle chance */
    ouvrir: () => { natif = !!plugin; rates = 0; return ouvrir(); }, sorte: () => (natif ? 'iphone' : 'wasm'),
    /** un regard : tout le carré et de plus près ; ce que les deux voient compte double de ce qu'un seul voit */
    async regarder(source) {
      const k = carre(source), pres = carre(source, 0.62), out = { classes: [], textes: [], codes: [], v: '' };
      if (natif) { try { const r = await plugin.regarder({ image: carre(source, 1, 1080).toDataURL('image/jpeg', 0.85).split(',')[1] }); if (!r || !Array.isArray(r.classes)) throw new Error('muet'); out.classes = (r.classes || []).map((c) => ({ n: String(c.n), s: +c.s })); out.textes = (r.textes || []).map(String); out.codes = (r.codes || []).map(String); rates = 0; } catch (e) { if (++rates >= 3) natif = false; } }
      await ouvrir(); /* l'œil d'Apple absent, ou qui n'a rien vu : l'autre regarde */ if (!natif || !out.classes.length) { const m = new Map(); for (const l of [lireClasses(k), lireClasses(pres)]) for (const c of l) m.set(c.n, (m.get(c.n) || 0) + c.s / 2); out.classes = [...m].map(([n, s]) => ({ n, s })).sort((a, b) => b.s - a.s).slice(0, 6); if (!out.codes.length) out.codes = await codes(carre(source, 1, 720)); }
      const e = (empreinte.embed(k).embeddings || [])[0] || {}; if (e.quantizedEmbedding) out.v = enBase64(new Uint8Array(e.quantizedEmbedding)); return out;
    },
    fermer() { for (const x of [classeur, empreinte]) { try { if (x) x.close(); } catch (e) { /* */ } } classeur = empreinte = null; },
  };
}
