// ✚ (0.99.105) l'akinator médical dans l'app : le profil médical vit dans le boxion local de l'iPhone (espace « natifs »), il revient à
// l'ouverture ; ✕ effacer le retire du boxion aussi. Puis le chemin des urgences jusqu'à la fiche.
export default async function ({ page, ecrire }) {
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /passer/i.test(x.textContent)); if (b) b.click(); });
  await page.evaluate(() => window.ploxi0n.boxion.put('natifs', 'sante/profil.json', JSON.stringify({ allergies: 'pénicilline', anticoag: 1, anticoag_lequel: 'Eliquis', personne_a_prevenir: 'RS-3' })));
  await page.evaluate(() => window.ploxi0n.routeur.faire('akinatormed'));
  await page.waitForTimeout(5000);
  await ecrire('akm-01-ouvert');
  const cadre = page.frames().find((f) => f.url().includes('natifs/index.html'));
  const r = { cadre: !!cadre };
  const boite = await page.evaluate(() => { const f = document.querySelector('.px-natifs iframe').getBoundingClientRect(); return { x: f.x, y: f.y, l: f.width }; });
  r.boite = boite;
  // les captures sont à ×2.29 ici : on vise en pixels CSS (mesurés sur akm-01)
  await page.mouse.click(70, 115); await page.waitForTimeout(700);
  await ecrire('akm-02-profil');
  r.avant = await page.evaluate(() => window.ploxi0n.boxion.get('natifs', 'sante/profil.json'));
  // ✕ effacer de cet appareil : le pont le dit à la page, qui l'efface du boxion local
  await page.mouse.click(152, 394); await page.waitForTimeout(1200);
  r.apres = await page.evaluate(() => window.ploxi0n.boxion.get('natifs', 'sante/profil.json'));
  await ecrire('akm-03-efface');
  return r;
}
