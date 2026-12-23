// @bion reveil — le réveil : des alarmes (heure, jours, nom), posées dans l'iPhone (AlarmKit), sinon par les notifications ; l'écran qui sonne app ouverte | api: creerReveil, prochaine, uuid, JOURS
// ☀ (0.99.96, RS-7 : « je veux le ploxion réveil […] pour avoir un réveil »).
//   - iOS 26 : PloxiReveil (AlarmKit, AppDelegate.swift) pose une VRAIE alarme : elle sonne en silencieux, en Concentration, app fermée (l'Horloge).
//   - avant iOS 26, Android : les notifications locales (les trois prochains jours, et deux rappels à +1 et +3 min) : le son des notifications,
//     que le mode silencieux coupe : c'est dit dans la page. Replanifiées à chaque lancement.
//   - app ouverte (sans AlarmKit) : l'écran qui sonne, ■ arrêter ou ☾ encore 9 min ; arrêter note un tsoin « ☀ réveil » (comparé au sommeil dans Santé).
// Le boxion local : « reveil/alarmes » [{ id (un UUID), h, m, jours: [0 = dimanche … 6], nom, actif }], « reveil/notifs » (les ids posés).
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const JOURS = [[1, 'L', 'lundi'], [2, 'M', 'mardi'], [3, 'M', 'mercredi'], [4, 'J', 'jeudi'], [5, 'V', 'vendredi'], [6, 'S', 'samedi'], [0, 'D', 'dimanche']];
const deux = (n) => String(n).padStart(2, '0');
export function uuid(W = globalThis.window) {
  try { if (W.crypto && W.crypto.randomUUID) return W.crypto.randomUUID(); } catch (e) { /* */ }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
}
/** la prochaine sonnerie d'une alarme, après « apres » (une Date) ; null si elle ne sonne jamais */
export function prochaine(a, apres = new Date()) {
  if (!a) return null;
  for (let j = 0; j < 8; j++) {
    const d = new Date(apres.getFullYear(), apres.getMonth(), apres.getDate() + j, +a.h || 0, +a.m || 0, 0, 0);
    if (d <= apres) continue;
    if (!a.jours || !a.jours.length || a.jours.includes(d.getDay())) return d;
  }
  return null;
}
const dans = (d, maintenant) => { const min = Math.round((d - maintenant) / 60000), h = Math.floor(min / 60); return h ? h + ' h ' + deux(min % 60) : min + ' min'; };
const joursTexte = (j) => (!j || !j.length ? 'une fois' : j.length === 7 ? 'tous les jours' : [1, 2, 3, 4, 5].every(x => j.includes(x)) && j.length === 5 ? 'en semaine' : j.length === 2 && j.includes(0) && j.includes(6) ? 'le week-end' : JOURS.filter(([n]) => j.includes(n)).map(([, , nom]) => nom.slice(0, 3)).join(' '));
const hash = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };

/**
 * natif : PloxiReveil (dispo, autoriser, poser, retirer) ou null ; notifs : { planifier([{ id, title, body, schedule }]) → bool, annuler([ids]) } ou null ;
 * surReveil() → au réveil arrêté (un tsoin) ; vibrer
 */
