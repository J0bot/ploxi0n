// ▣ (2.0.9) LES CAPTURES DE L'APP STORE : la version magasin, remplie d'une année inventée (aucune donnée de personne), six écrans. À lancer deux fois :
//   ECRAN=440x956@3   … --script tools/faux-iphone/captures-magasin.mjs      iPhone 6,9" : 1320 × 2868
//   ECRAN=1032x1376@2 …                                                     iPad 13"    : 2064 × 2752
// puis tools/faux-iphone/captures-legendes.mjs pose la phrase au-dessus.
import { readFileSync } from 'node:fs';
const photo = (n) => 'data:image/jpeg;base64,' + readFileSync(new URL('../../tests/donnees/objets/' + n + '.jpg', import.meta.url)).toString('base64');
const PHRASES = [['fait', ['un café au bord du lac', 'réparé la lampe du salon', 'cuisiné pour six', 'balade en forêt après la pluie', 'fini le puzzle', 'appelé ma sœur', 'écouté tout l\'album dans le noir', 'lu trois chapitres', 'joué aux échecs dehors', 'planté les tomates', 'dessiné le port', 'le train de nuit', 'concert dans une cave', 'rangé l\'atelier', 'vélo jusqu\'au col', 'apéro avec les potes', 'musée sous la neige', 'appris un accord de guitare']],
  ['idee', ['une étagère en forme d\'hexagone', 'un jeu avec des miroirs', 'une carte des bancs au soleil', 'enregistrer la rivière']], ['humeur', ['calme', 'léger', 'fatigué mais bien', 'curieux', 'tout va vite']], ['note', ['le pain : 12 h, pas 8', 'code du portail changé', 'la clé est chez Ada', 'ce film, à revoir']], ['but', ['courir dix kilomètres', 'finir la maquette']], ['dodo', ['']]];
export default async function ({ page, ecrire }) {
  const r = {}; page.setDefaultTimeout(9000);
  const ouvrir = async (id, ms = 900) => { await page.evaluate((id) => window.ploxi0n.routeur.ouvrir(id), id); await page.waitForTimeout(ms); };
  try {
    await page.evaluate(async ([P, tasse]) => {
      const y = [...document.querySelectorAll('button')].find((z) => z.textContent.trim() === 'ok'); if (y) y.click();
      let g = 7; const h = () => (g = (g * 16807) % 2147483647) / 2147483647, V = [[46.5197, 6.6323], [46.5215, 6.58], [46.51, 6.64], [47.3769, 8.5417], [46.2044, 6.1432]], logs = [], fin = Date.now(), J = 86400e3;
      for (let j = 330; j >= 0; j--) { const n = Math.floor(h() * h() * 5.2) + (h() < 0.5 ? 1 : 0); for (let k = 0; k < n; k++) { const q = h(), [genre, l] = P[q < 0.62 ? 0 : q < 0.72 ? 1 : q < 0.84 ? 2 : q < 0.93 ? 3 : q < 0.96 ? 4 : 5], t = Math.round(fin - j * J - h() * J * 0.6), v = V[Math.floor(h() * h() * 5)], id = 'cap' + j + '-' + k;
        logs.push({ log: 'tsoins', t, entry: { kind: 'tsoin', id, genre, d: l[Math.floor(h() * l.length)], source: 'natif', le: new Date(t).toISOString(), ...(h() < 0.7 ? { lieu: { lat: v[0] + h() * 0.004, lng: v[1] + h() * 0.004 } } : {}) } }); } }
      logs.sort((a, b) => a.t - b.t); await window.ploxi0n.boxion.remettre({ kv: [], logs });
      const c = document.createElement('canvas'), x = c.getContext('2d'), im = new Image(); im.src = tasse; await im.decode(); c.width = im.width; c.height = im.height; x.drawImage(im, 0, 0); setInterval(() => x.drawImage(im, 0, 0), 100);
      Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => c.captureStream(10), enumerateDevices: async () => [] } });
    }, [PHRASES, photo('coffee')]);
    await page.evaluate(() => window.ploxi0n.routeur.accueil()); await page.waitForTimeout(1500); await ecrire('2-accueil');
    await page.evaluate(() => window.ploxi0n.prefs.regler({ mode: 'xeroction' }).then(() => window.ploxi0n.routeur.accueil())); await page.waitForTimeout(1500); await ecrire('9-xeroction'); await page.evaluate(() => window.ploxi0n.prefs.regler({ mode: 'xerion' }).then(() => window.ploxi0n.routeur.accueil())); await page.waitForTimeout(600);
    await ouvrir('scanner'); await page.click('[data-sc="allumer"]'); await page.waitForFunction(() => { const e = window.jOSApps.scanner.vue.etat(); return !e.allume && e.cru && e.cru.quoi !== 'rien'; }, null, { timeout: 15000 }); await page.waitForTimeout(700); r.scanner = await page.evaluate(() => window.jOSApps.scanner.vue.etat().cru); await ecrire('1-scanner');
    await ouvrir('epsylaeu', 1500); r.moments = await page.evaluate(() => window.jOSApps.epsylaeu.vue.etat().total); await ecrire('3-epsylaeu'); await page.click('[data-ep-vue="temps"]'); await page.waitForTimeout(900); await ecrire('3b-temps');
    await ouvrir('synthe', 1500); await page.evaluate(() => { const h = document.querySelector('.px-sy') || document.querySelector('.px-page'); const b = [...document.querySelectorAll('button')].find((x) => /la boucle/.test(x.textContent)); if (b) b.click(); const e = [...document.querySelectorAll('*')].find((x) => x.children.length === 0 && /l.enveloppe/i.test(x.textContent)); if (e) e.scrollIntoView({ block: 'center' }); }); await page.waitForTimeout(700); await ecrire('4-synthe'); await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /la boucle/.test(x.textContent)); if (b) b.click(); }); await ouvrir('autour', 2600); await ecrire('5-autour'); await ouvrir('ambiances', 1200); await page.evaluate(() => { [...document.querySelectorAll('.px-ambiances input[type=range]')].slice(0, 7).forEach((x, i) => { x.value = +x.min + (+x.max - +x.min) * [0.7, 0.25, 0.55, 0, 0.15, 0.4, 0][i]; x.dispatchEvent(new Event('input', { bubbles: true })); }); }); await page.waitForTimeout(500); await ecrire('6-ambiances'); await ouvrir('journal-tsoins', 1200); await ecrire('8-journal');
  } catch (e) { r.arret = e.message.split('\n')[0]; await ecrire('x-arret'); } return r;
}
