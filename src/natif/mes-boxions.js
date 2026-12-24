// @bion mes-boxions — les boxions de la personne : en ajouter un (QR ou lien), voir s'il répond, le retirer, reprendre une version perdue | api: creerMesBoxions
// ⬡ (2.0.3, RS-7 22.12 : « terminer toute la partie boxion, pck on a plus le labo.j0bot.ch ») La règle qui les garde d'accord : src/boxion-local/
// redondance.js ; le contrat d'un boxion : docs/BOXION-V1.md. Les tiens d'abord (ils reçoivent tout ce que ce téléphone garde), puis le labo tant
// qu'un compte y est connecté (un serveur partagé : seulement ce qui vient de ce compte). Chaque clé ne part qu'à SON boxion.
// boxion_local : redon/boxions [{ id, nom, url }] · redon-cles/<id> la clé (à part : jamais avec la liste qu'on affiche ou qu'on partage).
import { motDeBoite } from './boite.js';
import { sha256 } from '../boxion-local/sha256.js';
import { creerChemins, nettoyerAdresses, sorteDe } from './chemins.js';
import { creerRedondance, adresseBoxion } from '../boxion-local/redondance.js';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ilYa = (ms) => (ms < 90e3 ? 'à l\'instant' : ms < 5400e3 ? 'il y a ' + Math.round(ms / 60e3) + ' min' : ms < 129600e3 ? 'il y a ' + Math.round(ms / 3600e3) + ' h' : 'il y a ' + Math.round(ms / 864e5) + ' j');

/**
 * requete({ methode, url, headers, corps, delai }) → { status, texte } : le HTTP natif SANS le jeton du labo.
 * labo = { actif(), connecte(), appel(m, chemin, corps, o), compte() → nom } ou null ; (2.2.1) + labos (src/natif/labos.js : qui sert en ce moment), appelA(origine, m, chemin,
 *        corps, o), coupe() (un compte est là, mais la personne a coupé le labo), depuis() → quand ce compte s'est connecté ici.
 */
