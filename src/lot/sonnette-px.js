// @bion sonnette-px — être joignable : la sonnette de ton boxion dans l'app, sa section dans Appel, et ce qui arrive quand quelqu'un appelle | api: creerSonnettePx
// 🔔 (2.2.0) relie trois choses : creerSonnetteApp (l'écoute, app ouverte), PloxiSonnette (l'app fermée : CallKit, le service d'Android), creerAppelXb (l'appel). Rien ne
// s'inscrit nulle part avant « être joignable ». Contrat : docs/SONNETTE.md.
import { creerSonnetteApp } from '../bions/sonnette.js';
import { creerAppelXb } from './appel-xb.js';
import { plugion } from '../natif/plugion.js';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** boxions : { liste(), lien() → { url, cle } ou null } (mes-boxions) ; jetonPush() → le jeton d'Apple pour les notes, ou null ; surNote(m) ; surFin(x) */
export function creerSonnettePx({ W = globalThis.window, boxion, boxions, plateforme = 'web', moi = () => '', vibrer = () => {}, jetonPush = async () => null, surNote = () => {}, surFin = () => {}, ouvrir = () => {} }) {
  let r = { id: '', actif: false, nom: '' }, jetons = {}, dit = '', liste = [], peindre = () => {}, relire = 0, lie = '', occupe = false; const N = () => plugion('sonnette', W), ios = plateforme === 'ios';
  const premier = () => boxions.liste().find((b) => b.tout) || null;
  const app = () => S; let S = null, A = null;
  function construire() {
    if (S) return; S = creerSonnetteApp({ id: r.id, nom: () => r.nom || moi() || (ios ? 'un iPhone' : 'un téléphone'), plateforme, jetons: () => Object.fromEntries(Object.entries(jetons).map(([k, v]) => [k, /^[0-9a-f]{64,200}$/i.test(v || '') ? v : null])), visible: () => !W.document.hidden, surN: (n) => { if (!ios && N()) N().vu({ n }).catch(() => {}); },
      appel: (m, c, x, o) => { const b = premier(); return b ? b.appel(m, c, x, o) : Promise.resolve(null); }, surMessage: (m) => { if (m.type === 'note') surNote(m); else { A.recevoir(m); if (!ios && m.type === 'fin' && N()) N().fin({ appel: m.appel }).catch(() => {}); } } });   // Android : la notification qui sonnait avant que l'app s'ouvre
    const n = N(), natif = !n ? null : ios ? n : { fin: n.fin, silence: n.fin };   // Android : app ouverte, c'est l'écran de l'app qui sonne
    A = creerAppelXb({ W, sonnette: app, moi: () => r.nom || moi() || 'quelqu\'un', natif, vibrer, surFin: (x) => { surFin(x); peindre(); } });
    if (n && ios) { n.sur('jeton', (e) => { if (e && jetons.voip !== e.voip) { jetons = { ...jetons, voip: e.voip || null }; S.declarer().catch(() => {}); } }); n.sur('muet', (e) => { const x = A.en(); if (x && x.id === e.appel) A.muet(e.muet); }); n.sur('repondu', (e) => pret.then(() => A.sonne({ appel: e.appel, de: e.de, nom: e.nom, video: e.video }, { repondu: true }))); n.sur('raccroche', (e) => { const x = A.en(); if (x && x.id === e.appel) A.raccrocher(); }); }
  }
  const pret = boxion.get('reglages', 'sonnette').then(async (v) => { if (v && typeof v === 'object') r = { ...r, ...v }; if (!r.id) r.id = 'px-' + [...W.crypto.getRandomValues(new Uint8Array(10))].map((x) => x.toString(16).padStart(2, '0')).join(''); construire(); if (r.actif) await allumer(false).catch(() => {}); reprendre(); if (W.document.addEventListener) W.document.addEventListener('visibilitychange', reprendre); if (boxions.ecouter) boxions.ecouter(() => { suivreBoxions().catch(() => {}); }); }).catch(() => {});
  const garder = () => boxion.put('reglages', 'sonnette', r).catch(() => {});
  /** le boxion d'abord (il connaît la sonnette ?), puis le téléphone */
  async function allumer(demander) {
    if (!premier()) throw new Error('il te faut un boxion à toi : ⚙ › Boxions');
    const l = await boxions.lien(); lie = l ? l.url + '|' + l.cle : ''; if (ios && N() && l) { const e = await N().activer({ ...l, id: r.id }); if (e.voip) jetons.voip = e.voip; }
    // déjà joignable, et le boxion ne répond pas au lancement : l'écoute part quand même, elle se redéclare toute seule
    let d = null; try { d = await S.declarer(); } catch (e) { if (!r.actif) throw e; }
    if (!ios && N() && l) await N().activer({ ...l, id: r.id, ...(d ? { n: +d.n || 0 } : {}), demander }); S.demarrer(); S.lister().then((x) => { liste = x; peindre(); }).catch(() => {});
    if (!l && N()) dit = 'app ouverte seulement : app fermée, il faut une adresse https, ou un boxion qui prouve qui il est';
    // le jeton des notes vient d'Apple quand il veut : sans l'attendre, un appel auquel on répond ne peut pas patienter vingt secondes
    if (ios) Promise.resolve(jetonPush(demander)).then((j) => { if (j && j !== jetons.jeton) { jetons.jeton = j; return S.declarer(); } }).catch(() => {});
  }
  /** Android : l'app ouverte par son icône pendant que le téléphone sonne : l'appel passe à l'écran */
  const reprendre = () => { if (ios || !N() || !r.actif || W.document.hidden || A.en()) return Promise.resolve(); return N().etat().then((e) => { const x = e && e.sonne; if (x && !A.en()) A.sonne({ appel: x.appel, de: x.de, nom: x.nom, video: !!x.video }); }).catch(() => {}); };
  /** un boxion retiré : ni sa clé ni l'écoute ne restent dans le téléphone ; une autre adresse : le natif la reçoit */
  async function suivreBoxions() {
    if (!r.actif || occupe) return; occupe = true;
    try { if (!premier()) { r.actif = false; garder(); liste = []; S.arreter(); lie = ''; if (N()) await N().arreter().catch(() => {}); peindre(); return; } const l = await boxions.lien(), k = l ? l.url + '|' + l.cle : ''; if (k && k !== lie) await allumer(false).catch(() => {}); } finally { occupe = false; }
  }
  async function activer(nom) { await pret; if (nom) r.nom = String(nom).slice(0, 40); try { await allumer(true); } catch (e) { if (N()) await N().arreter().catch(() => {}); S.arreter(); throw e; } r.actif = true; garder(); vibrer('succes'); }   // raté : le téléphone ne reste inscrit nulle part
  async function couper() { r.actif = false; garder(); liste = []; await S.oublier(); if (N()) await N().arreter().catch(() => {}); }
  /** la section dans Appel ; video : le bouton appelle en vidéo */
  function html(video) {
    const b = (a, t, c = '', x = '') => '<button type="button" data-so="' + a + '"' + (c ? ' class="' + c + '"' : '') + x + '>' + t + '</button>';
    if (!r.actif) return '<p class="px-ft">◉ de ploxi0n à ploxi0n</p>' + (premier() ? b('activer', '<b>◉ être joignable</b><small>ton boxion fait sonner ce téléphone, même app fermée ; sans numéro, sans compte</small>', 'px-gros') : '<p class="px-sous">il faut un boxion à toi : il fait sonner les téléphones qui ont sa clé</p>' + b('boxions', '<b>⬡ relier un boxion</b>', 'px-gros')) + (dit ? '<p class="px-sous">' + esc(dit) + '</p>' : '');
    return '<p class="px-ft">◉ de ploxi0n à ploxi0n</p>' + (liste.length ? '<div class="px-pn">' + liste.map((x) => '<div class="px-pn-l"><span><b>' + esc(x.nom) + '</b><small>' + (x.ecoute ? 'là' : x.plateforme === 'web' ? 'fermé' : 'ça sonnera') + '</small></span>' + b('appeler', video ? '◉' : '☏', 'p', ' data-id="' + esc(x.id) + '" aria-label="appeler ' + esc(x.nom) + '"') + '</div>').join('') + '</div>' : '<p class="px-sous">personne d\'autre sur ce boxion pour l\'instant : relie-y un deuxième téléphone</p>') + '<div class="px-bd-l">' + b('couper', 'ne plus être joignable') + '</div>' + (dit ? '<p class="px-sous">' + esc(dit) + '</p>' : '');
  }
  async function clic(b, video) {
    const a = b.getAttribute('data-so'); vibrer('selection'); dit = '';
    try { if (a === 'activer') { dit = 'je préviens ton boxion…'; peindre(); await activer(); if (dit.startsWith('je préviens')) dit = ''; } else if (a === 'couper') { if (!b.dataset.sur) { b.dataset.sur = '1'; b.textContent = 'sûr ?'; return; } await couper(); } else if (a === 'boxions') { ouvrir('reglages-app'); return; } else if (a === 'appeler') { const x = liste.find((y) => y.id === b.getAttribute('data-id')); if (x) A.appeler(x, { video }); return; } } catch (e) { dit = '⚠ ' + String((e && e.message) || e); }
    peindre();
  }
  /** la page Appel est ouverte : relire qui est là, toutes les 8 s */
  function monter(f) { peindre = f; const voir = () => { if (W.document.hidden) return; if (r.actif && S) S.lister().then((l) => { liste = l; peindre(); }).catch(() => {}); else peindre(); };   /* un boxion relié entre-temps : le bouton arrive */ pret.then(() => { peindre(); voir(); }); relire = W.setInterval(voir, 8000); return () => { peindre = () => {}; W.clearInterval(relire); }; }
  return { pret, activer, couper, html, clic, monter, appel: () => A, app, actif: () => r.actif, reglage: () => ({ ...r }),
    /** Android : la notification d'appel ouvre ploxi0n://px/appel?sonne=<id>&repondu=1 ; vrai si c'en était un. N'importe quelle page web peut ouvrir un tel lien, et « répondu »
     *  ouvre le micro : on ne croit que le téléphone (l'appel qui sonne VRAIMENT, son id au hasard), jamais ce que dit le lien */
    lien(p) { if (!p || !/^[0-9a-f-]{8,64}$/i.test(p.sonne || '')) return false; if (ios || !N()) return true;
      pret.then(() => N().etat()).then((e) => { const x = e && e.sonne; if (r.actif && x && x.appel === p.sonne) A.sonne({ appel: x.appel, de: x.de, nom: x.nom, video: !!x.video }, { repondu: p.repondu === '1' }); }).catch(() => {}); return true; } };
}
