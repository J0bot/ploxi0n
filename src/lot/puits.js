// @bion puits — le monde 3D du 24.12 : un puits fait de bions de 16, du logo à l'epsylaeu, et ses modes (le seption, le vaisseau, Pourriture-4) | api: creerPuits, ouvrirPuits
// ▣ (2.4.0, RS-7 24.12 : « Go build pour ploxi0n dès cette version ») Une page seule, public/puits/index.html, fabriquée par RS-B : un fichier, aucun réseau, aucun lien. Elle vit dans un
// cadre à elle, par-dessus l'app ; elle baisse sa finesse toute seule, et se tait quand l'app passe derrière. La croix la quitte pour de bon : les contextes graphiques sont rendus, le
// cadre s'en va, plus rien ne dessine. Mode xeroction seulement : ni la page ni son dossier ne partent dans la version App Store (src/app/magasin.js, DANS_MAGASIN et HORS_DOSSIER).
import { creerPontPuits } from './puits-pont.js';
export const ADRESSE_PUITS = 'puits/index.html';

/** la page, plein écran, entre l'encoche et la barre du bas ; quitte() : une fois, quand elle est partie */
export function ouvrirPuits({ W = globalThis.window, adresse = ADRESSE_PUITS, quitte = () => {}, vibrer = () => {}, pont = null } = {}) {   // pont : (2.4.1) ce qui branche le puits au téléphone, ou rien
  const D = W.document, p = D.createElement('div'); p.className = 'px-puits'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'le puits');
  const f = D.createElement('iframe'); f.title = 'le puits'; if (pont) { try { for (const k of ['puits.gestes', 'puits-pouce']) W.localStorage.setItem(k, '1'); } catch (e) { /* */ } } f.src = adresse;   // ses leçons de gestes ne valent plus : on s'y déplace au wormion et au portion
  const b = D.createElement('button'); b.type = 'button'; b.setAttribute('data-puits-fermer', ''); b.setAttribute('aria-label', 'quitter le puits'); b.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M20 6L10 16L20 26"/></svg>';
  p.append(f, b); D.body.appendChild(p); let la = true; const lien = pont ? creerPontPuits({ W, cadre: f, boite: p, vibrer, ...pont }) : null;
  function fermer() {
    if (!la) return; la = false; if (lien) lien.fin(); W.removeEventListener('ploxi0n:courant', surCourant);
    // iOS garde un contexte graphique longtemps après son cadre : on le rend tout de suite. FERME : la page ne se relance pas
    try { const w = f.contentWindow; w.FERME = true; for (const c of w.document.querySelectorAll('canvas')) { let g = null; try { g = c.getContext('webgl2'); } catch (e) { /* une toile 2D */ } const x = g && g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); c.width = c.height = 1; } } catch (e) { /* pas encore chargée */ }
    f.src = 'about:blank'; p.remove(); quitte();
  }
  const depuis = W.ploxi0n && W.ploxi0n.routeur && W.ploxi0n.routeur.courant ? W.ploxi0n.routeur.courant() : null;
  function surCourant(e) { const id = e && e.detail; if (id && id !== 'le-puits' && id !== depuis) fermer(); }   // un autre ploxion s'ouvre (un lien, un widget) : le puits se retire
  W.addEventListener('ploxi0n:courant', surCourant); b.addEventListener('click', () => { vibrer('selection'); fermer(); });
  return { fermer, iframe: f, get la() { return la; } };
}

/** quitter() : le routeur ferme le ploxion ; il se remonte à neuf la fois d'après */
export function creerPuits({ W = globalThis.window, quitter = () => {}, vibrer = () => {}, pont = null }) {
  function monter(h) { h.innerHTML = '<div class="px-page"></div>'; const o = ouvrirPuits({ W, vibrer, pont, quitte: () => { if (vivant) W.setTimeout(quitter, 0); } }); let vivant = true; return { unmount() { vivant = false; o.fermer(); } }; }
  const ploxion = { id: 'le-puits', nom: 'Le puits', icone: '▣', interne: true, cat: 'jeu', description: 'Un monde fait de cubes de 16 mm : marche au pouce, touche, entre dedans, et passe les portes, le seption, le vaisseau, Pourriture-4' };
  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps['le-puits'] = { manifest: { id: 'le-puits', name: 'Le puits', icon: '▣' }, mount: (h) => monter(h) }; }
  return { monter, ploxion };
}
