// ⇩ (0.99.95, RS-7 : « pas de co dans le labo, je dois pouvoir télécharger des playlists ou des albums ») garder la file du lecteur commun sur le
// téléphone (Filesystem.downloadFile), la copie lue par l'<audio> du compte (media) ; ◇ « chaque mot est un ploxion » : un mot inconnu devient un ploxion
export default async function ({ page, ecrire, telechargesFaux }) {
  const passer = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /passer/i.test(x.textContent)); if (b) b.click(); const o = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'ok'); if (o) o.click(); });
  await passer(); await page.waitForTimeout(600);
  // le lecteur commun du labo, avec une playlist dans sa file
  await page.evaluate(() => { window.jOSMusique = { pause() {}, file: () => ({ index: 0, items: [{ source: 'fichier', id: '0123456789abcdef', titre: 'Pranava', artistes: [{ nom: 'xerion-2' }], liste: 'Le labo sans réseau' }, { source: 'fichier', id: 'fedcba9876543210', titre: 'Adhana' }, { source: 'ytmusic', id: 'yt', titre: 'pas gardable' }] }) }; });
  await page.evaluate(() => window.ploxi0n.routeur.ouvrir('hors-ligne')); await page.waitForTimeout(900);
  await page.evaluate(() => document.querySelector('[data-hl="garder"]').click()); await page.waitForTimeout(1500);
  const r = {};
  r.telecharges = telechargesFaux.map(t => [t.url.replace(/^https:\/\/labo\.j0bot\.ch/, ''), t.path.replace(/[a-z0-9]+\./, '*.'), t.auth]);
  r.page = await page.evaluate(() => ({ msg: (document.querySelector('[data-hl-msg]') || {}).textContent, etat: (document.querySelector('[data-hl-etat]') || {}).textContent, listes: [...document.querySelectorAll('.px-hl-nom b')].map(b => b.textContent) }));
  await page.evaluate(() => document.querySelector('[data-hl-ouvrir]').click()); await page.waitForTimeout(300);
  await ecrire('hl-01-garde');
  // l'<audio> du compte (le lecteur commun) lit la copie du téléphone : sans réseau, sans compte
  r.audio = await page.evaluate(async () => { const a = new Audio(); a.src = '/px/boxion/file/0123456789abcdef'; for (let i = 0; i < 20 && !String(a.src).includes('_capacitor_file_'); i++) await new Promise(x => setTimeout(x, 50)); return a.src; });
  // ◇ un mot inconnu : il devient un ploxion
  r.mot = await page.evaluate(async () => { await window.jOS.openPloxion('Fleur de lys'); await new Promise(x => setTimeout(x, 800)); return { courant: window.ploxi0n.routeur.courant(), titre: (document.querySelector('.px-hote:not([hidden]) .px-mot-tete h2') || {}).textContent, catalogue: window.ploxi0n.routeur.catalogue().some(p => p.id === 'fleur-de-lys') }; });
  await ecrire('hl-02-mot');
  return r;
}
