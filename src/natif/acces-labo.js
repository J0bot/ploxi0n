// @bion acces-labo — labo.j0bot.ch est sur invitation : sans elle, l'app ne lui dit pas un mot et va sur xerboxion.org, la partie publique ; un QR d'invitation, à partir du rang zion, l'ouvre | api: RANGS, rangSuffit, lireInvitation, creerAcces
// ⬡ (2.3.0, RS-7 24.12 : « sur l'app, maintenant, ça va plus automatiquement se connecter à mon labo […] la seule manière, c'est si quelqu'un scanne un code QR d'invitation […] à partir de
// zion, là, il pourra avoir mon labo. Sinon, personne ne peut avoir mon labo […] toutes les personnes qui ont déjà installé l'application et qui ont déjà mon labo peuvent se reconnecter »).
//   (24.12, plus tard : « le seul labo qu'ils pourront accéder, c'est xerboxion.org […] il y aura le Nexus et le Marketplace et toute la partie publique du projet »)
//   FERMÉ, pour toute nouvelle installation : rien ne part vers labo.j0bot.ch. Le catalogue, le code et les images viennent de xerboxion.org, sans compte (labos.js, PUBLICS ; mur-labo.js).
//   LE QR : celui du labo (ploxions invitation et affiche-xerboxion), https://labo.j0bot.ch/join?inv=<code>&niv=<rang>. Le rang écrit dans le lien ne prouve rien : le labo crée le compte
//     (un code, une personne), puis il dit lui-même le rang de ce compte ; c'est ça qui ouvre la porte, pas le QR.
//   DÉJÀ LÀ : un téléphone où un compte du labo a été connecté avant cette version garde sa porte ouverte, déconnecté ou pas.
//   « j'ai déjà un compte » : un téléphone neuf, la même personne ; le même contrôle du rang.
// boxion_local : reglages/acces-labo { par: 'deja' | 'invitation', rang, le } ou { vu } ; localStorage « ploxi0n.acces » : la même chose, lisible avant la base (le mur se pose avant tout).
import { LABOS } from './labos.js';
import { scannerQr } from './scanner-qr.js';

/** l'échelle du labo (docs/dev/35-social-echelle), du plus petit au plus grand */
export const RANGS = ['bion', 'kion', 'ploxion', 'xerkion', 'zion', 'mion', 'xerion', 'xerboxion', 'xeroction'];
export const rangSuffit = (r) => RANGS.indexOf(String(r || '').trim().toLowerCase()) >= RANGS.indexOf('zion');
const CLE = 'ploxi0n.acces';
/** lu tout de suite, avant la base */
export const accesConnu = (W = globalThis.window) => { try { return W.localStorage.getItem(CLE) === '1'; } catch (e) { return false; } };
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** le texte d'un QR, un lien collé, un lien reçu → { code, niv, suffit, page } ; null : ce n'est pas une invitation du labo */
export function lireInvitation(texte, { labos = LABOS } = {}) {
  let u; try { u = new URL(String(texte || '').trim()); } catch (e) { return null; }
  const q = u.searchParams; let o = labos[0];
  if (u.protocol === 'ploxi0n:') { if (!(u.host === 'px' && /^\/invitation\/?$/.test(u.pathname))) return null; }
  else if (labos.includes(u.origin) && /^\/(join|px\/invitation)\/?$/.test(u.pathname)) o = u.origin; else return null;
  const code = q.get('inv') || q.get('code') || '', niv = (q.get('niv') || '').slice(0, 20); if (!/^[A-Za-z0-9_-]{4,64}$/.test(code)) return null;
  return { code, niv, suffit: !niv || rangSuffit(niv), chez: o, page: o + '/join?inv=' + encodeURIComponent(code) + (niv ? '&niv=' + encodeURIComponent(niv) : '') };
}

/**
 * page(url) → Promise résolue quand la personne ferme la page (le navigateur intégré) ; connecter() → la connexion au compte ; redemarrer() : l'app repart avec le labo.
 */
