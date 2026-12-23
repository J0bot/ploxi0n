// @bion servir — servir ce téléphone à tes autres appareils : l'allumer, inviter (un QR, ou un code pour un navigateur), où il se joint | api: creerServir, liensDe, pagesDe
// ⬡ (2.0.5, RS-7 22.12 : « avec ploxi0n, on a déjà un labo local qu'on peut serve ; si on se co avec le vpn on peut avoir une adresse ipv6, ou juste un
// dns qui pointe vers notre boxion portable »). Le natif porte les octets (PloxiReseau) ; src/boxion-local/serveur.js décide de tout.
//   éteint de base ; allumé par ton geste, il se rallume quand l'app revient à l'écran (iOS endort l'app en arrière-plan : il ne répond qu'à l'écran) ;
//   LES ADRESSES : le xion (10.77.x.y : la même partout, 5G comprise), le Wi-Fi, ton partage de connexion, une IPv6 ; et ton nom de domaine si tu en
//   as fait pointer un sur l'une d'elles (⚙ › Boxions › « ton nom ») ;
//   DEUX INVITATIONS : un autre ploxi0n scanne le QR (il contient sa clé à lui) ; un navigateur ouvre l'adresse et tape le code à 6 chiffres.
import { creerServeur } from '../boxion-local/serveur.js';
import { qrSvg } from '../bions/qr.js';

export const PORT = 8730;   // le port du cœur local d'un boxion (la spec publique : http://xerboxion.localhost:8730)
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ORDRE = ['xion', 'wifi', 'reseau', 'partage', 'vpn', 'ipv6', 'mobile'], NOMS = { xion: 'par le xion, où que tu sois', wifi: 'sur ton Wi-Fi', reseau: 'sur ton réseau', partage: 'ton partage de connexion', vpn: 'par un autre VPN', ipv6: 'en IPv6', mobile: 'par la 4G/5G' };

/** les adresses où le joindre, la meilleure d'abord ; une IPv6 publique ou l'adresse d'un opérateur : pas proposée (en http, tout le monde pourrait lire) */
export function liensDe(etat, nom = '') {
  const p = (etat && etat.port) || PORT, out = [];
  for (const a of (etat && etat.adresses) || []) { const v6 = a.ip.includes(':'); if (a.sorte === 'mobile' || (v6 && !/^f[cd]/i.test(a.ip))) continue; out.push({ sorte: a.sorte, url: 'http://' + (v6 ? '[' + a.ip + ']' : a.ip) + ':' + p, dit: NOMS[a.sorte] || '' }); }
  out.sort((x, y) => ORDRE.indexOf(x.sorte) - ORDRE.indexOf(y.sorte)); if (nom) out.unshift({ sorte: 'nom', url: 'http://' + nom + ':' + p, dit: 'ton nom' }); return out;
}

const TYPES = { html: 'text/html; charset=utf-8', tflite: 'application/octet-stream', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', wasm: 'application/wasm', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', ico: 'image/x-icon', ttf: 'font/ttf', woff2: 'font/woff2', glb: 'model/gltf-binary', txt: 'text/plain; charset=utf-8', mp3: 'audio/mpeg' };
const PAGES = /^\/(index\.html|(assets|epsylaeu|oeil|ploxions|bions|vendor|icons|marketplace|fonts|coeur|natifs|navigateur)\/[A-Za-z0-9_./-]+)$/;
/** les fichiers de l'app, et rien d'autre : jamais tes données (elles demandent une clé), jamais les fichiers de l'iPhone (/_capacitor_file_/) */
export function pagesDe(lire) {
  return async (chemin) => {
    if (!PAGES.test(chemin) || chemin.includes('..')) return null; const t = TYPES[(/\.([a-z0-9]+)$/i.exec(chemin) || [])[1]]; if (!t) return null;
    let r; try { r = await lire(chemin); } catch (e) { return null; } if (!r || !r.ok) return null; const u = new Uint8Array(await r.arrayBuffer());
    if (/^text|json/.test(t)) return { type: t, corps: new TextDecoder().decode(u) }; let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return { type: t, corps64: btoa(s) };
  };
}

