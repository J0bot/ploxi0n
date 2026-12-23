// @bion papier — des feuilles scannées : le texte, le traduire, en faire un PDF, l'imprimer, le garder | api: creerPapier
// ▤ (2.2.0, RS-7 23.12 : « papier dans scanner »). Une feuille posée sous le téléphone : il la cadre, la redresse, lit ce qui est écrit. Tout se fait sur le téléphone.
import { plugion, imageDe } from '../natif/plugion.js';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** apercu({ chemin }) ouvre un fichier ; tsoin({ texte, photo }) le garde ; surChange() : redessiner */
export function creerPapier({ W = globalThis.window, apercu = null, tsoin = null, surChange = () => {}, langue = () => String((W.navigator && W.navigator.language) || 'fr').split('-')[0] }) {
  let pages = null, dit = '', traduit = '', images = [];
  const P = () => plugion('papier', W), texte = () => (pages || []).map((p) => p.texte).filter(Boolean).join('\n\n').trim(), b = (a, t, c = '') => '<button type="button" data-pa="' + a + '"' + (c ? ' class="' + c + '"' : '') + '>' + t + '</button>';
  async function prendre() {
    const r = await P().scanner({}); if (!r || r.annule || !(r.pages || []).length) return false; pages = r.pages; traduit = ''; dit = ''; images = []; surChange();
    for (const p of pages.slice(0, 6)) { try { images.push(await imageDe(p.chemin, { W, max: 700 })); } catch (e) { /* l'image ne se relit pas : le texte reste */ } } surChange(); return true;
  }
  function html() {
    if (!pages) return ''; const t = texte(), n = pages.length;
    return '<p class="px-sc-s">' + n + ' page' + (n > 1 ? 's' : '') + '</p>' + (images.length ? '<div class="px-pa-p">' + images.map((x, i) => '<img src="' + x + '" alt="page ' + (i + 1) + '">').join('') + '</div>' : '')
      + '<div class="px-sc-feuille">' + (traduit ? '<h4>traduit</h4><p class="px-pa-t">' + esc(traduit) + '</p><h4>l\'original</h4>' : '') + '<p class="px-pa-t">' + (t ? esc(t.slice(0, 6000)) : 'rien d\'écrit que je sache lire') + '</p></div>' + (dit ? '<p class="px-sous">' + esc(dit) + '</p>' : '')
      + '<div class="px-bd-l">' + (t ? b('copier', 'copier', 'p') + (plugion('langue', W) ? b('traduire', 'traduire') : '') : '') + b('pdf', 'en PDF') + b('imprimer', 'imprimer') + (tsoin ? b('garder', 'garder ce tsoin') : '') + '</div><div class="px-bd-l">' + b('encore', 'une autre feuille') + b('fermer', 'fermer') + '</div>';
  }
  async function agir(a) {
    dit = ''; try {
      if (a === 'encore') { await prendre(); return true; } if (a === 'fermer') { pages = null; surChange(); return true; }
      if (a === 'copier') { await W.jOSNatif.copier(traduit || texte()); dit = '✓ copié'; }
      else if (a === 'traduire') { dit = 'je traduis…'; surChange(); const L = plugion('langue', W), t = texte(), d = await L.detecter({ texte: t.slice(0, 2000) }), ici = langue(), vers = d.langue === ici ? (ici === 'en' ? 'fr' : 'en') : ici; const r = await L.traduire({ textes: t.split(/\n{2,}/).slice(0, 80), ...(d.langue ? { de: d.langue } : {}), vers }); traduit = (r.textes || []).join('\n\n'); dit = (d.langue || '?') + ' → ' + vers + ', sur le téléphone'; }
      else if (a === 'pdf') { const r = await P().pdf({ images: pages.map((p) => p.chemin) }); if (apercu) await apercu({ chemin: r.chemin }); dit = '✓ un PDF de ' + r.pages + ' page' + (r.pages > 1 ? 's' : ''); }
      else if (a === 'imprimer') { const r = await P().pdf({ images: pages.map((p) => p.chemin) }), i = await P().imprimer({ chemin: r.chemin, nom: 'ploxi0n' }); dit = i && i.imprime ? '✓ parti à l\'imprimante' : ''; }
      else if (a === 'garder' && tsoin) { await tsoin({ texte: (texte() || 'une feuille').slice(0, 1800), photo: images[0] || null }); dit = '⧗ gardé dans tes tsoins'; }
    } catch (e) { dit = '⚠ ' + String((e && e.message) || e); } surChange(); return true;
  }
  return { dispo: () => !!P(), prendre, html, agir, ouvert: () => !!pages, fermer: () => { pages = null; }, texte };
}
