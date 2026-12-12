// ◈ L'IPHONE DEVIENT UN BION (0.99.105, 12.12.2026). RS-7 : « l'application iPhone : inclure le bion » ; « au lieu d'un cube, on peut très
// bien utiliser le téléphone : il a un gyroscope, une caméra, il a tout ». Le téléphone parle comme le firmware d'un bion : son orientation
// ({"nom", "imu": [roulis, tangage, lacet] en degrés, "gyro": [gx, gy, gz] en degrés par seconde}), 20 fois par seconde, vers l'ordion de
// ton PC (xb ordion lien, POST /bion avec la clé du xion), qui la renvoie sur le port des gyroscopes (8733) de tout le réseau local :
// xb labo, xbxr, xb cube et Rosa le voient comme bion-1. Le lien vient d'un QR affiché par le PC : xb ordion iphone
// (« ploxi-bion:http://<ip>:8755#<clé> »). Rien ne passe par Internet : seulement ton réseau local.
// Le capteur : CoreMotion natif (PloxiApple, l'événement « mouvement » : roll, pitch, yaw en radians, rx, ry, rz en rad/s) ; le web
// (deviceorientation) quand le natif n'est pas là.

const CLE = 'ploxi.bion.lien';
const HZ = 20;
const deg = (r) => Math.round((Number(r) || 0) * 1800 / Math.PI) / 10;
const dixieme = (x) => Math.round((Number(x) || 0) * 10) / 10;

