// ◇ copie du bion jOSBande3D de RS-1 (le labo : https://labo.j0bot.ch/px/bion-app/jOSBande3D.js, pris le 29.11.2026), telle quelle.
// L'app la porte pour que l'accueil du xerion marche hors ligne ; la reprendre : node tools/bions-labo.mjs jOSBande3D (src/app/xer-portion.js la charge).
void 0;
(function(){try{if(document.querySelector('style[data-bion-css="'+"jOSBande3D"+'"]'))return;var s=document.createElement('style');s.setAttribute('data-bion-css',"jOSBande3D");s.textContent="\n  :where(.b3){position:relative;overflow:hidden}   /* spécificité nulle : la place que lui donne le ploxion (absolute, sticky) gagne toujours */\n  .b3{touch-action:none;user-select:none;-webkit-user-select:none}\n  .b3__scene{position:absolute;inset:0;perspective:720px;perspective-origin:50% 45%}\n  .b3__piv{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d}\n  .b3__c{position:absolute;background:none!important;border:1px solid rgba(251,241,246,.24)!important;border-radius:0!important;box-shadow:none!important;color:rgba(251,241,246,.6);\n    transform-style:preserve-3d;padding:0!important;margin:0;cursor:pointer;font:600 8.5px ui-monospace,Menlo,monospace;letter-spacing:.1em;backface-visibility:hidden;min-height:0;outline:0}\n  .b3__c::before,.b3__c::after{content:\"\";position:absolute;pointer-events:none;border:1px solid rgba(251,241,246,.5)}\n  .b3__c::before{inset:4px;transform:translateZ(8px)}\n  .b3__c::after{inset:8px;transform:translateZ(16px);border-color:#fbf1f6}\n  .b3__c > svg{position:absolute;left:50%;top:9px;width:24px;height:24px;margin-left:-12px;transform:translateZ(19px)}\n  .b3__c > span{position:absolute;left:2px;right:2px;bottom:8px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transform:translateZ(19px);text-transform:uppercase}\n  .b3__c.on{color:#79d9a2;border-color:#79d9a2!important}.b3__c.on::before{border-color:rgba(121,217,162,.45)}.b3__c.on::after{border-color:#79d9a2}\n  .b3__c.plus{color:#a597cf;border-color:rgba(165,151,207,.45)!important}.b3__c.plus::before{border-color:rgba(165,151,207,.45)}.b3__c.plus::after{border-color:#a597cf}\n  .b3__c.plus.on{color:#79d9a2}\n  .b3__c:focus-visible{outline:1px dashed #79d9a2;outline-offset:3px}\n";document.head.appendChild(s);}catch(e){}})();

