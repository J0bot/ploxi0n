// @bion clavier-natif — le clavier du téléphone, et lui seul : aucun clavier dessiné, le focus au toucher, l'app sait quand il est ouvert | api: clavierDuTelephone, focusAuToucher, suivreClavier
// ⌨ RS-7 22.12 : « il faut utiliser les claviers natifs, jamais essayer de faire un clavier […] purement utiliser les claviers de base du
// téléphone ». C'est une RÈGLE de ploxi0n, iPhone et Android : on ne dessine jamais de touches de lettres, on ouvre celles du téléphone.
// (sorti de main.js en 2.0.2 ; les tests : tests/clavier-natif.test.mjs, tools/faux-iphone/parcours-clavier.mjs)

/** les restes du clavier maison du labo (_xer_keyboard : <div id="xkb">, son bouton) : jamais montrés, retirés dès qu'ils arrivent */
const MAISON = '#xkb,#xkb-native-toggle';

/** aucun bion ne remplace le clavier : jOSKeyboard est celui de l'app (il laisse faire le téléphone) et ne se réécrit pas ; inputmode="none"
 *  (« pas de clavier ») est retiré dès qu'un bion le pose ; le clavier dessiné du labo est retiré de la page. */
export function clavierDuTelephone({ W = globalThis.window } = {}) {
  const D = W.document;
  const api = { v: 'ploxi0n', natif: true, attach() {}, show() {}, hide() { try { if (D.activeElement) D.activeElement.blur(); } catch (e) { /* */ } }, isMobile: () => true };
  try { Object.defineProperty(W, 'jOSKeyboard', { configurable: false, enumerable: true, get: () => api, set: () => {} }); } catch (e) { /* déjà posé : le même */ }
  try { W.localStorage.setItem('xkb-mode', 'native'); } catch (e) { /* stockage bloqué */ }   // le choix « natif » du labo, pour ses bions qui le lisent
  const rendre = (el) => { if (el.getAttribute('inputmode') === 'none' && !el.hasAttribute('data-inputmode-voulu')) el.removeAttribute('inputmode'); };
  const nettoyer = (n) => {
    if (!n || n.nodeType !== 1) return;
    if (n.matches(MAISON)) { n.remove(); return; }
    rendre(n);
    for (const x of n.querySelectorAll(MAISON)) x.remove();
    for (const x of n.querySelectorAll('[inputmode="none"]')) rendre(x);
  };
  nettoyer(D.documentElement);
  const mo = new W.MutationObserver((l) => { for (const m of l) { if (m.type === 'attributes') rendre(m.target); else for (const n of m.addedNodes) nettoyer(n); } });
  mo.observe(D.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['inputmode'] });
  return { api, arreter: () => mo.disconnect() };
}

const CHAMP = 'input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]):not([disabled]):not([readonly]),textarea:not([disabled]):not([readonly]),[contenteditable]:not([contenteditable=false])';

/** toucher un champ l'ouvre, même quand un bion annule le toucher.
 *  iPhone : le focus PENDANT le geste (en capture), WebKit n'ouvre le clavier que là.
 *  Android : le toucher donne déjà le focus tout seul. Le donner nous-mêmes trop tôt faisait bouger la page (le clavier la rétrécit) avant le
 *  « clic », qui tombait alors à côté et refermait le clavier : on ne le donne que si un bion a vraiment annulé le toucher, une fois le geste fini. */
export function focusAuToucher({ W = globalThis.window, android = false } = {}) {
  const D = W.document;
  const donner = (c) => { if (c.isConnected && D.activeElement !== c) { try { c.focus(); } catch (e) { /* */ } } };
  D.addEventListener('touchend', (e) => {
    const c = e.target && e.target.closest && e.target.closest(CHAMP); if (!c || D.activeElement === c) return;
    if (!android) donner(c); else W.setTimeout(() => { if (e.defaultPrevented) donner(c); }, 0);
  }, { capture: true, passive: true });
}

/** html.px-clavier tant que le clavier est ouvert (la bande des koins s'efface). Dans l'app, SEUL le plugin Keyboard le dit : la fenêtre entière
 *  rétrécit avec le clavier, donc comparer la hauteur visible à celle de la fenêtre répondait toujours « fermé » et rallumait la bande par-dessus
 *  le clavier. Dans un navigateur, il n'y a pas de plugin : la hauteur visible. */
export function suivreClavier({ W = globalThis.window, natif = false, charger = () => import('@capacitor/keyboard') } = {}) {
  const dire = (on) => W.document.documentElement.classList.toggle('px-clavier', !!on);
  if (natif) {
    return Promise.resolve().then(charger).then((m) => {
      for (const ev of ['keyboardWillShow', 'keyboardDidShow']) m.Keyboard.addListener(ev, () => dire(true));
      for (const ev of ['keyboardWillHide', 'keyboardDidHide']) m.Keyboard.addListener(ev, () => dire(false));
    }).catch(() => {});
  }
  const vv = W.visualViewport; if (vv) vv.addEventListener('resize', () => dire(vv.height < (W.innerHeight || 0) - 140));
  return Promise.resolve();
}
