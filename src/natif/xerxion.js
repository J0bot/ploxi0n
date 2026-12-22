// @bion xerxion — le xer de xerxion 1 : Rosa et l'agent utilisent ploxi0n avec leurs yeux et leurs mains à eux | api: creerXerxion, enTexte, juger
// ◈ (2.0.7, RS-7 22.12 : « que tu te fasses ton propre xer pour que Rosa et toi, vous puissiez aussi utiliser l'application ploxi0n » ; « identité
// xerxion 1 »). Notre xer à nous est en TEXTE : où l'on est, ce qu'on voit, ce qu'on peut toucher, numéroté. Le même écran que RS-7, une couche de plus.
//   entrer     RS-7 l'ouvre de sa main, sur le téléphone, pour 30 minutes ; ça se ferme quand l'app quitte l'écran, et au bouton STOP
//   voir       GET /xer   → l'état (?texte=1 : pour être lu)     agir   POST /xer { geste, … } (servi par src/boxion-local/serveur.js, une clé à part :
//              elle n'ouvre QUE ça, jamais les documents du boxion ; et la clé d'un boxion n'ouvre pas ceci)
//   visible    un curseur à notre nom va là où l'on touche ; chaque geste est noté (et se voit dans l'epsylaeu, « xerxion 1 »)
//   à sa place RS-7 touche l'écran ? on attend. Ce qui efface, envoie, paie, installe ou appelle : il dit oui ou non à l'écran. Ses clés, son compte,
//              ses réglages, ses contacts, sa santé : fermés, même s'il y est lui-même pendant qu'on regarde.
import { glyphe } from '../app/glyphes.js';
import { qrSvg } from '../bions/qr.js';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const MOI = 'xerxion 1', DUREE = 30 * 60e3;
export const FERMES = new Set(['coffre', 'compte', 'reglages-app', 'appareil-xb', 'xerxion-1', 'xion', 'contacts', 'appel', 'sante', 'navigateur', 'passe', 'akinatormed', 'galerie', 'scanner']);
export const OUVERTS = new Set(['epsylaeu', 'bion-1', 'rosa', 'horloge', 'minuteur', 'pomodoro', 'piano', 'couleurs', 'clickion', 'xp', 'ambiances', 'chill-synth', 'synthe', 'terrax', 'map', 'langues', 'cube-interieur', 'controleur']);
const GRAVE = /supprim|effac|oubli|retir|envoy|partag|pay(er|ez)|achet|appel(er|le\b)|publi|install|vider|d[ée]connect|connect|autoris|r[ée]initialis|scanner|importer|laisser entrer|sûr \?/i;
const COMMANDES = /^\/(ouvre|o|mode|xer|tsoin|t|note|joue|play|pause|suivant|next|maintenant|septax|aide)\b/i;

/** un geste → 'oui' | 'demande' (RS-7 décide à l'écran) | 'non' ; ou = le ploxion où l'on est, el = ce qu'on touche */
export function juger(g, { ou = null, el = null, permis = new Set() } = {}) {
  if (['accueil', 'retour', 'dire', 'attendre', 'chercher'].includes(g.geste)) return 'oui';
  if (g.geste === 'ouvrir') return FERMES.has(g.id) ? 'non' : OUVERTS.has(g.id) || permis.has(g.id) ? 'oui' : 'demande';
  if (g.geste === 'commande') { const t = String(g.texte || ''); if (!COMMANDES.test(t)) return t.startsWith('/') ? 'demande' : 'non'; const m = /^\/(?:ouvre|o)\s+(.+)$/i.exec(t); return m ? 'demande' : 'oui'; }
  if (ou && FERMES.has(ou)) return 'non'; if (g.geste === 'defiler') return 'oui'; if (!el) return 'non';
  if (/^(password|file)$/.test(el.type || '')) return 'non'; if (g.geste === 'ecrire') return 'oui';
  if (g.geste === 'toucher') return (el.classList && el.classList.contains('danger')) || GRAVE.test(nomDe(el)) ? 'demande' : 'oui'; return 'non';
}
const net = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const mots = (el) => { const w = el.ownerDocument.createTreeWalker(el, 4), l = []; let n; while ((n = w.nextNode())) if (net(n.nodeValue)) l.push(net(n.nodeValue)); return l.join(' '); };
export function nomDe(el) { const l = el.labels && el.labels[0]; return net(el.getAttribute('aria-label') || (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) ? (l && l.textContent) || el.placeholder || el.name : mots(el)) || el.title || '').slice(0, 80); }
const TOUCHABLE = 'button,a[href],input,select,textarea,[role="button"],[data-b]', sorteDe = (el) => (el.tagName === 'A' ? 'lien' : el.tagName === 'SELECT' ? 'choix' : /^(INPUT|TEXTAREA)$/.test(el.tagName) ? (/^(checkbox|radio)$/.test(el.type) ? 'case' : 'champ') : 'bouton');

