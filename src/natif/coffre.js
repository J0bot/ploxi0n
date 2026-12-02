// ⚿ (02.12.2026, RS-7 : « fais en sorte que le coffre soit un vrai password manager que je peux ajouter ») : le coffre dans le remplissage
// automatique d'iOS. Le ploxion coffre (labo, monté ici) appelle jOSCoffre.partager(blob) après chaque enregistrement et à l'ouverture : le
// blob CHIFFRÉ (jamais la clé, jamais le clair) va dans les Préférences « ploxi0n.coffre » → l'AppDelegate le copie dans l'App Group →
// l'extension PloxionCoffre le lit et l'ouvre avec ta phrase, sur l'iPhone. jOSCoffre.oublier() l'efface (coffre réinitialisé).

/** ne garde du blob que sa forme chiffrée connue ; null pour tout le reste (jamais un objet en clair) */
export function blobCoffre(b) {
  if (!b || typeof b !== 'object' || b.v !== 1 || b.kdf !== 'pbkdf2') return null;
  const b64 = (s, min, max) => typeof s === 'string' && s.length >= min && s.length <= max && /^[A-Za-z0-9+/]+={0,2}$/.test(s);
  const it = Number(b.it);
  if (!Number.isInteger(it) || it < 100000 || it > 10000000) return null;
  if (!b64(b.salt, 16, 64) || !b64(b.iv, 16, 16) || !b64(b.ct, 24, 20000000)) return null;
  return { v: 1, kdf: 'pbkdf2', it, salt: b.salt, iv: b.iv, ct: b.ct };
}

/** ◈ (02.12) les passkeys créées par l'extension (chiffrées avec la clé du coffre) : { sel, items: [{ id, iv, ct }] } bien formé, ou null */
export function ajoutsCoffre(texte) {
  let a = null; try { a = JSON.parse(texte || 'null'); } catch (e) { return null; }
  if (!a || typeof a !== 'object' || typeof a.sel !== 'string' || !Array.isArray(a.items)) return null;
  const b64 = (s) => typeof s === 'string' && s.length > 0 && s.length < 200000 && /^[A-Za-z0-9+/]+={0,2}$/.test(s);
  const items = a.items.filter(x => x && typeof x.id === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(x.id) && b64(x.iv) && b64(x.ct)).slice(0, 500)
    .map(x => ({ id: x.id, iv: x.iv, ct: x.ct }));
  return items.length ? { sel: a.sel, items } : null;
}

export function creerCoffre({ ecrire = async () => {}, lire = async () => null, maintenant = () => Date.now() } = {}) {
  return {
    ajouts: async () => ajoutsCoffre(await lire('ploxi0n.coffre.ajouts')),
    partager: async (blob) => { const b = blobCoffre(blob); if (!b) return false; await ecrire('ploxi0n.coffre', JSON.stringify({ blob: b, le: maintenant() })); return true; },
    oublier: async () => { await ecrire('ploxi0n.coffre', ''); return true; },
  };
}
