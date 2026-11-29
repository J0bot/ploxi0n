// ◆ (méga tsoin du xer) l'accueil du xerion en xer de portion : le donut monté (jOSBande3D), la grille cachée, le nom de devant ; glisser à gauche
// change de famille, glisser en haut change de ploxion ; un toucher sur la case de devant l'ouvre ; chercher cache le donut
export default async function ({ page, ecrire }) {
  const clic = (re) => page.evaluate((s) => { const b = [...document.querySelectorAll('button')].find(x => new RegExp(s, 'i').test(x.textContent)); if (b) b.click(); return !!b; }, re);
  await clic('passer'); await page.waitForTimeout(800); await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'ok'); if (b) b.click(); });
  await page.waitForTimeout(3000);
  const etat = () => page.evaluate(() => { const h = document.querySelector('[data-xr-portion]'), g = document.querySelector('[data-xr-devant]'), on = document.querySelector('.b3__c.on');
    return { monte: !!(h && h.hasAttribute('data-monte')), cases: document.querySelectorAll('.px-xr-portion .b3__c').length, grilleCachee: !!(g && g.hidden), devant: on && on.getAttribute('aria-label'),
      nom: (document.querySelector('[data-xr-portion-nom]') || {}).textContent, images: document.querySelectorAll('.px-xr-portion .b3__c image').length }; });
  const r = { debut: await etat() };
  await ecrire('p-01-accueil');
  const q = await page.evaluate(() => { const h = document.querySelector('[data-xr-portion]'); if (!h) return null; const b = h.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
  if (q) {
    const glisse = async (dx, dy) => { await page.mouse.move(q.x, q.y); await page.mouse.down(); for (let i = 1; i <= 10; i++) { await page.mouse.move(q.x + dx * i / 10, q.y + dy * i / 10); await page.waitForTimeout(16); } await page.mouse.up(); await page.waitForTimeout(500); };
    await glisse(0, -64); r.apresHaut = await etat(); await ecrire('p-02-tube');
    await glisse(-72, 0); r.apresGauche = await etat(); await ecrire('p-03-anneau');
    await glisse(72, 0); await glisse(0, 64);
    r.retour = await etat();
    // un toucher sur la case de devant l'ouvre
    const c = await page.evaluate(() => { const on = document.querySelector('.b3__c.on'); if (!on) return null; const b = on.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    if (c) { await page.mouse.click(c.x, c.y); await page.waitForTimeout(1500); r.ouvert = await page.evaluate(() => window.ploxi0n.routeur.courant()); }
  }
  return r;
}
