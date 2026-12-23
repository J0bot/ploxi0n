// @bion proche-garde — ne pas nuire dans Proche : les insultes voilées, un message signalé disparaît et son auteur est bloqué | api: voiler, creerGarde
// ⚑ (2.0.9) L'App Store le demande à toute app où des gens s'écrivent (règle 1.2) : filtrer, signaler, bloquer, joindre quelqu'un. Proche n'a pas de
// serveur, donc personne ne lit rien à ta place : le filtre et le signalement se passent sur ton téléphone, et rien ne part.
// Des racines, pas une liste savante : les injures qui visent les gens pour ce qu'ils sont, et les menaces de mort les plus courantes (fr, en).
const RACINES = ['negr[eo]s?', 'nigg(?:er|a)s?', 'bougnoul\\w*', 'bicots?', 'youpins?', 'chinetoqu\\w*', 'p[eé]d[eé]s?', 'tap?ettes?', 'gouin\\w*', 'fagg?ots?', 'trann(?:y|ies)', 'mongol(?:ien\\w*|s)?', 'retards?', 'salopes?', 'putes?', 'whores?', 'sluts?', 'cunts?', 'kys', 'kill yourself', 'su[iï]cide[- ]toi', 'va (?:te )?(?:crever|pendre)', 'je vais te (?:tuer|buter|violer)'];
const MOTS = new RegExp('(^|[^\\p{L}\\p{N}])(' + RACINES.join('|') + ')(?![\\p{L}\\p{N}])', 'giu');
/** le texte, ses insultes voilées */
export const voiler = (t) => String(t == null ? '' : t).replace(MOTS, (_, a, m) => a + '•'.repeat(Math.min(6, m.length)));

/** le filtre (allumé ou non) et les messages signalés, gardés sur le téléphone */
export function creerGarde({ boxion = null, defaut = false } = {}) {
  let filtre = !!defaut; const caches = new Set();
  const pret = boxion ? boxion.get('reglages', 'proche-garde').then((v) => { if (v && typeof v === 'object') { if (typeof v.filtre === 'boolean') filtre = v.filtre; for (const id of v.caches || []) caches.add(id); } }).catch(() => {}) : Promise.resolve();
  const garder = () => { if (boxion) boxion.put('reglages', 'proche-garde', { filtre, caches: [...caches].slice(-300) }).catch(() => {}); };
  return { pret, filtre: () => filtre, regler(v) { filtre = !!v; garder(); return filtre; }, texte: (t) => (filtre ? voiler(t) : t), cache: (id) => caches.has(id), signaler(id) { if (id) { caches.add(id); garder(); } } };
}
