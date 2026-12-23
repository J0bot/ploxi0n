// @bion sonnette — le côté téléphone de la sonnette d'un boxion (docs/SONNETTE.md) : se déclarer, écouter, envoyer une note ou un signal | api: creerSonnetteApp
// 🔔 (2.2.0, RS-7 23.12 : « c'est la notification, ouais, il faut faire ça. Le projet Firebase, c'est mort »). L'app ouverte écoute elle-même ; fermée, l'iPhone est réveillé
// par Apple (le boxion a la clé), et Android garde l'écoute ouverte (SonnetteService). Tout passe par TON boxion : ni le labo, ni Google.
const R = '/px/boxion/sonnette';
/** appel(methode, chemin, corps, { delai }) → { status, data } : le premier boxion à soi, ou null ; surMessage(m) ; visible() : l'app est devant */
export function creerSonnetteApp({ appel, id, nom = () => '', plateforme = 'web', jetons = () => ({}), surMessage = () => {}, surN = () => {}, visible = () => true, attente = 25, dormir = (ms) => new Promise((ok) => setTimeout(ok, ms)), maintenant = () => Date.now() }) {
  let n = null, vivant = false, tour = 0, etat = 'éteinte', ice = [], appareils = []; const vus = new Set();
  const dire = async (m, c, x, o) => { const r = await appel(m, R + c, x, o); if (!r) throw new Error('pas de boxion à toi'); if (r.status === 404 && c !== '/envoyer' && !/ecoute/.test(c)) throw new Error('ce boxion n\'a pas encore de sonnette'); if (r.status < 200 || r.status >= 300) throw Object.assign(new Error((r.data && r.data.message) || 'le boxion répond ' + r.status), { status: r.status }); return r.data || {}; };
  async function declarer() { const d = await dire('POST', '/appareils', { id, nom: String(nom() || 'mon téléphone').slice(0, 40), plateforme, ...jetons() }); ice = Array.isArray(d.ice) ? d.ice : []; if (n == null) n = +d.n || 0; etat = 'à l\'écoute'; return d; }
  async function lister() { appareils = ((await dire('GET', '/appareils')).appareils || []).filter((a) => a && a.id !== id); return appareils; }
  const recevoir = (l) => { for (const m of l || []) { if (!m || vus.has(m.n)) continue; vus.add(m.n); if (vus.size > 500) vus.delete(vus.values().next().value); try { surMessage(m); } catch (e) { /* un message cassé ne coupe pas l'écoute */ } } };
  async function boucle(moi) {
    let rate = 0;
    while (vivant && moi === tour) {
      if (!visible()) { await dormir(1500); continue; }   // cachée : c'est au natif d'écouter
      try { if (n == null) await declarer(); const d = await dire('GET', '/ecoute?id=' + encodeURIComponent(id) + '&de=' + n + '&attente=' + attente, null, { delai: (attente + 10) * 1000 }); if (moi !== tour) return; if (Number.isFinite(d.n) && d.n !== n) { n = d.n; surN(n); } recevoir(d.l); rate = 0; etat = 'à l\'écoute'; if (!d.l || !d.l.length) await dormir(200); }
      catch (e) { if (e.status === 404) n = null; etat = String((e && e.message) || e); rate++; await dormir(Math.min(60e3, 1000 * 2 ** Math.min(6, rate))); }
    }
  }
  return { id, declarer, lister, recevoir, envoyer: (a, m) => dire('POST', '/envoyer', { ...m, a, de: id }), ice: () => ice, etat: () => etat, appareils: () => appareils, le: maintenant,
    demarrer() { if (vivant) return; vivant = true; boucle(++tour); }, arreter() { vivant = false; tour++; etat = 'éteinte'; }, oublier: () => { vivant = false; tour++; etat = 'éteinte'; return dire('POST', '/oublier', { id }).catch(() => {}); }, actif: () => vivant };
}
