// @bion jOSCommandes — la ligne de commande du xerboxion dans l'app : « /ouvre mappion », « /mode xerbot », « /tsoin … », « /joue … » | api: lire, trouverPloxion, creerCommandes
// / (0.99.73, RS-7 : extrapolation 8, « les commandes / partout » ; le labo écrit déjà les champs qui commencent par / en Monocraft, jOSPolice).
// Une seule grammaire, partout dans l'app : le filtre du xer natif, la palette (appui long sur ⓘ dans la bande des koins), et
// window.ploxi0n.commande(texte) pour un ploxion. Chaque commande parle au bus de l'app (routeur, prefs, tsoins, lecteur, notifs, septax) :
// rien de neuf, on compose. Une commande inconnue cherche un ploxion par son nom (« /mapp » ouvre mappion).

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

/** lire une ligne : « /ouvre mappion » → { cmd: 'ouvre', arg: 'mappion' } ; sans « / » → null */
export function lire(texte) {
  const t = String(texte || '').trim(); if (!t.startsWith('/')) return null;
  const m = /^\/\s*(\S*)\s*([\s\S]*)$/.exec(t); return { cmd: norm(m[1]), arg: m[2].trim() };
}

/** le ploxion le plus proche d'un nom : exact (id ou nom) > commence par > contient ; [{ id, nom }] */
export function trouverPloxion(liste, q) {
  const s = norm(q); if (!s) return null;
  const l = (liste || []).filter(p => p && p.id);
  return l.find(p => norm(p.id) === s || norm(p.nom) === s) || l.find(p => norm(p.id).startsWith(s) || norm(p.nom).startsWith(s))
    || l.find(p => norm(p.id).includes(s) || norm(p.nom).includes(s)) || null;
}

/** les commandes : [noms, description, (arg, ctx) → texte de réponse | Promise] */
export const COMMANDES = [
  [['ouvre', 'o', 'open'], 'ouvrir un ploxion : /ouvre mappion', (a, c) => { const p = trouverPloxion(c.ploxions(), a); if (!p) return 'aucun ploxion « ' + a + ' »'; c.ouvrir(p.id); return '→ ' + (p.nom || p.id); }],
  [['mode', 'xer'], 'changer de xer : /mode xerbot (organique, chill-tekk, xerboxion, xerbot, xeroction)', (a, c) => { const m = c.modes().find(x => norm(x) === norm(a) || norm(x).startsWith(norm(a))); if (!m) return 'les xers : ' + c.modes().join(', '); c.mode(m); return '⊠ ' + m; }],
  [['tsoin', 't', 'note'], 'noter un tsoin : /tsoin ce que tu fais', (a, c) => { if (!a) return 'quoi noter ?'; return Promise.resolve(c.tsoin(a)).then(() => '⧗ noté'); }],
  [['joue', 'play'], 'la musique : /joue (reprendre) ou /joue un titre', (a, c) => c.musique('jouer', a)],
  [['pause', 'stop'], 'mettre la musique en pause', (a, c) => c.musique('pause')],
  [['suivant', 'next'], 'le morceau suivant', (a, c) => c.musique('suivant')],
  [['cache', 'tais'], 'ne plus voir les notifs qui contiennent un mot : /cache pub', (a, c) => { if (!a) return 'quel mot ?'; return Promise.resolve(c.cacherMot(a)).then(() => '🔕 « ' + a + ' » caché'); }],
  [['maintenant', 'septax'], 'ce que l\'app prédit maintenant (le septax)', (a, c) => { const l = c.maintenant(); return l.length ? '◌ ' + l.map(x => x.nom || x.id).join(' · ') : '◌ rien encore : le septax apprend en te regardant faire'; }],
  [['fond', 'historique'], 'relire l\'historique importé au labo (toutes tes apps) : le fond du septax', (a, c) => Promise.resolve(c.fond()).then((n) => n ? '◌ ' + n + ' événements de tes apps dans le fond du septax' : '◌ pas encore d\'historique au labo (septax/historique)')],
  [['oublie'], 'oublier le modèle du septax (tout ce que l\'app a appris de tes habitudes)', (a, c) => Promise.resolve(c.oublier()).then(() => '◌ oublié')],
  [['signale', 'bug'], 'signaler un bug aux agents : /signale la bande tombe sur les cases', (a, c) => { if (!a) return 'quel bug ?'; return Promise.resolve(c.signaler(a)).then((r) => r || '◉ signalé'); }],
  [['proche', 'dis'], 'dire quelque chose aux téléphones autour (Proche) : /proche salut', (a, c) => { if (!a) return 'quoi dire ?'; return Promise.resolve(c.proche(a)).then((ok) => ok === false ? 'Proche n\'est pas allumé' : '◉ dit autour'); }],
  [['ensemble', 'partage'], 'écouter ensemble : le morceau du lecteur part aux téléphones autour (Proche)', (a, c) => c.ensemble()],
  [['donne'], 'donner une collection du boxion aux téléphones autour, sans internet (Proche) : /donne tsoins, /donne theme', (a, c) => c.donner(a)],
  [['recois', 'reçois'], 'prendre ce qu\'un téléphone d\'à côté t\'a donné (la dernière offre)', (a, c) => c.recevoir()],
  [['monde'], 'le même monde partout (xerax 4) : /monde on, le ploxion et le xer où tu es partent au labo (MinecraftOS, xerbot les suivent)', (a, c) => c.monde(a)],
  [['compagnon'], 'le compagnon alien : /compagnon partout (dans tous les xers), /compagnon xer (xerboxion et xeroction), /compagnon off, /compagnon nom <son nom>', (a, c) => c.compagnon(a)],
  [['corps'], 'le xer suit ton corps (route : tout plus grand ; marche ; nuit : plus calme) : /corps on, /corps off', (a, c) => c.corps(!/^(off|non|0)$/i.test(String(a).trim()))],
  [['theme', 'thème'], 'le thème vivant, le même partout (l\'app, le labo, les widgets) : /theme acc #00e5ff, /theme off', (a, c) => c.theme(a)],
  [['koins'], 'les koins : /koins on ou /koins off', (a, c) => { const on = !/^(off|non|0)$/.test(norm(a)); c.koins(on); return '◺ koins ' + (on ? 'allumés' : 'coupés'); }],
  [['xb', 'xerminal', 'terminal'], 'le départ : le xerminal (xb)', (a, c) => { if (c.xerminal) c.xerminal(); return '→ △ le xerminal'; }],
  [['aide', '?', 'help'], 'la liste des commandes', () => COMMANDES.map(([n, d]) => '/' + n[0] + ' · ' + d).join('\n')],
];

