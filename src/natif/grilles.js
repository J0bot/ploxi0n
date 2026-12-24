// ▤ (2.3.2, l'audit des 732 ploxions) UNE GRILLE QUI DÉFILE N'ÉCRASE PLUS SES RANGÉES. 41 ploxions du labo ont une grille « display:grid; overflow:auto » : au labo la
// page entière grandit avec elle ; dans l'app le ploxion a la hauteur de l'écran, la grille a donc une hauteur, et ses rangées « auto » se tassent jusqu'à rien dès
// qu'une case a overflow:hidden (3D files : 221 objets en 221 traits). minmax(max-content,auto) : jamais plus petite que ce qu'elle contient, et elle s'étire
// encore quand il y a de la place. On corrige la RÈGLE, une fois par feuille : aucun élément parcouru, rien à refaire quand la liste change.
const DEFILE = /auto|scroll/;
export function regleEcrasante(s) {
  if (!s || !/^(inline-)?grid$/.test(s.display) || !DEFILE.test(s.overflowY || s.overflow || '')) return false;
  return !(s.gridTemplateRows && s.gridTemplateRows !== 'none') && !(s.gridTemplateAreas && s.gridTemplateAreas !== 'none') && !(s.gridAutoRows && s.gridAutoRows !== 'auto') && !/column/.test(s.gridAutoFlow || '');
}
/** une colonne centrée plus haute que l'écran débordait vers le HAUT, là où rien ne défile (akinator : ses premiers boutons sous l'encoche, hors d'atteinte) :
 *  « safe center » centre tant que ça tient, et part du haut sinon ; un moteur qui ne connaît pas le mot garde l'ancien */
export const colonneCentree = (s) => !!s && /^(inline-)?flex$/.test(s.display) && /^column/.test(s.flexDirection || '') && s.justifyContent === 'center';
function corriger(regles) { let n = 0; for (const r of regles || []) { if (r.style && regleEcrasante(r.style)) { r.style.gridAutoRows = 'minmax(max-content,auto)'; n++; } else if (r.style && colonneCentree(r.style)) { r.style.justifyContent = 'safe center'; n++; } else if (r.cssRules && !r.style) n += corriger(r.cssRules); } return n; }

/** suit les feuilles <style> des ploxions et de leurs bions (celles de l'app, en <link>, ne bougent pas) */
export function installerGrilles(W) {
  const D = W.document, vues = new WeakMap(); let prevu = 0;
  const passer = () => { prevu = 0; for (const e of D.querySelectorAll('style')) { const t = (e.textContent || '').length; if (vues.get(e) === t) continue; vues.set(e, t); if (!/grid|justify-content/.test(e.textContent)) continue; try { corriger(e.sheet && e.sheet.cssRules); } catch (x) { /* une feuille illisible */ } } };
  const prevoir = () => { if (!prevu) prevu = (W.requestAnimationFrame || W.setTimeout)(passer); };
  const o = new W.MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n.nodeName === 'STYLE' || (n.nodeType === 1 && n.firstElementChild && n.querySelector('style'))) return prevoir(); });
  o.observe(D.documentElement, { childList: true, subtree: true }); passer(); return { passer, arreter: () => o.disconnect() };
}
