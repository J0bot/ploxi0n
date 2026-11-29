// @bion jOSIcones3D — le rendu 3D des icônes des ploxions (chill-tekk, sans tuile) : un seul WebGL pour toutes, dessinées sur demande | api: creerRendu
// ◆ (0.99.85, RS-7 : « une icône en 3d qui les représente parfaitement » ; « le vrai style chill-tekk, pas de carré, juste l'app en 3d » ;
// « qu'on puisse tourner les app en 3d »). L'objet seul (modeles.js), dans la lumière du chill-tekk : une clé douce en haut à gauche, un
// liseré lilas derrière qui dessine les bords (les bords usinés), un ciel violet très sombre ; le reflet d'une pièce, faible. Un seul
// WebGLRenderer, hors de la page : chaque icône est rendue puis recopiée dans son propre <canvas> 2D (les navigateurs limitent les contextes
// WebGL). Rien ne tourne en boucle : on dessine quand on touche (vivantes.js). Le même module sert à l'outil des images de repli.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { MODELES, POSE } from './modeles.js';

/** la boîte à outils des modèles : les matières du chill-tekk et des formes de base */
export function kit() {
  const M = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: o.r ?? 0.38, metalness: o.m ?? 0.2, clearcoat: o.cc ?? 0.5, clearcoatRoughness: 0.35,
    transmission: o.t ?? 0, thickness: o.t ? 0.8 : 0, ior: 1.45, transparent: o.op != null, opacity: o.op ?? 1, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 0,
    iridescence: o.iri ?? 0, iridescenceIOR: 1.35, side: o.double ? THREE.DoubleSide : THREE.FrontSide });
  // les matières du chill-tekk (src/app/app.css :root) : le métal violet sombre, le lilas délavé, le creux, la veilleuse (le vivant), le verre
  const P = {
    corps: () => M(0x3e3558, { r: 0.34, m: 0.55, cc: 0.6 }),
    clair: () => M(0xa597cf, { r: 0.3, m: 0.25, cc: 0.8 }),
    pale: () => M(0xddd6ea, { r: 0.32, m: 0.1, cc: 0.8 }),
    creux: () => M(0x16111f, { r: 0.55, m: 0.3 }),
    vivant: () => M(0x79d9a2, { r: 0.3, m: 0, e: 0x79d9a2, ei: 0.75, cc: 0.6 }),
    verre: () => M(0xc9bdf0, { r: 0.06, m: 0, t: 0.9, cc: 1, double: true }),
  };
  const mesh = (g, m) => new THREE.Mesh(g, m);
  const V2 = (l) => l.map(([x, y]) => new THREE.Vector2(x, y)), V3 = (l) => l.map(([x, y, z]) => new THREE.Vector3(x, y, z || 0));
  return {
    THREE, M, P, mesh,
    lathe: (pts, m, seg = 72) => mesh(new THREE.LatheGeometry(V2(pts), seg), m),
    sphere: (r, m, s = 48) => mesh(new THREE.SphereGeometry(r, s, Math.round(s / 2)), m),
    cyl: (rt, rb, h, m, seg = 48) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m),
    cone: (r, h, m, seg = 48) => mesh(new THREE.ConeGeometry(r, h, seg), m),
    box: (w, h, d, r, m) => mesh(new RoundedBoxGeometry(w, h, d, 6, Math.min(r, w / 2, h / 2, d / 2) * 0.999), m),
    torus: (R, r, m, arc = Math.PI * 2) => mesh(new THREE.TorusGeometry(R, r, 24, 96, arc), m),
    knot: (R, r, p, q, m) => mesh(new THREE.TorusKnotGeometry(R, r, 220, 32, p, q), m),
    tube: (pts, r, m, ferme = false) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(V3(pts), ferme), 160, r, 20, ferme), m),
    extrude: (forme, prof, m, biseau = 0.06) => { const g = new THREE.ExtrudeGeometry(forme, { depth: prof, bevelEnabled: biseau > 0, bevelThickness: biseau, bevelSize: biseau, bevelSegments: 6, curveSegments: 48 }); g.center(); return mesh(g, m); },
    forme: () => new THREE.Shape(), trou: () => new THREE.Path(),
    rrect: (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; },
    grp: (...l) => { const g = new THREE.Group(); for (const x of l) if (x) g.add(x); return g; },
    at: (o, [x = 0, y = 0, z = 0] = [], [rx = 0, ry = 0, rz = 0] = [], s = 1) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); if (Array.isArray(s)) o.scale.set(...s); else o.scale.setScalar(s); return o; },
  };
}

