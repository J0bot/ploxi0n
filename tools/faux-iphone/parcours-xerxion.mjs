// ◈ (2.0.7) XERXION 1 ENTRE DANS PLOXI0N : RS-7 ouvre la porte et invite (le vrai lien, le vrai port), puis l'agent agit par le réseau.
// Seul : une histoire jouée d'avance. Avec XERXION_ATTENDRE=<fichier> : le lien y est écrit et la porte reste ouverte (4 min, ou jusqu'à <fichier>.fin),
// pour qu'un agent s'en serve vraiment : node tools/xerxion/xx.mjs "$(cat <fichier>)" …
import { existsSync, writeFileSync } from 'node:fs';
import { creerMain } from '../xerxion/xx.mjs';
export default async function ({ page, ecrire }) {
  const r = {}; page.setDefaultTimeout(6000);
  try {
    await page.evaluate(() => { const x = document.querySelector('.px-xerminal'); if (x) x.remove(); const y = [...document.querySelectorAll('button')].find(z => z.textContent.trim() === 'ok'); if (y) y.click(); return window.ploxi0n.routeur.ouvrir('xerxion-1'); });
    await page.click('[data-x="porte"]'); await page.click('[data-x="inviter"]'); await page.waitForTimeout(500); await ecrire('x1-porte'); const lien = await page.evaluate(async () => { const s = window.ploxi0n.servir, a = s.serveur.appareils().find((x) => x.droit === 'xerxion'); return 'ploxi-xerxion:' + s.liens()[0].url + '#' + (await window.ploxi0n.boxion.get('redon-cles', 'pour-' + a.id)); });
    if (process.env.XERXION_ATTENDRE) { const f = process.env.XERXION_ATTENDRE; writeFileSync(f, lien); const t = Date.now(); let n = 0; while (!existsSync(f + '.fin') && Date.now() - t < 240e3) { if (existsSync(f + '.photo')) { const { unlinkSync } = await import('node:fs'); unlinkSync(f + '.photo'); await ecrire('moi-' + (++n)); } if (existsSync(f + '.oui')) { const { unlinkSync } = await import('node:fs'); unlinkSync(f + '.oui'); await page.click('.px-xx-boite [data-r="oui"]').catch(() => {}); } await page.waitForTimeout(150); } return r; }
    await page.waitForTimeout(2600); const X = creerMain(lien); r.ferme = (await X.regarder()).ou.id; await X.faire('ouvrir', { id: 'epsylaeu' }); await page.waitForTimeout(700); let e = await X.regarder(); r.vu = e.gestes.map((g) => g.nom).join(' · '); const n = e.gestes.find((g) => g.nom === 'complexité' || g.nom === 'lignes').n; r.touche = (await X.faire('toucher', { n })).dit; await page.waitForTimeout(700); await ecrire('x2-epsylaeu'); r.etat = (await X.regarder()).etat.groupes; r.coffre = (await X.faire('ouvrir', { id: 'coffre' })).dit; r.demande = (await X.faire('ouvrir', { id: 'notifs' })).dit; await page.waitForTimeout(200); await ecrire('x3-demande'); await page.click('.px-xx-boite [data-r="oui"]'); await page.waitForTimeout(900); r.apres = (await X.regarder()).dernier; await page.click('.px-xx-barre button'); r.stop = (await X.texte()); await ecrire('x4-stop');
  } catch (e) { r.arret = e.message.split('\n')[0]; await ecrire('x-arret'); } return r;
}
