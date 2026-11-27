// @bion jOSContacts — les contacts de toutes les plateformes en une fiche par personne : vCard, Telegram, Instagram, les Contacts d'iOS ; fusion, chemins pour écrire | api: lireVcard, lireTelegram, lireInstagram, depuisIos, fusionner, ecrire, normTel
// ◍ (0.99.73, RS-7 : « tout ce qui est possible d'importer, on l'importe : les ploxions doivent servir à importer le téléphone en entier » ;
// docs/CONTACTS-ET-PARTAGE.md). Pur, sans DOM ni réseau : testé (tests/contacts.test.mjs). Tout reste sur le téléphone (boxion_local
// « contacts/fiches ») ; les contacts des autres ne deviennent jamais des données partagées.

/** un numéro comparable : chiffres seulement, +41 pour un 0 suisse en tête (07x… → +417x…) */
export function normTel(t) {
  let s = String(t || '').replace(/[^\d+]/g, ''); if (!s) return '';
  if (s.startsWith('00')) s = '+' + s.slice(2);
  if (/^0\d{9}$/.test(s)) s = '+41' + s.slice(1);
  return s;
}
const normMail = (m) => String(m || '').trim().toLowerCase();
const uniq = (l) => [...new Set(l.filter(Boolean))];
const SOCIAL = ['instagram', 'telegram', 'whatsapp', 'signal', 'discord', 'twitter', 'x', 'facebook', 'linkedin', 'tiktok', 'mastodon', 'snapchat'];

/** une fiche vide */
export const fiche = (o = {}) => ({ nom: String(o.nom || '').trim(), tel: uniq((o.tel || []).map(normTel)), mail: uniq((o.mail || []).map(normMail)), social: { ...(o.social || {}) },
  adresse: o.adresse || '', anniversaire: o.anniversaire || '', org: o.org || '', note: o.note || '', sources: uniq(o.sources || []), lien: o.lien || null });

/** déplier les lignes repliées d'une vCard (RFC 6350 : une ligne qui commence par un espace continue la précédente) */
const deplier = (t) => String(t || '').replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '');
const valeur = (v) => v.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');

