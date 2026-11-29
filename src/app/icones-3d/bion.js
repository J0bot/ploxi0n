// @bion jOSIcones3D — les icônes 3D du xerboxion (chill-tekk), pour le labo et tout le xerboxion | api: monter, hydrater, creerRendu, cageDe, modeles
// ◆ (0.99.86, RS-7 : « partage les icônes que t'as fait avec rs-1, c'est important pour tout le xerboxion en entier »). Le même code que l'app
// (scene.js, modeles.js, vivantes.js), réuni en un seul fichier autonome (three.js compris) par tools/icones-3d/bion.mjs → partage/jOSIcones3D/.
//   jOSIcones3D.monter(el, { id: 'notifs' })                              un objet modélisé, vivant (glisser le tourne)
//   jOSIcones3D.monter(el, { forme: 'Cube', glyphe: '<rect …/>' })        un cubion, un ploxion… : la forme du xerboxion et son glyphe
//   jOSIcones3D.hydrater(racine)                                          toute icône <svg data-3d="…"> ou <svg data-3d-forme="…"><g data-glyphe>…</g></svg>
import { creerRendu, cageDe, glypheEnVolume, kit } from './scene.js';
import { MODELES, POSE } from './modeles.js';
import { creerIcones3D, physique } from './vivantes.js';

const scene = { creerRendu, cageDe, glypheEnVolume, kit };
let vivantes = null;
const v = () => (vivantes || (vivantes = creerIcones3D({ W: window, charger: async () => scene })));
const api = {
  monter: (el, o) => v().monter(el, o),
  hydrater: (racine) => v().hydrater(racine),
  creerRendu, cageDe, physique, POSE,
  modeles: () => Object.keys(MODELES),
  FORMES: ['Octaèdre', 'Cube', 'Tesseract', 'Penteract', 'Hypersphère 4D', 'Simplexe 4D', 'Tétraèdre', 'Icosaèdre', 'Cylindre', 'Pyramide carrée', 'Prisme hexagonal', 'Bipyramide hexagonale'],
};
if (typeof window !== 'undefined') window.jOSIcones3D = api;
export default api;
