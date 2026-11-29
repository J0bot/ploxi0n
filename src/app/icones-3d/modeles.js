// ◆ (0.99.85) LES OBJETS 3D DES PLOXIONS, en chill-tekk (RS-7 : « le vrai style chill-tekk, pas de carré, juste l'app en 3d »). Un par ploxion,
// ce qui le représente : une cloche pour les notifs, un globe pour mappion, le tsoin dessiné d'après son glyphe (⧗)… Les matières viennent du
// kit (scene.js, K.P) : corps (le métal violet sombre), clair (le lilas délavé), pale, creux, vivant (la veilleuse verte : seulement ce qui
// vit), verre. Chaque modèle rend un groupe tourné vers la caméra (y en haut) ; la scène le met à l'échelle, le centre et lui donne sa pose.
// Ajouter un ploxion : une entrée ici, puis `node tools/icones-3d/rendre.mjs` (son image de repli, public/icons/3d).

const PI = Math.PI;
/** la pose de repos : vu un peu d'en haut, de trois quarts */
export const POSE = [0.24, -0.5, 0];

function epingle(K, mCorps, mTrou) {
  const { lathe, sphere, grp, at } = K;
  const corps = lathe([[0, -1], [0.07, -0.86], [0.22, -0.55], [0.42, -0.18], [0.56, 0.12], [0.62, 0.4], [0.58, 0.66], [0.45, 0.86], [0.25, 0.98], [0, 1.02]], mCorps);
  return grp(corps, at(sphere(0.2, mTrou), [0, 0.42, 0.52], [], [1, 1, 0.55]));
}
function bulle(K, m, w = 2.2, h = 1.5) {
  const { extrude, rrect, forme, grp, at } = K;
  const corps = extrude(rrect(w, h, 0.5), 0.34, m, 0.12);
  const q = forme(); q.moveTo(0, 0); q.lineTo(0.55, 0); q.lineTo(-0.05, -0.55); q.lineTo(0, 0);
  return grp(corps, at(extrude(q, 0.34, m, 0.1), [-w / 2 + 0.6, -h / 2 - 0.12, 0]));
}

