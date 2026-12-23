// @bion plugions-natifs — tout ce que le téléphone sait faire, un seul appel pour l'iPhone et Android : jOSNatif.<nom>.<geste>() | api: PLUGIONS_NATIFS, brancherPlugionsNatifs
// ◈ (2.1.0, RS-7 : « il faut juste finir de faire des plugions pour toutes les features apple, et toutes les features android »). Le natif : ios/App/App/Plugions.swift et
// android/…/Ploxi*.java, les mêmes noms et les mêmes réponses. Un ploxion écrit jOSNatif.agenda.evenements({ debut, fin }) et ne se demande pas où il tourne ; ce qui n'existe
// pas là répond une phrase claire (jamais « not implemented »). jOSNatif.peut('agenda') le dit d'avance. Les événements : jOSNatif.capteurs.sur('mesure', f) → arrêter.
import { registerPlugin } from '@capacitor/core';
import { ploxiIci, plateforme } from './plugins-app.js';

const deux = ['ios', 'android'];
const ACCENTS = { barometre: 'baromètre', proximite: 'proximité', ecouteurs: 'écouteurs', lumiere: 'lumière', temperature: 'température', humidite: 'humidité' };
/** id (dans jOSNatif), plugin, glyphe, nom, ce que ça fait, où, ses gestes ; essai(x, outils) → une phrase, ou null : à essayer dans son ploxion */
export const PLUGIONS_NATIFS = [
  { id: 'agenda', plugin: 'PloxiAgenda', g: '▦', nom: 'Agenda', fait: 'lire tes rendez-vous, en ajouter ; les rappels sur l\'iPhone', ou: deux, gestes: ['evenements', 'ajouter', 'retirer', 'rappels', 'rappelAjouter', 'rappelFait'],
    essai: async (x) => { const l = (await x.evenements({})).evenements || [], a = l.find((e) => (e.debut || 0) > Date.now()); return l.length + ' rendez-vous en deux semaines' + (a ? ' ; le prochain : ' + a.titre : ''); } },
  { id: 'langue', plugin: 'PloxiLangue', g: 'あ', nom: 'Langue', fait: 'reconnaître et traduire, sur le téléphone', ou: deux, gestes: ['capacites', 'detecter', 'analyser', 'traduire', 'demander'],
    essai: async (x) => { const t = 'Demain, on construit une map où chaque endroit a sa musique.', d = await x.detecter({ texte: t }), r = await x.traduire({ textes: [t], de: 'fr', vers: 'en' }); return d.langue + ' → en : « ' + (r.textes || [])[0] + ' »'; } },
  { id: 'papier', plugin: 'PloxiDocument', g: '▤', nom: 'Papier', fait: 'scanner une feuille, en faire un PDF, imprimer, détourer, garder dans Photos', ou: deux, gestes: ['scanner', 'pdf', 'imprimer', 'detourer', 'garder'],
    essai: async (x) => { const r = await x.scanner({}); if (r.annule) return 'rien de scanné'; const t = r.pages.map((p) => p.texte).join(' ').trim(); return r.pages.length + ' page' + (r.pages.length > 1 ? 's' : '') + (t ? ' : « ' + t.slice(0, 90) + ' »' : ''); } },
  { id: 'capteurs', plugin: 'PloxiCapteurs', g: '⌇', nom: 'Capteurs', fait: 'la pression, la proximité ; les écouteurs (iPhone), la lumière (Android)', ou: deux, gestes: ['disponibles', 'debut', 'fin', 'concentration'], evenements: ['mesure'],
    essai: async (x, { attendre }) => { const c = (await x.disponibles()).capteurs || [], v = {}; const stop = x.sur('mesure', (m) => { v[m.quoi] = m; }); await x.debut({ quoi: c }); await attendre(2500); await x.fin(); stop(); return c.map((n) => (ACCENTS[n] || n) + (v[n] ? ' ' + (v[n].hPa ? v[n].hPa.toFixed(1) + ' hPa' : v[n].valeur != null ? Math.round(v[n].valeur) + ' ' + (v[n].unite || '') : v[n].pres != null ? (v[n].pres ? 'tout près' : 'loin') : '✓') : ' : rien reçu')).join(' · ') || 'aucun capteur'; } },
  { id: 'sons', plugin: 'PloxiEcoute', g: '〰', nom: 'Oreille', fait: 'écrire ce que tu dis, mot après mot ; nommer les sons autour (iPhone) ; rien n\'est enregistré', ou: deux, gestes: ['dicter', 'fin', 'sons', 'debut'], seulement: { ios: ['sons', 'debut'] }, evenements: ['son', 'texte'],
    essai: async (x, { attendre, ios }) => { if (!ios) { let t = ''; const s = x.sur('texte', (e) => { t = e.texte || t; }); await x.dicter({ langue: 'fr-FR' }); await attendre(6000); await x.fin(); await attendre(800); s(); return t ? '« ' + t + ' »' : 'rien entendu en 6 secondes'; } const v = new Map(), stop = x.sur('son', (s) => v.set(s.n, Math.max(v.get(s.n) || 0, s.s))); await x.debut({ seuil: 0.4 }); await attendre(6000); await x.fin(); stop(); return [...v].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n]) => n.replace(/_/g, ' ')).join(' · ') || 'rien de reconnu en 6 secondes'; } },
  { id: 'toucher', plugin: 'PloxiToucher', g: '▓', nom: 'Toucher', fait: 'l\'haptique fine : un motif, une force, une netteté', ou: deux, gestes: ['disponible', 'jouer', 'arreter'],
    essai: async (x) => { if (!(await x.disponible()).disponible) return 'pas d\'haptique sur cet appareil'; await x.jouer({ motif: [0, 0.9, 1.8].flatMap((t) => [{ t, force: 1, nettete: 0.2 }, { t: t + 0.22, force: 0.55, nettete: 0.1 }]) }); return 'un cœur, trois battements'; } },
  { id: 'midi', plugin: 'PloxiMidi', g: '♪', nom: 'MIDI', fait: 'un clavier, une boîte à rythmes, par câble ou Bluetooth', ou: deux, gestes: ['appareils', 'ecouter', 'arreter', 'envoyer', 'bluetooth'], evenements: ['note', 'appareils'],
    essai: async (x) => { const r = await x.appareils(), l = [...(r.entrees || []), ...(r.sorties || [])].map((a) => a.nom); return l.length ? [...new Set(l)].join(' · ') : 'aucun instrument branché'; } },
  { id: 'distance', plugin: 'PloxiDistance', g: '⟷', nom: 'Distance', fait: 'au centimètre, entre deux iPhone qui l\'acceptent', ou: ['ios'], gestes: ['disponible', 'jeton', 'suivre', 'fin'], evenements: ['distance', 'perdu'],
    essai: async (x) => ((await x.disponible()).disponible ? 'la puce est là ; il faut un deuxième iPhone' : 'pas de puce UWB sur cet iPhone') },
  { id: 'dessin', plugin: 'PloxiDessin', g: '✎', nom: 'Crayon', fait: 'la feuille d\'Apple, au doigt ou à l\'Apple Pencil', ou: ['ios'], gestes: ['ouvrir'],
    essai: async (x) => { const r = await x.ouvrir({}); return r.annule ? 'rien de dessiné' : 'un dessin de ' + Math.round(r.l) + ' × ' + Math.round(r.h); } },
  { id: 'ensemble', plugin: 'PloxiEnsemble', g: '◈', nom: 'Ensemble', fait: 'SharePlay : Proche avec des amis loin, pendant un appel FaceTime', ou: ['ios'], gestes: ['etat', 'commencer', 'envoyer', 'quitter'], evenements: ['pair', 'message', 'etat'],
    essai: async (x) => { const e = await x.etat(); return e.actif ? 'ensemble : ' + e.monde + ' avec toi' : e.enAppel ? 'tu es en appel : « ensemble » dans Proche le propose aux autres' : 'prêt ; il faut un appel FaceTime'; } },
  { id: 'journal', plugin: 'PloxiJournal', g: '◉', nom: 'Moments', fait: 'les moments que l\'iPhone te propose (un lieu, une musique, des photos), pour en faire un tsoin', ou: ['ios'], gestes: ['choisir'],
    essai: async (x) => { const m = await x.choisir(); return m.annule ? 'rien de choisi' : m.titre + ' · ' + (m.lieux || []).length + ' lieu, ' + (m.photos || []).length + ' photo, ' + (m.chansons || []).length + ' musique'; } },
  { id: 'sonnette', plugin: 'PloxiSonnette', g: '☏', nom: 'Sonnette', fait: 'ton boxion fait sonner ce téléphone, même app fermée ; sans Google', ou: deux, gestes: ['etat', 'activer', 'arreter', 'sonner', 'depart', 'relie', 'fin', 'vu'], seulement: { ios: ['sonner', 'depart', 'relie'], android: ['vu'] }, evenements: ['jeton', 'repondu', 'raccroche', 'muet'],
    essai: async (x) => { const e = await x.etat(); return e.active ? 'tu es joignable' : 'coupée : « être joignable » est dans Appel'; } },
  { id: 'montre', plugin: 'PloxiMontre', g: '◷', nom: 'Montre', fait: 'ploxi0n sur l\'Apple Watch : le présent, dire un tsoin, la journée', ou: ['ios'], gestes: ['etat', 'poser', 'lire', 'vu'], evenements: ['arrive'],
    essai: async (x) => { const e = await x.etat(); return e.app ? 'ploxi0n est sur ta montre' : e.la ? 'ta montre est là ; installe ploxi0n depuis l\'app Watch' : 'pas d\'Apple Watch reliée'; } },
  { id: 'recherche', plugin: 'PloxiSpotlight', g: '⌕', nom: 'Recherche', fait: 'tes ploxions dans la recherche de l\'iPhone', ou: ['ios'], gestes: ['indexer', 'vider'],
    essai: async (x, { ploxions }) => { const r = await x.indexer({ choses: choses(ploxions()) }); return r.n + ' ploxions rangés : cherche « piano » sur ton écran d\'accueil'; } },
  { id: 'ecran', plugin: 'PloxiEcran', g: '▣', nom: 'Écran', fait: 'filmer l\'écran, l\'envoyer sur une télé ; sur Android : petite fenêtre, infrarouge, temps par app', ou: deux, gestes: ['filmer', 'arreter', 'airplay', 'bulle', 'infrarougeDispo', 'infrarouge', 'usage'], seulement: { android: ['bulle', 'infrarougeDispo', 'infrarouge', 'usage'] },
    essai: async (x, { attendre, apercu }) => { await x.filmer({}); await attendre(4000); const r = await x.arreter(); if (apercu) apercu({ chemin: r.chemin }).catch(() => {}); return 'quatre secondes filmées'; } },
  { id: 'cable', plugin: 'PloxiUsb', g: '⎓', nom: 'Câble', fait: 'parler à bion-1 ou à une carte, par un câble USB', ou: ['android'], gestes: ['appareils', 'ouvrir', 'ecrire', 'fermer'], evenements: ['octets', 'branche', 'debranche'],
    essai: async (x) => { const l = (await x.appareils()).appareils || []; return l.length ? l.map((a) => a.nom + (a.serie ? ' (série)' : '')).join(' · ') : 'rien de branché'; } },
  { id: 'lieux', plugin: 'PloxiLieux', g: '◎', nom: 'Lieux', fait: 'chercher un endroit, un chemin, prévenir en arrivant, app fermée', ou: deux, gestes: ['chercher', 'chemin', 'prevenir', 'prevus', 'oublier'],
    essai: async (x) => { const l = (await x.chercher({ q: 'gare' })).lieux || []; return l.length ? l.slice(0, 3).map((p) => p.nom || p.adresse).join(' · ') : 'rien trouvé'; } },
];
/** des ploxions → ce que la recherche de l'iPhone range */
export const choses = (l) => (l || []).filter((p) => p && p.id && p.id !== 'accueil').map((p) => ({ id: String(p.id), titre: String(p.nom || p.id), texte: 'un ploxion de ploxi0n', mots: [String(p.id), 'ploxi0n', 'ploxion'] }));
const chez = { ios: 'l\'iPhone', android: 'Android', web: 'ce navigateur' };