/** « ploxi-bion:http://ip:port#clé » → { url, cle } ; null si ce n'est pas un lien de bion */
export function lireLien(texte) {
  const m = /^ploxi-bion:(https?:\/\/[^#\s]+)#(\S+)$/.exec(String(texte || '').trim());
  return m ? { url: m[1].replace(/\/+$/, ''), cle: m[2] } : null;
}

/** le paquet d'un bion, depuis l'attitude native (radians) */
export function paquetNatif(m, nom = 'xion-1') {
  return { nom, sorte: 'iphone', imu: [deg(m.roll), deg(m.pitch), deg(m.yaw)], gyro: [deg(m.rx), deg(m.ry), deg(m.rz)] };
}

/** le paquet d'un bion, depuis le web (deviceorientation en degrés : gamma = roulis, beta = tangage, alpha = lacet) */
export function paquetWeb(o, r = {}, nom = 'xion-1') {
  return { nom, sorte: 'iphone', imu: [dixieme(o.gamma), dixieme(o.beta), dixieme(o.alpha)], gyro: [dixieme(r.beta), dixieme(r.gamma), dixieme(r.alpha)] };
}

export function lienEnregistre(W = globalThis.window) {
  try { return lireLien(W.localStorage.getItem(CLE)); } catch (e) { return null; }
}

/** le bion : relier, envoyer, arrêter ; `etat()` pour l'écran */
export function creerBion({ W = globalThis.window, plugin = null, requete = null, nom = 'xion-1' } = {}) {
  let lien = lienEnregistre(W), dernier = null, enVol = false, minuteur = 0, ecoute = null, web = null, envoyes = 0, erreur = '', actif = false;

  async function poster() {
    if (!actif || !lien || !dernier || enVol) return;
    enVol = true;
    try {
      // sur l'iPhone : la requête native de Xerbot (URLSession : ni CORS, ni contenu mixte) ; ailleurs : fetch
      const r = requete ? await requete({ methode: 'POST', url: lien.url + '/bion', entetes: { 'X-Xion-Cle': lien.cle }, corps: dernier, delai: 1500, essais: 1 })
        : await W.fetch(lien.url + '/bion', { method: 'POST', headers: { 'X-Xion-Cle': lien.cle, 'Content-Type': 'application/json' }, body: JSON.stringify(dernier) });
      const st = r.status;
      if (st === 204 || (st >= 200 && st < 300)) { envoyes++; erreur = ''; } else erreur = st === 403 ? 'la clé du xion est refusée : rescanne le QR' : 'le PC répond ' + st;
    } catch (e) { erreur = 'le PC ne répond pas (même réseau ? xb gardien sur le PC)'; }
    enVol = false;
  }

  async function demarrer() {
    if (actif) return true;
    if (!lien) { erreur = 'scanne d\'abord le QR du PC (xb ordion iphone)'; return false; }
    actif = true; envoyes = 0; erreur = '';
    let natif = false;
    try {
      const P = plugin;
      if (P && P.addListener && P.mouvementDebut) {
        ecoute = await P.addListener('mouvement', (m) => { dernier = paquetNatif(m, nom); });
        await P.mouvementDebut({ hz: 30 });
        natif = true;
      }
    } catch (e) { natif = false; }
    if (!natif) {
      // le web : la permission d'iOS se demande pendant le toucher (l'appelant est un clic)
      try { const DOE = W.DeviceOrientationEvent; if (DOE && typeof DOE.requestPermission === 'function') await DOE.requestPermission(); } catch (e) { /* */ }
      let rot = {};
      const surMotion = (e) => { rot = e.rotationRate || {}; };
      const surOrient = (e) => { dernier = paquetWeb(e, rot, nom); };
      W.addEventListener('devicemotion', surMotion); W.addEventListener('deviceorientation', surOrient);
      web = () => { W.removeEventListener('devicemotion', surMotion); W.removeEventListener('deviceorientation', surOrient); };
    }
    minuteur = W.setInterval(poster, Math.round(1000 / HZ));
    return true;
  }

  async function arreter() {
    actif = false;
    W.clearInterval(minuteur); minuteur = 0;
    // le capteur natif reste à ceux qui l'écoutent aussi (le thème vivant) : on retire seulement notre écoute
    try { if (ecoute) await ecoute.remove(); } catch (e) { /* */ } ecoute = null;
    if (web) { web(); web = null; }
  }

  function relier(texte) {
    const l = lireLien(texte);
    if (!l) return false;
    lien = l;
    try { W.localStorage.setItem(CLE, String(texte).trim()); } catch (e) { /* */ }
    return true;
  }

  return { demarrer, arreter, relier, etat: () => ({ actif, relie: !!lien, pc: lien ? lien.url : null, envoyes, erreur, dernier }) };
}

let instance = null;   // un seul bion par app : l'onglet de Xerbot et la page partagent le même envoi

/** l'interface du bion dans un conteneur (l'onglet ◈ cet iPhone de Xerbot, ou la page) ; rend { fermer } (le bion continue d'envoyer) */
export function monterBion(hote, { W = globalThis.window, plugin = null, requete = null } = {}) {
  if (!instance) instance = creerBion({ W, plugin, requete });
  const bion = instance;
  const bouton = (k, t, fond) => `<button type="button" data-b="${k}" style="padding:10px 14px;border-radius:10px;border:1px solid #6a4fa0;background:${fond};color:inherit">${t}</button>`;
  hote.innerHTML = `<p style="opacity:.7;font-size:13px;margin:0 0 8px">Ton iPhone devient un bion : son orientation part 20 fois par seconde vers ton PC, par ton réseau local seulement ; xb labo, xbxr et Rosa le voient comme un cube. Sur le PC : <code>xb ordion iphone</code>, puis scanne son QR.</p>
    <div data-b="etat" style="margin:10px 0;font-family:ui-monospace,monospace;white-space:pre-line"></div>
    <video data-b="video" style="display:none;width:100%;border-radius:8px" playsinline muted></video>
    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">${bouton('scanner', '▣ scanner le QR du PC', '#140f22')}${bouton('envoyer', '◈ envoyer', '#24163d')}${bouton('arreter', '■ arrêter', '#140f22')}${bouton('tsoins', '⧗ la machine à tsoins', '#140f22')}${bouton('engine', '⧗ le tsoin engine', '#140f22')}</div>`;
  const q = (k) => hote.querySelector(`[data-b="${k}"]`);
  let scan = null;
  const peindre = () => {
    const e = bion.etat(), d = e.dernier;
    q('etat').textContent = `${e.relie ? '● relié à ' + e.pc : '○ pas encore relié'}\n${e.actif ? '◈ envoie (' + e.envoyes + ')' : '◌ à l\'arrêt'}${e.erreur ? '\n✗ ' + e.erreur : ''}${d ? `\nroulis ${d.imu[0]}° · tangage ${d.imu[1]}° · lacet ${d.imu[2]}°` : ''}`;
  };
  const tic = W.setInterval(peindre, 250); peindre();
  q('envoyer').onclick = () => { bion.demarrer().then(peindre); };
  q('arreter').onclick = () => { bion.arreter().then(peindre); };
  // (12.12) ⧗ la machine à tsoins de l'app, avec les tsoins de ce PC (le même lien) : xb labo dans la poche
  q('tsoins').onclick = () => { import('./natifs-rust.js').then((m) => m.ouvrirNatifs({ W, id: 'machine-a-tsoins', tsoins: true, requete })); };
  q('engine').onclick = () => { import('./natifs-rust.js').then((m) => m.ouvrirNatifs({ W, id: 'tsoin-engine', tsoins: true, requete })); };   // ton Qwen, par le même lien
  q('scanner').onclick = async () => {
    const video = q('video'); video.style.display = 'block';
    try {
      const { scannerQr } = await import('../natif/scanner-qr.js');
      scan = scannerQr({ W, video, accepter: (v) => !!lireLien(v), surCode: (v) => { bion.relier(v); video.style.display = 'none'; peindre(); }, surErreur: (e) => { video.style.display = 'none'; q('etat').textContent = '✗ ' + String((e && e.message) || e); } });
    } catch (e) { video.style.display = 'none'; }
  };
  return { fermer: () => { W.clearInterval(tic); if (scan) scan.arreter(); } };
}

/** la page plein écran (l'action « bion » du routeur) : la même interface, fermée par ✕ */
export async function ouvrirBion({ W = globalThis.window } = {}) {
  const D = W.document;
  let plugin = null;
  try { const m = await import('../natif/plugins-app.js'); if (m.ploxiIci && m.ploxiIci('PloxiApple')) plugin = m.PloxiApple; } catch (e) { /* le web */ }
  const p = D.createElement('div');
  p.className = 'px-bion';
  p.style.cssText = 'position:fixed;inset:0;z-index:2147483100;background:#07050c;color:#e8e0f0;font:15px/1.5 system-ui;padding:calc(env(safe-area-inset-top) + 18px) 18px 18px;overflow:auto';
  p.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center"><b>◈ l\'iPhone devient un bion</b><button type="button" data-fermer style="background:none;border:0;color:inherit;font-size:22px">✕</button></div><div data-corps></div>';
  D.body.appendChild(p);
  const m = monterBion(p.querySelector('[data-corps]'), { W, plugin });
  const fermer = () => { m.fermer(); p.remove(); };
  p.querySelector('[data-fermer]').onclick = fermer;
  return { fermer };
}
