// @bion jOSFractaleDouce — la fractale du trippion (bion jOSFractale du labo) à la mesure du téléphone : la taille de l'image choisie d'après son coût | api: tailleDouce, adoucir, installerFractaleDouce
// ✺ (0.99.81, RS-7 : « l'écran est juste freeze, c'est inutilisable » : le trippion sur Android). La cause, mesurée dans le faux Android au
// processeur d'un téléphone moyen : pendant le voyage, jOSFractale.monter calcule 24 images d'avance SUR LE FIL PRINCIPAL, l'une après l'autre
// (setTimeout de 4 ms entre deux) ; une image de 240 × 240 y coûte 150 ms et plus : 9 images/s, 2,7 s bloquées sur 3, plus aucun toucher.
// L'app ne réécrit pas le bion (il reste celui du labo) : elle mesure une petite image sur CE téléphone, en déduit la taille qui tient dans
// ~22 ms, et la passe à monter() (son option taille). Le canvas reste à 100 % de largeur (le zoom CSS du bion glisse par-dessus) ; un iPhone
// récent garde ses 240 / 320, un téléphone lent descend jusqu'à 120. Le bion n'est pas encore chargé quand l'app démarre : on attend qu'il
// se pose sur window (un accesseur), puis on enveloppe monter.

const BUDGET = 22;   // ms pour une image : le fil principal garde la main entre deux (les touchers, l'affichage)

/** la taille d'image qui tient dans le budget, d'après le coût mesuré d'une image de côté n (ms) ; multiple de 8, entre min et max */
export function tailleDouce(coutMs, n, { max = 240, min = 120, budget = BUDGET } = {}) {
  if (!(coutMs > 0) || !(n > 0)) return max;
  const parPixel = coutMs / (n * n);
  const t = Math.floor(Math.sqrt(budget / parPixel) / 8) * 8;
  return Math.max(min, Math.min(max, t));
}

/** jOSFractale → le même objet, monter() enveloppé (la taille à la mesure) ; idempotent */
export function adoucir(F, { maintenant = () => (globalThis.performance ? globalThis.performance.now() : Date.now()), journal = null } = {}) {
  if (!F || typeof F.monter !== 'function' || F.__doux) return F;
  const monter = F.monter;
  F.monter = function (hote, o) {
    o = o || {};
    if (o.taille || !hote) return monter.call(this, hote, o);
    const max = (hote.clientWidth || 300) > 480 ? 320 : 240;   // la taille que le bion aurait prise
    let taille = max;
    try {
      const v = typeof o.trip === 'function' ? o.trip() : null;
      if (v && v.t0 && typeof F.rendre === 'function' && typeof F.vue === 'function') {
        const T = Math.max(1, Date.now() - v.t0), ex = typeof o.extra === 'function' ? o.extra() : undefined, n = 48;
        let meilleur = Infinity;   // trois essais, le plus rapide : le premier paie la compilation du moteur JS
        for (let i = 0; i < 3; i++) { const t0 = maintenant(); F.rendre(F.vue(v, T, ex), n); meilleur = Math.min(meilleur, maintenant() - t0); }
        taille = tailleDouce(meilleur, n, { max });
        if (journal) journal('fractale : ' + meilleur.toFixed(1) + ' ms pour 48 px → ' + taille + ' px');
      }
    } catch (e) { taille = max; }
    return monter.call(this, hote, taille < max ? Object.assign({}, o, { taille }) : o);
  };
  try { Object.defineProperty(F, '__doux', { value: true }); } catch (e) { F.__doux = true; }
  return F;
}

/** enveloppe jOSFractale dès qu'il se pose sur window (ou tout de suite s'il y est) ; → arrêter() */
export function installerFractaleDouce({ W = globalThis.window, journal = null } = {}) {
  if (!W) return () => {};
  if (W.jOSFractale) { adoucir(W.jOSFractale, { journal }); return () => {}; }
  let F;
  try {
    Object.defineProperty(W, 'jOSFractale', { configurable: true, enumerable: true, get: () => F, set: (v) => { F = adoucir(v, { journal }); } });
  } catch (e) { return () => {}; }
  return () => { try { const v = F; delete W.jOSFractale; if (v) W.jOSFractale = v; } catch (e) { /* */ } };
}
