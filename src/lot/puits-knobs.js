// @bion puits-knobs — le puits à deux mains : le wormion à gauche (tourner : changer d'échelle), le portion à droite (glisser : se déplacer), et rien d'autre | api: creerKnobsPuits
// ○▣ (2.4.2, RS-7 25.12 : « c'est surtout la navigation, on devrait pouvoir juste utiliser le portion et le wormion ») La grammaire est celle de l'écran couché (src/lot/mode-bion.js) et de
// son dessin (docs/KOINS.md : « le bas est partagé en deux : à gauche le wormion, à droite le portion »), avec le grain du banc trackpad et le dessin des cases des koins.
//   ○ wormion   tourner : un cran, un monde (du logo à l'epsylaeu) ; toucher : revenir
//   ▣ portion   glisser : avancer, reculer, tourner ; toucher : entrer dans ce qu'on a choisi, ou l'ouvrir
//   le monde    toucher une chose la choisit (son nom vient entre les deux) ; glisser dessus fait comme le portion ; toucher le nom : où aller
// La page du puits reste celle de RS-B : on lui parle par ce qu'elle expose (PUITS.niveaux, PUITS.corps, une manette de jeu), et son propre habillage se tait (la fiche doublait presque le coût d'une image).
import { glyphe } from '../app/glyphes.js';
import { ecartAngle } from '../app/pads.js';

export const CRAN = Math.PI / 3;   // un sixième de tour, un monde
export const FINESSE = 1.5;        // points par point d'écran : au-delà, le téléphone chauffe pour rien
const LIEUX = { xerboxion: 'le logo', bion16: 'le bion de 16', bion64: 'le bion de 64', cubion: 'le cubion', machine: 'la machine à tsoins', labo: 'la pièce', fabrique: 'l\'atelier', ville: 'le xion', terre: 'la Terre', soleil: 'le Soleil', galaxie: 'la galaxie', epsylaeu: 'l\'epsylaeu', seption: 'le seption', vaisseau: 'le vaisseau', 'pourriture-4': 'Pourriture-4' };
export const nomDuLieu = (n) => LIEUX[n] || String(n || '');
/** ce qu'un monde dit de lui, sans répéter son nom */
const duMonde = (s) => { const d = String(s.dit || ''), n = nomDuLieu(s.nom); return d.startsWith(n + ', ') ? d.slice(n.length + 2) : d; };
/** le pouce sur le portion → une vitesse : rien au milieu, tout au bord (-1…1 sur chaque axe) */
export function pousse(dx, dy, rayon = 62) { const d = Math.hypot(dx, dy); if (d < 7) return [0, 0]; const k = Math.min(1, (d - 7) / (rayon - 7)) / d; return [dx * k, dy * k]; }

