// @bion epsylaeu — tous les tsoins en un instant : une étoile qu'on trie par tout et où l'on plonge, le temps, la carte, la liste, et le rejeu | api: creerEpsylaeu
// ⧗ (2.0.7, RS-7 22.12 : « il faut arranger l'epsylaeu pour qu'il ait une forme stylée […] pouvoir trier tout, partout […] voir la fractale avec toutes les
// données […] faudrait tout voir en fait, c'est ça le concept »). Le cerveau est en Rust (rust/ploxi-coeur/src/epsylaeu.rs) ; ici, l'écran :
//   un bras de l'étoile = un groupe ; le toucher y PLONGE, et il redevient une étoile entière, triée autrement : la même forme à toutes les échelles ;
//   sa forme : l'hexagone, le cubion vu de face, sur une trame de trions ; dans un bras, les catégories en couches (ou le temps, les lignes…) ;
//   la couleur = la famille, TOUJOURS (elle ne change pas quand on trie) ; la forme = le genre ; plein = en Rust ; vide = pas encore ;
//   quatre vues des mêmes points, qui volent de l'une à l'autre : étoile, temps (ce qui se voit au-dessus, les racines dessous), carte, liste ;
//   un moment touché dit tout : quand, qui, combien de lignes, où tu étais, ce que tu écoutais. Ce qu'il ne sait pas reste un « ? ».
import { glyphe } from '../app/glyphes.js';
const loupe = glyphe('chercher');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const FAMILLES = { systeme: ['système', '#3987e5'], jeu: ['jeu', '#d95926'], son: ['son', '#199e70'], temps: ['temps', '#c98500'], savoir: ['savoir', '#d55181'], lieux: ['lieux', '#008300'], parler: ['parler', '#9085e9'], faire: ['faire', '#e66767'], autre: ['autre', '#8b84a0'] };
import { MAGASIN } from '../app/magasin.js';
export const CLES = [['famille', 'catégorie'], ['rs', 'RS'], ['lignes', 'lignes'], ['complexite', 'complexité'], ['etat', 'état'], ['genre', 'genre'], ['mois', 'mois'], ['jour', 'jour'], ['heure', 'heure'], ['lieu', 'lieu'], ['son', 'son']].filter(([k]) => !MAGASIN || !['rs', 'lignes', 'complexite', 'genre'].includes(k)).map(([k, n]) => (MAGASIN && k === 'etat' ? [k, 'genre'] : [k, n]));   // ⬡ (2.0.9) dans la 1.0, tes moments à toi : personne n'y a de lignes de code
export const VUES = [['etoile', 'étoile'], ['temps', 'temps'], ['carte', 'carte'], ['liste', 'liste']];
const FORMES = [['ploxion', 'ploxion', 'M0-5 5 0 0 5-5 0Z'], ['bion', 'bion, outil', 'M-4-4H4V4H-4Z'], ['commit', 'commit', 'M-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0'], ['tsoin', 'tsoin', 'M-4-5H4L-4 5H4Z']];
const GENRES = { ploxion: 'ploxions', bion: 'bions', outil: 'outils', commit: 'commits', tsoin: 'tsoins', commande: 'commandes xb', version: 'versions' };
const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'], MOIS = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const LIGNES = ['< 10', '10 +', '100 +', '1000 +', '3000 +', '10 000 +'], COMPLEXE = ['< 5', '5 +', '20 +', '100 +', '300 +'];
const SANS = { lignes: 'sans lignes', complexite: 'pas mesuré', lieu: 'sans lieu', son: 'en silence', etat: 'sans état', rs: 'on ne sait pas qui' };
/** le nom d'un groupe, pour l'œil */
export function nomDe(cle, k) {
  if (k === '?') return SANS[cle] || '?'; if (k === 'reste') return 'le reste';
  if (cle === 'famille') return (FAMILLES[k] || [k])[0]; if (cle === 'genre') return GENRES[k] || k; if (cle === 'lignes') return LIGNES[+k] || k; if (cle === 'complexite') return COMPLEXE[+k] || k;
  if (cle === 'mois') return MOIS[((+k % 12) + 12) % 12] + ' ' + String(Math.floor(+k / 12)).slice(2); if (cle === 'jour') return JOURS[+k] || k; if (cle === 'heure') return +k * 3 + '-' + (+k * 3 + 3) + ' h'; if (cle === 'lieu') return 'lieu ' + (+k + 1); return k;
}
const nb = (n) => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
/** les lignes d'un groupe : celles qui existent ; s'il n'y a que des commits, celles qu'ils ont écrites (jamais les deux ensemble : le même code) */
const lignesDe = (x) => (MAGASIN && !x.lignes && !x.ecrites ? '' : x.lignes || !x.ecrites ? nb(x.lignes) + ' lignes' : nb(x.ecrites) + ' lignes écrites');
const quand = (t, o = { day: 'numeric', month: 'short', year: 'numeric' }) => new Date(t).toLocaleDateString('fr-CH', o);