;
(function () {
  'use strict';
  if (window.jOSBande3D) return;
  // ses glyphes (le carnet, le Figma) : une case = un glyphe, jamais une icône générique
  var G = {
    wormion: '<circle cx="12" cy="12" r="10.5"/><circle cx="12" cy="12" r="6" stroke-opacity=".6"/><circle cx="12" cy="12" r="2" stroke-opacity=".4"/>',
    portion: '<rect x="1.5" y="1.5" width="21" height="21"/><rect x="6" y="6" width="12" height="12" stroke-opacity=".6"/><rect x="10" y="10" width="4" height="4" stroke-opacity=".4"/>',
    koins: '<path d="M1.5 1.5V22.5H22.5Z"/><path d="M22.5 22.5V1.5H1.5Z" stroke-opacity=".6"/>',
    ion: '<path d="M12 1.5L22 20.5H2L12 6L18.5 17.5H5.5L12 10.5L14.5 15H9.5"/>',
    sablier: '<path d="M2.5 1.5H21.5L12 12Z"/><path d="M12 12L21.5 22.5H2.5Z"/><path d="M7 3.5H17L12 9Z" stroke-opacity=".5"/>',
    trion: '<path d="M12 1.5L22.5 21H1.5Z"/><path d="M12 8L18 18.5H6Z" stroke-opacity=".6"/>',
    losange: '<path d="M12 1L23 12L12 23L1 12Z"/><path d="M12 6L18 12L12 18L6 12Z" stroke-opacity=".6"/>',
    x: '<path d="M1.5 1.5L12 12L22.5 1.5M1.5 22.5L12 12L22.5 22.5"/><path d="M1.5 1.5V22.5M22.5 1.5V22.5" stroke-opacity=".35"/>',
    plus: '<path d="M12 2.5V21.5M2.5 12H21.5"/><path d="M1.5 1.5H6.5M1.5 1.5V6.5M22.5 22.5H17.5M22.5 22.5V17.5" stroke-opacity=".5"/>',
    page: '<rect x="3.5" y="2.5" width="17" height="19"/><path d="M7 8H17M7 12H17M7 16H13" stroke-opacity=".6"/>'
  };
  function svg(g) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.1">' + (G[g] || G.portion) + '</svg>'; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mod(x, n) { return ((x % n) + n) % n; }
  function ecart(i, x, n) { return mod(i - x + n / 2, n) - n / 2; }
  var reduit = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function monter(el, o) {
    o = o || {}; var forme = o.forme || 'cylindre', mort = false;
    var ong = (o.onglets || []).slice(); if (o.plus !== false) ong.push({ id: '+', n: '+', g: 'plus', plus: true });
    ong.forEach(function (x) { if (!x.plus) { x.koins = (x.koins && x.koins.length ? x.koins.slice() : [{ id: '', n: x.n, g: x.g }]); if (o.plus !== false) x.koins.push({ id: '+', n: '+', g: 'plus', plus: true }); } });
    var N = ong.length, W = o.case || 62, H = Math.round(W * 1.08);
    var ia = Math.max(0, ong.findIndex(function (x) { return x.id === o.actif; })), a = ia, s = 0;
    if (o.koin != null && ong[ia] && ong[ia].koins) s = Math.max(0, ong[ia].koins.findIndex(function (k) { return k.id === o.koin; }));
    el.classList.add('b3'); if (o.hauteur) el.style.height = o.hauteur + 'px';
    el.innerHTML = '<div class="b3__scene"><div class="b3__piv"></div></div>';
    var piv = el.querySelector('.b3__piv'), cases = [];
    function caseDe(html, cls) { var b = document.createElement('button'); b.type = 'button'; b.className = 'b3__c' + (cls ? ' ' + cls : ''); b.style.cssText = 'left:' + (-W / 2) + 'px;top:' + (-H / 2) + 'px;width:' + W + 'px;height:' + H + 'px'; b.innerHTML = html; piv.appendChild(b); return b; }
    function construire() {
      piv.innerHTML = ''; cases = [];
      if (forme !== 'donut') ong.forEach(function (x, i) { var b = caseDe(svg(x.g) + '<span>' + esc(x.plus ? '＋' : x.n) + '</span>', x.plus ? 'plus' : ''); b.__i = i; b.setAttribute('aria-label', x.plus ? 'ajouter' : x.n); cases.push(b); });
      else for (var dc = -2; dc <= 2; dc++) for (var dr = -1; dr <= 1; dr++) { var b = caseDe('', ''); b.__dc = dc; b.__dr = dr; cases.push(b); }
    }
    function poser() {
      if (mort) return; var f = mod(Math.round(a), N);
      if (forme === 'plat') {
        piv.style.transform = 'none';
        cases.forEach(function (b) { var d = ecart(b.__i, a, N); b.style.transform = 'translateX(' + (d * (W + 14)) + 'px) translateZ(' + (-Math.abs(d) * 16) + 'px) rotateY(' + (-d * 10) + 'deg)'; b.style.opacity = Math.abs(d) > 2.4 ? 0 : 1; b.style.pointerEvents = Math.abs(d) > 2.4 ? 'none' : ''; b.classList.toggle('on', b.__i === f); });
      } else if (forme === 'cylindre') {
        var pas = 360 / Math.max(N, 9), r = Math.max(110, (W + 10) / (2 * Math.sin(Math.PI / Math.max(N, 9))));
        piv.style.transform = 'translateZ(' + (-r) + 'px) rotateX(-8deg)';
        cases.forEach(function (b) { var d = ecart(b.__i, a, N); b.style.transform = 'rotateY(' + (d * pas) + 'deg) translateZ(' + r + 'px)'; var v = Math.cos(d * pas * Math.PI / 180);
          b.style.opacity = v < 0.05 ? 0 : 0.25 + 0.75 * v; b.style.pointerEvents = v < 0.4 ? 'none' : ''; b.classList.toggle('on', b.__i === f); });
      } else {
        // le tore : le grand anneau (les apps, en x), le tube (les koins de l'app, en y) ; 5 × 3 cases, tout le reste revient par les bords
        var RG = 250, rt = 92, fa = a - Math.round(a), fs = s - Math.round(s);
        piv.style.transform = 'translateZ(' + (-(RG + rt)) + 'px)';
        cases.forEach(function (b) {
          var col = mod(Math.round(a) + b.__dc, N), x = ong[col], row = Math.round(s) + b.__dr, k = x.plus ? x : x.koins[mod(row, x.koins.length)];
          b.__col = col; b.__row = row;
          var lab = k.plus ? '＋' : (b.__dr === 0 && !k.id ? x.n : k.n), cle = (k.g || x.g) + '|' + lab;
          if (b.__cle !== cle) { b.__cle = cle; b.innerHTML = svg(k.plus ? 'plus' : (k.g || x.g)) + '<span>' + esc(lab) + '</span>'; b.setAttribute('aria-label', k.plus ? 'ajouter' : (x.n + (k.id ? ' · ' + k.n : ''))); }
          b.className = 'b3__c' + (k.plus ? ' plus' : '') + (b.__dc === 0 && b.__dr === 0 && Math.abs(fa) < .5 && Math.abs(fs) < .5 ? ' on' : '');
          b.style.transform = 'rotateY(' + ((b.__dc - fa) * 20) + 'deg) translateZ(' + RG + 'px) rotateX(' + (-(b.__dr - fs) * 38) + 'deg) translateZ(' + rt + 'px)';
          var bord = Math.max(Math.abs(b.__dc - fa) / 2.6, Math.abs(b.__dr - fs) / 1.6); b.style.opacity = Math.max(0, 1 - bord * bord); b.style.pointerEvents = bord > 0.8 ? 'none' : '';
        });
      }
    }
    var anim = 0;
    function aller(cA, cS, fin) {
      cancelAnimationFrame(anim); var a0 = a, s0 = s, t0 = 0;
      if (reduit) { if (cA != null) a = cA; if (cS != null) s = cS; poser(); if (fin) fin(); return; }
      (function pas(ts) { if (mort) return; if (!t0) t0 = ts; var u = Math.min(1, (ts - t0) / 300), e = 1 - Math.pow(1 - u, 3);
        if (cA != null) a = a0 + (cA - a0) * e; if (cS != null) s = s0 + (cS - s0) * e; poser(); if (u < 1) anim = requestAnimationFrame(pas); else if (fin) fin(); })(performance.now());
    }
    function choisirDevant() {
      var x = ong[mod(Math.round(a), N)];
      if (x.plus) { if (o.plus) o.plus(null); return; }
      var k = forme === 'donut' ? x.koins[mod(Math.round(s), x.koins.length)] : null;
      if (k && k.plus) { if (o.plus) o.plus(x.id); return; }
      if (o.choisir) o.choisir(x.id, k ? (k.id || null) : null);
    }
    // le doigt : gauche / droite fait tourner ; en donut, haut / bas aussi (et en diagonale) ; un toucher sur une case va vers elle, sur celle de devant la choisit
    var x0 = 0, y0 = 0, a0 = 0, s0 = 0, actif = false, bouge = false;
    function dn(e) { actif = true; bouge = false; x0 = e.clientX; y0 = e.clientY; a0 = a; s0 = s; cancelAnimationFrame(anim); }
    function mv(e) { if (!actif) return; var dx = e.clientX - x0, dy = e.clientY - y0; if (!bouge && Math.hypot(dx, dy) > 8) bouge = true; if (!bouge) return;
      a = a0 - dx / (W + 8); if (forme === 'donut') s = s0 - dy / 64; poser(); }
    function up() { if (!actif) return; actif = false; if (bouge) aller(Math.round(a), forme === 'donut' ? Math.round(s) : null, null); setTimeout(function () { bouge = false; }, 30); }
    el.addEventListener('pointerdown', dn); window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    el.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.b3__c'); if (!b || bouge) return; e.preventDefault(); e.stopPropagation();
      if (forme !== 'donut') { var d = ecart(b.__i, a, N); if (Math.abs(d) < 0.5) return choisirDevant(); aller(a + d, null, choisirDevant); }
      else { if (b.__dc === 0 && b.__dr === 0) return choisirDevant(); aller(Math.round(a) + b.__dc, Math.round(s) + b.__dr, choisirDevant); }
    });
    el.addEventListener('keydown', function (e) {
      var k = e.key; if (k === 'ArrowLeft' || k === 'ArrowRight') aller(Math.round(a) + (k === 'ArrowRight' ? 1 : -1), null, null);
      else if (forme === 'donut' && (k === 'ArrowUp' || k === 'ArrowDown')) aller(null, Math.round(s) + (k === 'ArrowDown' ? 1 : -1), null);
      else if (k === 'Enter') choisirDevant(); else return; e.preventDefault(); });
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
    construire(); poser();
    return {
      forme: function (f) { forme = f; construire(); poser(); },
      detruire: function () { mort = true; cancelAnimationFrame(anim); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); el.innerHTML = ''; el.classList.remove('b3'); }
    };
  }
  window.jOSBande3D = { monter: monter, G: G };
})();
;
