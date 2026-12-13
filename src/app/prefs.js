// LES PRÉFÉRENCES de l'app (RS-7 12.10 : « améliorer au max les réglages, on a tellement d'options qu'on peut activer ou désactiver »).
// boxion_local « reglages/app » ; appliquer() pose des classes sur <html> (le CSS s'y accroche), le routeur lit le reste.
//   grain       la patine (le grain fixe)                  calme      plus aucune transition ni animation de geste
//   icones      petites | normales | grandes               contraste  normal | fort (textes et bords plus clairs)
//   bords       glisser depuis les bords pour changer d'app appuiLong le menu d'un ploxion à l'appui long
//   maxVivants  ploxions gardés vivants en arrière-plan    dock       le dock en bas de l'accueil
//   plaque      la plaque gravée « cycle … » de l'accueil
//   mode        (0.94) organique (membranes et neurones, src/app/neurones.js) | chill-tekk (0.99.47, RS-7 : « le mode de base quand on installe
//               l'appli, c'est le plus simple pour prendre en main ») | xerboxion | xeroction (0.99.67, RS-7 #2221 : « le mode xerbot de ploxi0n
//               c'est le mode xeroction » : l'ancien xerbot, renommé ; un « xerbot » rangé passe tout seul à « xeroction », modeNormal)
//               | xerion (0.99.82, RS-7 : « le ui entier est en mode xeroction, il faut le ui xer de xerion de base, un humain classique qui utiliserait
//               le truc, et il faut que tout soit simple ») : le xer de base à l'installation. Il ne réécrit AUCUN réglage : XERION est posé par-dessus
//               à la lecture (sans koins, l'icône carrée, un accueil simple, rien qui bouge) ; revenir à un autre xer rend tout tel quel
//   organiqueVu (0.94) la bascule unique vers l'organique est faite (le xer d'avant est gardé dans « mes xers », src/app/xers.js)
//   ecriture    (0.96) comment tout s'écrit : xerboxion (forme + glyphe + nom) | texte-glyphes | glyphes (rien que) | texte (rien que) | emoji | minimal
//               | humain (0.99.8 : zéro texte, des glyphes et des maths ; src/bions/humain.js)
//   regard      (0.99.46) non | tete | regard : piloter de la tête ou du regard (src/app/regard.js)
//   cibles      (0.99.44) auto | oui | non : les grandes cibles (44 points), pour le regard, la tête, le contrôle de sélection
//   haptique    les retours haptiques (ouvrir, revenir, minimiser, les bords, les pages, les interrupteurs…)
//   barreClavier (20.11) la barre ∧ ∨ ✓ du clavier : coupée de base (RS-7 #2128 : sur iOS 26 elle flottait sur les koins du bas) ;
//               barreClavierVue : la bascule unique vers « coupée » est faite (plus bas) ; l'ordre à l'iPhone : src/natif/clavier-ios.js
//   styleIcones (0.99.67) apple (de base : le carré d'Apple, RS-7 #2227) | xerboxion | glyphe ; iconesAppleVu : la bascule unique est faite
export const PREFS_DEFAUT = { depart: MAGASIN ? 'accueil' : 'xb', barreClavier: false, barreClavierVue: true, telecommande: true, pleinEcran: false, clicDroit: true, gestes: {}, haptique: true, grain: true, calme: false, icones: 'normales', contraste: 'normal', bords: true, appuiLong: true, maxVivants: 12, sommeil: 5, dock: true, plaque: true, barreHaut: true, reprendre: true, themeVivant: true, webNatif: true, mode: 'xerion', miniDocks: 2, pxChill: true, glyphes: true, styleIcones: 'kion', iconesAppleVu: true, fractale: true, pagesCote: true, bande: false, koins: true, activites: true, cibles: 'auto', regard: 'non', animations: {}, regardInverse: false, organiqueVu: true, variante: 'nerfs', ecriture: 'xerboxion', police: 'mixte', langue: 'auto', taille: 1.15, peau: 'legere', policePartout: false };