// ◆ (0.99.86, RS-7 : « pour les ploxions et les cubions, faudra avoir aussi un truc 3d ») LA FORME DU XERBOXION EN 3D, pour tout ploxion ou
// cubion sans objet modélisé : la forme de son type selon la règle du labo (kion-icone.js : le ploxion = l'Octaèdre, le cubion = le Cube,
// le xer = le Tesseract, le bion = l'Hypersphère 4D, le kion = le Simplexe 4D, le koin = le Tétraèdre, les xerkions = prismes, bipyramides…),
// en cage de métal usiné (des barres, des nœuds), et SON glyphe en volume au centre (le même que son icône : des joncs, des pleins).
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function polygone(n, r, y, a0 = 0) { return Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r]; }); }
const paires = (l) => l.flatMap((_, i) => l.map((__, j) => (j > i ? [i, j] : null)).filter(Boolean));
function anneau(l, decalage = 0) { return l.map((_, i) => [i + decalage, ((i + 1) % l.length) + decalage]); }
function cube(c) { const v = []; for (const x of [-c, c]) for (const y of [-c, c]) for (const z of [-c, c]) v.push([x, y, z]); return { v, a: paires(v).filter(([i, j]) => v[i].filter((q, k) => q !== v[j][k]).length === 1) }; }
/** la cage d'une forme : { v: sommets, a: arêtes [i, j], o: anneaux [rayon, axe, hauteur] } */
export function cageDe(nom) {
  const n = String(nom || '').toLowerCase();
  const N = { pentagonal: 5, hexagonal: 6, hexagonale: 6, heptagonal: 7, heptagonale: 7, octogonal: 8, octogonale: 8, ennéagonal: 9, ennéagonale: 9 };
  const cote = (() => { const m = /(\d+) côtés/.exec(n); if (m) return +m[1]; for (const [k, x] of Object.entries(N)) if (n.includes(k)) return x; return 0; })();
  if (n.startsWith('cube')) return cube(0.72);
  if (n.startsWith('tétraèdre')) { const v = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(p => p.map(x => x * 0.62)); return { v, a: paires(v) }; }
  if (n.startsWith('icosaèdre')) { const t = (1 + Math.sqrt(5)) / 2, k = 0.55, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(p => p.map(x => x * k));
    const d = (i, j) => Math.hypot(...v[i].map((x, q) => x - v[j][q])); return { v, a: paires(v).filter(([i, j]) => d(i, j) < 2.1 * k) }; }
  if (n.startsWith('tesseract') || n.startsWith('penteract')) {
    const tailles = n.startsWith('penteract') ? [0.78, 0.5, 0.25] : [0.78, 0.4], v = [], a = [];
    tailles.forEach((c, q) => { const cb = cube(c), d = v.length; v.push(...cb.v); a.push(...cb.a.map(([i, j]) => [i + d, j + d])); if (q) for (let i = 0; i < 8; i++) a.push([d - 8 + i, d + i]); });
    return { v, a };
  }
  if (n.startsWith('simplexe')) { const t = cageDe('tétraèdre'); t.v = t.v.map(p => p.map(x => x * 1.25)); t.v.push([0, 0, 0]); for (let i = 0; i < 4; i++) t.a.push([i, 4]); return t; }
  if (n.startsWith('hypersphère')) return { v: [], a: [], o: [[0.95, 'x', 0], [0.95, 'y', 0], [0.95, 'z', 0], [0.55, 'y', 0.52], [0.55, 'y', -0.52]] };
  if (n.startsWith('cylindre')) { const h = polygone(6, 0.7, 0.62), b = polygone(6, 0.7, -0.62); return { v: [...h, ...b], a: h.map((_, i) => [i, i + 6]), o: [[0.7, 'y', 0.62], [0.7, 'y', -0.62]] }; }
  if (n.startsWith('pyramide')) { const b = polygone(4, 0.85, -0.55, Math.PI / 4); return { v: [...b, [0, 0.8, 0]], a: [...anneau(b), ...b.map((_, i) => [i, 4])] }; }
  if (n.startsWith('prisme') && cote) { const h = polygone(cote, 0.74, 0.6), b = polygone(cote, 0.74, -0.6); return { v: [...h, ...b], a: [...anneau(h), ...anneau(b, cote), ...h.map((_, i) => [i, i + cote])] }; }
  if (n.startsWith('bipyramide') && cote) { const m = polygone(cote, 0.78, 0); return { v: [...m, [0, 0.95, 0], [0, -0.95, 0]], a: [...anneau(m), ...m.flatMap((_, i) => [[i, cote], [i, cote + 1]])] }; }
  // l'Octaèdre (le ploxion), et toute forme inconnue
  const v = [[0.95, 0, 0], [-0.95, 0, 0], [0, 0.95, 0], [0, -0.95, 0], [0, 0, 0.95], [0, 0, -0.95]];
  return { v, a: paires(v).filter(([i, j]) => !(i % 2 === 0 && j === i + 1)) };
}
function barre(a, b, r, m) {
  const va = V(...a), vb = V(...b), d = vb.clone().sub(va), L = d.length();
  const me = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 14), m);
  me.position.copy(va).add(vb).multiplyScalar(0.5); me.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return me;
}
/** le glyphe d'un ploxion (son SVG de 100 × 100) en volume : les traits en joncs, les pleins en épaisseur ; → un groupe d'1,1 de large, centré */
export function glypheEnVolume(K, corps, mTrait, mPlein) {
  const { THREE: T } = K, g = new T.Group();
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">' + corps + '</g></svg>';
  let data; try { data = new SVGLoader().parse(svg); } catch (e) { return g; }
  for (const path of data.paths) {
    const st = path.userData && path.userData.style || {};
    if (st.fill && st.fill !== 'none' && st.fill !== 'transparent') {
      for (const sh of SVGLoader.createShapes(path)) { const ge = new T.ExtrudeGeometry(sh, { depth: 7, bevelEnabled: true, bevelThickness: 1.2, bevelSize: 0.8, bevelSegments: 3 }); ge.translate(0, 0, -3.5); g.add(new T.Mesh(ge, mPlein)); }
    }
    if (st.stroke && st.stroke !== 'none') {
      const r = Math.max(1.6, (parseFloat(st.strokeWidth) || 7) * 0.48);
      for (const sp of path.subPaths) {
        const pts = sp.getPoints(36); if (pts.length < 2) continue;
        const ferme = sp.autoClose || pts[0].distanceTo(pts[pts.length - 1]) < 0.6;
        const l = (ferme && pts[0].distanceTo(pts[pts.length - 1]) < 0.6 ? pts.slice(0, -1) : pts).map(p => V(p.x, p.y, 0));
        if (l.length < 2) continue;
        const courbe = new T.CatmullRomCurve3(l, ferme, 'catmullrom', 0.02);
        g.add(new T.Mesh(new T.TubeGeometry(courbe, Math.min(240, l.length * 4), r, 10, ferme), mTrait));
        if (!ferme) for (const p of [l[0], l[l.length - 1]]) { const s = new T.Mesh(new T.SphereGeometry(r, 12, 8), mTrait); s.position.copy(p); g.add(s); }
      }
    }
  }
  const k = 1.1 / 100; g.scale.set(k, -k, k); g.position.set(-50 * k, 50 * k, 0);
  const h = new T.Group(); h.add(g); return h;
}
/** l'objet d'une forme du xerboxion : la cage et le glyphe */
function objetForme(K, nom, corps) {
  const { P, sphere, grp, at } = K, c = cageDe(nom), metal = P.clair(), noeud = P.pale();
  const barres = c.a.map(([i, j]) => barre(c.v[i], c.v[j], 0.032, metal));
  const noeuds = c.v.map(p => at(sphere(0.065, noeud, 16), p));
  const anneaux = (c.o || []).map(([R, axe, y]) => at(K.torus(R, 0.03, metal), [0, y, 0], axe === 'y' ? [Math.PI / 2, 0, 0] : axe === 'x' ? [0, Math.PI / 2, 0] : [0, 0, 0]));
  const gl = corps ? at(glypheEnVolume(K, corps, P.pale(), P.vivant()), [], [], 1.28) : null;
  return grp(...barres, ...noeuds, ...anneaux, gl);
}

