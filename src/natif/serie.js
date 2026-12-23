// @bion serie — une carte au bout du câble USB (Android) : la trouver, l'ouvrir, lire ses lignes, lui écrire | api: creerSerie, lignesDe
// ⎓ (2.2.0) bion-1, un ESP32, un Arduino : 115200, une ligne = un mot. L'iPhone ne laisse aucune app ouvrir un port série : là, creerSerie rend null et rien ne s'affiche.
import { plugion } from './plugion.js';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** ce qui restait + ce qui arrive → { lignes, reste } ; les couleurs du terminal enlevées, une ligne de 400 signes au plus */
export function lignesDe(reste, texte) { const l = (reste + texte).replace(/\x1b\[[0-9;]*m/g, '').split(/\r?\n/); let r = l.pop(); if (r.length > 400) { l.push(r); r = ''; } return { lignes: l.map((x) => x.slice(0, 400)).filter((x) => x.trim()), reste: r }; }
export function creerSerie({ W = globalThis.window, surChange = () => {}, vitesse = 115200 } = {}) {
  const C = plugion('cable', W); if (!C) return null; let l = null, ouvert = '', lignes = [], reste = '', dit = '', attente = 0; const lire = new TextDecoder();
  const bientot = () => { if (!attente) attente = W.setTimeout(() => { attente = 0; surChange(); }, 200); };
  const voir = async () => { try { l = (await C.appareils()).appareils || []; } catch (e) { l = []; } surChange(); };
  const offs = [C.sur('octets', (o) => { const r = lignesDe(reste, lire.decode(Uint8Array.from(W.atob(o.base64), (c) => c.charCodeAt(0)), { stream: true })); reste = r.reste; if (r.lignes.length) { lignes = [...lignes, ...r.lignes].slice(-60); bientot(); } }), C.sur('branche', voir), C.sur('debranche', () => { ouvert = ''; voir(); })]; voir();
  return {
    html() {
      const b = (a, t, x = '') => '<button type="button" data-ca="' + a + '"' + x + '>' + t + '</button>';
      return '<p class="px-pn-t">⎓ par le câble</p>' + (ouvert ? '<pre class="px-xxb-sortie" data-ca-sortie>' + (lignes.slice(-14).map(esc).join('\n') || 'j\'écoute…') + '</pre><form class="px-bd-l" data-ca-dire><input type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="200" placeholder="lui écrire"><button type="submit">dire</button></form><div class="px-bd-l">' + b('fermer', 'lâcher le câble') + '</div>'
        : (l || []).length ? '<div class="px-bd-l">' + l.map((x) => b('ouvrir', esc(x.nom) + (x.serie ? '' : ' <small>pas de port série</small>'), ' data-id="' + esc(x.id) + '"' + (x.serie ? '' : ' disabled'))).join('') + '</div>' : '<p class="px-sous">branche-le au téléphone</p>') + (dit ? '<p class="px-sous">' + esc(dit) + '</p>' : '');
    },
    async agir(a, id) { dit = ''; try { if (a === 'ouvrir') { await C.ouvrir({ id, vitesse }); ouvert = id; lignes = []; reste = ''; } else if (a === 'fermer') { await C.fermer(); ouvert = ''; } } catch (e) { dit = '⚠ ' + String((e && e.message) || e); } surChange(); },
    async dire(t) { try { await C.ecrire({ texte: t + '\n' }); lignes = [...lignes, '› ' + t].slice(-60); } catch (e) { dit = '⚠ ' + String((e && e.message) || e); } surChange(); },
    fermer() { W.clearTimeout(attente); for (const f of offs) f(); if (ouvert) C.fermer().catch(() => {}); ouvert = ''; }, lignes: () => lignes.slice(), ouvert: () => ouvert,
  };
}
