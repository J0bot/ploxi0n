// ∿ (0.99.80, RS-7 : « l'intégration du trippion sur tous les systèmes, actuellement complètement buggé sur Android ») le VRAI ploxion trip du labo
// (et ses bions) dans le faux iPhone ou le faux Android : node tools/faux-iphone/faux-iphone.mjs <url> <sortie> --labo <dossier> [--android]
// --script tools/faux-iphone/parcours-trip.mjs ; <dossier>/px/trip/app.js et <dossier>/px/bion-app/*.js téléchargés du labo avant.
export default async function ({ page, ecrire, journal }) {
  const clic = (re) => page.evaluate((s) => { const b = [...document.querySelectorAll('button')].find(x => new RegExp(s, 'i').test(x.textContent)); if (b) b.click(); return !!b; }, re);
  await clic('passer'); await page.waitForTimeout(600); await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'ok'); if (b) b.click(); });
  const avant = journal.length;
  // jOS.openPloxion : le chemin d'un ploxion du labo (le routeur de l'app installe au besoin, comme un toucher dans le xer)
  const ouvert = await page.evaluate(async () => { try { const r = await window.jOS.openPloxion('trip'); return r === false ? 'pas ouvert' : 'ok'; } catch (e) { return 'erreur : ' + (e && e.message); } });
  await page.waitForTimeout(5000);
  await ecrire('trip-01-ouvert');
  const etat = await page.evaluate(() => {
    const h = document.querySelector('.px-hote:not([hidden])') || document.querySelector('.px-hote');
    return { courant: window.ploxi0n.routeur.courant(), apps: Object.keys(window.jOSApps || {}).filter(k => /trip/.test(k)), bions: ['jOSCarte', 'jOSFractale', 'jOSLive', 'jOSTsoin', 'jOSTsoins'].filter(b => window[b]),
      texte: h ? h.innerText.slice(0, 400) : null, canvas: document.querySelectorAll('canvas').length, boutons: h ? [...h.querySelectorAll('button')].slice(0, 20).map(b => b.textContent.trim().slice(0, 24)) : [] };
  });
  const bas = await page.evaluate(() => { const ys = [innerHeight - 95, innerHeight - 105]; return ys.map(y => { const e = document.elementFromPoint(innerWidth / 2, y); return e ? (e.tagName + '.' + String(e.className).slice(0, 60) + (e.id ? '#' + e.id : '') + ' ← ' + (e.parentElement ? e.parentElement.tagName + '.' + String(e.parentElement.className).slice(0, 40) : '')) : null; }); });
  const hoteInfo = await page.evaluate(() => { const h = document.querySelector('.px-hote[data-ploxion="trip"]'); return h ? { classes: h.className, haut: getComputedStyle(h).borderTopWidth, varTop: getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-top'), styles: [...document.querySelectorAll('style[data-px-css="trip"]')].length } : null; });
  const haut = await page.evaluate(() => [10, 40, 60, 75].map(y => { const e = document.elementFromPoint(innerWidth / 2, y); if (!e) return null; const r = e.getBoundingClientRect(); return y + ': ' + e.tagName + '.' + String(e.className).slice(0, 40) + ' [' + Math.round(r.top) + '..' + Math.round(r.bottom) + ']'; }));
  const titre = await page.evaluate(() => { const h = document.querySelector('.px-hote:not([hidden])') || document.querySelector('.px-hote'); const t = h && [...h.querySelectorAll('*')].find(x => /trippion/.test(x.textContent) && x.children.length === 0); return t ? Math.round(t.getBoundingClientRect().top) : null; });
  // partir en LSDION : le voyage (la fractale, la carte, les capteurs)
  await clic('LSDION'); await page.waitForTimeout(300); await clic('partir'); await page.waitForTimeout(4000);
  await ecrire('trip-02-voyage');
  const voyage = await page.evaluate(() => {
    const h = document.querySelector('.px-hote:not([hidden])') || document.querySelector('.px-hote');
    const cv = [...document.querySelectorAll('canvas')].map(c => ({ l: c.width, h: c.height, vis: c.getBoundingClientRect().height > 0, gl: !!(c.getContext && (c.__ctx || null)) }));
    let trip = null; try { trip = JSON.parse(localStorage.getItem('xb:trip') || 'null'); } catch (e) { /* */ }
    return { trip: trip ? { t0: !!trip.t0, mode: trip.mode || trip.type || null } : null, canvas: cv, texte: h ? h.innerText.slice(0, 300) : null };
  });
  // le koin portion pendant le voyage : la fractale du trippion
  await page.evaluate(() => { const k = document.querySelector('[data-koin="gauche"]'); if (k) k.click(); }); await page.waitForTimeout(1500);
  await ecrire('trip-03-koins');
  const koin = await page.evaluate(() => ({ canvas: [...document.querySelectorAll('.px-koins-r canvas')].length, cases: document.querySelectorAll('[data-cases]:not([hidden]) [data-koin-a]').length }));
  return { ouvert, etat, bas, titre, hoteInfo, haut, voyage, koin, erreurs: journal.slice(avant).filter(j => /error|erreur|INTERROMPU|exception|Uncaught/i.test(j)).slice(0, 20) };
}
