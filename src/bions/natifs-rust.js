// ⧉ LES PLOXIONS EN RUST DANS L'APP (0.99.105, 12.12.2026). RS-7 : « tout ce qu'on a fait sur le labo, tous les ploxions en Rust pur, il faut
// les faire sur l'application ». La même source que xb labo (xerboxion-rt/dist/ploxions-natifs), compilée en wasm par
// xerboxion-rt/dist/ploxions-web (egui sur un canvas) : public/natifs/ (index.html, ploxions_web.js, ploxions_web_bg.wasm). Aujourd'hui :
// ⧗ la machine à tsoins, le pinout de chaque carte (Raspberry Pi, Arduino, ESP, les modules, gpio), fractal-fractal, l'exemple ; ceux qui
// ont besoin de la machine (les caméras, Rosa, le SDR) viendront par le core.
// Une page plein écran posée par-dessus l'app (un iframe : le wasm garde sa mémoire à lui), fermée par ✕ ; `id` ouvre un ploxion précis.
//
// ⧗ LES TSOINS DU PC (12.12). La machine à tsoins de l'app lit les mêmes fichiers que celle du PC : le PC (xb ordion lien, le même lien que
// le bion : « ploxi-bion:http://<ip>:8755#<clé> ») les sert par le réseau local seulement, avec la clé du xion (GET /tsoins?tout=1, puis
// GET /tsoins/<chemin>?max=<octets> : au-delà, une ligne sur k). Ses tsoins et ceux des voisines qu'il a tirés arrivent dans la mémoire du
// wasm (deposer) à la place où la frise range ceux d'une autre machine (chaoxion/xion/tsoins/<machine>/) : une ligne par machine. Jamais
// les gestes tapés dans xb labo (*.tsoin.jsonl) : le PC ne les sert pas.
import { lienEnregistre } from './iphone-bion.js';

export function adresseNatifs(id = '') { return 'natifs/index.html' + (id ? '#' + encodeURIComponent(id) : ''); }

const propre = (s) => String(s || '').replace(/[^A-Za-z0-9._-]/g, '_') || 'pc';

/** un chemin du PC (tsoins/<n>, xion/<machine>/<n>, etat/<n>) → la place dans le dossier xerboxion du wasm ; null sinon */
export function ouRanger(chemin, machine) {
  const p = String(chemin || '').split('/');
  const sur = (x) => !!x && x !== '.' && x !== '..' && propre(x) === x;
  if (!p.every(sur)) return null;
  if (p[0] === 'tsoins' && p.length === 2) return `chaoxion/xion/tsoins/${propre(machine)}/${p[1]}`;
  if (p[0] === 'xion' && p.length === 3) return `chaoxion/xion/tsoins/${p[1]}/${p[2]}`;
  if (p[0] === 'etat' && p.length === 2) return chemin;
  return null;
}

/** tirer les tsoins du PC dans la machine à tsoins : les fichiers de l'état d'abord (petits), puis les plus récents, dans le budget */
export async function chargerTsoins({ requete, lien, deposer, budget = 24e6, parFichier = 3e6, surProgres = () => {} }) {
  if (!lien) throw new Error('scanne d\'abord le QR du PC (xb ordion iphone)');
  const h = { 'X-Xion-Cle': lien.cle };
  const r = await requete({ methode: 'GET', url: lien.url + '/tsoins?tout=1', entetes: h, delai: 5000, essais: 2 });
  if (r.status === 403) throw new Error('la clé du xion est refusée : rescanne le QR');
  if (r.status !== 200 || !r.json || !Array.isArray(r.json.tsoins)) throw new Error('le PC répond ' + r.status + ' (xb à jour ?)');
  const machine = propre(r.json.machine);
  const etat = (t) => (String(t.chemin).startsWith('etat/') ? 0 : 1);
  const liste = r.json.tsoins.slice().sort((a, b) => etat(a) - etat(b) || (a.age_s || 0) - (b.age_s || 0));
  let octets = 0, fichiers = 0, laisses = 0;
  for (const t of liste) {
    const dest = ouRanger(t.chemin, machine);
    if (!dest) continue;
    if (octets + Math.min(t.taille || 0, parFichier) > budget) { laisses++; continue; }
    let f = null;
    try { f = await requete({ methode: 'GET', url: `${lien.url}/tsoins/${t.chemin}?max=${parFichier}`, entetes: h, delai: 20000, essais: 1 }); } catch (e) { f = null; }
    if (!f || f.status !== 200 || typeof f.texte !== 'string') continue;
    if (deposer(dest, f.texte)) { octets += f.texte.length; fichiers++; }
    surProgres({ fichiers, octets, de: liste.length });
  }
  return { machine, fichiers, octets, laisses };
}

