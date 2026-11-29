// @bion jOSIcones3DVivantes — les icônes 3D de l'accueil du xerion, qu'on tourne au doigt | api: creerIcones3D (hydrater, monter), physique
// ◆ (0.99.85, RS-7 : « qu'on puisse tourner les app en 3d »). Chaque icône qui a son objet (svg[data-3d], xerkion-icone.js) — et (0.99.86) tout autre
// ploxion ou cubion, par sa forme du xerboxion et son glyphe (svg[data-3d-forme]) — devient un <canvas>
// dessiné par le rendu partagé (scene.js, three.js chargé à la demande, seulement ici). Glisser à l'horizontale sur une icône la fait tourner
// (le haut-bas de la page défile toujours : touch-action pan-y) ; lâchée, elle garde son élan, ralentit, puis revient doucement à sa pose.
// Un toucher sans glisser l'ouvre, comme avant. Rien ne tourne quand personne ne touche (pas de boucle : la batterie). Sans WebGL : l'image.

/** un pas de la physique d'une icône lâchée : l'élan se perd, puis le retour à la pose ; → l'état suivant (et fini quand tout est au repos) */
export function physique(e, dt, { frottement = 3.2, rappel = 9, attente = 1.4 } = {}) {
  const n = { ...e };
  n.ry += n.vy * dt; n.rx += n.vx * dt;
  const f = Math.exp(-frottement * dt); n.vy *= f; n.vx *= f;
  n.repos = (n.repos || 0) + dt;
  if (Math.abs(n.vy) < 0.25 && Math.abs(n.vx) < 0.25 && n.repos > attente) {   // presque arrêtée : elle revient à sa pose (le tour le plus court)
    const tour = Math.PI * 2; n.ry = ((n.ry % tour) + tour + Math.PI) % tour - Math.PI;
    const k = 1 - Math.exp(-rappel * dt); n.ry -= n.ry * k; n.rx -= n.rx * k; n.vy = 0; n.vx = 0;
  }
  n.fini = Math.abs(n.ry) < 0.002 && Math.abs(n.rx) < 0.002 && n.vy === 0 && n.vx === 0;
  if (n.fini) { n.ry = 0; n.rx = 0; }
  return n;
}

/** une empreinte courte d'un texte (la clé d'une forme et de son glyphe) */
const empreinte = (t) => { let h = 2166136261 >>> 0; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };

