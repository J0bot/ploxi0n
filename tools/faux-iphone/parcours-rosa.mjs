// ◈ (2.0.6) LE SYSTÈME ROSA, au faux iPhone : sans PC (le relier), puis avec un faux PC (GET /tsoins?tout=1 et sa clé), et ses quatre écrans.
import http from 'node:http';
export default async function ({ page, ecrire }) {
  const r = { cles: new Set() }, s = http.createServer((q, p) => { r.cles.add(q.headers['x-xion-cle'] || 'sans'); p.writeHead(200, { 'Content-Type': 'application/json' }); p.end(q.url.startsWith('/tsoins?') ? JSON.stringify({ machine: 'pc', tsoins: [{ chemin: 'rosa/porter-direct.json', taille: 2, age_s: 2 }] }) : '{}'); }); await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
  try {
    page.setDefaultTimeout(6000); await page.evaluate(() => { const x = document.querySelector('.px-xerminal'); if (x) x.remove(); const y = [...document.querySelectorAll('button')].find(z => z.textContent.trim() === 'ok'); if (y) y.click(); });
    await page.evaluate(() => { localStorage.removeItem('ploxi.bion.lien'); return window.ploxi0n.routeur.ouvrir('rosa'); }); await page.waitForSelector('[data-ro="relier"]'); await ecrire('r1-sans-pc');
    await page.evaluate((p) => localStorage.setItem('ploxi.bion.lien', 'ploxi-bion:http://127.0.0.1:' + p + '#cle-essai-123'), s.address().port); await page.waitForFunction(() => /travaille/.test(document.querySelector('[data-ro-etat]').textContent), null, { timeout: 9000 }); await ecrire('r2-avec-pc');
    for (const id of ['robots', 'rosa-os']) { await page.click('[data-ro="' + id + '"]'); await page.waitForTimeout(3500); await ecrire('r3-' + id); await page.evaluate(() => document.querySelector('.px-natifs [data-fermer]').click()); }
  } catch (e) { r.arret = e.message.split('\n')[0]; await ecrire('r-arret'); } finally { s.closeAllConnections(); s.close(); } r.cles = [...r.cles]; return r;
}
