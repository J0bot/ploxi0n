// △ LE XERMINAL : LE DÉPART DE PLOXI0N, C'EST xb (0.99.103 ; RS-7 06.12 coord #4354-#4384 : « de base ploxi0n c'est juste xb » ; « le premier
// xer de ploxi0n est un terminal, c'est ça le but » ; « un terminal style avec mes glyphes, le départ c'est le trion » ; « ok go départ »).
// Au lancement (réglage « depart » : xb, de base ; ou l'accueil), un terminal plein écran en glyphes : le noir, le trait fin pâle, des contours
// emboîtés, le trion, le prompt △. On y tape xb : la liste ; xb xer (ton xer : l'accueil de ploxi0n, la couche suivante) ; xb labo ; xb devenir
// xeroction ; xb mode ; xb <ploxion>. Une ligne qui commence par / passe aux commandes de l'app (src/app/commandes.js). Le même départ que
// https://xerboxion.org/px/xerminal. Revenir au xerminal depuis l'accueil : la commande /xb (la palette, ou ploxi0n.commande('/xb')).
import { trouverPloxion } from './commandes.js';

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

/** les lignes du départ (xb sans rien) */
export const LISTE_XB = [
  ['xb xer', 'ton xer : l\'accueil, la couche suivante'],
  ['xb labo', 'le labo (avec ton xer à toi)'],
  ['xb devenir xeroction', 'ton compte (zion d\'abord, par un QR de zone)'],
  ['xb mode', 'les modes du xer'],
  ['xb <ploxion>', 'ouvrir un ploxion (xb mappion, xb musique…)'],
  ['/aide', 'les commandes de l\'app'],
];

/** une ligne tapée → { texte, fermer?, action? } ; ctx : { ploxions(), modes(), commandes } ; pur (les actions sont rendues, pas faites) */
export async function repondreXb(ligne, ctx) {
  const t = String(ligne || '').trim();
  if (!t) return { texte: '' };
  if (t.startsWith('/')) return { texte: ctx.commandes ? String(await ctx.commandes.executer(t) || '') : '' };
  const mots = t.split(/\s+/), tete = norm(mots[0]);
  if (tete !== 'xb') return { texte: 'commande inconnue : ' + mots[0] + ' (tape xb)' };
  const sc = norm(mots[1] || ''), reste = mots.slice(2).join(' ');
  if (!sc || sc === 'aide' || sc === '?') return { texte: LISTE_XB.map(([c, d]) => c + ' : ' + d).join('\n'), liste: LISTE_XB };
  if (sc === 'xer') return { texte: '→ ton xer', fermer: true, action: { quoi: 'accueil' } };
  if (sc === 'labo') return { texte: '→ le labo', action: { quoi: 'lien', url: 'https://labo.j0bot.ch/px/xerminal' } };
  if (sc === 'devenir') {
    const p = trouverPloxion(ctx.ploxions(), 'compte');
    return p ? { texte: '→ ' + (norm(reste) || 'xeroction') + ' : ton compte', fermer: true, action: { quoi: 'ouvrir', id: p.id } }
      : { texte: '→ ton compte, sur xerboxion.org', action: { quoi: 'lien', url: 'https://xerboxion.org/login' } };
  }
  if (sc === 'mode') {
    const m = norm(reste); const modes = ctx.modes ? ctx.modes() : [];
    if (!m) return { texte: 'les modes : ' + modes.join(' · ') + '\nxb mode <nom> pour changer' };
    const ok = modes.find(x => norm(x) === m || norm(x).startsWith(m));
    return ok ? { texte: '◈ le xer ' + ok, action: { quoi: 'mode', id: ok } } : { texte: 'mode inconnu : ' + reste };
  }
  const p = trouverPloxion(ctx.ploxions(), mots.slice(1).join(' '));
  if (p) return { texte: '→ ' + (p.nom || p.id), fermer: true, action: { quoi: 'ouvrir', id: p.id } };
  return { texte: 'xb ' + mots.slice(1).join(' ') + ' : inconnu (xb pour la liste)' };
}

/** le trion du départ : des triangles emboîtés, au trait */
export function trionSvg() {
  const t = [0, 1, 2, 3, 4, 5].map((k) => { const m = k * 15; return '<path d="M100 ' + (6 + m * 1.15).toFixed(1) + ' L' + (196 - m) + ' ' + (170 - m * 0.58).toFixed(1) + ' L' + (4 + m) + ' ' + (170 - m * 0.58).toFixed(1) + ' Z"/>'; }).join('');
  return '<svg viewBox="0 0 200 176" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">' + t + '<circle cx="100" cy="122" r="5"/></svg>';
}

/** l'écran : { ouvrir(), fermer(), ouvert() } ; ctx : { ploxions(), modes(), commandes, ouvrir(id), ouvrirLien(url), accueil(), mode(id), vibrer } */
export function creerXerminal({ W = globalThis.window, ctx }) {
  const D = W.document; let el = null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function fermer() { if (el) { el.remove(); el = null; } }
  function ecrire(sortie, texte, cls) { const d = D.createElement('div'); d.className = 'px-xt-l' + (cls ? ' ' + cls : ''); d.textContent = texte; sortie.appendChild(d); sortie.scrollTop = sortie.scrollHeight; }
  async function agir(a) {
    if (!a) return;
    try {
      if (a.quoi === 'accueil') await ctx.accueil();
      else if (a.quoi === 'ouvrir') await ctx.ouvrir(a.id);
      else if (a.quoi === 'lien') await ctx.ouvrirLien(a.url);
      else if (a.quoi === 'mode') await ctx.mode(a.id);
    } catch (e) { /* l'écran reste : rien de cassé */ }
  }
  function ouvrir() {
    fermer();
    el = D.createElement('div'); el.className = 'px-xerminal'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'le xerminal');
    el.innerHTML = '<div class="px-xt-cadre"><div class="px-xt-out"><div class="px-xt-trion">' + trionSvg() + '<b>xb</b></div></div>'
      + '<form class="px-xt-in"><span class="px-xt-p">△</span><input data-ecrit autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" placeholder="xb"></form>'
      + '<div class="px-xt-touches">' + ['xb', 'xb xer', 'xb labo', 'xb mode'].map(c => '<button type="button" data-xt="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div></div>';
    D.body.appendChild(el);
    const out = el.querySelector('.px-xt-out'), f = el.querySelector('form'), i = el.querySelector('input');
    ecrire(out, 'le départ du xerboxion : tout commence ici, par xb.', 'px-xt-dim');
    const lancer = async (ligne) => {
      ecrire(out, '△ ' + ligne, 'px-xt-cmd');
      const r = await repondreXb(ligne, ctx);
      if (r.liste) { const g = D.createElement('div'); g.className = 'px-xt-liste'; g.innerHTML = r.liste.map(([c, d]) => '<b>' + esc(c) + '</b><span>' + esc(d) + '</span>').join(''); out.appendChild(g); out.scrollTop = out.scrollHeight; }
      else if (r.texte) ecrire(out, r.texte);
      try { if (ctx.vibrer) ctx.vibrer('selection'); } catch (e) { /* */ }
      if (r.fermer) { setTimeout(() => { fermer(); agir(r.action); }, 220); } else agir(r.action);
    };
    f.addEventListener('submit', (e) => { e.preventDefault(); const v = i.value; i.value = ''; lancer(v); });
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-xt]'); if (b) lancer(b.getAttribute('data-xt')); });
    lancer('xb');
    return el;
  }
  return { ouvrir, fermer, ouvert: () => !!el };
}
