// @bion fondu — le fondu enchaîné entre deux sons : celui qui part s'efface pendant que le suivant monte (12 s) | api: creerFondu, volumeLibre, memeOrigine, brancherLecteurLabo
// ∿ (0.99.96, RS-7 : « y a pas le fondu entre les sons, moi je veux un fondu de 12 secondes pour la transition entre les sons »).
// Le lecteur garde son <audio> et sa file (celui du labo, jOSMusique ; le hors-ligne) : à D secondes de la fin, un FANTÔME (un <audio> neuf,
// calé à la même seconde) reprend le son qui part et s'efface ; le lecteur passe au suivant sur son <audio>, qui monte.
//   - Android, le web : le volume d'un <audio> se règle : deux rampes de volume.
//   - iPhone : le volume d'un <audio> ne se règle PAS (iOS le laisse aux boutons). Les fantômes passent par Web Audio (un gain chacun) : le son
//     qui arrive joue aussi sur un fantôme qui monte, l'<audio> du lecteur reste muet pendant le fondu puis reprend la main, calé dessus.
//     Web Audio ne lit que la même origine (sinon, du silence) : les sons gardés sur le téléphone (capacitor://, blob:). Un son du réseau sans
//     CORS garde la transition d'avant. Si iOS coupe l'AudioContext (l'arrière-plan), le fondu s'arrête net et l'<audio> reprend : jamais de silence.
// Le lecteur du labo peut avoir son propre fondu (RS-1, calé sur le beat) : s'il expose M.fondu (une fonction), on n'y touche pas.

/** le volume d'un <audio> se règle-t-il ici ? (non sur iPhone : il reste à 1) */
export function volumeLibre(W = globalThis.window) {
  try { const a = W.document.createElement('audio'); a.volume = 0.5; return Math.abs(a.volume - 0.5) < 0.01; } catch (e) { return false; }
}
/** Web Audio peut-il lire ce son ? (la même origine, un blob:, un data:) */
export function memeOrigine(src, W = globalThis.window) {
  try { const u = new URL(src, W.location.href); return u.protocol === 'blob:' || u.protocol === 'data:' || u.origin === W.location.origin; } catch (e) { return false; }
}

