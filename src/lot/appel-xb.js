// @bion appel-xb — un appel de ploxi0n à ploxi0n (WebRTC), sonné par ton boxion : appeler, répondre, couper le micro, se voir, raccrocher | api: creerAppelXb
// ◉ (2.2.0) la voix et l'image vont d'un téléphone à l'autre, chiffrées, sans passer par personne ; le boxion ne fait que sonner et présenter. App fermée : CallKit sur l'iPhone
// (PloxiSonnette), le service d'Android ; ici, l'app ouverte. Le micro et la caméra ne s'ouvrent qu'au toucher (« appeler », « répondre »).
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uuid = (W) => (W.crypto && W.crypto.randomUUID ? W.crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)));
const direMicro = (e) => { const n = String((e && (e.name || e.message)) || e); return /NotAllowed|Permission/i.test(n) ? 'le micro est refusé (Réglages › ploxi0n)' : /NotFound|NotReadable|Overconstrained/i.test(n) ? 'pas de micro libre sur ce téléphone' : String((e && e.message) || e); };
const temps = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

/** sonnette() → creerSonnetteApp ; natif : { sonner, depart, relie, fin } de PloxiSonnette, ou null ; surFin(x) : l'appel est fini (un tsoin) */
export function creerAppelXb({ W = globalThis.window, sonnette, moi = () => 'quelqu\'un', natif = null, vibrer = () => {}, surFin = () => {}, maintenant = () => Date.now(), Pair = W.RTCPeerConnection, media = (o) => W.navigator.mediaDevices.getUserMedia(o), attenteMax = 45e3, lienMax = 30e3 }) {
  const D = W.document; let a = null, voile = null, tic = 0;   // a = { id, avec, nom, video, sens, etat, pc, flux, glaces, debut, muet }
  const envoyer = (type, x = {}) => sonnette().envoyer(a.avec, { type, appel: a.id, ...x }), signal = (d) => envoyer('signal', { d }).catch(() => {});
  const N = (g, o) => { if (natif && natif[g]) Promise.resolve(natif[g](o)).catch(() => {}); };
  function etat(e) { if (!a) return; a.etat = e; if (e === 'en cours') W.clearTimeout(a.limite); if (e === 'en cours' && !a.debut) { a.debut = maintenant(); vibrer('succes'); N('relie', { appel: a.id }); } peindre(); }
  /** répondu, mais jamais reliés (il avait déjà raccroché, un réseau perdu) : le micro ne reste pas ouvert pour rien */
  const borner = (ici) => { W.clearTimeout(ici.limite); ici.limite = W.setTimeout(() => { if (a === ici && a.etat !== 'en cours') finir('je ne l\'ai pas trouvé', true); }, lienMax); };
  async function ouvrirMicro() { const ici = a, f = await media({ audio: { echoCancellation: true, noiseSuppression: true }, video: a.video ? { facingMode: 'user' } : false }); ici.flux = f; if (ici.muet) for (const t of f.getAudioTracks()) t.enabled = false; }
  function relier() {
    const pc = a.pc = new Pair({ iceServers: sonnette().ice() }), ici = a; for (const t of a.flux.getTracks()) pc.addTrack(t, a.flux);
    pc.onicecandidate = (e) => { if (e.candidate && a === ici) signal({ glace: e.candidate.toJSON ? e.candidate.toJSON() : e.candidate }); };
    pc.ontrack = (e) => { if (a !== ici) return; a.leur = e.streams[0]; montrer(); };
    pc.onconnectionstatechange = () => { if (a !== ici) return; const s = pc.connectionState; if (s === 'connected') etat('en cours'); else if (s === 'failed') finir('pas de chemin entre vos deux réseaux', true); else if (s === 'disconnected') etat('le réseau hésite…'); };
    return pc;
  }
  async function appeler(qui, { video = false } = {}) {
    if (a) return false; a = { id: uuid(W), avec: qui.id, nom: qui.nom || 'quelqu\'un', video, sens: 'pars', etat: 'j\'ouvre le micro…', glaces: [] }; const ici = a; peindre(); vibrer('selection');
    try { await ouvrirMicro(); if (a !== ici) { couperFlux(ici); return false; } await envoyer('appel', { nom: moi(), video }); N('depart', { appel: a.id, nom: a.nom, video }); etat('ça sonne…'); a.limite = W.setTimeout(() => { if (a === ici && a.etat === 'ça sonne…') finir('pas de réponse', true); }, attenteMax); return true; }
    catch (e) { if (a === ici) finir(direMicro(e)); return false; }
  }
  /** quelqu'un appelle ; repondu : la personne a déjà dit oui sur l'écran d'appel du téléphone */
  function sonne(m, { repondu = false } = {}) {
    if (a && a.id === m.appel) { if (repondu) repondre(); return; } if (a) { sonnette().envoyer(m.de, { type: 'fin', appel: m.appel, raison: 'occupé' }).catch(() => {}); return; }
    a = { id: m.appel, avec: m.de, nom: m.nom || 'quelqu\'un', video: !!m.video, sens: 'arrive', etat: 'sonne', glaces: [], cache: !!(natif && natif.sonner) }; const ici = a; a.limite = W.setTimeout(() => { if (a === ici && a.etat === 'sonne') finir('manqué'); }, attenteMax);
    if (a.cache) N('sonner', { appel: a.id, de: a.avec, nom: a.nom, video: a.video }); else { vibrer('notification'); a.bat = W.setInterval(() => { if (a === ici && a.etat === 'sonne') vibrer('notification'); }, 1600); } if (repondu) repondre(); else peindre();
  }
  async function repondre() { if (!a || a.etat !== 'sonne') return; const ici = a; a.cache = false; borner(ici); W.clearInterval(a.bat); N('silence', { appel: a.id }); etat('j\'ouvre le micro…'); try { await ouvrirMicro(); if (a !== ici) return couperFlux(ici); relier(); etat('je le rejoins…'); await signal({ oui: 1 }); } catch (e) { if (a === ici) finir(direMicro(e), true); } }
  async function surSignal(d) {
    if (!a || !d) return; const ici = a;
    try {
      if (d.oui && a.sens === 'pars' && !a.pc) { borner(ici); relier(); etat('je le rejoins…'); const o = await a.pc.createOffer(); await a.pc.setLocalDescription(o); await signal({ sdp: { type: o.type, sdp: o.sdp } }); }
      else if (d.sdp && a.pc) { await a.pc.setRemoteDescription(d.sdp); if (a !== ici) return; for (const g of a.glaces.splice(0)) await a.pc.addIceCandidate(g).catch(() => {}); if (d.sdp.type === 'offer') { const r = await a.pc.createAnswer(); await a.pc.setLocalDescription(r); await signal({ sdp: { type: r.type, sdp: r.sdp } }); } }
      else if (d.glace) { if (a.pc && a.pc.remoteDescription) await a.pc.addIceCandidate(d.glace).catch(() => {}); else if (a.glaces.length < 60) a.glaces.push(d.glace); }
    } catch (e) { if (a === ici) finir('l\'appel n\'a pas pris : ' + ((e && e.message) || e), true); }
  }
  const couperFlux = (x) => { if (x && x.flux) for (const t of x.flux.getTracks()) t.stop(); };
  function finir(raison = '', prevenir = false) {
    if (!a) return; const x = a; if (prevenir) envoyer('fin', { raison }).catch(() => {}); W.clearTimeout(x.limite); W.clearInterval(x.bat); couperFlux(x); if (x.pc) { x.pc.onconnectionstatechange = null; x.pc.close(); } a = null; N('fin', { appel: x.id, raison }); vibrer('selection');
    const duree = x.debut ? maintenant() - x.debut : 0; try { surFin({ nom: x.nom, avec: x.avec, video: x.video, sens: x.sens, duree, raison }); } catch (e) { /* */ }
    if (voile) { if (raison && !x.cache) { voile.innerHTML = '<div><p class="px-ax-n">' + esc(x.nom) + '</p><p class="px-ax-e">' + esc(raison) + (duree ? ' · ' + temps(duree) : '') + '</p></div>'; W.setTimeout(fermer, 1800); } else fermer(); }
  }
  const fermer = () => { if (!a && voile) { voile.remove(); voile = null; W.clearInterval(tic); } };
  const raccrocher = () => finir('', true);
  /** couper ou rouvrir le micro (aussi depuis l'écran d'appel de l'iPhone) */
  function muet(oui) { const t = a && a.flux && a.flux.getAudioTracks()[0]; if (a) a.muet = !!oui; if (t) { t.enabled = !oui; peindre(); } }
  /** un message de la sonnette (appel, fin, signal) */
  function recevoir(m) { if (m.type === 'appel') sonne(m); else if (a && m.appel === a.id) { if (m.type === 'signal') surSignal(m.d); else if (m.type === 'fin') finir(m.raison || (a.debut ? '' : 'a raccroché')); } }
  function montrer() { const v = voile && voile.querySelector('[data-ax-leur]'), m = voile && voile.querySelector('[data-ax-moi]'); if (v && a.leur && v.srcObject !== a.leur) { v.classList.add('la'); v.srcObject = a.leur; Promise.resolve(v.play && v.play()).catch(() => {}); } if (m && a.flux && m.srcObject !== a.flux) { m.classList.add('la'); m.srcObject = a.flux; Promise.resolve(m.play && m.play()).catch(() => {}); } }
  function peindre() {
    if (!a || a.cache) return; if (!voile) { voile = D.createElement('div'); voile.className = 'px-ax'; voile.setAttribute('role', 'dialog'); voile.setAttribute('aria-label', 'un appel'); D.body.appendChild(voile); voile.addEventListener('click', (e) => { const b = e.target.closest('[data-ax]'); if (!b || !a) return; const k = b.getAttribute('data-ax'); if (k === 'repondre') repondre(); else if (k === 'fin') a.etat === 'sonne' ? finir('refusé', true) : raccrocher(); else { const t = a.flux && (k === 'micro' ? a.flux.getAudioTracks() : a.flux.getVideoTracks())[0]; if (t) { t.enabled = !t.enabled; vibrer('selection'); peindre(); } } }); tic = W.setInterval(() => { const e = voile && voile.querySelector('.px-ax-e'); if (e && a && a.debut) e.textContent = temps(maintenant() - a.debut); }, 1000); }
    const b = (k, t, c = '') => '<button type="button" data-ax="' + k + '" class="' + c + '">' + t + '</button>', on = (l) => !!(l[0] && l[0].enabled), sonneIci = a.etat === 'sonne', f = a.flux; voile.classList.toggle('video', a.video);
    if (!voile.querySelector('[data-ax-corps]')) voile.innerHTML = '<video data-ax-leur playsinline autoplay></video><video data-ax-moi playsinline autoplay muted></video><div data-ax-corps></div>';
    voile.querySelector('[data-ax-corps]').innerHTML = '<p class="px-ax-n">' + esc(a.nom) + '</p><p class="px-ax-e">' + esc(sonneIci ? (a.video ? 'appel vidéo' : 'appel') + ' de ploxi0n' : a.debut && a.etat === 'en cours' ? temps(maintenant() - a.debut) : a.etat) + '</p><div class="px-ax-b">' + (sonneIci ? b('fin', '✕ refuser', 'non') + b('repondre', '☏ répondre', 'oui') : (f ? b('micro', on(f.getAudioTracks()) ? '♪ micro' : '✕ muet', on(f.getAudioTracks()) ? '' : 'on') + (a.video ? b('image', on(f.getVideoTracks()) ? '◉ image' : '✕ caché', on(f.getVideoTracks()) ? '' : 'on') : '') : '') + b('fin', '■ raccrocher', 'non')) + '</div>'; montrer();
  }
  return { appeler, recevoir, sonne, repondre, raccrocher, muet, refuser: () => finir('refusé', true), en: () => (a ? { id: a.id, nom: a.nom, etat: a.etat, video: a.video, sens: a.sens } : null) };
}
