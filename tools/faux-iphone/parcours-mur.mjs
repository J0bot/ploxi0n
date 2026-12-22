// ⬡ (2.0.4) RIEN DE PERSONNEL NE PART : un iPhone déjà connecté au labo (une installation d'avant), on écrit partout, et on regarde TOUT ce qui a
// voulu sortir : ce que le pont natif a vraiment reçu, et ce que la page a vraiment demandé.
//   node tools/faux-iphone/faux-iphone.mjs http://localhost:4173/ <sortie> --script tools/faux-iphone/parcours-mur.mjs
const SECRET = 'mon-secret-' + Math.random().toString(36).slice(2);
export default async function ({ page, ecrire, appels }) {
  const r = {}, demandes = []; page.on('request', (q) => { if (/j0bot\.ch|xerboxion\.org/.test(q.url())) demandes.push({ url: q.url(), methode: q.method(), corps: q.postData() || '', auth: q.headers().authorization || '' }); });
  // l'installation d'avant : un compte connecté, le mode connecté allumé ; on relance l'app
  await page.evaluate(async () => { const b = window.ploxi0n.boxion; await b.put('compte', 'courant', { jeton: 'jeton-secret-0123456789', compte: { nom: 'Zoé', palier: 'bion' } }); await b.put('reglages', 'mode-connecte', true); await b.del('reglages', 'labo-coupe-v1'); });
  appels.length = 0; await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.ploxi0n && window.ploxi0n.mur && window.ploxi0n.routeur, null, { timeout: 20000 }); await page.waitForTimeout(1500);
  r.connecte = await page.evaluate(() => window.ploxi0n.compte.etat().connecte); r.mur = await page.evaluate(() => (window.ploxi0n.mur.ouvert() ? 'OUVERT' : 'fermé'));
  const tenter = await page.evaluate(async (S) => {
    const t = {}, essai = async (n, f) => { try { const x = await f(); t[n] = x && x.status ? 'réponse ' + x.status : 'ok'; } catch (e) { t[n] = 'retenu'; } };
    await essai('jOSBoxion.save', () => window.jOSBoxion.save('notes', 'a', S)); await essai('tsoin', () => window.jOSTsoin.mark('note', S)); await essai('POST /chat', () => fetch('/chat', { method: 'POST', body: JSON.stringify({ texte: S }) }));
    await essai('POST /notes', () => fetch('/px/notes/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texte: S }) })); await essai('GET ?q=', () => fetch('/px/notes?q=' + S)); await essai('absolu', () => fetch('https://labo.j0bot.ch/px/notes/save', { method: 'POST', body: S }));
    await essai('fichier', () => { const f = new FormData(); f.append('path', '/x'); f.append('file', new Blob([S])); return fetch('/fs/write', { method: 'POST', body: f }); });
    await essai('XHR', () => new Promise((ok, ko) => { const x = new XMLHttpRequest(); x.open('POST', 'https://labo.j0bot.ch/x'); x.onload = ok; x.onerror = ko; x.send(S); }));
    t['tuile'] = window.ploxi0n.mur.permet('https://labo.j0bot.ch/px/tuile/15/1/1.png') ? 'PARTIRAIT' : 'retenue'; return t;
  }, SECRET);
  r.tentatives = tenter; await page.evaluate(() => window.ploxi0n.routeur.ouvrir('reglages-app')); await page.waitForTimeout(9500);   // le temps des envois différés du démarrage (tsoins, santé, usage, réconciliation)
  await page.evaluate(() => { const b = [...document.querySelectorAll('.rg .lien')].find(x => /Réseau/.test(x.textContent)); if (b) b.click(); }); await page.waitForTimeout(400); await ecrire('m-reseau');
  const pont = appels.filter(a => a.p === 'CapacitorHttp' && a.o && /j0bot\.ch|xerboxion\.org/.test(a.o.url || ''));
  r.pontVersLeLabo = [...new Set(pont.map(a => (a.o.method || a.m).toUpperCase() + ' ' + new URL(a.o.url).pathname))]; r.pageVersLeLabo = [...new Set(demandes.map(d => d.methode + ' ' + new URL(d.url).pathname))];
  const tout = JSON.stringify([pont.map(a => a.o), demandes]); r.secretParti = tout.includes(SECRET); r.jetonParti = tout.includes('jeton-secret'); r.retenus = await page.evaluate(() => window.ploxi0n.mur.retenus()); r.journal = await page.evaluate(() => [...new Set(window.ploxi0n.mur.journal().map(x => x.methode + ' ' + x.quoi))]);
  r.garde = await page.evaluate(() => window.jOSBoxion.get('notes', 'a')).then(x => x === SECRET); return r;
}