/** ctx : { ploxions(), ouvrir(id), modes(), mode(id), tsoin(t), musique(action, arg), cacherMot(m), maintenant(), fond(), oublier(), signaler(t), proche(t), ensemble(), donner(arg), recevoir(), monde(arg), compagnon(arg), koins(on) } */
export function creerCommandes(ctx) {
  async function executer(texte) {
    const l = lire(texte); if (!l) return null;
    const c = COMMANDES.find(([n]) => n.includes(l.cmd));
    try {
      if (c) return String(await c[2](l.arg, ctx));
      // inconnue : un ploxion par son nom (« /mapp »)
      const p = trouverPloxion(ctx.ploxions(), (l.cmd + ' ' + l.arg).trim()) || trouverPloxion(ctx.ploxions(), l.cmd);
      if (p) { ctx.ouvrir(p.id); return '→ ' + (p.nom || p.id); }
      return 'commande inconnue : /' + l.cmd + ' (/aide)';
    } catch (e) { return '✕ ' + (e && e.message ? e.message : 'raté'); }
  }
  /** les propositions pendant la frappe : [{ texte, desc }] */
  function proposer(texte) {
    const l = lire(texte); if (!l) return [];
    if (!l.arg && !/\s$/.test(texte)) return COMMANDES.filter(([n]) => n.some(x => x.startsWith(l.cmd))).slice(0, 6).map(([n, d]) => ({ texte: '/' + n[0] + ' ', desc: d }));
    if (['ouvre', 'o', 'open'].includes(l.cmd)) { const s = norm(l.arg); return ctx.ploxions().filter(p => p && p.id && (!s || norm(p.id).includes(s) || norm(p.nom).includes(s))).slice(0, 6).map(p => ({ texte: '/ouvre ' + p.id, desc: p.nom || p.id })); }
    if (['mode', 'xer'].includes(l.cmd)) return ctx.modes().filter(m => norm(m).startsWith(norm(l.arg))).map(m => ({ texte: '/mode ' + m, desc: 'le xer ' + m }));
    return [];
  }
  return { executer, proposer, lire };
}

/** la palette : un champ en haut de l'écran, ses propositions, la réponse ; ouvrir() → focus ; Échap ou toucher dehors → ferme */
export function creerPalette({ W = globalThis.window, commandes, vibrer = () => {} }) {
  const D = W.document; let el = null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function fermer() { if (el) { el.remove(); el = null; } }
  function ouvrir(depart = '/') {
    fermer();
    el = D.createElement('div'); el.className = 'px-palette';
    el.innerHTML = '<div class="px-palette-c"><input class="px-palette-in" data-ecrit autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"><div class="px-palette-l"></div><pre class="px-palette-r" hidden></pre></div>';
    D.body.appendChild(el);
    const i = el.querySelector('input'), l = el.querySelector('.px-palette-l'), r = el.querySelector('.px-palette-r');
    const peindre = () => { l.innerHTML = commandes.proposer(i.value).map(p => '<button type="button" data-t="' + esc(p.texte) + '"><b>' + esc(p.texte) + '</b><small>' + esc(p.desc) + '</small></button>').join(''); };
    i.value = depart; peindre(); setTimeout(() => { try { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } catch (e) { /* */ } }, 30);
    i.addEventListener('input', peindre);
    i.addEventListener('keydown', async (e) => {
      if (e.key === 'Escape') { fermer(); return; }
      if (e.key !== 'Enter') return; e.preventDefault();
      const rep = await commandes.executer(i.value.startsWith('/') ? i.value : '/' + i.value);
      vibrer('selection'); r.hidden = !rep; r.textContent = rep || '';
      if (rep && /^(→|⊠)/.test(rep)) setTimeout(fermer, 350); else { i.value = '/'; peindre(); }
    });
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) { i.value = b.getAttribute('data-t'); peindre(); i.focus(); return; } if (e.target === el) fermer(); });
    return el;
  }
  return { ouvrir, fermer, ouverte: () => !!el };
}
