// @bion jOSZonesSures — les zones sûres (encoche, barre d'état, barre de gestes) sur Android comme sur iOS | api: reecrire, installerZonesSures
// ▭ (0.99.80, RS-7 : « l'intégration du trippion sur tous les systèmes, actuellement c'est complètement buggé sur Android »). Sur Android, Capacitor 8
// (le plugin SystemBars, node_modules/@capacitor/android/…/SystemBars.java) donne les zones sûres en variables CSS (--safe-area-inset-top|right|
// bottom|left, sur <html>) : c'est la valeur sûre. env(safe-area-inset-*) n'y est juste qu'avec une WebView 140 ou plus (un bug de Chromium) ;
// avant, elle vaut 0 (Capacitor décale alors la vue elle-même). Le code ne lisait que env() : il dépendait de la version de la WebView.
//   - le CSS de l'app : env(safe-area-inset-X…) → var(--safe-area-inset-X, env(safe-area-inset-X…)) (la variable sur Android, env() sur iOS) ;
//   - les ploxions du labo (leurs <style>, leurs feuilles, leurs styles en ligne) : réécrits à la volée sur Android, sans toucher à leur code.
const RE = /env\(\s*safe-area-inset-(top|right|bottom|left)\s*(,\s*[^()]*?)?\)/g;
/** réécrire un texte CSS : env(safe-area-inset-X[, repli]) → var(--safe-area-inset-X, env(safe-area-inset-X[, repli])) ; idempotent */
export function reecrire(css) {
  const s = String(css == null ? '' : css);
  if (s.indexOf('safe-area-inset') < 0) return s;
  return s.replace(RE, (m, cote, repli, i) => (s.slice(Math.max(0, i - 24), i).includes('--safe-area-inset-' + cote + ',') ? m : 'var(--safe-area-inset-' + cote + ', env(safe-area-inset-' + cote + (repli || '') + '))'));
}

/** sur Android : réécrire les feuilles (CSSOM : <style> et <link> de la même origine), les <style> ajoutés, les styles en ligne ; → arrêter() */
export function installerZonesSures({ W = globalThis.window, android = false } = {}) {
  const D = W && W.document; if (!D || !android) return () => {};
  const vues = new WeakSet();
  function regles(liste) {   // une liste de règles (une feuille, un @media) : les règles touchées, remplacées à la même place
    if (!liste) return;
    for (let i = 0; i < liste.cssRules.length; i++) {
      const r = liste.cssRules[i];
      if (r.cssRules && r.cssRules.length) { regles(r); continue; }
      const t = r.cssText; if (t.indexOf('safe-area-inset') < 0) continue;
      const n = reecrire(t); if (n === t) continue;
      try { liste.deleteRule(i); liste.insertRule(n, i); } catch (e) { /* une règle que le moteur refuse : laissée */ }
    }
  }
  function feuilles() { for (const f of D.styleSheets) { if (vues.has(f)) continue; try { regles(f); vues.add(f); } catch (e) { /* une feuille d'une autre origine (illisible) */ } } }
  function texteStyle(st) { const t = st.textContent; if (t && t.indexOf('safe-area-inset') >= 0) { const n = reecrire(t); if (n !== t) st.textContent = n; } }   // un <style> : son texte (avant l'analyse)
  function enLigne(el) { const s = el.getAttribute && el.getAttribute('style'); if (s && s.indexOf('safe-area-inset') >= 0) { const n = reecrire(s); if (n !== s) el.setAttribute('style', n); } }
  for (const st of D.querySelectorAll('style')) texteStyle(st);
  feuilles();
  for (const el of D.querySelectorAll('[style*="safe-area-inset"]')) enLigne(el);
  let attente = 0;
  const obs = new W.MutationObserver((l) => {
    let neuf = false;
    for (const m of l) {
      if (m.type === 'attributes') { enLigne(m.target); continue; }
      for (const n of m.addedNodes) {
        if (n.nodeType !== 1) continue;
        if (n.tagName === 'STYLE') texteStyle(n);
        if (n.tagName === 'STYLE' || n.tagName === 'LINK') neuf = true;
        if (n.querySelectorAll) for (const st of n.querySelectorAll('style')) texteStyle(st);
        enLigne(n); if (n.querySelectorAll) for (const x of n.querySelectorAll('[style*="safe-area-inset"]')) enLigne(x);
      }
    }
    if (neuf && !attente) attente = W.setTimeout(() => { attente = 0; feuilles(); }, 30);   // une feuille ajoutée : relue quand elle est prête
  });
  obs.observe(D.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
  // un <link> qui finit de se charger après coup
  D.addEventListener('load', (e) => { if (e.target && e.target.tagName === 'LINK') feuilles(); }, true);
  return () => { obs.disconnect(); };
}
