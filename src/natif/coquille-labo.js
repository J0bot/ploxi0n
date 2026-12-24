// ▢ (2.3.2, l'audit des 732 ploxions) LA COQUILLE DU LABO RESTE AU LABO. Un ploxion qui nomme jOSCarteShell, jOSXerSelecteur ou jOSHomePortion (ou un bion qui les
// nomme : plus d'un ploxion sur deux) amenait la coquille mobile de /home, qui s'allume seule sur un écran tactile : #cshell (« xerboxion · mode normal · 2 cases »)
// se posait PAR-DESSUS tout l'écran, et un bouton PORTION en bas à droite. Dans l'app, le xer c'est l'app. On se sert de leurs interrupteurs à eux ; les fonctions
// (jOSCarteShell.actif(), jOSHomePortion.ouvrir()…) restent là pour les ploxions qui les appellent. #jcmp : le compagnon du labo, un gros cube posé sur les boutons ;
// l'app a déjà le sien (l'alien, /compagnon). #xb-main-dot : son point flottant. Le marketplace (COQUILLE, depot.js) ne les amène déjà plus par ricochet.
export const INTERRUPTEURS = ['xb:carte-shell', 'xb:xer-selecteur'];
export function calmerCoquille(W) {
  for (const k of INTERRUPTEURS) try { if (W.localStorage.getItem(k) !== 'off') W.localStorage.setItem(k, 'off'); } catch (e) { /* sans stockage : la feuille ci-dessous suffit */ }
  const D = W.document; if (D.querySelector('style[data-px-coquille]')) return;
  const s = D.createElement('style'); s.dataset.pxCoquille = ''; s.textContent = '#cshell,#jcmp,#xb-main-dot,body>.hpo-b,html>.hpo-b{display:none!important}'; D.head.appendChild(s);
}