/** (0.99.82) le xer de xerion : ce qu'il pose par-dessus tes réglages (à la lecture, jamais écrit) : un téléphone ordinaire, rien de plus */
export const XERION = { koins: false, styleIcones: '3d', ecriture: 'xerboxion', glyphes: true, plaque: false, grain: false, themeVivant: false, fractale: false, pagesCote: false, miniDocks: 0, bande: false, dock: true, bords: false, compagnon: 'off', peau: 'legere', telecommande: true };
/** les réglages vraiment en vigueur : le xer de xerion posé par-dessus, s'il est choisi */
export const effectifs = (p) => (p && p.mode === 'xerion' ? { ...p, ...XERION } : p);

/** (0.96) RS-7 23.10 : « un mode texte + glyphes, un mode pur glyphes, pur texte, emoji, minimal, xerboxion : tous les modes » */
import { POLICES, poserPolice } from '../bions/polices.js';
import { MAGASIN } from './magasin.js';
export { POLICES };
export const ECRITURES = [['xerboxion', 'xerboxion'], ['texte-glyphes', 'texte + glyphes'], ['glyphes', 'glyphes'], ['texte', 'texte'], ['emoji', 'emoji'], ['minimal', 'minimal'], ['humain', 'humain']];

/** (0.99.67, RS-7 #2221) l'ancien nom d'un mode → son nom d'aujourd'hui : xerbot est devenu xeroction */
// (0.99.69, RS-7 : « xerbot c'est xerbot, xeroction c'est un type de xer ») plus de renommage : les deux modes existent ; gardée pour la compatibilité
export const modeNormal = (m) => m;

/** △ (0.99.103, RS-7 #4386 « fais un build xerion et un build xeroction ») LE PRÉRÉGLAGE DU BUILD : « [xerion] » ou « [xeroction] » dans le
 *  message du commit (la CI pose PLOXI0N_PRESET, Vite le grave dans l'app). Posé UNE fois par build (presetVu) : ensuite tout se change dans ⚙.
 *  xerion : le xer simple, le départ par xb ; xeroction : SON xer de xeroction, les glyphes, l'accueil direct (le xerminal : /xb). */
export const PRESETS = {
  xerion: { mode: 'xerion', depart: 'xb' },
  xeroction: { mode: 'xeroction', glyphes: true, ecriture: 'xerboxion', depart: 'accueil' },
};
/* global __PLOXI0N_PRESET__ */
export const PRESET = (typeof __PLOXI0N_PRESET__ !== 'undefined' && PRESETS[__PLOXI0N_PRESET__]) ? __PLOXI0N_PRESET__ : '';
/** poser le préréglage du build une fois : p → { p, change } */
export function poserPreset(p, preset = PRESET) {
  if (!preset || !PRESETS[preset] || (p && p.presetVu === preset)) return { p, change: false };
  return { p: { ...p, ...PRESETS[preset], presetVu: preset }, change: true };
}