export function creerAcces({ W = globalThis.window, boxion, version = '', page = async () => {}, connecter = async (o) => {}, coller = async () => '', redemarrer = () => W.location.reload(), vibrer = () => {}, scanner = scannerQr, maintenant = () => Date.now() }) {
  const D = W.document; let ouvert = false, ici = null;
  const noter = (v) => { ouvert = v; try { if (v) W.localStorage.setItem(CLE, '1'); else W.localStorage.removeItem(CLE); } catch (e) { /* */ } return v; };
  const pret = (async () => {
    const x = await boxion.get('reglages', 'acces-labo').catch(() => null); if (x && x.par) return noter(true); if (x) return noter(false);
    // la première fois : ce téléphone a-t-il déjà eu un compte du labo ? (une lecture ratée ne décide rien : on redemandera au prochain lancement)
    let deja; try {
      const c = await boxion.get('compte', 'courant');
      deja = !!(c && c.jeton) || (await boxion.list('redon', { prefix: 'adopte:labo-' })).length > 0 || (await boxion.lire('tsoins', { limite: 5000 })).some((t) => t.entry && t.entry.kind === 'compte' && /^connecter/.test(t.entry.action || ''));
    } catch (e) { return noter(false); }
    await boxion.put('reglages', 'acces-labo', deja ? { par: 'deja', le: maintenant() } : { vu: version, le: maintenant() }).catch(() => {}); return noter(deja);
  })();

  // ---- le portier du compte (src/natif/compte.js) : le rang que dit le labo, et rien d'autre ----
  /** '' : bienvenue ; sinon la raison, à dire à la personne (son jeton est rendu au labo) */
  const juger = (c) => (ouvert || (c && c.admin) || rangSuffit(c && c.palier) ? '' : 'ton compte est ' + ((c && c.palier) || 'sans rang') + ' ; le labo s\'ouvre à partir de zion, sur invitation');
  async function entrer(c) {
    if (ouvert) return false; await boxion.put('reglages', 'acces-labo', { par: 'invitation', rang: String((c && c.palier) || ''), le: maintenant() }); await boxion.put('reglages', 'mode-connecte', true); await boxion.del('compte', 'invitation').catch(() => {});
    noter(true); vibrer('succes'); if (ici) ici.dire('✓ bienvenue. ploxi0n redémarre avec le labo…'); W.setTimeout(redemarrer, 900); return true;
  }

  // ---- la feuille ----
  const tropBas = (x) => 'cette invitation est ' + x.niv.toLowerCase() + ' : le labo s\'ouvre à partir de zion';
  /** invitation : déjà lue (un lien reçu) : la page ne s'ouvre qu'au geste de la personne */
  function feuille({ invitation = null } = {}) {
    if (ici) ici.fermer(); let scan = null, i = invitation, vivant = true;
    const f = D.createElement('div'); f.className = 'px-voile px-edition px-acces'; f.innerHTML = '<div class="px-tiroir" role="dialog" aria-label="Le labo est sur invitation"></div>'; const z = f.firstChild;
    const dire = (t) => { const p = z.querySelector('[data-ac-dit]'); if (p) p.textContent = t; }, fin = () => { if (scan) { scan.arreter(); scan = null; } }, fermer = () => { vivant = false; fin(); f.remove(); if (ici && ici.f === f) ici = null; };
    const peindre = (dit = '') => {
      z.innerHTML = (i ? '<p class="px-ft">Ton invitation' + (i.niv ? ' ' + esc(i.niv.toLowerCase()) : '') + '</p><p>Crée ton compte sur la page du labo, puis ferme-la : ploxi0n se connecte.</p><button class="p" data-ac="page">ouvrir la page du labo</button><button data-ac="connecter">c\'est fait, me connecter</button>'
        : '<p class="px-ft">Le labo est sur invitation</p><p>Sans lui, tu as déjà tout ploxi0n, et le marketplace de xerboxion.org. Il s\'ouvre avec un QR d\'invitation, à partir du rang zion.</p><video data-ac-video playsinline muted style="display:none;width:100%;border-radius:13px"></video><button class="p" data-ac="scanner">scanner mon invitation</button><button data-ac="coller">coller le lien</button><button data-ac="connecter">j\'ai déjà un compte zion ou plus</button>')
        + '<p class="px-sous" data-ac-dit>' + esc(dit) + '</p><button data-ac="fermer">plus tard</button>';
    };
    /** la page du labo, puis, quand elle se ferme, la connexion (la page garde la session : il ne reste qu'à autoriser) */
    async function suivre() { dire('la page du labo est ouverte…'); await boxion.put('compte', 'invitation', { ...i, le: maintenant() }).catch(() => {}); await page(i.page); if (!vivant || ouvert) return; dire('je me connecte…'); await connecter({ chez: i.chez }); }
    async function recevoir(texte, geste) {
      const x = lireInvitation(texte); if (!x) { vibrer('erreur'); dire('ce n\'est pas une invitation du labo'); return; }
      if (!x.suffit) { vibrer('erreur'); dire(tropBas(x)); return; }
      i = x; vibrer('succes'); peindre(); if (geste) await suivre();
    }
    f.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-ac]'), a = b ? b.getAttribute('data-ac') : e.target === f ? 'fermer' : ''; if (!a) return;
      try {
        if (a === 'fermer') return fermer();
        if (a === 'coller') return await recevoir(await coller(), true);
        if (a === 'page') return await suivre();
        if (a === 'connecter') { dire('la page du labo s\'ouvre…'); return await connecter(i ? { chez: i.chez } : {}); }
        if (a === 'scanner') {
          const v = z.querySelector('[data-ac-video]'); if (scan) { fin(); v.style.display = 'none'; b.textContent = 'scanner mon invitation'; return; }
          v.style.display = 'block'; b.textContent = 'arrêter'; dire('vise le QR');   // la caméra : seulement sur ce geste, et jusqu'au premier code
          scan = scanner({ W, video: v, surCode: (t) => { scan = null; v.style.display = 'none'; b.textContent = 'scanner mon invitation'; recevoir(t, true).catch((er) => dire('⚠ ' + er.message)); }, surErreur: (er) => { scan = null; v.style.display = 'none'; b.textContent = 'scanner mon invitation'; dire('⚠ ' + String((er && er.message) || er)); } });
        }
      } catch (er) { dire('⚠ ' + String((er && er.message) || er)); }
    });
    const bas = i && !i.suffit ? tropBas(i) : ''; if (bas) i = null; peindre(bas);
    D.body.appendChild(f); ici = { f, fermer, dire }; return f;
  }
  /** un lien ouvre l'app, ou se colle ailleurs : une invitation du labo, et pas encore de labo ici → la feuille ; sinon, ce n'est pas pour nous */
  const lien = (url) => { if (ouvert) return false; const i = lireInvitation(url); if (!i) return false; feuille({ invitation: i }); return true; };
  return { pret, ouvert: () => ouvert, juger, entrer, feuille, lien };
}
