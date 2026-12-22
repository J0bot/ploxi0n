// ⬡ (2.0.5) TON TÉLÉPHONE SERT : le faux iPhone allume son boxion (un vrai port), un AUTRE navigateur (le PC) ouvre son adresse, tape le code, voit
// les données, en écrit, et le téléphone les a.   node tools/faux-iphone/faux-iphone.mjs http://localhost:4173/ <sortie> --script tools/faux-iphone/parcours-servi.mjs
import path from 'node:path';
export default async function ({ page, ecrire }) {
  const r = {}; try { await jouer(r, page, ecrire); } catch (e) { r.arret = e.message.split('\n')[0]; } return r;
}
async function jouer(r, page, ecrire) {
  const dehors = page.context().browser(); page.setDefaultTimeout(5000);
  const toucher = async (s) => { await page.waitForSelector(s, { state: 'attached' }); await page.evaluate((x) => { const e = document.querySelector(x); e.scrollIntoView({ block: 'center' }); e.click(); }, s); };
  await page.evaluate(() => { const x = document.querySelector('.px-xerminal'); if (x) x.remove(); const b = [...document.querySelectorAll('button')].find(y => y.textContent.trim() === 'ok'); if (b) b.click(); });
  await page.evaluate(() => window.jOSBoxion.save('notes', 'du téléphone', 'écrit au pouce')); await page.evaluate(() => window.ploxi0n.routeur.ouvrir('reglages-app')); await page.waitForTimeout(600);
  await page.evaluate(() => { const b = [...document.querySelectorAll('.rg .lien')].find(x => /Boxions/.test(x.textContent)); if (b) b.click(); }); await page.waitForTimeout(300);
  await toucher('[data-sv="allume"]'); await page.waitForTimeout(500); r.liens = await page.evaluate(() => window.ploxi0n.servir.liens()); const url = r.liens[0].url;
  r.sansPages = (await (await fetch(url + '/')).text()).slice(0, 60); await toucher('[data-sv="pages"]'); await page.waitForTimeout(200); await toucher('[data-sv="code"]'); await page.waitForTimeout(200);
  const code = await page.evaluate(() => [...document.querySelectorAll('[data-servir] b')].map(b => b.textContent.trim()).find(x => /^\d{6}$/.test(x))); r.code = /^\d{6}$/.test(code); await page.evaluate(() => document.querySelector('[data-servir]').scrollIntoView()); await ecrire('s1-telephone');
  const pc = await (await dehors.newContext({ viewport: { width: 1200, height: 760 }, locale: 'fr-CH' })).newPage(), err = []; pc.setDefaultTimeout(6000); pc.on('pageerror', e => err.push(e.message.slice(0, 160)));
  const t0 = Date.now(); await pc.goto(url + '/', { waitUntil: 'load', timeout: 30000 }); await pc.waitForSelector('[data-venir]', { timeout: 20000 }); r.ouvertEn = Date.now() - t0 + ' ms'; r.securise = await pc.evaluate(() => window.isSecureContext); await pc.screenshot({ path: path.join(process.argv[3], 's2-pc-code.png') });
  await pc.fill('[data-code]', code === '000000' ? '000001' : '000000'); await pc.click('[data-venir] [type=submit]'); await pc.waitForTimeout(400); r.mauvaisCode = await pc.evaluate(() => document.querySelector('[data-dit]').textContent);
  await pc.fill('[data-code]', code); await pc.click('[data-venir] [type=submit]'); await pc.waitForTimeout(1500); r.vuDuPC = await pc.evaluate(() => window.jOSBoxion.get('notes', 'du téléphone')); r.listeDuPC = await pc.evaluate(() => window.jOSBoxion.list('notes').then(l => l.map(x => x.name)));
  await pc.evaluate(() => window.jOSBoxion.save('notes', 'du-pc', 'écrit au clavier')); await pc.waitForTimeout(500); r.vuDuTelephone = await page.evaluate(() => window.jOSBoxion.get('notes', 'du-pc'));
  await pc.reload(); await pc.waitForFunction(() => window.ploxi0n && window.ploxi0n.routeur, null, { timeout: 20000 }); await pc.waitForTimeout(1800); r.redemandeLeCode = await pc.evaluate(() => !!document.querySelector('[data-venir]')); await pc.evaluate(() => { const x = document.querySelector('.px-xerminal'); if (x) x.remove(); }); await pc.screenshot({ path: path.join(process.argv[3], 's3-pc.png') });
  r.erreursPC = err; await page.waitForTimeout(300); r.appareils = await page.evaluate(() => window.ploxi0n.servir.serveur.appareils().map(a => a.nom)); await ecrire('s4-telephone'); await toucher('[data-sv="allume"]'); await page.waitForTimeout(300); r.eteint = await fetch(url + '/healthz').then(() => 'RÉPOND', () => 'personne'); return r;
}
