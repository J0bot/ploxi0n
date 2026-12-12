// ⧗ (0.99.105) la machine à tsoins dans l'app : le lien du PC (le QR de xb ordion iphone), ⧗ la machine à tsoins, ses tsoins arrivent
// par la requête native (CapacitorHttp → le PC simulé 192.168.1.20:8755), le wasm les lit ; un clic sur la frise : ce qu'il y avait autour
export default async function ({ page, ecrire }) {
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /passer/i.test(x.textContent)); if (b) b.click(); });
  await page.evaluate(() => localStorage.setItem('ploxi.bion.lien', 'ploxi-bion:http://192.168.1.20:8755#cle-fausse-0123'));
  await page.evaluate(() => window.ploxi0n.routeur.faire('tsoins'));
  const r = {};
  await page.waitForFunction(() => /fichiers de|✗/.test((document.querySelector('.px-natifs [data-etat]') || {}).textContent || ''), null, { timeout: 30000 }).catch(() => {});
  r.etat = await page.evaluate(() => (document.querySelector('.px-natifs [data-etat]') || {}).textContent);
  r.bouton = await page.evaluate(() => !!document.querySelector('.px-natifs [data-tsoins]'));
  await page.waitForTimeout(2500);
  await ecrire('tsoins-01-la-frise');
  const f = await page.$('.px-natifs iframe');
  const b = f && await f.boundingBox();
  if (b) { await page.mouse.click(b.x + 200, b.y + 150); await page.waitForTimeout(1500); }   // dans la frise
  await ecrire('tsoins-02-autour');
  return r;
}
