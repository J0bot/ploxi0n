// @bion maj — une nouvelle version de la partie web de ploxi0n, prise chez ton boxion, sans nouveau build | api: creerMaj, plusRecente, preuveMaj
// ⟳ (2.1.0, RS-7 : « comme ça le build xeroction, on aura plus besoin d'en faire »). Le natif reste celui du build ; les pages, elles, changent à chaque version. Ton boxion en
// garde une copie ; le téléphone la prend quand tu le demandes, jamais tout seul. Qui l'a envoyée : le boxion prouve qu'il connaît ta clé, sur un défi neuf, et la preuve couvre
// la liste des fichiers ; chaque fichier est ensuite vérifié par son sha256, dans le natif (PloxiMaj). Une version qui ne démarre pas deux fois de suite s'en va toute seule.
// Jamais dans la version App Store. Le contrat : docs/BOXION-V1.md, « La partie web de ploxi0n ».
import { sha256 } from '../boxion-local/sha256.js';
export const NATIF = 1;   // ce que ces pages demandent au natif (PloxiMaj.natif) ; un build plus vieux les refuse
const nombres = (v) => (/^(\d+)\.(\d+)\.(\d+)$/.exec(String(v || '')) || [0, 0, 0, 0]).slice(1).map(Number);
/** a est-elle plus récente que b ? (« 2.1.10 » > « 2.1.9 ») */
export const plusRecente = (a, b) => { const x = nombres(a), y = nombres(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
export const preuveMaj = async (empreinte, defi, texte) => sha256(await sha256(['ploxi-maj', empreinte, defi, await sha256(texte)].join('|')));
const bonNom = (n) => typeof n === 'string' && n.length > 0 && n.length < 240 && !n.startsWith('/') && !n.includes('\\') && !n.split('/').some((x) => !x || x === '.' || x === '..');
/** ce qu'un boxion annonce → propre, ou null */
export function lireVersion(texte) {
  let o; try { o = JSON.parse(texte); } catch (e) { return null; } if (!o || !/^\d+\.\d+\.\d+$/.test(o.v) || !o.fichiers || typeof o.fichiers !== 'object') return null;
  const f = Object.entries(o.fichiers); if (!f.length || f.length > 5000 || !o.fichiers['index.html'] || !f.every(([n, x]) => bonNom(n) && Array.isArray(x) && /^[0-9a-f]{64}$/.test(x[0]) && x[1] >= 0)) return null;
  return { v: o.v, natif: +o.natif || 1, le: +o.le || 0, notes: (Array.isArray(o.notes) ? o.notes : []).slice(0, 8).map((n) => String(n).slice(0, 200)), fichiers: o.fichiers };
}

/** plugin : PloxiMaj (etat, preparer, ecrire, activer, confirmer, revenir) ou null ; boxions() → [{ nom, appel, empreinte? }] ; version : celle qui tourne */
export function creerMaj({ plugin = null, boxions = () => [], version = '0.0.0', crypto = globalThis.crypto }) {
  const defi = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
  const etat = async () => (plugin ? plugin.etat() : { natif: 0, id: '', confirme: true, ratee: '' });
  /** la plus récente chez tes boxions, ou null ; un boxion muet ou qui ne prouve rien est ignoré */
  async function chercher() {
    const E = await etat(); let m = null;
    await Promise.all(boxions().filter((b) => b.empreinte).map(async (b) => {
      try {
        const d = defi(), r = await b.appel('GET', '/px/boxion/ploxi0n?defi=' + d); if (r.status !== 200 || !r.data || typeof r.data.version !== 'string') return;
        if (r.data.preuve !== await preuveMaj(await b.empreinte(), d, r.data.version)) return;
        const o = lireVersion(r.data.version); if (!o) return; const id = o.v + '-' + (await sha256(r.data.version)).slice(0, 10);
        if (plusRecente(version, o.v) || id === E.id || id === E.ratee || (m && plusRecente(m.v, o.v))) return;   // jamais en arrière, jamais celle qui vient de rater
        if (o.v === version && !E.id) return;   // la même que celle du build
        m = { ...o, id, boxion: b.nom, appel: b.appel, possible: o.natif <= E.natif, octets: Object.values(o.fichiers).reduce((s, x) => s + x[1], 0) };
      } catch (e) { /* éteint */ }
    }));
    return m;
  }
  /** prendre ce qui a changé, tout vérifier, puis l'app se recharge ; sur({ fait, total, octets }) */
  async function installer(m, sur = () => {}) {
    if (!plugin) throw new Error('dans l\'app, sur un téléphone'); if (!m.possible) throw new Error('cette version demande un nouveau build');
    const { manquants } = await plugin.preparer({ id: m.id, fichiers: Object.fromEntries(Object.entries(m.fichiers).map(([n, x]) => [n, x[0]])) }), total = manquants.reduce((s, n) => s + m.fichiers[n][1], 0); let fait = 0; sur({ fait, total, n: manquants.length });
    for (const n of manquants) {
      let base64 = null; for (let k = 0; k < 3 && base64 == null; k++) { try { const r = await m.appel('GET', '/px/boxion/ploxi0n/' + m.fichiers[n][0], null, { delai: 60000 }); if (r.status === 200 && r.data && typeof r.data.base64 === 'string') base64 = r.data.base64; } catch (e) { if (k === 2) throw e; } }
      if (base64 == null) throw new Error('il manque un fichier chez ' + m.boxion); await plugin.ecrire({ id: m.id, nom: n, base64 }); fait += m.fichiers[n][1]; sur({ fait, total, n: manquants.length });
    }
    await plugin.activer({ id: m.id });
  }
  return { etat, chercher, installer, revenir: () => plugin && plugin.revenir(),
    /** l'accueil est là, et il tient : cette version reste */
    async confirmer() { if (!plugin) return false; const e = await etat(); if (!e.id || e.confirme) return false; await plugin.confirmer(); return true; } };
}
