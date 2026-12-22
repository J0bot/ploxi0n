// @bion scanner-sources — ce que le monde sait d'un objet : l'encyclopédie, le produit par son code, le livre, les guides pour réparer, la notice | api: creerSourcesObjet, lienNotice
// ◎ (2.0.8, RS-7 : « trouve les instructions pour n'importe quoi et donne toutes les infos d'un objet »). Un NOM ou un CODE part, sur ton geste ; jamais une
// image, jamais ta position. Des sources publiques, sans clé : Wikipédia, Open Food Facts et ses sœurs, Open Library, iFixit. Chacune est citée et ouvrable.
const net = (s, n = 600) => { const t = String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t; };
const https = (u) => { try { const x = new URL(u); if (x.protocol === 'http:' && /(^|\.)(openlibrary|openfoodfacts|wikipedia|wikimedia|ifixit)\.(org|com)$/.test(x.hostname)) x.protocol = 'https:'; return x.protocol === 'https:' ? x.href : ''; } catch (e) { return ''; } };
/** chercher la notice dans le navigateur : le nom exact entre guillemets */
export const lienNotice = (c) => 'https://duckduckgo.com/?q=' + encodeURIComponent((c.modele ? '"' + (c.marque ? c.marque + ' ' : '') + c.modele + '"' : c.chercher || c.nom) + ' notice mode d\'emploi pdf');

/** requete({ methode, url, delai, essais }) → { status, json } (le HTTP natif de l'app, sans le labo) */
export function creerSourcesObjet({ requete }) {
  const lire = async (url) => { const r = await requete({ methode: 'GET', url, entetes: { Accept: 'application/json' }, delai: 9000, essais: 2 }); if (r.status === 404) return null; if (r.status !== 200) throw new Error('la source répond ' + r.status); return r.json; }, q = encodeURIComponent;
  async function wikipedia(mots, langue = 'fr') {
    if (!mots) return null; const d = await lire('https://' + langue + '.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&generator=search&gsrlimit=1&gsrsearch=' + q(mots) + '&prop=extracts|pageimages|info&exintro=1&explaintext=1&piprop=thumbnail&pithumbsize=480&inprop=url&redirects=1'), p = d && d.query && (d.query.pages || [])[0];
    return p && p.extract ? { source: 'Wikipédia', titre: net(p.title, 120), texte: net(p.extract, 900), image: https(p.thumbnail && p.thumbnail.source), lien: https(p.fullurl) } : null;
  }
  async function produit(ean) {
    const d = await lire('https://world.openfoodfacts.org/api/v2/product/' + q(ean) + '.json?product_type=all&fields=product_name,product_name_fr,brands,quantity,categories,ingredients_text_fr,ingredients_text,allergens_tags,image_front_url,url,nutriscore_grade'), p = d && d.product; if (!p || !(p.product_name_fr || p.product_name || p.brands)) return null;
    const f = [['marque', p.brands], ['quantité', p.quantity], ['ingrédients', p.ingredients_text_fr || p.ingredients_text], ['allergènes', (p.allergens_tags || []).map((x) => String(x).replace(/^..:/, '')).join(', ')], ['nutri-score', /^[a-e]$/.test(p.nutriscore_grade || '') ? p.nutriscore_grade.toUpperCase() : '']].filter((x) => x[1]).map(([k, v]) => [k, net(v, 400)]);
    return { source: 'Open Food Facts', titre: net(p.product_name_fr || p.product_name || p.brands, 120), texte: '', faits: f, image: https(p.image_front_url), lien: https(p.url) || 'https://world.openfoodfacts.org/product/' + q(ean) };
  }
  async function livre(isbn) {
    const d = await lire('https://openlibrary.org/api/books?bibkeys=ISBN:' + q(isbn) + '&format=json&jscmd=data'), p = d && d['ISBN:' + isbn]; if (!p) return null;
    return { source: 'Open Library', titre: net(p.title, 160), texte: net(p.subtitle || (p.excerpts && p.excerpts[0] && p.excerpts[0].text) || '', 500), faits: [['auteurs', (p.authors || []).map((a) => a.name).join(', ')], ['éditeur', (p.publishers || []).map((a) => a.name).join(', ')], ['paru', p.publish_date], ['pages', p.number_of_pages]].filter((x) => x[1]).map(([k, v]) => [k, net(v, 200)]), image: https(p.cover && p.cover.medium), lien: https(p.url) };
  }
  /** les guides iFixit : la liste, puis un guide entier (ses étapes, ses outils) */
  async function guides(mots) { const d = await lire('https://www.ifixit.com/api/2.0/search/' + q(mots) + '?filter=guide&limit=6&langid=fr'); return ((d && d.results) || []).filter((x) => x && x.guideid).slice(0, 6).map((x) => ({ id: +x.guideid, titre: net(x.title, 140), lien: https(x.url) })); }
  async function guide(id) {
    const d = await lire('https://www.ifixit.com/api/2.0/guides/' + (+id) + '?langid=fr'); if (!d || !Array.isArray(d.steps)) return null;
    return { source: 'iFixit', titre: net(d.title, 160), difficulte: net(d.difficulty, 40), temps: net(d.time_required, 40), outils: (d.tools || []).map((t) => net(t.text || t.name, 80)).filter(Boolean).slice(0, 12), etapes: d.steps.slice(0, 60).map((s) => ({ titre: net(s.title, 100), lignes: (s.lines || []).map((l) => net(l.text_rendered || l.text_raw, 500)).filter(Boolean), image: https(s.media && s.media.data && s.media.data[0] && (s.media.data[0].medium || s.media.data[0].standard)) })), lien: https(d.url) };
  }
  return {
    wikipedia, produit, livre, guides, guide,
    /** tout ce qu'on trouve sur une croyance du cerveau (rust/ploxi-coeur/src/objet.rs) ; chaque source échoue seule */
    async infos(c) {
      const sans = (p) => p.catch(() => null), out = []; if (c.quoi === 'livre') out.push(await sans(livre(c.code))); else if (c.quoi === 'produit') out.push(await sans(produit(c.code)));
      const mots = c.quoi === 'livre' || c.quoi === 'produit' ? '' : c.chose || (c.quoi === 'modele' ? c.marque : c.nom); let w = null; if (mots) { w = await sans(wikipedia(mots)); if (!w && c.en) w = await sans(wikipedia(c.en, 'en')); } if (w) out.push(w); return out.filter(Boolean);
    },
    async reparer(c) { const a = c.chercher || c.nom; let l = a ? await guides(a) : []; if (!l.length && c.en) l = await guides(c.en); return l; },
  };
}
