// ◆ (méga tsoin, marches 2 à 4) le xerion habille les ploxions : la galerie et les notifs, leurs puces en cylindre (chaque case clique le vrai
// bouton) ; la liste des notifs en roue sans bout, le « + » dedans ; le relief des pages (coins vifs, contours fantômes)
export default async function ({ page, ecrire }) {
  const clic = (re) => page.evaluate((s) => { const b = [...document.querySelectorAll('button')].find(x => new RegExp(s, 'i').test(x.textContent)); if (b) b.click(); return !!b; }, re);
  await clic('passer'); await page.waitForTimeout(600); await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'ok'); if (b) b.click(); });
  await page.waitForTimeout(1200);
  const r = {};
  // la galerie
  await page.evaluate(() => window.ploxi0n.routeur.ouvrir('galerie')); await page.waitForTimeout(1800);
  const cyl = () => page.evaluate(() => { const c = document.querySelector('.px-cyl'); return { cases: c ? c.querySelectorAll('.b3__c').length : 0, cachee: !!document.querySelector('.px-cyl-cache'), devant: (document.querySelector('.px-cyl .b3__c.on') || {}).textContent || null,
    puce: (document.querySelector('[data-gl-puce].on,[data-nt-sujet].on') || {}).textContent || null, rayon: getComputedStyle(document.querySelector('.px-page button:not(.b3__c)') || document.body).borderTopLeftRadius }; });
  r.galerie = await cyl();
  await ecrire('h-01-galerie');
  const v = await page.evaluate(() => { const b = [...document.querySelectorAll('.px-cyl .b3__c')].find(x => /vid/i.test(x.textContent)); if (!b) return null; const q = b.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; });
  if (v) { await page.mouse.click(v.x, v.y); await page.waitForTimeout(900); }
  r.galerieApres = await cyl();
  await ecrire('h-02-galerie-videos');
  // les notifs : d'abord vide (la liste reste à plat), puis des notifs (la roue)
  await page.evaluate(() => window.ploxi0n.routeur.ouvrir('notifs')); await page.waitForTimeout(1800);
  r.vide = await page.evaluate(() => ({ roue: !!document.querySelector('.px-hote:not([hidden]) .px-roue'), plus: !!document.querySelector('.px-hote:not([hidden]) .px-roue-plus') }));
  await page.evaluate(async () => { const N = window.ploxi0n.notifsPx; const l = [['◬ musique', 'Chapters est dans ta file', 'musique'], ['◈ galerie', '3 photos avec des glyphes', 'galerie'], ['⧗ tsoins', 'le voyage d\'hier, 12 notes', 'journal-tsoins'], ['◇ coord', 'RS-4 : le réplica attend', 'coord'], ['⌖ mappion', 'un évent ce soir', 'mappion'], ['◉ proche', 'xerion-2 est à côté', 'proche']];
    for (const [t, x, o] of l) await N.noter({ titre: t, texte: x, source: 'app', sujet: t.split(' ')[1], ouvrir: o }); });
  await page.waitForTimeout(800);
  const cylVu = () => page.evaluate(() => { const h = document.querySelector('.px-hote:not([hidden])') || document; const c = h.querySelector('.px-cyl'); return { cases: c ? c.querySelectorAll('.b3__c').length : 0, cachee: !!h.querySelector('.px-cyl-cache'), devant: (h.querySelector('.px-cyl .b3__c.on') || {}).textContent || null }; });
  r.notifs = await cylVu();
  r.roue = await page.evaluate(() => { const l = document.querySelector('.px-hote:not([hidden]) .px-roue'); return l ? { cartes: l.children.length, plus: !!l.querySelector('.px-roue-plus'), devant: (l.querySelector('.px-roue-devant') || {}).textContent || null } : null; });
  await ecrire('h-03-notifs');
  const q = await page.evaluate(() => { const l = document.querySelector('.px-hote:not([hidden]) .px-roue'); if (!l) return null; const b = l.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  if (q) {
    await page.mouse.move(q.x, q.y); await page.mouse.down(); for (let i = 1; i <= 10; i++) { await page.mouse.move(q.x, q.y - i * 7.5); await page.waitForTimeout(16); } await page.mouse.up(); await page.waitForTimeout(600);
    r.roueApres = await page.evaluate(() => (document.querySelector('.px-hote:not([hidden]) .px-roue .px-roue-devant') || {}).textContent || null);
    await ecrire('h-04-notifs-roue');
    // un toucher sur la carte de devant : le ploxion de la notif s'ouvre
    const c = await page.evaluate(() => { const d = document.querySelector('.px-hote:not([hidden]) .px-roue .px-roue-devant'); if (!d || d.classList.contains('px-roue-plus')) return null; const b = d.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    if (c) { await page.mouse.click(c.x, c.y); await page.waitForTimeout(1200); r.ouvertDepuisRoue = await page.evaluate(() => window.ploxi0n.routeur.courant()); }
  }
  return r;
}
