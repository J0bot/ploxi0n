// @bion jOSIcones3D — le rendu 3D des icônes des ploxions (chill-tekk, sans tuile) : un seul WebGL pour toutes, dessinées sur demande | api: creerRendu
// ◆ (0.99.85, RS-7 : « une icône en 3d qui les représente parfaitement » ; « le vrai style chill-tekk, pas de carré, juste l'app en 3d » ;
// « qu'on puisse tourner les app en 3d »). L'objet seul (modeles.js), dans la lumière du chill-tekk : une clé douce en haut à gauche, un
// liseré lilas derrière qui dessine les bords (les bords usinés), un ciel violet très sombre ; le reflet d'une pièce, faible. Un seul
// WebGLRenderer, hors de la page : chaque icône est rendue puis recopiée dans son propre <canvas> 2D (les navigateurs limitent les contextes
// WebGL). Rien ne tourne en boucle : on dessine quand on touche (vivantes.js). Le même module sert à l'outil des images de repli.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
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
  const objets = new Map(), K = kit();
  function objet(id) {
    if (objets.has(id)) return objets.get(id);
    const def = MODELES[id]; if (!def) return null;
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
  return { dessiner, ids: () => Object.keys(MODELES), canvas: cv, fin() { for (const { pivot } of objets.values()) pivot.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); objets.clear(); renderer.dispose(); } };
}
