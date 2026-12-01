// @bion vers-devin — tes tsoins et tes gestes, direct à l'akinator : le devin du labo (jOSDevin, servi seul pour ploxi0n) les apprend en direct | api: creerVersDevin, tsoinPourDevin, CLE_KOINS
// ◎ (0.99.97, RS-7, sa capture de l'akinator « 104 gestes appris · 40 tsoins », puis : « surtout envoyer direct les tsoins à l'akinator »).
// Composé, pas rebâti : l'akinator du labo devine avec jOSDevin (/px/bion-app/jOSDevin.js : observer(jeton), apprendre(tsoin), apprendreTout()).
// ploxi0n le charge au lancement, puis :
//   - chaque ploxion ouvert, et l'accueil : observer('px:<id>' | 'accueil')  → il apprend tes gestes EN DIRECT (plus besoin d'ouvrir l'akinator) ;
//   - chaque tsoin (natif, de gestes, un ressenti du tempion, le réveil) : apprendre(tsoin) tout de suite ;
//   - et aussi dans « xb:koins:tsoins » (là où son « apprendre de tes tsoins » relit ceux de l'appareil) : rien ne se perd s'il n'est pas encore là.
// Le modèle reste celui du devin (localStorage « xb:devin », et le boxion du compte « devin/modele », qu'il fusionne lui-même).
export const CLE_KOINS = 'xb:koins:tsoins';
const MAX = 300;

/** un tsoin de l'app → ce que le devin sait lire (le format des tsoins de gestes : il en tire les ploxions) ; null s'il n'y a rien à apprendre */
export function tsoinPourDevin(e) {
  if (!e || typeof e !== 'object') return null;
  if (e.genre === 'gestes' && Array.isArray(e.actions)) return e;   // déjà un tsoin de gestes (src/lot/gestes.js)
  const id = typeof e.ploxion === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(e.ploxion) ? e.ploxion : null;
  if (!id) return null;   // un tsoin sans ploxion ne dit rien au devin (il apprend des suites de ploxions et de boutons)
  const t = Date.parse(e.le || '') || Date.now();
  return { v: 1, genre: 'gestes', nom: String(e.d || e.genre || 'tsoin').slice(0, 80), page: '/px/' + id, debut: new Date(t).toISOString(), duree_ms: 0, etapes: [], actions: [{ t, f: 'aller', args: ['/px/' + id] }], de: 'ploxi0n' };
}

/** source : le labo ; charger : poser le script du devin (false dans les tests) */
export function creerVersDevin({ W = globalThis.window, source = 'https://labo.j0bot.ch', charger = true } = {}) {
  let dernier = null;
  const devin = () => (W && W.jOSDevin) || null;
  const pret = new Promise((ok) => {
    if (devin() || !charger || !W || !W.document) { ok(devin()); return; }
    const s = W.document.createElement('script'); s.src = source + '/px/bion-app/jOSDevin.js'; s.async = true;
    s.onload = () => ok(devin()); s.onerror = () => { s.remove(); ok(null); };
    W.document.head.appendChild(s);
  });
  function garder(ts) {
    try {
      const l = JSON.parse(W.localStorage.getItem(CLE_KOINS) || '[]') || [];
      if (l.some(x => x && x.ts && x.ts.debut === ts.debut && x.ts.nom === ts.nom)) return;
      l.push({ ts, de: 'ploxi0n' }); W.localStorage.setItem(CLE_KOINS, JSON.stringify(l.slice(-MAX)));
    } catch (e) { /* plein, ou privé */ }
  }
  /** un tsoin : gardé (pour « apprendre de tes tsoins ») et appris tout de suite ; → le nombre de gestes appris (0 si le devin n'est pas là) */
  function tsoin(e) {
    const ts = tsoinPourDevin(e); if (!ts) return 0;
    garder(ts);
    const D = devin(); if (!D || typeof D.apprendre !== 'function') { pret.then((d) => { if (d && d.apprendre) { try { d.apprendre(ts); } catch (er) { /* */ } } }); return 0; }
    try { return D.apprendre(ts) || 0; } catch (er) { return 0; }
  }
  /** le ploxion devant (null : l'accueil) : un geste, en direct */
  function voir(id) {
    const j = id ? 'px:' + id : 'accueil'; if (j === dernier) return false;
    const D = devin(); if (!D || typeof D.observer !== 'function') return false;
    dernier = j; try { D.observer(j); return true; } catch (er) { return false; }
  }
  return { pret, tsoin, voir, devin, etat: () => { const D = devin(); try { return D && D.etat ? D.etat() : null; } catch (e) { return null; } } };
}
