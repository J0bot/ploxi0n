// @bion cataploxion — les sept ploxions Rust de la Cataploxion (24.12), rangés sur une page | api: creerCataploxion, ECRANS_CATAPLOXION
// ✺ (2.4.0, RS-7 24.12, devant les captures : « tu peux send sur ploxi0n ») Comme la page Rosa : rien de rebâti, chaque bouton ouvre son écran dans le wasm de l'app
// (src/bions/natifs-rust.js). Mode xeroction seulement : ni la page, ni le wasm ne partent dans la version App Store (src/app/magasin.js, DANS_MAGASIN et HORS_DOSSIER).
import { glyphe } from '../app/glyphes.js';

export const ECRANS_CATAPLOXION = [
  { id: 'cataploxion', nom: 'la cataploxion', quoi: 'une idée, et tous les RS la tirent dans leur direction', g: 'ion' },
  { id: 'calendrier-machine', nom: 'le calendrier de l\'ordinateur', quoi: 'ses builds, sa RAM, ses creux : il prévoit, il ne lance rien', g: 'tsoin' },
  { id: 'ecoutes', nom: 'écoutes', quoi: 'un son : combien de fois, quand, où', g: 'musique' },
  { id: 'hoodie', nom: 'l\'atelier du hoodie', quoi: 'poser des Pi dans un habit : courant, chaleur, lavage', g: 'cape' },
  { id: 'spiderax', nom: 'le spiderax', quoi: 'quatre câbles au plafond pour ranger, simulés', g: 'hypercube' },
  { id: 'vigie', nom: 'la vigie', quoi: 'coller un journal, voir ce qui ressemble à une intrusion', g: 'verrou' },
  { id: 'xerax-cape', nom: 'le Xerax vers la cape', quoi: 'un signal d\'exemple devient des lumières', g: 'vague' },
];

/** ouvrirNatif({ id }) : l'écran, par-dessus l'app */
export function creerCataploxion({ W = globalThis.window, ouvrirNatif = () => {}, vibrer = () => {} }) {
  function monter(h) {
    h.innerHTML = '<div class="px-page px-bd"><div class="px-ro">' + ECRANS_CATAPLOXION.map((e) => '<button type="button" data-cata="' + e.id + '">' + glyphe(e.g) + '<span><b>' + e.nom + '</b><small>' + e.quoi + '</small></span></button>').join('') + '</div></div>';
    const agir = (ev) => { const b = ev.target.closest('[data-cata]'); if (!b) return; vibrer('selection'); ouvrirNatif({ id: b.getAttribute('data-cata') }); };
    h.addEventListener('click', agir);
    return { unmount() { h.removeEventListener('click', agir); } };
  }
  const ploxion = { id: 'cataploxion', nom: 'La Cataploxion', icone: '✺', interne: true, cat: 'maison', description: 'Sept ploxions en Rust : tous les RS sur une idée, le calendrier de l\'ordinateur, écoutes, le hoodie, le spiderax, la vigie, le Xerax vers la cape' };
  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps.cataploxion = { manifest: { id: 'cataploxion', name: 'La Cataploxion', icon: '✺' }, mount: (h) => monter(h) }; }
  return { monter, ploxion };
}
