// @bion cube-musique — le cubion de la musique : un cube en chrome, son écran vert, trois boutons, et une face par usage | api: creerCubeMusique, ouvrirCubeMusique, adresseCube
// (2.4.5) « il faut que ça affiche dessus » : plus de panneau, tout est sur le cube.
// ◈ (2.4.4, RS-7 25.12 : « j'ai envie de l'ouvrir sur ploxi0n, l'application ») Le même que dans le seption, fabriqué par RS-B en une page seule (public/cube/index.html, une trentaine de Ko).
// Le lien : ploxi0n://px/le-cube?album=travelers. Aucune musique n'est dans l'app : toucher un titre demande son extrait officiel à Apple (30 s) ; sa durée ouvre le lecteur officiel de Bandcamp,
// chez l'auteur, en entier ; et tes propres morceaux se choisissent dans tes fichiers, sans quitter le téléphone. Mode xeroction seulement (src/app/magasin.js).
export const ADRESSE_CUBE = 'cube/index.html';
/** le lien reçu par l'app (?album=…) → l'adresse de la page ; rien d'autre n'y passe */
export function adresseCube(lien = '') { let a = ''; try { a = new URLSearchParams(String(lien).replace(/^[^?]*\?/, '')).get('album') || ''; } catch (e) { /* illisible */ } return ADRESSE_CUBE + (/^[a-z0-9-]{1,40}$/i.test(a) ? '?album=' + a : ''); }

export function ouvrirCubeMusique({ W = globalThis.window, lien = '', quitte = () => {}, vibrer = () => {} } = {}) {
  const D = W.document, p = D.createElement('div'); p.className = 'px-puits'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'le cube musique');
  const f = D.createElement('iframe'); f.title = 'le cube musique'; f.allow = 'autoplay'; f.src = adresseCube(lien);
  const b = D.createElement('button'); b.type = 'button'; b.setAttribute('data-cube-fermer', ''); b.setAttribute('aria-label', 'quitter le cube'); b.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M20 6L10 16L20 26"/></svg>';
  p.append(f, b); D.body.appendChild(p); let la = true;
  function fermer() {
    if (!la) return; la = false; W.removeEventListener('ploxi0n:courant', surCourant);
    try { for (const c of f.contentWindow.document.querySelectorAll('canvas')) { let g = null; try { g = c.getContext('webgl2'); } catch (e) { /* une toile 2D */ } const x = g && g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); c.width = c.height = 1; } } catch (e) { /* pas encore chargée */ }   // iOS garde un contexte graphique longtemps après son cadre
    f.src = 'about:blank'; p.remove(); quitte();
  }
  const depuis = W.ploxi0n && W.ploxi0n.routeur && W.ploxi0n.routeur.courant ? W.ploxi0n.routeur.courant() : null;
  function surCourant(e) { const id = e && e.detail; if (id && id !== 'le-cube' && id !== depuis) fermer(); }   // un autre ploxion s'ouvre : le cube se retire
  W.addEventListener('ploxi0n:courant', surCourant); b.addEventListener('click', () => { vibrer('selection'); fermer(); });
  return { fermer, iframe: f, get la() { return la; } };
}

/** quitter() : le routeur ferme le ploxion ; il se remonte à neuf la fois d'après */
export function creerCubeMusique({ W = globalThis.window, quitter = () => {}, vibrer = () => {} }) {
  function monter(h, o = {}) { h.innerHTML = '<div class="px-page"></div>'; let vivant = true; const c = ouvrirCubeMusique({ W, vibrer, lien: (o && (o.lien || (o.params && o.params.lien))) || '', quitte: () => { if (vivant) W.setTimeout(quitter, 0); } }); return { unmount() { vivant = false; c.fermer(); } }; }
  const ploxion = { id: 'le-cube', nom: 'Le cube musique', icone: '◈', interne: true, cat: 'musique', description: 'Un cube en chrome qui se commande par ses faces : le lecteur, la liste, les réglages, et par où le son sort' };
  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps['le-cube'] = { manifest: { id: 'le-cube', name: 'Le cube musique', icon: '◈' }, mount: (h, o) => monter(h, o) }; }
  return { monter, ploxion };
}