/** la requête : la native sur l'iPhone (URLSession : ni CORS, ni contenu mixte vers http://<ip>), fetch ailleurs */
async function requeteParDefaut(W) {
  const { creerReseauLocal } = await import('../xerbot/reseau.js');
  const r = creerReseauLocal({ W });
  return (o) => r.requete(o);
}

/** attendre que la page des natifs ait chargé son wasm (window.natifs = { deposer, vider }) */
export function attendreNatifs(iframe, { W = globalThis.window, delai = 20000 } = {}) {
  return new Promise((ok, non) => {
    const debut = Date.now();
    const tic = () => {
      const n = iframe.contentWindow && iframe.contentWindow.natifs;
      if (n && typeof n.deposer === 'function') return ok(n);
      if (Date.now() - debut > delai) return non(new Error('le wasm ne s\'est pas chargé'));
      W.setTimeout(tic, 100);
    };
    tic();
  });
}

export function ouvrirNatifs({ W = globalThis.window, id = '', tsoins = false, requete = null } = {}) {
  const D = W.document;
  const p = D.createElement('div');
  p.className = 'px-natifs';
  p.style.cssText = 'position:fixed;inset:0;z-index:2147483100;background:#07050c;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top)';   // au-dessus de xb (.px-xerminal, 2147483000)
  const lien = lienEnregistre(W);
  const bouton = 'background:none;border:1px solid #6a4fa0;border-radius:8px;color:inherit;font:13px system-ui;padding:4px 10px';
  p.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;color:#e8e0f0;font:15px system-ui;padding:8px 14px"><b>⧉ les ploxions en Rust</b><span style="display:flex;gap:8px;align-items:center">${lien ? `<button type="button" data-tsoins style="${bouton}">⧗ tsoins du PC</button>` : ''}<button type="button" data-fermer style="background:none;border:0;color:inherit;font-size:22px">✕</button></span></div><div data-etat style="color:#b8a8d0;font:12px ui-monospace,monospace;padding:0 14px 6px;display:none"></div>`;
  const f = D.createElement('iframe');
  f.src = adresseNatifs(id);
  f.title = 'les ploxions en Rust';
  f.style.cssText = 'flex:1;border:0;width:100%;background:#07050c';
  p.appendChild(f);
  D.body.appendChild(p);
  const etat = p.querySelector('[data-etat]');
  const dire = (t) => { etat.style.display = t ? 'block' : 'none'; etat.textContent = t; };
  let enCours = null;
  const charger = () => {
    if (enCours) return enCours;
    dire('◌ je demande ses tsoins au PC…');
    enCours = (async () => {
      try {
        const n = await attendreNatifs(f, { W });
        const req = requete || await requeteParDefaut(W);
        const r = await chargerTsoins({ requete: req, lien: lienEnregistre(W), deposer: (c, t) => n.deposer(c, t), surProgres: (x) => dire(`◌ ${x.fichiers} fichiers reçus (${Math.round(x.octets / 1e5) / 10} Mo)`) });
        dire(`● ${r.fichiers} fichiers de ${r.machine} (${Math.round(r.octets / 1e5) / 10} Mo)${r.laisses ? ` · ${r.laisses} plus anciens laissés sur le PC` : ''}`);
        return r;
      } catch (e) { dire('✗ ' + String((e && e.message) || e)); return null; } finally { enCours = null; }
    })();
    return enCours;
  };
  const bt = p.querySelector('[data-tsoins]');
  if (bt) bt.onclick = () => { charger(); };
  const fermer = () => p.remove();
  p.querySelector('[data-fermer]').onclick = fermer;
  const pret = tsoins && lien ? charger() : Promise.resolve(null);
  return { fermer, charger, pret, iframe: f };
}
