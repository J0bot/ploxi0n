// ◇ (30.11, RS-7 : « faut améliorer le mode xeroction, pck c'est ce que j'utilise tout le temps ») le xer de xeroction sur le chemin iPhone :
// l'accueil, le koin de gauche ouvert (ses cases, ses trackpads), un ploxion ouvert avec la bande des koins
export default async function ({ page, ecrire }) {
  const passer = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /passer/i.test(x.textContent)); if (b) b.click(); const o = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'ok'); if (o) o.click(); });
  await passer(); await page.waitForTimeout(500);
  await page.evaluate(async () => { const a = (await window.ploxi0n.boxion.get('reglages', 'app')) || {}; await window.ploxi0n.boxion.put('reglages', 'app', { ...a, mode: 'xeroction' }); });
  await page.reload(); await page.waitForTimeout(3000); await passer(); await page.waitForTimeout(500);
  for (const id of ['proche', 'galerie']) { await page.evaluate((i) => window.ploxi0n.routeur.ouvrir(i), id); await page.waitForTimeout(600); await page.evaluate(() => window.ploxi0n.routeur.faire('minimiser')); await page.waitForTimeout(300); }
  await page.evaluate(() => window.ploxi0n.routeur.accueil()); await page.waitForTimeout(1200);
  const r = { mode: await page.evaluate(() => window.ploxi0n.prefs.lire().mode) };
  r.accueil = await page.evaluate(() => ({ koins: !!document.querySelector('[data-koin="gauche"]'), classes: document.documentElement.className.split(' ').filter(c => /px-m-|koin|bande/.test(c)) }));
  await ecrire('xo-01-accueil');
  const k = await page.$('[data-koin="gauche"]');
  if (k) {
    await k.click(); await page.waitForTimeout(700);
    r.cases = await page.evaluate(() => { const c = document.querySelector('[data-cases]:not([hidden])'); if (!c) return null; const b = c.getBoundingClientRect();
      return { l: Math.round(b.left), t: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height), enfants: [...c.children].map(e => { const q = e.getBoundingClientRect(); return e.className.toString().slice(0, 30) + ' ' + Math.round(q.left) + ',' + Math.round(q.top) + ' ' + Math.round(q.width) + '×' + Math.round(q.height); }) }; });
    await ecrire('xo-02-koin-ouvert');
    await page.mouse.click(5, 300); await page.waitForTimeout(500);
  }
  // ▣ l'onglet Portion (par le cylindre des onglets) : le donut de tes ploxions
  const pc = await page.evaluate(() => { const b = [...document.querySelectorAll('.px-xbx .px-cyl .b3__c')].find(x => /portion/i.test(x.textContent)); if (!b) return null; const q = b.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; });
  if (pc) { await page.mouse.click(pc.x, pc.y); await page.waitForTimeout(1500); }
  r.portion = await page.evaluate(() => ({ onglet: (document.querySelector('[data-xbx-onglet].on') || {}).textContent || null, cases: document.querySelectorAll('[data-xbx-portion] .b3__c').length, nom: (document.querySelector('[data-xbx-portion-nom]') || {}).textContent || null }));
  await ecrire('xo-04-portion');
  // les notifs dans le xeroction : leurs sujets en cylindre, la liste en roue
  await page.evaluate(async () => { const N = window.ploxi0n.notifsPx; for (const [t, x] of [['◬ musique', 'Chapters est dans ta file'], ['◈ galerie', '3 photos avec des glyphes'], ['◉ proche', 'xerion-2 est à côté']]) await N.noter({ titre: t, texte: x, source: 'app', sujet: t.split(' ')[1] }); });
  await page.evaluate(() => window.ploxi0n.routeur.ouvrir('notifs')); await page.waitForTimeout(1500);
  r.notifs = await page.evaluate(() => { const h = document.querySelector('.px-hote:not([hidden])'); return { cyl: h ? h.querySelectorAll('.px-cyl .b3__c').length : 0, roue: !!(h && h.querySelector('.px-roue')) }; });
  await ecrire('xo-05-notifs');
  await page.evaluate(() => window.ploxi0n.routeur.ouvrir('galerie')); await page.waitForTimeout(1500);
  r.ploxion = await page.evaluate(() => { const h = document.querySelector('.px-hote:not([hidden])'); const b = document.querySelector('.px-koins-r'); return { hote: h ? Math.round(h.getBoundingClientRect().bottom) : null, bande: b ? Math.round(b.getBoundingClientRect().top) : null, ih: innerHeight }; });
  await ecrire('xo-03-ploxion');
  return r;
}
