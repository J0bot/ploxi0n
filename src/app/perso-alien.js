// ▣ LE XER ALIEN DANS PLOXI0N (0.99.68, 23.11.2026, RS-7 : « le but c'est de donner le xer alien en plus à ploxi0n »). Le même perso Minecraft que
// sur le labo (public/vendor/mcwalk.js, three.js r128 : chargés depuis labo.j0bot.ch, comme le bion jOSXerkoin) : l'alien (le xeroction, skin vert,
// il tient un kion) ou ton xerion (ton pseudo Minecraft, son skin passe par le labo : /px/skin/<pseudo>.png). Il se balade au-dessus de la bande
// des koins ; glisser l'attrape ; appui long : le kion (sa tête) ; un toucher : la barre rapide en koins (demander, gestes, kion, ses 9 cases) et le
// champ des /commandes. Les mêmes clés que le labo (xb:compagnon:mc, xb:mc:inv:<rs>, xb:mc:kion:<rs>, xb:mc:pos:<rs>), dans le stockage de l'app.
// Seulement en mode xerboxion ou xeroction (les glyphes de l'alien), jamais en mode Calme ni si l'appareil demande moins d'animations.

const LABO = 'https://labo.j0bot.ch';
const OBJ = { ploxion: '◇', kion: '▣', koin: '△', bion: '○', cubion: '⬡', xer: '◫' };
const GESTES = [['sit', '◡', 'assis'], ['lay', '▭', 'couché'], ['wave', '◠', 'salut'], ['dance', '✶', 'danse'], ['creatif', '✈', 'créatif'], ['reste', '⚓', 'reste là'], ['auto', '◎', 'libre']];

