// ⧗ (0.99.105) le tsoin engine dans l'app : le Qwen du PC (simulé, 192.168.1.20:8755 /qwen) ; on lui écrit, la réponse revient par le pont
export default async function ({ page, ecrire }) {
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /passer/i.test(x.textContent)); if (b) b.click(); });
  await page.evaluate(() => localStorage.setItem('ploxi.bion.lien', 'ploxi-bion:http://192.168.1.20:8755#cle-fausse-0123'));
  await page.evaluate(() => window.ploxi0n.routeur.faire('engine'));
  await page.waitForTimeout(5000);
  await ecrire('engine-01-ouvert');
  const cadre = page.frames().find((f) => f.url().includes('natifs/index.html'));
  const r = { cadre: !!cadre };
  if (!cadre) return r;
  const actif = () => cadre.evaluate(() => { const a = document.activeElement; return a ? a.tagName + (a.id ? '#' + a.id : '') : null; });
  // le champ « parler à ton Qwen », sous le bilan de Rosa : on descend du haut de la page jusqu'à ce qu'egui lui donne le clavier (un toucher,
  // comme le doigt) ; les captures ne sont pas à ×2 ici, on ne vise pas en pixels d'image
  for (let y = 200; y < 330 && r.focus == null; y += 8) { await page.touchscreen.tap(130, y); await page.waitForTimeout(150); if (await actif() === 'INPUT') r.focus = y; }
  await page.keyboard.type('salut Qwen', { delay: 40 }); await page.waitForTimeout(300);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(2500);
  await ecrire('engine-02-la-reponse');
  return r;
}
