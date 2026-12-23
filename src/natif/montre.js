// @bion montre — l'Apple Watch : les tsoins dits au poignet se rangent ici, une seule fois ; ce que la montre montre y part | api: creerMontre, pourMontre
// ⌚ (2.2.0, RS-7 23.12 : « une app Apple Watch, ouais, il faut faire ça »). Le natif : ios/App/PloxionMontre (la montre) et PloxiMontre (Plugions.swift). Un tsoin reste dans la file du
// téléphone tant que la page ne l'a pas vraiment gardé : une app coupée au mauvais moment ne perd rien.
import { plugion } from './plugion.js';
const GENRES = new Set(['fait', 'idee', 'note', 'humeur', 'but', 'dodo', 'reveil']);
/** ce que la montre affiche ; ev : les évènements du widget Agenda ; tsoins : les derniers d'abord */
export function pourMontre({ ev = [], tsoins = [], soleil = null, maintenant = Date.now() }) {
  const auj = new Date(maintenant).toDateString(), dates = (t) => Date.parse(t.le) || t.t || 0, coucher = [soleil && soleil.coucher, ...((soleil && soleil.jours) || []).map((j) => j && (j.coucher || j.c))].map((x) => (typeof x === 'number' ? x : Date.parse(x))).filter((x) => Number.isFinite(x) && x > maintenant).sort((a, b) => a - b)[0];
  return { le: maintenant, agenda: ev.slice(0, 8).map((e) => ({ id: String(e.id), titre: String(e.titre || '').slice(0, 80), lieu: String(e.lieu || '').slice(0, 60), debut: e.debut, fin: e.fin || e.debut + 36e5, journee: !!e.journee })),
    nombre: tsoins.filter((t) => new Date(dates(t)).toDateString() === auj).length, dernier: String((tsoins[0] && (tsoins[0].d || tsoins[0].genre)) || '').slice(0, 160), ...(coucher ? { coucher } : {}) };
}
/** enregistrer({ texte, genre, quand }) → le tsoin ; donnees() → ce que pourMontre rend */
export function creerMontre({ W = globalThis.window, enregistrer, donnees, surArrivee = () => {} }) {
  const M = plugion('montre', W); if (!M) return null; let occupe = false, encore = false, der = '', faits = new Set();
  async function relever() {
    if (occupe) { encore = true; return 0; } occupe = true; let n = 0;
    try { do { encore = false; const l = ((await M.lire()) || {}).file || []; for (const x of l) { if (!x || !x.id) continue; if (!faits.has(x.id)) { await enregistrer({ texte: x.tsoin, genre: GENRES.has(x.genre) ? x.genre : 'fait', quand: Number.isFinite(x.le) ? x.le : null }); faits.add(x.id); n++; } await M.vu({ ids: [x.id] }); } } while (encore); } finally { occupe = false; }
    if (n) surArrivee(n); return n;
  }
  async function poser() { const e = await M.etat(); if (!e.app) return false; const d = await donnees(), k = JSON.stringify({ ...d, le: 0 }) + new Date(d.le).toDateString(); if (k === der) return true; const r = await M.poser({ donnees: JSON.stringify(d) }); if (r && r.pose) der = k; return !!(r && r.pose); }
  M.sur('arrive', () => { relever().then(() => poser()).catch(() => {}); }); relever().then(() => poser()).catch(() => {});
  return { relever, poser: () => poser().catch(() => false) };
}
