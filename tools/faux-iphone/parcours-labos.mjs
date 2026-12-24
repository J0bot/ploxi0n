// ⬡ (2.2.1) LE LABO TOMBE : un iPhone connecté, labo coupé depuis la panne ; on le rallume d'un geste, le premier meurt, un vrai autre labo reçoit tout, l'app continue, le premier revient et rattrape.
//   node tools/faux-iphone/faux-iphone.mjs http://localhost:4173/ <sortie> --script tools/faux-iphone/parcours-labos.mjs
import { creerFauxBoxion } from '../boxion/faux-boxion.mjs';
const A = 'https://labo.j0bot.ch', B = 'https://www.xerboxion.org', JETON = 'jeton-du-compte-0123';
export default async function ({ page, ecrire, appels }) {
  const r = {}, erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message).slice(0, 160)));
  const etat = { [A]: null, [B]: null }, X = { [A]: creerFauxBoxion({ id: 'A', cle: JETON, style: 'php' }), [B]: creerFauxBoxion({ id: 'B', cle: JETON }) }, recus = [];
  const serveur = (o) => (q, u, methode) => {
    const j = (status, d) => ({ status, data: typeof d === 'string' ? d : JSON.stringify(d), headers: { 'Content-Type': 'application/json' }, url: q.url }), jeton = (/^Bearer (.+)$/.exec((q.headers || {}).Authorization || '') || [])[1]; recus.push({ o, methode, p: u.pathname, jeton, h: q.headers });
    if (etat[o] === 'mort') throw new Error('Could not connect to the server.');
    if (u.pathname === '/api/app/moi') return jeton === JETON ? j(200, { compte: { nom: 'Zoé', palier: 'bion' } }) : j(401, { message: 'Unauthenticated.' });
    if (u.pathname.startsWith('/px/boxion/') && !u.pathname.includes('/file')) { const x = X[o].repondre(methode, u.pathname + u.search, typeof q.data === 'string' ? JSON.parse(q.data || '{}') : q.data || {}, jeton); return j(x.status, x.data); }
    if (u.pathname === '/qui') return j(200, { ici: o }); return null;
  };
  globalThis.fauxLabos = { [A]: serveur(A), [B]: serveur(B) };
  for (let i = 0; i < 3; i++) X[A].repondre('POST', '/px/boxion/save', { ns: 'notes', key: 'vieux' + i, data: 'au labo ' + i }, JETON);
  const relancer = async () => { await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.ploxi0n && window.ploxi0n.routeur && window.ploxi0n.labos, null, { timeout: 25000 }); };
  // l'installation d'aujourd'hui : un compte, le labo coupé, une note écrite pendant la coupure
  await page.evaluate(async (J) => { const b = window.ploxi0n.boxion; await b.put('compte', 'courant', { jeton: J, compte: { nom: 'Zoé', palier: 'bion' } }); await b.put('reglages', 'mode-connecte', false); await window.jOSBoxion.save('notes', 'coupure', 'écrite sans labo'); }, JETON);
  await relancer(); recus.length = 0; const jusqua = async (f, ms = 20000) => { for (let i = 0; i < ms / 200; i++) { if (await f()) return true; await page.waitForTimeout(200); } return false; };
  for (let i = 0; i < 40 && !(await page.$('.px-edition')); i++) { await page.evaluate(() => { const v = document.querySelector('.px-voile:not(.px-edition),.px-guide,.px-tuto'); if (v) v.remove(); }); await page.waitForTimeout(400); }
  r.carte = await page.evaluate(() => (document.querySelector('.px-edition') || {}).textContent || null); await ecrire('l-1-de-retour');
  r.avantLeGeste = { ouvert: await page.evaluate(() => window.ploxi0n.mur.ouvert()), jetonParti: recus.some((x) => x.jeton), documentsAuLabo: X[A].docs.size };
  await page.click('[data-ed="allumer"]'); r.rattrape = await jusqua(() => X[A].contenu('notes', 'coupure') === 'écrite sans labo');
  for (const k of ['vieux0', 'vieux1']) await page.evaluate((k) => window.jOSBoxion.load('notes', k), k);   // ceux-là, ce téléphone les a ouverts
  await page.evaluate(() => window.ploxi0n.mesBoxions.accorder({ fort: true })); r.tantQuilSert = X[B].docs.size + ' document ailleurs';
  r.toujoursVisible = await page.evaluate(() => window.jOSBoxion.load('notes', 'coupure').then((d) => d && d.data));
  const ici = () => page.evaluate(() => fetch('/qui').then((x) => x.json()).then((x) => x.ici || x.message)); r.sertAvant = await ici();
  await page.evaluate(() => { const x = document.querySelector('.px-xerminal'); if (x) x.remove(); return window.ploxi0n.routeur.ouvrir('reglages-app'); }); await page.waitForTimeout(700); const reseau = async (n) => { await page.evaluate(() => { const b = [...document.querySelectorAll('.rg .lien')].find((x) => /Réseau/.test(x.textContent)); if (b) b.click(); }); await page.waitForTimeout(400); await page.evaluate(() => { const b = document.querySelector('[data-a="labos"]'); if (b) b.click(); }); await page.waitForTimeout(2500); await ecrire(n); return page.evaluate(() => [...document.querySelectorAll('.rg .l')].filter((x) => /xerboxion\.org|labo\.j0bot\.ch/.test(x.textContent)).map((x) => x.textContent.slice(0, 130))); };
  r.reglages = await reseau('l-2-les-labos');
  etat[A] = 'mort'; await page.waitForTimeout(4500); const t0 = Date.now(); r.sertPendant = await ici(); r.basculeEnMs = Date.now() - t0; r.lautreRecoit = await jusqua(() => X[B].contenu('notes', 'vieux1') === 'au labo 1' && X[B].contenu('notes', 'coupure') === 'écrite sans labo'); await ecrire('l-3-le-relais');
  await page.evaluate(() => window.jOSBoxion.save('notes', 'pendant', 'la panne')); r.ecritPendant = (await jusqua(() => X[B].contenu('notes', 'pendant') === 'la panne')) && 'chez l\'autre'; r.luPendant = await page.evaluate(() => window.jOSBoxion.load('notes', 'vieux1').then((d) => d && d.data)); r.imagesVont = await page.evaluate(() => { const i = document.createElement('img'); i.src = 'https://labo.j0bot.ch/img/x.png'; document.body.appendChild(i); return new Promise((ok) => setTimeout(() => { ok(i.getAttribute('src')); i.remove(); }, 200)); });
  await relancer(); await page.waitForTimeout(2500); r.relancee = { connecte: await page.evaluate(() => window.ploxi0n.compte.etat().connecte), sert: await ici() };
  etat[A] = null; await page.waitForTimeout(4500); await page.evaluate(() => window.ploxi0n.labos.revenir()); r.sertApres = await ici(); r.ilRattrape = await jusqua(() => X[A].contenu('notes', 'pendant') === 'la panne');
  const cles = (x) => [...x.docs.keys()].filter((k) => !/temoin|notes__vieux2/.test(k)).sort(); r.identiques = await jusqua(() => JSON.stringify(cles(X[A])) === JSON.stringify(cles(X[B])) && cles(X[A]).length >= 4); r.jamaisOuvert = { A: X[A].contenu('notes', 'vieux2'), B: X[B].contenu('notes', 'vieux2') || 'pas là : seul le serveur peut le recopier' }; r.documents = cles(X[A]).length; if (!r.identiques) r.ecart = { seulementA: cles(X[A]).filter((k) => !X[B].docs.has(k)), seulementB: cles(X[B]).filter((k) => !X[A].docs.has(k)) };
  r.enteteSorti = recus.some((x) => JSON.stringify(x.h || {}).toLowerCase().includes('x-px-labo')); r.erreurs = erreurs; globalThis.fauxLabos = null; return r;
}
