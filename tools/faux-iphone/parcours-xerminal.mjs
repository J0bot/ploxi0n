// △ (0.99.103) le xerminal au départ : il est là au lancement, xb liste en grille, xb xer le ferme sur l'accueil, /xb le rouvre
export default async function ({ page, ecrire, journal }) {
  const r = {};
  await page.waitForTimeout(1500);
  r.auDepart = await page.evaluate(() => !!document.querySelector('.px-xerminal'));
  await ecrire('xerminal-depart');
  r.grille = await page.evaluate(() => { const g = document.querySelector('.px-xerminal .px-xt-liste'); return g ? g.querySelectorAll('b').length : 0; });
  await page.evaluate(() => { const b = document.querySelector('.px-xerminal [data-xt="xb xer"]'); if (b) b.click(); });
  await page.waitForTimeout(800);
  r.fermeSurXbXer = await page.evaluate(() => !document.querySelector('.px-xerminal'));
  await ecrire('xerminal-xb-xer');
  r.commande = await page.evaluate(async () => window.ploxi0n.commande('/xb'));
  await page.waitForTimeout(300);
  r.rouvertParSlashXb = await page.evaluate(() => !!document.querySelector('.px-xerminal'));
  await ecrire('xerminal-rouvert');
  journal.push('xerminal : ' + JSON.stringify(r));
  return r;
}