/** cadre : l'iframe du puits ; boite : ce qui la porte ; choisi(objet) : ce qu'on vient de toucher, ou null ; ouvrirPorte() → true si l'app l'a ouvert */
export function creerKnobsPuits({ W = globalThis.window, cadre, boite, choisi = () => {}, ouvrirPorte = () => false, vibrer = () => {} }) {
  const D = W.document, verre = D.createElement('div'), bas = D.createElement('div'); verre.className = 'px-puits-verre'; bas.className = 'px-puits-bas';
  const case_ = (g, dit) => '<div class="px-koin-pad px-koin-pad-' + g + '" data-pk="' + g + '" data-dir="" role="slider" tabindex="0" aria-label="' + dit + '"><span class="px-pad-g">' + glyphe(g) + '</span>' + (g === 'wormion' ? '<i data-pk-cran></i>' : '') + '<i data-pad-onde></i></div>';
  bas.innerHTML = '<button type="button" data-pk-ou aria-haspopup="menu"><b></b><small></small></button>' + case_('wormion', 'le wormion : tourne pour changer d\'échelle, touche pour revenir') + case_('portion', 'le portion : glisse pour te déplacer, touche pour entrer');
  boite.classList.add('px-puits-knobs'); boite.append(verre, bas);
  const ou = bas.querySelector('[data-pk-ou]'), nom = ou.firstChild, sous = ou.lastChild, elW = bas.querySelector('[data-pk="wormion"]'), elP = bas.querySelector('[data-pk="portion"]');
  let w = null, P = null, raf = 0, avant = 0, fini = false, tour = null, manche = null, vise = null, objet = null, dit = '', menu = null, essaye = false; const touches = new Set(), manette = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })) };
  const dedans = (f, d) => { try { return f(); } catch (e) { return d; } };
  const mode = () => dedans(() => P.modes.etat().actif, null), auxNiveaux = () => dedans(() => P.camera.pilote === 'niveaux', false);
  const station = () => dedans(() => { const n = P.niveaux.etat(), i = P.niveaux.stations.findIndex((s) => s.nom === n.nom); return i < 0 ? 4 : i; }, 4);

  /** la page est prête : son habillage se tait, sa finesse se règle, la manette se branche */
  function brancher(fenetre, puits) {
    w = fenetre; P = puits;
    dedans(() => { const s = w.document.createElement('style'); s.textContent = '#doigt,#pouce{display:none!important}'; w.document.head.append(s); });
    dedans(() => { if (w.HUD.etat().lun > 0) w.HUD.lunettes(false); for (const c of w.HUD.toiles()) c.style.display = 'none'; const h = P.modules.find((m) => m.nom === 'hud'); if (h) h.eteint = true; });
    dedans(() => Object.defineProperty(w, 'devicePixelRatio', { configurable: true, get: () => Math.min(FINESSE, W.devicePixelRatio || 1) }));
    dedans(() => { Object.defineProperty(w.navigator, 'getGamepads', { configurable: true, value: () => [manette] }); w.dispatchEvent(new w.Event('gamepadconnected')); });
    peindre();
  }

  // ---- ce qu'on lit entre les deux ----
  function peindre() {
    if (!P) { nom.textContent = 'le puits'; sous.textContent = 'il s\'ouvre…'; return; }
    const m = mode(), s = P.niveaux.stations[station()] || {}, chez = !m && !objet && P.dedans ? (dedans(() => P.objets(), []) || []).find((o) => o.id === P.dedans) : null, n = objet ? objet.nom : chez ? chez.nom : nomDuLieu(m || s.nom), d = objet ? 'touche le portion pour entrer' : essaye ? (m || chez ? 'touche le wormion pour revenir' : duMonde(s)) : 'tourne le wormion · glisse le portion';
    if (n + d === dit) return; dit = n + d; nom.textContent = n; sous.textContent = d;
  }
  const onde = (el) => { const o = el.querySelector('[data-pad-onde]'); o.classList.remove('px-onde'); void o.offsetWidth; o.classList.add('px-onde'); };
  const lacherObjet = () => { if (!objet) return; objet = null; dedans(() => P.choisir(null)); choisi(null); };

  // ---- ○ le wormion ----
  function cran(sens) {
    essaye = true; lacherObjet(); const n = P.niveaux.stations.length;
    if (mode()) { dedans(() => { const c = w.document.getElementById('v'); c.dispatchEvent(new w.WheelEvent('wheel', { deltaY: -sens * 120, bubbles: true, cancelable: true })); }); }
    else { if (dedans(() => P.camera.pilote === 'bouger', false)) dedans(() => P.corps.auBord()); vise = (((vise == null ? station() : vise) - sens) % n + n) % n; dedans(() => P.niveaux.aller(vise, 0.7)); }
    vibrer('fx-cran'); onde(elW); dit = ''; peindreVise();
  }
  function peindreVise() { if (vise == null || mode()) return peindre(); const s = P.niveaux.stations[vise]; nom.textContent = nomDuLieu(s.nom); sous.textContent = duMonde(s); dit = ''; }
  function revenir() { essaye = true; if (objet) { lacherObjet(); peindre(); return; } vise = null; vibrer('selection'); dedans(() => { if (P.dedans) P.sortir(); else if (mode()) P.modes.fermer(); else if (P.camera.pilote === 'bouger') P.corps.auBord(); else P.niveaux.aller(4, 0.9); }); peindre(); }
  elW.addEventListener('pointerdown', (e) => { if (!P || tour) return; e.preventDefault(); dedans(() => elW.setPointerCapture(e.pointerId)); const r = elW.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; tour = { id: e.pointerId, cx, cy, a: Math.atan2(e.clientY - cy, e.clientX - cx), cumul: 0, crans: 0, x: e.clientX, y: e.clientY, t: e.timeStamp, bouge: 0 }; elW.classList.add('px-pad-actif'); });
  elW.addEventListener('pointermove', (e) => {
    if (!tour || e.pointerId !== tour.id) return; tour.bouge = Math.max(tour.bouge, Math.hypot(e.clientX - tour.x, e.clientY - tour.y)); const a = Math.atan2(e.clientY - tour.cy, e.clientX - tour.cx); if (Math.hypot(e.clientX - tour.cx, e.clientY - tour.cy) < 14) { tour.a = a; return; }   // au centre exact, un angle ne veut rien dire
    tour.cumul += ecartAngle(tour.a, a); tour.a = a; elW.style.setProperty('--rot', Math.round(tour.cumul * 180 / Math.PI) + 'deg'); const n = Math.trunc(tour.cumul / CRAN); while (tour.crans < n) { tour.crans++; cran(1); } while (tour.crans > n) { tour.crans--; cran(-1); }
  });
  const finTour = (e) => { if (!tour || e.pointerId !== tour.id) return; const g = tour; tour = null; elW.classList.remove('px-pad-actif'); elW.style.removeProperty('--rot'); if (e.type === 'pointerup' && g.bouge < 10) revenir(); W.setTimeout(() => { if (!tour) vise = null; }, 1400); };
  elW.addEventListener('pointerup', finTour); elW.addEventListener('pointercancel', finTour);

  // ---- ▣ le portion ----
  const TOUCHES = { KeyW: 'w', KeyS: 's' }, frapper = (code, bas_) => { if (touches.has(code) === bas_) return; if (bas_) touches.add(code); else touches.delete(code); dedans(() => { const e = new w.KeyboardEvent(bas_ ? 'keydown' : 'keyup', { code, key: TOUCHES[code], bubbles: true, cancelable: true }); e.hud = true; w.document.body.dispatchEvent(e); }); };
  let glisse = null;   // dans un mode, regarder = tirer sur l'image
  const tirer = (quoi, x, y) => dedans(() => { const c = w.document.getElementById('v'), r = c.getBoundingClientRect(); c.dispatchEvent(new w.PointerEvent(quoi, { clientX: r.left + x, clientY: r.top + y, pointerId: 88, pointerType: 'mouse', isPrimary: true, bubbles: true, cancelable: true, buttons: quoi === 'pointerup' ? 0 : 1, button: quoi === 'pointermove' ? -1 : 0 })); });
  function arreter() { manette.axes = [0, 0, 0, 0]; for (const c of [...touches]) frapper(c, false); if (glisse) { tirer('pointerup', glisse.x, glisse.y); glisse = null; } }
  function pas(t) {
    raf = 0; if (fini || !manche || !P) { arreter(); return; } const dt = Math.min(0.05, (t - avant) / 1000 || 0.016); avant = t; const [x, y] = pousse(manche.x - manche.x0, manche.y - manche.y0);
    if (mode()) { manette.axes = [0, 0, 0, 0]; frapper('KeyW', y < -0.3); frapper('KeyS', y > 0.3); if (Math.abs(x) > 0.05) { const L = P.largeur / 2, H = P.hauteur / 2; if (!glisse) { glisse = { x: L, y: H }; tirer('pointerdown', L, H); } glisse.x -= x * dt * 420; if (Math.abs(glisse.x - L) > L * 0.8) { tirer('pointerup', glisse.x, H); glisse = null; } else tirer('pointermove', glisse.x, H); } }
    else if (auxNiveaux()) { manette.axes = [0, 0, 0, 0]; dedans(() => P.niveaux.bouger({ tourne: x * 0.9, penche: -y * 0.8 }, dt)); }
    else manette.axes = [0, y, x * 0.8, 0];
    raf = W.requestAnimationFrame(pas);
  }
  /** ce qu'on a voulu toucher : ce qui est sous le doigt, sinon la chose la plus proche à moins d'un bout de doigt */
  function sousLeDoigt(x, y, large = 34) {
    const bon = (o) => o && o.nom && o.visable !== false && o.id !== 'main' && o.nature !== 'etage', o = dedans(() => P.viser(x, y), null), l = dedans(() => P.objets(), []) || [];
    const entier = (q) => { const i = String(q.id).indexOf('/'), e = i > 0 ? l.find((z) => z.id === String(q.id).slice(0, i)) : null; return bon(e) ? e : q; };   // une couche, un coin, un cœur : c'est le cube qu'on veut
    if (bon(o)) return entier(o); let m = null, dm = large; for (const q of l) { if (!bon(q)) continue; const p = dedans(() => P.projeter(q.centre), null); if (!p || !p.devant) continue; const d = Math.hypot(p.x - x, p.y - y); if (d < dm) { dm = d; m = q; } } return m && entier(m);
  }
  function choisir(x, y) {
    essaye = true; const o = sousLeDoigt(x, y); if (!o) { lacherObjet(); peindre(); return; }
    objet = o; dedans(() => P.choisir(o.id)); vibrer('selection'); choisi(o); dit = ''; peindre();
  }
  function entrer() {
    essaye = true; vibrer('selection'); if (ouvrirPorte()) return; const o = objet || sousLeDoigt(P.largeur / 2, P.hauteur / 2, 90);
    dedans(() => { if (P.dedans) { P.sortir(); return; } if (o && o.clic) { o.clic(); return; } if (o && P.entrer(o.id)) return; if (o && auxNiveaux() && P.niveaux.plonger(o.id)) return; P.niveaux.aller((station() + 11) % 12, 0.9); }); lacherObjet(); peindre();
  }
  const poser = (el, e, surMonde) => { if (!P || manche) return; e.preventDefault(); fermerMenu(); dedans(() => el.setPointerCapture(e.pointerId)); manche = { id: e.pointerId, el, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: e.timeStamp, bouge: 0, surMonde }; };
  const bouger = (e) => {
    const g = manche; if (!g || e.pointerId !== g.id) return; g.x = e.clientX; g.y = e.clientY; const dx = g.x - g.x0, dy = g.y - g.y0, b = (v) => Math.round(Math.max(-48, Math.min(48, v))) + 'px', b0 = g.bouge; g.bouge = Math.max(g.bouge, Math.hypot(dx, dy)); if (b0 < 10 && g.bouge >= 10) { essaye = true; vibrer('leger'); elP.setAttribute('data-dir', 'va'); peindre(); }
    elP.style.setProperty('--dx', b(dx)); elP.style.setProperty('--dy', b(dy)); if (g.bouge >= 10 && !raf) { avant = W.performance.now(); raf = W.requestAnimationFrame(pas); }
  };
  const lever = (e) => { const g = manche; if (!g || e.pointerId !== g.id) return; manche = null; arreter(); for (const v of ['--dx', '--dy']) elP.style.removeProperty(v); elP.setAttribute('data-dir', ''); if (e.type !== 'pointerup' || g.bouge >= 10) return; if (g.surMonde) { const r = cadre.getBoundingClientRect(); choisir((e.clientX - r.left) * (P.largeur / r.width || 1), (e.clientY - r.top) * (P.hauteur / r.height || 1)); } else { onde(elP); entrer(); } };
  for (const [el, monde] of [[elP, false], [verre, true]]) { el.addEventListener('pointerdown', (e) => poser(el, e, monde)); el.addEventListener('pointermove', bouger); el.addEventListener('pointerup', lever); el.addEventListener('pointercancel', lever); }

  // ---- au clavier, pour qui n'a pas de doigts sur l'écran ----
  elW.addEventListener('keydown', (e) => { if (!P) return; const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (s) { e.preventDefault(); vise = null; cran(s); } else if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); revenir(); } });
  elP.addEventListener('keydown', (e) => { if (P && e.key === 'Enter') { e.preventDefault(); entrer(); } });

  // ---- où aller ----
  function fermerMenu() { if (menu) { menu.remove(); menu = null; } }
  ou.addEventListener('click', () => {
    if (!P) return; if (menu) return fermerMenu(); essaye = true; menu = D.createElement('div'); menu.className = 'px-puits-ou'; menu.setAttribute('role', 'menu'); const la = mode() || (P.niveaux.stations[station()] || {}).nom;
    menu.innerHTML = [...P.niveaux.stations.map((s) => s.nom), ...P.modes.liste].map((n) => '<button type="button" role="menuitem" data-ou="' + n + '"' + (n === la ? ' aria-current="true"' : '') + '>' + nomDuLieu(n) + '</button>').join('');
    menu.addEventListener('click', (e) => { const b = e.target.closest('[data-ou]'); if (!b) return; const n = b.getAttribute('data-ou'), i = P.niveaux.stations.findIndex((s) => s.nom === n); lacherObjet(); vise = null; vibrer('selection'); dedans(() => { if (i < 0) P.modes.ouvrir(n); else { if (mode()) P.modes.fermer(); if (P.camera.pilote === 'bouger') P.corps.auBord(); P.niveaux.aller(i, 1.1); } }); fermerMenu(); dit = ''; peindre(); });
    boite.append(menu);
  });
  const m = W.setInterval(() => { if (P && !tour && vise == null) peindre(); }, 400); peindre();
  return { brancher, etat: () => ({ objet: objet && objet.nom, vise, mode: mode(), station: P ? station() : null, axes: manette.axes.slice() }), fin() { if (fini) return; fini = true; W.clearInterval(m); if (raf) W.cancelAnimationFrame(raf); arreter(); fermerMenu(); verre.remove(); bas.remove(); boite.classList.remove('px-puits-knobs'); } };
}