/** l'état → du texte, pour des yeux qui lisent */
export function enTexte(e) {
  if (!e.ouvert) return '◈ ' + MOI + ' : ' + e.dit; const l = ['◈ ' + MOI + ' · ' + e.agent + ' · ploxi0n ' + e.version + ' · encore ' + Math.ceil(e.reste / 60e3) + ' min', 'où : ' + e.ou.nom + (e.ou.couche ? ' › ' + e.ou.couche : '')]; if (e.dernier) l.push('mon dernier geste : ' + e.dernier); if (e.demande) l.push('j\'attends RS-7 : ' + e.demande); if (e.dit) l.push(e.dit);
  if (e.texte.length) l.push('ce que je vois :', ...e.texte.map((x) => '  ' + x)); if (e.etat) l.push('ce qu\'il sait : ' + JSON.stringify(e.etat)); if (e.gestes.length) l.push('ce que je peux toucher :', ...e.gestes.map((x) => '  ' + x.n + ' ' + x.quoi + ' « ' + x.nom + ' »' + (x.valeur ? ' = ' + x.valeur : '') + (x.choisi ? ' (choisi)' : '') + (x.demande ? ' (RS-7 dira oui ou non)' : ''))); return l.join('\n');
}

export function creerXerxion({ W = globalThis.window, routeur, commande = async () => '', boxion, servir = null, version = '', vibrer = () => {}, copier = null, maintenant = () => Date.now(), rects = (el) => el.getBoundingClientRect() }) {
  const D = W && W.document; let session = null, minuteur = 0, barre = null, curseur = null, boite = null, main = 0, tour = Promise.resolve(); const abonnes = new Set(), prevenir = () => { for (const f of abonnes) { try { f(); } catch (e) { /* */ } } };
  const R = () => routeur(), nomPx = (id) => (id ? ((R().catalogue && R().catalogue().find((p) => p.id === id)) || {}).nom || id : 'l\'accueil');
  const noter = (agent, quoi, ok) => boxion.append('xerxion', { kind: 'xerxion', le: new Date(maintenant()).toISOString(), agent, quoi: String(quoi).slice(0, 200), ou: R().courant() || 'accueil', ok }).catch(() => {});

  // ---- entrer, sortir : de la main de RS-7 ----
  function ouvrir() { fermer(); session = { jusqua: maintenant() + DUREE, vu: 0, els: [], permis: new Set(), dernier: '', demande: null, qui: '' }; minuteur = W.setInterval(() => { if (session && maintenant() > session.jusqua) fermer(); else peindre(); }, 1000); peindre(); prevenir(); }
  function fermer() { session = null; W.clearInterval(minuteur); for (const x of [barre, curseur, boite]) if (x) x.remove(); barre = curseur = boite = null; D.documentElement.classList.remove('px-xx-on'); prevenir(); }
  function peindre() {
    if (!session) return; if (!barre) { barre = D.createElement('div'); barre.className = 'px-xx-barre'; barre.innerHTML = glyphe('xerboxion') + '<span></span><button type="button">STOP</button>'; barre.querySelector('button').onclick = () => { vibrer('fx-refus'); fermer(); }; D.body.appendChild(barre); D.documentElement.classList.add('px-xx-on'); }
    barre.querySelector('span').textContent = MOI + (session.qui ? ' · ' + session.qui : ' peut entrer') + ' · ' + Math.max(0, Math.ceil((session.jusqua - maintenant()) / 60e3)) + ' min';
  }
  if (D) { D.addEventListener('visibilitychange', () => { if (D.hidden) fermer(); }); D.addEventListener('pointerdown', (e) => { if (e.isTrusted && !(e.target.closest && e.target.closest('.px-xx-barre,.px-xx-boite'))) main = maintenant(); }, true); }

  // ---- les yeux ----
  const dansLEcran = (el) => { const b = rects(el); return b.width > 1 && b.height > 1 && b.bottom > 0 && b.right > 0 && b.top < W.innerHeight && b.left < W.innerWidth; };
  function racine() { const v = [...D.querySelectorAll('.px-voile')].filter(dansLEcran).pop(), id = R().courant(); return { id, v, r: v || (id ? D.querySelector('.px-scene .px-hote[data-ploxion="' + id + '"]') : D.querySelector('.px-ecran')) }; }
  function lignes(r) {
    const out = [], w = D.createTreeWalker(r, 4), blocs = new Map(); let n; while ((n = w.nextNode())) { const t = net(n.nodeValue), p = n.parentElement; if (!t || !p || p.closest('script,style,svg,' + TOUCHABLE) || !dansLEcran(p)) continue; const b = p.closest('p,li,h1,h2,h3,h4,div,label,td,header,section') || p; blocs.set(b, (blocs.get(b) ? blocs.get(b) + ' ' : '') + t); }
    for (const t of blocs.values()) if (out.length < 60 && t !== out[out.length - 1]) out.push(t.slice(0, 220)); return out;
  }
  function regarder(agent = 'quelqu\'un') {
    if (!session) return { ouvert: false, moi: MOI, dit: 'RS-7 ne m\'a pas ouvert (ploxi0n › xerxion 1 › nous laisser entrer)' };
    if (session.qui !== agent) { session.qui = agent; peindre(); } const { id, v, r } = racine(), base = { ouvert: true, moi: MOI, agent, version, reste: session.jusqua - maintenant(), ou: { id: id || 'accueil', nom: nomPx(id), couche: v ? net((v.querySelector('.px-ft') || v).textContent).slice(0, 60) : '' }, dernier: session.dernier, demande: session.demande ? session.demande.dit : null, texte: [], gestes: [], dit: '' };
    session.els = []; session.vu++; base.vu = session.vu; if (id && FERMES.has(id)) return { ...base, ou: { id: 'fermé', nom: 'chez RS-7', couche: '' }, dit: 'RS-7 est quelque part qui n\'est qu\'à lui : je ne regarde pas.' }; if (!r) return base;
    base.texte = lignes(r); for (const el of r.querySelectorAll(TOUCHABLE)) { if (session.els.length >= 80) break; if (el.disabled || !dansLEcran(el) || (el.parentElement && el.parentElement.closest(TOUCHABLE))) continue; const nom = nomDe(el); if (!nom) continue; session.els.push(el); const s = sorteDe(el), j = juger({ geste: 'toucher' }, { ou: id, el }); base.gestes.push({ n: session.els.length, quoi: s, nom, ...(s === 'champ' && el.type !== 'password' && el.value ? { valeur: String(el.value).slice(0, 80) } : {}), ...(el.getAttribute('aria-pressed') === 'true' || el.checked ? { choisi: true } : {}), ...(j === 'demande' ? { demande: true } : {}) }); }
    const app = id && W.jOSApps && W.jOSApps[id], vue = app && app.vue; if (vue && typeof vue.etat === 'function') { try { base.etat = vue.etat(); } catch (e) { /* */ } } if (r.querySelector('iframe')) base.dit = 'il y a un écran dans l\'écran (un ploxion en Rust) : je ne le lis pas encore'; return base;
  }

  // ---- les mains ----
  const pause = (ms) => new Promise((ok) => W.setTimeout(ok, ms));
  async function pointer(el, agent) {
    if (!curseur) { curseur = D.createElement('div'); curseur.className = 'px-xx-curseur'; D.body.appendChild(curseur); } const b = rects(el); W.clearTimeout(curseur.fin); curseur.style.opacity = 1; curseur.fin = W.setTimeout(() => { if (curseur) curseur.style.opacity = 0; }, 3000); curseur.className = 'px-xx-curseur' + (b.left + b.width / 2 > W.innerWidth * 0.6 ? ' g' : ''); curseur.innerHTML = glyphe('trion') + '<small>' + esc(agent) + '</small>'; curseur.style.transform = 'translate(' + Math.round(b.left + b.width / 2) + 'px,' + Math.round(b.top + b.height / 2) + 'px)'; await pause(260);
  }
  async function executer(g, el, agent) {
    if (g.geste === 'accueil') await R().accueil(); else if (g.geste === 'retour') await R().retour(); else if (g.geste === 'attendre') await pause(Math.min(5000, +g.ms || 1000));
    else if (g.geste === 'ouvrir') { if (!R().connait(g.id)) return 'aucun ploxion « ' + g.id + ' » (chercher ' + g.id + ')'; session.permis.add(g.id); await R().ouvrir(g.id); await pause(350); }
    // les ploxions par leur nom, avec leur id : ce qu'il faut pour les ouvrir (+ : RS-7 dira oui ou non ; rien : fermé, donc pas dit)
    else if (g.geste === 'chercher') { const q = net(g.texte).toLowerCase(), l = R().catalogue().filter((p) => p && !FERMES.has(p.id) && (!q || (p.id + ' ' + p.nom).toLowerCase().includes(q))); return l.length ? l.slice(0, 60).map((p) => p.id + (p.nom && p.nom.toLowerCase() !== p.id ? ' (' + p.nom + ')' : '') + (OUVERTS.has(p.id) || session.permis.has(p.id) ? '' : ' +')).join(', ') : 'rien de ce nom'; }
    else if (g.geste === 'commande') return String(await commande(g.texte) || 'fait'); else if (g.geste === 'dire') { if (R().signaler) R().signaler('◈ ' + agent + ' : ' + net(g.texte).slice(0, 200)); }
    else if (g.geste === 'defiler') { const { r } = racine(); const c = [r, ...(r ? r.querySelectorAll('*') : [])].find((x) => x && x.scrollHeight > x.clientHeight + 8 && /auto|scroll/.test(W.getComputedStyle(x).overflowY)); if (!c) return 'rien à défiler'; c.scrollBy({ top: (g.vers === 'haut' ? -0.8 : 0.8) * c.clientHeight }); await pause(200); }
    else if (g.geste === 'toucher') { if (!el || !el.isConnected) return 'ce n\'est plus là : regarde encore'; await pointer(el, agent); if (!session) return 'arrêté'; el.click(); await pause(300); }
    else if (g.geste === 'ecrire') { if (!el || !el.isConnected) return 'ce n\'est plus là : regarde encore'; await pointer(el, agent); if (!session) return 'arrêté'; const t = String(g.texte == null ? '' : g.texte).slice(0, 2000); if (el.tagName === 'SELECT') { const o = [...el.options].find((x) => x.value === t || net(x.textContent) === t); if (!o) return 'les choix : ' + [...el.options].map((x) => net(x.textContent)).join(', '); el.value = o.value; } else el.value = t; for (const n of ['input', 'change']) el.dispatchEvent(new W.Event(n, { bubbles: true })); if (g.valider && el.form) el.form.requestSubmit ? el.form.requestSubmit() : el.form.dispatchEvent(new W.Event('submit', { bubbles: true, cancelable: true })); await pause(350); }
    return 'fait';
  }
  /** un geste ; { ok, dit, attend? } : ce qui demande RS-7 rend la main tout de suite, la réponse se lit au prochain regard */
  function agir(g, agent = 'quelqu\'un') { const f = async () => {
    if (!session) return { ok: false, dit: 'RS-7 ne m\'a pas ouvert' }; g = g && typeof g === 'object' ? g : {}; if (maintenant() - main < 2500) return { ok: false, dit: 'RS-7 a la main : j\'attends' }; if (session.demande) return { ok: false, attend: true, dit: 'RS-7 n\'a pas encore répondu' };
    if ((g.geste === 'toucher' || g.geste === 'ecrire') && g.vu != null && +g.vu !== session.vu) return { ok: false, dit: 'l\'écran a changé : regarde encore' }; const el = g.n ? session.els[+g.n - 1] : null; if ((g.geste === 'toucher' || g.geste === 'ecrire') && !el) return { ok: false, dit: 'il n\'y a pas de ' + g.n + ' : regarde encore' };
    const dit = decrire(g, el), j = juger(g, { ou: R().courant(), el, permis: session.permis }); if (j === 'non') { noter(agent, dit, false); session.dernier = dit + ' : ce n\'est pas à moi'; return { ok: false, dit: 'ce n\'est pas à moi de faire ça : ' + dit }; }
    if (j === 'demande') { demander(g, el, agent, dit); return { ok: false, attend: true, dit: 'je demande à RS-7 : ' + dit }; } const r = await executer(g, el, agent); if (session) session.dernier = dit + ' : ' + r; if (g.geste !== 'chercher' && g.geste !== 'attendre') noter(agent, dit, r === 'fait'); prevenir(); return { ok: g.geste === 'chercher' || !/plus là|aucun ploxion|rien à|arrêté|les choix/.test(r), dit: r };
  }; return (tour = tour.then(f, f)); }
  const decrire = (g, el) => ({ ouvrir: 'ouvrir ' + g.id, commande: String(g.texte), dire: 'dire « ' + net(g.texte).slice(0, 80) + ' »', toucher: 'toucher « ' + (el ? nomDe(el) : '?') + ' »', ecrire: 'écrire dans « ' + (el ? nomDe(el) : '?') + ' »', defiler: 'défiler', chercher: 'chercher « ' + net(g.texte) + ' »' }[g.geste] || String(g.geste));
  function demander(g, el, agent, dit) {
    session.demande = { dit }; vibrer('fort'); boite = D.createElement('div'); boite.className = 'px-xx-boite'; boite.setAttribute('role', 'alertdialog'); boite.innerHTML = '<p><b>' + esc(agent) + '</b> voudrait : ' + esc(dit) + '</p><div><button type="button" data-r="non">non</button><button type="button" class="p" data-r="oui">laisser faire</button></div>'; const s = session;
    const fin = async (oui, pourquoi) => { W.clearTimeout(t); if (boite) boite.remove(); boite = null; if (session !== s) return; s.demande = null; if (!oui) { s.dernier = dit + ' : ' + pourquoi; noter(agent, dit, false); } else { main = 0; const r = await executer(g, el, agent); if (session) session.dernier = dit + ' : RS-7 a dit oui, ' + r; noter(agent, dit, r === 'fait'); } prevenir(); }, t = W.setTimeout(() => fin(false, 'RS-7 n\'a pas répondu'), 45e3); boite.onclick = (e) => { const b = e.target.closest('[data-r]'); if (b) fin(b.dataset.r === 'oui', 'RS-7 a dit non'); }; D.body.appendChild(boite);
  }
  /** la porte HTTP (serveur.js) : la clé est déjà vérifiée, `agent` = le nom de l'appareil */
  async function repondre({ methode, texte, corps }, agent) { if (methode === 'POST') { const r = await agir(corps, agent); return { ...r, ...(corps && corps.regarde ? { xer: regarder(agent) } : {}) }; } const e = regarder(agent); return texte ? enTexte(e) : e; }
  if (servir) servir.serveur.brancherXer(repondre);

  // ---- le ploxion : ouvrir la porte, inviter, voir ce qu'on voit ----
  function monter(h) {
    let vivant = true, dit = '', qr = ''; h.innerHTML = '<div class="px-page px-bd" data-xx></div>'; const z = h.firstChild;
    const agents = () => (servir ? servir.serveur.appareils().filter((a) => a.droit === 'xerxion') : []);
    async function dessiner() {
      if (!vivant) return; const j = (await boxion.lire('xerxion', { limite: 200 }).catch(() => [])).slice(-8).reverse(), o = servir && servir.etat().actif; if (!vivant) return;
      z.innerHTML = '<p class="px-bd-t"><i class="' + (session ? 'on' : '') + '"></i><b>xerxion 1</b><small>' + (session ? (session.qui ? esc(session.qui) + ' est là' : 'la porte est ouverte') : 'la porte est fermée') + '</small></p><p class="px-sous">Rosa et l\'agent utilisent ploxi0n avec leur xer à eux : du texte, et un curseur que tu vois. Trente minutes, tant que l\'app est à l\'écran.</p>'
        + '<div class="px-bd-l"><button type="button" class="p" data-x="porte">' + (session ? 'fermer la porte' : 'nous laisser entrer') + '</button></div>'
        + (session ? '<div class="px-bd-l"><button type="button" data-x="inviter">' + (qr ? 'cacher l\'invitation' : 'inviter') + '</button>' + (copier && qr ? '<button type="button" data-x="copier">copier le lien</button>' : '') + '</div>' + (qr ? '<div style="width:min(70vw,260px);margin:0 auto 12px;background:#fff;border-radius:12px;padding:8px">' + qrSvg(qr) + '</div>' : '') + (o ? '' : '<p class="px-sous">Pour Rosa, sur ton réseau : l\'invitation allume aussi ⚙ › Boxions › « Le servir ».</p>') : '')
        + agents().map((a) => '<div class="px-bd-l px-xx-a"><span>' + esc(a.nom) + '<small>' + (a.vu ? 'vu le ' + new Date(a.vu).toLocaleString('fr-CH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'pas encore venu') + '</small></span><button type="button" class="danger" data-x="retirer" data-id="' + esc(a.id) + '">retirer</button></div>').join('')
        + (j.length ? '<p class="px-sous">Ce qu\'on a fait</p>' + j.map((x) => '<p class="px-xx-j"><small>' + new Date(x.entry.le).toLocaleTimeString('fr-CH', { hour: '2-digit', minute: '2-digit' }) + '</small> ' + esc(x.entry.agent) + ' : ' + esc(x.entry.quoi) + (x.entry.ok ? '' : ' <small>(non)</small>') + '</p>').join('') : '') + (dit ? '<p class="px-sous">' + esc(dit) + '</p>' : '');
    }
    const agir2 = async (e) => { const b = e.target.closest('[data-x]'); if (!b) return; const a = b.dataset.x; dit = ''; vibrer('selection');
      try { if (a === 'porte') { if (session) { fermer(); qr = ''; } else ouvrir(); } else if (a === 'inviter') { if (qr) qr = ''; else { if (!servir.etat().actif) await servir.allumer(); const u = servir.liens()[0]; if (!u) throw new Error('aucun réseau : rejoins un Wi-Fi'); const x = await servir.serveur.ajouterAppareil('Rosa', { droit: 'xerxion' }); qr = 'ploxi-xerxion:' + u.url + '#' + x.cle; dit = 'cette clé n\'ouvre que ce xer, jamais tes documents'; } } else if (a === 'copier') { await copier(qr); dit = 'copié'; } else if (a === 'retirer') { if (!b.dataset.sur) { b.dataset.sur = '1'; b.textContent = 'sûr ?'; return; } await servir.serveur.retirerAppareil(b.dataset.id); } } catch (er) { dit = '⚠ ' + String((er && er.message) || er); } dessiner(); };
    h.addEventListener('click', agir2); abonnes.add(dessiner); const pret = dessiner(); return { pret, unmount() { vivant = false; abonnes.delete(dessiner); h.removeEventListener('click', agir2); } };
  }
  const ploxion = { id: 'xerxion-1', nom: 'xerxion 1', icone: '◈', interne: true, cat: 'maison', description: 'Le xer de Rosa et de l\'agent : ils utilisent ploxi0n avec toi, tu vois tout, tu arrêtes quand tu veux' };
  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps[ploxion.id] = { manifest: { id: ploxion.id, name: ploxion.nom, icon: '◈' }, mount: (h) => monter(h) }; }
  return { ouvrir, fermer, regarder, agir, repondre, enTexte: (a) => enTexte(regarder(a)), estOuvert: () => !!session, ploxion };
}