export function creerServir({ W = globalThis.window, boxion, redondance, plugin = null, lire = null, nom = () => 'ploxi0n', sorte = 'telephone', vibrer = () => {}, copier = null }) {
  let etat = { actif: false, port: 0, adresses: [] }, voulu = false, erreur = '', monNom = '', ecoute = null; const abonnes = new Set(), prevenir = () => { for (const f of abonnes) { try { f(); } catch (e) { /* */ } } };
  const serveur = creerServeur({ boxion, donnees: redondance, pages: lire ? pagesDe(lire) : null, nom, sorte, surAppareil: prevenir,
    // (2.0.9) où me joindre, dit à qui a sa clé ; et je ne prouve qui je suis qu'à une adresse à moi (quelqu'un au milieu en aurait une autre)
    adresses: () => liensDe(etat, monNom).map((x) => x.url), miennes: (h) => { const x = String(h || '').replace(/:\d+$/, '').replace(/^\[|\]$/g, ''); return !!x && (x === monNom || (etat.adresses || []).some((a) => a.ip === x)); } });
  const pret = (async () => { await serveur.pret; monNom = String((await boxion.get('redon', 'servir-nom').catch(() => null)) || ''); serveur.nommer(monNom ? [monNom] : []); if (plugin && (await boxion.get('redon', 'servir').catch(() => null)) === true) await allumer().catch(() => {}); })();
  async function brancher() { if (ecoute || !plugin) return; ecoute = await plugin.addListener('requete', async (q) => { const r = await serveur.repondre(q); plugin.repondre({ id: q.id, ...r }).catch(() => {}); }); }
  async function allumer() { if (!plugin) throw new Error('servir ce téléphone : dans l\'app'); voulu = true; await brancher(); try { etat = await plugin.servir({ port: PORT, nom: nom() }); erreur = ''; } catch (e) { erreur = String((e && e.message) || e); etat = { actif: false, port: 0, adresses: [] }; } await boxion.put('redon', 'servir', true); prevenir(); if (erreur) throw new Error(erreur); return etat; }
  async function eteindre() { voulu = false; if (plugin) await plugin.cesser().catch(() => {}); etat = { actif: false, port: 0, adresses: [] }; erreur = ''; await boxion.put('redon', 'servir', false); prevenir(); }
  /** au retour à l'écran, ou quand le réseau change : l'adresse a pu changer, iOS a pu fermer l'écoute */
  async function verifier() { if (!voulu || !plugin) return; try { const e = await plugin.etat(); if (e && e.actif) { etat = e; prevenir(); } else { await plugin.cesser().catch(() => {}); await allumer(); } } catch (e) { /* au prochain retour */ } }
  if (W && W.document) { W.document.addEventListener('visibilitychange', () => { if (!W.document.hidden) verifier(); }); W.addEventListener('online', () => verifier()); }

  // ---- ⚙ › Boxions › ce téléphone ----
  const html = () => (plugin ? '<div data-servir></div>' : '');
  function brancherVue(zone) {
    const hote = zone.querySelector('[data-servir]'); if (!hote) return () => {}; let invite = null, dit = '', vivant = true, tic = 0;
    const fin = () => { vivant = false; W.clearInterval(tic); abonnes.delete(peindre); };
    function peindre() {
      if (!vivant || !hote.isConnected) { fin(); return; } if (W.document.activeElement && hote.contains(W.document.activeElement) && W.document.activeElement.tagName === 'INPUT') return;
      if (invite && invite.code && Date.now() > invite.jusqua) { invite = null; dit = 'le code a expiré'; }
      const l = liensDe(etat, monNom), ap = serveur.appareils().filter((a) => !a.droit), s = invite && invite.code ? Math.max(0, Math.ceil((invite.jusqua - Date.now()) / 1000)) : 0;
      hote.innerHTML = '<p class="msg">ce téléphone est un boxion</p><div class="bloc"><label class="l"><span>Le servir à tes appareils<small>' + (etat.actif ? '● il répond, tant que ploxi0n est à l\'écran' : erreur ? '⚠ ' + esc(erreur) : 'éteint : personne ne peut lui parler') + '</small></span><input type="checkbox" data-sv="allume"' + (etat.actif || voulu ? ' checked' : '') + '></label>'
        + (etat.actif ? (l.length ? l.map((x, i) => '<div class="l"><span>' + esc(x.url.replace('http://', '')) + '<small>' + esc(x.dit) + '</small></span><button data-sv="copier" data-i="' + i + '">copier</button></div>').join('') : '<div class="l"><span>Aucun réseau<small>rejoins un Wi-Fi, ou allume le xion</small></span></div>')
          + '<div class="l"><span>Inviter un ploxi0n<small>il scanne ce QR (⚙ › Boxions › scanner) : sa clé est dedans</small></span><button class="p" data-sv="qr"' + (l.length ? '' : ' disabled') + '>' + (invite && invite.qr ? 'cacher' : 'QR') + '</button></div>' + (invite && invite.qr ? '<div class="l" style="justify-content:center"><div data-sv-qr style="width:min(70vw,260px);background:#fff;border-radius:12px;padding:8px">' + invite.qr + '</div></div>' : '')
          + '<label class="l"><span>Ouvrir ploxi0n dans un navigateur<small>un PC de ton réseau tape l\'adresse ci-dessus : l\'app s\'ouvre ; tes données, seulement avec le code</small></span><input type="checkbox" data-sv="pages"' + (serveur.pagesPermises() ? ' checked' : '') + '></label>'
          + (serveur.pagesPermises() ? '<div class="l"><span>' + (invite && invite.code ? '<b style="font:600 28px/1.2 var(--mono,monospace);letter-spacing:.18em">' + invite.code + '</b><small>à taper là-bas · encore ' + s + ' s</small>' : 'Le code pour ce navigateur<small>six chiffres, deux minutes, une seule fois</small>') + '</span><button data-sv="code">' + (invite && invite.code ? 'un autre' : 'montrer') + '</button></div>' : '')
          + '<div class="l ls"><span>Ton nom<small>si tu as fait pointer un nom de domaine sur une de ces adresses</small></span><input data-sv-nom type="text" inputmode="url" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="moi.exemple.ch" value="' + esc(monNom) + '" style="flex:1;min-width:0;padding:9px 11px;border-radius:11px;border:var(--trait,2px) solid var(--bord,#272036);background:var(--creux,#0a0712);color:inherit;font:16px var(--police,system-ui)"><button data-sv="nom">garder</button></div>' : '')
        + ap.map((a) => '<div class="l"><span>' + esc(a.nom) + '<small>' + (a.vu ? 'vu le ' + new Date(a.vu).toLocaleString('fr-CH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'pas encore venu') + '</small></span><button class="danger" data-sv="retirer" data-id="' + esc(a.id) + '">retirer</button></div>').join('') + '</div>' + (dit ? '<p class="msg">' + esc(dit) + '</p>' : '');
    }
    abonnes.add(peindre); tic = W.setInterval(() => { if (invite && invite.code) peindre(); }, 1000);
    const agir = async (e) => {
      const b = e.target.closest('[data-sv]'); if (!b) return; const a = b.getAttribute('data-sv'); if ((b.tagName === 'INPUT') !== (e.type === 'change')) return; e.stopPropagation(); dit = '';
      try {
        if (a === 'allume') { if (b.checked) await allumer(); else { invite = null; await eteindre(); } vibrer('succes'); }
        else if (a === 'copier') { const u = liensDe(etat, monNom)[+b.dataset.i]; if (u && copier) { await copier(u.url); dit = 'copié'; } }
        else if (a === 'pages') { await serveur.permettrePages(b.checked); if (!b.checked && invite && invite.code) invite = null; }
        else if (a === 'code') invite = serveur.nouveauCode();
        else if (a === 'qr') { if (invite && invite.qr) invite = null; else { const u = liensDe(etat, monNom)[0], x = await serveur.ajouterAppareil('invité le ' + new Date().toLocaleDateString('fr-CH')); invite = { qr: qrSvg('ploxi-boxion:' + u.url + '#' + x.cle) }; dit = 'ce QR vaut une clé : ne le montre qu\'à ton appareil'; } }
        else if (a === 'nom') { const v = String(hote.querySelector('[data-sv-nom]').value || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[:/].*$/, ''); if (v && !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(v)) { dit = 'ce n\'est pas un nom de domaine'; } else { monNom = v; serveur.nommer(v ? [v] : []); await boxion.put('redon', 'servir-nom', v || null); dit = v ? 'gardé : ' + v + ' doit pointer vers une adresse ci-dessus' : 'oublié'; } hote.querySelector('[data-sv-nom]').blur(); }
        else if (a === 'retirer') { if (!b.dataset.sur) { b.dataset.sur = '1'; b.textContent = 'sûr ?'; return; } await serveur.retirerAppareil(b.dataset.id); dit = 'retiré : sa clé ne vaut plus rien'; }
      } catch (er) { dit = '⚠ ' + String((er && er.message) || er); }
      peindre();
    };
    hote.addEventListener('click', agir); hote.addEventListener('change', agir); peindre(); return fin;
  }
  return { pret, serveur, allumer, eteindre, verifier, etat: () => ({ ...etat, voulu, erreur }), liens: () => liensDe(etat, monNom), html, brancher: brancherVue };
}

/** ploxi0n ouvert dans un navigateur, servi par un téléphone : demander le code une fois, puis garder ce téléphone comme boxion */
export async function venirDUnTelephone({ W = globalThis.window, lire, mesBoxions }) {
  if (W.Capacitor && W.Capacitor.isNativePlatform && W.Capacitor.isNativePlatform()) return null; if (!/^http:$/.test(W.location.protocol)) return null;
  let x = null; try { const r = await lire('/xion'); x = r.ok && /json/.test(r.headers.get('content-type') || '') ? await r.json() : null; } catch (e) { return null; } if (!x || x.boxion !== 1) return null;
  await mesBoxions.pret; const ici = W.location.origin; if (mesBoxions.adresses().includes(ici)) return { nom: x.nom, deja: true };
  const D = W.document, v = D.createElement('div'); v.className = 'px-voile'; v.style.zIndex = '2147483200';   /* devant le xerminal du départ */ v.innerHTML = '<form class="px-tiroir" data-venir><p class="px-ft">⬡ ' + esc(x.nom) + '</p><p class="px-sous" style="margin:0 0 10px">Ce ploxi0n vient de ton téléphone. Pour voir tes données ici, tape le code qu\'il montre (⚙ › Boxions › montrer).</p><input data-code type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" style="width:100%;box-sizing:border-box;padding:12px 14px;border-radius:13px;border:2px solid var(--bord2);background:var(--creux);color:var(--txt);font:600 26px var(--mono,monospace);letter-spacing:.3em;text-align:center"><p class="px-sous" data-dit></p><button type="submit">ouvrir mes données</button><button type="button" data-sans>continuer sans</button></form>';
  D.body.appendChild(v);   // pas dans #ploxi0n : le xerminal du départ est au-dessus de lui
  return new Promise((ok) => {
    v.querySelector('[data-sans]').onclick = () => { v.remove(); ok({ nom: x.nom, deja: false }); };
    v.querySelector('form').onsubmit = async (e) => { e.preventDefault(); const dit = v.querySelector('[data-dit]'); dit.textContent = '…'; try { const r = await lire('/apparier', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: v.querySelector('[data-code]').value.trim(), nom: (W.navigator.userAgentData && W.navigator.userAgentData.platform) || W.navigator.platform || 'un navigateur' }) }), j = await r.json(); if (!r.ok) { dit.textContent = j.error || 'refusé'; return; } const g = await mesBoxions.ajouter(ici + '#' + j.cle, x.nom); if (!g.ok) { dit.textContent = '⚠ ' + g.message; return; } v.remove(); ok({ nom: x.nom, deja: false, ajoute: true }); } catch (er) { dit.textContent = 'le téléphone ne répond pas : ploxi0n est-il à l\'écran ?'; } };
  });
}
