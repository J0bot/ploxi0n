// ◈ (2.0.9) LE MODE BION, au faux iPhone, avec de vrais doigts (deux à la fois) et un vrai faux bion : debout, couché, le trion, le trou, entrer.
import { creerFauxBion } from '../bion/faux-bion.mjs';
export default async function ({ page, ecrire }) {
  const r = {}; let b = null; page.setDefaultTimeout(8000); globalThis.fauxServices = []; const etat = () => page.evaluate(() => { const v = window.jOSApps['mode-bion'].vue; return v && v.etat(); });
  try {
    await page.evaluate(() => { const x = document.querySelector('.px-xerminal'); if (x) x.remove(); const y = [...document.querySelectorAll('button')].find((z) => z.textContent.trim() === 'ok'); if (y) y.click(); });
    const cdp = await page.context().newCDPSession(page), doigts = (type, l) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([x, y], id) => ({ x, y, id })) });
    await page.evaluate(() => window.ploxi0n.routeur.ouvrir('mode-bion')); await page.waitForFunction(() => window.jOSApps['mode-bion'].vue && window.jOSApps['mode-bion'].vue.etat().devant); await page.waitForTimeout(700); r.debout = await etat(); await ecrire('m1-debout');
    await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(500); r.couche = await etat(); await ecrire('m2-couche');
    // le portion seul : glisser à droite de l'écran
    await doigts('touchStart', [[640, 200]]); for (let i = 1; i <= 8; i++) { await doigts('touchMove', [[640 - i * 12, 200 + i * 4]]); await page.waitForTimeout(16); } await doigts('touchEnd', []); await page.waitForTimeout(900); r.glisse = await etat();
    // les deux : le trion
    await doigts('touchStart', [[211, 110], [640, 200]]); for (let i = 1; i <= 14; i++) { const a = -Math.PI / 2 + i * 0.07; await doigts('touchMove', [[211 + 85 * Math.cos(a), 195 + 85 * Math.sin(a)], [640 + i * 5, 200 - i * 3]]); await page.waitForTimeout(16); } await page.waitForTimeout(60); r.trion = await etat(); await ecrire('m3-trion'); await doigts('touchEnd', []); await page.waitForTimeout(900); r.lache = await etat();
    // les images par seconde, en bougeant
    r.images = await page.evaluate(() => new Promise((ok) => { let n = 0; const t = performance.now(), f = () => { n++; performance.now() - t < 1500 ? requestAnimationFrame(f) : ok(Math.round(n / 1.5)); }; f(); }));
    b = await creerFauxBion(); globalThis.fauxServices = [{ nom: 'bion-1', hote: '127.0.0.1', port: b.port }]; b.poser([0, 0, 20]); await page.waitForFunction(() => window.jOSApps['mode-bion'].vue.etat().bion, null, { timeout: 12000 }); await page.waitForTimeout(1600); r.bion = await etat(); await ecrire('m4-le-trou');
    b.poser([25, 0, 20]); await page.waitForTimeout(900); r.penche = await etat(); await ecrire('m5-penche'); b.poser([0, 0, 0]); await page.waitForTimeout(900);
    const qui = (await etat()).devant; await b.toquer(); await page.waitForTimeout(1500); r.coup = await page.evaluate((q) => ({ parti: !document.querySelector('.px-mb'), ouvert: (window.ploxi0n.routeur.courant() || {}).id, attendu: q }), qui); await ecrire('m6-entre');
  } catch (e) { r.arret = e.message.split('\n')[0]; await ecrire('m-arret'); } finally { if (b) await b.fermer(); } return r;
}