/** lire un fichier .vcf (une ou plusieurs cartes) → [fiche] */
export function lireVcard(texte) {
  const out = []; let c = null;
  for (const brut of deplier(texte).split('\n')) {
    const l = brut.trim(); if (!l) continue;
    if (/^BEGIN:VCARD$/i.test(l)) { c = { nom: '', tel: [], mail: [], social: {}, sources: ['vcard'] }; continue; }
    if (/^END:VCARD$/i.test(l)) { if (c && (c.nom || c.tel.length || c.mail.length)) out.push(fiche(c)); c = null; continue; }
    if (!c) continue;
    const i = l.indexOf(':'); if (i < 0) continue;
    const tete = l.slice(0, i), v = valeur(l.slice(i + 1)), cle = tete.split(';')[0].replace(/^item\d+\./i, '').toUpperCase(), params = tete.toLowerCase();
    if (cle === 'FN') c.nom = v;
    else if (cle === 'N' && !c.nom) { const [fam, pre] = v.split(';'); c.nom = [pre, fam].filter(Boolean).join(' '); }
    else if (cle === 'TEL') c.tel.push(v);
    else if (cle === 'EMAIL') c.mail.push(v);
    else if (cle === 'ORG') c.org = v.split(';')[0];
    else if (cle === 'BDAY') c.anniversaire = v;
    else if (cle === 'NOTE') c.note = v.slice(0, 500);
    else if (cle === 'ADR') c.adresse = v.split(';').filter(Boolean).join(', ');
    else if (cle === 'X-SOCIALPROFILE' || cle === 'IMPP' || cle === 'URL') {
      const reseau = SOCIAL.find(s => params.includes('type=' + s) || params.includes('x-service-type=' + s) || v.toLowerCase().includes(s + '.') || v.toLowerCase().startsWith(s + ':'));
      if (reseau) c.social[reseau] = v.replace(/^[a-z-]+:/i, '').replace(/^https?:\/\/(www\.)?[^/]+\//, '').replace(/^x-apple:/i, '').replace(/\/$/, '');
    }
  }
  return out;
}

/** l'export de Telegram Desktop (result.json) : la section contacts → [fiche] */
export function lireTelegram(j) {
  const l = (j && j.contacts && j.contacts.list) || (Array.isArray(j) ? j : []);
  return l.filter(x => x && (x.first_name || x.last_name || x.phone_number)).map(x => fiche({ nom: [x.first_name, x.last_name].filter(Boolean).join(' '), tel: [x.phone_number], social: {}, sources: ['telegram'] }));
}

/** « Télécharger tes informations » d'Instagram (followers_1.json, following.json) → [fiche] (des pseudos, sans numéro) */
export function lireInstagram(j) {
  const l = Array.isArray(j) ? j : (j && (j.relationships_following || j.relationships_followers)) || [];
  return l.map(x => { const d = (x && x.string_list_data && x.string_list_data[0]) || {}; const p = d.value || (x && x.title) || ''; return p ? fiche({ nom: p, social: { instagram: p }, sources: ['instagram'] }) : null; }).filter(Boolean);
}

/** un contact de PloxiContacts (le natif : CNContactStore) → fiche */
export const depuisIos = (c) => fiche({ nom: c.nom || [c.prenom, c.famille].filter(Boolean).join(' '), tel: c.tels || [], mail: c.mails || [], social: c.social || {}, org: c.org || '', anniversaire: c.anniversaire || '', sources: ['ios'] });

/** reconnaître le fichier : vCard, Telegram, Instagram → [fiche] */
export function lireFichier(nom, texte) {
  const t = String(texte || '');
  if (/BEGIN:VCARD/i.test(t)) return lireVcard(t);
  let j = null; try { j = JSON.parse(t); } catch (e) { return []; }
  if (j && j.contacts) return lireTelegram(j);
  if (Array.isArray(j) && j[0] && j[0].string_list_data) return lireInstagram(j);
  if (j && (j.relationships_following || j.relationships_followers)) return lireInstagram(j);
  return [];
}

/** fusionner : même numéro, même e-mail ou même pseudo → une seule fiche (ses sources gardées) ; l'ordre d'arrivée est gardé */
export function fusionner(...listes) {
  const fiches = [];
  const cles = (f) => [...f.tel.map(t => 't:' + t), ...f.mail.map(m => 'm:' + m), ...Object.entries(f.social).filter(([, v]) => v).map(([k, v]) => 's:' + k + ':' + String(v).toLowerCase())];
  const index = new Map();
  for (const f0 of listes.flat()) {
    if (!f0) continue; const f = fiche(f0);
    const k = cles(f), deja = k.map(x => index.get(x)).find(x => x != null);
    if (deja == null) { fiches.push(f); for (const x of k) index.set(x, fiches.length - 1); continue; }
    const g = fiches[deja];
    g.nom = g.nom.length >= f.nom.length || /^[\w.]+$/.test(f.nom) ? g.nom || f.nom : f.nom;   // le nom le plus complet (pas un pseudo)
    g.tel = uniq([...g.tel, ...f.tel]); g.mail = uniq([...g.mail, ...f.mail]); g.social = { ...f.social, ...g.social }; g.sources = uniq([...g.sources, ...f.sources]);
    for (const c of ['adresse', 'anniversaire', 'org', 'note']) if (!g[c] && f[c]) g[c] = f[c];
    g.lien = g.lien || f.lien;
    for (const x of cles(g)) index.set(x, deja);
  }
  return fiches;
}

/** les chemins pour écrire à une fiche, du meilleur au moins bon : Proche (s'il est autour), le xerboxion (lié), iMessage, WhatsApp, Signal, Telegram, e-mail */
export function ecrire(f, { autour = [] } = {}) {
  const out = [], t = f.tel[0], t9 = t ? t.replace(/^\+/, '') : '';
  if (f.lien && f.lien.proche && autour.includes(f.lien.proche)) out.push({ via: 'proche', nom: 'Proche (autour, sans réseau)', ouvrir: 'proche' });
  if (f.lien && f.lien.xerion) out.push({ via: 'xerboxion', nom: 'le xerboxion (' + f.lien.xerion + ')', ouvrir: 'coord' });
  if (t) out.push({ via: 'sms', nom: 'Messages', url: 'sms:' + t });
  if (t) out.push({ via: 'whatsapp', nom: 'WhatsApp', url: 'https://wa.me/' + t9 });
  if (t) out.push({ via: 'signal', nom: 'Signal', url: 'sgnl://signal.me/#p/' + t });
  if (f.social.telegram) out.push({ via: 'telegram', nom: 'Telegram', url: 'tg://resolve?domain=' + encodeURIComponent(f.social.telegram) });
  else if (t) out.push({ via: 'telegram', nom: 'Telegram', url: 'tg://resolve?phone=' + t9 });
  if (f.social.instagram) out.push({ via: 'instagram', nom: 'Instagram', url: 'https://instagram.com/' + encodeURIComponent(f.social.instagram) });
  if (f.mail[0]) out.push({ via: 'mail', nom: 'e-mail', url: 'mailto:' + f.mail[0] });
  if (t) out.push({ via: 'tel', nom: 'appeler', url: 'tel:' + t });
  return out;
}
