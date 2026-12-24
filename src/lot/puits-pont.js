// @bion puits-pont — le puits branché au téléphone : ses portes ouvrent les vrais écrans, un instant gardé devient un tsoin, bion-1 en main le dirige | api: creerPontPuits, porteDe, ECRANS_PUITS
// ⇄ (2.4.1, RS-7 24.12 : « extrapole au maximum ») La page du puits est à RS-B et ne change pas : le pont lit ce qu'elle montre déjà (HUD, CONCEPTS) et parle son bus (PUITS.dire, PUITS.ecouter).
//   - une porte : la chose que tes lunettes racontent existe pour de vrai dans l'app → « ouvrir ». Le puits dort dessous et t'attend au même endroit ;
//   - un instant gardé dans le puits (la face tsoin) → un tsoin de ton journal ;
//   - bion-1 : sa pose part au puits par l'événement « bion » ; la page le comprend dès que RS-B l'écoute (P.ecouter(`bion`,recu)). Sinon le pont lâche bion-1 et n'insiste pas.
// Rien ne sort du téléphone : tout se passe entre la page de l'app et son cadre.

/** les écrans en Rust que le puits montre (px-<nom>) et que l'app a : le même nom dans public/natifs, ou un autre (RENOMMES). Vérifiés un par un le 24.12 : un nom que la page en Rust ne connaît
 * pas y ouvre l'akinator médical, donc pas de porte pour ceux qui n'existent que sur l'ordinateur (clé xb, ordion, voix, les ondes radio, la pièce…). */
const RENOMMES = { 'akinator-medical': 'akinatormed', brochages: 'pinout', fractal: 'fractal-fractal', jeux: 'manette', 'montage-cublion': 'montage-bion-2', revoir: 'rejeu', serpent: 'snake' };
export const ECRANS_PUITS = new Map([...('arbre atelier-3d bion-64 bion-16 cahier carte-bion cubion cublion epsylaeu essence lumieres machine-a-tsoins mains manuel montage-bion-1 murion ondes papiers pcb portage portion '
  + 'presentation protagoniste rice robots tsoin-engine vecteur vrai-bion').split(' ').map((x) => [x, x]), ...Object.entries(RENOMMES)]);
/** ceux que l'app a sous un autre nom */
const DANS_L_APP = { tsoins: 'journal-tsoins' };

/** une chose du puits → { quoi: 'app' | 'rust', id } ; null si elle n'existe que là-bas */
export function porteDe(id, catalogue = []) {
  id = String(id || ''); if (!id || id === 'le-puits') return null; const la = (x) => catalogue.some((p) => p && p.id === x), nu = id.replace(/^px-/, ''), sien = DANS_L_APP[nu] || nu;
  if (la(id)) return { quoi: 'app', id }; if (nu !== id) return ECRANS_PUITS.has(nu) ? { quoi: 'rust', id: ECRANS_PUITS.get(nu) } : la(sien) ? { quoi: 'app', id: sien } : null; return null;
}

