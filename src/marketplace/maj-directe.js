// ⟳ LES PLOXIONS À JOUR TOUT DE SUITE (0.99.83, RS-7 29.11 « surtout pour ploxi0n, va falloir améliorer tout ça » ; RS-1 coord #3386 : « les
// ploxions du labo ne se mettent pas à jour à temps, RS-7 voyait la musique d'il y a 20 min »). Les mises à jour complètes (mises-a-jour.js : le
// changelog, les bions, les dépendances) passent toutes les 6 h ; entre deux, ceci : toutes les 2 min, app visible et en ligne, une seule petite
// requête (GET /px/versions.json?ids=… : la version du code de chaque ploxion installé, la même que celle du xer du labo, public/js/maj-direct.js).
// Ce qui a changé depuis la dernière fois est relu (depot.aJour, forcé, seulement ceux-là) ; un ploxion ouvert se recharge (routeur.rafraichir :
// jamais pendant qu'on écrit dedans, sinon à sa fermeture). La première fois, les versions sont seulement notées (le grand contrôle s'occupe du reste).
// boxion_local « marketplace/versions-labo » = { id: version }.
export const MAJ_DIRECTE_MS = 120e3;

export function creerMajDirecte({ W = globalThis.window, depot, boxion, http, source, routeur = () => null, signaler = () => {}, apres = async () => {}, enLigne = () => W.navigator.onLine !== false, intervalle = MAJ_DIRECTE_MS }) {
  let enCours = null, minuteur = null;
  async function versions(ids) {
    const r = await http.get(source + '/px/versions.json?ids=' + ids.map(encodeURIComponent).join(','), { headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' } });
    if (r.status !== 200) return null;
    const d = JSON.parse(r.texte || '{}'); return d && typeof d.ploxions === 'object' ? d.ploxions : null;
  }
  /** une vérification ; rend les ids mis à jour */
  function verifier() {
    if (enCours) return enCours;
    enCours = (async () => {
      if (!enLigne()) return [];
      const installes = await depot.liste().catch(() => []); if (!installes.length) return [];
      const ouverts = (routeur() && routeur().ouverts) ? routeur().ouverts() : [];
      const ids = [...new Set([...ouverts.filter(i => installes.includes(i)), ...installes])].filter(i => /^[a-z0-9][a-z0-9-]{0,39}$/.test(i)).slice(0, 40);
      const v = await versions(ids).catch(() => null); if (!v) return [];
      const avant = (await boxion.get('marketplace', 'versions-labo').catch(() => null)) || {};
      const changes = ids.filter(id => v[id] && avant[id] && avant[id] !== v[id]);
      let mis = [];
      if (changes.length) {
        const res = await depot.aJour({ ids: changes, forcer: true }).catch(() => []);
        mis = res.filter(x => x.etat === 'mis-a-jour').map(x => x.id);
        // une version vue mais pas relue (une erreur réseau) : on la retentera la prochaine fois
        for (const id of changes) if (!mis.includes(id)) delete v[id];
      }
      await boxion.put('marketplace', 'versions-labo', { ...avant, ...v }).catch(() => {});
      if (mis.length) {
        try { await apres(mis); } catch (e) { /* l'accueil se redessine */ }
        const R = routeur(); let recharges = 0; if (R && R.rafraichir) for (const id of mis) { if (R.rafraichir(id) === 'recharge') recharges++; }
        signaler('⟳ ' + mis.slice(0, 3).join(', ') + (mis.length > 3 ? '…' : '') + ' : la nouvelle version' + (recharges ? ', rechargée' : ''));
      }
      return mis;
    })().finally(() => { enCours = null; });
    return enCours;
  }
  function demarrer({ attente = 30e3 } = {}) {
    const tic = () => { if (!W.document.hidden) verifier().catch(() => {}); };
    W.setTimeout(tic, attente); minuteur = W.setInterval(tic, intervalle);
    W.document.addEventListener('visibilitychange', () => { if (!W.document.hidden) verifier().catch(() => {}); });
  }
  function arreter() { if (minuteur) W.clearInterval(minuteur); minuteur = null; }
  return { verifier, demarrer, arreter };
}
