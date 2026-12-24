// @bion labos — plusieurs labos pour un même compte : celui qui répond sert, un autre prend le relais, et on sait lesquels gardent la même chose | api: LABOS, creerLabos, rejouable
// ⬡ (2.2.1, RS-7 24.12 : « labo.j0bot.ch est de retour […] si labo.j0bot.ch tombe, ça utilise un autre labo de xerboxion.org mais garde toutes les données similaires »).
// Tout le code de l'app écrit « https://labo.j0bot.ch/… » ; ici, à la porte de sortie (src/natif/mur-labo.js), cette adresse devient celle du labo qui sert.
//   - TOMBÉ : pas de réponse, ou une erreur de passerelle (502, 503, 504, 52x), ET une sonde qui échoue. Une route en panne n'est pas un labo en panne.
//   - LA SONDE : GET /api/app/moi SANS jeton → 401 en JSON. Un labo a des comptes, donc il refuse ; un Nexus (docs/BOXION-V1.md) ou un portail Wi-Fi répond autre
//     chose, et ton jeton ne part pas chez eux. Rien de toi n'est dans la sonde.
//   - REJOUER : seulement ce qui peut l'être deux fois sans dégât (lire). Un message envoyé, non : il serait peut-être en double. Un document non plus : il
//     attend dans sa file, et part chez le remplaçant une fois son témoin relu (src/boxion-local/redondance.js, « serveur »).
//   - LE RETOUR : labo.j0bot.ch reprend dès qu'il répond.
// Les documents : le remplaçant reçoit tout ce que garde ce téléphone ; le premier aussi, à son retour. Si les deux noms mènent à la même machine, sa marque le dit, et rien
// ne repart. 'refus' : un labo qui ne connaît pas ton compte ; il ne te déconnecte pas pour autant (src/natif/compte.js).
// La liste est fermée, en https, sous les domaines de RS-7 : personne ne peut y ajouter une adresse à distance, ton jeton n'ira pas ailleurs.
export const LABOS = ['https://labo.j0bot.ch', 'https://www.xerboxion.org', 'https://xerboxion.org'];
export const DIRECT = 'X-Px-Labo';   // « à cette adresse-là, pas à une autre » : retiré à la porte, il ne sort jamais
const PANNE = (s) => s === 502 || s === 503 || s === 504 || (s >= 520 && s <= 530);
const MEMOIRE = 'ploxi0n.labos';

/** peut-on refaire cette requête chez un autre labo sans risquer de faire deux fois la chose ? */
export function rejouable(methode, url) {
  if (/^(GET|HEAD)$/i.test(String(methode || 'GET'))) return true;
  let p = ''; try { p = new URL(String(url)).pathname; } catch (e) { return false; }
  return /^\/api\/app\/(media|passe)$/.test(p);
}
const attendre = (ms) => { let t; const p = new Promise((ok) => { t = setTimeout(() => ok({ lent: true }), ms); }); p.fin = () => clearTimeout(t); return p; };

/**
 * sonder(url, ms) → { status, data } : une requête nue, sans jeton, SOUS le mur (creerMur la branche avec brancher()).
 * liste vide (la version App Store) : ce bion ne fait rien.
 */
