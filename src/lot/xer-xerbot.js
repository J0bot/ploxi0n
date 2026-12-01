// @bion xer-xerbot — le xer de xerbot : tous tes xerbots (les appareils xb du labo), tes appareils (le contrôleur) et tes cubions, d'un seul écran | api: creerXerXerbot, estXerbot, melange, lignesCapteurs, listeCmds
// ◈ (0.99.98, RS-7 : « travaille sur le xer de xerbot, pck en tant que xeroction je dois contrôler tous les xerbots et les cubions depuis ploxi0n »).
// Composé, pas rebâti :
//   ◎ les XERBOTS : les appareils xb du labo (xerbot-1 : un Pi Zero 2 W, un TB6612, deux roues, le cubion de 128 mm), comme le ploxion xerbot du
//     labo les pilote : GET /mes-appareils (vivant, carte, relais, cmds), GET /mes-appareils/<id>/capteurs (le GY-521, les ToF : ce qu'il mesure),
//     POST /mes-appareils/<id>/lancer { cmd, args } → { uid } puis GET /mes-appareils/sortie/<uid>?depuis= (la sortie, en direct) ; la BASE :
//     « base-pilote 120 » puis POST /mes-appareils/<id>/pilote { g, d } (−1…1, le moteur gauche, le droit) toutes les 150 ms, { fin: true } pour rendre.
//     L'appareil juge chaque commande (xb agent : seules les siennes passent) ; rien ne part sans ton geste.
//   ⌂ tes APPAREILS : le contrôleur XERB0T de l'app (src/xerbot/controleur.js : Home Assistant, WLED, ESPHome, Tasmota, HomeKit…) : basculer,
//     la luminosité, une scène ; une serrure ou une alarme (« sensible ») reste dans le contrôleur, qui demande « sûr ? ».
//   ⬡ tes CUBIONS : /cubions.json du labo (un cubion = ses ploxions membres) : un membre s'ouvre, ou tout le cubion dans sa console (le ploxion
//     « cubion » du labo lit window.jOSCubion).
//   ≋ le BUS xerbot v1 : ce que le contrôleur y voit passer.
// Il ne parle au réseau que lorsqu'il est à l'écran (la liste toutes les 10 s, les capteurs toutes les 1,5 s, les appareils toutes les 20 s).
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** un appareil xb est-il un xerbot ? (la règle du labo : une carte Arduino, ou un nom en xerbot / base / mkr) */
export const estXerbot = (a) => !!(a && (a.os === 'arduino' || /xerbot|base|mkr/i.test((a.alias || '') + ' ' + (a.nom || ''))));
/** le pavé → les deux moteurs (la règle du labo) : av −1…1 (avant), tr −1…1 (droite), v la vitesse */
export function melange(av, tr, v = 0.6) { const g = (av + tr) * v, d = (av - tr) * v, m = Math.max(1, Math.abs(g), Math.abs(d)); return [+(g / m).toFixed(2), +(d / m).toFixed(2)]; }
/** les commandes qu'un appareil annonce (une liste de noms ; un objet : ses clés) */
export const listeCmds = (a) => (Array.isArray(a && a.cmds) ? a.cmds : a && a.cmds && typeof a.cmds === 'object' ? Object.keys(a.cmds) : []).map(String).filter(c => /^[a-z0-9][a-z0-9-]{0,39}$/.test(c));
/** les capteurs d'un appareil → des lignes « nom valeur » (les nombres arrondis, 8 au plus) */
export function lignesCapteurs(c, n = 8) {
  const out = [];
  const pousser = (k, v) => { if (out.length >= n || v == null || typeof v === 'object') return; out.push([k, typeof v === 'number' ? String(Math.round(v * 100) / 100) : String(v).slice(0, 24)]); };
  for (const [k, v] of Object.entries((c && typeof c === 'object') ? c : {})) {
    if (v && typeof v === 'object' && !Array.isArray(v)) { for (const [k2, v2] of Object.entries(v)) pousser(k + '.' + k2, v2); } else pousser(k, v);
  }
  return out;
}