// (0.99.73, extrapolation 6 « le compagnon qui traverse les xers ») : son nom (xb:compagnon:nom, la clé du labo) sur sa tête ; son champ parle aussi
// aux commandes de l'app (commande(t) : « /ouvre mappion », « /tsoin … ») ; ses gestes restent les siens ; « /compagnon partout » le garde dans tous les xers.
// (0.99.78, RS-1 dans docs/LOT-DU-JOUR.md) LE SKIN CHOISI d'abord : le ploxion skin du labo (l'éditeur 64×64, la garde-robe) le garde en
// xb:mc:skin:<rs> (et au boxion « compagnon/skin-<rs> ») ; skinDistant() → une image (data:, https) ; sinon celui du pseudo, sinon l'alien.
export function creerPersoAlien({ W = window, actif = () => true, calme = () => false, ouvrir = () => {}, demander = null, commande = null, skinDistant = null } = {}) {
  const D = W.document;
  let monde = null, attente = null, ba = null;
  const lsG = (k) => { try { return W.localStorage.getItem(k); } catch (e) { return null; } };
  const lsS = (k, v) => { try { if (v == null) W.localStorage.removeItem(k); else W.localStorage.setItem(k, v); } catch (e) { /* stockage plein ou bloqué */ } };
  const lsJ = (k) => { try { return JSON.parse(lsG(k) || 'null'); } catch (e) { return null; } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const moins = () => { try { return W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const js = (src) => new Promise((ok, ko) => { const s = D.createElement('script'); s.src = src; s.onload = ok; s.onerror = ko; D.head.appendChild(s); });
  const imageOk = (u) => typeof u === 'string' && (/^data:image\/png;base64,/.test(u) || /^https:\/\//.test(u)) && u.length < 400000;
  /** le skin choisi : la clé du ploxion skin (xb:mc:skin:toi, sinon la première xb:mc:skin:<rs> gardée) */
  const skinChoisi = () => {
    const t = lsG('xb:mc:skin:toi'); if (imageOk(t)) return t;
    try { for (let i = 0; i < W.localStorage.length; i++) { const k = W.localStorage.key(i); if (k && k.startsWith('xb:mc:skin:')) { const v = lsG(k); if (imageOk(v)) return v; } } } catch (e) { /* stockage bloqué */ }
    return null;
  };
  const pseudo = () => { const p = lsG('xb:compagnon:mc') || ''; return /^[A-Za-z0-9_]{3,16}$/.test(p) ? p : ''; };

  function style() {
    if (D.getElementById('px-perso-css')) return;
    const st = D.createElement('style'); st.id = 'px-perso-css';
    st.textContent = '.px-perso-ba{position:fixed;z-index:2147483000;width:min(340px,calc(100vw - 16px));box-sizing:border-box;padding:8px;border:1px solid rgba(190,160,255,.35);border-radius:14px;background:rgba(16,10,26,.95);color:#efe4ff;font:12px/1.3 system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.55)}'
      + '.px-perso-ba .k{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-bottom:6px}.px-perso-ba .k button,.px-perso-ba .g button{display:flex;flex-direction:column;align-items:center;gap:1px;min-height:44px;justify-content:center;border:1px solid rgba(190,160,255,.3);background:rgba(255,255,255,.03);color:inherit;font:inherit;font-size:9px;clip-path:polygon(9px 0,calc(100% - 9px) 0,100% 9px,100% calc(100% - 9px),calc(100% - 9px) 100%,9px 100%,0 calc(100% - 9px),0 9px)}'
      + '.px-perso-ba i{font-style:normal;font-size:15px}.px-perso-ba .on{border-color:#6dffb6;background:rgba(109,255,182,.14)}.px-perso-ba .g{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-bottom:6px}'
      + '.px-perso-ba .h{display:grid;grid-template-columns:repeat(9,1fr);gap:3px;padding:5px;border-radius:6px;background:#1c1828;box-shadow:inset 2px 2px 0 #3a3450,inset -2px -2px 0 #0b0912}'
      + '.px-perso-ba .s{aspect-ratio:1;display:flex;flex-direction:column;align-items:center;justify-content:center;border:0;border-radius:2px;background:#2a2538;box-shadow:inset 2px 2px 0 #0e0b16,inset -2px -2px 0 #4a4362;color:#b48cff;font-size:14px;padding:0;overflow:hidden}'
      + '.px-perso-ba .s.on{box-shadow:inset 0 0 0 2px #6dffb6}.px-perso-ba .s small{font-size:7px;color:#cfc4e8;white-space:nowrap}'
      + '.px-perso-ba .in{display:flex;gap:5px;margin-top:6px}.px-perso-ba .in input{flex:1;min-width:0;background:rgba(0,0,0,.3);border:1px solid rgba(190,160,255,.35);border-radius:10px;color:inherit;font:inherit;padding:8px 10px}'
      + '.px-perso-ba .r{min-height:14px;margin-top:4px;font-size:11px;color:#a99cc9}';
    D.head.appendChild(st);
  }
  function fermer() { if (ba) { ba.remove(); ba = null; } }
  function barre(pl, vue) {
    fermer(); if (!pl || !monde) return; style(); monde.select(pl);
    ba = D.createElement('div'); ba.className = 'px-perso-ba'; ba.setAttribute('role', 'dialog');
    const peindre = () => {
      const st = pl.st || {}, it = pl.held && monde.items[pl.held];
      let h = '<div class="k">' + [['demander', '◈', 'demander'], ['gestes', '✶', 'gestes'], ['kion', '▣', pl.kion ? 'perso' : 'kion'], ['x', '✕', 'fermer']].map((k) => '<button type="button" data-k="' + k[0] + '"' + (k[0] === vue ? ' class="on"' : '') + '><i>' + k[1] + '</i>' + k[2] + '</button>').join('') + '</div>';
      if (vue === 'gestes') h += '<div class="g">' + GESTES.map((g) => '<button type="button" data-c="' + g[0] + '"' + ((g[0] === 'creatif' && st.creatif) || (g[0] === 'sit' && st.mode === 'sit') || (g[0] === 'auto' && st.auto) ? ' class="on"' : '') + '><i>' + g[1] + '</i>' + g[2] + '</button>').join('') + '</div>';
      h += '<div class="h">' + [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const id = pl.inv[i], t = id && monde.items[id]; if (!id) return '<button type="button" class="s" data-s="' + i + '"></button>';
        return '<button type="button" class="s' + (pl.held === id ? ' on' : '') + '" data-s="' + i + '">' + (OBJ[id] || '▣') + '<small>' + esc(String(t ? t.label : id).slice(0, 8)) + '</small></button>'; }).join('') + '</div>';
      h += '<div class="in"><input type="text" data-in enterkeyhint="send" autocomplete="off" spellcheck="false" placeholder="◈ /commande : /sit, /creatif, /kion…"></div><div class="r" data-r>' + (it ? esc(it.label) + ' en main' : '') + '</div>';
      ba.innerHTML = h;
    };
    peindre(); D.body.appendChild(ba);
    const vw = W.innerWidth || 390, vh = W.innerHeight || 800, r = ba.getBoundingClientRect();
    ba.style.left = Math.max(8, Math.min(vw - r.width - 8, pl.st.x - r.width / 2)) + 'px'; ba.style.top = Math.max(8, Math.min(vh - r.height - 70, pl.st.y + 6)) + 'px';
    ba.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const k = b.getAttribute('data-k'), c = b.getAttribute('data-c'), s = b.getAttribute('data-s');
      if (k === 'x') { fermer(); return; }
      if (k === 'demander') { fermer(); if (demander) demander(pl); else ouvrir('alien'); return; }
      if (k === 'gestes') { vue = vue === 'gestes' ? '' : 'gestes'; peindre(); return; }
      if (k === 'kion') { pl.setKion(!pl.kion); lsS('xb:mc:kion:' + pl.rs, pl.kion ? '1' : null); peindre(); return; }
      if (c) { monde.command('/' + c, pl); if (c === 'auto') lsS('xb:mc:pos:' + pl.rs, null); peindre(); return; }
      if (s != null) { const id = pl.inv[+s]; pl.hold(id && pl.held !== id ? id : null); peindre(); }
    });
    ba.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || !e.target.matches('[data-in]')) return; e.preventDefault(); const t = e.target.value.trim(); if (!t) return;
      const rr = ba.querySelector('[data-r]'); if (/^\/skin\s+[A-Za-z0-9_]{3,16}$/i.test(t)) { lsS('xb:compagnon:mc', t.split(/\s+/)[1]); rr.textContent = '▣ ton skin : ' + pseudo(); arreter(); demarrer(); return; }
      const ct = t.charAt(0) === '/' ? t : '/' + t, nomC = ct.slice(1).split(/\s+/)[0].toLowerCase();
      if (commande && !GESTES.some(g => g[0] === nomC) && !/^(skin|tp|give|hold|say)$/.test(nomC)) { e.target.value = ''; Promise.resolve(commande(ct)).then((r) => { rr.textContent = '▣ ' + (r || ''); }).catch(() => {}); return; }
      rr.textContent = '▣ ' + monde.command(ct, pl); e.target.value = ''; });
    setTimeout(() => { D.addEventListener('pointerdown', function hors(e) { if (!ba) { D.removeEventListener('pointerdown', hors, true); return; } if (!ba.contains(e.target)) { fermer(); D.removeEventListener('pointerdown', hors, true); } }, true); }, 0);
  }
  function remettre(pl) {
    if (lsG('xb:mc:kion:' + pl.rs) === '1') pl.setKion(true);
    const p = lsJ('xb:mc:pos:' + pl.rs); if (p && isFinite(+p.x) && isFinite(+p.y)) { pl.st.creatif = !!p.c; pl.st.x = +p.x * (W.innerWidth || 390); pl.st.y = +p.y * (W.innerHeight || 800); pl.st.auto = false; pl.st.mode = p.c ? 'vole' : 'fall'; pl.st.timer = 1e9; }
  }
  function demarrer() {
    if (monde || attente || !actif() || calme() || moins() || !W.WebGLRenderingContext) return;
    // le skin du boxion (connecté) : relu une fois, gardé ici pour la suite (hors ligne compris)
    const distant = typeof skinDistant === 'function' ? Promise.resolve().then(skinDistant).then((u) => { if (imageOk(u) && u !== lsG('xb:mc:skin:toi')) lsS('xb:mc:skin:toi', u); }).catch(() => {}) : Promise.resolve();
    attente = Promise.race([distant, new Promise((ok) => W.setTimeout(ok, 2500))]).then(() => (W.THREE ? null : js(LABO + '/vendor/js/three.min.js'))).then(() => (W.McWalk ? 0 : js(LABO + '/vendor/mcwalk.js?v=0.99.68'))).then(() => {
      attente = null; if (!actif() || calme()) return;
      const w = W.McWalk.mount({ selector: '[data-perch]', height: 64, floor: 74, names: false, zIndex: 2147482800 });
      w.menuOpen = (pl) => barre(pl, '');
      w.on((ev, pl) => { if (ev === 'pose' && pl) { const st = pl.st; lsS('xb:mc:pos:' + pl.rs, JSON.stringify({ x: +(st.x / (W.innerWidth || 390)).toFixed(4), y: +(st.y / (W.innerHeight || 800)).toFixed(4), c: !!st.creatif })); } if (ev === 'kion' && pl) lsS('xb:mc:kion:' + pl.rs, pl.kion ? '1' : null); });
      const p = pseudo();
      const nomC = (lsG('xb:compagnon:nom') || '').replace(/[<>]/g, '').slice(0, 24);
      const choisi = skinChoisi();
      const pl = choisi ? w.addPlayer({ name: nomC || p || 'toi', tag: nomC || p || 'toi', rs: 'toi', skin: choisi, items: ['ploxion'], held: 'ploxion' })
        : p ? w.addPlayer({ name: nomC || p, tag: nomC || p, rs: 'toi', skin: LABO + '/px/skin/' + p + '.png', items: ['ploxion'], held: 'ploxion' })
        : w.addPlayer({ name: nomC || 'alien', tag: nomC || 'xeroction', rs: 'xeroction', skin: LABO + '/skins/rs-alien.png', items: ['kion'], held: 'kion' });
      pl.ready.catch(() => {}); remettre(pl); monde = w;
    }).catch(() => { attente = null; });
  }
  function arreter() { fermer(); if (monde) { try { monde.destroy(); } catch (e) { /* déjà parti */ } monde = null; } }
  function maj() { if (actif() && !calme() && !moins()) demarrer(); else arreter(); }
  return { maj, demarrer, arreter, monde: () => monde };
}
