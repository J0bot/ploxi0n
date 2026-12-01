// ◇ CHAQUE MOT EST UN PLOXION (0.99.95, RS-7 : « quand y a un ploxion qui existe pas, il faut le créer, pck chaque mot est un ploxion »).
// Un ploxion demandé qui n'existe nulle part (ni dans l'app, ni dans le pack, ni au labo : /ouvre fleur, un lien jOS.openPloxion('fleur'), la
// recherche de l'accueil + Entrée) est CRÉÉ : un vrai ploxion du catalogue (catégorie « mots »), avec son glyphe (la même graine partout),
// ce que tu en écris (gardé), ce que le wiki du labo en dit, le web (Brave Search), et les ploxions qui en parlent.
// Le boxion local : « mots/liste » [{ id, nom, le }], « mots/<id> » { nom, notes, le }.
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** « Fleur de lys » → « fleur-de-lys » (l'identifiant du ploxion ; le nom garde le mot tel quel) */
export const slugMot = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
/** un mot qui peut devenir un ploxion (pas une adresse, pas une commande, pas une phrase) */
export function estMot(t) { const s = String(t || '').trim(); return !!s && s.length <= 48 && !/[/:@#?\\<>]/.test(s) && s.split(/\s+/).length <= 4 && !!slugMot(s); }

/**
 * glyphe(p) → svg ; catalogue() → les ploxions ; ouvrir(id) ; wiki(el, chemin) → monte le lecteur du wiki ; web(texte) → le navigateur ; boxion
 */
export function creerMots({ W = globalThis.window, boxion = null, glyphe = () => '', catalogue = () => [], ouvrir = () => {}, wiki = null, web = null, existe = () => false } = {}) {
  let liste = [];
  const pret = (async () => { if (!boxion) return; try { liste = (await boxion.get('mots', 'liste')) || []; } catch (e) { liste = []; } for (const m of liste) enregistrer(m); })();
  const fiche = (m) => ({ id: m.id, nom: m.nom, icone: '◇', interne: true, mot: true, cat: 'mots', categorie: 'mots', description: 'un mot du xerboxion, donc un ploxion' });

  function mount(m) {
    return (h) => {
      h.innerHTML = '<div class="px-page px-mot"><div class="px-mot-tete"><span class="px-ic px-mot-g">' + glyphe(fiche(m)) + '</span><div><h2>' + esc(m.nom) + '</h2><p class="px-sous">un mot du xerboxion, donc un ploxion</p></div></div>'
        + '<textarea class="px-mot-notes" data-mot-notes rows="5" placeholder="ce que c\'est pour toi, à quoi ça sert, ce que ça ouvre…"></textarea>'
        + '<div class="px-mot-liens">' + (wiki ? '<button type="button" data-mot="wiki">◇ ce que le wiki en dit</button>' : '') + (web ? '<button type="button" data-mot="web">◎ sur le web</button>' : '') + '</div>'
        + '<div data-mot-wiki></div><h3 class="px-mot-h">les ploxions qui en parlent</h3><div class="px-mot-proches" data-mot-proches></div></div>';
      const notes = h.querySelector('[data-mot-notes]');
      if (boxion) boxion.get('mots', m.id).then((x) => { if (x && x.notes && !notes.value) notes.value = x.notes; }).catch(() => {});
      let t = 0; notes.addEventListener('input', () => { W.clearTimeout(t); t = W.setTimeout(() => { if (boxion) boxion.put('mots', m.id, { nom: m.nom, notes: notes.value, le: Date.now() }).catch(() => {}); }, 400); });
      const q = slugMot(m.nom).replace(/-/g, ' '), proches = (catalogue() || []).filter(p => p && p.id !== m.id && (String(p.nom || '') + ' ' + String(p.description || '') + ' ' + p.id).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q)).slice(0, 12);
      h.querySelector('[data-mot-proches]').innerHTML = proches.length ? proches.map(p => '<button type="button" class="px-ligne" data-mot-va="' + esc(p.id) + '"><span class="px-ic">' + glyphe(p) + '</span><span class="px-ligne-t"><b>' + esc(p.nom || p.id) + '</b></span></button>').join('') : '<p class="px-sous">aucun pour l\'instant</p>';
      h.addEventListener('click', (e) => {
        const va = e.target.closest('[data-mot-va]'); if (va) { ouvrir(va.getAttribute('data-mot-va')); return; }
        const b = e.target.closest('[data-mot]'); if (!b) return;
        if (b.getAttribute('data-mot') === 'wiki' && wiki) { const z = h.querySelector('[data-mot-wiki]'); if (!z.firstChild) wiki(z, '/wiki/' + slugMot(m.nom)); }
        if (b.getAttribute('data-mot') === 'web' && web) web(m.nom);
      });
      return { unmount() { W.clearTimeout(t); h.innerHTML = ''; } };
    };
  }
  function enregistrer(m) { if (!W) return; W.jOSApps = W.jOSApps || {}; if (!W.jOSApps[m.id]) W.jOSApps[m.id] = { manifest: { id: m.id, name: m.nom, icon: '◇' }, mount: mount(m) }; }
  /** créer le ploxion d'un mot (rien si ce n'est pas un mot) ; → son identifiant */
  async function creer(texte) {
    await pret;
    if (!estMot(texte)) return null;
    const id = slugMot(texte), nom = String(texte).trim();
    if (existe(id) && !liste.some(m => m.id === id)) return id;   // un vrai ploxion porte déjà ce nom : c'est lui
    if (!liste.some(m => m.id === id)) { const m = { id, nom, le: Date.now() }; liste = [m, ...liste].slice(0, 500); enregistrer(m); if (boxion) await boxion.put('mots', 'liste', liste).catch(() => {}); }
    return id;
  }
  return { pret, creer, ploxions: () => liste.map(fiche), liste: () => liste.map(m => ({ ...m })) };
}
