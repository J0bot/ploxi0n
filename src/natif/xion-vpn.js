// @bion xion-vpn — le VPN du xion dans ploxi0n : la clé, l'adresse (tirée de la clé), le hub (lu dans tes appareils), les deux modes, l'état, ce que le xion ouvre | api: adresseDe, hubDe, appareilsDuXion, creerXion, octets
// ⌁ (0.99.105, la mission de RS-1 du 08.12 ; RS-7 : « la dernière application que j'ai installée, ça sera pour toujours ploxi0n » ; « tout le réseau xion,
// les imprimantes, xb, les xerbots : pouvoir utiliser ça sur ploxi0n »). Le tunnel est natif (PloxiTunnel, l'extension PloxionTunnel : WireGuard
// en Rust) ; (0.99.106, « et pour Android ? ») le même sur Android : le même cœur Rust par JNI, un VpnService (TunnelXion.java), le même plugin
// PloxiTunnel (les mêmes méthodes, les mêmes réponses) ; ce bion le pilote, sans savoir lequel des deux est là :
//   - la CLÉ : née dans l'app (x25519, le trousseau), la publique annoncée au labo avec le battement de l'appareil xb (infos.vpn_cle, comme xb) :
//     le hub ajoute tout appareil du compte qui a une vpn_cle, en 30 s au plus ;
//   - l'ADRESSE : tirée de la clé, comme xb : h = sha256(clé publique en base64), 10.77.(1 + h[0] % 254).(1 + h[1] % 254) ;
//   - le HUB : l'appareil du compte dont infos.vpn_hub_cle et infos.vpn_hub_point sont posés (GET /mes-appareils) ; rien d'écrit en dur ;
//   - deux MODES : le xion seul (10.77.0.0/16), ou « tout » (internet par le boxion) ; « tout » seulement si le hub a répondu en xion seul
//     (sinon on reste au xion seul) ; l'extension revient d'elle-même au xion seul si le hub se tait ;
//   - CE QUE LE XION OUVRE : chaque appareil du compte qui a une vpn_cle a son adresse fixe dans le tunnel, où qu'il soit.
// Le boxion local : « reglages/xion-vpn » { publique, adresse, mode, hub, appareils }.
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const RESEAU = '10.77.0.0/16';

/** l'adresse d'un appareil dans le xion, tirée de sa clé publique (base64) : la règle de xb */
export async function adresseDe(cle, subtle = globalThis.crypto && globalThis.crypto.subtle) {
  if (!cle || !subtle) return null;
  const h = new Uint8Array(await subtle.digest('SHA-256', new TextEncoder().encode(String(cle))));
  return '10.77.' + (1 + h[0] % 254) + '.' + (1 + h[1] % 254);
}
/** le hub du xion : l'appareil dont vpn_hub_cle et vpn_hub_point sont posés */
export function hubDe(appareils) {
  for (const a of Array.isArray(appareils) ? appareils : []) {
    const i = (a && a.infos) || {};
    if (typeof i.vpn_hub_cle === 'string' && typeof i.vpn_hub_point === 'string' && i.vpn_hub_cle.length >= 40 && /^[a-z0-9.-]+:\d{1,5}$/i.test(i.vpn_hub_point)) return { cle: i.vpn_hub_cle, point: i.vpn_hub_point, nom: a.alias || a.nom || a.id };
  }
  return null;
}
/** les appareils du compte qui sont dans le xion (une vpn_cle) et leur adresse fixe */
export async function appareilsDuXion(appareils, subtle) {
  const out = [];
  for (const a of Array.isArray(appareils) ? appareils : []) {
    const i = (a && a.infos) || {};
    if (typeof i.vpn_cle !== 'string' || !i.vpn_cle) continue;
    out.push({ id: a.id, nom: a.alias || a.nom || a.id, adresse: await adresseDe(i.vpn_cle, subtle), vivant: !!a.vivant, os: a.os || '', hub: !!i.vpn_hub_cle });
  }
  return out.sort((x, y) => (y.hub - x.hub) || (y.vivant - x.vivant) || String(x.nom).localeCompare(String(y.nom)));
}
/** des octets lisibles : 0 o, 12 ko, 3,4 Mo */
export function octets(n) { n = +n || 0; if (n < 1024) return n + ' o'; if (n < 1048576) return Math.round(n / 1024) + ' ko'; return (n / 1048576).toFixed(1).replace('.', ',') + ' Mo'; }

const STATUTS = { connecte: ['● dans le xion', 'ok'], connexion: ['◌ connexion…', 'mi'], reprise: ['◌ reprise…', 'mi'], deconnexion: ['◌ déconnexion…', 'mi'], eteint: ['○ éteint', ''], absent: ['○ pas encore posé', ''], inconnu: ['?', ''] };

/**
 * plugin : PloxiTunnel (cle, allumer, eteindre, etat) ou null (hors de l'app : le web) ; requete(methode, chemin) → { status, data } (le labo, avec ton compte) ;
 * agent : l'agent xb (etat() → { actif, appaire }) — c'est lui qui annonce la clé ; ouvrir(id) ; boxion ; vibrer ; attendre(ms)
 */