/** le rendu partagé ; cote = le côté d'une icône en pixels de l'écran (× la densité) */
export function creerRendu({ cote = 192, doc = globalThis.document } = {}) {
  const cv = doc.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(1); renderer.setSize(cote, cote, false); renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const pmrem = new THREE.PMREMGenerator(renderer), ciel = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const scene = new THREE.Scene(); scene.environment = ciel; scene.environmentIntensity = 0.45;
  scene.add(new THREE.HemisphereLight(0xe8e0ff, 0x1a1426, 0.7));
  const cle = new THREE.DirectionalLight(0xfff8ff, 2.0); cle.position.set(-2.6, 4, 5.5); scene.add(cle);
  const lisere = new THREE.DirectionalLight(0xa597cf, 3.2); lisere.position.set(3.5, 2.5, -4); scene.add(lisere);   // les bords lilas
  const dessous = new THREE.DirectionalLight(0x7a6aa8, 0.8); dessous.position.set(-1, -3, 2); scene.add(dessous);
  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 60); cam.position.set(0, 0, 7); cam.lookAt(0, 0, 0);
  const objets = new Map(), formes = new Map(), K = kit();
  function objet(id) {
    if (objets.has(id)) return objets.get(id);
    const f = formes.get(id);
    const def = MODELES[id] || (f ? { objet: (k) => objetForme(k, f.forme, f.glyphe), taille: 1.9, pose: [0.32, -0.62, 0] } : null); if (!def) return null;
    const o = def.objet(K), g = new THREE.Group(), pivot = new THREE.Group();
    g.add(o); g.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(g), t = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    o.position.sub(c); g.scale.setScalar((def.taille || 2.35) / Math.max(t.x, t.y, t.z * 0.9));
    pivot.add(g); const x = { pivot, def }; objets.set(id, x); return x;
  }
  /** dessine l'icône id, tournée de (rx, ry) en plus de sa pose, dans le contexte 2D cible (ou rend le canvas WebGL) */
  function dessiner(id, cible = null, { rx = 0, ry = 0 } = {}) {
    const x = objet(id); if (!x) return false;
    const p = x.def.pose || POSE;
    x.pivot.rotation.set(p[0] + rx, p[1] + ry, p[2] || 0, 'YXZ');
    scene.add(x.pivot); renderer.render(scene, cam); scene.remove(x.pivot);
    if (cible) { cible.clearRect(0, 0, cible.canvas.width, cible.canvas.height); cible.drawImage(cv, 0, 0, cible.canvas.width, cible.canvas.height); }
    return true;
  }
  /** (0.99.86) une forme du xerboxion (pour un ploxion ou un cubion sans objet) : sa clé, le nom de sa forme, son glyphe */
  function ajouterForme(cle, forme, glyphe) { if (!formes.has(cle)) formes.set(cle, { forme, glyphe }); return cle; }
  return { dessiner, ajouterForme, ids: () => Object.keys(MODELES), canvas: cv, fin() { for (const { pivot } of objets.values()) pivot.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); objets.clear(); renderer.dispose(); } };
}
