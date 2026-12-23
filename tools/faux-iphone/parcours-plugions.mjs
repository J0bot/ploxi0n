// ◈ (2.1.0) la page Plugions : chaque ligne, chaque essai, puis « chercher une version » sans boxion ; rien ne dit « not implemented », et la recherche de l'iPhone a reçu les ploxions
export default async function ({ page, ecrire, appels }) {
  const r = {}; await page.waitForTimeout(1500); await page.evaluate(() => { const x = document.querySelector('.px-xerminal'); if (x) x.remove(); const ok = [...document.querySelectorAll('button')].find((b) => /^ok$/i.test(b.textContent.trim())); if (ok) ok.click(); }); await page.evaluate(() => window.ploxi0n.routeur.ouvrir('plugions-natifs')); await page.waitForSelector('[data-pn]', { timeout: 8000 }); await ecrire('01-plugions');
  r.lignes = await page.evaluate(() => [...document.querySelectorAll('[data-pn-dit]')].map((x) => x.parentNode.textContent.slice(0, 60)));
  for (const id of await page.evaluate(() => [...document.querySelectorAll('[data-pn]')].map((b) => b.getAttribute('data-pn')))) if (!['dessin', 'ecran'].includes(id)) await page.evaluate((i) => document.querySelector('[data-pn="' + i + '"]').click(), id);
  await page.waitForTimeout(7500); r.dits = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-pn-dit]')].map((x) => [x.getAttribute('data-pn-dit'), x.textContent])));
  await page.evaluate(() => document.querySelector('[data-pn-a]').click()); await page.waitForTimeout(500); r.maj = await page.evaluate(() => document.querySelector('[data-pn-maj]').textContent); await ecrire('02-essais');
  r.deborde = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth); r.recherche = appels && appels.filter ? appels.filter((a) => /PloxiSpotlight/.test(JSON.stringify(a))).length : null; return r;
}