export function creerMesBoxions({ W = globalThis.window, boxion, requete, labo = null, enLigne = () => W.navigator.onLine !== false, maintenant = () => Date.now(), scanner = null, vibrer = () => {}, periode = 15 * 60e3, boite = () => null, savoir = null }) {
  let miens = []; const cles = new Map(), abonnes = new Set(); let dernier = 0, minuteur = 0;
  const pret = (async () => {
    const l = await boxion.get('redon', 'boxions').catch(() => null);
    for (const b of Array.isArray(l) ? l : []) { const c = await boxion.get('redon-cles', b.id).catch(() => null); if (b && b.url && c) { miens.push(b); cles.set(b.id, String(c)); } }
  })().catch(() => {});
  async function appel(url, cle, methode, chemin, corps, { delai = 8000 } = {}) {
    const r = await requete({ methode, url: url + chemin, headers: { Accept: 'application/json', 'X-Ploxi0n': '1', Authorization: 'Bearer ' + cle, ...(corps ? { 'Content-Type': 'application/json' } : {}) }, corps: corps ? JSON.stringify(corps) : undefined, delai });
    let data = null; try { data = JSON.parse(r.texte || 'null'); } catch (e) { /* pas du JSON : une panne */ } return { status: r.status, data };
  }
  const chemins = creerChemins({ requete, maintenant, crypto: W.crypto && W.crypto.getRandomValues ? W.crypto : globalThis.crypto });
  /** ses autres adresses (la maison, le VPN, un nom public), dites par lui à qui a sa clé ; un boxion d'avant n'a pas cette route : une seule adresse, comme avant */
  async function decouvrir(b) {
    try { const cle = cles.get(b.id), ou = b.bonne || b.url, r = await appel(ou, cle, 'GET', '/px/boxion/adresses', null, { delai: 4000 }); if (r.status !== 200 || !r.data || !Array.isArray(r.data.adresses)) return; b.autres = nettoyerAdresses(r.data.adresses, b.url); if ((await chemins.demander(ou, cle)).prouve) b.prouve = true; b.vuLe = maintenant(); await garder(); prevenir(); } catch (e) { /* plus tard */ }
  }
  const idLabo = () => 'labo-' + (String((labo.compte && labo.compte()) || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 30) || 'moi');
  const liste = () => [
    ...miens.map((b) => ({ id: b.id, nom: b.nom, tout: true, pret: enLigne, empreinte: () => sha256(cles.get(b.id)), appel: (m, c, x, o) => { const cle = cles.get(b.id); return chemins.parler(b, cle, (u) => appel(u, cle, m, c, x, o), () => { garder().catch(() => {}); prevenir(); }); } })),
    // ⬡ (2.2.1, RS-7 : « ça utilise un autre labo de xerboxion.org mais garde toutes les données similaires ») un seul labo, dont le serveur peut changer : le remplaçant reçoit ce que garde ce téléphone, le premier aussi à son retour
    ...(labo && labo.connecte() ? [{ id: idLabo(), nom: 'le labo' + (labo.labos && labo.labos.courant() !== labo.labos.liste()[0] ? ' (' + new URL(labo.labos.courant()).host + ')' : ''), tout: false, pret: labo.actif, connecte: labo.connecte, appel: labo.appel, ...(labo.labos ? { serveur: labo.labos.courant } : {}) }] : []),
  ];
  const redondance = creerRedondance({ boxion, boxions: liste, coupes: () => (labo && labo.coupe && labo.coupe() ? [{ id: idLabo() }] : []), maintenant, surEtat: () => prevenir() });
  function prevenir() { for (const f of abonnes) { try { f(); } catch (e) { /* */ } } }
  const garder = () => boxion.put('redon', 'boxions', miens.map(({ id, nom, url, autres, bonne, prouve }) => ({ id, nom, url, ...(autres && autres.length ? { autres } : {}), ...(bonne ? { bonne } : {}), ...(prouve ? { prouve: true } : {}) })));

  /** (2.2.1) d'autres comptes sont passés par ce téléphone : ce qui a été écrit avant celui-ci est peut-être à eux, ça ne part pas chez lui */
  const depuisQuand = async (b) => ((await boxion.list('redon', { prefix: 'adopte:labo-' })).some((x) => x.key !== 'adopte:' + b.id) && labo.depuis ? await labo.depuis() : 0);
  /** la mise à jour depuis l'app à un seul boxion : ce que ce compte avait ici est à lui ; ce qui attendait le labo l'attend toujours. Une fois par compte. */
  async function adopterLabo() {
    const b = liste().find(x => !x.tout); if (!b || await boxion.get('redon', 'adopte:' + b.id)) return;
    const file = await boxion.list('boxion-a-pousser').catch(() => []);
    await redondance.adopter(b, { depuis: await depuisQuand(b) });
    for (const { key } of file) { const a = await boxion.get('boxion-a-pousser', key); if (a && a.ns && a.key) await redondance.remettreEnFile(b, a.ns, a.key); await boxion.del('boxion-a-pousser', key); }
    await boxion.put('redon', 'adopte:' + b.id, { le: maintenant() });
  }
  /** (2.2.1) le labo rallumé, le même compte : ce qui a été écrit, changé ou effacé ici pendant la coupure part chez lui. Sinon l'app le cacherait, puisque le labo ne le connaît pas */
  async function rejoindre() { await pret; const b = liste().find((x) => !x.tout); if (b) await redondance.adopter(b, { depuis: await depuisQuand(b) }); return accorder({ fort: true }); }
  /** (2.2.1) ⚙ › Réseau, « vérifier » : les autres labos sont-ils une vraie autre machine, et connaissent-ils ce compte ? Notre dernière marque se lit chez eux, ou pas */
  async function comparerLabos() {
    const L = labo && labo.labos; if (!L || !labo.connecte() || !labo.actif()) return; const x = await redondance.marque(idLabo()), ici = L.courant(); if (!x) return;
    await Promise.all(L.liste().filter((o) => o !== ici).map(async (o) => { if (!(await L.vivant(o))) return; try { const r = await labo.appelA(o, 'GET', '/px/boxion/load?ns=ploxi0n&key=' + x.key, null, { delai: 6000 }), d = r.data && (r.data.item || r.data); L.noter(o, r.status === 401 || r.status === 403 ? 'refus' : r.status !== 200 ? '' : d && d.data && d.data.m === x.m ? 'meme' : 'autre'); } catch (e) { /* il vient de tomber */ } }));
  }
  /** tout remettre d'accord ; fort : reparler tout de suite à ceux qu'on laissait tranquilles */
  async function accorder({ fort = false } = {}) { await pret; if (!enLigne()) return null; dernier = maintenant(); if (fort) redondance.reveiller(); await adopterLabo().catch(() => {}); for (const b of miens) if (!(maintenant() - (b.vuLe || 0) < 6 * 3600e3)) decouvrir(b); return redondance.reconcilierTout().finally(prevenir); }
  function demarrer({ attente = 8000 } = {}) {
    const doux = () => { accorder().catch(() => {}); };
    W.setTimeout(doux, attente); minuteur = W.setInterval(() => { if (!W.document.hidden) doux(); }, periode);
    W.addEventListener('online', () => chemins.oublier());   // un autre réseau : chacun refait sa preuve
    W.addEventListener('online', () => accorder({ fort: true }).catch(() => {}));
    W.document.addEventListener('visibilitychange', () => { if (!W.document.hidden && maintenant() - dernier > 5 * 60e3) doux(); });
  }

  /** un lien « ploxi-boxion:… » → { ok, message } ; une clé refusée n'est pas gardée, un boxion éteint l'est (il recevra tout à son réveil) */
  const dit1 = (n) => n + ' est un boxion Nexus : il partage, il ne garde rien de personne. Rien de toi n\'ira chez lui';
  async function ajouter(lien, nom = '') {
    await pret; const a = adresseBoxion(lien, { ici: W.location.origin });
    // une adresse publique sans clé : un Nexus, ou un boxion à qui il manque sa clé
    const nu = !a && /^(?:https:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,})\/?$/i.exec(String(lien || '').trim()); if (nu) { const q = await chemins.demander('https://' + nu[1].toLowerCase()); return q.nexus ? { ok: false, nexus: true, message: dit1(q.nom || nu[1]) } : { ok: false, message: q.la ? 'il répond, mais il manque sa clé : scanne sa carte, ou colle le lien entier' : nu[1] + ' ne répond pas' }; } if (!a) return { ok: false, message: /^(ploxi-boxion:)?http:/i.test(String(lien || '').trim()) ? 'ce lien n\'est pas bon : http seulement chez toi (réseau local, xion), sinon https' : 'ce n\'est pas un lien de boxion (ploxi-boxion:…)' };
    // ⬡ (2.0.9, RS-7 : « xerboxion.org, c'est un boxion public […] un boxion Nexus, tu peux pas stocker des informations, mais il peut partager ») demandé AVANT d'envoyer quoi que ce soit
    const qui = await chemins.demander(a.url, a.cle); if (qui.nexus) return { ok: false, nexus: true, message: dit1(qui.nom || new URL(a.url).host) };
    let etat = 'éteint'; try { const r = await appel(a.url, a.cle, 'GET', '/px/boxion/load?ns=ploxi0n&key=temoin'); etat = r.status === 200 && r.data && typeof r.data === 'object' ? 'là' : r.status === 401 || r.status === 403 ? 'refus' : 'pas un boxion'; } catch (e) { /* éteint */ }
    if (etat === 'refus') return { ok: false, message: 'il répond, mais refuse cette clé' };
    if (etat === 'pas un boxion') return { ok: false, message: 'quelque chose répond à cette adresse, mais ce n\'est pas un boxion' };
    let b = miens.find(x => x.url === a.url); const neuf = !b;
    if (neuf) { b = { id: 'm' + maintenant().toString(36) + Math.random().toString(36).slice(2, 5), nom: '', url: a.url }; miens.push(b); }
    // il dit son nom (GET /healthz → { ok, nom }, RS-B 22.12) ; sinon son adresse
    const hote = new URL(a.url).host; let dit = ''; if (etat === 'là' && !nom && (!b.nom || b.nom === hote)) { try { const h = await appel(a.url, a.cle, 'GET', '/healthz'); if (h.status === 200 && h.data && typeof h.data.nom === 'string') dit = h.data.nom.trim(); } catch (e) { /* il ne le dit pas */ } }
    b.nom = String(nom || dit || b.nom || hote).slice(0, 40); cles.set(b.id, a.cle); await boxion.put('redon-cles', b.id, a.cle); await garder();
    if (qui.prouve) b.prouve = true; decouvrir(b).finally(() => accorder({ fort: true }).catch(() => {}));
    return { ok: true, id: b.id, message: etat === 'là' ? (neuf ? '✓ ajouté : il reçoit tout ce que ce téléphone garde' : '✓ sa clé est à jour') : 'ajouté, mais il ne répond pas encore : il recevra tout à son réveil' };
  }
  /** le téléphone l'oublie (sa clé, ses registres) ; ce que ce boxion garde reste chez lui */
  async function retirer(id) { const n = miens.length; miens = miens.filter(b => b.id !== id); cles.delete(id); await boxion.del('redon-cles', id); await garder(); await redondance.oublier(id); return miens.length < n; }

  // ---- ⚙ › Boxions ----
  const html = () => '<div data-mb><p class="msg">⬡ …</p></div>';
  function brancher(zone) {
    const hote = zone.querySelector('[data-mb]'); if (!hote) return () => {};
    let scan = null, dit = '', corbeille = null, vivant = true;
    // ⬡ (2.0.9) les boxions achetés qu'on attend : scannés, pas encore allumés
    const attendus = () => { const l = boite() ? boite().attentes() : []; return l.length ? '<p class="msg">attendu</p><div class="bloc">' + l.map((x) => '<div class="l ls"><span>◌ Un boxion à toi<small>allume-le sur le même Wi-Fi que ce téléphone : il se relie tout seul' + (x.dit ? ' · ' + esc(x.dit) : '') + '</small></span><div class="seg"><button data-mb-a="voir-boite">chercher</button><button class="danger" data-mb-a="oublier-boite" data-id="' + esc(x.id) + '">oublier</button></div></div>').join('') + '</div>' : ''; };
    async function peindre() {
      if (!vivant || !hote.isConnected) { fin(); return; }
      const l = await redondance.etat(), la = l.filter(b => b.vivant && !b.enAttente).length,   /* là, ET à jour : une copie en retard ne compte pas */
         perdues = (await boxion.list('redon-corbeille')).length;
      const ligne = (b) => '<div class="l"><span>' + (b.vivant ? '●' : '○') + ' ' + esc(b.nom) + '<small>' + [b.refus ? '⚿ sa clé est refusée' : b.vivant ? 'là, ' + ilYa(maintenant() - b.vu) : b.vu ? 'ne répond plus, vu ' + ilYa(maintenant() - b.vu) : b.pret ? 'pas encore entendu' : 'en attente du réseau', b.copies + ' document' + (b.copies > 1 ? 's' : ''), ...(() => { const x = miens.find(y => y.id === b.id); if (!x) return []; const u = x.bonne || x.url, h = u.replace(/^https?:\/\//, ''); return [sorteDe(u) + (h === b.nom ? '' : ' (' + h + ')') + (x.autres && x.autres.length ? ', ' + x.autres.length + ' autre' + (x.autres.length > 1 ? 's' : '') + ' chemin' + (x.autres.length > 1 ? 's' : '') : '')]; })(), b.enAttente ? b.enAttente + ' à lui envoyer' : ''].filter(Boolean).join(' · ') + '</small></span>' + (b.tout ? '<button class="danger" data-mb-a="retirer" data-id="' + esc(b.id) + '">retirer</button>' : '') + '</div>';
      const h = '<div class="bloc">' + (l.length ? l.map(ligne).join('') : '<div class="l"><span>Aucun boxion<small>tout est sur ce téléphone, et seulement là : s\'il se perd, tout se perd avec lui</small></span></div>')
        + (l.length ? '<div class="l"><span>' + (la > 1 ? 'Ce que ce téléphone garde vit en ' + (la + 1) + ' endroits' : la === 1 ? 'Ce que ce téléphone garde vit en 2 endroits<small>' + (l.length > 1 ? 'l\'autre boxion n\'est pas à jour, ou ne répond pas' : 'ajoute un deuxième boxion : l\'un peut mourir, l\'autre a tout') + '</small>' : 'Seulement ici pour l\'instant<small>aucun boxion n\'est à jour ; ce que tu écris leur partira dès qu\'ils répondent</small>') + '</span><button data-mb-a="accorder">vérifier</button></div>' : '') + '</div>'
        + attendus() + '<p class="msg">relier un boxion</p><div class="bloc"><div class="l"><span>Scanner sa carte<small>celle de la boîte, ou le QR qu\'il montre</small></span><button class="p" data-mb-a="scanner">' + (scan ? 'arrêter' : 'scanner') + '</button></div><video data-mb-video playsinline muted style="display:' + (scan ? 'block' : 'none') + ';width:100%"></video>'
        + '<div class="l ls"><span>Ou taper ce qu\'elle dit<small>les 26 lettres de la carte, ou un lien ploxi-boxion:…</small></span><input data-mb-lien type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="XXXXX-XXXXX-…" style="flex:1;min-width:0;padding:9px 11px;border-radius:11px;border:var(--trait,2px) solid var(--bord,#272036);background:var(--creux,#0a0712);color:inherit;font:16px var(--police,system-ui)"><button data-mb-a="ajouter">ajouter</button></div></div>'
        + (savoir ? '<div class="bloc"><div class="l"><span>Un boxion, c\'est quoi ?<small>en acheter un, ou faire le tien</small></span><button data-mb-a="savoir">voir</button></div></div>' : '')
        + '<p class="msg" data-mb-dit>' + esc(dit) + '</p>'
        + (perdues || corbeille ? '<div class="bloc"><div class="l"><span>La corbeille<small>' + perdues + ' version' + (perdues > 1 ? 's' : '') + ' : effacées ailleurs, ou battues par une plus récente</small></span><button data-mb-a="corbeille">' + (corbeille ? 'fermer' : 'voir') + '</button></div>'
          + (corbeille ? corbeille.slice(0, 60).map(x => '<div class="l"><span>' + esc(x.doc.name || x.doc.key) + '<small>' + esc(x.doc.ns) + ' · ' + esc(x.raison) + (x.de ? ' (' + esc(x.de) + ')' : '') + ' · ' + ilYa(maintenant() - x.le) + '</small></span><button data-mb-a="reprendre" data-id="' + esc(x.id) + '">reprendre</button></div>').join('') : '') + '</div>' : '');
      if (vivant && !scan && !(W.document.activeElement && hote.contains(W.document.activeElement) && W.document.activeElement.value)) hote.innerHTML = h;   // jamais pendant qu'on colle un lien ou qu'on scanne
    }
    const dire = (t) => { dit = t; const p = hote.querySelector('[data-mb-dit]'); if (p) p.textContent = t; };
    const finScan = () => { if (scan) { try { scan.arreter(); } catch (e) { /* */ } scan = null; } };
    const fin = () => { vivant = false; finScan(); abonnes.delete(surEtat); finBoite(); };
    const surEtat = () => { peindre().catch(() => {}); }; abonnes.add(surEtat); const finBoite = boite() ? boite().ecouter(surEtat) : () => {};
    async function poser(lien) { dire('⏳ je lui parle…'); const B = boite(), r = B && motDeBoite(lien) ? await B.attendre(lien) : await ajouter(lien); vibrer(r.ok ? 'succes' : 'erreur'); dire(r.message); if (r.ok) { const i = hote.querySelector('[data-mb-lien]'); if (i) { i.value = ''; i.blur(); } } await peindre(); }
    hote.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-mb-a]'); if (!b) return; e.stopPropagation(); const a = b.getAttribute('data-mb-a');
      try {
        if (a === 'ajouter') return await poser(hote.querySelector('[data-mb-lien]').value);
        if (a === 'accorder') { b.disabled = true; dire('⏳ je compare…'); await accorder({ fort: true }); dire('✓ comparé'); return await peindre(); }
        if (a === 'retirer') { if (!b.dataset.sur) { b.dataset.sur = '1'; b.textContent = 'sûr ?'; return; } await retirer(b.getAttribute('data-id')); dire('retiré : ce qu\'il garde reste chez lui'); return await peindre(); }
        if (a === 'oublier-boite') { if (!b.dataset.sur) { b.dataset.sur = '1'; b.textContent = 'sûr ?'; return; } await boite().oublier(b.getAttribute('data-id')); return await peindre(); }
        if (a === 'voir-boite') { dire('⏳ je regarde sur ton réseau…'); const l = await boite().ronde(); if (!l.length) dire((boite().attentes()[0] || {}).dit || 'pas encore là : allume-le, et mets ce téléphone sur le même Wi-Fi'); return await peindre(); }
        if (a === 'savoir') return savoir && savoir();
        if (a === 'corbeille') { corbeille = corbeille ? null : await redondance.corbeille(); return await peindre(); }
        if (a === 'reprendre') { await redondance.reprendre(b.getAttribute('data-id')); vibrer('succes'); dire('✓ reprise ; la version d\'avant est gardée aussi'); corbeille = await redondance.corbeille(); return await peindre(); }
        if (a === 'scanner') {
          if (scan) { finScan(); return await peindre(); }
          const video = hote.querySelector('[data-mb-video]'); video.style.display = 'block'; b.textContent = 'arrêter';
          const S = scanner || (await import('./scanner-qr.js')).scannerQr;   // la caméra seulement sur ce geste, et jusqu'au premier code
          scan = S({ W, video, accepter: (v) => !!adresseBoxion(v) || !!(boite() && motDeBoite(v)), surCode: (v) => { scan = null; video.style.display = 'none'; poser(v).catch(() => {}); }, surErreur: (er) => { scan = null; video.style.display = 'none'; dire('⚠ ' + String((er && er.message) || er)); peindre().catch(() => {}); } });
        }
      } catch (er) { dire('⚠ ' + String((er && er.message) || er)); }
    });
    peindre().catch(() => {});
    return fin;
  }

  /** 🔔 (2.2.0) pour la sonnette du téléphone, app fermée : l'adresse qui marche partout (https), sinon par le VPN, sinon à la maison ; en http, seulement un boxion qui sait
   *  prouver qui il est (le natif lui demande avant de donner la clé) ; null : aucune adresse sûre */
  const lien = async () => { await pret; const b = miens[0]; if (!b) return null; const l = [b.bonne || b.url, b.url, ...(b.autres || [])], url = l.find((u) => /^https:/.test(u)) || (b.prouve ? l.find((u) => sorteDe(u) === 'par le VPN') || l[0] : null); return url ? { url, cle: cles.get(b.id) } : null; };
  return { pret, liste, lien, ecouter: (f) => { abonnes.add(f); return () => abonnes.delete(f); }, redondance, adresses: () => miens.flatMap(b => [b.url, ...(b.autres || [])]), ajouter, retirer, accorder, rejoindre, comparerLabos, demarrer, html, brancher, arreter: () => W.clearInterval(minuteur),
    /** y a-t-il au moins un endroit où garder (un boxion à soi, ou le labo connecté) ? */
    actif: () => miens.length > 0 || !!(labo && labo.actif()),
    /** la forme d'avant (les quatre routes), pour ceux qui l'appellent directement : les tsoins qui remontent */
    distant: { actif: () => miens.length > 0 || !!(labo && labo.actif()), connecte: () => miens.length > 0 || !!(labo && labo.connecte()),
      appel: async (m, chemin, corps) => {
        const u = new URL(chemin, 'http://boxion'), q = u.searchParams, R = redondance;
        if (u.pathname === '/px/boxion/load') return { status: 200, data: (await R.charger(q.get('ns'), q.get('key'))) || { item: null } };
        if (u.pathname === '/px/boxion/save') return { status: 200, data: await R.enregistrer(corps.ns, corps.key, corps.data, corps.name) };
        if (u.pathname === '/px/boxion/list') return { status: 200, data: { items: await R.lister(q.get('ns')) } };
        if (u.pathname === '/px/boxion/del') return { status: 200, data: await R.effacer(corps.ns, corps.key) };
        return labo && labo.actif() ? labo.appel(m, chemin, corps) : { status: 503, data: null };
      } } };
}
