// @bion rosa — tout le système Rosa au même endroit : où elle en est sur ton PC, et ses écrans | api: creerRosa, ouEnEst, ECRANS_ROSA
// ◈ (2.0.6, RS-7 22.12 : « il faut aussi inclure […] tout le système rosa »). Composé, pas rebâti : ses écrans sont les ploxions Rust de l'app
// (src/bions/natifs-rust.js, les mêmes que sur le PC) ; son état vient du PC par le lien du bion (ploxi-bion:…, ton réseau, sa clé), jamais du labo.
// Ici on REGARDE et on ouvre : ce qui la fait bouger reste dans ses écrans (avec leur STOP).
import { glyphe } from '../app/glyphes.js';
import { lienEnregistre } from '../bions/iphone-bion.js';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ECRANS_ROSA = [
  { id: 'xer-rosa', nom: 'son xer', quoi: 'elle, en direct : ses sens, son fil, ses ploxions', g: 'xer' },
  { id: 'tsoins-rosa', nom: 'ses tsoins', quoi: 'ce qu\'elle a vécu, jour par jour', g: 'tsoin' },
  { id: 'rosa-os', nom: 'l\'autre ordinateur', quoi: 'elle pilote un ordinateur avec son cube', g: 'cubion' },
  { id: 'robots', nom: 'ses robots', quoi: 'le bras, le farmion, le spiderbot, et STOP', g: 'xerbot' },
  { id: 'tsoin-engine', nom: 'son bilan', quoi: 'ce qu\'elle porte, ce qu\'elle rate, et ton Qwen', g: 'tsoin', tsoins: true },
  { id: 'rs-b', nom: 'sa xéroction', quoi: 'bion-1 au repos, vu par elle', g: 'ploxion' },
  { id: 'rosa-sim', nom: 'sa simulation', quoi: 'la chambre où elle s\'exerce', g: 'spherion' },
  { id: 'mains', nom: 'ses mains', quoi: 'ce qu\'elle voit de tes mains', g: 'haptique' },
  { id: 'atelier-3d', nom: 'l\'atelier 3D', quoi: 'ce qu\'elle modèle', g: 'boite' },
];
const ilYA = (s) => (s < 90 ? Math.round(s) + ' s' : s < 5400 ? Math.round(s / 60) + ' min' : s < 129600 ? Math.round(s / 3600) + ' h' : Math.round(s / 86400) + ' j');
/** la liste des fichiers du PC (GET /tsoins?tout=1) → { on, dit } : son fichier « direct » écrit il y a moins de 15 s, elle travaille */
export function ouEnEst(liste) {
  const l = (Array.isArray(liste) ? liste : []).filter((t) => t && /^rosa\/porter-[a-z]+\.json$/.test(String(t.chemin)) && Number.isFinite(+t.age_s)); if (!l.length) return { on: false, dit: 'ton PC répond, elle n\'a encore rien porté' };
  const direct = l.find((t) => t.chemin === 'rosa/porter-direct.json'), age = Math.min(...l.map((t) => Math.max(0, +t.age_s))); return direct && +direct.age_s < 15 ? { on: true, dit: 'elle travaille, en ce moment' } : { on: false, dit: 'au repos depuis ' + ilYA(age) };
}

/** requete({ methode, url, entetes, delai, essais }) ; ouvrirNatif({ id, tsoins }) ; relier() : scanner le QR du PC ; ouvrir(id) : un ploxion */
export function creerRosa({ W = globalThis.window, requete, ouvrirNatif = () => {}, relier = () => {}, ouvrir = () => {}, vibrer = () => {} }) {
  const D = W && W.document;
  async function lire() {
    const lien = lienEnregistre(W); if (!lien) return { on: false, relie: false, dit: 'relie ton PC pour voir où elle en est' };
    try { const r = await requete({ methode: 'GET', url: lien.url + '/tsoins?tout=1', entetes: { 'X-Xion-Cle': lien.cle }, delai: 3000, essais: 1 }); if (r.status === 403) return { on: false, relie: false, dit: 'ton PC refuse la clé : rescanne son QR' }; if (r.status !== 200 || !r.json) throw new Error('muet'); return { relie: true, ...ouEnEst(r.json.tsoins) }; }
    catch (e) { return { on: false, relie: true, dit: 'ton PC ne répond pas : allumé, sur le même réseau ?' }; }
  }
  function monter(h) {
    let vivant = true, etat = { on: false, relie: !!lienEnregistre(W), dit: '…' }, enVol = false; const visible = () => !D.hidden && h.isConnected && h.getClientRects().length > 0;
    h.innerHTML = '<div class="px-page px-bd"><div data-ro-etat></div><div class="px-ro">' + ECRANS_ROSA.map((e) => '<button type="button" data-ro="' + e.id + '">' + glyphe(e.g) + '<span><b>' + esc(e.nom) + '</b><small>' + esc(e.quoi) + '</small></span></button>').join('') + '<button type="button" data-ro="bion-1">' + glyphe('bion') + '<span><b>bion-1</b><small>son cube, en direct dans ta main</small></span></button></div><p class="px-sous">Ici tu regardes. Son xer se remplira tout seul quand le lien vers son moteur sera ouvert sur le PC.</p></div>';
    const tete = h.querySelector('[data-ro-etat]');
    const peindre = () => { tete.innerHTML = '<p class="px-bd-t"><i class="' + (etat.on ? 'on' : etat.relie ? 'la' : '') + '"></i><b>Rosa</b><small>' + esc(etat.dit) + '</small></p>' + (etat.relie ? '' : '<div class="px-bd-l"><button type="button" data-ro="relier">relier mon PC</button></div>'); };
    const battre = async () => { if (enVol || !vivant || !visible()) return; enVol = true; const e = await lire(); enVol = false; if (vivant) { etat = e; peindre(); } };
    const agir = (ev) => { const b = ev.target.closest('[data-ro]'); if (!b) return; const id = b.getAttribute('data-ro'); vibrer('selection'); if (id === 'relier') relier(); else if (id === 'bion-1') ouvrir('bion-1'); else { const e = ECRANS_ROSA.find((x) => x.id === id); if (e) ouvrirNatif({ id: e.id, tsoins: !!e.tsoins }); } };
    h.addEventListener('click', agir); const t = W.setInterval(battre, 5000); peindre(); const pret = battre(); return { pret, unmount() { vivant = false; W.clearInterval(t); h.removeEventListener('click', agir); } };
  }
  const ploxion = { id: 'rosa', nom: 'Rosa', icone: '◈', interne: true, cat: 'maison', description: 'Le système Rosa : où elle en est sur ton PC, ses robots, l\'autre ordinateur, son bilan, bion-1' };
  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps.rosa = { manifest: { id: 'rosa', name: 'Rosa', icon: '◈' }, mount: (h) => monter(h) }; }
  return { monter, lire, ploxion };
}
