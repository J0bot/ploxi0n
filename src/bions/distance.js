// @bion distance — mesurer la distance jusqu'à un ami, au centimètre (la puce UWB), quand il a dit oui | api: creerDistance
// ⟷ (2.2.0) A demande, B voit « veut mesurer la distance » et accepte ou non ; alors seulement chacun donne son jeton à l'autre par Proche, et les deux mesurent. L'un ferme, c'est fini pour les
// deux. Rien n'est gardé, et rien ne passe par internet : le jeton voyage de téléphone à téléphone. plugin() → le plugion « distance », ou null ; envoyer(id, d) → Proche.
import { fleche } from './autour.js';
export function creerDistance({ plugin, envoyer, surChange = () => {}, surMesure = () => {}, maintenant = () => Date.now() }) {
  const l = new Map(); let offs = null;   // id → { etat: 'demande' | 'recu' | 'mesure', leur, metres, angle, t }
  const brancher = () => { const D = plugin(); if (offs || !D) return; offs = [D.sur('distance', (m) => { const x = m && l.get(m.qui); if (!x) return; if (Number.isFinite(m.metres)) x.metres = m.metres; x.angle = Number.isFinite(m.angle) ? m.angle : null; x.t = maintenant(); surMesure(m.qui, x); }), D.sur('perdu', (m) => { if (m && l.has(m.qui)) { if (m.raison) { l.delete(m.qui); surChange(); } else { const x = l.get(m.qui); x.metres = null; surMesure(m.qui, x); } } })]; };
  const jeton = async (id) => (await plugin().jeton({ qui: id })).jeton;
  async function demander(id) { brancher(); l.set(id, { etat: 'demande' }); surChange(); envoyer(id, { q: 'demande' }); }
  async function accepter(id) { const x = l.get(id); if (!x || x.etat !== 'recu') return; brancher(); x.etat = 'mesure'; surChange(); envoyer(id, { q: 'jeton', j: await jeton(id) }); }
  function finir(id, dire = true) { if (!l.has(id)) return; l.delete(id); const D = plugin(); if (D) D.fin({ qui: id }).catch(() => {}); if (dire) envoyer(id, { q: 'fin' }); surChange(); }
  async function recevoir(id, d) {
    if (!d || typeof d !== 'object') return; const D = plugin(), x = l.get(id);
    if (d.q === 'fin') { finir(id, false); return; } if (!D) { if (d.q === 'demande') envoyer(id, { q: 'fin' }); return; }
    if (d.q === 'demande') { if (!x) { l.set(id, { etat: 'recu' }); surChange(); } return; }
    // un jeton n'est écouté que de quelqu'un à qui on a demandé, ou dit oui
    if (d.q === 'jeton' && x && x.etat !== 'recu' && typeof d.j === 'string' && d.j.length < 4000) { try { if (x.etat === 'demande') { x.etat = 'mesure'; envoyer(id, { q: 'jeton', j: await jeton(id) }); } await D.suivre({ qui: id, jeton: d.j }); surChange(); } catch (e) { x.erreur = String((e && e.message) || e); surChange(); } }
  }
  return { demander, accepter, finir, recevoir, etat: (id) => l.get(id) || null, perdu: (id) => finir(id, false), tout: () => [...l.keys()] };
}
/** 1.234 → « 1,23 m » ; 0.4 → « 40 cm » ; l'angle → une flèche */
export const direDistance = (x) => (!x || !Number.isFinite(x.metres) ? '…' : (x.metres < 1 ? Math.round(x.metres * 100) + ' cm' : x.metres.toFixed(x.metres < 10 ? 2 : 1).replace('.', ',') + ' m') + (Number.isFinite(x.angle) ? ' ' + fleche(x.angle, 0) : ''));