/** coeur() → Promise<{ appel }> ; sources : src/bions/epsylaeu-sources.js ; ouvrir(id) si `connait(id)` ; jouer(texte) : la commande /joue */
export function creerEpsylaeu({ W = globalThis.window, coeur, sources, vibrer = () => {}, ouvrir = () => {}, connait = () => false, jouer = null, maps = null }) {
  const D = W && W.document, calme = () => !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function monter(h) {
    let vivant = true, C = null, table = null, bilan = null, prov = null, chemin = [], cle = 'famille', tri = 'couches', vue = 'etoile', q = '', V = null, dit = '', jusque = Infinity, rejeu = 0, choisi = -1, feuille = null, image = 0;
    const pts = new Map(), sprites = new Map(); let vol = null, vieux = [];
    h.innerHTML = '<div class="px-ep"><header data-ep-tete></header><div class="px-ep-scene" data-ep-scene><canvas data-ep-toile role="img"></canvas><div class="px-ep-liste" data-ep-liste hidden></div></div><div class="px-ep-legende" data-ep-legende></div>'
      + '<nav class="px-ep-rail" data-ep-cles aria-label="trier par"></nav><div class="px-ep-bas"><nav data-ep-vues aria-label="la vue"></nav><button type="button" data-ep="loupe" aria-label="chercher" aria-expanded="false">' + loupe + '</button><input hidden type="search" data-ep-q placeholder="chercher" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search" aria-label="chercher un moment"><button type="button" data-ep="plus" aria-label="les données">⋯</button></div></div>';
    const $ = (s) => h.querySelector(s), toile = $('[data-ep-toile]'), ctx = toile.getContext ? toile.getContext('2d') : null, scene = $('[data-ep-scene]'), jeton = (n, s) => { const v = W.getComputedStyle ? W.getComputedStyle(h).getPropertyValue(n).trim() : ''; return v || s; };
    let L = 0, H = 0, R = 0, dpr = 1, encre = '#ddd6ea', grave = '#8d84a8', acc = '#a597cf', police = 'system-ui';

    // ---- les données ----
    async function charger() { C = C || await coeur(); prov = await sources.tout(); const r = C.appel('epsylaeu.charger', { moments: prov.moments, lieux: prov.lieux, sons: prov.sons }); if (!vivant) return; table = r.table; bilan = r.bilan; pts.clear(); voir({ sec: true }); }
    const demander = (o = {}) => C.appel('epsylaeu.voir', { chemin: chemin.map((e) => e.etape), cle, tri, q, forme: vue === 'liste' ? 'etoile' : vue, colonnes: Math.floor(((L || 360) - 20) / 6), rangees: Math.floor(((H || 400) - 24) / 6), ...o });
    function voir({ sec = false, depuis = null } = {}) {
      if (!vivant || !C || !table) return; V = demander(); const avant = new Map(pts); vieux = []; pts.clear();
      V.i.forEach((i, n) => { const p = avant.get(i), c = [V.x[n], V.y[n]]; pts.set(i, { x: c[0], y: c[1], ax: p ? p.x : depuis ? depuis[0] : c[0] * 1.5, ay: p ? p.y : depuis ? depuis[1] : c[1] * 1.5, g: V.g[n], neuf: !p }); avant.delete(i); });
      if (!sec) for (const [i, p] of avant) vieux.push([i, p.x, p.y]); vol = sec || calme() ? null : { t: W.performance.now(), d: 620 }; if (!vol) vieux = []; peindre(); dessiner();
    }

    // ---- le dessin ----
    function mesurer() { const b = scene.getBoundingClientRect(); L = b.width || 360; H = b.height || 420; dpr = Math.min(3, W.devicePixelRatio || 1); toile.width = Math.round(L * dpr); toile.height = Math.round(H * dpr); R = Math.max(60, Math.min((L / 2 - 66) / 0.866 / 1.06, H / 2 - 24)); sprites.clear(); encre = jeton('--txt', encre); grave = jeton('--grave', grave); acc = jeton('--acc', acc); police = jeton('--police', police); }
    const ech = () => (vue === 'temps' ? [L / 2 - 10, (H - 24) / 2] : vue === 'carte' ? [Math.min(L, H) / 2 - 14, Math.min(L, H) / 2 - 14] : [R, R]);
    const taille = () => { const [ex, ey] = ech(); return Math.max(2.4, Math.min(24, Math.min(V.pas[0] * ex, V.pas[1] * ey) * 0.86)); };
    /** un moment : losange (ploxion), carré (bion, outil), sablier (tsoin), trait (commit) ; plein en Rust ou vécu, au trait sinon */
    function sprite(genre, fam, plein, s) {
      const k = genre + fam + plein + Math.round(s * 4); if (sprites.has(k)) return sprites.get(k); const c = D.createElement('canvas'), n = Math.ceil((s + 2) * dpr); c.width = c.height = n; const g = c.getContext('2d'); g.scale(dpr, dpr); g.translate((s + 2) / 2, (s + 2) / 2);
      const r = s / 2, col = (FAMILLES[fam] || FAMILLES.autre)[1]; g.beginPath(); if (genre === 'ploxion' || genre === 'version') { g.moveTo(0, -r); g.lineTo(r, 0); g.lineTo(0, r); g.lineTo(-r, 0); } else if (genre === 'tsoin') { g.moveTo(-r * 0.8, -r); g.lineTo(r * 0.8, -r); g.lineTo(-r * 0.8, r); g.lineTo(r * 0.8, r); } else if (genre === 'commit') { g.arc(0, 0, r * 0.62, 0, 7); } else { const d = r * 0.8; g.rect(-d, -d, 2 * d, 2 * d); } g.closePath();
      g.fillStyle = g.strokeStyle = col; if (plein) g.fill(); else { g.globalAlpha = 0.28; g.fill(); g.globalAlpha = 1; g.lineWidth = Math.max(0.8, Math.min(1.8, s / 7)); g.stroke(); } sprites.set(k, c); return c;
    }
    const plein = (i) => /^(rust|vécu|fait)$/.test(table.e[i]) || (MAGASIN && table.g[i] === 'tsoin');
    function dessiner() { if (!image && vivant) image = W.requestAnimationFrame(peindreToile); }
    function peindreToile(t) {
      image = 0; if (!vivant || !ctx || !V || !L) return; const [ex, ey] = ech(), cx = L / 2, cy = vue === 'temps' ? (H - 18) / 2 : H / 2, s = taille(); let u = vol ? Math.min(1, (W.performance.now() - vol.t) / vol.d) : 1; u = 1 - Math.pow(1 - Math.max(0, u), 3);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, L, H); fond(ctx, cx, cy, ex, ey, u);
      if (vieux.length) { ctx.globalAlpha = 1 - u; for (const [i, x, y] of vieux) { const d = 1 + u * 0.8; ctx.drawImage(sprite(table.g[i], table.f[i], plein(i), s), cx + x * ex * d - s / 2 - 1, cy + y * ey * d - s / 2 - 1, s + 2, s + 2); } ctx.globalAlpha = 1; }
      for (const [i, p] of pts) { if (table.t[i] > jusque) continue; const x = p.ax + (p.x - p.ax) * u, y = p.ay + (p.y - p.ay) * u; if (p.neuf) ctx.globalAlpha = u; ctx.drawImage(sprite(table.g[i], table.f[i], plein(i), s), cx + x * ex - s / 2 - 1, cy + y * ey - s / 2 - 1, s + 2, s + 2); if (p.neuf) ctx.globalAlpha = 1; }
      if (choisi >= 0 && pts.has(choisi)) { const p = pts.get(choisi); ctx.strokeStyle = encre; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx + p.x * ex, cy + p.y * ey, s / 2 + 5, 0, 7); ctx.stroke(); }
      if (vol) { if (u >= 1) { vol = null; vieux = []; } dessiner(); } else if (rejeu) avancer(t);
    }
    /** derrière : les hexagones emboîtés et les koins (l'étoile), le sol et les mois (le temps), les lieux (la carte) ; les noms à l'encre */
    function fond(g, cx, cy, ex, ey, u) {
      g.lineWidth = 1; g.font = '600 12px ' + police; g.textBaseline = 'middle';
      if (vue === 'etoile') {
        g.strokeStyle = acc; for (const [f, o] of [[1.07, 0.34], [0.72, 0.13], [0.38, 0.09]]) { g.globalAlpha = o; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; g[k ? 'lineTo' : 'moveTo'](cx + R * f * Math.cos(a), cy + R * f * Math.sin(a)); } g.closePath(); g.stroke(); }
        if (V.groupes.length > 1) noms(g, cx, cy, u); g.globalAlpha = 1;
      } else if (vue === 'temps' && V.de) {
        const sol = cy + V.axe * ey; g.globalAlpha = 0.6; g.strokeStyle = grave; g.beginPath(); g.moveTo(10, sol); g.lineTo(L - 10, sol); g.stroke(); const d = new Date(V.de); d.setDate(1); d.setHours(0, 0, 0, 0); let der = -99; const la = V.a - V.de || 1; g.textAlign = 'left';
        for (d.setMonth(d.getMonth() + 1); d.getTime() <= V.a; d.setMonth(d.getMonth() + 1)) { const x = cx + ((d.getTime() - V.de) / la * 2 - 1) * ex; g.globalAlpha = 0.2; g.beginPath(); g.moveTo(x, 6); g.lineTo(x, H - 20); g.stroke(); if (x - der > 44) { der = x; g.globalAlpha = 1; g.fillStyle = grave; g.fillText(MOIS[d.getMonth()], Math.min(x + 4, L - 36), H - 9); } } g.globalAlpha = 1;
      } else if (vue === 'carte') {
        if (!V.i.length) { g.fillStyle = grave; g.textAlign = 'center'; g.fillText('aucun de ces moments n\'a de lieu', cx, cy); return; }
        g.strokeStyle = acc; g.globalAlpha = 0.35 * u; for (const d of V.disques) { g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; g[k ? 'lineTo' : 'moveTo'](cx + (d.x + d.r * 1.08 * Math.cos(a)) * ex, cy + (d.y + d.r * 1.08 * Math.sin(a)) * ey); } g.closePath(); g.stroke(); } g.globalAlpha = 1;
      }
    }
    /** les noms autour de l'hexagone : chacun de son côté, jamais l'un sur l'autre, un trait le relie à son bras */
    function noms(g, cx, cy, u) {
      const l = V.groupes.map((x, j) => { const a = (x.a[0] + x.a[1]) / 2; return { j, x, a, c: Math.cos(a), s: Math.sin(a), y: cy + R * 1.05 * Math.sin(a) }; }), pas = 30;
      // la demi-largeur de l'hexagone à une hauteur : un nom commence toujours après, et se coupe s'il ne tient pas
      const large = (y) => { const d = Math.max(0, Math.abs(y - cy) - 14) / (R * 1.07); return R * 1.07 * (d <= 0.5 ? 0.866 : Math.max(0, 1 - d) * 1.732); }, tenir = (t, m) => { if (g.measureText(t).width <= m) return t; let n = t.length; while (n > 1 && g.measureText(t.slice(0, n) + '…').width > m) n--; return t.slice(0, n) + '…'; };
      for (const cote of [l.filter((e) => e.c >= 0), l.filter((e) => e.c < 0)]) {
        cote.sort((p, q) => p.y - q.y); const min = 16, max = H - 16; cote.forEach((e, k) => { e.y = Math.max(e.y, k ? cote[k - 1].y + pas : min); }); for (let k = cote.length - 1, bas = max; k >= 0; k--) { cote[k].y = Math.min(cote[k].y, bas); bas = cote[k].y - pas; }
        for (const e of cote) {
          const droite = e.c >= 0, lx = cx + (droite ? 1 : -1) * (large(e.y) + 9), m = tenir(nomDe(cle, e.x.k), Math.max(30, (droite ? L - lx : lx) - 4));
          g.globalAlpha = 0.4 * u; g.strokeStyle = grave; g.beginPath(); { const b = R * 1.07 * 0.866 / Math.cos(((e.a % (Math.PI / 3)) + Math.PI / 3 + Math.PI / 6) % (Math.PI / 3) - Math.PI / 6); g.moveTo(cx + b * e.c, cy + b * e.s); } g.lineTo(lx + (droite ? -4 : 4), e.y); g.stroke();
          g.globalAlpha = u; g.textAlign = droite ? 'left' : 'right'; g.lineWidth = 4; g.strokeStyle = '#07050c'; g.strokeText(m, lx, e.y - 6); g.strokeText(nb(e.x.n), lx, e.y + 8); g.lineWidth = 1; g.fillStyle = encre; g.fillText(m, lx, e.y - 6); g.fillStyle = grave; g.fillText(nb(e.x.n), lx, e.y + 8);
        }
      }
    }

    // ---- autour ----
    function peindre() {
      if (!vivant || !V) return; const an = V.de && new Date(V.de).getFullYear() !== new Date(V.a).getFullYear(), mo = (t) => { const d = new Date(t); return MOIS[d.getMonth()] + (an ? ' ' + String(d.getFullYear()).slice(2) : ''); }, deb = V.de ? mo(V.de) : '', fin = V.a ? mo(V.a) : '';
      $('[data-ep-tete]').innerHTML = '<nav class="px-ep-fil"><button type="button" data-ep-niveau="0"' + (chemin.length ? '' : ' disabled') + '>epsylaeu</button>' + chemin.map((e, i) => '<i>›</i><button type="button" data-ep-niveau="' + (i + 1) + '"' + (i === chemin.length - 1 ? ' disabled' : '') + '>' + esc(e.nom) + '</button>').join('') + '</nav><p><b>' + nb(V.total) + '</b> moment' + (V.total > 1 ? 's' : '') + (lignesDe(V) ? ' · ' + lignesDe(V) : '') + (deb ? ' · ' + (deb === fin ? deb : deb + ' → ' + fin) : '') + (vue === 'carte' && V.sans ? ' · ' + nb(V.sans) + ' sans lieu' : '') + (rejeu ? ' · <b data-ep-date></b>' : '') + '</p>' + (dit ? '<p>' + esc(dit) + '</p>' : '');
      const pris = new Set(chemin.map((e) => e.etape.cle)); $('[data-ep-cles]').innerHTML = CLES.map(([k, n]) => '<button type="button" data-ep-cle="' + k + '" aria-pressed="' + (k === cle) + '"' + (pris.has(k) && k !== cle && !chemin.some((e) => e.etape.cle === k && e.etape.sauf) ? ' class="pris"' : '') + '>' + n + '</button>').join('');
      $('[data-ep-vues]').innerHTML = VUES.map(([k, n]) => '<button type="button" data-ep-vue="' + k + '" aria-pressed="' + (k === vue) + '">' + n + '</button>').join('');
      const fam = [...new Set(V.i.map((i) => table.f[i]))].sort((a, b) => Object.keys(FAMILLES).indexOf(a) - Object.keys(FAMILLES).indexOf(b)); $('[data-ep-legende]').innerHTML = fam.length > 1 || cle !== 'famille' ? fam.map((f) => '<span><i style="background:' + (FAMILLES[f] || FAMILLES.autre)[1] + '"></i>' + esc((FAMILLES[f] || [f])[0]) + '</span>').join('') : '';
      // les formes aussi (RS-B 22.12 : « il faut le deviner ») : celles qui sont là, et plein ou vide
      const gen = new Set(V.i.map((i) => ({ version: 'ploxion', outil: 'bion', commande: 'bion' }[table.g[i]] || table.g[i]))), vides = V.i.some((i) => !plein(i)), pleins = V.i.some(plein); if (gen.size > 1 || (vides && pleins && !MAGASIN)) $('[data-ep-legende]').innerHTML += '<b>' + FORMES.filter(([k]) => gen.has(k)).map(([, n, d]) => '<span><svg viewBox="-6 -6 12 12"><path d="' + d + '"/></svg>' + n + '</span>').join('') + (vides && pleins ? '<span><svg viewBox="-6 -6 12 12" class="p"><path d="' + FORMES[1][2] + '"/></svg>en Rust, ou vécu</span>' : '') + '</b>';
      inviter(); const li = $('[data-ep-liste]'); li.hidden = vue !== 'liste'; toile.hidden = vue === 'liste'; toile.setAttribute('aria-label', V.total + ' moments, par ' + (CLES.find((c) => c[0] === cle) || [0, ''])[1] + ' : ' + V.groupes.slice(0, 6).map((g) => nomDe(cle, g.k) + ' ' + g.n).join(', '));
      if (vue === 'liste') { const max = Math.max(1, ...V.groupes.map((g) => g.n)); li.innerHTML = V.groupes.length === 1 ? V.i.slice(-400).reverse().map((i) => { const m = C.appel('epsylaeu.moment', { i }); return '<button type="button" data-ep-moment="' + i + '"><span><i style="background:' + (FAMILLES[m.f] || FAMILLES.autre)[1] + '"></i>' + esc(m.n) + '</span><small>' + quand(m.t) + (m.l != null ? ' · ' + nb(m.l) + ' lignes' : '') + '</small></button>'; }).join('') : V.groupes.map((g, j) => '<button type="button" data-ep-bras="' + j + '"><span>' + esc(nomDe(cle, g.k)) + '</span><small>' + nb(g.n) + ' · ' + lignesDe(g) + '</small><em style="width:' + (g.n / max * 100).toFixed(1) + '%"></em></button>').join(''); }
    }
    // (2.0.9) rien encore : dire ce qui va arriver ici, et par où commencer
    function inviter() { const rien = !!V && !V.total && !chemin.length; let b = $('[data-ep-rien]'); if (!rien) { if (b) b.remove(); return; } if (b) return; b = D.createElement('div'); b.className = 'px-ep-rien'; b.setAttribute('data-ep-rien', ''); b.innerHTML = '<p>Chaque tsoin que tu notes devient un point ici, avec son heure et son lieu.</p><button type="button" class="p">noter mon premier tsoin</button>'; b.querySelector('button').onclick = () => { vibrer('selection'); ouvrir('journal-tsoins'); }; toile.parentNode.appendChild(b); }
    const suivante = () => { const pris = new Set(chemin.map((e) => e.etape.cle)); for (const [k] of [['famille'], ['rs'], ['genre'], ['mois'], ['lignes'], ['complexite'], ['etat'], ['heure'], ['lieu'], ['son']]) if (!pris.has(k) && demander({ cle: k }).groupes.length > 1) return k; return cle; };
    function plonger(j, depuis = null) { const g = V.groupes[j]; if (!g) return; if (V.groupes.length === 1 && !g.etape.sauf) { if (V.total === 1) montrer(V.i[0]); return; } vibrer('selection'); chemin.push({ etape: g.etape, nom: nomDe(cle, g.k), cle }); cle = g.etape.sauf ? cle : suivante(); voir({ depuis }); }
    function remonter(n) { if (n >= chemin.length) return; cle = chemin[n].cle; chemin = chemin.slice(0, n); vibrer('selection'); voir(); }

    // ---- un moment : tout ce qu'on sait ----
    function fermer() { if (feuille) feuille.remove(); feuille = null; choisi = -1; dessiner(); }
    function montrer(i) {
      const m = C.appel('epsylaeu.moment', { i }); if (!m) return; fermer(); choisi = i; dessiner(); vibrer('selection'); const trou = '<b class="trou">?</b>', id = String(m.id).replace(/^.*[/:]/, '').replace(/\.[a-z]+$/, ''), px = connait(id) ? id : null;
      const ligne = (k, v) => '<div><small>' + k + '</small><span>' + v + '</span></div>'; feuille = D.createElement('div'); feuille.className = 'px-voile'; feuille.innerHTML = '<div class="px-tiroir px-ep-moment" role="dialog" aria-label="un moment"><p class="px-ft">' + esc(m.n) + '</p><div class="px-ep-faits">'
        + ligne('quand', esc(new Date(m.t).toLocaleString('fr-CH', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }))) + ligne('qui', m.r === '?' ? trou : esc(m.r)) + ligne('catégorie', '<i style="background:' + (FAMILLES[m.f] || FAMILLES.autre)[1] + '"></i>' + esc((FAMILLES[m.f] || [m.f])[0])) + ligne('état', m.e === '?' ? trou : esc(m.e)) + ligne(m.g === 'commit' ? 'lignes écrites' : 'lignes', m.l == null ? trou : nb(m.l)) + (m.g === 'commit' ? ligne('fichiers touchés', m.fi == null ? trou : nb(m.fi)) : ligne('complexité', m.c == null ? trou : nb(m.c))) + '</div>'
        + '<div class="px-ep-ou"><canvas data-ep-mini width="1" height="1"></canvas><div><small>où</small><span>' + (m.zone == null ? trou + ' aucun lieu gardé à ce moment-là' : 'lieu ' + (m.zone + 1) + (m.ici > 1 ? ', et ' + nb(m.ici - 1) + ' autre' + (m.ici > 2 ? 's' : '') + ' moment' + (m.ici > 2 ? 's' : '') + ' ici' : '')) + '</span><small>ce que tu écoutais</small><span>' + (m.son ? '♫ ' + esc(m.son.ti) + (m.son.ar ? ' · ' + esc(m.son.ar) : '') : trou + ' rien de noté') + '</span></div></div>'
        + (px ? '<button type="button" class="p" data-ep-f="ouvrir">ouvrir ' + esc(px) + '</button>' : '') + (m.zone != null ? '<button type="button" data-ep-f="ici">tout ce qui s\'est passé ici</button>' + (maps ? '<button type="button" data-ep-f="plans">voir ce lieu sur la carte</button>' : '') : '') + (m.son && m.son.ar ? '<button type="button" data-ep-f="son">tous les moments avec ' + esc(m.son.ar) + '</button>' + (jouer ? '<button type="button" data-ep-f="jouer">réécouter</button>' : '') : '') + '<button type="button" data-ep-f="fermer">fermer</button></div>';
      h.appendChild(feuille); mini(feuille.querySelector('[data-ep-mini]'), m);
      feuille.onclick = (e) => { const b = e.target.closest('[data-ep-f]'), a = b ? b.getAttribute('data-ep-f') : e.target === feuille ? 'fermer' : ''; if (!a) return; fermer(); if (a === 'ouvrir') ouvrir(px); else if (a === 'plans') maps({ lat: m.la, lng: m.lo, nom: m.n }); else if (a === 'jouer') jouer(m.son.ti + ' ' + m.son.ar); else if (a === 'ici' || a === 'son') { const k = a === 'ici' ? 'lieu' : 'son', v = a === 'ici' ? String(m.zone) : m.son.ar; chemin = [{ etape: { cle: k, vaut: v }, nom: nomDe(k, v), cle: k }]; q = ''; $('[data-ep-q]').value = ''; cle = suivante(); voir(); } };
    }
    /** la petite carte : tous tes lieux en gris, celui-ci en clair */
    function mini(c, m) {
      const g = c.getContext && c.getContext('2d'); if (!g) return; const n = 108; c.width = c.height = n * dpr; g.scale(dpr, dpr); const v = C.appel('epsylaeu.voir', { cle: 'lieu', forme: 'carte' }), l = v.groupes.filter((x) => x.lieu); g.strokeStyle = acc; g.globalAlpha = 0.25; for (const r of [16, 32, 48]) { g.beginPath(); g.rect(n / 2 - r, n / 2 - r, 2 * r, 2 * r); g.stroke(); } g.globalAlpha = 1; if (!l.length || m.la == null) return;
      const k = Math.cos(m.la * Math.PI / 180), loin = Math.max(0.002, ...v.groupes.filter((x) => x.lieu).map((x) => Math.max(Math.abs(x.lieu.la - m.la), Math.abs(x.lieu.lo - m.lo) * k))), e = (d) => Math.sign(d) * Math.sqrt(Math.abs(d) / loin) * 48;   // la racine : le quartier se voit, l'autre bout du monde aussi
      g.fillStyle = grave; for (const x of l) { g.beginPath(); g.arc(n / 2 + e((x.lieu.lo - m.lo) * k), n / 2 - e(x.lieu.la - m.la), Math.min(5, 1.5 + Math.log2(x.n + 1) / 2), 0, 7); g.fill(); } g.fillStyle = encre; g.beginPath(); g.arc(n / 2, n / 2, 5, 0, 7); g.fill(); g.strokeStyle = encre; g.beginPath(); g.arc(n / 2, n / 2, 10, 0, 7); g.stroke();
    }
    // ---- les données : d'où elles viennent, en ajouter, en oublier ----
    function donnees() {
      fermer(); feuille = D.createElement('div'); feuille.className = 'px-voile'; const b = bilan || {}, l = (n, s, x) => '<div class="l"><span>' + n + '<small>' + s + '</small></span>' + (x || '') + '</div>';
      feuille.innerHTML = '<div class="px-tiroir px-ep-moment"><p class="px-ft">Ce que l\'epsylaeu voit</p><div class="bloc">' + ((prov && prov.sources) || []).map(([n, k]) => l(esc(n), nb(k) + ' moment' + (k > 1 ? 's' : ''))).join('') + l('Les lieux', nb(b.lieu) + ' moments sur ' + nb(b.n) + ' savent où tu étais · ' + nb(b.zones) + ' lieux', '<button type="button" data-ep-d="photos">' + (prov && prov.photos ? 'relire mes photos' : 'lire mes photos') + '</button>') + l('Les sons', nb(b.son) + ' moments savent ce que tu écoutais · ' + nb(b.sons) + ' écoutes', '<label class="px-ep-fichier">historique Spotify<input type="file" accept=".json,application/json" multiple data-ep-spotify></label>') + '</div><p class="px-sous" data-ep-dit>Tes photos : la date et le lieu, jamais l\'image. Spotify : le fichier de « télécharger mes données ». Tout reste sur ce téléphone.</p>'
        + '<div class="px-bd-l"><button type="button" data-ep-d="rejouer">rejouer depuis le début</button><button type="button" data-ep-d="tri">dans un bras : ' + { couches: 'les catégories en couches', temps: 'le plus vieux au centre', lignes: 'le plus court au centre', complexite: 'le plus simple au centre' }[tri] + '</button></div><div class="px-bd-l">' + (prov && prov.photos ? '<button type="button" class="danger" data-ep-d="oublier-lieux">oublier les lieux des photos</button>' : '') + (b.sons ? '<button type="button" class="danger" data-ep-d="oublier-sons">oublier les sons</button>' : '') + '</div><button type="button" data-ep-d="fermer">fermer</button></div>';
      h.appendChild(feuille); const dire = (t) => { const x = feuille && feuille.querySelector('[data-ep-dit]'); if (x) x.textContent = t; };
      feuille.onclick = async (e) => { const x = e.target.closest('[data-ep-d]'), a = x ? x.getAttribute('data-ep-d') : e.target === feuille ? 'fermer' : ''; if (!a) return;
        if (a === 'fermer') fermer(); else if (a === 'rejouer') { fermer(); rejouer(); } else if (a === 'tri') { tri = { couches: 'temps', temps: 'lignes', lignes: 'complexite', complexite: 'couches' }[tri]; fermer(); voir(); }
        else if (a === 'photos') { x.disabled = true; try { const n = await sources.lirePhotos((v, t) => dire(nb(v) + ' photos sur ' + nb(t))); await charger(); if (vivant && feuille) { donnees(); const y = feuille.querySelector('[data-ep-dit]'); y.textContent = nb(n) + ' lieux trouvés dans tes photos'; } } catch (er) { x.disabled = false; dire('⚠ ' + String((er && er.message) || er)); } }
        else if (/^oublier-/.test(a)) { if (!x.dataset.sur) { x.dataset.sur = '1'; x.textContent = 'sûr ?'; return; } await sources.oublier(a.slice(8)); await charger(); if (vivant) donnees(); } };
      feuille.querySelector('[data-ep-spotify]').onchange = async (e) => { try { const t = await Promise.all([...e.target.files].map((f) => f.text())); dire('je lis…'); const n = await sources.importerSpotify(t); await charger(); if (vivant && feuille) { donnees(); feuille.querySelector('[data-ep-dit]').textContent = n ? nb(n) + ' écoutes ajoutées' : 'rien de neuf dans ce fichier (il faut les fichiers Streaming_History…)'; } } catch (er) { dire('⚠ ' + String((er && er.message) || er)); } };
    }
    // ---- le rejeu : le temps se redéplie, douze secondes ----
    function rejouer() { if (!V || !V.de) return; rejeu = W.performance.now(); jusque = V.de; peindre(); dessiner(); }
    function avancer() { const u = (W.performance.now() - rejeu) / 12000; if (u >= 1) { rejeu = 0; jusque = Infinity; peindre(); dessiner(); return; } jusque = V.de + (V.a - V.de) * u; const d = $('[data-ep-date]'); if (d) d.textContent = quand(jusque); dessiner(); }

    // ---- les gestes ----
    const toucher = (e) => {
      if (rejeu) { rejeu = 0; jusque = Infinity; peindre(); dessiner(); return; } const b = toile.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, [ex, ey] = ech(), cx = L / 2, cy = vue === 'temps' ? (H - 18) / 2 : H / 2, s = taille(); let pres = -1, d = Infinity;
      for (const [i, p] of pts) { const k = Math.hypot(cx + p.x * ex - x, cy + p.y * ey - y); if (k < d) { d = k; pres = i; } }
      // gros points : on touche LE moment ; petits : on plonge dans le bras (ou dans le mois, sur la ligne du temps)
      if (pres >= 0 && (s >= 11 || V.total <= 24 || V.groupes.length === 1) && d < Math.max(20, s)) { montrer(pres); return; }
      if (vue === 'etoile') { const a = Math.atan2(y - cy, x - cx), j = V.groupes.findIndex((g) => { const m = (g.a[0] + g.a[1]) / 2, w = (g.a[1] - g.a[0]) / 2, k = Math.atan2(Math.sin(a - m), Math.cos(a - m)); return Math.abs(k) <= w; }); if (j >= 0) plonger(j, [(x - cx) / ex, (y - cy) / ey]); return; }
      if (pres >= 0 && d < 28) plonger(pts.get(pres).g, [pts.get(pres).x, pts.get(pres).y]);
    };
    const cliquer = (e) => {
      const g = (a) => { const b = e.target.closest('[' + a + ']'); return b && h.contains(b) ? b.getAttribute(a) : null; }; let v;
      if ((v = g('data-ep-niveau')) != null) remonter(+v); else if ((v = g('data-ep-cle'))) { vibrer('selection'); cle = v; voir(); } else if ((v = g('data-ep-vue'))) { vibrer('selection'); vue = v; voir(); } else if ((v = g('data-ep-bras')) != null) plonger(+v); else if ((v = g('data-ep-moment')) != null) montrer(+v); else if (g('data-ep') === 'plus') donnees(); else if (g('data-ep') === 'loupe') chercherIci();
    };
    /** la loupe : le champ prend la place des vues ; la retoucher efface et le referme */
    function chercherIci() { const i = $('[data-ep-q]'), ouvert = i.hidden; i.hidden = !ouvert; $('[data-ep-vues]').hidden = ouvert; $('[data-ep="loupe"]').setAttribute('aria-expanded', String(ouvert)); if (ouvert) i.focus(); else if (q) { q = i.value = ''; voir(); } }
    let attente = 0; const chercher = (e) => { if (!e.target.matches('[data-ep-q]')) return; W.clearTimeout(attente); attente = W.setTimeout(() => { q = e.target.value; voir(); }, 180); }, surTaille = () => { mesurer(); if (V) voir({ sec: true }); };
    toile.addEventListener('click', toucher); h.addEventListener('click', cliquer); h.addEventListener('input', chercher); const ro = W.ResizeObserver ? new W.ResizeObserver(surTaille) : null; if (ro) ro.observe(scene); mesurer();
    const pret = charger().catch((er) => { dit = '⚠ ' + String((er && er.message) || er); $('[data-ep-tete]').innerHTML = '<p>' + esc(dit) + '</p>'; });
    return { pret, etat: () => ({ chemin: chemin.map((e) => e.nom), cle, vue, total: V && V.total, groupes: V && V.groupes.map((g) => [nomDe(cle, g.k), g.n]), bilan }), unmount() { vivant = false; if (image) W.cancelAnimationFrame(image); if (ro) ro.disconnect(); W.clearTimeout(attente); toile.removeEventListener('click', toucher); h.removeEventListener('click', cliquer); h.removeEventListener('input', chercher); if (feuille) feuille.remove(); } };
  }
  const ploxion = { id: 'epsylaeu', nom: 'Epsylaeu', icone: '⧗', interne: true, cat: 'temps', description: 'Tous les tsoins en un instant : triés par tout, une fractale où l\'on plonge, avec le lieu et le son de chaque moment' };
  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps.epsylaeu = { manifest: { id: 'epsylaeu', name: 'Epsylaeu', icon: '⧗' }, mount: (h) => { const v = monter(h); W.jOSApps.epsylaeu.vue = v; return v; } }; }
  return { monter, ploxion };
}
