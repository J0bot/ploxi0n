// @bion agenda — les rendez-vous et les rappels du téléphone, jour par jour ; en ajouter ; le premier de demain propose un réveil ; il nourrit le widget | api: creerAgendaPx, parJour, premierDemain
// ▦ (2.2.0, RS-7 23.12 : « l'agenda, ouais, tout »). Avant, le calendrier venait du labo ; ici c'est celui du téléphone (Calendrier d'iOS ou d'Android), lu et écrit par le plugion
// « agenda ». Rien ne part : ce qui est écrit va dans le calendrier du téléphone, et ploxi0n n'enlève que ce qu'il a ajouté. Les rappels : l'iPhone seulement.
import { plugion } from '../natif/plugion.js';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cleJour = (t) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }, hhmm = (t) => new Date(t).toLocaleTimeString('fr-CH', { hour: '2-digit', minute: '2-digit' });
/** les évènements → [{ cle, t, l }] par jour, à partir d'aujourd'hui ; un évènement de plusieurs jours est à son premier jour encore à venir */
export function parJour(l, maintenant) {
  const auj = new Date(maintenant); auj.setHours(0, 0, 0, 0); const m = new Map();
  for (const e of [...(l || [])].filter((x) => x && Number.isFinite(x.debut) && (x.fin || x.debut) >= maintenant - 36e5).sort((a, b) => a.debut - b.debut)) { const t = Math.max(e.debut, auj.getTime()), k = cleJour(t); if (!m.has(k)) m.set(k, { cle: k, t, l: [] }); m.get(k).l.push(e); }
  return [...m.values()].sort((a, b) => (a.cle < b.cle ? -1 : 1));
}
/** le premier rendez-vous de demain matin (entre 4 h et midi), pas une journée entière */
export function premierDemain(l, maintenant) { const d = new Date(maintenant); d.setDate(d.getDate() + 1); d.setHours(4, 0, 0, 0); const a = d.getTime(); return (l || []).filter((e) => !e.journee && e.debut >= a && e.debut < a + 8 * 36e5).sort((x, y) => x.debut - y.debut)[0] || null; }
const jourDit = (t, maintenant) => { const a = cleJour(t); return a === cleJour(maintenant) ? 'aujourd\'hui' : a === cleJour(maintenant + 864e5) ? 'demain' : new Date(t).toLocaleDateString('fr-CH', { weekday: 'long', day: 'numeric', month: 'long' }); };