/** cadre : l'iframe du puits ; boite : ce qui la porte ; ouvrir(id), ouvrirRust(id) → { iframe } ; tsoin({ texte }) ; bion.ecouter (src/natif/bion-direct.js) → fin() */
export function creerPontPuits({ W = globalThis.window, cadre, boite, catalogue = () => [], ouvrir = () => {}, ouvrirRust = null, tsoin = null, bion = null, vibrer = () => {}, periode = 350, reste = 4000, choisie = 12000 }) {   // la porte tient encore ce temps-là après que le regard est parti (un bouton ne s'en va pas sous le pouce) ; plus longtemps si tu l'as prise dans le carnet
  const D = W.document, porte = D.createElement('button'); porte.type = 'button'; porte.className = 'px-puits-porte'; porte.hidden = true; boite.append(porte);
  let P = null, w = null, noms = null, la = null, dessus = null, fini = false, lacher = null, n = 0, muets = 0, finT = 0, carnet = false; const oublis = [];
  const dedans = (f) => { try { return f(); } catch (e) { return undefined; } };

  /** la page dort ou se réveille comme quand l'app passe derrière : plus une image, plus un son, et rien à reconstruire */
  function dormir(oui) { dedans(() => { const d = w.document; if (oui) Object.defineProperty(d, 'hidden', { configurable: true, get: () => true }); else delete d.hidden; d.dispatchEvent(new w.Event('visibilitychange')); }); }

  function brancher() {
    w = cadre.contentWindow; P = dedans(() => w.PUITS && w.PUITS.pret && w.HUD && w.CONCEPTS ? w.PUITS : null) || null; if (!P) return;
    noms = new Map(); for (const c of w.CONCEPTS) if (!noms.has(c.nom) || /^px-/.test(c.id)) noms.set(c.nom, c.id);
    oublis.push(P.ecouter('aller', (x, i) => { const p = x && !(i && i.loin) ? passage(x.id) : null; if (p) montrer(p, (w.CONCEPTS.find((c) => c.id === x.id) || { nom: p.id }).nom, choisie, true); }));   // une ligne du carnet
    if (tsoin) oublis.push(P.ecouter('tsoin-garde', (x, i) => { if (i && i.loin) return; const ou = dedans(() => { const m = P.modes.etat().actif; return m || P.niveaux.etat().nom; }); Promise.resolve(tsoin({ texte: 'Dans le puits' + (ou ? ' : ' + ou : ''), ploxion: 'le-puits' })).catch(() => {}); }));
    if (bion) lacher = bion.ecouter({ main: tenir, perdu: () => dedans(() => P.dire('bion', { la: false }, true)) });
  }
  /** la pose de bion-1, telle que le puits la lit ; l'heure est celle de sa page */
  function tenir(b) {
    if (fini || !P || dessus) return; dedans(() => P.dire('bion', { la: true, n: ++n, t: w.performance.timeOrigin + w.performance.now(), nom: b.nom, q: b.q, gyro: b.gyro, cap: b.cap, faces: b.faces, ...(b.tape ? { tape: b.tape } : {}), par: 'ploxi0n' }, true));
    const pris = dedans(() => P.corps.bion.la); if (pris) muets = 0; else if (++muets > 20 && lacher) { lacher(); lacher = null; }   // cette page ne l'écoute pas encore : on rend le Wi-Fi à bion-1
  }

  const passage = (id) => { const p = porteDe(id, catalogue()); return p && !(p.quoi === 'rust' && !ouvrirRust) ? p : null; };
  function montrer(p, nom, tient = 0, duCarnet = false) { finT = Date.now() + tient; carnet = duCarnet; if ((p && p.id) === (la && la.id)) return; la = p; porte.hidden = !p; if (p) porte.textContent = 'ouvrir ' + nom; }
  function tour() {
    if (fini || D.hidden) return; if (!P) return brancher();
    if (dessus) { if (dessus.isConnected) return; dessus = null; dormir(false); }
    const nom = dedans(() => w.HUD.etat().cible), p = nom ? passage(noms.get(nom)) : null, t = Date.now(); if (p && !(carnet && t < finT)) montrer(p, nom, reste); else if (la && t >= finT) montrer(null);
  }
  porte.addEventListener('click', () => { const p = la; if (!p) return; vibrer('selection'); if (p.quoi === 'app') { ouvrir(p.id); return; } Promise.resolve(ouvrirRust(p.id)).then((o) => { if (!o || !o.iframe || fini) return; dessus = o.iframe; dormir(true); }).catch(() => {}); });
  const m = W.setInterval(tour, periode);
  return { fin() { if (fini) return; fini = true; W.clearInterval(m); if (lacher) lacher(); lacher = null; for (const f of oublis) dedans(f); porte.remove(); }, get porte() { return la; }, get dort() { return !!dessus; } };
}
