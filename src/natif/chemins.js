// @bion chemins — les adresses d'un même boxion (la maison, le VPN, un nom public) : laquelle répond, et est-ce bien lui | api: quiDe, preuveDe, sorteDe, nettoyerAdresses, creerChemins
// ⬡ (2.0.9, RS-7 23.12 : « soit un boxion localement, ou soit on va utiliser un VPN pour se connecter à notre boxion, ou soit une adresse DNS publique »).
// Un boxion dit ses adresses à qui a sa clé. Le téléphone garde la bonne, et en change quand elle ne répond plus : tu sors de chez toi, il passe au VPN ou au
// nom public. Une adresse comme 192.168.1.20 existe dans toutes les maisons : avant d'y envoyer ta clé, il demande une preuve que c'est lui (le défi change à
// chaque fois, la clé ne part pas). Le contrat : docs/BOXION-V1.md, « Plusieurs adresses ».
import { sha256 } from '../boxion-local/sha256.js';
import { adresseBoxion } from '../boxion-local/redondance.js';
export const quiDe = async (cle) => (await sha256('ploxi-qui|' + cle)).slice(0, 12);
export const preuveDe = async (cle, defi, hote) => sha256(await sha256(['ploxi-chemin', cle, defi, hote].join('|')));
/** où mène une adresse, en mots */
export function sorteDe(url) { let h = ''; try { const u = new URL(url); h = u.hostname; if (/^10\.77\.|^\[fd77:|\.xion$/i.test(h)) return 'par le VPN'; return u.protocol === 'https:' ? 'par internet' : 'à la maison'; } catch (e) { return ''; } }
/** ce qu'un boxion dit de lui-même → des adresses permises (http seulement chez toi), six au plus, sans celle qu'on a déjà */
export function nettoyerAdresses(l, sauf = '') { const v = new Set(); for (const x of Array.isArray(l) ? l.slice(0, 20) : []) { const a = typeof x === 'string' && x.length < 200 && !x.includes('#') ? adresseBoxion('ploxi-boxion:' + x + '#adresse-seule') : null; if (a && a.url !== sauf && !/^http:\/\/(localhost|127\.)/.test(a.url)) v.add(a.url); } return [...v].slice(0, 6); }

/** requete({ methode, url, delai }) → { status, texte } */
export function creerChemins({ requete, maintenant = () => Date.now(), crypto = globalThis.crypto, vie = 60e3, delai = 2500 }) {
  const sur = new Map();   // url → quand il a prouvé que c'était lui
  const defi = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
  /** qui répond là ? { la, nexus, nom, prouve } ; sans clé : rien n'est prouvé */
  async function demander(url, cle = '') {
    const d = cle ? defi() : ''; let r = null; try { r = await requete({ methode: 'GET', url: url + '/healthz' + (cle ? '?qui=' + await quiDe(cle) + '&defi=' + d : ''), headers: { Accept: 'application/json' }, delai }); } catch (e) { return { la: false }; } if (!r || r.status !== 200) return { la: false };
    let x = null; try { x = JSON.parse(r.texte || 'null'); } catch (e) { /* un simple ok */ } const o = x && typeof x === 'object' ? x : {}, prouve = !!(cle && typeof o.preuve === 'string' && o.preuve === await preuveDe(cle, d, new URL(url).host)); if (prouve) sur.set(url, maintenant());
    return { la: true, nexus: !!o.nexus, nom: typeof o.nom === 'string' ? o.nom.trim().slice(0, 40) : '', prouve };
  }
  const chezToi = (url) => url.startsWith('http:');
  /** parler à b = { url, autres, bonne, prouve } : f(url) → la réponse ; surChange() quand la bonne adresse a changé */
  async function parler(b, cle, f, surChange = () => {}) {
    const premiere = b.bonne || b.url; let panne = null;
    try { if (b.prouve && chezToi(premiere) && !(maintenant() - (sur.get(premiere) || -1e12) < vie) && !(await demander(premiere, cle)).prouve) throw new Error('à cette adresse, ce n\'est pas lui'); return await f(premiere); } catch (e) { panne = e; sur.delete(premiere); }
    const l = [b.url, ...(b.autres || [])].filter((u) => u !== premiere && (b.prouve || !chezToi(u))); if (!l.length) throw panne;
    const u = await Promise.any(l.map(async (x) => { const r = await demander(x, cle); if (!(b.prouve ? r.prouve : r.la)) throw new Error('non'); return x; })).catch(() => null); if (!u) throw panne;
    const r = await f(u); if (u === b.url) delete b.bonne; else b.bonne = u; surChange(); return r;
  }
  return { demander, parler, oublier: () => sur.clear() };
}