/** reveil : { ajouter({ h, m, nom }) } ; surEvenements(l) → le widget */
export function creerAgendaPx({ W = globalThis.window, boxion = null, vibrer = () => {}, reveil = null, surEvenements = () => {}, tsoin = null, maintenant = () => Date.now() }) {
  let l = [], rappels = null, dit = '', charge = false, luLe = 0;
  const P = () => plugion('agenda', W);
  async function lire() { const p = P(); if (!p) return null; const r = await p.evenements({ debut: maintenant() - 36e5, fin: maintenant() + 30 * 864e5 }); l = (r && r.evenements) || []; if (!charge && boxion) boxion.put('reglages', 'agenda-ici', true).catch(() => {}); charge = true; try { surEvenements(l); } catch (e) { /* le widget attend */ } return l; }
  /** pour le widget : seulement si l'agenda a déjà été ouvert une fois ici (sinon l'app demanderait la permission toute seule au démarrage) */
  async function enSilence() { if (!P() || !(charge || (boxion && await boxion.get('reglages', 'agenda-ici').catch(() => false)))) return []; if (Date.now() - luLe > 60e3) { luLe = Date.now(); await lire().catch(() => {}); } return l; }
  async function lireRappels() { const p = P(); if (!p) return; try { rappels = ((await p.rappels()) || {}).rappels || []; } catch (e) { rappels = null; } }   // Android n'en a pas : la section n'existe pas
  function mount(h) {
    let vivant = true, ajout = false; const p = P();
    h.innerHTML = '<div class="px-page px-ag" data-neurones><p class="px-grave">▦ agenda</p><div data-ag></div></div>'; const z = h.querySelector('[data-ag]');
    const demain = () => { const d = premierDemain(l, maintenant()); if (!d || !reveil) return d; const t = new Date(d.debut - 36e5); return reveil.liste && reveil.liste().some((a) => a.actif && a.h === t.getHours() && a.m === t.getMinutes()) ? null : d; };   // déjà posé : on ne le propose plus
    function peindre() {
      if (!vivant) return; if (!p) { z.innerHTML = '<p class="px-sous">ton agenda : dans l\'app, sur un téléphone</p>'; return; }
      const ecrit = ajout ? [...z.querySelectorAll('[data-ag-f] input')].map((x) => x.value) : [], foyer = ajout && W.document.activeElement ? [...z.querySelectorAll('[data-ag-f] input')].indexOf(W.document.activeElement) : -1;   // ce qu'on écrit survit à la page qui se redessine
      const j = parJour(l, maintenant()), d = demain(), avant = d ? new Date(d.debut - 36e5) : null;
      z.innerHTML = (d && reveil ? '<div class="px-pn"><div class="px-pn-l"><span>demain, ' + hhmm(d.debut) + ' : ' + esc(d.titre) + '<small>un réveil une heure avant, à ' + hhmm(avant) + ' ?</small></span><button type="button" data-ag-a="reveil">poser</button></div></div>' : '')
        + (dit ? '<p class="px-pn-t">' + esc(dit) + '</p>' : '')
        + (ajout ? '<form class="px-pn px-ag-f" data-ag-f><input type="text" data-ag-titre maxlength="120" placeholder="quoi ?" required aria-label="quoi"><input type="datetime-local" data-ag-quand required aria-label="quand"><input type="text" data-ag-lieu maxlength="80" placeholder="où ? (si tu veux)" aria-label="où"><div class="px-bd-l"><button type="button" data-ag-a="annuler">annuler</button><button type="submit" class="p">＋ ajouter</button></div></form>' : '<button type="button" class="px-gros" data-neurone data-ag-a="nouveau"><b>＋ un rendez-vous</b><small>il va dans le calendrier de ton téléphone</small></button>')
        + (j.length ? j.map((x) => '<p class="px-pn-t">' + esc(jourDit(x.t, maintenant())) + '</p><div class="px-pn">' + x.l.map((e) => '<div class="px-pn-l' + (e.debut <= maintenant() && (e.fin || 0) > maintenant() ? ' en-cours' : '') + '"><span><b>' + (e.journee ? 'la journée' : hhmm(e.debut)) + '</b> ' + esc(e.titre || '(sans titre)') + (e.lieu || e.agenda ? '<small>' + esc([e.lieu, e.agenda].filter(Boolean).join(' · ')) + '</small>' : '') + '</span>' + (e.ploxi0n ? '<button type="button" data-ag-a="retirer" data-id="' + esc(e.id) + '" aria-label="enlever ' + esc(e.titre) + '">✕</button>' : '') + '</div>').join('') + '</div>').join('')
          : '<p class="px-sous">' + (charge ? 'rien de prévu dans les 30 jours' : 'je lis ton agenda…') + '</p>')
        + (rappels ? '<p class="px-pn-t">tes rappels</p><div class="px-pn">' + (rappels.length ? rappels.slice(0, 40).map((r) => '<div class="px-pn-l"><span>' + esc(r.titre) + '<small>' + esc([r.echeance ? jourDit(r.echeance, maintenant()) + ' ' + hhmm(r.echeance) : '', r.liste].filter(Boolean).join(' · ')) + '</small></span><button type="button" data-ag-a="fait" data-id="' + esc(r.id) + '" aria-label="fait : ' + esc(r.titre) + '">○</button></div>').join('') : '<div class="px-pn-l"><span>rien à faire</span></div>') + '</div>' : '');
      if (ecrit.length) { const c = [...z.querySelectorAll('[data-ag-f] input')]; c.forEach((x, i) => { if (ecrit[i]) x.value = ecrit[i]; }); if (foyer >= 0 && c[foyer]) c[foyer].focus(); }
      if (ajout) { const q = z.querySelector('[data-ag-quand]'), t = new Date(maintenant() + 36e5); t.setMinutes(0, 0, 0); if (!q.value) q.value = cleJour(t) + 'T' + String(t.getHours()).padStart(2, '0') + ':00'; }
    }
    const tout = async () => { try { await lire(); if (dit.startsWith('⚠')) dit = ''; } catch (e) { dit = '⚠ ' + String((e && e.message) || e); charge = true; } peindre(); await lireRappels(); peindre(); };
    async function clic(ev) {
      const b = ev.target.closest('[data-ag-a]'); if (!b) return; const a = b.getAttribute('data-ag-a'), id = b.getAttribute('data-id'); vibrer('selection');
      try {
        if (a === 'nouveau' || a === 'annuler') { ajout = a === 'nouveau'; peindre(); if (ajout) z.querySelector('[data-ag-titre]').focus(); return; }
        if (a === 'reveil') { const d = demain(); if (!d) return; const t = new Date(d.debut - 36e5); await reveil.ajouter({ h: t.getHours(), m: t.getMinutes(), nom: String(d.titre || '').slice(0, 40) }); dit = '✓ réveil posé demain à ' + hhmm(t); vibrer('succes'); peindre(); return; }
        if (a === 'fait') { b.textContent = '●'; await p.rappelFait({ id, fait: true }); vibrer('succes'); await lireRappels(); peindre(); return; }
        if (a === 'retirer') { if (!b.dataset.sur) { b.dataset.sur = '1'; b.textContent = 'sûr ?'; return; } await p.retirer({ id }); dit = 'enlevé'; await tout(); }
      } catch (e) { dit = '⚠ ' + String((e && e.message) || e); vibrer('erreur'); peindre(); }
    }
    async function envoyer(ev) {
      ev.preventDefault(); const v = (k) => z.querySelector('[data-ag-' + k + ']').value.trim(), titre = v('titre'), t = new Date(v('quand')).getTime(); if (!titre || !Number.isFinite(t)) return;
      try { await p.ajouter({ titre, debut: t, fin: t + 36e5, lieu: v('lieu'), rappelMin: 15 }); ajout = false; dit = '✓ ' + titre + ', ' + jourDit(t, maintenant()) + ' à ' + hhmm(t); vibrer('succes'); if (tsoin) tsoin({ texte: 'rendez-vous : ' + titre, ploxion: 'agenda' }).catch(() => {}); await tout(); } catch (e) { dit = '⚠ ' + String((e && e.message) || e); vibrer('erreur'); peindre(); }
    }
    h.addEventListener('click', clic); h.addEventListener('submit', envoyer); peindre(); if (p) tout(); const m = W.setInterval(() => { if (!ajout) peindre(); }, 60e3);   // jamais pendant qu'on écrit
    return { unmount() { vivant = false; W.clearInterval(m); h.removeEventListener('click', clic); h.removeEventListener('submit', envoyer); h.innerHTML = ''; } };
  }
  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps.agenda = { manifest: { id: 'agenda', name: 'Agenda', icon: '▦' }, mount }; }
  return { mount, lire, enSilence, dispo: () => !!P(), ploxion: { id: 'agenda', nom: 'Agenda', icone: '▦', interne: true, cat: 'quotidien', description: 'Tes rendez-vous et tes rappels, ceux du téléphone ; en ajouter, et le réveil de demain' } };
}
