// ⇪ (0.99.83, RS-7 : « avoir l'option partager avec ploxi0n ») ce que l'extension de partage dépose (une photo, un fichier, un lien) : relevé
// au retour au premier plan, la feuille, ✎ un tsoin (noté, effacé de la boîte), puis un autre envoi « à un ploxion » (Proche s'ouvre avec).
export default async function ({ page, ecrire, partageFaux }) {
  const clic = (re) => page.evaluate((s) => { const b = [...document.querySelectorAll('button')].find(x => new RegExp(s, 'i').test(x.textContent)); if (b) b.click(); return !!b; }, re);
  await clic('passer'); await page.waitForTimeout(600); await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'ok'); if (b) b.click(); });
  const r = {};
  r.vide = await page.evaluate(async () => window.ploxi0n.partageRecu.relever({ nouveau: true }));
  partageFaux.push({ id: '1795000000000-a1b2c3', le: Date.now() - 60000, texte: 'regarde ça', liens: ['https://example.org/'], fichiers: [{ nom: 'IMG_0001.jpg', type: 'public.jpeg', taille: 204800, chemin: '/var/mobile/groupe/Partage/1795000000000-a1b2c3/IMG_0001.jpg' }, { nom: 'plan.pdf', type: 'com.adobe.pdf', taille: 51200, chemin: '/var/mobile/groupe/Partage/1795000000000-a1b2c3/plan.pdf' }] });
  r.attente = await page.evaluate(async () => window.ploxi0n.partageRecu.relever({ nouveau: true }));
  await page.waitForTimeout(500);
  await ecrire('partage-01-feuille');
  r.feuille = await page.evaluate(() => { const f = document.querySelector('.px-recu'); return f ? { titre: f.querySelector('.px-recu-t').textContent, boutons: [...f.querySelectorAll('[data-recu]')].map(b => b.getAttribute('data-recu')), img: f.querySelectorAll('.px-recu-im img').length } : null; });
  await page.evaluate(() => document.querySelector('[data-recu="tsoin"]').click()); await page.waitForTimeout(600);
  r.apresTsoin = { boite: partageFaux.length, feuille: await page.evaluate(() => !!document.querySelector('.px-recu')) };
  partageFaux.push({ id: '1795000000001-d4e5f6', le: Date.now(), texte: '', liens: ['https://example.org/b'], fichiers: [] });
  await page.evaluate(async () => window.ploxi0n.partageRecu.relever({ nouveau: true })); await page.waitForTimeout(400);
  await page.evaluate(() => document.querySelector('[data-recu="ploxion"]').click()); await page.waitForTimeout(200);
  await ecrire('partage-02-a-un-ploxion');
  await page.evaluate(() => { const b = document.querySelector('[data-recu-px="proche"]'); if (b) b.click(); }); await page.waitForTimeout(1500);
  r.ploxion = await page.evaluate(() => ({ courant: window.ploxi0n.routeur.courant(), feuille: !!document.querySelector('.px-recu') }));
  r.boiteFin = partageFaux.length;
  return r;
}