export const MODELES = {
  // ⧗ le tsoin, d'après son glyphe : le cadre en sablier (un jonc usiné), les deux triangles lilas, la veilleuse au centre
  'journal-tsoins': { objet: (K) => {
    const { P, forme, extrude, tube, sphere, grp, at } = K;
    const g = (x, y) => [(x - 50) / 50, (50 - y) / 50];
    const s = forme(); s.moveTo(...g(22, 12)); s.lineTo(...g(78, 12)); s.quadraticCurveTo(...g(56, 50), ...g(78, 88)); s.lineTo(...g(22, 88)); s.quadraticCurveTo(...g(44, 50), ...g(22, 12));
    const pts = s.getSpacedPoints(90).slice(0, -1).map(p => [p.x, p.y, 0]);
    const cadre = tube(pts, 0.085, P.corps(), true);
    const tri = (a, b, c) => { const f = forme(); f.moveTo(...g(...a)); f.lineTo(...g(...b)); f.lineTo(...g(...c)); f.lineTo(...g(...a)); return extrude(f, 0.3, P.clair(), 0.04); };
    // extrude() recentre chaque triangle sur sa boîte : on le remet à sa place (le milieu de sa boîte, en y)
    const haut = at(tri([38, 22], [62, 22], [50, 38]), [0, (g(0, 22)[1] + g(0, 38)[1]) / 2, 0]), bas = at(tri([38, 78], [62, 78], [50, 62]), [0, (g(0, 78)[1] + g(0, 62)[1]) / 2, 0]);
    return grp(cadre, haut, bas, sphere(0.1, P.vivant()));
  } },
  // 🔔 les notifs : la cloche de métal sombre, son rebord lilas, le battant, la veilleuse (une notif vivante)
  notifs: { objet: (K) => {
    const { P, lathe, sphere, torus, grp, at } = K;
    const cloche = lathe([[0, 1.05], [0.1, 1.04], [0.17, 0.99], [0.22, 0.88], [0.27, 0.78], [0.43, 0.67], [0.52, 0.45], [0.56, 0.15], [0.6, -0.15], [0.7, -0.36], [0.84, -0.48], [0.87, -0.56], [0.8, -0.6], [0, -0.6]], P.corps());
    const rebord = at(torus(0.84, 0.05, P.clair()), [0, -0.55, 0], [PI / 2, 0, 0]);
    return at(grp(cloche, rebord, at(sphere(0.15, P.clair()), [0, -0.72, 0]), at(torus(0.12, 0.045, P.clair()), [0, 1.12, 0]), at(sphere(0.19, P.vivant()), [0.62, 0.72, 0.3])), [], [0, 0, 0.22]);
  } },
  // 💬 messages : la bulle sombre, trois points (le dernier vivant : quelqu'un écrit)
  messages: { objet: (K) => {
    const { P, sphere, grp, at } = K;
    return grp(bulle(K, P.corps()), at(sphere(0.16, P.pale()), [-0.55, 0, 0.3]), at(sphere(0.16, P.pale()), [0, 0, 0.3]), at(sphere(0.16, P.vivant()), [0.55, 0, 0.3]));
  } },
  // ◎ proche : le maillage — la veilleuse au centre, les voisins lilas, les fils de métal, le signal
  proche: { objet: (K) => {
    const { P, sphere, tube, torus, grp, at } = K, fil = P.corps(), voisin = P.clair(), onde = P.clair();
    const autour = [[-1, -0.35, 0], [1, -0.3, -0.1], [0.05, -1.05, 0.1]];
    return grp(...autour.map(p => tube([[0, 0, 0], p], 0.07, fil)), ...autour.map(p => at(sphere(0.24, voisin), p)), sphere(0.32, P.vivant()),
      ...[0.62, 0.92].map(R => at(torus(R, 0.05, onde, 1.3), [0, 0.1, 0], [0, 0, PI / 2 - 0.65])));
  } },
  // 🌐 mappion : le globe de métal, ses méridiens lilas, l'épingle vivante (tu es là)
  mappion: { objet: (K) => {
    const { P, sphere, torus, grp, at } = K, l = P.clair();
    const anneaux = [at(torus(1.005, 0.03, l), [], [PI / 2, 0, 0]), at(torus(1.005, 0.03, l), [], [0, 0.55, 0]), at(torus(1.005, 0.03, l), [], [0, -0.55, 0]),
      at(torus(0.866, 0.028, l), [0, 0.5, 0], [PI / 2, 0, 0]), at(torus(0.866, 0.028, l), [0, -0.5, 0], [PI / 2, 0, 0])];
    return grp(sphere(1, P.corps(), 64), ...anneaux, at(epingle(K, P.vivant(), P.creux()), [0.42, 1.08, 0.45], [0.2, 0, -0.25], 0.42));
  } },
  // 🗨 coord : deux bulles, le canal des agents
  coord: { objet: (K) => {
    const { P, box, grp, at } = K;
    const fond = at(bulle(K, P.clair(), 2, 1.35), [0.55, 0.45, -0.45], [0, PI, 0], 0.82);
    return grp(fond, bulle(K, P.corps()), ...[0.22, -0.18].map((y, i) => at(box(i ? 0.9 : 1.35, 0.13, 0.08, 0.06, i ? P.vivant() : P.pale()), [-0.12 - (i ? 0.22 : 0), y, 0.3])));
  } },
  // ∿ le trippion : un nœud sans fin, irisé
  trip: { taille: 2.5, objet: (K) => K.knot(0.72, 0.24, 2, 3, K.M(0x8f7fcf, { r: 0.18, m: 0.35, cc: 1, iri: 1 })) },
  // 👤 contacts : le buste de métal, la veilleuse (en ligne)
  contacts: { objet: (K) => {
    const { P, sphere, lathe, torus, grp, at } = K, m = P.corps();
    return grp(at(sphere(0.5, m), [0, 0.62, 0]), lathe([[0, -0.95], [0.88, -0.95], [0.93, -0.8], [0.88, -0.45], [0.65, -0.15], [0.35, -0.02], [0, 0]], m),
      at(torus(0.5, 0.03, P.clair()), [0, 0.62, 0], [0, 0, 0]), at(sphere(0.14, P.vivant()), [0.62, -0.25, 0.5]));
  } },
  // 🖼 galerie : le cadre, la nuit, deux montagnes lilas, la lune vivante
  galerie: { objet: (K) => {
    const { P, box, sphere, extrude, forme, grp, at } = K;
    const mont = (pts, m, x) => { const f = forme(); f.moveTo(...pts[0]); for (const p of pts.slice(1)) f.lineTo(...p); f.lineTo(...pts[0]); return at(extrude(f, 0.08, m, 0.03), [x, -0.3, 0.16]); };
    return grp(box(2, 1.6, 0.16, 0.14, P.corps()), at(box(1.7, 1.3, 0.06, 0.08, P.creux()), [0, 0, 0.08]),
      mont([[-0.6, 0], [0, 0.85], [0.6, 0]], P.clair(), -0.32), mont([[-0.5, 0], [0, 0.6], [0.5, 0]], P.pale(), 0.42), at(sphere(0.16, P.vivant()), [0.45, 0.32, 0.18]));
  } },
  // ♫ musique : la double croche lilac, brillante
  musique: { objet: (K) => {
    const { P, sphere, cyl, box, grp, at } = K, m = P.clair();
    const tete = (x, y) => at(sphere(0.3, m), [x, y, 0], [0, 0, -0.45], [1.28, 0.95, 0.75]);
    const tige = (x, y0, y1) => at(cyl(0.07, 0.07, y1 - y0, P.pale()), [x, (y0 + y1) / 2, 0]);
    return grp(tete(-0.55, -0.7), tete(0.62, -0.48), tige(-0.25, -0.7, 0.85), tige(0.92, -0.48, 1.05), at(box(1.3, 0.27, 0.16, 0.06, P.pale()), [0.34, 0.93, 0], [0, 0, 0.14]));
  } },
  // 🗺 la map : la carte pliée en trois, le chemin vivant, l'épingle
  map: { objet: (K) => {
    const { P, box, tube, grp, at } = K;
    const pan = (x, ry, m) => at(box(0.82, 1.7, 0.06, 0.03, m), [x, 0, 0], [0, ry, 0]);
    return grp(pan(-0.76, 0.38, P.corps()), pan(0, -0.38, P.clair()), pan(0.76, 0.38, P.corps()),
      tube([[-1.05, -0.5, 0.05], [-0.55, -0.1, 0.18], [0, 0.15, 0.06], [0.45, 0.45, 0.18], [0.95, 0.6, 0.05]], 0.05, P.vivant()), at(epingle(K, P.pale(), P.creux()), [0.45, 0.62, 0.35], [0.15, 0, 0], 0.38));
  } },
  // 📍 autour : l'épingle lilas, la veilleuse dedans, les ondes au sol
  autour: { objet: (K) => {
    const { P, torus, M, grp, at } = K, onde = M(0x79d9a2, { r: 0.4, e: 0x79d9a2, ei: 0.5, op: 0.7 });
    return grp(epingle(K, P.clair(), P.vivant()), at(torus(0.42, 0.045, onde), [0, -1.02, 0], [PI / 2, 0, 0]), at(torus(0.75, 0.035, onde), [0, -1.02, 0], [PI / 2, 0, 0]));
  } },
  // 🔊 ambiances : le haut-parleur sombre, ses ondes vivantes
  ambiances: { objet: (K) => {
    const { P, box, cyl, sphere, torus, grp, at } = K, onde = P.vivant();
    return grp(at(box(0.8, 1.2, 0.7, 0.18, P.corps()), [-0.7, 0, 0]), at(cyl(0.34, 0.18, 0.2, P.creux()), [-0.7, 0.05, 0.4], [PI / 2, 0, 0]), at(sphere(0.13, P.clair()), [-0.7, 0.05, 0.48]),
      ...[0.5, 0.82, 1.14].map(R => at(torus(R, 0.055, onde, 1.5), [-0.55, 0.05, 0.2], [0, 0, -0.75])));
  } },
  // ♥ santé : le cœur lilas, le pouls vivant devant
  sante: { objet: (K) => {
    const { P, extrude, forme, tube, grp, at } = K, s = forme();
    s.moveTo(5, 5); s.bezierCurveTo(5, 5, 4, 0, 0, 0); s.bezierCurveTo(-6, 0, -6, 7, -6, 7); s.bezierCurveTo(-6, 11, -3, 15.4, 5, 19); s.bezierCurveTo(12, 15.4, 16, 11, 16, 7); s.bezierCurveTo(16, 7, 16, 0, 10, 0); s.bezierCurveTo(7, 0, 5, 5, 5, 5);
    const coeur = at(extrude(s, 5, P.clair(), 2.2), [], [0, 0, PI], 0.1);
    const pouls = tube([[-1.15, 0, 0.42], [-0.45, 0, 0.42], [-0.28, 0.32, 0.45], [-0.08, -0.38, 0.45], [0.12, 0.2, 0.45], [0.28, 0, 0.42], [1.15, 0, 0.42]], 0.045, P.vivant());
    return grp(coeur, pouls);
  } },
  // 🛍 marketplace : le sac de métal, son rabat lilas, son anse
  marketplace: { objet: (K) => {
    const { P, box, torus, grp, at } = K;
    return grp(box(1.6, 1.45, 0.8, 0.16, P.corps()), at(box(1.62, 0.22, 0.82, 0.08, P.clair()), [0, 0.62, 0]), at(torus(0.42, 0.075, P.pale(), PI), [0, 0.72, 0]));
  } },
  // ⚙ réglages : l'engrenage usiné, son moyeu lilas
  'reglages-app': { objet: (K) => {
    const { P, extrude, forme, trou, cyl, grp, at } = K, s = forme(), n = 9, R = 1, r = 0.78;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2, d = PI / n;
      const pts = [[r, a - d * 0.62], [R, a - d * 0.34], [R, a + d * 0.34], [r, a + d * 0.62]].map(([rr, aa]) => [rr * Math.cos(aa), rr * Math.sin(aa)]);
      if (i === 0) s.moveTo(...pts[0]); else s.lineTo(...pts[0]);
      for (const p of pts.slice(1)) s.lineTo(...p);
    }
    s.closePath();
    const h = trou(); h.absarc(0, 0, 0.34, 0, PI * 2, true); s.holes.push(h);
    return grp(extrude(s, 0.36, P.corps(), 0.06), at(cyl(0.5, 0.5, 0.2, P.clair()), [], [PI / 2, 0, 0]));
  } },
};