export function creerIcones3D({ W = globalThis.window, charger = () => import('./scene.js'), densite = () => Math.min(2.5, (W && W.devicePixelRatio) || 2) } = {}) {
  const D = W.document;
  let rendu = null, promesse = null, cote = 0, raf = 0, bloqueJusqua = 0;
  const actives = new Set();   // les icônes en mouvement (élan, retour)
  const etat = new WeakMap();
  async function pret(px) {
    if (rendu && px <= cote) return rendu;
    if (!promesse || px > cote) { cote = Math.max(cote, px); promesse = charger().then((m) => { if (rendu) rendu.fin(); rendu = m.creerRendu({ cote, doc: D }); return rendu; }); }
    return promesse;
  }
  function dessiner(cv) { const s = etat.get(cv); if (!s || !rendu) return; try { rendu.dessiner(s.id, s.ctx, { rx: s.rx, ry: s.ry }); } catch (e) { /* le contexte WebGL perdu : l'image reste */ } }
  function boucle(t) {
    raf = 0; let encore = false;
    for (const cv of actives) {
      const s = etat.get(cv); if (!s || !cv.isConnected) { actives.delete(cv); continue; }
      if (s.doigt) { encore = true; continue; }
      const dt = Math.min(0.05, Math.max(0.001, (t - (s.t || t)) / 1000)); s.t = t;
      Object.assign(s, physique(s, dt));
      dessiner(cv);
      if (s.fini) actives.delete(cv); else encore = true;
    }
    if (encore) raf = W.requestAnimationFrame(boucle);
  }
  const relancer = () => { if (!raf) raf = W.requestAnimationFrame(boucle); };

  function brancher(cv) {
    let x0 = 0, y0 = 0, ry0 = 0, rx0 = 0, tourne = false, dernier = null, id = null;
    cv.addEventListener('pointerdown', (e) => {
      const s = etat.get(cv); if (!s) return;
      x0 = e.clientX; y0 = e.clientY; ry0 = s.ry; rx0 = s.rx; tourne = false; id = e.pointerId; dernier = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      s.vy = 0; s.vx = 0;
    });
    cv.addEventListener('pointermove', (e) => {
      const s = etat.get(cv); if (!s || e.pointerId !== id) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (!tourne) { if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(dy)) return; tourne = true; s.doigt = true; actives.add(cv); try { cv.setPointerCapture(e.pointerId); } catch (er) { /* */ } }
      const l = cv.clientWidth || 60;
      s.ry = ry0 + (dx / l) * 2.6; s.rx = Math.max(-0.9, Math.min(0.9, rx0 + (dy / l) * 1.6));
      const dt = Math.max(1, e.timeStamp - dernier.t) / 1000;
      s.vy = ((e.clientX - dernier.x) / l) * 2.6 / dt; s.vx = ((e.clientY - dernier.y) / l) * 1.6 / dt;
      dernier = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      s.repos = 0; dessiner(cv);
      e.preventDefault();
    });
    const lacher = (e) => {
      const s = etat.get(cv); if (!s || e.pointerId !== id) return;
      id = null; s.doigt = false;
      if (tourne) { bloqueJusqua = Date.now() + 400; s.vy = Math.max(-14, Math.min(14, s.vy)); s.vx = Math.max(-8, Math.min(8, s.vx)); s.t = 0; s.repos = 0; actives.add(cv); relancer(); }
    };
    cv.addEventListener('pointerup', lacher); cv.addEventListener('pointercancel', lacher);
  }
  // un glissé n'ouvre pas le ploxion (le clic qui suit est arrêté avant le routeur)
  W.addEventListener('click', (e) => { if (Date.now() < bloqueJusqua && e.target && e.target.closest && e.target.closest('[data-3d-vivant]')) { e.stopPropagation(); e.preventDefault(); } }, true);

  /** remplace les images des objets 3D de cette racine par des icônes vivantes */
  async function hydrater(racine) {
    if (!racine || !W.WebGLRenderingContext) return 0;
    // (0.99.86) les objets modélisés (data-3d) et, pour tout autre ploxion ou cubion, sa forme du xerboxion et son glyphe (data-3d-forme)
    const svgs = [...racine.querySelectorAll('.px-ic > svg[data-3d], .px-ic > svg[data-3d-forme]')];
    if (!svgs.length) return 0;
    const taille = Math.max(...svgs.map(s => (s.parentNode.clientWidth || 62)));
    let R; try { R = await pret(Math.round(taille * densite())); } catch (e) { return 0; }
    let n = 0;
    for (const svg of svgs) {
      if (!svg.isConnected) continue;
      let id = svg.getAttribute('data-3d');
      if (!id) { const forme = svg.getAttribute('data-3d-forme'), gl = svg.querySelector('[data-glyphe]'), corps = gl ? gl.innerHTML : ''; if (!R.ajouterForme) continue; id = R.ajouterForme('f|' + forme + '|' + empreinte(corps), forme, corps); }
      const ic = svg.parentNode, cv = D.createElement('canvas');
      cv.width = cv.height = cote; cv.className = 'px-3d'; cv.setAttribute('data-3d-vivant', id); cv.setAttribute('aria-hidden', 'true');
      // (0.99.87, RS-7 : « j'arrive rien à voir ») le canvas a la taille de l'écran × la densité (≈ 500 px sur un iPhone) : sans taille d'affichage, il
      // débordait de sa place partout où le CSS de l'app n'est pas (le labo, une page) ; il prend celle de son icône
      cv.style.cssText = 'width:100%;height:100%;display:block;max-width:100%';
      const ctx = cv.getContext('2d'); if (!ctx) continue;
      etat.set(cv, { id, ctx, rx: 0, ry: 0, vx: 0, vy: 0 });
      if (!R.dessiner(id, ctx)) continue;
      ic.replaceChild(cv, svg); brancher(cv); n++;
    }
    return n;
  }
  /** (0.99.86, pour le labo et tout le xerboxion) monter une icône 3D vivante dans un élément : { id } (un objet modélisé, modeles.js) ou
   *  { forme: 'Octaèdre' | 'Cube' | 'Tesseract'…, glyphe: '<path …/>' (le SVG 100 × 100 du glyphe) } ; → le canvas, ou null sans WebGL */
  async function monter(hote, { id = null, forme = null, glyphe = '' } = {}) {
    if (!hote) return null;
    const ic = D.createElement('span'); ic.className = 'px-ic px-ic-3d'; ic.style.cssText = 'display:block;width:100%;height:100%';
    const svg = D.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 100 100');
    if (id) svg.setAttribute('data-3d', id); else { svg.setAttribute('data-3d-forme', forme || 'Octaèdre'); const g = D.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('data-glyphe', '1'); g.innerHTML = glyphe || ''; svg.appendChild(g); }
    ic.appendChild(svg); hote.appendChild(ic);
    await hydrater(hote);
    return ic.querySelector('canvas');
  }
  return { hydrater, monter, actives: () => actives.size };
}
