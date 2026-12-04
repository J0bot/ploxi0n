// 🚗 (0.99.31, RS-7 : « ploxion sur CarPlay ») : Proche démarre (RS-3 et RS-4 partagent leur position, RS-4 un rendez-vous) ; la voiture se branche ;
// le modèle envoyé au Swift a les deux onglets (potes : les plus proches d'abord, l'itinéraire dans Plans ; ambiances) ; toucher « pluie » la
// lance sans l'écran des Ambiances (un hôte caché), le modèle le dit (« joue · 60 % ») ; « tout couper » la coupe.
// ♫ (0.99.103) puis la musique hors ligne : la bibliothèque envoyée au Swift, la voiture qui joue fait taire l'iPhone, et l'inverse.
export default async function ({ page }) {
  const r = {};
  for (let i = 0; i < 3; i++) { await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /^(ok|plus tard|passer)$/i.test(x.textContent.trim())); if (b) b.click(); }); await page.waitForTimeout(250); }
  r.pont = await page.evaluate(() => !!window.ploxi0n_carplay);
  await page.evaluate(() => window.ploxi0n.routeur.ouvrir('proche')); await page.waitForTimeout(1000);
  await page.evaluate(() => { const h = document.querySelector('.px-proche'); h.querySelector('[data-pr-nom]').value = 'RS-7'; h.querySelector('[data-pr-salle]').value = 'soiree'; h.querySelector('[data-pr="allumer"]').click(); });
  await page.waitForTimeout(7000);
  globalThis.carplayBrancher(true); await page.waitForTimeout(800);
  const modele = () => globalThis.carplayModele || null;
  const m = modele(); const [potes, amb] = (m && m.onglets) || [];
  r.onglets = m && m.onglets.map(o => o.titre);
  r.potes = potes && potes.sections.map(s => s.titre + ' : ' + s.items.map(i => i.texte + ' — ' + i.detail + (i.url ? ' ↗' : '')).join(' | '));
  r.ambiances = amb && amb.sections.map(s => s.titre + ' : ' + s.items.length);
  globalThis.carplayToucher('son:pluie'); await page.waitForTimeout(1200);
  r.apresPluie = { hoteCache: await page.evaluate(() => !!document.querySelector('[data-carplay] .px-ambiances')), modele: (modele().onglets[1].sections.find(s => s.titre === 'les sons').items.find(i => i.id === 'son:pluie') || {}).detail, enCours: modele().onglets[1].sections.map(s => s.titre) };
  globalThis.carplayToucher('sons:couper'); await page.waitForTimeout(1200);
  r.apresCouper = (modele().onglets[1].sections.find(s => s.titre === 'les sons').items.find(i => i.id === 'son:pluie') || {}).detail;
  r.poses = globalThis.carplayPoses;
  // ♫ (0.99.103) la musique hors ligne dans la voiture : une playlist du lecteur commun (un faux jOSMusique) est gardée sur le téléphone ; la
  // bibliothèque part au Swift (seulement les titres descendus) ; la voiture joue → l'iPhone se tait ; ▶ sur l'iPhone → la voiture s'arrête
  r.musique = await page.evaluate(async () => {
    const pauses = { labo: 0 };
    window.jOSMusique = { file: () => ({ index: 0, items: [{ source: 'fichier', id: '0123456789abcdef', titre: 'Pranava', liste: 'Le labo', secondes: 245 }, { source: 'fichier', id: 'fedcba9876543210', titre: 'Deux', liste: 'Le labo' }] }), pause: () => { pauses.labo++; } };
    const hl = window.ploxi0n.horsLigne; await hl.pret;
    const g = await hl.garderFile();
    for (let i = 0; i < 40 && hl.attente(); i++) await new Promise(res => setTimeout(res, 100));
    return { liste: g.liste && g.liste.nom, aGarder: g.aGarder, attente: hl.attente(), pauses };
  });
  await page.waitForTimeout(600);
  const bib = globalThis.carplayMusique || null;
  r.bibliotheque = bib && bib.listes.map(l => l.nom + ' : ' + l.titres.map(t => t.titre + ' (' + t.duree + ' s) ' + t.fichier).join(' | '));
  r.envoisMusique = globalThis.carplayMusiques || 0;
  // l'iPhone joue la liste gardée, puis la voiture se met à jouer : l'iPhone se tait
  const id = await page.evaluate(() => window.ploxi0n.horsLigne.listes()[0].id);
  r.arretsAvant = globalThis.carplayArrets || 0;
  await page.evaluate((x) => window.ploxi0n.horsLigne.jouer(x, 0), id); await page.waitForTimeout(400);
  r.iphoneJoueArreteLaVoiture = (globalThis.carplayArrets || 0) > r.arretsAvant;
  globalThis.carplayJoue({ etat: 'joue', liste: id, i: 1, titre: 'Deux' }); await page.waitForTimeout(400);
  r.iphoneApresVoiture = await page.evaluate(() => ({ enLecture: window.ploxi0n.horsLigne.enLecture(), etatVoiture: window.ploxi0n_carplay.musique().etat }));
  return r;
}
