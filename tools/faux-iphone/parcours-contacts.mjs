// ◍ (0.99.73) le ploxion Contacts sur le chemin iPhone : PloxiContacts (le plugin tel que le Swift le déclare), la fusion, une fiche, la palette /
export default async function ({ page, ecrire }) {
  const clic = (re) => page.evaluate((s) => { const b = [...document.querySelectorAll('button')].find(x => new RegExp(s, 'i').test(x.textContent)); if (b) b.click(); return !!b; }, re);
  await clic('passer'); await page.waitForTimeout(600); await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'ok'); if (b) b.click(); });
  await page.evaluate(() => window.ploxi0n.routeur.ouvrir('contacts')); await page.waitForTimeout(800);
  await clic('Contacts de l'); await page.waitForTimeout(800);
  const info = await page.evaluate(() => (document.querySelector('[data-ct-info]') || {}).textContent);
  const fiches = await page.evaluate(() => document.querySelectorAll('[data-ct-i]').length);
  await ecrire('ct-01-importes');
  await page.evaluate(() => document.querySelector('[data-ct-i]').click()); await page.waitForTimeout(300);
  const chemins = await page.evaluate(() => [...document.querySelectorAll('[data-ct-ecrire]')].map(b => b.textContent));
  await ecrire('ct-02-fiche');
  const rep = await page.evaluate(() => window.ploxi0n.commande('/maintenant'));
  return { info, fiches, chemins, rep };
}
