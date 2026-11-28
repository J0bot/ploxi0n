// ⬆ LA MISE À JOUR DE L'APP SUR ANDROID (28.11.2026, RS-7 : « l'APK est pas à jour, du coup je veux que tu fasses un moyen de mettre à jour ploxi0n
// directement depuis l'application, comme ça c'est simple à mettre à jour pour Android »).
// Au lancement (6 s après), puis toutes les 6 h, l'app demande au labo la version de l'APK qu'il sert (/downloads/ploxi0n-apk.json, public). Plus
// récente que la sienne : un bandeau en bas « ⬆ ploxi0n <v> est là · mettre à jour » ; un toucher ouvre l'APK dans le navigateur (il le télécharge,
// Android propose de l'installer PAR-DESSUS : depuis le 28.11 le labo resigne chaque APK avec la même clé). ✕ : plus de bandeau pour cette version.
// Avant d'ouvrir l'APK : avant() (main.js : jOSBoxion.pousser) ; l'APK se pose par-dessus, les données restent (ne JAMAIS demander de désinstaller).
// Réglages › « vérifier les mises à jour » appelle verifier(true). iPhone et navigateur : rien (TestFlight, ou le web à jour tout seul).
export function plusRecente(a, b) {
  const pa = String(a || '').split('.').map(n => parseInt(n, 10) || 0), pb = String(b || '').split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0); }
  return false;
}
export function brancherMajAndroid({ W = globalThis.window, version, labo = 'https://labo.j0bot.ch', ouvrir = (u) => W.open(u, '_blank'), avant = async () => {} } = {}) {
  const C = W && W.Capacitor, android = !!(C && C.isNativePlatform && C.isNativePlatform() && C.getPlatform && C.getPlatform() === 'android');
  if (!android) return { android: false, verifier: async () => null };
  const D = W.document, cleNon = 'xb:maj-android:non';
  function bandeau(j, manuel) {
    let b = D.getElementById('px-maj-android');
    if (!b) { b = D.createElement('div'); b.id = 'px-maj-android'; b.style.cssText = 'position:fixed;left:10px;right:10px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:2147483000;display:flex;gap:8px;align-items:center;padding:10px 12px;border-radius:14px;border:1.5px solid #79d9a2;background:rgba(6,14,10,.95);color:#d8f8e6;font:15px system-ui,sans-serif'; D.body.appendChild(b); }
    b.innerHTML = j ? '<span style="flex:1">⬆ ploxi0n ' + j.version + ' est là</span><button data-maj style="min-height:42px;padding:0 14px;border-radius:12px;border:1.5px solid #79d9a2;background:#0c2a1c;color:inherit;font:inherit">mettre à jour</button><button data-x style="min-height:42px;padding:0 12px;border-radius:12px;border:1px solid #3a5;background:none;color:inherit">✕</button>'
      : '<span style="flex:1">ploxi0n est à jour (' + version + ')</span><button data-x style="min-height:42px;padding:0 12px;border-radius:12px;border:1px solid #3a5;background:none;color:inherit">✕</button>';
    b.onclick = (e) => { const t = e.target;
      if (t.closest && t.closest('[data-x]')) { if (j) { try { W.localStorage.setItem(cleNon, j.version); } catch (x) { /* */ } } b.remove(); return; }
      // (28.11 soir, RS-7 « faut que quand ça met à jour l'app ça efface rien, ploxi0n c'est le cœur de chaque xeroction ») : avant d'ouvrir l'APK, ce
      // qui attend encore part au boxion (avant() : jOSBoxion.pousser, 8 s au plus) ; l'APK se pose PAR-DESSUS (même clé au labo) : rien n'est effacé
      if (j && t.closest && t.closest('[data-maj]')) { const s0 = b.querySelector('span'); if (s0) s0.textContent = '◈ je garde tout sur ton boxion…';
        Promise.race([Promise.resolve().then(() => avant()).catch(() => {}), new Promise(r => W.setTimeout(r, 8000))]).then(() => { try { ouvrir(j.url); } catch (x) { /* */ } b.remove(); }); } };
    if (!j && manuel) W.setTimeout(() => { try { b.remove(); } catch (x) { /* */ } }, 4000);
  }
  async function verifier(manuel) {
    try {
      const r = await W.fetch(labo + '/downloads/ploxi0n-apk.json', { cache: 'no-store' }); const j = await r.json();
      if (j && j.version && j.url && plusRecente(j.version, version)) { let non = null; try { non = W.localStorage.getItem(cleNon); } catch (x) { /* */ } if (manuel || non !== j.version) bandeau(j, manuel); return j; }
      if (manuel) bandeau(null, true);
    } catch (e) { /* hors ligne : on réessaiera */ }
    return null;
  }
  W.setTimeout(() => { verifier(false); }, 6000); W.setInterval(() => { verifier(false); }, 6 * 3600000);   // les minuteurs de la fenêtre (les tests la ferment)
  W.jOSMajAndroid = { verifier };
  return { android: true, verifier };
}