export function creerPrefs({ W = globalThis.window, boxion }) {
  let p = { ...PREFS_DEFAUT };
  const abonnes = new Set();
  const P0 = () => p;
  // ♿ (0.64, l'accessibilité de l'App Store : « Animations réduites ») « Réduire les animations » d'iOS = le mode Calme, sans rien régler
  let mq = null; try { mq = W.matchMedia ? W.matchMedia('(prefers-reduced-motion: reduce)') : null; } catch (e) { mq = null; }
  const ios = () => !!(mq && mq.matches);
  if (mq && mq.addEventListener) mq.addEventListener('change', () => { appliquer(); for (const f of abonnes) { try { f({ ...p, calme: !!p.calme || ios() }); } catch (e) { /* */ } } });
  const pret = boxion.get('reglages', 'app').then(v => {
    if (!v || typeof v !== 'object') return;
    p = { ...PREFS_DEFAUT, ...v };
    // ○ (0.99.82) xerion devient la base des NOUVELLES installations ; un réglage d'avant sans mode garde l'ancienne base (chill-tekk)
    if (!v.mode) p.mode = 'chill-tekk';
    // 〰 (0.94, RS-7 : « avant on avait le xer ploxi0n, maintenant c'est le xer chill-tekk ; le truc de base, c'est ce qu'on fait maintenant ») :
    // une fois, le chill-tekk d'avant passe à l'organique ; son snapshot reste dans « mes xers » (xers.js), on y revient d'un toucher
    // (0.99.47) chill-tekk est redevenu le mode de base : la bascule ne change plus le mode, elle pose seulement la marque
    let ecrire = false;
    if (!v.organiqueVu) { p.organiqueVu = true; ecrire = true; }
    // ⌨ (20.11, RS-7 #2128) la barre ∧ ∨ ✓ était allumée de base et rangée avec tous les réglages : une fois, elle repasse à coupée
    // (la rallumer dans ⚙ › Navigation reste possible : la marque est posée, la bascule ne revient plus)
    if (!v.barreClavierVue) { p.barreClavier = false; p.barreClavierVue = true; ecrire = true; }
    // ▢ (0.99.67, RS-7 #2227-2229 : « le logo à l'Apple ») les icônes à l'Apple deviennent la base : une fois, le xerboxion d'avant (l'ancienne base,
    // rangée avec tous les réglages) passe à apple ; « glyphe seul », choisi exprès, reste ; ⚙ › Apparence ramène le xerboxion
    // ✕ (0.99.67, RS-7 #2221) le mode xerbot s'appelle xeroction : un réglage d'avant suit, en douceur (rien d'autre ne change)
    if (v.mode === 'xerbot') { p.mode = modeNormal(v.mode); ecrire = true; }
    if (!v.iconesAppleVu) { if (!v.styleIcones || v.styleIcones === 'xerboxion') p.styleIcones = 'apple'; p.iconesAppleVu = true; ecrire = true; }
    // (0.99.68) une fois : le kion du labo devient l'icône de base (l'Apple reste au choix dans ⚙ › Apparence)
    if (!v.iconesKionVu) { if (!p.styleIcones || p.styleIcones === 'apple') p.styleIcones = 'kion'; p.iconesKionVu = true; ecrire = true; }
    // ◺ (0.99.70, RS-7 23.11 : « tous les ploxions de ploxi0n n'ont pas du tout les koins ») une fois : les koins partout (un « non » rangé de base devient oui ; ⚙ les recoupe)
    if (!v.koinsPartoutVu) { p.koins = true; p.koinsPartoutVu = true; ecrire = true; }
    { const r = poserPreset(p); if (r.change) { p = r.p; ecrire = true; } }
    if (ecrire) boxion.put('reglages', 'app', p).catch(() => {});
  }).then(() => { if (!p.presetVu && PRESET) { const r = poserPreset(p); if (r.change) { p = r.p; boxion.put('reglages', 'app', p).catch(() => {}); } } }).catch(() => {});
  /** le style des icônes vraiment affiché : l'écriture peut imposer le glyphe seul (texte + glyphes, glyphes, humain), l'emoji n'en montre aucun */
  function styleEffectif(q = effectifs(p)) { const e = q.ecriture || 'xerboxion'; return e === 'emoji' || (e === 'xerboxion' && q.glyphes === false) ? 'aucun' : e === 'texte-glyphes' || e === 'glyphes' || e === 'humain' ? 'glyphe' : (q.styleIcones || 'kion'); }
  function appliquer() {
    const h = W.document.documentElement;
    const p = effectifs(P0());   // (0.99.82) le xer de xerion par-dessus : la suite lit les réglages en vigueur
    h.classList.toggle('px-sans-grain', !p.grain);
    h.classList.toggle('px-calme', !!p.calme || ios());
    h.classList.toggle('px-px-chill', p.pxChill !== false);   // ◇ (0.52) tous les ploxions en chill-tekk
    h.classList.toggle('px-contraste', p.contraste === 'fort');
    // ♿ (0.99.44) les grandes cibles (44 × 44 points au moins) : pour le Suivi du regard, de la tête, le Contrôle de sélection, AssistiveTouch
    // d'iOS. auto : seulement quand iOS dit qu'une de ces aides tourne (W.__ploxiAssistance, posé par main.js) ; oui ; non
    // 🎞 (0.99.52) la cascade de l'accueil choisie au Banc des animations (prefs.animations.cascade)
    { const ca = (p.animations && p.animations.cascade) || 'cascade-une'; for (const k of ['centre', 'vague', 'aucune']) h.classList.toggle('px-cascade-' + k, ca === 'cascade-' + k); }
    h.classList.toggle('px-grandes-cibles', p.cibles === 'oui' || (p.cibles !== 'non' && !!W.__ploxiAssistance));
    for (const t of ['petites', 'normales', 'grandes']) h.classList.toggle('px-icones-' + t, p.icones === t);
    h.classList.toggle('px-sans-dock', !p.dock);
    h.classList.toggle('px-sans-plaque', !p.plaque);
    h.classList.toggle('px-sans-bords', !p.bords);
    h.classList.toggle('px-telecommande', p.telecommande !== false);
    h.classList.toggle('px-organique', p.mode === 'organique');
    // ▢ (0.99.67) les icônes à l'Apple : la grille et les noms comme l'écran d'accueil d'un iPhone (app.css)
    h.classList.toggle('px-icones-apple', styleEffectif(p) === 'apple' || styleEffectif(p) === 'kion' || styleEffectif(p) === '3d');   // (0.99.68) la grille d'un iPhone, pour le kion aussi
    // (0.99.19) la peau légère : les cellules en CSS, sans la couche SVG des membranes (trop lourde sur l'iPhone) ; auto = légère en économie d'énergie
    h.classList.toggle('px-leger', p.peau === 'pleine' ? false : p.peau === 'auto' ? h.getAttribute('data-px-economie') === '1' : true);
    for (const e of ECRITURES) h.classList.toggle('px-e-' + e[0], (p.ecriture || 'xerboxion') === e[0]);   // (0.96) l'écriture
    poserPolice(h, p.mode === 'organique' ? (p.police || 'mixte') : null);
    h.classList.toggle('px-police-partout', !!p.policePartout);   // (0.99.21, RS-7 : « quand on change la police, ça met la police PARTOUT ») : le xer seulement, sauf si on le veut   // (0.96) la police ; le chill-tekk garde la sienne
    h.setAttribute('data-px-variante', p.variante || 'nerfs');   // (0.95) nerfs | vaisseaux | cables | gelee | terminal (src/bions/membrane.js)   // 〰 (0.94) le xer organique : les membranes, les neurones
  }
  return {
    pret, appliquer,
    // (0.96) l'écriture décide des glyphes et du style des icônes (sans toucher à ce que tu avais réglé : revenir à xerboxion le rend)
    lire: () => { const q = effectifs(p), e = q.ecriture || 'xerboxion'; return { ...q, calme: !!q.calme || ios(), calmeIos: ios(), glyphes: e === 'emoji' ? false : e === 'xerboxion' ? q.glyphes : true, styleIcones: e === 'texte-glyphes' || e === 'glyphes' || e === 'humain' ? 'glyphe' : q.styleIcones }; },
    /** (0.99.82) tes réglages à toi, sans le xer de xerion par-dessus (les réglages les montrent et les changent) */
    brut: () => ({ ...p }),
    async regler(patch) {
      p = { ...p, ...patch };
      if (p.mode === 'xerbot') p.mode = modeNormal(p.mode);   // (0.99.67) un vieux lien, un vieux widget, un xer d'avant : xeroction
      // (0.56, RS-7 : « le max 8 ploxions ça devient chiant ») 0 = sans limite ; les cachés sont gelés (src/app/gel.js), leurs vidéos coupées
      p.maxVivants = +p.maxVivants === 0 ? 0 : Math.max(1, Math.min(99, +p.maxVivants || 12));
      p.sommeil = +p.sommeil === 0 ? 0 : Math.max(1, Math.min(240, +p.sommeil || 5));   // (0.69) minutes cachés avant de s'endormir ; 0 = jamais
      await boxion.put('reglages', 'app', p); appliquer();
      for (const f of abonnes) { try { f(p); } catch (e) { /* */ } }
      return { ...p };
    },
    surChangement(f) { abonnes.add(f); return () => abonnes.delete(f); },
  };
}
