// ◍ LE PLOXION CONTACTS (0.99.73, RS-7 : « un ploxion contacts pour tous les contacts de toutes les plateformes ; tout ce qui est possible
// d'importer, on l'importe » ; docs/CONTACTS-ET-PARTAGE.md, les décisions prises : d'abord le ploxion, un petit plugin maison en lecture seule).
//   - importer : les Contacts de l'iPhone (PloxiContacts, avec la permission), un fichier .vcf (Contacts, Google, Outlook, Proton), l'export de
//     Telegram (result.json), celui d'Instagram (followers / following) ; une fiche par personne, fusionnée (bion jOSContacts) ;
//   - lier : une fiche → un xerion (RS-3, un pseudo du labo), une clé de Proche (un pote du maillage) ;
//   - écrire : le meilleur chemin d'abord (Proche s'il est autour, le xerboxion s'il est lié, puis Messages, WhatsApp, Signal, Telegram, e-mail).
// Tout reste sur le téléphone (boxion_local « contacts/fiches ») ; rien ne part au labo.
import { lireFichier, depuisIos, fusionner, ecrire, fiche as ficheVide } from '../bions/contacts.js';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** plugin : PloxiContacts (lister() → { contacts }, ou null hors de l'iPhone) ; fichiers.ouvrir({ types }) → [File] ; ouvrirLien(url) ; ouvrir(id) ; autour() → [clés Proche] */
export function creerContacts({ W = globalThis.window, boxion, plugin = null, fichiers = null, ouvrirLien = () => {}, ouvrir = () => {}, autour = () => [], vibrer = () => {} } = {}) {
  let fiches = [], q = '', vue = null, info = '', peindre = () => {};
  const pret = boxion.get('contacts', 'fiches').then(l => { if (Array.isArray(l)) fiches = l.map(ficheVide); }).catch(() => {});
  const garder = () => boxion.put('contacts', 'fiches', fiches).catch(() => {});
  async function ajouter(l, quoi) {
    await pret; const avant = fiches.length;
    fiches = fusionner(fiches, l); await garder();
    info = quoi + ' : ' + l.length + ' lus · ' + (fiches.length - avant) + ' nouvelles fiches · ' + fiches.length + ' en tout'; vibrer('succes'); peindre();
    return { lus: l.length, nouvelles: fiches.length - avant, total: fiches.length };
  }
  async function importerIphone() {
    if (!plugin) { info = 'les Contacts de l\'iPhone : dans l\'app sur l\'iPhone'; peindre(); return null; }
    try { const r = await plugin.lister(); return ajouter(((r && r.contacts) || []).map(depuisIos), 'Contacts de l\'iPhone'); }
    catch (e) { info = 'les Contacts : ' + (e && e.message ? e.message : 'refusé') + ' (Réglages › ploxi0n › Contacts)'; peindre(); return null; }
  }
  async function importerFichier(f) {
    const t = await f.text(); const l = lireFichier(f.name, t);
    if (!l.length) { info = f.name + ' : rien de lisible (un .vcf, le result.json de Telegram, les followers d\'Instagram)'; peindre(); return null; }
    return ajouter(l, f.name);
  }
  function lier(i, { xerion, proche }) {
    const f = fiches[i]; if (!f) return; f.lien = { ...(f.lien || {}) };
    if (xerion != null) f.lien.xerion = String(xerion).trim().slice(0, 40) || undefined;
    if (proche != null) f.lien.proche = String(proche).trim().slice(0, 80) || undefined;
    garder(); peindre();
  }
  const liees = () => fiches.filter(f => f.lien && (f.lien.xerion || f.lien.proche)).length;
  const visibles = () => { const s = norm(q); return fiches.map((f, i) => ({ f, i })).filter(({ f }) => !s || norm([f.nom, ...f.tel, ...f.mail, ...Object.values(f.social)].join(' ')).includes(s)).sort((a, b) => a.f.nom.localeCompare(b.f.nom)); };

  function mount(hote) {
    let vivant = true;
    hote.innerHTML = '<div class="px-page px-ct"><p class="px-grave">◍ contacts</p><div class="px-ct-b"><button type="button" data-ct="iphone">◍ les Contacts de l\'iPhone</button><button type="button" data-ct="fichier">▤ un fichier</button></div>'
      + '<p class="px-sous" data-ct-info></p><input class="px-ct-q" data-ct-q data-ecrit placeholder="chercher un nom, un numéro, un pseudo" autocomplete="off"><div data-ct-corps></div></div>';
    const $ = (s) => hote.querySelector(s);
    peindre = () => {
      if (!vivant) return;
      $('[data-ct-info]').textContent = info || (fiches.length ? fiches.length + ' fiches · ' + liees() + ' liées au xerboxion' : 'importe tes contacts : tout reste sur ton téléphone');
      const corps = $('[data-ct-corps]');
      if (vue != null && fiches[vue]) {
        const f = fiches[vue], ch = ecrire(f, { autour: (() => { try { return autour() || []; } catch (e) { return []; } })() });
        corps.innerHTML = '<button type="button" class="px-ct-ret" data-ct-ret>‹ tous</button><h3 class="px-ct-nom">' + esc(f.nom || '(sans nom)') + '</h3>'
          + '<p class="px-sous">' + esc(f.sources.join(' · ')) + (f.org ? ' · ' + esc(f.org) : '') + '</p>'
          + [...f.tel.map(t => ['☏', t]), ...f.mail.map(m => ['@', m]), ...Object.entries(f.social).map(([k, v]) => [k, v]), ...(f.anniversaire ? [['✦', f.anniversaire]] : []), ...(f.adresse ? [['⌖', f.adresse]] : [])].map(([k, v]) => '<p class="px-ct-l"><b>' + esc(k) + '</b> ' + esc(v) + '</p>').join('')
          + '<h4>écrire</h4><div class="px-ct-ecrire">' + (ch.map((c, k) => '<button type="button" data-ct-ecrire="' + k + '">' + esc(c.nom) + '</button>').join('') || '<p class="px-sous">aucun chemin : ni numéro, ni e-mail, ni pseudo</p>') + '</div>'
          + '<h4>lier au xerboxion</h4><label class="px-ct-lien">xerion <input data-ct-lien="xerion" data-ecrit placeholder="RS-3, un pseudo du labo" value="' + esc((f.lien && f.lien.xerion) || '') + '"></label>'
          + '<label class="px-ct-lien">pote de Proche <input data-ct-lien="proche" data-ecrit placeholder="sa clé (Proche › potes)" value="' + esc((f.lien && f.lien.proche) || '') + '"></label>';
        corps.__ch = ch; return;
      }
      corps.innerHTML = visibles().slice(0, 400).map(({ f, i }) => '<button type="button" class="px-ct-f" data-ct-i="' + i + '"><b>' + esc(f.nom || f.tel[0] || f.mail[0] || '?') + '</b><small>' + esc([f.tel[0], f.mail[0]].filter(Boolean).join(' · ') || Object.values(f.social)[0] || '') + (f.lien && (f.lien.xerion || f.lien.proche) ? ' · ⬡' : '') + '</small></button>').join('')
        || '<p class="px-sous">' + (fiches.length ? 'personne pour « ' + esc(q) + ' »' : 'aucune fiche pour l\'instant') + '</p>';
    };
    hote.addEventListener('input', (e) => { if (e.target.matches('[data-ct-q]')) { q = e.target.value; peindre(); } });
    hote.addEventListener('change', (e) => { const l = e.target.closest('[data-ct-lien]'); if (l && vue != null) lier(vue, { [l.getAttribute('data-ct-lien')]: l.value }); });
    hote.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-ct]');
      if (b && b.getAttribute('data-ct') === 'iphone') { vibrer('selection'); info = 'je lis les Contacts…'; peindre(); await importerIphone(); return; }
      if (b && b.getAttribute('data-ct') === 'fichier') { vibrer('selection'); const l = fichiers ? await fichiers.ouvrir({ types: '.vcf,text/vcard,text/x-vcard,application/json,.json', plusieurs: true }) : []; for (const f of l || []) await importerFichier(f); return; }
      const f = e.target.closest('[data-ct-i]'); if (f) { vue = +f.getAttribute('data-ct-i'); vibrer('selection'); peindre(); hote.scrollTop = 0; return; }
      if (e.target.closest('[data-ct-ret]')) { vue = null; peindre(); return; }
      const w = e.target.closest('[data-ct-ecrire]'); if (w) { const c = ($('[data-ct-corps]').__ch || [])[+w.getAttribute('data-ct-ecrire')]; if (!c) return; vibrer('fx-arrivee'); if (c.url) ouvrirLien(c.url); else if (c.ouvrir) ouvrir(c.ouvrir); }
    });
    pret.then(() => peindre());
    return { unmount() { vivant = false; peindre = () => {}; hote.innerHTML = ''; } };
  }
  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps.contacts = { manifest: { id: 'contacts', name: 'Contacts', icon: '◍' }, mount }; }
  return { mount, pret, importerIphone, importerFichier, lier, fiches: () => fiches.slice(), liees,
    ploxion: { id: 'contacts', nom: 'Contacts', icone: '◍', interne: true, description: 'Tous tes contacts, de toutes les plateformes, en une fiche par personne ; les lier au xerboxion ; écrire par le meilleur chemin' } };
}
