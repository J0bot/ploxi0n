// un faux puits pour les essais (tests/puits-*.test.mjs) : ce que sa page expose, et rien de plus
import { JSDOM } from 'jsdom';
export function doigt(W, el, type, x, y, id = 1, t = 0) { const e = new W.Event(type, { bubbles: true, cancelable: true }); Object.assign(e, { clientX: x, clientY: y, pointerId: id }); if (t) Object.defineProperty(e, 'timeStamp', { value: t }); el.dispatchEvent(e); return e; }
export const STATIONS = ['xerboxion', 'bion16', 'bion64', 'cubion', 'machine', 'labo', 'fabrique', 'ville', 'terre', 'soleil', 'galaxie', 'epsylaeu'];
/** le bus, les mondes, le corps qui n'écoute bion-1 que si `sait` ; fait : ce qu'on lui a demandé */
export function faux(sait = true) {
  const { window: W } = new JSDOM('<!doctype html><body><div id="p"><iframe></iframe></div></body>', { url: 'http://localhost/', pretendToBeVisual: true }), boite = W.document.getElementById('p'), cadre = boite.firstChild, w = cadre.contentWindow, oreilles = {}, recus = [], fait = []; let bion = null, sous = null, i = 0, mode = null;
  w.document.body.innerHTML = '<canvas id="v"></canvas>'; w.CONCEPTS = []; const toile = w.document.createElement('i'); w.HUD = { etat: () => ({ lun: 1 }), lunettes: (x) => fait.push('lunettes:' + x), toiles: () => [toile] };
  const P = w.PUITS = { pret: true, largeur: 300, hauteur: 400, dedans: null, camera: { pilote: 'niveaux' }, modules: [{ nom: 'hud' }], ecouter: (e, f) => { (oreilles[e] ||= []).push(f); return () => { oreilles[e] = oreilles[e].filter((x) => x !== f); }; }, dire: (e, x) => { if (e === 'bion') { recus.push(x); if (sait) bion = x.la === false ? null : x; } for (const f of oreilles[e] || []) f(x, { loin: false }); },
    modes: { liste: ['seption', 'vaisseau'], etat: () => ({ actif: mode }), ouvrir: (n) => { mode = n; fait.push('mode:' + n); }, fermer: () => { mode = null; fait.push('ferme'); } }, niveaux: { stations: STATIONS.map((nom) => ({ nom, dit: 'dit ' + nom })), etat: () => ({ nom: STATIONS[i] }), aller: (n) => { i = n; fait.push('aller:' + n); }, bouger: (x) => { fait.push('bouger'); P.bouge = x; } }, corps: { auBord: () => { P.camera.pilote = null; fait.push('bord'); }, get bion() { return { la: !!bion }; } },
    objets: () => [], projeter: () => ({ devant: false }), viser: () => sous, choisir: (id) => fait.push('choisir:' + id), entrer: (id) => { fait.push('entrer:' + id); return true; }, sortir: () => fait.push('sortir') };
  return { W, w, P, boite, cadre, recus, fait, toile, sous: (o) => { sous = o; }, aller: (n) => { i = n; } };
}
