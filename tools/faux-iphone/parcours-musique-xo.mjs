// ◇ (30.11, RS-7 : « faut améliorer le mode xeroction ») le VRAI ploxion Musique du labo dans le xer de xeroction : sa bande en cylindre (jOSBande3D)
// et la bande des koins de l'app ne doivent pas se recouvrir. node tools/faux-iphone/faux-iphone.mjs <url> <sortie> --labo <dossier>
// --script tools/faux-iphone/parcours-musique-xo.mjs ; <dossier>/px/musique.html (sa page) et <dossier>/px/bion-app/*.js téléchargés du labo avant.
export default async function ({ page, ecrire }) {
  const passer = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /passer/i.test(x.textContent)); if (b) b.click(); const o = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'ok'); if (o) o.click(); });
  await passer(); await page.waitForTimeout(500);
  await page.evaluate(async () => { const a = (await window.ploxi0n.boxion.get('reglages', 'app')) || {}; await window.ploxi0n.boxion.put('reglages', 'app', { ...a, mode: 'xeroction' }); });
  await page.reload(); await page.waitForTimeout(3000); await passer(); await page.waitForTimeout(500);
  const ouvert = await page.evaluate(async () => { try { const r = await window.jOS.openPloxion('musique'); return r === false ? 'pas ouvert' : 'ok'; } catch (e) { return 'erreur : ' + (e && e.message); } });
  await page.waitForTimeout(6000);
  await ecrire('mq-01-ouvert');
  const mesure = () => page.evaluate(() => {
    const q = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), h: Math.round(b.height), pos: getComputedStyle(e).position }; };
    const h = document.querySelector('.px-hote:not([hidden])');
    return { courant: window.ploxi0n.routeur.courant(), ih: innerHeight, hote: q('.px-hote:not([hidden])'), bandeMusique: q('.mq-b3'), barreKoins: q('.px-koin-barre'), koins: q('.px-koins-r'),
      bas: [innerHeight - 20, innerHeight - 60, innerHeight - 100, innerHeight - 140].map(y => { const e = document.elementFromPoint(innerWidth / 2, y); return y + ' ' + (e ? e.tagName + '.' + String(e.className).slice(0, 50) : '-'); }),
      texte: h ? h.innerText.slice(0, 160) : null };
  });
  const r = { ouvert, avant: await mesure() };
  // descendre dans la liste : la bande de Musique doit rester au-dessus de la bande des koins
  await page.evaluate(() => { const h = document.querySelector('.px-hote:not([hidden])'); if (h) h.scrollTop = 600; }); await page.waitForTimeout(500);
  r.apres = await mesure();
  await ecrire('mq-02-defile');
  return r;
}