export function creerLabos({ W = globalThis.window, liste = LABOS, enLigne = () => W.navigator.onLine !== false, maintenant = () => Date.now(), delai = 5000, lent = 6000, sursis = 1500, patience = 2500 } = {}) {
  const A = liste[0] || '', abonnes = new Set(), vus = new Map();   // origine → { ok, t }
  let sonder = null, courant = A, sortes = {}, enCours = null, personne = 0;   // personne : aucun labo ne répond, on ne redemande pas avant ce moment
  try { const m = JSON.parse(W.localStorage.getItem(MEMOIRE) || 'null') || {}; if (liste.includes(m.courant)) courant = m.courant; for (const o of liste) if (/^(meme|autre|refus)$/.test((m.sortes || {})[o])) sortes[o] = m.sortes[o]; } catch (e) { /* première fois */ }
  const garder = () => { try { W.localStorage.setItem(MEMOIRE, JSON.stringify({ courant, sortes })); } catch (e) { /* */ } };
  const prevenir = () => { for (const f of abonnes) { try { f(); } catch (e) { /* */ } } };
  const poser = (o) => { if (o === courant) return; courant = o; garder(); prevenir(); };

  const chez = (url, o) => { const u = String(url); return u.startsWith(o) && (u.length === o.length || /[/?#]/.test(u[o.length])); };
  /** l'adresse à ouvrir maintenant : « https://labo.j0bot.ch/x » → chez le labo qui sert ; les autres adresses ne bougent pas */
  const vers = (url, o = courant) => (A && o !== A && chez(url, A) ? o + String(url).slice(A.length) : url);
  /** l'inverse : l'adresse d'un labo de la liste → celle que tout le code connaît */
  const canonique = (url) => { const o = liste.find((x) => x !== A && chez(url, x)); return o ? A + String(url).slice(o.length) : url; };

  /** ce labo répond-il, et est-ce bien un labo ? Les réponses servent quelques secondes : cent requêtes en panne ne font qu'une sonde */
  async function vivant(o, { frais = false } = {}) {
    const v = vus.get(o); if (!frais && v && maintenant() - v.t < 4000) return v.ok; if (!sonder) return false;
    let ok = false; const t = attendre(delai + 500);
    try { const r = await Promise.race([sonder(o + '/api/app/moi', delai), t]); let d = r.data; if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { d = null; } } ok = r.status === 429 || (r.status === 401 && !!d && typeof d === 'object'); } catch (e) { /* mort */ } finally { t.fin(); }
    const avant = v ? v.ok : null; vus.set(o, { ok, t: maintenant() }); if (avant !== ok) prevenir(); return ok;
  }
  /** le labo o vient de rater : est-il vraiment tombé ? Rend celui qui sert maintenant (le même, si personne d'autre ne répond). Le premier qui répond suffit : on n'attend pas les muets */
  function suivant(o = courant) {
    if (courant !== o) return Promise.resolve(courant); if (enCours) return enCours; if (!enLigne() || liste.length < 2 || maintenant() < personne) return Promise.resolve(o);
    return (enCours = (async () => {
      const l = liste.filter((x) => x !== o), lui = vivant(o), trouver = (x) => vivant(x).then((ok) => { if (!ok) throw new Error('non'); return x; });
      const autre = Promise.any(l.filter((x) => sortes[x] !== 'refus').map(trouver)).catch(() => Promise.any(l.filter((x) => sortes[x] === 'refus').map(trouver))).catch(() => '');
      // il a raté, un autre a répondu, et sa sonde à lui traîne encore : il est tombé
      const tient = await Promise.race([lui, autre.then((x) => (x ? new Promise((ok) => setTimeout(() => ok(false), sursis)) : lui))]);
      if (tient) return o; const n = await autre; if (n) poser(n); else personne = maintenant() + 30e3; return courant;
    })().finally(() => { enCours = null; }));
  }
  /** labo.j0bot.ch répond de nouveau : il reprend */
  async function revenir() { if (!A || !enLigne()) return courant; personne = 0; if (courant !== A) { if (await vivant(A, { frais: true })) poser(A); else await suivant(courant); } else if (!(await vivant(A))) await suivant(A); return courant; }

  /** à la porte : faire(url) envoie ; la panne d'un labo est essayée chez le suivant, si on peut la rejouer. jeton : cette requête porte le tien ; un remplaçant doit avoir prouvé
   *  depuis peu qu'il est un labo (un nom peut devenir un Nexus, ou une autre machine, entre deux) */
  async function porter(url, methode, faire, { jeton = false } = {}) {
    if (!A || !chez(url, A) || liste.length < 2) return faire(url);
    if (jeton && courant !== A) { const v = vus.get(courant); if (!(v && v.ok && maintenant() - v.t < 600e3) && !(await vivant(courant))) await suivant(courant); if (courant !== A && !(vus.get(courant) || {}).ok) throw new TypeError('aucun labo sûr ne répond'); }
    const o = courant, p = Promise.resolve().then(() => faire(vers(url, o))), t = attendre(lent);
    const x = await Promise.race([p.then((r) => ({ r }), (e) => ({ e })), t]); t.fin();
    const rendre = () => { if (x.lent) return p; if (x.e) throw x.e; return x.r; };
    if (x.r && !PANNE(x.r.status)) { if (jeton && o !== A && x.r.status === 401) noter(o, 'refus'); return x.r; }
    const u = attendre(patience), n = await Promise.race([suivant(o), u.then(() => o)]); u.fin();
    if (n === o || !rejouable(methode, url)) return rendre();
    p.catch(() => {}); return faire(vers(url));
  }

  /** pour ⚙ : 'meme' (le même labo, sous un autre nom), 'autre', 'refus' (il ne connaît pas ton compte) ; un labo qui refuse passe en dernier */
  const noter = (o, sorte) => { if (!liste.includes(o) || (sortes[o] || '') === (sorte || '')) return; if (sorte) sortes[o] = sorte; else delete sortes[o]; garder(); prevenir(); };

  let minuteur = 0;
  return {
    liste: () => liste.slice(), courant: () => courant, sorte: (o) => sortes[o] || '', vers, canonique, porter, vivant, suivant, revenir, noter,
    /** un compte neuf : ceux qui ne connaissaient pas l'ancien ont le droit d'être redemandés */
    compteChange() { for (const o of liste) if (sortes[o] === 'refus') noter(o, ''); },
    /** pour ⚙ : { url, nom, sert, la (true, false, null : pas encore demandé), sorte } */
    etat: () => liste.map((o) => ({ url: o, nom: o.replace(/^https:\/\//, ''), sert: o === courant, la: vus.has(o) ? vus.get(o).ok : null, sorte: o === courant && sortes[o] !== 'refus' ? '' : sortes[o] || '' })),
    regarder: () => Promise.all(liste.map((o) => vivant(o, { frais: true }))).then(() => revenir()),
    ecouter: (f) => { abonnes.add(f); return () => abonnes.delete(f); },
    brancher(f) { sonder = f; },
    demarrer({ attente = 3000, periode = 120e3 } = {}) {
      // tout va bien : une sonde au lancement, puis rien (une requête qui rate suffit à le savoir) ; chez un remplaçant : on guette le retour du premier
      if (!A) return; const doux = () => { if (!W.document.hidden) revenir().catch(() => {}); }, guetter = () => { if (courant !== A) doux(); };
      W.setTimeout(doux, attente); minuteur = W.setInterval(guetter, periode); W.addEventListener('online', guetter); W.document.addEventListener('visibilitychange', guetter);
    },
    arreter: () => W.clearInterval(minuteur),
  };
}
