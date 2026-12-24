// @bion bion-direct — ton bion en direct : le trouver, son état, son cube qui tourne avec lui, ses gestes, ses écrans | api: creerBionDirect
// ◇ (2.0.6, RS-7 22.12 : « mtn le bion-1 […] il faut aussi inclure tout le ui de bion-1 »). Le téléphone parle au bion lui-même, sans labo ni PC :
//   le trouver   Bonjour (_xion._tcp), ou son adresse tapée ; celui d'avant est essayé d'abord
//   son état     GET / (le document public de J0bot/xion, spec/XION-v0.md § 4), toutes les 5 s à l'écran
//   en direct    PloxiReseau.suivre : on lui dit « suivre » en UDP (8733), il répond ses angles ; coupé dès que l'écran s'en va
//   son cerveau  en Rust (rust/ploxi-coeur/src/bion.rs) : la face du dessus, un coup, deux coups, secoué, penché
//   ses écrans   « mon cubion », « bion 64 », « la xéroction de Rosa » : les ploxions Rust de l'app, d'ici
// Rien n'est envoyé ailleurs : ni ses mesures, ni son adresse.
import { creerSerie } from './serie.js';
import { glyphe } from '../app/glyphes.js';
import { MAGASIN } from '../app/magasin.js';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const PORT_DIRECT = 8733;
// la face → son glyphe sur bion-1, tel qu'il est monté (RS-B 22.12 ; pas l'ordre du standard, J0bot/bion), et sa place en CSS. RS-7 : « pour les bions
// actuels, il n'y a pas de règle » : ses faces se règlent, bion par bion, et le téléphone les garde.
export const FACES = { dessus: ['portion', 'rotateX(90deg)', 'dessus'], dessous: ['wormion', 'rotateX(-90deg)', 'dessous'], avant: ['trion', '', 'avant'], arriere: ['ion', 'rotateY(180deg)', 'arrière'], gauche: ['tsoin', 'rotateY(-90deg)', 'gauche'], droite: ['ploxion', 'rotateY(90deg)', 'droite'] };
export const ECRANS = [['cubion', 'mon cubion'], ['bion-64', 'bion 64'], ['bion-16', 'bion 16'], ['rs-b', 'la xéroction de Rosa']];
/** les faces gardées → six glyphes, chacun une fois ; sinon celles de bion-1 */
export function facesDe(f) { const v = Object.fromEntries(Object.entries(FACES).map(([k, x]) => [k, x[0]])), l = f && typeof f === 'object' ? Object.keys(FACES).map((k) => f[k]) : []; return new Set(l).size === 6 && l.every((g) => Object.values(v).includes(g)) ? Object.fromEntries(Object.keys(FACES).map((k) => [k, f[k]])) : v; }
const GESTES = { coup: 'un coup', 'deux-coups': 'deux coups', secoue: 'secoué', tourne: 'tourné' };
const VERS = { droite: 'penché à droite', gauche: 'penché à gauche', fond: 'penché vers le fond', toi: 'penché vers toi' };

