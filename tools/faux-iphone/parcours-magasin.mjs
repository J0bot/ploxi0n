// ⬡ (2.0.1) LE BUILD MAGASIN au faux iPhone : rien qui vient du réseau ne s'exécute, et les ploxions embarqués marchent quand même.
//   PLOXI0N_MAGASIN=1 npx vite build --outDir dist-magasin && npx vite preview --outDir dist-magasin --port 4174 &
//   node tools/faux-iphone/faux-iphone.mjs http://localhost:4174/ <sortie> --script tools/faux-iphone/parcours-magasin.mjs
// Le même parcours sur un build normal sert de témoin : « scriptDistant » et « cadreDistant » y passent.
export default async function ({ page, ecrire }) {
  const r = {};
  // un labo qui répond toujours : ce qui ne s'exécute pas est donc bien refusé par la page, pas par le réseau
  await page.route(/^https:\/\/labo\.j0bot\.ch\//, (rt) => rt.request().resourceType() === 'script'
    ? rt.fulfill({ status: 200, contentType: 'application/javascript', body: 'window.__intrus=(window.__intrus||0)+1' })
    : rt.fulfill({ status: 200, contentType: 'text/html', body: '<script>parent.postMessage("intrus-cadre","*")</script>' }));
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'ok'); if (b) b.click(); }); await page.waitForTimeout(600); await ecrire('m0-accueil');
  r.scriptDistant = await page.evaluate(() => new Promise((ok) => { const s = document.createElement('script'); s.src = 'https://labo.j0bot.ch/px/bion-app/jOSIntrus.js'; s.onload = () => ok(window.__intrus ? 'EXÉCUTÉ' : 'chargé'); s.onerror = () => ok('refusé'); document.head.appendChild(s); setTimeout(() => ok('sans réponse'), 4000); }));
  r.cadreDistant = await page.evaluate(() => new Promise((ok) => { window.addEventListener('message', (e) => { if (e.data === 'intrus-cadre') ok('EXÉCUTÉ'); }); const f = document.createElement('iframe'); f.src = 'https://labo.j0bot.ch/home'; document.body.appendChild(f); setTimeout(() => { f.remove(); ok('refusé'); }, 2000); }));
  r.accueil = await page.evaluate(() => window.ploxi0n.routeur.catalogue().filter(p => !p.interne).map(p => p.id));
  r.ploxions = {};
  for (const id of ['piano', 'horloge', 'pomodoro', 'couleurs', 'minuteur', 'langues', 'recits', 'xp', 'clickion']) {
    const avant = await page.evaluate(async (i) => { const R = window.ploxi0n.routeur; if (!R.connait(i)) { try { await window.ploxi0n.depot.installer(i); } catch (e) { return 'pas installé : ' + e.message; } } return 'ok'; }, id).catch((e) => String(e.message).slice(0, 120));
    r.ploxions[id] = avant;
  }
  await page.evaluate(() => window.ploxi0n.routeur.ouvrir('marketplace')).catch(() => {}); await page.waitForTimeout(900); await ecrire('m1-marketplace');
  r.marketplace = await page.evaluate(() => (document.querySelector('.mk') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 500));
  for (const id of ['xp', 'clickion']) { await page.evaluate((i) => window.ploxi0n.routeur.ouvrir(i), id).catch(() => {}); await page.waitForTimeout(900); await ecrire('m2-' + id); r.ploxions[id] += ' · ' + await page.evaluate(() => { const h = [...document.querySelectorAll('.px-hote')].pop(); return document.querySelector('.px-erreur') ? 'ERREUR ' + document.querySelector('.px-erreur').innerText : 'monté, ' + (h ? h.querySelectorAll('*').length : 0) + ' éléments'; }); }
  await page.evaluate(() => window.ploxi0n.routeur.ouvrir('reglages-app')).catch(() => {}); await page.waitForTimeout(900); await ecrire('m3-reglages');
  r.miseAJourVisible = await page.evaluate(() => !!document.querySelector('.px-maj,[data-a="ajour"],[data-a="bions-maj"],[data-bion-maj]'));
  r.rust = await page.evaluate(() => new Promise((ok) => { const f = document.createElement('iframe'); f.src = 'natifs/index.html'; f.style.cssText = 'width:300px;height:300px'; f.onload = () => setTimeout(() => { let t = ''; try { t = f.contentDocument.body.innerText.slice(0, 120) + ' · canvas ' + f.contentDocument.querySelectorAll('canvas').length; } catch (e) { t = e.message; } f.remove(); ok(t); }, 2500); document.body.appendChild(f); }));
  return r;
}
