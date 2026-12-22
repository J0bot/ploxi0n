// ◈ xerxion 1 en ligne de commande : ploxi0n par son xer de texte (src/natif/xerxion.js). Pour Rosa, pour l'agent.
//   node tools/xerxion/xx.mjs 'ploxi-xerxion:http://192.168.1.20:8730#clé'                    regarder
//   node tools/xerxion/xx.mjs '<lien>' ouvrir epsylaeu · toucher 3 · ecrire 2 "horloge" · retour · accueil · defiler bas · chercher horloge · commande "/joue x" · dire "salut"
export function creerMain(lien, { http = fetch } = {}) {
  const m = /^ploxi-xerxion:(http:\/\/[^#\s]+)#(\S+)$/.exec(String(lien || '').trim()); if (!m) throw new Error('un lien ploxi-xerxion:http://…#clé (ploxi0n › xerxion 1 › inviter)'); const h = { Authorization: 'Bearer ' + m[2] }; let vu = null;
  const lire = async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status); return j; };
  return {
    async regarder() { const e = await lire(await http(m[1] + '/xer', { headers: h })); vu = e.vu; return e; }, texte: async () => (await http(m[1] + '/xer?texte=1', { headers: h })).text(),
    async faire(geste, o = {}) { const r = await lire(await http(m[1] + '/xer', { method: 'POST', headers: { ...h, 'Content-Type': 'application/json' }, body: JSON.stringify({ geste, ...(vu != null && /toucher|ecrire/.test(geste) ? { vu } : {}), ...o, regarde: true }) })); if (r.xer) vu = r.xer.vu; return r; },
  };
}
if (process.argv[1] && import.meta.url.endsWith('/' + process.argv[1].split(/[\\/]/).pop())) {
  const [lien, g, a, b] = process.argv.slice(2), X = creerMain(lien); if (g) { await X.regarder(); const r = await X.faire(g, { ouvrir: { id: a }, toucher: { n: +a }, ecrire: { n: +a, texte: b }, defiler: { vers: a || 'bas' }, commande: { texte: a }, chercher: { texte: a || '' }, dire: { texte: a } }[g] || {}); console.log((r.ok ? '✓ ' : '✗ ') + r.dit + '\n'); } console.log(await X.texte());
}
