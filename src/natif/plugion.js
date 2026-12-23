// @bion plugion — se servir d'un plugion depuis un ploxion : là ou pas là, dicter dans un champ, lire une image du téléphone, écouter un clavier MIDI | api: plugion, dicterDans, imageDe, brancherMidi
// ◈ (2.2.0, RS-7 23.12 : « branche tout »). plugion('agenda') → ses gestes, ou null si ce téléphone (ou la version App Store) ne l'a pas : le ploxion ne montre alors rien de plus.
// plugion('sons', W, 'sons') : seulement si CE geste marche ici (nommer les sons : l'iPhone).
export const plugion = (id, W = globalThis.window, geste = '') => { const n = W && W.jOSNatif; return n && typeof n.peut === 'function' && n.peut(id, geste) ? n[id] : null; };

/** 〰 la dictée dans un champ, mot après mot, sans ouvrir de clavier ; champ() → l'élément (il peut être redessiné) ; surEtat(on). null si le téléphone ne sait pas */
export function dicterDans(champ, { W = globalThis.window, surEtat = () => {}, mots = [] } = {}) {
  const S = plugion('sons', W); if (!S) return null; let on = false, off = null, avant = '';
  const finir = () => { if (off) off(); off = null; if (on) { on = false; surEtat(false); } };
  let parti = false;
  return { enCours: () => on, fin: () => (on ? S.fin() : Promise.resolve()), quitter: () => { parti = true; return on ? S.fin() : Promise.resolve(); },   // quitter : même si la permission arrive après
    async basculer() {
      if (on) { await S.fin(); return; }
      const c0 = champ(); avant = c0 ? c0.value.replace(/\s+$/, '') : '';
      off = S.sur('texte', (e) => { const c = champ(); if (c && e && e.texte) { c.value = (avant ? avant + ' ' : '') + e.texte; c.dispatchEvent(new W.Event('input', { bubbles: true })); } if (e && e.fini) finir(); });
      try { await S.dicter({ langue: (W.navigator && W.navigator.language) || 'fr-FR', mots }); if (parti) { S.fin().catch(() => {}); finir(); return; } on = true; surEtat(true); } catch (er) { finir(); throw er; }
    } };
}

/** d'où vient l'image : une adresse déjà lisible (data:, capacitor://, https:), un fichier du téléphone, ou du base64 nu */
export const adresseImage = (x, W = globalThis.window) => (/^\/9j\//.test(x) ? 'data:image/jpeg;base64,' + x : /^\/|^file:/.test(x) ? (W.Capacitor && W.Capacitor.convertFileSrc ? W.Capacitor.convertFileSrc(x) : x) : /^[a-z][a-z0-9+.-]*:/i.test(x) ? x : 'data:image/png;base64,' + x);
/** une image du téléphone (un chemin, une adresse, ou du base64) → une adresse « data: », ramenée à max pixels de côté */
export async function imageDe(x, { W = globalThis.window, max = 1400, type = 'image/jpeg', qualite = 0.82 } = {}) {
  const i = new W.Image(); i.src = adresseImage(x, W); await (i.decode ? i.decode() : new Promise((ok, ko) => { i.onload = ok; i.onerror = ko; }));
  const k = Math.min(1, max / Math.max(i.naturalWidth || 1, i.naturalHeight || 1)), c = W.document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k));
  const g = c.getContext('2d'); if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL(type, qualite);
}

/** ♪ un message MIDI → { note, force } (force 0 : la touche est relâchée), ou null */
export function noteMidi(octets) { const [s, n, v] = octets || [], t = s & 0xf0; return (t === 0x90 || t === 0x80) && n >= 0 && n < 128 ? { note: n, force: t === 0x90 ? (v || 0) / 127 : 0 } : null; }
/** écouter tous les instruments branchés (câble ou Bluetooth) : surNote({ note, force }), surEtat([noms]) ; envoyer(note, force) aux instruments ; → { envoyer, sorties, arreter } ou null */
export function brancherMidi({ W = globalThis.window, surNote = () => {}, surEtat = () => {} } = {}) {
  const M = plugion('midi', W); if (!M) return null; let vivant = true, sorties = 0;
  const voir = async () => { try { const a = await M.appareils(); if (!vivant) return; sorties = (a.sorties || []).length; if ((a.entrees || []).length) await M.ecouter(); if (vivant) surEtat([...new Set([...(a.entrees || []), ...(a.sorties || [])].map((x) => x.nom))]); } catch (e) { /* pas de MIDI ici */ } };
  const offs = [M.sur('note', (e) => { const n = noteMidi(e && e.octets); if (n && vivant) surNote(n); }), M.sur('appareils', voir)]; voir();
  return { envoyer: (note, force) => { if (sorties) M.envoyer({ octets: [force > 0 ? 0x90 : 0x80, note & 127, Math.round(Math.min(1, force) * 127)] }).catch(() => {}); }, sorties: () => sorties, relier: () => M.bluetooth(), arreter() { vivant = false; for (const f of offs) f(); M.arreter().catch(() => {}); } };
}
