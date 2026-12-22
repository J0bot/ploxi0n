// ◇ (2.0.6) BION-1 EN DIRECT, au faux iPhone, contre un vrai faux bion (HTTP et UDP) : trouvé, son cube suit, ses gestes, « mon cubion » s'ouvre.
import { creerFauxBion } from '../bion/faux-bion.mjs';
export default async function ({ page, ecrire }) {
  const r = {}, b = await creerFauxBion(); globalThis.fauxServices = [{ nom: 'bion-1', hote: '127.0.0.1', port: b.port }];
  try {
    page.setDefaultTimeout(6000); await page.evaluate(() => { const x = document.querySelector('.px-xerminal'); if (x) x.remove(); const y = [...document.querySelectorAll('button')].find(z => z.textContent.trim() === 'ok'); if (y) y.click(); });
    await page.evaluate(() => window.ploxi0n.routeur.ouvrir('bion-1')); await page.waitForSelector('[data-bd="zero"]'); await page.click('[data-bd="zero"]'); await page.waitForTimeout(300); await ecrire('b1-droit');
    b.poser([18, 22, 35]); await page.waitForTimeout(400); r.penche = await page.evaluate(() => document.querySelector('[data-bd-vue]').textContent); await ecrire('b2-penche');
    b.poser([0, 0, 0]); await page.waitForTimeout(200); await b.toquer(); await page.waitForTimeout(700); b.poser([90, 0, 0]); await page.waitForTimeout(600); await b.secouer(); await page.waitForTimeout(300); r.gestes = await page.evaluate(() => document.querySelector('.px-bd-j').textContent); r.tete = await page.evaluate(() => document.querySelector('.px-bd-t').textContent); await ecrire('b3-gestes');
    r.deborde = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1); r.boutonsPetits = await page.evaluate(() => [...document.querySelectorAll('.px-bd button')].filter(x => x.getBoundingClientRect().height < 44).length);
    await page.fill('[data-bd-cmd] input', 'ping'); await page.click('[data-bd-cmd] button'); await page.waitForTimeout(300); r.pong = await page.evaluate(() => /pong/.test(document.querySelector('.px-bd').textContent));
    await page.click('[data-bd="ecran"][data-id="cubion"]'); await page.waitForTimeout(5000); b.poser([20, 25, 40]); await page.waitForTimeout(700); await ecrire('b4-mon-cubion'); r.cubionEntend = await page.evaluate(() => !!document.querySelector('.px-natifs iframe').contentWindow.natifs.mesurer); r.amisApres = b.amis(); await page.evaluate(() => document.querySelector('.px-natifs [data-fermer]').click());
  } catch (e) { r.arret = e.message.split('\n')[0]; await ecrire('b-arret'); } finally { b.fermer(); } return r;
}
