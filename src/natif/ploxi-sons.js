// @bion ploxi-sons — le pont de la musique hors ligne : un son gardé dans les fichiers de l'app, et de quoi le jouer sans réseau | api: creerPloxiSons
// ♫ (2.0.12, RS-7 : « 4 ratés, le téléphone refuse de le garder » ; la cause trouvée par RS-B : le cache d'iOS n'accepte que http et https, l'app est en capacitor://).
// La page de la musique (labo, public/js/musique.js) lui passe ses sons quand il est là : window.ploxiSons = { garder(url, blob) → promesse, adresse(url) → texte | null }.
//   où       Library/NoCloud/sons : iOS ne les efface pas de lui-même, et ils ne partent pas dans la sauvegarde iCloud (Apple refuse les apps qui l'alourdissent)
//   comment  par morceaux de 768 Ko, dans un fichier « .part », renommé seulement quand il est entier : une coupure ne laisse jamais une moitié de chanson
//   la liste en mémoire, relue au démarrage et comparée au dossier : un fichier disparu rend null ; adresse() répond tout de suite
const DOSSIER = 'sons', MORCEAU = 768 * 1024;   // un multiple de 3 : les morceaux en base64 se collent sans trou
const EXT = { 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'video/mp4': 'm4a', 'audio/aac': 'aac', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/flac': 'flac', 'audio/ogg': 'ogg', 'audio/webm': 'webm' };
const nomDe = (url) => { let a = 2166136261 >>> 0, b = 5381; for (let i = 0; i < url.length; i++) { const c = url.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = (Math.imul(b, 33) + c) >>> 0; } return a.toString(36) + b.toString(36); };
const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
/** ce qu'iOS et Android disent en anglais quand ça rate, en une phrase pour RS-7 (la page l'affiche telle quelle) */
const dire = (e) => { const m = String((e && e.message) || e || ''); return new Error(/space|ENOSPC|full|disk/i.test(m) ? 'plus de place sur le téléphone' : m || 'le téléphone n\'a pas gardé ce son'); };

/** fs() → Promise<{ Filesystem, Directory }> ; convertir(uri) → l'adresse que <audio> sait lire (Capacitor.convertFileSrc) ; boxion garde la liste */
export function creerPloxiSons({ fs, convertir, boxion }) {
  const gardes = new Map();   // url → { nom, octets, type, le }
  let racine = '', file = Promise.resolve(), sur = false; const ecrireListe = () => (sur ? boxion.put('hors-ligne', 'sons', Object.fromEntries(gardes)).catch(() => {}) : null);
  const F = async () => { const { Filesystem, Directory } = await fs(); return { S: Filesystem, directory: Directory.LibraryNoCloud }; };
  // (2.1.0, RS-B 23.12) la liste illisible n'est pas une liste vide : avant, une lecture ratée au démarrage effaçait toute la musique. Sans liste sûre, rien n'est effacé ni réécrit
  // ce jour-là ; et sans liste du tout, seuls les « .part » s'en vont.
  const relire = async () => {
    const { S, directory } = await F(); await S.mkdir({ path: DOSSIER, directory, recursive: true }).catch(() => {}); racine = String((await S.getUri({ path: DOSSIER, directory })).uri || '').replace(/\/+$/, '');
    const brut = await boxion.get('hors-ligne', 'sons'), l = brut && typeof brut === 'object' ? brut : {}, la = new Map(((await S.readdir({ path: DOSSIER, directory })).files || []).map((f) => [typeof f === 'string' ? f : f.name, f && f.size]));
    let change = false; for (const [url, x] of Object.entries(l)) { const t = x && la.has(x.nom) ? la.get(x.nom) : null; if (t !== null && (t === undefined || t === x.octets)) gardes.set(url, x); else change = true; }
    const connus = new Set([...gardes.values()].map((x) => x.nom)); for (const n of la.keys()) if (n.endsWith('.part') || (brut && !connus.has(n))) await S.deleteFile({ path: DOSSIER + '/' + n, directory }).catch(() => {});   // les « .part » d'une coupure, et ce que la liste a oublié
    sur = true; if (change) await ecrireListe();
  };
  const pret = relire().catch(() => {});
  async function poser(url, blob) {
    await pret; if (!sur) await relire().catch(() => { throw new Error('le téléphone n\'arrive pas à relire sa musique : réessaie'); }); if (gardes.has(url)) return; if (!blob || !(blob.size > 0)) throw new Error('le son est vide'); const { S, directory } = await F(), type = String(blob.type || '').split(';')[0].toLowerCase(), nom = nomDe(url) + '.' + (EXT[type] || 'mp3'), part = DOSSIER + '/' + nom + '.part';
    try {
      for (let i = 0; i < blob.size; i += MORCEAU) { const data = b64(new Uint8Array(await blob.slice(i, i + MORCEAU).arrayBuffer())); if (i === 0) await S.writeFile({ path: part, data, directory, recursive: true }); else await S.appendFile({ path: part, data, directory }); }
      const t = await S.stat({ path: part, directory }); if (t && t.size != null && +t.size !== blob.size) throw new Error('le son n\'est pas arrivé en entier'); await S.deleteFile({ path: DOSSIER + '/' + nom, directory }).catch(() => {}); await S.rename({ from: part, to: DOSSIER + '/' + nom, directory, toDirectory: directory });
    } catch (e) { await S.deleteFile({ path: part, directory }).catch(() => {}); throw dire(e); }
    gardes.set(url, { nom, octets: blob.size, type, le: Date.now() }); await ecrireListe();
  }
  return {
    pret,
    /** un son à la fois : deux gros fichiers en base64 en même temps feraient déborder la mémoire de la page */
    garder(url, blob) { const p = file.then(() => poser(String(url), blob)); file = p.catch(() => {}); return p; },
    adresse(url) { const x = gardes.get(String(url)); return x && racine ? convertir(racine + '/' + x.nom) : null; },
    etat: () => ({ n: gardes.size, octets: [...gardes.values()].reduce((s, x) => s + x.octets, 0) }),
    async oublier(url) { await pret; const x = gardes.get(String(url)); if (!x) return false; const { S, directory } = await F(); gardes.delete(String(url)); await S.deleteFile({ path: DOSSIER + '/' + x.nom, directory }).catch(() => {}); await ecrireListe(); return true; },
    async vider() { await pret; const n = gardes.size; for (const url of [...gardes.keys()]) await this.oublier(url); return n; },
  };
}