export function creerXion({ W = globalThis.window, plugin = null, requete = null, agent = null, ouvrir = () => {}, boxion = null, vibrer = () => {}, subtle = null, attendre = (ms) => new Promise(r => setTimeout(r, ms)) } = {}) {
  const S = subtle || (W && W.crypto && W.crypto.subtle) || (globalThis.crypto && globalThis.crypto.subtle);
  let reg = { publique: null, adresse: null, mode: 'xion', hub: null, appareils: [] }, dernier = { statut: plugin ? 'absent' : 'indisponible' };
  const pret = (async () => { if (!boxion) return; try { reg = { ...reg, ...((await boxion.get('reglages', 'xion-vpn')) || {}) }; } catch (e) { /* */ } })();
  const garder = () => { if (boxion) boxion.put('reglages', 'xion-vpn', reg).catch(() => {}); };

  /** la clé (née une fois) et l'adresse qui en découle */
  async function preparer() {
    await pret;
    if (!plugin) throw new Error('le tunnel du xion est dans l\'app ploxi0n (iPhone, Android)');
    const r = await plugin.cle(); if (!r || !r.publique) throw new Error('la clé du xion n\'a pas pu naître');
    if (r.publique !== reg.publique) { reg.publique = r.publique; reg.adresse = await adresseDe(r.publique, S); garder(); }
    return { publique: reg.publique, adresse: reg.adresse };
  }
  /** le hub et les appareils du xion, lus dans tes appareils (gardés pour quand le labo ne répond pas) */
  async function lireHub() {
    await pret;
    if (requete) {
      try {
        const r = await requete('GET', '/mes-appareils');
        const l = r && r.data && Array.isArray(r.data.appareils) ? r.data.appareils : null;
        if (l) { reg.hub = hubDe(l) || reg.hub; reg.appareils = await appareilsDuXion(l, S); garder(); }
      } catch (e) { /* le dernier connu */ }
    }
    return reg.hub;
  }
  async function lireEtat() {
    if (!plugin) return (dernier = { statut: 'indisponible' });
    try { dernier = (await plugin.etat()) || { statut: 'inconnu' }; } catch (e) { dernier = { statut: 'inconnu', erreur: String((e && e.message) || e) }; }
    return dernier;
  }
  /** allumer : le xion seul d'abord ; « tout » seulement si le hub a répondu (une poignée de main) ; → { mode, raison? } */
  async function allumer(mode = reg.mode) {
    const { adresse } = await preparer();
    const hub = await lireHub(); if (!hub) throw new Error('le hub du xion est introuvable dans tes appareils (connecte-toi au labo une fois)');
    reg.mode = mode === 'tout' ? 'tout' : 'xion'; garder();
    const poser = (m) => plugin.allumer({ hub: hub.point, hubCle: hub.cle, adresse, mode: m });
    if (reg.mode === 'xion') { await poser('xion'); vibrer('succes'); return { mode: 'xion' }; }
    const e0 = await lireEtat();
    if (!(e0.statut === 'connecte' && e0.mode === 'xion' && +e0.poignee >= 0)) await poser('xion');
    for (let i = 0; i < 10; i++) {   // le hub répond-il ? (une poignée de main, 10 s au plus)
      const e = await lireEtat(); if (e.statut === 'connecte' && +e.poignee >= 0) { await poser('tout'); vibrer('succes'); return { mode: 'tout' }; }
      await attendre(1000);
    }
    vibrer('erreur');
    return { mode: 'xion', raison: 'le hub ne répond pas : tu restes au xion seul (internet ne passe pas par le boxion)' };
  }
  async function eteindre() { if (plugin) await plugin.eteindre(); vibrer('selection'); return lireEtat(); }
  /** pour le battement de l'appareil xb : la clé publique (le hub t'ajoute), l'adresse, l'état */
  function infos() { return reg.publique ? { vpn_cle: reg.publique, vpn_adresse: reg.adresse || '', vpn_etat: dernier.statut || '' } : {}; }

  // ---- la page : ⌁ xion ----
  function mount(h) {
    let vivant = true, msg = '', occupe = false;
    h.innerHTML = '<div class="px-page px-xvpn"><p class="px-grave">⌁ xion</p><div data-xvpn></div></div>';
    const z = h.querySelector('[data-xvpn]');
    function peindre() {
      if (!vivant) return;
      const e = dernier, s = STATUTS[e.statut] || [e.statut === 'indisponible' ? '○ dans l\'app ploxi0n seulement' : String(e.statut || '?'), ''], on = e.statut === 'connecte' || e.statut === 'connexion' || e.statut === 'reprise';
      const ag = agent && agent.etat ? agent.etat() : null, annonce = !!(ag && ag.actif && reg.publique);
      const mode = e.statut === 'connecte' && e.mode ? e.mode : reg.mode;
      z.innerHTML = '<div class="px-xvpn-etat px-xvpn-' + s[1] + '"><b>' + esc(s[0]) + '</b>' + (reg.adresse ? '<span>' + esc(reg.adresse) + '</span>' : '') + '</div>'
        + (e.statut === 'connecte' ? '<p class="px-xvpn-trafic">↓ ' + octets(e.recu) + ' · ↑ ' + octets(e.envoye) + (+e.poignee >= 0 ? ' · le hub a répondu il y a ' + Math.round(+e.poignee) + ' s' : ' · ◌ en attente du hub') + '</p>' : '')
        + (e.replie ? '<p class="px-sous">◌ le hub ne répondait plus : revenu au xion seul (internet par ton réseau)</p>' : '')
        + '<div class="px-puces px-xvpn-modes"><button type="button" class="px-puce' + (mode === 'xion' ? ' on' : '') + '" data-xvpn-mode="xion">le xion seul</button><button type="button" class="px-puce' + (mode === 'tout' ? ' on' : '') + '" data-xvpn-mode="tout">tout (internet par le boxion)</button></div>'
        + (on ? '<button type="button" class="px-gros" data-xvpn="eteindre"' + (occupe ? ' disabled' : '') + '><b>■ éteindre</b><small>le téléphone sort du xion</small></button>'
          : '<button type="button" class="px-gros" data-xvpn="allumer"' + (occupe || !plugin ? ' disabled' : '') + '><b>⌁ entrer dans le xion</b><small>' + (mode === 'tout' ? 'tout ton trafic par le boxion' : 'tes appareils, où qu\'ils soient') + '</small></button>')
        + (msg ? '<p class="px-sous" data-xvpn-msg>' + esc(msg) + '</p>' : '')
        + '<h3 class="px-xvpn-h">ta clé</h3><p class="px-xvpn-cle">' + (reg.publique ? esc(reg.publique.slice(0, 12)) + '…' : 'pas encore née') + (annonce ? ' · annoncée au labo' : '') + '</p>'
        + (!annonce ? '<button type="button" data-xvpn-va="appareil-xb">▸ annoncer ta clé : allume l\'appareil xb (une fois)</button>' : '')
        + (reg.hub ? '<p class="px-sous">le hub : ' + esc(reg.hub.nom) + ' · ' + esc(reg.hub.point) + '</p>' : '')
        + '<h3 class="px-xvpn-h">ce que le xion ouvre</h3>'
        + (reg.appareils.length ? '<div class="px-xvpn-apps">' + reg.appareils.map(a => '<button type="button" class="px-xvpn-app' + (a.vivant ? ' on' : '') + '" data-xvpn-copier="' + esc(a.adresse) + '"><i></i><b>' + esc(a.nom) + (a.hub ? ' · le hub' : '') + '</b><small>' + esc(a.adresse || '') + '</small></button>').join('') + '</div>'
          : '<p class="px-sous">aucun appareil dans le xion pour l\'instant (sur un Pi : xb xion vpn)</p>');
    }
    h.addEventListener('click', async (ev) => {
      const b = ev.target.closest('[data-xvpn],[data-xvpn-mode],[data-xvpn-va],[data-xvpn-copier]'); if (!b || occupe) return;
      if (b.hasAttribute('data-xvpn-va')) { ouvrir(b.getAttribute('data-xvpn-va')); return; }
      if (b.hasAttribute('data-xvpn-copier')) { try { await W.navigator.clipboard.writeText(b.getAttribute('data-xvpn-copier')); msg = '⧉ ' + b.getAttribute('data-xvpn-copier') + ' copiée'; } catch (e) { msg = b.getAttribute('data-xvpn-copier'); } peindre(); return; }
      occupe = true; msg = ''; peindre();
      try {
        if (b.hasAttribute('data-xvpn-mode')) {
          const m = b.getAttribute('data-xvpn-mode'); reg.mode = m; garder();
          if (dernier.statut === 'connecte') { const r = await allumer(m); msg = r.raison || ''; }
        } else if (b.getAttribute('data-xvpn') === 'allumer') { const r = await allumer(); msg = r.raison || ''; }
        else if (b.getAttribute('data-xvpn') === 'eteindre') await eteindre();
      } catch (e) { msg = '◌ ' + String((e && e.message) || e).slice(0, 160); vibrer('erreur'); }
      occupe = false; await lireEtat(); peindre();
    });
    pret.then(async () => { if (plugin) { try { await preparer(); } catch (e) { /* le bouton le redira */ } } await lireEtat(); peindre(); lireHub().then(peindre); });
    const t = W.setInterval(() => { if (vivant && !W.document.hidden) lireEtat().then(peindre); }, 2000);
    return { unmount() { vivant = false; W.clearInterval(t); h.innerHTML = ''; } };
  }
  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps.xion = { manifest: { id: 'xion', name: 'xion', icon: '⌁' }, mount }; }

  return { pret, preparer, lireHub, lireEtat, allumer, eteindre, infos, mount, reglage: () => ({ ...reg }), statut: () => dernier.statut,
    ploxion: { id: 'xion', nom: 'xion', icone: '⌁', interne: true, cat: 'reseau', description: 'Le VPN du xion : ton iPhone dans le réseau de tes appareils (10.77.x.y), où que tu sois ; ou tout ton trafic par le boxion' } };
}
