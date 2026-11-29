// @bion xerPortion — l'accueil du xerion en xer de portion : le donut de jOSBande3D (le bion du labo), tes ploxions dessus | api: famillesPortion, glyphesPortion, monterPortion
// ◆ (méga tsoin du xer, RS-7 via RS-1 le 29.11 : docs/MEGA-TSOIN-XER.md) « le donut est le xer de portion : les apps sur l'anneau, les koins de
// chaque app sur le tube, se balader dans les kions ». Pour le xerion, simple : sur le grand anneau, les familles (le quotidien d'abord, puis tes
// catégories, sept au plus) ; sur le tube, les ploxions de la famille ; un « + » dans chaque anneau (il ouvre le marketplace). Tout boucle, comme
// Pac-Man. Les cases sont celles du labo (contours emboîtés en étages, coins vifs, rien de rempli) ; dedans, l'objet 3D du ploxion quand il en a un
// (public/icons/3d), sinon son glyphe en traits fins. Le bion est porté par l'app (src/app/bande3d, hors ligne) et chargé seulement ici.
import { categorieDe } from './xerkion-icone.js';

// les familles portent SES glyphes (ceux de jOSBande3D.G : wormion, portion, koins, ion, sablier, trion, losange, x, page)
const FAMILLES = {
  social: ['social', 'koins'], cartes: ['cartes', 'x'], son: ['son', 'wormion'], media: ['média', 'losange'], notes: ['notes', 'page'], savoir: ['savoir', 'page'],
  creer: ['créer', 'trion'], jeux: ['jeux', 'ion'], systeme: ['système', 'sablier'], outils: ['outils', 'sablier'], espace: ['espace', 'wormion'],
  maison: ['maison', 'portion'], meta: ['xerboxion', 'ion'], blocs: ['bions', 'trion'], ploxi0n: ['ploxi0n', 'losange'], autres: ['autres', 'ion'],
};

/** les onglets du donut : [{ id, n, g, koins: [{ id, n, g }] }] ; devant = le quotidien (dans son ordre), puis les familles des autres */
export function famillesPortion(devant, tous, { categorie = categorieDe, max = 7 } = {}) {
  const pris = new Set(devant.map(p => p.id)), parCat = new Map();
  for (const p of tous) { if (pris.has(p.id)) continue; const c = FAMILLES[categorie(p)] ? categorie(p) : 'autres'; if (!parCat.has(c)) parCat.set(c, []); parCat.get(c).push(p); }
  let cats = [...parCat.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  const place = max - (devant.length ? 1 : 0);
  if (cats.length > place) {   // le xerion reste simple : les petites familles vont dans « autres »
    const garde = cats.filter(c => c[0] !== 'autres').slice(0, place - 1), reste = cats.filter(c => !garde.includes(c)).flatMap(c => c[1]);
    cats = [...garde, ['autres', reste]];
  }
  const nom = (p) => String(p.nom || p.id);
  const koins = (l) => l.map(p => ({ id: p.id, n: nom(p), g: 'px:' + p.id }));
  const f = devant.length ? [{ id: 'quotidien', n: 'quotidien', g: 'portion', koins: koins(devant) }] : [];
  for (const [c, l] of cats) f.push({ id: c, n: FAMILLES[c][0], g: FAMILLES[c][1], koins: koins(l.sort((a, b) => nom(a).localeCompare(nom(b), 'fr'))) });
  return f;
}

/** le dessin de chaque ploxion dans sa case (un fragment SVG de 24 × 24, ajouté à jOSBande3D.G sous « px:<id> ») */
export function glyphesPortion(apps, { id3D = () => null, glyphe = () => '', version = '' } = {}) {
  const G = {};
  for (const p of apps) {
    const i3 = id3D(p);
    if (i3) { G['px:' + p.id] = '<image href="/icons/3d/' + i3 + '.webp' + (version ? '?v=' + version : '') + '" x="-3" y="-3" width="30" height="30" preserveAspectRatio="xMidYMid meet"/>'; continue; }
    const m = /^<svg[^>]*>([\s\S]*)<\/svg>$/.exec(String(glyphe(p) || '').trim());
    // le glyphe du ploxion (100 × 100) ramené à la case ; ses points pleins restent des traits (rien de rempli)
    G['px:' + p.id] = '<g transform="scale(.24)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">' + (m ? m[1] : '') + '</g>';
  }
  return G;
}

/** monte le donut dans hote ; → { detruire } ou null (sans le bion) ; nomEl reçoit « famille · ploxion » de la case de devant */
export async function monterPortion({ W, hote, onglets, glyphes = {}, ouvrir, plus, nomEl = null, charger = () => import('./bande3d/jOSBande3D.js') }) {
  if (!hote || !onglets || !onglets.length) return null;
  let B = W.jOSBande3D;
  if (!B) { try { await charger(); } catch (e) { return null; } B = W.jOSBande3D; }
  if (!B || !B.monter || !hote.isConnected) return null;
  Object.assign(B.G, glyphes);
  const m = B.monter(hote, { forme: 'donut', onglets, actif: onglets[0].id, case: 62, choisir: (f, id) => { if (id && ouvrir) ouvrir(id); }, plus: () => { if (plus) plus(); } });
  let obs = null, raf = 0;
  if (nomEl && W.MutationObserver) {
    const dire = () => { raf = 0; const on = hote.querySelector('.b3__c.on'); if (on) nomEl.textContent = on.getAttribute('aria-label') === 'ajouter' ? '＋ un ploxion' : on.getAttribute('aria-label') || ''; };
    obs = new W.MutationObserver(() => { if (!raf) raf = W.requestAnimationFrame(dire); });
    obs.observe(hote, { subtree: true, attributes: true, attributeFilter: ['class'] });
    dire();
  }
  return { detruire() { if (obs) obs.disconnect(); if (m && m.detruire) m.detruire(); } };
}