/** « 192.168.1.42 », « bion-1.local », « http://10.77.0.9:80/ » → { hote, port } ; null si ce n'est pas une adresse de chez toi */
export function lireAdresse(texte) {
  const t = String(texte || '').trim().toLowerCase().replace(/^http:\/\//, '').replace(/\/.*$/, ''), m = /^([a-z0-9][a-z0-9.-]{0,80})(?::(\d{1,5}))?$/.exec(t); if (!m) return null;
  const h = m[1], port = +(m[2] || 80); if (port < 1 || port > 65535) return null; const ip = /^(\d+)\.(\d+)\.\d+\.\d+$/.exec(h);
  const prive = ip ? (ip[1] === '10' || ip[1] === '127' || (ip[1] === '192' && ip[2] === '168') || (ip[1] === '172' && +ip[2] >= 16 && +ip[2] <= 31) || (ip[1] === '169' && ip[2] === '254')) : /\.(local|xion|internal|home\.arpa)$/.test(h) || h === 'localhost';
  return prive ? { hote: h, port } : null;
}
const depuis = (s) => { if (s == null) return ''; const j = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60; return j ? j + ' j ' + h + ' h' : h ? h + ' h ' + m + ' min' : m + ' min'; };

/** coeur() → Promise<{ appel }> ; requete({ methode, url, delai, essais }) ; plugin : PloxiReseau (null hors de l'app) ; ouvrirNatif(id) → Promise<{ pont, iframe }> */
export function creerBionDirect({ W = globalThis.window, coeur, requete, plugin = null, boxion, ouvrirNatif = () => {}, vibrer = () => {}, maintenant = () => Date.now(), ecrans = MAGASIN ? [] : ECRANS }) {   // ⬡ (2.0.9) ses écrans sont des ploxions Rust qui ne partent pas dans la 1.0
  const D = W && W.document, CLE = 'bion-direct';
  let garde = null;   // { nom, hote, port, zero, quart, faces } ; les bions d'avant : reglages/bion-faces { nom: faces }
  const garder = (x) => { garde = { ...(garde || {}), ...x }; return boxion.put('reglages', CLE, garde).catch(() => {}); };

  /** son document d'état, lu par le cœur ; null si ce n'est pas un bion (ton téléphone s'annonce aussi : `boxion`) */
  async function lireEtat({ hote, port }, { delai = 2500, essais = 1 } = {}) {
    const C = await coeur(), r = await requete({ methode: 'GET', url: 'http://' + hote + (port === 80 ? '' : ':' + port) + '/', delai, essais });
    const e = r && r.status === 200 && r.json ? C.appel('bion.etat', { doc: r.json, an: new Date(maintenant()).getFullYear() }) : null; return e && !e.boxion ? e : null;
  }
  /** ceux qui répondent, celui d'avant d'abord */
  async function chercher({ duree = 3000 } = {}) {
    const l = [], vus = new Set(), mettre = async (a) => { const k = a.hote + ':' + a.port; if (vus.has(k)) return; vus.add(k); const e = await lireEtat(a, { essais: 2 }).catch(() => null); if (e) l.push({ ...a, nom: e.nom, etat: e }); };
    const s = plugin ? await plugin.chercher({ type: '_xion._tcp', duree }).then((r) => (r && r.services) || [], () => []) : [];
    if (garde && garde.hote) await mettre({ hote: garde.hote, port: garde.port || 80 }); await Promise.all(s.filter((x) => x && x.hote).map((x) => mettre({ hote: x.hote, port: x.port || 80 })));
    return l.sort((a, b) => (b.nom === (garde && garde.nom)) - (a.nom === (garde && garde.nom)));
  }

  function monter(h) {
    let vivant = true, bion = null, etat = null, trouves = null, cherche = false, dit = '', e = null, vue = null, dernier = 0, recu = [], journal = [], ecoute = null, suivi = false, reponse = '', C = null, natif = null, regle = false;
    const s = 132, minuteurs = []; const visible = () => !D.hidden && h.isConnected && h.getClientRects().length > 0;
    h.innerHTML = '<div class="px-page px-bd"><div data-bd-tete></div><div class="px-bd-scene" data-bd-scene hidden><div class="px-bd-vue"><div class="px-bd-cube" data-bd-cube>' + Object.entries(FACES).map(([f, [, t]]) => '<i data-face="' + f + '" style="transform:' + t + ' translateZ(' + s / 2 + 'px)"></i>').join('') + '</div></div><p data-bd-vue></p></div><div data-bd-corps></div></div>';
    const q = (x) => h.querySelector(x), tete = q('[data-bd-tete]'), scene = q('[data-bd-scene]'), cube = q('[data-bd-cube]'), ligne = q('[data-bd-vue]'), corps = q('[data-bd-corps]');
    const faces = () => facesDe(garde && garde.faces), poserFaces = () => { const f = faces(); for (const i of cube.children) i.innerHTML = glyphe(f[i.dataset.face]); };
    const enDirect = () => dernier > 0 && maintenant() - dernier < 1500;

    function peindreTete() {
      if (!vivant) return; const d = enDirect(), parS = recu.filter((x) => maintenant() - x[0] < 1000).reduce((n, x) => n + x[1], 0);
      tete.innerHTML = bion ? '<p class="px-bd-t"><i class="' + (d ? 'on' : etat ? 'la' : '') + '"></i><b>' + esc(bion.nom) + '</b><small>' + (d ? 'en direct · ' + parS + ' mesures/s' : !etat ? 'il ne répond plus' : !plugin ? 'le direct : dans l\'app' : 'il est là, il ne bouge pas encore') + '</small></p>'
        : '<p class="px-bd-t"><i></i><b>bion-1</b><small>' + (cherche ? 'je le cherche sur ton réseau…' : 'pas trouvé') + '</small></p>';
      scene.hidden = !(bion && vue); if (vue) ligne.textContent = (GESTES[journal[0] && maintenant() - journal[0].t < 1600 ? journal[0].geste : ''] || VERS[vue.vers] || 'face du dessus : ' + faces()[vue.haut]);
    }
    function peindreCorps() {
      if (!vivant || (D.activeElement && corps.contains(D.activeElement) && /^(INPUT|SELECT)$/.test(D.activeElement.tagName))) return; const v = [], b = (a, t, x = '') => '<button type="button" data-bd="' + a + '"' + x + '>' + t + '</button>';
      if (!bion) {
        for (const [i, t] of (trouves || []).entries()) v.push(b('prendre', esc(t.nom) + ' <small>' + esc(t.hote) + '</small>', ' data-i="' + i + '"'));
        v.push('<div class="px-bd-l">' + b('chercher', cherche ? '…' : 'chercher', cherche ? ' disabled' : '') + '</div><form class="px-bd-l" data-bd-adresse><input type="text" inputmode="url" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="son adresse : 192.168.1.42"><button type="submit">ok</button></form><p class="px-sous">Allume-le, et mets ton téléphone sur le même Wi-Fi.</p>');
      } else {
        const x = etat || {}, info = [['Wi-Fi', x.barres == null ? null : '▂▄▆█'.slice(0, x.barres) || 'faible'], ['π', x.pi], ['allumé depuis', depuis(x.uptime)], ['mémoire', x.memoire == null ? null : Math.round(x.memoire / 1024) + ' Ko'], ['puce', x.puce], ['adresse', bion.hote]].filter((i) => i[1] != null && i[1] !== '');
        if (vue) v.push('<div class="px-bd-l">' + b('zero', 'il est droit') + b('quart', 'tourner d\'un quart') + '</div><p class="px-sous">Pose-le devant toi, la face ' + faces().avant + ' vers toi, puis « il est droit ». S\'il penche du mauvais côté : « tourner d\'un quart ».</p>');
        v.push('<div class="px-bd-i">' + info.map(([k, t]) => '<span><small>' + esc(k) + '</small>' + esc(t) + '</span>').join('') + '</div>');
        if (x.dormi) v.push('<p class="px-sous">Il a dormi ' + x.dormi + ' Nouvel An' + (x.dormi > 1 ? 's' : '') + ' : il lui manque autant de chiffres de π.</p>');
        if (journal.length) v.push('<p class="px-bd-j">' + journal.map((j) => '<span>' + (j.face && FACES[j.face] ? glyphe(faces()[j.face]) : '') + GESTES[j.geste] + '</span>').join('') + '</p>');
        v.push('<div class="px-bd-l">' + b('regler', regle ? 'fini' : 'ses faces') + '</div>' + (regle ? '<div class="px-bd-i px-bd-f">' + Object.entries(FACES).map(([k, x]) => '<label><small>' + x[2] + '</small><select data-bd-face="' + k + '">' + Object.values(FACES).map((y) => '<option' + (faces()[k] === y[0] ? ' selected' : '') + '>' + y[0] + '</option>').join('') + '</select></label>').join('') + '</div>' : ''));
        if (ecrans.length) v.push('<div class="px-bd-l">' + ecrans.map(([id, n]) => b('ecran', esc(n), ' data-id="' + id + '"')).join('') + '</div>');
        if (x.voisins && x.voisins.length) v.push('<p class="px-sous">Ses voisins : ' + x.voisins.map((w) => esc(w.uid) + (w.pi == null ? '' : ' (π ' + w.pi + ')')).join(', ') + '</p>');
        v.push('<form class="px-bd-l" data-bd-cmd><input type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="80" placeholder="lui parler : ping"><button type="submit">dire</button></form>' + (reponse ? '<pre class="px-xxb-sortie">' + esc(reponse) + '</pre>' : '') + '<div class="px-bd-l">' + b('autre', 'un autre bion') + '</div>');
      }
      if (cable) v.push(cable.html());
      corps.innerHTML = v.join('') + (dit ? '<p class="px-sous">' + esc(dit) + '</p>' : '');
    }
    const peindre = () => { peindreTete(); peindreCorps(); };
    // ⎓ (2.2.0) par le câble USB (Android) : ce qu'il écrit, et lui parler sans Wi-Fi
    const cable = creerSerie({ W, surChange: () => peindreCorps() });

    // ---- le direct ----
    function mesures({ paquets }) {
      if (!vivant || !bion || !C || !paquets || !paquets.length) return; const t = maintenant(), pas = Math.min(20, 50 / paquets.length);
      const r = C.appel('bion.paquets', { textes: paquets, e, t: t - pas * (paquets.length - 1), pas, reglage: { zero: garde && garde.zero, quart: (garde && garde.quart) || 0 } }); if (!r.n) return;
      // l'écran Rust ouvert par-dessus (« mon cubion ») l'entend aussi : le dernier message du paquet (tape y redit toujours le dernier coup)
      if (natif && natif.mesurer) { if (!natif.o.iframe.isConnected) natif = null; else { try { natif.mesurer(paquets[paquets.length - 1]); } catch (er) { natif = null; } } }
      const debut = !vue; e = r.e; vue = r.vue; dernier = t; recu.push([t, r.n]); recu = recu.filter((x) => t - x[0] < 1000); cube.style.transform = 'matrix3d(' + vue.matrice.map((x) => +x.toFixed(5)).join(',') + ')'; cube.dataset.haut = vue.haut;
      for (const g of r.gestes) { journal = [{ ...g, t }, ...journal].slice(0, 6); vibrer('selection'); } if (debut || r.gestes.length) peindre();
    }
    async function suivre() { if (!plugin || !bion || suivi) return; suivi = true; try { if (!ecoute) ecoute = await plugin.addListener('mesures', mesures); await plugin.suivre({ hote: bion.hote, port: PORT_DIRECT, message: 'suivre' }); } catch (er) { suivi = false; dit = '⚠ ' + String((er && er.message) || er); } if (!vivant) lacher(); }
    function lacher() { if (!plugin || !suivi) return; suivi = false; plugin.lacher().catch(() => {}); }

    async function prendre(t) { if (!garde || garde.nom !== t.nom || !garde.faces) { const l = (await boxion.get('reglages', 'bion-faces').catch(() => null)) || {}; await garder({ ...(garde && garde.nom && garde.nom !== t.nom ? { zero: null, quart: 0 } : {}), faces: facesDe(l[t.nom]) }); } poserFaces(); bion = { nom: t.nom, hote: t.hote, port: t.port }; etat = t.etat; e = null; vue = null; journal = []; dernier = 0; reponse = ''; dit = ''; await garder(bion); await suivre(); peindre(); }
    async function trouver() {
      if (cherche) return; cherche = true; dit = ''; peindre(); trouves = await chercher().catch(() => []); cherche = false; if (!vivant) return;
      const mien = trouves.find((x) => garde && x.nom === garde.nom); if (mien || trouves.length === 1) await prendre(mien || trouves[0]); else peindre();
    }
    async function battre() {
      if (!vivant) return; if (!visible()) { lacher(); return; } if (!bion) return; suivre(); const pour = bion, x = await lireEtat(bion).catch(() => null); if (!vivant || bion !== pour) return; etat = x; peindreCorps();
    }
    const agir = async (ev) => {
      const ca = ev.target.closest('[data-ca]'); if (ca) { vibrer('selection'); await cable.agir(ca.getAttribute('data-ca'), ca.getAttribute('data-id')); return; }
      const b = ev.target.closest('[data-bd]'); if (!b) return; const a = b.getAttribute('data-bd'); vibrer('selection');
      if (a === 'chercher') trouver(); else if (a === 'prendre') prendre(trouves[+b.dataset.i]);
      else if (a === 'zero' && vue) { await garder({ zero: vue.brut }); e = null; peindre(); } else if (a === 'quart') { await garder({ quart: (((garde && garde.quart) || 0) + 1) % 4 }); e = null; }
      else if (a === 'regler') { regle = !regle; peindreCorps(); }
      else if (a === 'ecran') { natif = null; const o = await ouvrirNatif(b.dataset.id); if (o && o.pont) o.pont.then((n) => { if (n && typeof n.mesurer === 'function') natif = { o, mesurer: (t) => n.mesurer(t) }; }).catch(() => {}); } else if (a === 'autre') { lacher(); bion = null; vue = null; etat = null; garde = { ...garde, hote: null, nom: null }; await garder({}); trouver(); }
    };
    // choisir un glyphe l'échange avec la face qui l'avait : il y en a toujours six
    const changer = async (ev) => { const k = ev.target.getAttribute && ev.target.getAttribute('data-bd-face'); if (!k) return; const f = faces(), g = ev.target.value, autre = Object.keys(f).find((x) => f[x] === g); f[autre] = f[k]; f[k] = g; await garder({ faces: f }); const l = (await boxion.get('reglages', 'bion-faces').catch(() => null)) || {}; await boxion.put('reglages', 'bion-faces', { ...l, [bion.nom]: f }).catch(() => {}); poserFaces(); ev.target.blur(); peindre(); };
    const envoyer = async (ev) => {
      ev.preventDefault(); const f = ev.target, i = f.querySelector('input'), v = i.value.trim(); if (!v) return; i.blur(); dit = ''; if (f.hasAttribute('data-ca-dire')) { await cable.dire(v); return; }
      if (f.hasAttribute('data-bd-adresse')) { const a = lireAdresse(v); if (!a) dit = 'une adresse de chez toi : 192.168.…, 10.…, ou un nom en .local'; else { dit = 'je lui parle…'; peindreCorps(); const x = await lireEtat(a, { delai: 4000, essais: 2 }).catch(() => null); if (x) { await prendre({ ...a, nom: x.nom, etat: x }); return; } dit = 'personne ne répond là-bas comme un bion'; } }
      else { reponse = '…'; peindreCorps(); try { const r = await requete({ methode: 'GET', url: 'http://' + bion.hote + (bion.port === 80 ? '' : ':' + bion.port) + '/cmd?l=' + encodeURIComponent(v), delai: 4000, essais: 1 }); reponse = String((r && r.texte) || 'il répond ' + (r && r.status)).slice(0, 2000); } catch (er) { reponse = 'il ne répond pas'; } }
      peindreCorps();
    };
    h.addEventListener('click', agir); h.addEventListener('submit', envoyer); h.addEventListener('change', changer); const surVue = () => { if (D.hidden) lacher(); else battre(); }; D.addEventListener('visibilitychange', surVue);
    minuteurs.push(W.setInterval(battre, 5000), W.setInterval(() => { if (visible()) peindreTete(); }, 400));
    const pret = (async () => { garde = garde || (await boxion.get('reglages', CLE).catch(() => null)) || {}; C = await coeur(); if (vivant) await trouver(); })().catch((er) => { cherche = false; dit = '⚠ ' + String((er && er.message) || er); peindre(); });
    return { pret, unmount() { vivant = false; lacher(); if (cable) cable.fermer(); if (ecoute && ecoute.remove) ecoute.remove(); for (const m of minuteurs) W.clearInterval(m); D.removeEventListener('visibilitychange', surVue); h.removeEventListener('click', agir); h.removeEventListener('submit', envoyer); h.removeEventListener('change', changer); } };
  }
  /** ◈ (2.0.9) l'écouter sans son écran (le mode bion) : { vue(v, nom), geste(quoi), faces(f), perdu() } → arrêter ; cherché tant qu'il n'est pas là */
  function ecouter({ vue = () => {}, geste = () => {}, faces = () => {}, perdu = () => {}, main = null }) {   // main(b) : (2.4.1) le bion tenu dans la main, pour le puits (bion.enMain, avec ses glyphes)
    let siennes = facesDe(null), vivant = true, ecoute = null, b = null, e = null, dernier = 0, C = null, tic = 0, occupe = false; if (!plugin) return () => {};
    const mesures = ({ paquets }) => { if (!vivant || !b || !C || !paquets || !paquets.length) return; const t = maintenant(), pas = Math.min(20, 50 / paquets.length), r = C.appel('bion.paquets', { textes: paquets, e, t: t - pas * (paquets.length - 1), pas, reglage: { zero: garde && garde.zero, quart: (garde && garde.quart) || 0 } }); if (!r.n) return; e = r.e; dernier = t; vue(r.vue, b.nom); for (const g of r.gestes) geste(g.geste);
      if (main) { const m = C.appel('bion.enMain', { texte: paquets[paquets.length - 1], reglage: { zero: garde && garde.zero, quart: (garde && garde.quart) || 0 } }); if (m) main({ ...m, nom: b.nom, faces: m.faces.map((f) => siennes[f]) }); } };
    const tour = async () => {
      if (!vivant || occupe || D.hidden) return; if (b && maintenant() - dernier < 2500) return; occupe = true;
      try { if (b && dernier) { dernier = 0; b = null; perdu(); } garde = garde || (await boxion.get('reglages', CLE).catch(() => null)) || {}; C = C || await coeur(); const l = await chercher({ duree: 2000 }); if (!vivant || !l.length) return; b = l[0]; const f = (await boxion.get('reglages', 'bion-faces').catch(() => null)) || {}; siennes = facesDe((garde.nom === b.nom && garde.faces) || f[b.nom]); faces(siennes); if (!ecoute) ecoute = await plugin.addListener('mesures', mesures); await plugin.suivre({ hote: b.hote, port: PORT_DIRECT, message: 'suivre' }); } catch (er) { b = null; } finally { occupe = false; if (!vivant) fin(); }
    };
    const fin = () => { vivant = false; W.clearInterval(tic); if (ecoute && ecoute.remove) ecoute.remove(); ecoute = null; if (b) plugin.lacher().catch(() => {}); b = null; };
    tic = W.setInterval(tour, 4000); tour(); return fin;
  }
  const ploxion = { id: 'bion-1', nom: 'bion-1', icone: '◇', interne: true, cat: 'maison', description: 'Ton bion en direct : son cube qui tourne avec lui, ses gestes, son état, ses écrans' };
  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps[ploxion.id] = { manifest: { id: ploxion.id, name: ploxion.nom, icon: '◇' }, mount: (h) => monter(h) }; }
  return { monter, chercher, ecouter, lireEtat, ploxion };
}
