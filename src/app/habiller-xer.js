// @bion habillerXer — le xerion habille les ploxions : les barres d'onglets en cylindre (jOSBande3D), les listes en roues sans bout | api: ongletsDe, poseRoue, creerHabillageXer
// ◆ (méga tsoin du xer, marches 2 et 4 ; RS-7 via RS-1 : docs/MEGA-TSOIN-XER.md) « chaque barre d'onglets en cylindre », « les listes en roues : des
// cylindres couchés, sans bout, et le « + » en fait partie ». SANS TOUCHER AUX PLOXIONS : la barre d'origine reste (cachée) et chaque case du cylindre
// clique son vrai bouton ; la roue pose les vraies cartes de la liste en 3D (leurs clics restent ceux du ploxion). Quand le ploxion redessine sa barre
// ou sa liste, l'habit suit. Seulement dans le xerion (actif()), et seulement les barres et listes connues (HABITS).

const SYMBOLES = { '▦': 'portion', '▷': 'wormion', '♥': 'losange', '⌖': 'x', '◷': 'sablier', '◈': 'ion', '◌': 'wormion', '✎': 'page', '⬡': 'portion', '◇': 'losange', '◉': 'wormion', '≡': 'page', '∿': 'trion', '▣': 'portion', '⧗': 'sablier', '♫': 'trion', '△': 'trion', '⊠': 'x' };
const SES_GLYPHES = ['wormion', 'portion', 'koins', 'ion', 'sablier', 'trion', 'losange', 'x', 'page'];
const cle = (b) => [...b.attributes].filter(a => a.name.startsWith('data-')).map(a => a.name + '=' + a.value).join('&');
const mod = (x, n) => ((x % n) + n) % n;
const ecart = (i, x, n) => mod(i - x + n / 2, n) - n / 2;

/** les onglets d'une barre : un par bouton ; son glyphe d'après le symbole de tête (sinon SES glyphes, au hasard fixe du nom) */
export function ongletsDe(nav) {
  return [...nav.children].filter(b => b.tagName === 'BUTTON').map((b) => {
    const t = (b.textContent || '').trim(), m = /^([^\p{L}\p{N}]+)\s*/u.exec(t), sym = m ? m[1].trim() : '', n = (m ? t.slice(m[0].length) : t) || t;
    let g = SYMBOLES[sym];
    if (!g) { let h = 7; for (const c of n) h = (h * 31 + c.codePointAt(0)) >>> 0; g = SES_GLYPHES[h % SES_GLYPHES.length]; }
    return { id: cle(b) || n, n, g, on: b.classList.contains('on') };
  });
}

/** la pose d'une carte i de la roue (n cartes, s = la position) : le cylindre couché, un pas fixe par carte, tout boucle */
export function poseRoue(i, s, n, { pas = 24, r = 190, vue = 2.7 } = {}) {
  const e = ecart(i, s, n), a = e * pas;
  return { e, transform: 'translateY(-50%) translateZ(' + (-r) + 'px) rotateX(' + (-a) + 'deg) translateZ(' + r + 'px)', opacity: Math.abs(e) > vue ? 0 : Math.max(0, 1 - Math.abs(e) * 0.27), devant: Math.abs(e) < 0.5 };
}

// les barres et les listes que le xerion habille ; plus(hote) : le « + » de cette barre ou de cette roue
export const HABITS = [
  // (30.11) les onglets du Home du xeroction (Bureau, Portion, Labo, Capteurs, Quêtes, Xers) ; le « + » : le Labo, d'où s'installe un ploxion
  { sel: '[data-xbx-ong]', type: 'cylindre', nom: 'home', plus: (hote) => { const b = hote.querySelector('[data-xbx-onglet="labo"]'); if (b) b.click(); } },
  { sel: '[data-gl-puces]', type: 'cylindre', nom: 'galerie', plus: (hote, W) => { const N = W.jOSNatif; if (N && N.photo) N.photo({ source: 'camera', garder: true }).then(() => { const t = hote.querySelector('[data-gl-puce="tout"]'); if (t) t.click(); }).catch(() => {}); } },
  { sel: '[data-pr-onglets]', type: 'cylindre', nom: 'proche', plus: (hote) => { const b = hote.querySelector('[data-pr-page="autour"]'); if (b) b.click(); const n = hote.querySelector('[data-pr-nom]'); if (n) n.focus(); } },
  { sel: '[data-nt-puces]', type: 'cylindre', nom: 'notifs', plus: (hote) => { const i = hote.querySelector('[data-nt-in="voir"]'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus(); } } },
  { sel: '[data-nt-liste]', type: 'roue', plus: (hote) => { const i = hote.querySelector('[data-nt-in="voir"]'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus(); } }, plusTexte: '＋ une règle de notif' },
];

