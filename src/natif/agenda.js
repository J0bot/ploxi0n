// ▦ L'AGENDA POUR LE WIDGET CALENDRIER (0.99.78, RS-7 coord #2258 : « un widget calendrier pour ploxi0n » ; le plan de RS-1, docs/LOT-DU-JOUR.md).
// Les évènements à venir du calendrier de l'app (le ploxion calendar du labo : /px/calendrier/donnees.json, par le relais du mode connecté ;
// les trajets CFF y sont déjà ajoutés) → les 8 prochains dans « ploxi0n.agenda » (l'App Group) → le widget « Agenda » de PloxionWidgets.
// Le lecteur est tolérant (le format exact du labo est à confirmer par RS-1) : evenements | events | items, à la racine ou dans chaque groupe ;
// titre | title | nom ; debut | start | starts_at | date ; fin | end ; lieu | location ; couleur | color (sinon celle du groupe).
// Pur pour la lecture (extraireEvenements, prochains : testés) ; creerAgenda va chercher et écrit.

const premier = (o, ks) => { for (const k of ks) if (o && o[k] != null && o[k] !== '') return o[k]; return null; };
const quand = (v) => { if (v == null) return null; const t = typeof v === 'number' ? (v < 1e12 ? v * 1000 : v) : Date.parse(String(v).replace(' ', 'T')); return Number.isFinite(t) ? t : null; };
const listes = (o) => ['evenements', 'events', 'items'].map(k => o && o[k]).filter(Array.isArray);

/** un JSON du calendrier → [{ id, titre, debut, fin, lieu, couleur, journee }] (debut, fin en ms) */
export function extraireEvenements(j) {
  const brut = [];
  for (const l of listes(j)) for (const e of l) brut.push([e, null]);
  for (const g of (j && Array.isArray(j.groupes) ? j.groupes : j && Array.isArray(j.groups) ? j.groups : [])) for (const l of listes(g)) for (const e of l) brut.push([e, premier(g, ['couleur', 'color'])]);
  const out = [], vus = new Set();
  for (const [e, cg] of brut) {
    if (!e || typeof e !== 'object') continue;
    const debut = quand(premier(e, ['debut', 'start', 'starts_at', 'date_debut', 'date'])); if (debut == null) continue;
    const id = String(premier(e, ['id', 'uid']) ?? (debut + ':' + premier(e, ['titre', 'title', 'nom']))); if (vus.has(id)) continue; vus.add(id);
    const couleur = premier(e, ['couleur', 'color']) || cg;
    out.push({ id, titre: String(premier(e, ['titre', 'title', 'nom']) || '(sans titre)').slice(0, 80), debut, fin: quand(premier(e, ['fin', 'end', 'ends_at', 'date_fin'])),
      lieu: premier(e, ['lieu', 'location']) ? String(premier(e, ['lieu', 'location'])).slice(0, 60) : '', couleur: /^#[0-9a-f]{6}$/i.test(couleur || '') ? couleur : '', journee: !!premier(e, ['journee', 'all_day', 'allDay']) });
  }
  return out;
}

/** les n prochains (en cours compris : fin pas encore passée), du plus proche au plus loin */
export function prochains(l, maintenant, n = 8) {
  return l.filter(e => (e.fin != null ? e.fin : e.debut + 3600e3) > maintenant).sort((a, b) => a.debut - b.debut).slice(0, n);
}

const deux = (n) => (n < 10 ? '0' : '') + n;
const jour = (t) => { const d = new Date(t); return d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate()); };

/** ici() : (2.2.0) les rendez-vous du téléphone, déjà lus avec son accord (src/lot/agenda.js) ; ils suffisent, sans labo.
 *  fetch : celui du shim (relayé au labo en mode connecté) ; ecrire(texte) : la clé « ploxi0n.agenda » ; connecte() : le mode connecté */
export function creerAgenda({ fetch: f, ecrire = () => {}, maintenant = () => Date.now(), connecte = () => true, jours = 14, ici = async () => [] } = {}) {
  let der = '';
  async function maj() {
    const t = maintenant(), miens = extraireEvenements({ evenements: await ici().catch(() => []) }); let j = null;
    if (connecte()) { const r = await f('/px/calendrier/donnees.json?de=' + jour(t) + '&a=' + jour(t + jours * 864e5), { headers: { Accept: 'application/json' } }).catch(() => null); j = r && r.ok ? await r.json().catch(() => null) : null; }
    if (!j && !miens.length) return null;
    // le même rendez-vous des deux côtés (le calendrier du labo abonné dans le téléphone) : une seule fois
    const deja = new Set(), l = prochains([...miens, ...extraireEvenements(j)].filter((e) => { const k = e.debut + '|' + e.titre.toLowerCase(); return !deja.has(k) && deja.add(k); }), t);
    const texte = JSON.stringify({ evenements: l, le: t });
    const k = JSON.stringify(l); if (k !== der) { der = k; ecrire(texte); }
    return l;
  }
  return { maj };
}
