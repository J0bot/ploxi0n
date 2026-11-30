// ◎ (0.99.93, RS-7 : « faut le browser intégré le ploxi0n, et brave est en public sur GitHub donc reprend au max, mais zero bloat ») le navigateur
// sur le chemin iPhone : taper une adresse → la vue native posée sur la place de la page (boucliers allumés) ; le titre et l'historique reviennent ;
// les boucliers éteints pour ce site ; un koin ouvert cache la vue ; quitter le ploxion la cache ; un lien d'un ploxion (jOSNatif.navigateur) ouvre un onglet
export default async function ({ page, ecrire, navFaux, appels }) {
  const passer = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /passer/i.test(x.textContent)); if (b) b.click(); const o = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'ok'); if (o) o.click(); });
  await passer(); await page.waitForTimeout(600);
  await page.evaluate(() => window.ploxi0n.routeur.ouvrir('navigateur')); await page.waitForTimeout(1200);
  await ecrire('nv-01-accueil');
  const r = {};
  await page.evaluate(() => { const a = document.querySelector('[data-nv-adresse]'); a.value = 'brave.com'; a.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); });
  await page.waitForTimeout(900);
  const vue = () => { const ids = Object.keys(navFaux); return ids.map(id => ({ id, url: navFaux[id].url, visible: navFaux[id].visible, boucliers: navFaux[id].boucliers, x: Math.round(navFaux[id].x), y: Math.round(navFaux[id].y), l: Math.round(navFaux[id].l), h: Math.round(navFaux[id].h) })); };
  r.apresAdresse = vue();
  r.place = await page.evaluate(() => { const p = document.querySelector('[data-nv-page]').getBoundingClientRect(), z = (window.visualViewport && visualViewport.scale) || 1; return { x: Math.round(p.left * z), y: Math.round(p.top * z), l: Math.round(p.width * z), h: Math.round(p.height * z) }; });
  r.barre = await page.evaluate(() => ({ adresse: document.querySelector('[data-nv-adresse]').value, onglets: [...document.querySelectorAll('[data-nv-onglet]')].map(b => b.textContent), bouclier: document.querySelector('[data-nv="bouclier"]').classList.contains('on') }));
  await ecrire('nv-02-page');
  await page.evaluate(() => document.querySelector('[data-nv="bouclier"]').click()); await page.waitForTimeout(300);
  r.sansBoucliers = { natif: vue()[0] && vue()[0].boucliers, bouton: await page.evaluate(() => document.querySelector('[data-nv="bouclier"]').classList.contains('on')) };
  // un koin ouvert cache la vue native (elle passerait par-dessus les cases)
  const k = await page.$('[data-koin="gauche"]');
  if (k) { await k.click(); await page.waitForTimeout(500); r.koinOuvert = vue()[0] && vue()[0].visible; await page.mouse.click(5, 300); await page.waitForTimeout(600); r.koinFerme = vue()[0] && vue()[0].visible; }
  // l'accueil : la vue se cache
  await page.evaluate(() => window.ploxi0n.routeur.accueil()); await page.waitForTimeout(700);
  r.accueil = vue()[0] && vue()[0].visible;
  // un lien d'un ploxion → un onglet neuf dans le navigateur
  await page.evaluate(() => window.jOSNatif.navigateur('https://search.brave.com/search?q=xerboxion')); await page.waitForTimeout(1200);
  r.lien = { courant: await page.evaluate(() => window.ploxi0n.routeur.courant()), vues: vue().map(v => [v.url, v.visible]) };
  r.historique = await page.evaluate(async () => ((await window.ploxi0n.boxion.get('navigateur', 'historique')) || []).map(h => h.url));
  await ecrire('nv-03-lien');
  r.appels = appels.filter(a => /PloxiNavigateur/.test(a[0] || a)).length;
  return r;
}
