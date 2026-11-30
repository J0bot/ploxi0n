// ◇ copie du bion jOSBande3D de RS-1 (le labo : https://labo.j0bot.ch/px/bion-app/jOSBande3D.js, repris le 30.11.2026 : grand format, suivre, vers, devant, la molette, le tsoin redessiné), telle quelle.
// L'app la porte pour que l'accueil du xerion marche hors ligne ; la reprendre : node tools/bions-labo.mjs jOSBande3D (src/app/xer-portion.js la charge).
void 0;
(function(){try{if(document.querySelector('style[data-bion-css="'+"jOSBande3D"+'"]'))return;var s=document.createElement('style');s.setAttribute('data-bion-css',"jOSBande3D");s.textContent="\n  :where(.b3){position:relative;overflow:hidden}   /* spécificité nulle : la place que lui donne le ploxion (absolute, sticky) gagne toujours */\n  .b3{touch-action:none;user-select:none;-webkit-user-select:none}\n  .b3__scene{position:absolute;inset:0;perspective:720px;perspective-origin:50% 45%}\n  .b3__piv{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d}\n  .b3__c{position:absolute;background:none!important;border:1px solid rgba(251,241,246,.24)!important;border-radius:0!important;box-shadow:none!important;color:rgba(251,241,246,.6);\n    transform-style:preserve-3d;padding:0!important;margin:0;cursor:pointer;font:600 8.5px ui-monospace,Menlo,monospace;letter-spacing:.1em;backface-visibility:hidden;min-height:0;outline:0}\n  .b3__c::before,.b3__c::after{content:\"\";position:absolute;pointer-events:none;border:1px solid rgba(251,241,246,.5)}\n  .b3__c::before{inset:4px;transform:translateZ(8px)}\n  .b3__c::after{inset:8px;transform:translateZ(16px);border-color:#fbf1f6}\n  .b3__c > svg{position:absolute;left:50%;top:9px;width:24px;height:24px;margin-left:-12px;transform:translateZ(19px)}\n  .b3__c > span{position:absolute;left:2px;right:2px;bottom:8px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transform:translateZ(19px);text-transform:uppercase}\n  .b3__c.on{color:#79d9a2;border-color:#79d9a2!important}.b3__c.on::before{border-color:rgba(121,217,162,.45)}.b3__c.on::after{border-color:#79d9a2}\n  .b3__c.plus{color:#a597cf;border-color:rgba(165,151,207,.45)!important}.b3__c.plus::before{border-color:rgba(165,151,207,.45)}.b3__c.plus::after{border-color:#a597cf}\n  .b3__c.plus.on{color:#79d9a2}\n  .b3__c:focus-visible{outline:1px dashed #79d9a2;outline-offset:3px}\n  .b3__c > b.b3__ic{position:absolute;left:0;right:0;top:10px;text-align:center;font:400 22px/1 ui-sans-serif,system-ui,sans-serif;transform:translateZ(19px)}\n  /* (29.11, RS-7 après l'essai : « il est tout petit et on arrive rien à reconnaître ») : le grand format, 3 × 3 cases, le nom entier, l'icône du ploxion */\n  /* (29.11, dans le trou des koins) les koins se taisent : un glyphe seul, le nom seulement sur la case de devant */\n  .b3--devant .b3__c:not(.on) > span{display:none}\n  .b3--devant .b3__c:not(.on) > svg{top:50%;margin-top:-13px;width:26px;height:26px;margin-left:-13px}\n  .b3--devant .b3__c.on > span{font-size:9.5px}\n  .b3--grand .b3__c > svg{top:14px;width:34px;height:34px;margin-left:-17px}\n  .b3--grand .b3__c > b.b3__ic{top:13px;font-size:34px}\n  .b3--grand .b3__c > span{font:600 11px/1.15 ui-sans-serif,system-ui,sans-serif;letter-spacing:0;text-transform:none;white-space:normal;max-height:2.35em;bottom:9px;left:6px;right:6px}\n";document.head.appendChild(s);}catch(e){}})();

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
    // le TSOIN, dessiné par RS-7 (29.11 : « c'est ça un tsoin ») : le cadre aux côtés courbés, les triangles emboîtés, le point au centre
    sablier: '<path d="M4.2 1H19.8Q12 12 19.8 23H4.2Q12 12 4.2 1Z"/><path d="M6.8 2.4H17.2L12 9.6Z"/><path d="M9.6 3.6H14.4L12 7.2Z" stroke-opacity=".6"/><path d="M6.8 21.6H17.2L12 14.4Z"/><path d="M9.6 20.4H14.4L12 16.8Z" stroke-opacity=".6"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="12" r=".6" stroke-opacity=".6"/>',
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
  // (29.11, RS-7 « il faut que tu puisses analyser mon tsoin d'utilisation de xer ») : chaque geste de la bande est noté dans le tsoin en cours (jOSTsoin)
  function noter(k, d, x) { try { if (window.jOSTsoin && window.jOSTsoin.mark) window.jOSTsoin.mark(k, d, x); } catch (e) {} }
  var vivantes = {};   // nom → la bande montée (pour rejouer un glissé : xb.xerGeste)

  function monter(el, o) {
    o = o || {}; var forme = o.forme || 'cylindre', mort = false;
    var ong = (o.onglets || []).slice(); if (o.plus !== false) ong.push({ id: '+', n: '+', g: 'plus', plus: true });
    ong.forEach(function (x) { if (!x.plus) { x.koins = (x.koins && x.koins.length ? x.koins.slice() : [{ id: '', n: x.n, g: x.g }]); if (o.plus !== false) x.koins.push({ id: '+', n: '+', g: 'plus', plus: true }); } });
    var N = ong.length, W = o.case || (o.grand ? 96 : 62), H = Math.round(W * 1.08), C = o.colonnes != null ? o.colonnes : (o.grand ? 1 : 2), RW = o.rangees != null ? o.rangees : 1;
    var ia = Math.max(0, ong.findIndex(function (x) { return x.id === o.actif; })), a = ia, s = 0;
    if (o.koin != null && ong[ia] && ong[ia].koins) s = Math.max(0, ong[ia].koins.findIndex(function (k) { return k.id === o.koin; }));
    el.classList.add('b3'); if (o.grand) el.classList.add('b3--grand'); if (o.etiquettes === 'devant') el.classList.add('b3--devant'); if (o.hauteur) el.style.height = o.hauteur + 'px';
    el.innerHTML = '<div class="b3__scene"><div class="b3__piv"></div></div>';
    var piv = el.querySelector('.b3__piv'), cases = [];
    function caseDe(html, cls) { var b = document.createElement('button'); b.type = 'button'; b.className = 'b3__c' + (cls ? ' ' + cls : ''); b.style.cssText = 'left:' + (-W / 2) + 'px;top:' + (-H / 2) + 'px;width:' + W + 'px;height:' + H + 'px'; b.innerHTML = html; piv.appendChild(b); return b; }
    function construire() {
      piv.innerHTML = ''; cases = [];
      if (forme !== 'donut') ong.forEach(function (x, i) { var b = caseDe((x.ic && !x.plus ? '<b class="b3__ic">' + esc(x.ic) + '</b>' : svg(x.g)) + '<span>' + esc(x.plus ? '＋' : x.n) + '</span>', x.plus ? 'plus' : ''); b.__i = i; b.setAttribute('aria-label', x.plus ? 'ajouter' : x.n); cases.push(b); });
      else for (var dc = -C - 1; dc <= C + 1; dc++) for (var dr = -RW; dr <= RW; dr++) { var b = caseDe('', ''); b.__dc = dc; b.__dr = dr; cases.push(b); }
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
        var RG = o.grand ? W * 3.45 : 250, rt = o.grand ? W * 1.5 : 92, pc = o.grand ? 19 : 20, pr = o.grand ? 44 : 38, fa = a - Math.round(a), fs = s - Math.round(s);
        piv.style.transform = 'translateZ(' + (-(RG + rt)) + 'px)';
        cases.forEach(function (b) {
          var col = mod(Math.round(a) + b.__dc, N), x = ong[col], row = Math.round(s) + b.__dr, k = x.plus ? x : x.koins[mod(row, x.koins.length)];
          b.__col = col; b.__row = row;
          var lab = k.plus ? '＋' : (b.__dr === 0 && !k.id ? x.n : k.n), ic = !k.plus && k.ic ? k.ic : '', cle = (k.g || x.g) + '|' + ic + '|' + lab + '|' + x.id;   // la colonne aussi : une app présente dans deux colonnes ne garde pas l'étiquette de l'autre
          if (b.__cle !== cle) { b.__cle = cle; b.innerHTML = (ic ? '<b class="b3__ic">' + esc(ic) + '</b>' : svg(k.plus ? 'plus' : (k.g || x.g))) + '<span>' + esc(lab) + '</span>'; b.setAttribute('aria-label', k.plus ? 'ajouter' : (x.n + (k.id ? ' · ' + k.n : ''))); }
          b.className = 'b3__c' + (k.plus ? ' plus' : '') + (b.__dc === 0 && b.__dr === 0 && Math.abs(fa) < .5 && Math.abs(fs) < .5 ? ' on' : '');
          b.style.transform = 'rotateY(' + ((b.__dc - fa) * pc) + 'deg) translateZ(' + RG + 'px) rotateX(' + (-(b.__dr - fs) * pr) + 'deg) translateZ(' + rt + 'px)';
          var bord = Math.max(Math.abs(b.__dc - fa) / (C + 0.6), Math.abs(b.__dr - fs) / (RW + 0.6)); b.style.opacity = Math.max(0, 1 - bord * bord); b.style.pointerEvents = bord > 0.8 ? 'none' : '';
        });
      }
    }
    var anim = 0;
    function aller(cA, cS, fin) {
      cancelAnimationFrame(anim); var a0 = a, s0 = s, t0 = 0;
      if (reduit) { if (cA != null) a = cA; if (cS != null) s = cS; poser(); if (fin) fin(); annoncer(); return; }
      (function pas(ts) { if (mort) return; if (!t0) t0 = ts; var u = Math.min(1, (ts - t0) / 300), e = 1 - Math.pow(1 - u, 3);
        if (cA != null) a = a0 + (cA - a0) * e; if (cS != null) s = s0 + (cS - s0) * e; poser(); if (u < 1) anim = requestAnimationFrame(pas); else { if (fin) fin(); annoncer(); } })(performance.now());
    }
    // (29.11, RS-7 sur le trippion : « ça change pas, ça reste bloqué ») o.suivre(ongletId, koinId) : appelé quand la bande S'ARRÊTE sur une autre case
    // (380 ms après), pour que ce qu'il y a au-dessus suive sans toucher ; jamais pour le « + » ; le toucher sur la case de devant reste o.choisir
    function devantObj() { var x = ong[mod(Math.round(a), N)]; if (!x) return null; var k = forme === 'donut' && x.koins ? x.koins[mod(Math.round(s), x.koins.length)] : null; return { onglet: x.id, koin: k ? (k.id || null) : null, plus: !!(x.plus || (k && k.plus)) }; }
    var suivi = null, suivT = 0;
    function cleDevant() { var d = devantObj(); return d ? d.onglet + '\u0000' + d.koin : ''; }
    function annoncer() { if (!o.suivre) return; var c = cleDevant(); if (c === suivi) return; suivi = c; clearTimeout(suivT);
      suivT = setTimeout(function () { var d = devantObj(); if (mort || !d || d.plus || cleDevant() !== c) return; try { o.suivre(d.onglet, d.koin); } catch (e) {} }, 380); }
    function devantNom() { var x = ong[mod(Math.round(a), N)]; if (!x) return ''; if (x.plus) return '+'; var k = forme === 'donut' ? x.koins[mod(Math.round(s), x.koins.length)] : null; return x.n + (k ? ' · ' + (k.plus ? '+' : k.n) : ''); }
    function choisirDevant() {
      var x = ong[mod(Math.round(a), N)];
      noter('xer.choix', (o.nom || 'bande') + ' ' + forme + ' : ' + devantNom(), { bande: o.nom || '', forme: forme });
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
    function up() { if (!actif) return; actif = false; if (bouge) { var da = Math.round(a) - Math.round(a0), ds = Math.round(s) - Math.round(s0); aller(Math.round(a), forme === 'donut' ? Math.round(s) : null, null);
      noter('xer.geste', (o.nom || 'bande') + ' ' + forme + ' : ' + (da ? (da > 0 ? '→' : '←') + Math.abs(da) : '') + (ds ? (ds > 0 ? '↓' : '↑') + Math.abs(ds) : '') + (da || ds ? '' : 'rien') + ' → ' + devantNom(), { bande: o.nom || '', forme: forme, da: da, ds: ds });
      try { if (window.xb && window.xb.noter && (da || ds)) window.xb.noter('xerGeste', [o.nom || '', da, ds]); } catch (e) {} }   // la console xb : le glissé est rejouable
      setTimeout(function () { bouge = false; }, 30); }
    el.addEventListener('pointerdown', dn); window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    el.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.b3__c'); if (!b || bouge) return; e.preventDefault(); e.stopPropagation();
      if (forme !== 'donut') { var d = ecart(b.__i, a, N); if (Math.abs(d) < 0.5) return choisirDevant(); aller(a + d, null, choisirDevant); }
      else { if (b.__dc === 0 && b.__dr === 0) return choisirDevant(); aller(Math.round(a) + b.__dc, Math.round(s) + b.__dr, choisirDevant); }
    });
    el.addEventListener('keydown', function (e) {
      var k = e.key, da = 0, ds = 0; if (k === 'ArrowLeft' || k === 'ArrowRight') { da = k === 'ArrowRight' ? 1 : -1; aller(Math.round(a) + da, null, null); }
      else if (forme === 'donut' && (k === 'ArrowUp' || k === 'ArrowDown')) { ds = k === 'ArrowDown' ? 1 : -1; aller(null, Math.round(s) + ds, null); }
      else if (k === 'Enter') choisirDevant(); else return; e.preventDefault();
      if (da || ds) { noter('xer.geste', (o.nom || 'bande') + ' ' + forme + ' : ' + (da ? (da > 0 ? '→' : '←') + '1' : '') + (ds ? (ds > 0 ? '↓' : '↑') + '1' : '') + ' (clavier) → ' + devantNom(), { bande: o.nom || '', forme: forme, da: da, ds: ds });
        try { if (window.xb && window.xb.noter) window.xb.noter('xerGeste', [o.nom || '', da, ds]); } catch (e2) {} } });
    // (29.11, RS-7 « faut que ça soit utilisable avec la souris, genre le clavier aussi, pck quand on scroll il faut pouvoir utiliser ça, et quand on utilise le
    // bouton de scroll droite et gauche ça doit marcher ») LA MOLETTE : vertical = le tube (en donut) ou l'anneau ; horizontal (les boutons gauche / droite de
    // la molette, le pavé, Maj + molette) = l'anneau ; un cran par geste (40 px cumulés), pas plus d'un cran toutes les 120 ms (le pavé tactile reste doux)
    var roue = { x: 0, y: 0, t: 0, d: 0 };
    el.addEventListener('wheel', function (e) {
      var dx = e.deltaX, dy = e.deltaY, t = Date.now(); if (e.deltaMode === 1) { dx *= 32; dy *= 32; } else if (e.deltaMode === 2) { dx *= 400; dy *= 400; }
      if (e.shiftKey && !dx) { dx = dy; dy = 0; }
      if (forme !== 'donut' && !dx) { dx = dy; dy = 0; }
      e.preventDefault(); if (t - roue.d > 300) { roue.x = 0; roue.y = 0; } roue.d = t; roue.x += dx; roue.y += dy;
      if (t - roue.t < 120) return;
      var da = Math.abs(roue.x) >= 40 ? (roue.x > 0 ? 1 : -1) : 0, ds = forme === 'donut' && Math.abs(roue.y) >= 40 ? (roue.y > 0 ? 1 : -1) : 0;
      if (!da && !ds) return; roue.t = t; roue.x = 0; roue.y = 0;
      aller(da ? Math.round(a) + da : null, ds ? Math.round(s) + ds : null, null);
      noter('xer.geste', (o.nom || 'bande') + ' ' + forme + ' : ' + (da ? (da > 0 ? '→' : '←') + '1' : '') + (ds ? (ds > 0 ? '↓' : '↑') + '1' : '') + ' (molette) → ' + devantNom(), { bande: o.nom || '', forme: forme, da: da, ds: ds });
      try { if (window.xb && window.xb.noter) window.xb.noter('xerGeste', [o.nom || '', da, ds]); } catch (e2) {}   // (29.11, RS-7 « sur ordi enregistrer un tsoin fonctionne pas ») : la molette aussi dans le tsoin xb
    }, { passive: false });
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
    var moi = { tourner: function (da, ds) { aller(Math.round(a) + (da || 0), forme === 'donut' ? Math.round(s) + (ds || 0) : null, null); } }; if (o.nom) vivantes[o.nom] = moi;
    construire(); poser(); suivi = cleDevant(); noter('xer.bande', (o.nom || 'bande') + ' ' + forme + ' : ' + N + ' onglets, devant ' + devantNom(), { bande: o.nom || '', forme: forme });
    return {
      forme: function (f) { forme = f; construire(); poser(); },
      // aller vers un onglet (et un de ses koins) : le chemin le plus court sur chaque boucle ; rend vrai si trouvé
      vers: function (ongletId, koinId) { var i = ong.findIndex(function (x) { return x.id === ongletId; }); if (i < 0) return false; var cs = null;
        if (forme === 'donut' && koinId != null && ong[i].koins) { var j = ong[i].koins.findIndex(function (k) { return k.id === koinId; }); if (j >= 0) cs = s + ecart(j, s, ong[i].koins.length); }
        aller(a + ecart(i, a, N), cs, null); return true; },
      devant: devantObj,
      detruire: function () { if (o.nom && vivantes[o.nom] === moi) delete vivantes[o.nom]; mort = true; cancelAnimationFrame(anim); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); el.innerHTML = ''; el.classList.remove('b3'); }
    };
  }
  window.jOSBande3D = { monter: monter, G: G, tourner: function (nom, da, ds) { var b = vivantes[nom]; if (b) b.tourner(da, ds); return !!b; } };
})();
;
