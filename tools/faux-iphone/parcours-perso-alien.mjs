// (0.99.68) le xer alien : en mode xerboxion, le perso Minecraft arrive au-dessus de la bande ; un toucher ouvre sa barre en koins ; /sit répond
export default async function ({ page, ecrire, journal }) {
  const r = {};
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /passer/i.test(x.textContent)); if (b) b.click(); });
  await page.evaluate(() => { try { window.ploxi0n.prefs.regler({ mode: 'xerboxion' }); } catch (e) { window.__err = e.message; } });
  await page.waitForTimeout(14000);
  r.perso = await page.evaluate(() => [...document.querySelectorAll('[aria-label^="Perso"]')].map(h => h.getAttribute('aria-label')));
  r.three = await page.evaluate(() => !!window.THREE && window.THREE.REVISION);
  await ecrire('perso-1');
  r.barre = await page.evaluate(() => { const h = document.querySelector('[aria-label^="Perso"]'); if (!h) return 'pas de perso'; const b = h.getBoundingClientRect(), o = { bubbles: true, clientX: b.left + b.width / 2, clientY: b.top + b.height / 2, pointerId: 7 };
    h.dispatchEvent(new PointerEvent('pointerdown', o)); h.dispatchEvent(new PointerEvent('pointerup', o)); return 'touché'; });
  await page.waitForTimeout(800);
  r.koins = await page.evaluate(() => document.querySelectorAll('.px-perso-ba [data-k]').length);
  await ecrire('perso-barre');
  r.sit = await page.evaluate(() => { const i = document.querySelector('.px-perso-ba [data-in]'); if (!i) return 'pas de champ'; i.value = '/sit'; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return (document.querySelector('.px-perso-ba [data-r]') || {}).textContent; });
  r.err = await page.evaluate(() => window.__err || null);
  journal.push(JSON.stringify(r));
  return r;
}
