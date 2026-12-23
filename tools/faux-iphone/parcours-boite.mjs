// ◈ (2.0.9) UN BOXION ACHETÉ, au faux iPhone, contre un vrai serveur : la carte tapée, il attend ; allumé, il se relie seul ; un tsoin y arrive.
import { servirNeuf } from '../boxion/neuf.mjs';
export default async function ({ page, ecrire }) {
  const r = {}, b = await servirNeuf({ nom: 'le boxion du salon' }); globalThis.fauxServices = [];
  try {
    page.setDefaultTimeout(6000); await page.evaluate(() => { const x = document.querySelector('.px-xerminal'); if (x) x.remove(); const y = [...document.querySelectorAll('button')].find((z) => z.textContent.trim() === 'ok'); if (y) y.click(); });
    await page.evaluate(() => window.ploxi0n.routeur.ouvrir('reglages-app')); await page.waitForTimeout(400); await page.evaluate(() => document.querySelector('[data-rg-aller="boxions"]').click()); await page.waitForSelector('[data-mb-lien]'); await page.waitForTimeout(300); await ecrire('t1-boxions');
    await page.fill('[data-mb-lien]', b.carte.slice(12)); await page.click('[data-mb-a="ajouter"]'); await page.waitForSelector('[data-mb-a="voir-boite"]'); await ecrire('t2-attendu'); r.attend = await page.evaluate(() => document.querySelector('[data-mb-dit]').textContent);
    globalThis.fauxServices = [{ nom: 'boxion', hote: '127.0.0.1', port: b.port }]; const t = Date.now(); await page.evaluate(() => window.ploxi0n.routeur.accueil()); await page.waitForFunction(() => window.ploxi0n.mesBoxions.adresses().length === 1, null, { timeout: 30000 }); r.relieEn = Math.round((Date.now() - t) / 1000) + ' s, sans rien toucher'; await page.waitForTimeout(300); r.annonce = await page.evaluate(() => /est relié/.test(document.body.innerText)); await ecrire('t3-relie');
    await page.evaluate(async () => { await window.jOSBoxion.save('notes', 'essai', { t: 'bonjour' }); }); await page.waitForTimeout(1500); r.recu = b.faux.contenu('notes', 'essai') || null; r.mot = b.vus.length + ' requêtes';
    await page.evaluate(() => window.ploxi0n.routeur.ouvrir('reglages-app')); await page.waitForTimeout(400); await page.evaluate(() => { const x = document.querySelector('[data-rg-aller="boxions"]'); if (x) x.click(); }); await page.waitForTimeout(700); await ecrire('t4-dans-les-reglages');
    await page.evaluate(() => window.ploxi0n.routeur.ouvrir('bion-1')); await page.waitForTimeout(1200); await ecrire('t5-bion-absent'); r.bion = await page.evaluate(() => (document.querySelector('.px-bd') || {}).innerText);
  } catch (e) { r.arret = e.message.split('\n')[0]; await ecrire('t-arret'); } finally { await b.fermer(); } return r;
}