export function creerReveil({ W = globalThis.window, boxion = null, natif = null, notifs = null, surReveil = () => {}, vibrer = () => {} } = {}) {
  const D = W.document;
  let alarmes = [], etat = { alarmkit: false, etat: 'indisponible' }, hote = null, sonne = null, rung = {}, tic = 0;
  const pret = (async () => {
    if (boxion) { try { alarmes = (await boxion.get('reveil', 'alarmes')) || []; } catch (e) { alarmes = []; } }
    if (natif) { try { etat = (await natif.dispo()) || etat; } catch (e) { /* */ } }
    await planifierNotifs();
  })();
  const garder = () => { if (boxion) boxion.put('reveil', 'alarmes', alarmes).catch(() => {}); };
  const parAlarmKit = () => !!(natif && etat.alarmkit && etat.etat !== 'non');

  // ---- poser dans le téléphone ----
  async function poserNatif(a) {
    if (!parAlarmKit()) return false;
    if (etat.etat !== 'oui') { try { etat = { ...etat, ...(await natif.autoriser()) }; } catch (e) { return false; } if (etat.etat !== 'oui') return false; }
    try { if (a.actif) await natif.poser({ id: a.id, h: +a.h, m: +a.m, jours: a.jours || [], titre: a.nom || 'réveil' }); else await natif.retirer({ id: a.id }); return true; } catch (e) { return false; }
  }
  /** sans AlarmKit : les notifications des trois prochains jours (et deux rappels) ; toutes remplacées à chaque changement */
  async function planifierNotifs() {
    if (!notifs || parAlarmKit()) return;
    let avant = []; try { avant = (boxion && (await boxion.get('reveil', 'notifs'))) || []; } catch (e) { avant = []; }
    try { if (avant.length) await notifs.annuler(avant); } catch (e) { /* */ }
    const maintenant = new Date(), fin = maintenant.getTime() + 3 * 864e5, liste = [];
    for (const a of alarmes) {
      if (!a.actif) continue;
      let d = prochaine(a, maintenant), k = 0;
      while (d && d.getTime() < fin && k < 3) {
        [0, 1, 3].forEach((plus, i) => liste.push({ id: 200000000 + (hash(a.id) % 1000000) * 10 + k * 3 + i, title: '☀ ' + (a.nom || 'réveil'), body: deux(a.h) + ':' + deux(a.m) + (plus ? ' · encore' : ' · ouvre ploxi0n pour l\'arrêter'), schedule: { at: new Date(d.getTime() + plus * 60000), allowWhileIdle: true } }));
        if (!a.jours || !a.jours.length) break;   // une fois : la prochaine seulement
        d = prochaine(a, d); k++;
      }
    }
    let ok = false; try { ok = liste.length ? await notifs.planifier(liste) : true; } catch (e) { ok = false; }
    if (boxion) boxion.put('reveil', 'notifs', ok ? liste.map(n => n.id) : []).catch(() => {});
  }
  async function changer(a) { garder(); await poserNatif(a); await planifierNotifs(); peindre(); }

  async function ajouter({ h, m, jours = [], nom = '' }) {
    await pret;
    const a = { id: uuid(W), h: Math.max(0, Math.min(23, +h || 0)), m: Math.max(0, Math.min(59, +m || 0)), jours: [...new Set(jours.map(Number))].filter(x => x >= 0 && x < 7).sort(), nom: String(nom || '').trim().slice(0, 40), actif: true };
    alarmes = [...alarmes, a].sort((x, y) => x.h * 60 + x.m - (y.h * 60 + y.m)); await changer(a); vibrer('succes'); return a;
  }
  async function basculer(id, on) { const a = alarmes.find(x => x.id === id); if (!a) return; a.actif = on == null ? !a.actif : !!on; await changer(a); }
  async function retirer(id) {
    const a = alarmes.find(x => x.id === id); if (!a) return;
    alarmes = alarmes.filter(x => x.id !== id); garder();
    if (parAlarmKit()) { try { await natif.retirer({ id }); } catch (e) { /* */ } }
    await planifierNotifs(); peindre();
  }

  // ---- l'écran qui sonne (app ouverte, sans AlarmKit : lui sonne tout seul) ----
  let ac = null, bip = 0;
  function sonner(a) {
    if (sonne) return; sonne = a; vibrer('erreur');
    const f = D.createElement('div'); f.className = 'px-rv-sonne'; f.setAttribute('role', 'alertdialog');
    const n = new Date();
    f.innerHTML = '<div><p class="px-rv-h">' + deux(n.getHours()) + ':' + deux(n.getMinutes()) + '</p><p class="px-rv-n">☀ ' + esc(a.nom || 'réveil') + '</p>'
      + '<button type="button" class="px-rv-stop" data-rv-s="stop">■ arrêter</button><button type="button" class="px-rv-snooze" data-rv-s="snooze">☾ encore 9 min</button></div>';
    D.body.appendChild(f);
    f.addEventListener('click', (e) => { const b = e.target.closest('[data-rv-s]'); if (b) arreterSonnerie(b.getAttribute('data-rv-s') === 'snooze'); });
    try { const AC = W.AudioContext || W.webkitAudioContext; ac = AC ? new AC() : null; } catch (e) { ac = null; }
    let k = 0;
    bip = W.setInterval(() => {   // trois bips qui montent, et la vibration
      if (k % 2 === 0) vibrer('erreur');
      if (ac) { for (let i = 0; i < 3; i++) { const o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + i * 0.18; o.frequency.value = 660 + i * 220 + Math.min(k, 20) * 10; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.min(0.6, 0.15 + k * 0.03), t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.15); o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + 0.16); } }
      k++;
    }, 1200);
  }
  function arreterSonnerie(snooze) {
    if (!sonne) return; const a = alarmes.find(x => x.id === sonne.id) || sonne; sonne = null; W.clearInterval(bip);
    if (ac) { try { ac.close(); } catch (e) { /* */ } ac = null; }
    const f = D.querySelector('.px-rv-sonne'); if (f) f.remove();
    if (snooze) { const t = new Date(Date.now() + 9 * 60000); ajouter({ h: t.getHours(), m: t.getMinutes(), nom: (a.nom ? a.nom + ' · ' : '') + 'encore 9 min' }).then((x) => { x.snooze = true; garder(); }); return; }
    if (!a.jours || !a.jours.length) { a.actif = false; if (a.snooze) alarmes = alarmes.filter(x => x.id !== a.id); garder(); planifierNotifs(); peindre(); }
    vibrer('succes'); try { surReveil(a); } catch (e) { /* */ }
  }
  function verifier() {
    if (parAlarmKit() || sonne) return;
    const n = new Date(), il_y_a = new Date(n.getTime() - 90000);
    for (const a of alarmes) {
      if (!a.actif) continue; const d = prochaine(a, il_y_a);
      if (d && d <= n && rung[a.id] !== d.getTime()) { rung[a.id] = d.getTime(); sonner(a); return; }
    }
  }
  tic = W.setInterval(verifier, 10000);

  // ---- la page ----
  function peindre() {
    if (!hote) return; const n = new Date(), $ = (s) => hote.querySelector(s);
    const pro = alarmes.filter(a => a.actif).map(a => ({ a, d: prochaine(a, n) })).filter(x => x.d).sort((x, y) => x.d - y.d)[0];
    $('[data-rv-pro]').innerHTML = pro ? 'prochain : <b>' + deux(pro.a.h) + ':' + deux(pro.a.m) + '</b> · dans ' + dans(pro.d, n) + (pro.a.nom ? ' · ' + esc(pro.a.nom) : '') : 'aucun réveil posé';
    $('[data-rv-mode]').textContent = parAlarmKit() ? (etat.etat === 'oui' ? '☀ posés dans l\'iPhone : ils sonnent même en silencieux, app fermée' : '☀ l\'iPhone te demandera la permission au premier réveil posé')
      : natif && etat.alarmkit && etat.etat === 'non' ? '◌ permission refusée (Réglages › ploxi0n › Alarmes) : les notifications prennent le relais, le mode silencieux les coupe'
      : notifs ? '◌ par les notifications (iOS 26 : de vraies alarmes) : le mode silencieux les coupe ; app ouverte, l\'écran sonne' : '◌ app ouverte seulement : l\'écran sonne';
    $('[data-rv-liste]').innerHTML = alarmes.length ? alarmes.map(a => '<div class="px-rv-l' + (a.actif ? ' on' : '') + '"><button type="button" class="px-rv-t" data-rv="basculer" data-id="' + esc(a.id) + '" aria-pressed="' + a.actif + '"><b>' + deux(a.h) + ':' + deux(a.m) + '</b><small>' + esc([a.nom, joursTexte(a.jours)].filter(Boolean).join(' · ')) + '</small></button>'
      + '<span class="px-rv-on">' + (a.actif ? 'oui' : 'non') + '</span><button type="button" data-rv="retirer" data-id="' + esc(a.id) + '" aria-label="retirer">✕</button></div>').join('') : '';
  }
  function mount(h) {
    hote = h;
    h.innerHTML = '<div class="px-page px-rv"><p class="px-grave">☀ réveil</p><p class="px-rv-pro" data-rv-pro></p>'
      + '<form class="px-rv-f" data-rv-f><input type="time" data-rv-h value="07:00" required aria-label="l\'heure"><div class="px-rv-j">' + JOURS.map(([n, l, nom]) => '<button type="button" data-rv-j="' + n + '" aria-pressed="false" aria-label="' + nom + '">' + l + '</button>').join('') + '</div>'
      + '<input data-rv-nom placeholder="son nom (le train, la sieste…)" maxlength="40" aria-label="son nom"><button type="submit" class="px-gros"><b>＋ poser le réveil</b></button></form>'
      + '<div data-rv-liste></div><p class="px-sous" data-rv-mode></p></div>';
    h.querySelectorAll('[data-rv-j]').forEach(b => b.addEventListener('click', () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true')));
    h.querySelector('[data-rv-f]').addEventListener('submit', async (e) => {
      e.preventDefault(); const [hh, mm] = String(h.querySelector('[data-rv-h]').value || '07:00').split(':');
      const jours = [...h.querySelectorAll('[data-rv-j][aria-pressed="true"]')].map(b => +b.getAttribute('data-rv-j'));
      await ajouter({ h: +hh, m: +mm, jours, nom: h.querySelector('[data-rv-nom]').value }); h.querySelector('[data-rv-nom]').value = '';
    });
    h.addEventListener('click', (e) => { const b = e.target.closest('[data-rv]'); if (!b) return; const id = b.getAttribute('data-id'); if (b.getAttribute('data-rv') === 'retirer') retirer(id); else basculer(id); });
    pret.then(peindre); const t = W.setInterval(peindre, 30000);
    return { unmount() { W.clearInterval(t); hote = null; h.innerHTML = ''; } };
  }
  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps.reveil = { manifest: { id: 'reveil', name: 'Réveil', icon: '☀' }, mount }; }

  return { pret, ajouter, basculer, retirer, alarmes: () => alarmes.map(a => ({ ...a })), verifier, sonner, arreter: arreterSonnerie, sonne: () => !!sonne, etat: () => ({ ...etat }), mount,
    detruire: () => W.clearInterval(tic),
    ploxion: { id: 'reveil', nom: 'Réveil', icone: '☀', interne: true, cat: 'quotidien', description: 'Tes réveils : posés dans l\'iPhone (ils sonnent même en silencieux, app fermée), ☾ encore 9 min, et ton réveil noté en tsoin' } };
}
