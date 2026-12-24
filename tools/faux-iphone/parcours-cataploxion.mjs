// ✺ (2.4.0) LES SEPT DE LA CATAPLOXION, dans l'app entière : la page, chaque écran s'ouvre, dessine, se ferme ; puis les cinq écrans de Rosa qui sont dans le même wasm, et bion-1 (mesurer).
//   CHROMIUM=<chromium> node tools/faux-iphone/faux-iphone.mjs http://localhost:4173/ <sortie> --depart accueil --script tools/faux-iphone/parcours-cataploxion.mjs
import { ECRANS_CATAPLOXION } from '../../src/lot/cataploxion.js';
/** l'encoche, l'heure et la barre d'accueil de l'iPhone 14, posées par-dessus tout, sans prendre les touchers : ce qu'elles cachent se voit */
export const poserHud = (page) => page.evaluate(() => { if (document.getElementById('hud-14')) return; const h = document.createElement('div'); h.id = 'hud-14'; h.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none;font:600 16px system-ui;color:#fff';
  h.innerHTML = '<span style="position:absolute;left:32px;top:14px">9:41</span><i style="position:absolute;left:114px;top:0;width:162px;height:33px;background:#000;border-radius:0 0 18px 18px;box-shadow:0 0 0 1px #333"></i><span style="position:absolute;right:26px;top:14px">5G</span><i style="position:absolute;left:125px;bottom:8px;width:140px;height:5px;border-radius:3px;background:#fff"></i>'; document.documentElement.appendChild(h); });
export default async function ({ page, ecrire, journal }) {
  const r = { ecrans: {}, rosa: {} }, torts = () => journal.filter((x) => /panick|unreachable|EXCEPTION/i.test(x)).length;
  await page.evaluate(() => { for (const x of document.querySelectorAll('.px-xerminal,.px-voile')) x.remove(); const o = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'ok'); if (o) o.click(); });
  await poserHud(page); r.connue = await page.evaluate(() => window.ploxi0n.routeur.catalogue().some((p) => p.id === 'cataploxion'));
  const ouvrir = async (page_, sel, id, nom) => {
    const avant = torts(), t = Date.now(); await page.click(sel);
    await page.waitForFunction(() => { const f = document.querySelector('.px-natifs iframe'); return f && f.contentWindow && f.contentWindow.natifs && f.contentWindow.natifs.deposer; }, null, { timeout: 40000 }); await page.waitForTimeout(2500); await poserHud(page); await ecrire(nom);
    const m = await page.evaluate(() => { const f = document.querySelector('.px-natifs iframe'), x = document.querySelector('.px-natifs [data-fermer]').getBoundingClientRect(), b = f.getBoundingClientRect(); return { adresse: f.src.split('#')[1], croix: Math.round(x.top), haut: Math.round(b.top), bas: innerHeight - Math.round(b.bottom), large: Math.round(b.width), mesurer: typeof f.contentWindow.natifs.mesurer, rosa: typeof f.contentWindow.natifs.rosa }; });
    await page.click('.px-natifs [data-fermer]'); await page.waitForFunction(() => !document.querySelector('.px-natifs'), null, { timeout: 5000 });
    return { ...m, ok: m.adresse === id && m.croix >= 47 && m.bas >= 34 && torts() === avant, ferme: await page.evaluate(() => window.ploxi0n.routeur.courant() && window.ploxi0n.routeur.courant().id || String(window.ploxi0n.routeur.courant())), torts: torts() - avant, ms: Date.now() - t };
  };
  await page.evaluate(() => window.ploxi0n.routeur.ouvrir('cataploxion')); await page.waitForSelector('[data-cata]'); await page.waitForTimeout(900); await poserHud(page); await ecrire('c0-la-page');
  for (const e of ECRANS_CATAPLOXION) r.ecrans[e.id] = await ouvrir(page, '[data-cata="' + e.id + '"]', e.id, 'c-' + e.id);
  await page.evaluate(() => window.ploxi0n.routeur.ouvrir('rosa')); await page.waitForSelector('[data-ro="mains"]'); await page.waitForTimeout(700);
  for (const id of ['xer-rosa', 'tsoins-rosa', 'rosa-sim', 'mains', 'atelier-3d']) r.rosa[id] = await ouvrir(page, '[data-ro="' + id + '"]', id, 'r-' + id);
  return r;
}
