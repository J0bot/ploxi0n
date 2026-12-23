// @bion moment — un moment proposé par l'iPhone (le Journal d'Apple) → de quoi remplir un tsoin : ses mots, son lieu, son heure | api: momentVersTsoin
// ◉ (2.2.0) m = { titre, debut, fin, lieux: [{ nom, ville, lat, lng }], chansons: [{ titre, artiste }], episodes, avec, seance, question, photos: [chemin] } (PloxiJournal.choisir)
const uniques = (l) => [...new Set(l.map((x) => String(x || '').trim()).filter(Boolean))];
export function momentVersTsoin(m) {
  if (!m || m.annule) return null;
  const lieux = (m.lieux || []).filter(Boolean), noms = uniques(lieux.map((l) => [l.nom, l.ville !== l.nom ? l.ville : ''].filter(Boolean).join(', '))), titre = String(m.titre || '').trim();
  const texte = uniques([titre, m.question ? '« ' + m.question + ' »' : '', m.seance ? '△ ' + m.seance : '', noms.filter((n) => n !== titre).length ? '◎ ' + noms.slice(0, 3).join(' · ') : '',
    ...uniques((m.chansons || []).map((c) => [c.titre, c.artiste].filter(Boolean).join(', '))).slice(0, 4).map((x) => '♫ ' + x), ...uniques((m.episodes || []).map((c) => [c.titre, c.emission].filter(Boolean).join(', '))).slice(0, 2).map((x) => '♫ ' + x), (m.avec || []).length ? 'avec ' + uniques(m.avec).slice(0, 6).join(', ') : '']).join('\n');
  const l = lieux.find((x) => Number.isFinite(x.lat) && Number.isFinite(x.lng));
  return { texte, lieu: l ? { lat: l.lat, lng: l.lng } : null, quand: Number.isFinite(m.debut) ? m.debut : null, photo: (m.photos || [])[0] || null };
}
