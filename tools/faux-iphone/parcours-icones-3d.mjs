// ◆ (0.99.85, RS-7 : « qu'on puisse tourner les app en 3d ») l'accueil du xerion : les objets 3D deviennent vivants (WebGL), un glissé tourne la
// cloche sans ouvrir Notifs, elle revient à sa pose, un toucher l'ouvre
export default async function ({ page, ecrire }) {
  const clic = (re) => page.evaluate((s) => { const b = [...document.querySelectorAll('button')].find(x => new RegExp(s, 'i').test(x.textContent)); if (b) b.click(); return !!b; }, re);
  await clic('passer'); await page.waitForTimeout(800); await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'ok'); if (b) b.click(); });
  await page.waitForTimeout(3000);
  const r = await page.evaluate(() => ({ webgl: !!window.WebGLRenderingContext, svg3d: document.querySelectorAll('.px-xerion svg[data-3d]').length, vivantes: document.querySelectorAll('.px-xerion canvas.px-3d').length }));
  await ecrire('v-01-accueil');
  // (méga tsoin du xer) l'accueil du xerion est le donut : les icônes vivantes sont dans la liste « tous les ploxions », qu'on ouvre
  await page.evaluate(() => { const t = document.querySelector('[data-xr-tout]'); if (t) t.open = true; const c = document.querySelector('[data-xr-tout] canvas[data-3d-vivant="notifs"]') || document.querySelector('[data-xr-tout] canvas.px-3d'); if (c) c.scrollIntoView({ block: 'center' }); });
  await page.waitForTimeout(400);
  // glisser sur la cloche des notifs
  const b = await page.evaluate(() => { const c = document.querySelector('[data-xr-tout] canvas[data-3d-vivant="notifs"]') || document.querySelector('[data-xr-tout] canvas.px-3d'); if (!c) return null; const q = c.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, id: c.getAttribute('data-3d-vivant') }; });
  r.cible = b;
  if (b) {
    await page.mouse.move(b.x, b.y); await page.mouse.down();
    for (let i = 1; i <= 8; i++) { await page.mouse.move(b.x + i * 9, b.y + i * 1.5); await page.waitForTimeout(16); }
    await ecrire('v-02-tourne'); await page.mouse.up(); await page.waitForTimeout(250);
    r.apresGlisse = await page.evaluate(() => ({ courant: window.ploxi0n.routeur.courant(), actives: window.ploxi0n.icones3D.actives() }));
    await page.waitForTimeout(3500);
    r.repos = await page.evaluate(() => window.ploxi0n.icones3D.actives());
    // un toucher ouvre
    await page.mouse.click(b.x, b.y); await page.waitForTimeout(1500);
    r.apresToucher = await page.evaluate(() => window.ploxi0n.routeur.courant());
  }
  return r;
}