/** libre : forcer le chemin (true : les volumes ; false : Web Audio) ; contexte() → un AudioContext (sinon le nôtre, créé au premier fondu) */
export function creerFondu({ W = globalThis.window, libre = null, contexte = null } = {}) {
  const LIBRE = libre == null ? volumeLibre(W) : !!libre;
  let ctx = null, cours = null;
  const t = () => Date.now() / 1000;
  function audioCtx() {
    if (contexte) return contexte();
    if (!ctx) { const AC = W.AudioContext || W.webkitAudioContext; if (AC) { try { ctx = new AC(); } catch (e) { ctx = null; } } }
    return ctx;
  }

  /** un fantôme : un <audio> neuf qui joue src à partir de temps(), calé ; → Promise<voix | null> */
  function fantome(src, temps, v0, ac) {
    return new Promise((ok) => {
      const A = (W.Audio && W.Audio.vrai) || W.Audio; let g;   // l'Audio d'origine : src est déjà l'adresse jouable
      try { g = new A(); } catch (e) { ok(null); return; }
      g.preload = 'auto'; let gain = null, fini = false;
      if (ac) { try { const n = ac.createMediaElementSource(g); gain = ac.createGain(); gain.gain.value = v0; n.connect(gain); gain.connect(ac.destination); } catch (e) { ok(null); return; } }
      else g.volume = v0;
      const voix = {
        el: g,
        regler(v) { v = Math.max(0, Math.min(1, v)); if (!gain) { g.volume = v; return; } try { gain.gain.cancelScheduledValues(ac.currentTime); gain.gain.setValueAtTime(v, ac.currentTime); } catch (e) { gain.gain.value = v; } },
        /** la rampe dans le fil audio (Web Audio) : elle continue même si les minuteries dorment ; → false sans Web Audio */
        rampe(v, s) { if (!gain) return false; try { const n = ac.currentTime; gain.gain.cancelScheduledValues(n); gain.gain.setValueAtTime(gain.gain.value, n); gain.gain.linearRampToValueAtTime(v, n + s); return true; } catch (e) { return false; } },
        fin() { if (fini) return; fini = true; try { g.pause(); } catch (e) { /* */ } try { g.removeAttribute('src'); g.load(); } catch (e) { /* */ } if (gain) { try { gain.disconnect(); } catch (e) { /* */ } } }
      };
      const rate = W.setTimeout(() => { voix.fin(); ok(null); }, 4000);
      g.addEventListener('error', () => { W.clearTimeout(rate); voix.fin(); ok(null); });
      g.addEventListener('canplay', function prete() {
        g.removeEventListener('canplay', prete);
        try { g.currentTime = Math.max(0, temps() + 0.08); } catch (e) { /* */ }
        Promise.resolve(g.play()).then(() => {
          const d = temps() - g.currentTime; if (Math.abs(d) > 0.06) { try { g.currentTime = Math.max(0, g.currentTime + d + 0.02); } catch (e) { /* */ } }   // recalé une fois
          W.clearTimeout(rate); ok(voix);
        }, () => { W.clearTimeout(rate); voix.fin(); ok(null); });
      });
      g.src = src;
    });
  }

  function arreter(c) {
    if (!c || c.fini) return; c.fini = true; const { el, base } = c;
    W.clearInterval(c.tic); for (const [ev, f] of c.ecoutes) el.removeEventListener(ev, f);
    for (const v of c.voix) v.fin();
    if (LIBRE) { try { el.volume = base; } catch (e) { /* */ } } else el.muted = false;
    if (cours === c) cours = null;
  }

  /**
   * à D secondes de la fin de el : le fondu. avancer() fait passer le lecteur au suivant (sur el, sa file à lui).
   * → Promise<boolean> : false = rien n'a bougé, le lecteur fait sa transition d'avant
   */
  async function enchainer({ el, D = 12, avancer } = {}) {
    if (cours || !el || typeof avancer !== 'function') return false;
    const src = el.currentSrc || el.src; if (!src || el.paused) return false;
    let ac = null;
    if (!LIBRE) {
      if (!memeOrigine(src, W)) return false;
      ac = audioCtx(); if (!ac) return false;
      if (ac.state !== 'running') { try { await ac.resume(); } catch (e) { /* */ } }
      if (ac.state !== 'running') return false;
    }
    const base = LIBRE ? (el.volume || 1) : 1, duree = Math.max(1, +D || 12);
    const c = cours = { el, base, fini: false, voix: [], ecoutes: [], tic: 0, arrive: false, tArrive: 0 };
    // 1. le fantôme du son qui part, calé sur lui, encore muet
    const g1 = await fantome(src, () => el.currentTime, 0, ac);
    if (!g1 || el.paused || c.fini) { if (g1) g1.fin(); if (cours === c) cours = null; return false; }
    c.voix.push(g1);
    // 2. la passation : le fantôme parle, l'<audio> du lecteur se tait et passe au suivant
    g1.regler(base);
    if (LIBRE) el.volume = 0; else el.muted = true;
    const t0 = t(), finir = () => arreter(c);
    const ecouter = (ev, f) => { el.addEventListener(ev, f); c.ecoutes.push([ev, f]); };
    const rampe1 = g1.rampe(0, duree);
    try { avancer(); } catch (e) { finir(); return false; }
    // 3. le son qui arrive : l'<audio> qui monte (son volume) ; sur iPhone, un second fantôme qui monte, l'<audio> muet jusqu'au bout
    ecouter('playing', async () => {
      if (c.fini || c.arrive) return; c.arrive = true; c.tArrive = t();
      if (LIBRE) return;
      const s2 = el.currentSrc || el.src, reste = t0 + duree - t();
      if (reste < 0.5 || !memeOrigine(s2, W)) { el.muted = false; return; }   // un son du réseau : il arrive plein, l'autre s'efface quand même
      const g2 = await fantome(s2, () => el.currentTime, 0, ac);
      if (c.fini) { if (g2) g2.fin(); return; }
      if (!g2) { el.muted = false; return; }
      c.voix.push(g2); g2.rampe(1, Math.max(0.3, t0 + duree - t()));
    });
    ecouter('pause', () => { if (c.arrive && el.paused) finir(); });          // tu as mis en pause : tout s'arrête, comme avant
    ecouter('loadstart', () => { if (c.arrive) finir(); });                   // un autre son (tu as sauté) : le fondu laisse la main
    const tic = () => {
      if (c.fini) return;
      const p = Math.min(1, (t() - t0) / duree);
      if (!rampe1) g1.regler(base * (1 - p));
      if (LIBRE && c.arrive) el.volume = base * Math.min(1, (t() - c.tArrive) / Math.max(0.5, t0 + duree - c.tArrive));
      if (ac && ac.state !== 'running') { finir(); return; }                  // iOS a coupé l'audio : l'<audio> reprend, jamais de silence
      if (!c.arrive && t() - t0 > 8) { finir(); return; }                     // le suivant ne démarre pas : on rend la main au lecteur
      if (p >= 1) finir();
    };
    c.tic = W.setInterval(tic, 150); ecouter('timeupdate', tic);              // en arrière-plan, les minuteries dorment ; timeupdate, non
    return true;
  }

  return { enchainer, enCours: () => !!cours, arreter: () => arreter(cours), libre: LIBRE };
}

/**
 * le fondu sur le lecteur commun du labo (jOSMusique) : à D secondes de la fin d'un fichier, s'il y a un suivant (pas « répéter un »).
 * duree() → les secondes (0 : coupé). → true si branché (une fois par lecteur)
 */
export function brancherLecteurLabo({ W = globalThis.window, fondu, duree = () => 12 } = {}) {
  const M = W.jOSMusique; if (!M || typeof M.on !== 'function' || M.__pxFondu || !fondu) return false;
  M.__pxFondu = true; let vu = null;
  M.on('temps', (x) => {
    if (typeof M.fondu === 'function') return;   // le lecteur du labo fait son fondu lui-même : on n'y touche pas
    const D0 = +duree() || 0; if (D0 <= 0 || fondu.enCours()) return;
    const c = M.enCours ? M.enCours() : null; if (!c || c.source !== 'fichier') return;
    const dur = +(x && x.duree) || 0, pos = +(x && x.position) || 0; if (dur < 20) return;
    const reste = dur - pos; if (reste > Math.min(D0, dur / 3) || reste < 1.2) return;
    const f = M.file ? M.file() : null; if (!f || !f.items || f.repeter === 'un') return;
    if (!(f.index + 1 < f.items.length || f.repeter === 'tout')) return;   // la fin de la file : le dernier son va au bout
    const cle = f.index + ':' + (c.id || c.titre || ''); if (vu === cle) return; vu = cle;
    const el = M.elementAudio ? M.elementAudio() : null;
    fondu.enchainer({ el, D: reste, avancer: () => M.suivant(true) }).catch(() => {});
  });
  return true;
}