/** pose agenda, langue, papier… dans jOSNatif (jamais par-dessus ce qui y est) ; charger(nom) → le plugin de Capacitor */
export function brancherPlugionsNatifs({ W = globalThis.window, charger = registerPlugin, ici = ploxiIci, ou = plateforme } = {}) {
  const api = W.jOSNatif; if (!api) return null; const p = ou(W) || 'web', la = (d) => ici(d.plugin, W);
  /** pourquoi un geste ne marche pas ici ; '' s'il marche */
  const raison = (d, geste = '') => { const s = d.seulement && Object.entries(d.seulement).find(([, l]) => l.includes(geste)); if (p !== 'web' && (!d.ou.includes(p) || (s && s[0] !== p))) return d.nom + ' : pas sur ' + chez[p]; return la(d) ? '' : p === 'web' ? d.nom + ' : dans l\'app, sur un téléphone' : d.nom + ' : il faut une version plus récente de l\'app'; };
  const liste = PLUGIONS_NATIFS.map((d) => {
    const P = la(d) ? charger(d.plugin) : null, x = {};   // le Proxy de Capacitor ne sort jamais d'ici (plugin-sur.js)
    for (const m of d.gestes) x[m] = (o) => { const r = raison(d, m); return r ? Promise.reject(new Error(r)) : P[m](o || {}); };
    x.sur = (ev, f) => { if (raison(d) || !(d.evenements || []).includes(ev)) return () => {}; const h = P.addListener(ev, f); return () => { Promise.resolve(h).then((y) => y && y.remove && y.remove()).catch(() => {}); }; };
    if (!(d.id in api)) api[d.id] = x;
    return { ...d, x, raison: (geste) => raison(d, geste) };
  });
  const avant = typeof api.capacites === 'function' ? api.capacites.bind(api) : () => [];
  api.capacites = () => [...avant(), ...liste.filter((d) => !d.raison()).map((d) => d.id)];
  api.peut = (id, geste) => { const d = liste.find((y) => y.id === id); return d ? !d.raison(geste) : avant().includes(id); };
  return liste;
}
