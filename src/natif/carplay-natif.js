// 🚗 CARPLAY (0.99.31, RS-7 07.11 : « ploxion sur CarPlay »). Le pont : le modèle (src/bions/carplay.js) part au Swift (PloxiCarPlay, option
// de build PLOXI0N_CARPLAY), qui le dessine avec les gabarits d'Apple et le GARDE (une voiture qui démarre avant la page a déjà quelque
// chose à montrer). Un toucher revient ici (« choix » { id }) : un son des Ambiances se lance ou se coupe ; un pote ou un rendez-vous, le Swift
// ouvre lui-même Plans (pas besoin de la page). Toutes les 8 s quand CarPlay est branché (les distances bougent), sinon toutes les minutes ;
// rien ne part si rien n'a changé.
// ♫ (0.99.103, « CarPlay Audio App » accordé par Apple le 02.12) LA MUSIQUE HORS LIGNE : musique() rend la bibliothèque (musiqueCarPlay) ; elle part
// au Swift (P.musique) dès qu'elle change, branché ou pas (la voiture peut lancer l'app sans la page : le Swift la garde et la joue lui-même).
// Le Swift dit ce qu'il joue (« musique » { etat: joue | pause | arret, liste, i, titre }) → surMusique ; arreterMusique() quand la page rejoue.
import { surPromesse } from './plugin-sur.js';

export function creerCarPlay({ W = globalThis.window, plugin = null, modele = () => ({ onglets: [] }), agir = () => {}, musique = null, surMusique = () => {}, periode = 8000, repos = 60000 } = {}) {
  if (!plugin) return null;
  const P = surPromesse(plugin);
  let connecte = false, minuteur = 0, dernier = '', derniereMusique = '', etatMusique = { etat: 'arret' };
  const pousserModele = (force) => { let m; try { m = modele(); } catch (e) { return; } const s = JSON.stringify(m); if (!force && s === dernier) return; dernier = s; P.poser(m).catch(() => {}); };
  const pousserMusique = (force) => {
    if (typeof musique !== 'function') return;
    let m; try { m = musique(); } catch (e) { return; } if (!m) return;
    const s = JSON.stringify(m); if (!force && s === derniereMusique) return; derniereMusique = s;
    P.musique(m).catch(() => { derniereMusique = ''; });   /* un échec : on réessaiera au prochain tour */
  };
  const pousser = (force = false) => { pousserModele(force); pousserMusique(force); };
  const rythme = () => { W.clearInterval(minuteur); minuteur = W.setInterval(() => pousser(false), connecte ? periode : repos); };
  P.addListener('connexion', (e) => { connecte = !!(e && e.connecte); if (connecte) pousser(true); rythme(); });
  P.addListener('choix', (e) => { if (!e || !e.id) return; Promise.resolve().then(() => agir(String(e.id))).catch(() => {}).then(() => W.setTimeout(() => pousserModele(true), 300)); });
  P.addListener('musique', (e) => { etatMusique = { etat: 'arret', ...(e || {}) }; try { surMusique({ ...etatMusique }); } catch (er) { /* */ } });
  P.etat().then((r) => { connecte = !!(r && r.connecte); if (r && r.musique) etatMusique = { etat: 'arret', ...r.musique }; rythme(); }).catch(() => rythme());
  pousser(true);
  return { pousser, connecte: () => connecte, arreter: () => W.clearInterval(minuteur),
    /** ce que joue le lecteur natif (la voiture) */
    musique: () => ({ ...etatMusique }),
    /** la page rejoue elle-même : le lecteur natif s'arrête (le Swift ne touche à rien s'il ne tient pas la musique ; toujours appelé : un
        événement perdu pendant que la page dormait ne doit pas laisser deux musiques) */
    arreterMusique: () => { etatMusique = { etat: 'arret' }; return P.musiqueArreter().catch(() => {}); } };
}

/** les ambiances sans leur écran : montées une fois dans un hôte caché, puis pilotées (un son, tout couper) */
export function ambiancesSansEcran({ W = globalThis.window } = {}) {
  let inst = null;
  const monter = () => { if (inst) return inst; const A = W.jOSApps && W.jOSApps.ambiances; if (!A) return null; const h = W.document.createElement('div'); h.hidden = true; h.setAttribute('data-carplay', ''); W.document.body.appendChild(h); inst = A.mount(h); return inst; };
  return {
    basculer(k, volumes) { const i = monter(); if (!i || !i.regler) return false; i.regler(k, +volumes[k] > 0 ? 0 : 0.6); return true; },
    couper() { if (inst && inst.couper) inst.couper(); },
  };
}
