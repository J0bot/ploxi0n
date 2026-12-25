// @bion balade — marcher dehors avec un petit HUD : tes pas, le soleil à sa place dans le ciel, ta trace, tes tsoins, ta musique | api: creerBalade, ouvrirBalade
// ☼ (2.4.3, RS-7 25.12 : « quand on se balade, il y a un petit HUD avec genre le son, il y a tout […] et il faut que ça marche sur ploxi0n ») Une page seule, public/balade/index.html :
// aucun réseau, aucun lieu dedans. La position, les pas et les morceaux restent dans ce téléphone (localStorage, IndexedDB) ; la caméra montre, elle ne garde rien. Elle vit dans un cadre à elle,
// comme le puits : la croix la quitte pour de bon, la musique et la caméra s'arrêtent avec elle. Mode xeroction seulement (src/app/magasin.js : ni dans DANS_MAGASIN, ni son dossier).
export const ADRESSE_BALADE = 'balade/index.html';

export function ouvrirBalade({ W = globalThis.window, quitte = () => {}, vibrer = () => {} } = {}) {
  const D = W.document, p = D.createElement('div'); p.className = 'px-puits'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'la balade');
  const f = D.createElement('iframe'); f.title = 'la balade'; f.allow = 'accelerometer; gyroscope; magnetometer; geolocation; camera; autoplay; screen-wake-lock'; f.src = ADRESSE_BALADE;
  const b = D.createElement('button'); b.type = 'button'; b.setAttribute('data-balade-fermer', ''); b.setAttribute('aria-label', 'quitter la balade'); b.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M20 6L10 16L20 26"/></svg>';
  p.append(f, b); D.body.appendChild(p); let la = true;
  function fermer() { if (!la) return; la = false; W.removeEventListener('ploxi0n:courant', surCourant); f.src = 'about:blank'; p.remove(); quitte(); }   // changer d'adresse déclenche « pagehide » : la page garde sa trace, coupe le son et la caméra
  const depuis = W.ploxi0n && W.ploxi0n.routeur && W.ploxi0n.routeur.courant ? W.ploxi0n.routeur.courant() : null;
  function surCourant(e) { const id = e && e.detail; if (id && id !== 'la-balade' && id !== depuis) fermer(); }   // un autre ploxion s'ouvre : la balade se retire
  W.addEventListener('ploxi0n:courant', surCourant); b.addEventListener('click', () => { vibrer('selection'); fermer(); });
  return { fermer, iframe: f, get la() { return la; } };
}

/** quitter() : le routeur ferme le ploxion ; il se remonte à neuf la fois d'après */
export function creerBalade({ W = globalThis.window, quitter = () => {}, vibrer = () => {} }) {
  function monter(h) { h.innerHTML = '<div class="px-page"></div>'; let vivant = true; const o = ouvrirBalade({ W, vibrer, quitte: () => { if (vivant) W.setTimeout(quitter, 0); } }); return { unmount() { vivant = false; o.fermer(); } }; }
  const ploxion = { id: 'la-balade', nom: 'La balade', icone: '☼', interne: true, cat: 'corps', description: 'Dehors, avec un petit HUD : tes pas, le soleil à sa place, ta trace, tes tsoins et ta musique, sans réseau' };
  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps['la-balade'] = { manifest: { id: 'la-balade', name: 'La balade', icon: '☼' }, mount: (h) => monter(h) }; }
  return { monter, ploxion };
}
