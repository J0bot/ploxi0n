import { MAGASIN } from '../app/magasin.js';
// ⇩ LA MUSIQUE HORS LIGNE (0.99.95, RS-7 : « avoir le téléchargement de musique sur le téléphone directement ; pas de co dans le labo, pas de 5G ni de
// wifi, donc je dois avoir tout téléchargé ; je dois pouvoir télécharger des playlists ou des albums »).
//   - GARDER : ce que le lecteur commun du labo a dans sa file (une playlist, un album lancé dans Musique : jOSMusique.file()) part sur le téléphone,
//     titre par titre (Filesystem.downloadFile : le fichier va droit dans l'app, sans passer par la page), rangé sous le nom de la playlist ou de l'album ;
//   - JOUER sans réseau : la liste gardée, dans un lecteur de l'app (un <audio>, l'écran verrouillé et les écouteurs par Media Session) ;
//   - et Musique elle-même, quand elle joue un titre déjà gardé, lit la copie du téléphone (src/main.js : media(chemin) demande d'abord local()).
// Seuls les sons du compte se gardent (« tes fichiers » : /px/boxion/file/<id>, le téléchargeur fs:ytdl/…) ; YouTube Music et Spotify ne se gardent pas.
// Le boxion local : « hors-ligne/titres » { chemin: { chemin, fichier, titre, artistes, album, duree, le } }, « hors-ligne/listes » [{ id, nom, cles, le }].
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const EXT = { 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/flac': 'flac', 'audio/ogg': 'ogg', 'audio/webm': 'webm' };

/** le chemin du compte d'un titre du lecteur commun (null : il ne se garde pas) */
export function cheminDe(it) {
  if (!it || it.source !== 'fichier' || !it.id) return null;
  const id = String(it.id);
  if (/^fs:/.test(id)) return '/fs/read?path=' + encodeURIComponent(id.slice(3));
  return /^[0-9a-f]{16}$/.test(id) ? '/px/boxion/file/' + id : null;
}
/** un nom de fichier stable pour un chemin (et son extension, d'après le type du son) */
export function nomFichier(chemin, type) { let h = 2166136261 >>> 0; for (let i = 0; i < chemin.length; i++) { h ^= chemin.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return 'musique/' + h.toString(36) + '.' + (EXT[String(type || '').split(';')[0].trim().toLowerCase()] || 'mp3'); }
/** le nom d'une liste gardée : la playlist ou l'album du titre en cours, sinon la date */
export function nomListe(file, maintenant = Date.now()) {
  const c = file && file.items && file.items[file.index || 0];
  const n = c && (c.liste || c.album); if (n) return String(n).slice(0, 80);
  try { return 'la file du ' + new Date(maintenant).toLocaleDateString('fr-CH', { day: 'numeric', month: 'long' }); } catch (e) { return 'la file'; }
}
const artistes = (it) => (it.artistes || []).map(a => (a && a.nom) || a).filter(Boolean).join(', ');
/**
 * (0.99.103) le dossier de l'app change avec les mises à jour d'iOS (…/Application/<UUID>/Documents/musique) : un fichier gardé avant est recalé
 * sur le dossier « musique » d'aujourd'hui (racine : Filesystem.getUri({ directory: Data, path: 'musique' }), lu au démarrage). Sans racine : tel quel.
 */
export function relocaliser(fichier, racine) {
  const f = String(fichier || ''), r = String(racine || '').replace(/\/+$/, '');
  if (!f || !r || !/\/musique$/.test(r)) return f;
  const i = f.lastIndexOf('/musique/'); if (i < 0) return f;
  return r + f.slice(i + '/musique'.length);
}

/**
 * fs : { telecharger({ url, headers, path }) → { chemin (l'uri) }, supprimer(uri) } ; adresse(chemin) → Promise<{ url, headers }> (signée ou avec le jeton) ;
 * type(url, headers) → Promise<string|null> (le type du son, HEAD) ; convertir(uri) → l'adresse jouable (Capacitor.convertFileSrc) ; boxion ; lecteur() → jOSMusique
 * (0.99.103, CarPlay) racine() → le dossier « musique » d'aujourd'hui (relocaliser) ; change() : les listes ou les titres gardés ont changé (la voiture
 * les reçoit) ; quandJoue() : ce lecteur se met à jouer (le lecteur natif de la voiture s'arrête)
 */
export function creerHorsLigne({ W = globalThis.window, boxion = null, fs = null, adresse = null, type = async () => null, convertir = (u) => u, lecteur = () => null, vibrer = () => {}, fondu = null, duree = () => 12, reglerFondu = null,
  racine = () => null, change = () => {}, quandJoue = () => {}, sons = null } = {}) {   // sons (2.3.1) : le magasin de src/natif/ploxi-sons.js ; un titre y est noté « sons:<chemin> »
  const D = W && W.document;
  let titres = {}, listes = [], file = [], enCours = null, erreurs = 0, hote = null, ouverte = null;
  let raison = '', audio = null, jeu = { liste: null, i: 0 }, fonduVu = null, lu = false;
  const pret = (async () => {
    if (!boxion) return;
    let ok = true;
    try { titres = (await boxion.get('hors-ligne', 'titres')) || {}; } catch (e) { titres = {}; ok = false; }
    try { listes = (await boxion.get('hors-ligne', 'listes')) || []; } catch (e) { listes = []; ok = false; }
    lu = ok;   /* (0.99.103) relu pour de vrai : seulement alors la voiture reçoit la bibliothèque (jamais une liste vide par erreur) */
  })();
  const signaler = () => { try { change(); } catch (e) { /* */ } };
  pret.then(signaler);
  const garderIndex = () => { if (boxion) { boxion.put('hors-ligne', 'titres', titres).catch(() => {}); boxion.put('hors-ligne', 'listes', listes).catch(() => {}); } signaler(); };
  const fichierDe = (t) => (/^sons:/.test(t.fichier || '') ? (sons && sons.uri(t.fichier.slice(5))) || '' : relocaliser(t.fichier, racine()));

  /** l'adresse jouable d'un titre gardé (synchrone : media(chemin) la demande avant le réseau) */
  function local(chemin) { const t = titres[chemin], f = t && t.fichier ? fichierDe(t) : ''; return f ? convertir(f) : null; }

  const noter = (x) => { titres[x.chemin] = { chemin: x.chemin, fichier: 'sons:' + x.chemin, titre: x.titre || '', artistes: x.artistes || '', album: x.album || '', duree: +x.duree || 0, le: Date.now() }; };
  /** (2.3.1) des sons descendus par le bouton ⇣ de Musique : ils ont leur liste ici, et dans la voiture. l : [{ it (le titre du lecteur), chemin }] */
  async function ranger(nom, l) {
    await pret; const ok = l.filter((x) => x.chemin && sons && sons.uri(x.chemin)); if (!ok.length) return null; for (const { it, chemin } of ok) if (!titres[chemin] || !local(chemin)) noter({ chemin, titre: it.titre, artistes: artistes(it), album: (it.album && it.album.nom) || it.album || '', duree: it.secondes });
    let x = listes.find((y) => y.nom === nom); const cles = ok.map((y) => y.chemin); if (x) x.cles = [...new Set([...x.cles, ...cles])]; else { x = { id: 'l' + Date.now().toString(36), nom, cles, le: Date.now() }; listes.unshift(x); } garderIndex(); peindre(); return x;
  }
  async function suivant() {
    if (enCours || !file.length || (!sons && (!fs || !adresse))) return;
    const x = file.shift(); enCours = x; peindre();
    try {
      if (sons && !(titres[x.chemin] && local(x.chemin))) { await sons.descendre(x.chemin); noter(x); garderIndex(); }
      if (!titres[x.chemin]) {
        const a = await adresse(x.chemin); if (!a || !a.url) throw new Error('pas d\'adresse (connecté au labo ?)');
        const t = await type(a.url, a.headers).catch(() => null);
        const r = await fs.telecharger({ url: a.url, headers: a.headers || {}, path: nomFichier(x.chemin, t) });
        if (!r || !r.chemin) throw new Error('rien d\'écrit');
        titres[x.chemin] = { chemin: x.chemin, fichier: r.chemin, titre: x.titre, artistes: x.artistes, album: x.album, duree: x.duree, le: Date.now() };
        garderIndex();
      }
    } catch (e) { erreurs++; raison = String((e && e.message) || ''); }
    enCours = null; peindre();
    if (file.length) suivant(); else if (erreurs) vibrer('erreur'); else vibrer('succes');
  }
  /** garder la file du lecteur commun (une playlist, un album) ; → { liste, aGarder, ignores } */
  async function garderFile() {
    await pret;
    const M = lecteur(), f = M && M.file ? M.file() : null;
    /* (0.99.102, RS-7 : « je les veux en local pour pouvoir les écouter en offline, je veux plus jamais utiliser internet ») : un titre Spotify ou
       YouTube Music de la playlist n'était pas gardé (seuls « tes fichiers » l'étaient) : il est d'abord téléchargé en fichier par le lecteur du
       labo (jOSMusique.versFichier : le téléchargeur du serveur, rangé dans ton boxion), puis gardé sur le téléphone comme les autres */
    const items = [], tous = (f && f.items) || [];
    for (const it of tous) {
      if (cheminDe(it)) { items.push(it); continue; }
      /* (0.99.106) le build de l'App Store ne change jamais un titre Spotify ou YouTube Music en fichier (règle 5.2.3) : seuls tes fichiers */
      if (!MAGASIN && M && M.versFichier) { try { const fid = await M.versFichier(it); if (fid) items.push({ ...it, source: 'fichier', id: fid }); } catch (e) {} }
    }
    const ok = items.map(it => ({ it, chemin: cheminDe(it) })).filter(x => x.chemin);
    if (!ok.length) return { liste: null, aGarder: 0, ignores: tous.length };
    const nom = nomListe(f), cles = ok.map(x => x.chemin);
    let l = listes.find(x => x.nom === nom);
    if (l) l.cles = [...new Set([...l.cles, ...cles])]; else { l = { id: 'l' + Date.now().toString(36), nom, cles, le: Date.now() }; listes.unshift(l); }
    garderIndex(); erreurs = 0;
    for (const { it, chemin } of ok) if (!titres[chemin] && !file.some(y => y.chemin === chemin) && !(enCours && enCours.chemin === chemin)) file.push({ chemin, titre: it.titre || '', artistes: artistes(it), album: it.album || '', duree: +it.secondes || 0 });
    vibrer('selection'); peindre(); suivant();
    return { liste: l, aGarder: file.length + (enCours ? 1 : 0), ignores: tous.length - ok.length };
  }
  async function oublierListe(id) {
    const l = listes.find(x => x.id === id); if (!l) return;
    listes = listes.filter(x => x.id !== id);
    const encore = new Set(listes.flatMap(x => x.cles));
    for (const c of l.cles) if (!encore.has(c) && titres[c]) { const f = fichierDe(titres[c]), aux = /^sons:/.test(titres[c].fichier || ''); delete titres[c]; if (aux) sons && sons.oublier(c).catch(() => {}); else if (fs && fs.supprimer) fs.supprimer(f).catch(() => {}); }
    garderIndex(); if (ouverte === id) ouverte = null; peindre();
  }

  // ---- le lecteur hors ligne ----
  function titresDe(l) { return (l ? l.cles : []).map(c => titres[c]).filter((t) => t && fichierDe(t)); }
  function majSession(t) {
    const ms = W.navigator && W.navigator.mediaSession; if (!ms || !t) return;
    try { if (W.MediaMetadata) ms.metadata = new W.MediaMetadata({ title: t.titre || 'titre', artist: t.artistes || '', album: t.album || '' }); } catch (e) { /* */ }
    try { ms.setActionHandler('play', () => audio && audio.play()); ms.setActionHandler('pause', () => audio && audio.pause()); ms.setActionHandler('nexttrack', () => sauter(1)); ms.setActionHandler('previoustrack', () => sauter(-1)); } catch (e) { /* */ }
    try { ms.setActionHandler('seekto', (d) => { if (audio && d && isFinite(d.seekTime)) { audio.currentTime = d.seekTime; majEtat(); } }); } catch (e) { /* */ }
  }
  /* (0.99.103) l'état et la position aussi (avant : toujours « joue », sans durée) : l'écran verrouillé, le Centre de contrôle et la voiture
     montrent la pause et la barre de temps (maintenant.js relaie playbackState et setPositionState à PloxiApple.lecture) */
  function majEtat() {
    const ms = W.navigator && W.navigator.mediaSession; if (!ms || !audio) return;
    try { if (ms.setPositionState && isFinite(audio.duration) && audio.duration > 0) ms.setPositionState({ duration: audio.duration, position: Math.min(audio.currentTime || 0, audio.duration), playbackRate: 1 }); } catch (e) { /* */ }
    try { ms.playbackState = audio.paused ? 'paused' : 'playing'; } catch (e) { /* */ }
  }
  /** (0.99.103) la voiture joue (le lecteur natif) : ce lecteur-ci se tait */
  function pausePage() { if (audio && !audio.paused) audio.pause(); }
  function jouer(id, i = 0) {
    const l = listes.find(x => x.id === id), ts = titresDe(l); if (!ts.length) return;
    // la musique du labo s'arrête : une seule à la fois ; (0.99.103) celle de la voiture aussi (le lecteur natif)
    try { const M = lecteur(); if (M && M.pause) M.pause(); } catch (e) { /* */ }
    try { quandJoue(); } catch (e) { /* */ }
    jeu = { liste: id, i: Math.max(0, Math.min(ts.length - 1, i)) };
    if (!audio) { audio = new W.Audio(); audio.preload = 'auto'; audio.addEventListener('ended', () => sauter(1)); for (const ev of ['play', 'pause']) { audio.addEventListener(ev, peindreLecteur); audio.addEventListener(ev, majEtat); } audio.addEventListener('loadedmetadata', majEtat); audio.addEventListener('timeupdate', fondre); }
    const t = ts[jeu.i]; audio.src = convertir(fichierDe(t)); const pr = audio.play(); if (pr && pr.catch) pr.catch(() => {});
    majSession(t); peindreLecteur();
  }
  // ∿ (0.99.96) le fondu de 12 s (src/lot/fondu.js) : à la fin d'un titre, le suivant monte pendant que lui s'efface (la liste boucle : toujours un suivant)
  function fondre() {
    if (!fondu || !audio || fondu.enCours()) return; const D0 = +duree() || 0, dur = audio.duration; if (D0 <= 0 || !isFinite(dur) || dur < 20) return;
    const reste = dur - audio.currentTime; if (reste > Math.min(D0, dur / 3) || reste < 1.2) return;
    const cle = jeu.liste + ':' + jeu.i; if (fonduVu === cle) return; fonduVu = cle;
    fondu.enchainer({ el: audio, D: reste, avancer: () => sauter(1) }).catch(() => {});
  }
  function sauter(d) { const l = listes.find(x => x.id === jeu.liste), ts = titresDe(l); if (!ts.length) return; const i = (jeu.i + d + ts.length) % ts.length; jouer(jeu.liste, i); }   // la liste boucle

  function peindreLecteur() {
    if (!hote) return; const z = hote.querySelector('[data-hl-lecteur]'); if (!z) return;
    const l = listes.find(x => x.id === jeu.liste), t = titresDe(l)[jeu.i];
    z.hidden = !t; if (!t) return;
    z.innerHTML = '<span><b>' + esc(t.titre) + '</b><small>' + esc([t.artistes, l && l.nom].filter(Boolean).join(' · ')) + '</small></span>'
      + '<button type="button" data-hl="avant" aria-label="précédent">⇤</button><button type="button" data-hl="jouer" aria-label="jouer ou pause">' + (audio && !audio.paused ? '⏸' : '▶') + '</button><button type="button" data-hl="apres" aria-label="suivant">⇥</button>';
  }
  function peindre() {
    if (!hote) return;
    const nb = Object.keys(titres).length, $ = (s) => hote.querySelector(s);
    const etat = $('[data-hl-etat]'); if (etat) etat.textContent = enCours ? '⇩ ' + (enCours.titre || 'un titre') + ' · encore ' + file.length : (erreurs ? '◌ ' + erreurs + ' titre' + (erreurs > 1 ? 's' : '') + ' pas gardé' + (erreurs > 1 ? 's' : '') + ' (' + (raison || 'il faut le réseau et le compte') + ')' : nb + ' titre' + (nb > 1 ? 's' : '') + ' sur le téléphone');
    const c = $('[data-hl-listes]'); if (!c) return;
    c.innerHTML = listes.length ? listes.map(l => { const ts = titresDe(l), n = l.cles.length;
      return '<section class="px-hl-l"><div class="px-hl-t"><button type="button" class="px-hl-nom" data-hl-ouvrir="' + esc(l.id) + '"><b>' + esc(l.nom) + '</b><small>' + ts.length + ' / ' + n + ' gardés</small></button>'
        + '<button type="button" data-hl-jouer="' + esc(l.id) + '" aria-label="tout jouer"' + (ts.length ? '' : ' disabled') + '>▶</button><button type="button" data-hl-oublier="' + esc(l.id) + '" aria-label="retirer du téléphone">✕</button></div>'
        + (ouverte === l.id ? '<div class="px-hl-titres">' + ts.map((t, i) => '<button type="button" data-hl-titre="' + esc(l.id) + '" data-i="' + i + '"><b>' + esc(t.titre || 'titre') + '</b><small>' + esc(t.artistes || '') + '</small></button>').join('') + '</div>' : '') + '</section>'; }).join('')
      : '<p class="px-sous">rien encore : dans Musique, lance une playlist ou un album, puis reviens ici et touche « ⇩ garder ce qui joue ».</p>';
    peindreLecteur();
  }
  function mount(h) {
    hote = h;
    h.innerHTML = '<div class="px-page px-hl"><p class="px-grave">⇩ hors ligne</p><p class="px-sous" data-hl-etat></p>'
      + '<button type="button" class="px-gros" data-hl="garder"><b>⇩ garder ce qui joue</b><small>la playlist ou l\'album lancé dans Musique, sur le téléphone : pour le labo sans réseau</small></button>'
      + '<p class="px-sous" data-hl-msg hidden></p><div class="px-hl-lecteur" data-hl-lecteur hidden></div>'
      + (reglerFondu ? '<label class="px-hl-fondu">∿ le fondu entre les sons <select data-hl-fondu>' + [0, 4, 8, 12, 20].map(s => '<option value="' + s + '"' + (s === (+duree() || 0) ? ' selected' : '') + '>' + (s ? s + ' s' : 'aucun') + '</option>').join('') + '</select></label>' : '')
      + '<div data-hl-listes></div></div>';
    const sf = h.querySelector('[data-hl-fondu]'); if (sf) sf.addEventListener('change', () => { reglerFondu(+sf.value || 0); vibrer('selection'); });
    h.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-hl],[data-hl-ouvrir],[data-hl-jouer],[data-hl-oublier],[data-hl-titre]'); if (!b) return;
      const k = b.getAttribute('data-hl');
      if (k === 'garder') { const r = await garderFile(); const m = h.querySelector('[data-hl-msg]'); if (m) { m.hidden = false; m.textContent = r.liste ? '⇩ « ' + r.liste.nom + ' » : ' + r.aGarder + ' titre' + (r.aGarder > 1 ? 's' : '') + ' à garder' + (r.ignores ? ' · ' + r.ignores + ' de YouTube ou Spotify ne se gardent pas' : '') : (r.ignores ? '◌ rien de gardable dans la file : seuls tes fichiers se gardent (pas YouTube ni Spotify)' : '◌ rien ne joue dans Musique : lance une playlist ou un album d\'abord'); } return; }
      if (k === 'jouer') { if (audio && audio.src) { if (audio.paused) audio.play().catch(() => {}); else audio.pause(); } return; }
      if (k === 'avant') { sauter(-1); return; } if (k === 'apres') { sauter(1); return; }
      if (b.hasAttribute('data-hl-ouvrir')) { const id = b.getAttribute('data-hl-ouvrir'); ouverte = ouverte === id ? null : id; peindre(); return; }
      if (b.hasAttribute('data-hl-jouer')) { jouer(b.getAttribute('data-hl-jouer'), 0); return; }
      if (b.hasAttribute('data-hl-titre')) { jouer(b.getAttribute('data-hl-titre'), +b.getAttribute('data-i') || 0); return; }
      if (b.hasAttribute('data-hl-oublier')) oublierListe(b.getAttribute('data-hl-oublier'));
    });
    pret.then(() => { if (hote === h) peindre(); });
    return { unmount() { hote = null; h.innerHTML = ''; } };   // le lecteur continue (l'<audio> est à l'app)
  }
  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps['hors-ligne'] = { manifest: { id: 'hors-ligne', name: 'Hors ligne', icon: '⇩' }, mount }; }
  return { mount, pret, lu: () => lu, local, garderFile, oublierListe, jouer, pausePage, enLecture: () => !!(audio && !audio.paused), listes: () => listes.map(l => ({ ...l })), titres: () => Object.fromEntries(Object.entries(titres).map(([c, t]) => [c, { ...t, fichier: fichierDe(t) }]).filter(([, t]) => t.fichier)), ranger, attente: () => file.length + (enCours ? 1 : 0),
    ploxion: { id: 'hors-ligne', nom: 'Hors ligne', icone: '⇩', interne: true, cat: 'son', description: 'Ta musique sur le téléphone : garde une playlist ou un album de Musique, écoute-les sans réseau' } };
}