export function creerHabillageXer({ W = globalThis.window, racine, actif = () => true, charger = () => import('./bande3d/jOSBande3D.js'), habits = HABITS } = {}) {
  const D = W.document, montes = new Map();
  const reduit = !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let raf = 0;

  // ---- le cylindre : jOSBande3D monté à côté de la barre d'origine (cachée) ----
  function cylindre(nav, h) {
    const el = D.createElement('div'); el.className = 'px-cyl'; nav.after(el); nav.classList.add('px-cyl-cache');
    const x = { el, m: null, sig: '', montre: null, fin() { if (this.m) this.m.detruire(); obs.disconnect(); el.remove(); nav.classList.remove('px-cyl-cache'); } };
    const hote = nav.closest('.px-page') || nav.parentNode;
    async function poser() {
      const l = ongletsDe(nav); if (!l.length) return;
      const sig = l.map(o => o.id).join('|'), on = (l.find(o => o.on) || l[0]).id;
      if (x.m && sig === x.sig && on === x.montre) return;
      if (!W.jOSBande3D) { try { await charger(); } catch (e) { return; } }
      const B = W.jOSBande3D; if (!B || !nav.isConnected) return;
      if (x.m) x.m.detruire();
      x.sig = sig; x.montre = on;
      // (30.11) le grand format du bion, un peu resserré pour une barre : le nom entier sur deux lignes (« MESSA… » ne coupe plus) ; nom : tes gestes vont au tsoin
      x.m = B.monter(el, { forme: 'cylindre', grand: true, case: 80, nom: h.nom || 'bande', onglets: l.map(({ id, n, g }) => ({ id, n, g })), actif: on, plus: h.plus ? () => h.plus(hote, W) : false,
        choisir: (id) => { const b = [...nav.children].find(c => c.tagName === 'BUTTON' && (cle(c) || (c.textContent || '').trim()) === id); if (b) { x.montre = id; b.click(); } } });
    }
    const obs = new W.MutationObserver(() => { poser(); });
    obs.observe(nav, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    poser();
    return x;
  }

  // ---- la roue : les vraies cartes de la liste posées sur un cylindre couché ; le « + » en fait partie ----
  function roue(liste, h) {
    const hote = liste.closest('.px-page') || liste.parentNode;
    let s = 0, s0 = 0, y0 = 0, appui = false, bouge = false, anim = 0, pose = false;
    const plus = D.createElement('button'); plus.type = 'button'; plus.className = 'px-roue-plus'; plus.textContent = h.plusTexte || '＋';
    plus.addEventListener('click', (e) => { e.stopPropagation(); if (h.plus) h.plus(hote, W); });
    const cartes = () => [...liste.children];
    // une liste vide (rien qu'un message) reste à plat : pas de roue autour d'une phrase
    const vide = () => !cartes().some(c => c !== plus && (c.tagName === 'BUTTON' || c.tagName === 'A'));
    function aplatir() { liste.classList.remove('px-roue'); plus.remove(); for (const c of cartes()) { c.style.transform = ''; c.style.opacity = ''; c.style.pointerEvents = ''; c.classList.remove('px-roue-devant'); } }
    function poser() {
      pose = true;
      if (vide()) { aplatir(); Promise.resolve().then(() => { pose = false; }); return; }
      if (!liste.classList.contains('px-roue')) { liste.classList.add('px-roue'); const i = cartes().findIndex(c => c.tagName === 'BUTTON'); s = Math.max(0, i); }   // devant : la première carte, pas un titre de jour
      if (plus.parentNode !== liste || liste.lastElementChild !== plus) liste.appendChild(plus);
      const l = cartes(), n = l.length;
      l.forEach((c, i) => { const p = poseRoue(i, s, n); c.style.transform = p.transform; c.style.opacity = p.opacity; c.style.pointerEvents = p.opacity < 0.3 ? 'none' : ''; c.classList.toggle('px-roue-devant', p.devant); });
      Promise.resolve().then(() => { pose = false; });
    }
    function aller(cible) {
      W.cancelAnimationFrame(anim); const a0 = s, t0 = W.performance ? W.performance.now() : Date.now();
      if (reduit) { s = cible; poser(); return; }
      const pas = (ts) => { const u = Math.min(1, (ts - t0) / 300), e = 1 - Math.pow(1 - u, 3); s = a0 + (cible - a0) * e; poser(); if (u < 1) anim = W.requestAnimationFrame(pas); };
      anim = W.requestAnimationFrame(pas);
    }
    const dn = (e) => { if (!liste.classList.contains('px-roue')) return; appui = true; bouge = false; y0 = e.clientY; s0 = s; W.cancelAnimationFrame(anim); };
    const mv = (e) => { if (!appui) return; const dy = e.clientY - y0; if (!bouge && Math.abs(dy) > 8) bouge = true; if (!bouge) return; s = s0 - dy / 72; poser(); };
    const up = () => { if (!appui) return; appui = false; if (bouge) aller(Math.round(s)); W.setTimeout(() => { bouge = false; }, 30); };
    liste.addEventListener('pointerdown', dn); W.addEventListener('pointermove', mv); W.addEventListener('pointerup', up); W.addEventListener('pointercancel', up);
    // un toucher : sur la carte de devant, le clic du ploxion ; sur une autre, la roue va vers elle ; après un glissé, rien
    const clic = (e) => {
      if (!liste.classList.contains('px-roue')) return;
      if (bouge) { e.stopPropagation(); e.preventDefault(); return; }
      const l = cartes(), c = l.find(x => x.contains(e.target)); if (!c) return;
      const i = l.indexOf(c), d = ecart(i, Math.round(s), l.length);
      if (Math.abs(d) >= 0.5) { e.stopPropagation(); e.preventDefault(); aller(Math.round(s) + d); }
    };
    liste.addEventListener('click', clic, true);
    const obs = new W.MutationObserver(() => { if (pose) return; const n = cartes().length; if (n) s = Math.round(s); poser(); });
    obs.observe(liste, { childList: true });
    poser();
    return { fin() { obs.disconnect(); W.cancelAnimationFrame(anim); liste.removeEventListener('pointerdown', dn); liste.removeEventListener('click', clic, true); W.removeEventListener('pointermove', mv); W.removeEventListener('pointerup', up); W.removeEventListener('pointercancel', up); aplatir(); } };
  }

  function scan() {
    raf = 0;
    for (const [el, x] of montes) if (!el.isConnected) { try { x.fin(); } catch (e) { /* */ } montes.delete(el); }
    if (!actif()) { for (const [el, x] of montes) { try { x.fin(); } catch (e) { /* */ } montes.delete(el); } return; }
    for (const h of habits) for (const el of racine.querySelectorAll(h.sel)) if (!montes.has(el)) montes.set(el, h.type === 'roue' ? roue(el, h) : cylindre(el, h));
  }
  const planifier = () => { if (!raf) raf = W.requestAnimationFrame(scan); };
  const obs = new W.MutationObserver(planifier);
  obs.observe(racine, { childList: true, subtree: true });
  planifier();
  return { scan, montes: () => montes.size, fin() { obs.disconnect(); for (const x of montes.values()) x.fin(); montes.clear(); } };
}
