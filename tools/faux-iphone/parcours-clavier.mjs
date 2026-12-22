// ⌨ (2.0.2) LE CLAVIER DU TÉLÉPHONE, ET LUI SEUL (RS-7 22.12 : « il faut utiliser les claviers natifs, jamais essayer de faire un clavier »).
//   node tools/faux-iphone/faux-iphone.mjs http://localhost:4173/ <sortie> --android --script tools/faux-iphone/parcours-clavier.mjs
// Comme sur un vrai Android : le clavier s'ouvre au focus d'un champ, l'app reçoit keyboardWillShow, la fenêtre rétrécit de 300 px (Capacitor :
// SystemBars pose la hauteur du clavier en marge) ; il se ferme quand le champ perd le focus. Pour chaque écran à champ : le champ garde-t-il
// le focus, voit-on le champ, l'app sait-elle que le clavier est là, et rien ne remplace-t-il le clavier du téléphone ?
export default async function ({ page, ecrire, emettre }) {
  const r = {}, plein = page.viewportSize(), H = 300;
  await page.evaluate(() => {
    window.__k = []; const t = (e) => e.target && e.target.matches && e.target.matches('input,textarea,[contenteditable]');
    document.addEventListener('focusin', (e) => { if (t(e)) window.__k.push('focus'); }, true); document.addEventListener('focusout', (e) => { if (t(e)) window.__k.push('blur'); }, true);
  });
  const clavier = async (ouvert) => { emettre('Keyboard', ouvert ? 'keyboardWillShow' : 'keyboardWillHide', ouvert ? { keyboardHeight: H } : {}); await page.waitForTimeout(40); await page.setViewportSize({ width: plein.width, height: plein.height - (ouvert ? H : 0) }); await page.waitForTimeout(350); };
  async function essayer(nom, sel, avant) {
    try {
      if (avant) await avant(); await page.waitForTimeout(700);
      const b = await page.evaluate((s) => { const e = [...document.querySelectorAll(s)].find(x => x.offsetParent && x.getBoundingClientRect().width > 20); if (!e) return null; e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); e.setAttribute('data-essai-clavier', '1'); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; }, sel);
      if (!b) { r[nom] = 'champ introuvable'; return; }
      await page.evaluate(() => { window.__k.length = 0; });
      await page.touchscreen.tap(b.x, b.y); await page.waitForTimeout(120);
      const prit = await page.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-essai-clavier'));
      if (prit) await clavier(true);
      const e = await page.evaluate(() => { const c = document.querySelector('[data-essai-clavier]'), a = document.activeElement, q = c && c.getBoundingClientRect(); return { garde: !!c && a === c, encoreLa: !!c, visible: !!q && q.top >= 0 && q.bottom <= window.innerHeight + 1, saitOuvert: document.documentElement.classList.contains('px-clavier'), mode: c ? c.getAttribute('inputmode') : null, maison: [...document.querySelectorAll('#xkb')].some(x => !x.hidden), suite: window.__k.join(' ') }; });
      if (e.garde) { await page.keyboard.type('abc'); e.ecrit = await page.evaluate(() => (document.activeElement.value || document.activeElement.textContent || '').includes('abc')); }
      r[nom] = { pris: prit, ...e }; await ecrire('k-' + nom);
      await page.evaluate(() => { const a = document.activeElement; if (a && a.blur) a.blur(); document.querySelectorAll('[data-essai-clavier]').forEach(x => x.removeAttribute('data-essai-clavier')); }); await clavier(false);
    } catch (e) { r[nom] = 'ERREUR ' + e.message.split('\n')[0].slice(0, 160); }
  }
  const ouvrir = (id) => () => page.evaluate((i) => window.ploxi0n.routeur.ouvrir(i), id);
  await essayer('xerminal', '.px-xerminal input');
  await page.evaluate(() => { const x = document.querySelector('.px-xerminal'); if (x) x.remove(); const b = [...document.querySelectorAll('button')].find(y => y.textContent.trim() === 'ok'); if (b) b.click(); });
  await essayer('accueil', '.px-accueil input, .px-accueil [data-chercher], .px-accueil button.px-xr-cherche', () => page.evaluate(() => window.ploxi0n.routeur.accueil()));
  await essayer('recherche', '.px-cl input, [data-cl-q], .px-voile input');
  await page.evaluate(() => document.querySelectorAll('.px-voile').forEach(x => x.remove()));
  await essayer('marketplace', '.mk-q', ouvrir('marketplace'));
  await essayer('bother', '.px-hote textarea, .px-hote input', ouvrir('bother'));
  await essayer('navigateur', '[data-nv-adresse]', ouvrir('navigateur'));
  await essayer('contacts', '.px-hote input', ouvrir('contacts'));
  await essayer('proche', '.px-hote textarea, .px-hote input[type=text], .px-hote input:not([type])', ouvrir('proche'));
  await essayer('controleur', '.px-hote input', ouvrir('controleur'));
  await essayer('xerbots', '.px-hote input', ouvrir('xerbots'));
  await essayer('reglages', '.px-hote input[type=search], .px-hote input[type=text]', ouvrir('reglages-app'));
  await essayer('mot', '[data-mot-notes]', () => page.evaluate(() => window.ploxi0n.routeur.connait('fleur') ? window.ploxi0n.routeur.ouvrir('fleur') : window.jOS && window.jOS.openPloxion && window.jOS.openPloxion('fleur')));
  // un bion du labo qui veut remplacer le clavier : il pose inputmode="none", installe jOSKeyboard et son <div id="xkb">
  r.bionMaison = await page.evaluate(async () => {
    const h = document.createElement('div'); h.innerHTML = '<input id="essai-xkb"><div id="xkb">qwerty</div>'; document.body.appendChild(h);
    const i = h.querySelector('input'); try { window.jOSKeyboard = { maison: true, show() {} }; } catch (e) { /* */ } i.setAttribute('inputmode', 'none'); i.focus(); await new Promise(ok => setTimeout(ok, 60));
    const x = { inputmode: i.getAttribute('inputmode'), api: window.jOSKeyboard.maison ? 'REMPLACÉE' : 'celle de l\'app', dessine: !!document.getElementById('xkb') && getComputedStyle(document.getElementById('xkb')).display !== 'none' }; h.remove(); return x;
  });
  return r;
}