/**
 * requete(methode, chemin, corps) → Promise<{ status, data }> (le fetch de l'app : relayé au labo en mode connecté) ;
 * controleur : l'API du contrôleur (liste, toutLire, etat, agir, journal) ; cubions() → Promise<[{ id, name, members, description }]> ;
 * ouvrir(id, params) ; ouvrirCubion(c) ; vibrer
 */
export function creerXerXerbot({ W = globalThis.window, requete, controleur = null, cubions = async () => [], ouvrir = () => {}, ouvrirCubion = null, vibrer = () => {} } = {}) {
  const D = W.document;

  function monter(h, { compact = false } = {}) {
    let vivant = true, filtre = 'tout', apps = null, erreurApps = '', caps = {}, ouvert = null, sortie = null, cubs = null, devs = [], cubOuvert = null;
    let pilote = null;   // { id, ordre: [g, d], vitesse, t }
    const minuteurs = [];
    // à l'écran pour de vrai : ni l'app derrière, ni caché sous un ploxion (l'accueil du xeroction reste dans la page) ; sinon la base est rendue
    const visible = () => !D.hidden && h.isConnected && h.getClientRects().length > 0;
    const tous = (f, ms) => { minuteurs.push(W.setInterval(() => { if (!vivant) return; if (visible()) f(); else if (pilote) rendre(); }, ms)); };
    h.innerHTML = '<div class="px-page px-xxb' + (compact ? ' px-xxb-compact' : '') + '">' + (compact ? '' : '<p class="px-grave">◈ xer de xerbot</p>') + '<p class="px-sous" data-xxb-resume></p>'
      + '<div class="px-puces px-xxb-f" data-xxb-filtres>' + [['tout', 'tout'], ['xerbots', '◎ xerbots'], ['appareils', '⌂ appareils'], ['cubions', '⬡ cubions'], ['bus', '≋ bus']].map(([k, n]) => '<button type="button" class="px-puce" data-xxb-f="' + k + '">' + n + '</button>').join('') + '</div>'
      + '<div data-xxb-corps></div></div>';
    const corps = h.querySelector('[data-xxb-corps]');

    // ---- les données ----
    async function lireApps() {
      try { const r = await requete('GET', '/mes-appareils'); if (r.status >= 400 || !r.data) throw new Error(r.status === 401 || r.status === 403 ? 'connecte-toi au labo (mode connecté)' : 'le labo répond ' + r.status); apps = Array.isArray(r.data.appareils) ? r.data.appareils : []; erreurApps = ''; }
      catch (e) { erreurApps = String((e && e.message) || e).slice(0, 120); if (!apps) apps = []; }
      peindreResume(); if (!pilote) peindreXerbots();   // tant que tu pilotes, le pavé ne bouge pas sous ton doigt
    }
    async function lireCapteurs() {
      const l = (apps || []).filter(a => a.vivant && estXerbot(a)).slice(0, 4);
      await Promise.all(l.map(async (a) => { try { const r = await requete('GET', '/mes-appareils/' + encodeURIComponent(a.id) + '/capteurs'); if (r.data && r.data.capteurs) caps[a.id] = { capteurs: r.data.capteurs, age: r.data.age }; } catch (e) { /* au prochain tour */ } }));
      if (l.length && !pilote) peindreXerbots();
    }
    async function lireDevs({ relire = false } = {}) {
      if (!controleur) return;
      try { if (relire) await controleur.toutLire(); const l = await controleur.liste(); devs = [...l, ...(controleur.etat('homekit') ? [{ id: 'homekit', type: 'homekit', nom: 'La maison (HomeKit)' }] : [])]; } catch (e) { devs = []; }
      peindreResume(); peindreDevs();
    }
    async function lireCubions() { try { const vus = new Set(); cubs = ((await cubions()) || []).filter(c => c && c.id && !vus.has(c.id) && vus.add(c.id)); } catch (e) { cubs = cubs || []; } peindreResume(); peindreCubions(); }   // une fois chacun (le labo en liste un deux fois)

    // ---- une commande sur un xerbot, et sa sortie en direct ----
    async function lancer(a, cmd, args = []) {
      sortie = { id: a.id, cmd, texte: '▶ xb ' + cmd + (args.length ? ' ' + args.join(' ') : '') + '\n', etat: 'envoi' }; peindreXerbots(); vibrer('selection');
      let uid = null;
      try { const r = await requete('POST', '/mes-appareils/' + encodeURIComponent(a.id) + '/lancer', { cmd, args: args.map(String) }); if (r.status >= 400 || !r.data || !r.data.uid) throw new Error((r.data && r.data.erreur) || 'le labo répond ' + r.status); uid = r.data.uid; }
      catch (e) { sortie.texte += '✗ ' + ((e && e.message) || e) + '\n'; sortie.etat = 'echec'; peindreXerbots(); return null; }
      let depuis = 0, tours = 0;
      const tour = async () => {
        if (!vivant || !sortie || sortie.id !== a.id || tours++ > 400) return;
        try {
          const r = await requete('GET', '/mes-appareils/sortie/' + encodeURIComponent(uid) + '?depuis=' + depuis), x = r.data || {};
          if (x.texte) sortie.texte = (sortie.texte + x.texte).slice(-4000); depuis = x.taille || depuis;
          const e = x.etat && x.etat.etat; if (e) sortie.etat = e; peindreSortie();
          if (e === 'ok' || e === 'echec' || e === 'refuse') { vibrer(e === 'ok' ? 'succes' : 'erreur'); return; }
        } catch (er) { /* on réessaie */ }
        W.setTimeout(tour, 900);
      };
      tour();
      return uid;
    }
    // ---- la base : le pavé, un ordre toutes les 150 ms tant qu'on a la main ----
    async function prendre(a) {
      if (pilote) return; vibrer('selection');
      const uid = await lancer(a, 'base-pilote', ['120']); if (!uid || !vivant) return;
      pilote = { id: a.id, ordre: [0, 0], vitesse: 0.6 }; peindreXerbots();
      const boucle = () => {
        if (!vivant || !pilote) return;
        requete('POST', '/mes-appareils/' + encodeURIComponent(pilote.id) + '/pilote', { g: pilote.ordre[0], d: pilote.ordre[1] }).catch(() => {});
        pilote.t = W.setTimeout(boucle, 150);
      };
      boucle();
    }
    function rendre() {
      if (!pilote) return; const id = pilote.id; W.clearTimeout(pilote.t); pilote = null;
      requete('POST', '/mes-appareils/' + encodeURIComponent(id) + '/pilote', { g: 0, d: 0, fin: true }).catch(() => {});
      vibrer('selection'); if (vivant) peindreXerbots();
    }
    const surCache = () => { if (D.hidden) rendre(); };   // l'app passe derrière : on rend la main, la base s'arrête
    D.addEventListener('visibilitychange', surCache);

    // ---- le dessin ----
    function resume() {
      const xb = (apps || []).filter(estXerbot), en = xb.filter(a => a.vivant).length;
      return (apps ? xb.length + ' xerbot' + (xb.length > 1 ? 's' : '') + ' (' + en + ' en ligne)' : '◌ les xerbots…') + ' · ' + devs.length + ' appareil' + (devs.length > 1 ? 's' : '') + ' · ' + (cubs ? cubs.length + ' cubions' : '◌ les cubions…');
    }
    const voir = (k) => filtre === 'tout' || filtre === k;
    function peindreResume() { const r = vivant && h.querySelector('[data-xxb-resume]'); if (r) r.textContent = resume(); }
    function peindre() {
      if (!vivant) return;
      peindreResume();
      for (const b of h.querySelectorAll('[data-xxb-f]')) b.classList.toggle('on', b.getAttribute('data-xxb-f') === filtre);
      corps.innerHTML = (voir('xerbots') ? '<section class="px-xxb-s"><h3>◎ xerbots</h3><div data-xxb-bots></div></section>' : '')
        + (voir('appareils') ? '<section class="px-xxb-s"><h3>⌂ appareils <button type="button" class="px-xxb-mini" data-xxb="eteindre">◐ tout éteindre</button></h3><div data-xxb-devs></div></section>' : '')
        + (voir('cubions') ? '<section class="px-xxb-s"><h3>⬡ cubions</h3><div data-xxb-cubs></div></section>' : '')
        + (voir('bus') ? '<section class="px-xxb-s"><h3>≋ le bus xerbot</h3><div data-xxb-bus></div></section>' : '');
      peindreXerbots(); peindreDevs(); peindreCubions(); peindreBus();
    }
    function peindreXerbots() {
      const z = vivant && corps.querySelector('[data-xxb-bots]'); if (!z) return;
      if (!apps) { z.innerHTML = '<p class="px-sous">◌ je demande tes appareils au labo…</p>'; return; }
      const xb = apps.filter(estXerbot), autres = apps.filter(a => !estXerbot(a));
      if (!xb.length && !autres.length) { z.innerHTML = '<p class="px-sous">' + (erreurApps ? '◌ ' + esc(erreurApps) : 'aucun xerbot : sur le Pi de la base, xb init puis xb agent --service') + '</p>'; return; }
      z.innerHTML = [...xb, ...autres].map(a => {
        const c = caps[a.id], frais = c && c.age != null && c.age < 5000, cmds = listeCmds(a), p = pilote && pilote.id === a.id;
        return '<div class="px-xxb-bot' + (a.vivant ? ' on' : '') + (estXerbot(a) ? '' : ' px-xxb-pi') + '" data-bot="' + esc(a.id) + '">'
          + '<button type="button" class="px-xxb-tete" data-xxb-ouvrir="' + esc(a.id) + '"><i></i><b>' + esc(a.alias || a.nom || a.id) + '</b><small>' + esc([a.os === 'arduino' ? 'Arduino' : a.os, a.version ? 'xb ' + a.version : '', (a.infos || {}).carte, (a.infos || {}).relais ? 'par ' + a.infos.relais : ''].filter(Boolean).join(' · ')) + '</small></button>'
          + (frais ? '<div class="px-xxb-caps">' + lignesCapteurs(c.capteurs).map(([k, v]) => '<span><small>' + esc(k) + '</small>' + esc(v) + '</span>').join('') + '</div>' : '')
          + (ouvert === a.id ? (
            (cmds.includes('base-pilote') ? (p ? '<div class="px-xxb-pilote"><div class="px-xxb-pad" data-xxb-pad><i data-xxb-bou></i></div><div class="px-xxb-pil-b"><label>vitesse <input type="range" min="0.2" max="1" step="0.1" value="' + pilote.vitesse + '" data-xxb-vitesse></label><button type="button" class="px-xxb-rendre" data-xxb="rendre">■ rendre la main</button><small>' + esc(pilote.ordre.join(' · ')) + '</small></div></div>'
              : '<button type="button" class="px-gros" data-xxb="prendre" data-id="' + esc(a.id) + '"' + (a.vivant ? '' : ' disabled') + '><b>◎ piloter la base</b><small>le pavé : les deux roues ; ■ pour rendre la main</small></button>') : '')
            + (cmds.length ? '<div class="px-xxb-cmds">' + cmds.filter(x => x !== 'base-pilote').slice(0, 24).map(x => '<button type="button" data-xxb-cmd="' + esc(x) + '" data-id="' + esc(a.id) + '"' + (a.vivant ? '' : ' disabled') + '>' + esc(x) + '</button>').join('') + '</div>'
              + '<form class="px-xxb-ligne" data-xxb-ligne="' + esc(a.id) + '"><input data-xxb-args placeholder="arguments (séparés par des espaces)" autocomplete="off" autocapitalize="off"><select data-xxb-sel>' + cmds.map(x => '<option>' + esc(x) + '</option>').join('') + '</select><button type="submit"' + (a.vivant ? '' : ' disabled') + '>▶</button></form>'
              : '<p class="px-sous">cet appareil n\'annonce aucune commande (xb agent à mettre à jour)</p>')
            + (sortie && sortie.id === a.id ? '<pre class="px-xxb-sortie px-xxb-' + esc(sortie.etat) + '" data-xxb-sortie>' + esc(sortie.texte) + '</pre>' : '')) : '')
          + '</div>';
      }).join('');
      brancherPad();
    }
    function peindreSortie() { const pre = vivant && corps.querySelector('[data-xxb-sortie]'); if (pre && sortie) { pre.textContent = sortie.texte; pre.className = 'px-xxb-sortie px-xxb-' + sortie.etat; pre.scrollTop = pre.scrollHeight; } else peindreXerbots(); }
    function brancherPad() {
      const pad = corps.querySelector('[data-xxb-pad]'), bou = pad && pad.querySelector('[data-xxb-bou]'); if (!pad || !pilote) return;
      const bouger = (e) => { const r = pad.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const m = Math.max(1, Math.hypot(x, y)); x /= m; y /= m;
        if (pilote) pilote.ordre = melange(-y, x, pilote.vitesse); bou.style.left = (50 + x * 40) + '%'; bou.style.top = (50 + y * 40) + '%'; };
      const fin = () => { if (pilote) pilote.ordre = [0, 0]; bou.style.left = '50%'; bou.style.top = '50%'; };
      pad.addEventListener('pointerdown', (e) => { try { pad.setPointerCapture(e.pointerId); } catch (er) { /* */ } bouger(e); });
      pad.addEventListener('pointermove', (e) => { if (e.buttons || e.pressure) bouger(e); });
      pad.addEventListener('pointerup', fin); pad.addEventListener('pointercancel', fin);
    }
    function peindreDevs() {
      const z = vivant && corps.querySelector('[data-xxb-devs]'); if (!z) return;
      if (!controleur) { z.innerHTML = '<p class="px-sous">le contrôleur n\'est pas là</p>'; return; }
      if (!devs.length) { z.innerHTML = '<p class="px-sous">aucun appareil : ajoute-les dans le contrôleur (Home Assistant, WLED, ESPHome…)</p><button type="button" class="px-gros" data-xxb-va="controleur"><b>🤖 le contrôleur</b><small>chercher sur le réseau, une adresse</small></button>'; return; }
      z.innerHTML = devs.map(a => {
        const e = controleur.etat(a.id) || {}, ent = (e.entites || []).filter(x => !x.sensible && (x.actions || []).some(k => k === 'basculer' || k === 'luminosite' || k === 'lancer')).slice(0, 12);
        return '<div class="px-xxb-dev' + (e.en_ligne ? ' on' : '') + '"><button type="button" class="px-xxb-tete" data-xxb-va="controleur"><i></i><b>' + esc(a.nom) + '</b><small>' + esc(e.erreur || e.resume || a.type) + '</small></button>'
          + (ent.length ? '<div class="px-xxb-ents">' + ent.map(x => '<div class="px-xxb-ent' + (x.on ? ' on' : '') + '">'
            + ((x.actions || []).includes('lancer') ? '<button type="button" data-xxb-agir="lancer" data-dev="' + esc(a.id) + '" data-ent="' + esc(x.id) + '">▶ ' + esc(x.nom) + '</button>'
              : '<button type="button" data-xxb-agir="basculer" data-dev="' + esc(a.id) + '" data-ent="' + esc(x.id) + '" aria-pressed="' + !!x.on + '">' + (x.on ? '● ' : '○ ') + esc(x.nom) + '</button>')
            + ((x.actions || []).includes('luminosite') && x.bri != null ? '<input type="range" min="1" max="100" value="' + Math.round(x.bri) + '" data-xxb-bri data-dev="' + esc(a.id) + '" data-ent="' + esc(x.id) + '" aria-label="luminosité de ' + esc(x.nom) + '">' : '')
            + '</div>').join('') + '</div>' : '')
          + '</div>';
      }).join('');
    }
    function peindreCubions() {
      const z = vivant && corps.querySelector('[data-xxb-cubs]'); if (!z) return;
      if (!cubs) { z.innerHTML = '<p class="px-sous">◌ les cubions du labo…</p>'; return; }
      if (!cubs.length) { z.innerHTML = '<p class="px-sous">aucun cubion (connecte-toi au labo une fois)</p>'; return; }
      z.innerHTML = cubs.map(c => '<div class="px-xxb-cub' + (cubOuvert === c.id ? ' ouvert' : '') + '"><button type="button" class="px-xxb-tete" data-xxb-cub="' + esc(c.id) + '"><i></i><b>' + esc(String(c.name || c.id).replace(/^CUBION\s+/i, '')) + '</b><small>' + (c.members || []).length + ' ploxions</small></button>'
        + (cubOuvert === c.id ? (c.description ? '<p class="px-sous">' + esc(String(c.description).slice(0, 220)) + '</p>' : '')
          + '<div class="px-xxb-membres">' + (c.members || []).map(m => '<button type="button" data-xxb-va="' + esc(m) + '">' + esc(m) + '</button>').join('') + '</div>'
          + (ouvrirCubion ? '<button type="button" class="px-gros" data-xxb-console="' + esc(c.id) + '"><b>⬡ ouvrir tout le cubion</b><small>ses ' + (c.members || []).length + ' ploxions ensemble, dans sa console</small></button>' : '') : '')
        + '</div>').join('');
    }
    function peindreBus() {
      const z = vivant && corps.querySelector('[data-xxb-bus]'); if (!z) return;
      const j = controleur && controleur.journal ? controleur.journal() : [];
      z.innerHTML = j.length ? '<div class="px-xxb-bus">' + j.slice(0, 30).map(x => '<div><small>' + esc(new Date(x.le).toLocaleTimeString('fr-CH')) + '</small> <b>' + esc(x.topic) + '</b> ' + esc(JSON.stringify(x.p)).slice(0, 120) + '</div>').join('') + '</div>' : '<p class="px-sous">rien encore sur le bus (ploxion.xerbot.*)</p>';
    }

    // ---- les gestes ----
    h.addEventListener('click', async (e) => {
      const t = e.target; let b;
      if ((b = t.closest('[data-xxb-f]'))) { filtre = b.getAttribute('data-xxb-f'); peindre(); return; }
      if ((b = t.closest('[data-xxb-ouvrir]'))) { const id = b.getAttribute('data-xxb-ouvrir'); if (ouvert === id) { if (pilote && pilote.id === id) rendre(); ouvert = null; } else ouvert = id; peindreXerbots(); return; }
      if ((b = t.closest('[data-xxb="prendre"]'))) { const a = (apps || []).find(x => x.id === b.getAttribute('data-id')); if (a) prendre(a); return; }
      if (t.closest('[data-xxb="rendre"]')) { rendre(); return; }
      if ((b = t.closest('[data-xxb-cmd]'))) { const a = (apps || []).find(x => x.id === b.getAttribute('data-id')); if (a) lancer(a, b.getAttribute('data-xxb-cmd')); return; }
      if ((b = t.closest('[data-xxb-agir]'))) {
        b.disabled = true;
        try { await controleur.agir(b.getAttribute('data-dev'), b.getAttribute('data-ent'), b.getAttribute('data-xxb-agir')); vibrer('selection'); } catch (er) { vibrer('erreur'); }
        W.setTimeout(() => { if (vivant) peindreDevs(); }, 600); return;
      }
      if (t.closest('[data-xxb="eteindre"]')) {
        const cibles = []; for (const a of devs) for (const x of ((controleur.etat(a.id) || {}).entites || [])) if (!x.sensible && x.on && (x.actions || []).includes('basculer')) cibles.push([a.id, x.id]);
        if (!cibles.length) return;
        let ok = true; try { ok = W.confirm ? W.confirm('Éteindre ' + cibles.length + ' lumière' + (cibles.length > 1 ? 's' : '') + ' et prise' + (cibles.length > 1 ? 's' : '') + ' ?') : true; } catch (er) { ok = true; }
        if (!ok) return;
        for (const [d, x] of cibles) { try { await controleur.agir(d, x, 'basculer'); } catch (er) { /* la suivante */ } }
        vibrer('succes'); W.setTimeout(() => { if (vivant) peindreDevs(); }, 800); return;
      }
      if ((b = t.closest('[data-xxb-cub]'))) { const id = b.getAttribute('data-xxb-cub'); cubOuvert = cubOuvert === id ? null : id; peindreCubions(); return; }
      if ((b = t.closest('[data-xxb-console]'))) { const c = (cubs || []).find(x => x.id === b.getAttribute('data-xxb-console')); if (c && ouvrirCubion) ouvrirCubion(c); return; }
      if ((b = t.closest('[data-xxb-va]'))) { ouvrir(b.getAttribute('data-xxb-va')); return; }
    });
    h.addEventListener('submit', (e) => {
      const f = e.target.closest('[data-xxb-ligne]'); if (!f) return; e.preventDefault();
      const a = (apps || []).find(x => x.id === f.getAttribute('data-xxb-ligne')); if (!a) return;
      const args = String(f.querySelector('[data-xxb-args]').value || '').trim().split(/\s+/).filter(Boolean).slice(0, 8);
      lancer(a, f.querySelector('[data-xxb-sel]').value, args);
    });
    h.addEventListener('input', (e) => {
      const v = e.target.closest('[data-xxb-vitesse]'); if (v && pilote) { pilote.vitesse = Math.max(0.2, Math.min(1, +v.value || 0.6)); return; }
      const r = e.target.closest('[data-xxb-bri]'); if (!r) return;
      W.clearTimeout(r.__t); r.__t = W.setTimeout(() => { controleur.agir(r.getAttribute('data-dev'), r.getAttribute('data-ent'), 'luminosite', +r.value).catch(() => {}); }, 250);
    });

    peindre();
    lireApps(); lireDevs({ relire: true }); lireCubions();
    tous(lireApps, 10000); tous(lireCapteurs, 1500); tous(() => lireDevs({ relire: true }), 20000);
    const off = controleur && controleur.surChangement ? controleur.surChangement(() => { if (vivant) { peindreDevs(); peindreBus(); } }) : null;
    return {
      unmount() { rendre(); vivant = false; minuteurs.forEach(x => W.clearInterval(x)); D.removeEventListener('visibilitychange', surCache); if (off) off(); h.innerHTML = ''; },
      etat: () => ({ filtre, apps, pilote: pilote ? { ...pilote } : null, sortie }),
    };
  }
  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps.xerbots = { manifest: { id: 'xerbots', name: 'Xer de xerbot', icon: '◈' }, mount: (h) => monter(h) }; }
  return { monter, ploxion: { id: 'xerbots', nom: 'Xer de xerbot', icone: '◈', interne: true, cat: 'maison', description: 'Tous tes xerbots (piloter la base, leurs commandes, leurs capteurs), tes appareils (Home Assistant, WLED, HomeKit…) et tes cubions, d\'un seul écran' } };
}
