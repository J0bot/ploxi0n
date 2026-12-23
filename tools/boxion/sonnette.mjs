// 🔔 LA SONNETTE d'un boxion (docs/SONNETTE.md) : la référence, en mémoire, pour les tests et pour RS-B. Une file par appareil, l'écoute longue (« ecoute »), et Apple
// (APNs) pour réveiller un iPhone : la clé .p8 ne vit QUE ici, jamais dans l'app. Aucun Google : un Android garde l'écoute ouverte lui-même.
import http2 from 'node:http2';
import { jwtApns, corpsApns } from '../push/envoyer-push.mjs';
const TENIR = { note: 7 * 864e5, appel: 45e3, fin: 120e3, signal: 120e3 };   // au-delà, plus personne n'en veut : un appel d'hier ne sonne pas ce matin
const ID = /^[a-z0-9-]{8,64}$/i, HEX = /^[0-9a-f]{64,200}$/i, court = (s, n) => String(s == null ? '' : s).slice(0, n);

/** apns({ jeton, voip, corps }) → { status, raison } ; ice : les serveurs que les deux téléphones essaient pour se joindre (vide : le même réseau, ou le VPN) */
export function creerSonnette({ maintenant = () => Date.now(), apns = null, ice = [], garder = 200 } = {}) {
  const la = new Map(); let n = 0;   // id → { id, nom, plateforme, jeton, voip, vu, file, attentes }
  const vivants = (a) => { const t = maintenant(); a.file = a.file.filter((m) => t - m.le < (TENIR[m.type] || 6e4)).slice(-garder); return a.file; };
  const reveiller = (a) => { const l = a.attentes; a.attentes = []; for (const f of l) f(); };
  async function pousser(a, m) {
    if (!apns || a.plateforme !== 'ios') return; const voip = m.type === 'appel';
    if (voip ? !a.voip : m.type !== 'note' || !a.jeton || a.attentes.length) return;   // une note : pas si l'app écoute déjà. JAMAIS un push d'appel pour autre chose qu'un appel : iOS couperait l'app
    const r = await apns({ jeton: voip ? a.voip : a.jeton, voip, corps: voip ? { appel: m.appel, de: m.de, nom: m.nom, video: !!m.video, n: m.n } : corpsApns({ titre: m.titre, texte: m.texte, sujet: m.sujet || 'boxion', ouvrir: m.ouvrir, params: m.params }) }).catch(() => null);
    if (r && (r.status === 410 || /BadDeviceToken|Unregistered/.test(r.raison || ''))) { if (voip) a.voip = null; else a.jeton = null; }   // Apple ne le connaît plus : on l'oublie
  }
  /** → { status, data } ; la clé a déjà été vérifiée */
  async function repondre(methode, chemin, corps) {
    const u = new URL(chemin, 'http://b'), p = u.pathname.replace(/^\/px\/boxion\/sonnette/, ''), c = corps && typeof corps === 'object' ? corps : {}, non = (status, message) => ({ status, data: { ok: false, message } });
    if (methode === 'GET' && p === '/appareils') return { status: 200, data: { appareils: [...la.values()].map(({ id, nom, plateforme, vu, attentes }) => ({ id, nom, plateforme, vu, ecoute: attentes.length > 0 })) } };   // jamais les jetons
    if (methode === 'POST' && p === '/appareils') {
      if (!ID.test(c.id || '') || (c.jeton && !HEX.test(c.jeton)) || (c.voip && !HEX.test(c.voip))) return non(422, 'un id, et des jetons en hexadécimal'); if (!la.has(c.id) && la.size >= 50) return non(429, 'trop d\'appareils');
      for (const x of la.values()) if (x.id !== c.id) { if (c.jeton && x.jeton === c.jeton) x.jeton = null; if (c.voip && x.voip === c.voip) x.voip = null; }   // un jeton n'a qu'un appareil
      const a = la.get(c.id) || { id: c.id, file: [], attentes: [] }; Object.assign(a, { nom: court(c.nom, 40) || 'un téléphone', plateforme: c.plateforme === 'ios' ? 'ios' : c.plateforme === 'android' ? 'android' : 'web', vu: maintenant() }); if ('jeton' in c) a.jeton = c.jeton || null; if ('voip' in c) a.voip = c.voip || null; la.set(c.id, a);
      return { status: 200, data: { ok: true, ice, n: a.file.length ? a.file[a.file.length - 1].n : n } };
    }
    if (methode === 'POST' && p === '/oublier') { const a = la.get(c.id); if (a) { la.delete(c.id); reveiller(a); } return { status: 200, data: { ok: true } }; }
    if (methode === 'POST' && p === '/envoyer') {
      if (!TENIR[c.type]) return non(422, 'type : note, appel, fin ou signal'); if (c.type !== 'note' && !ID.test(c.appel || '')) return non(422, 'un appel a son id'); if (JSON.stringify(c).length > 64000) return non(413, 'trop gros');
      const vers = c.a === 'tous' ? [...la.values()].filter((x) => x.id !== c.de) : [la.get(c.a)].filter(Boolean); if (!vers.length) return non(404, 'cet appareil n\'est pas là');
      const m = { n: ++n, le: maintenant(), type: c.type, de: court(c.de, 64) }; for (const k of ['appel', 'nom', 'titre', 'texte', 'ouvrir', 'sujet', 'raison']) if (c[k] != null) m[k] = court(c[k], k === 'texte' ? 1000 : 120); if (c.video) m.video = true; for (const k of ['params', 'd']) if (c[k] != null) m[k] = c[k];
      await Promise.all(vers.map(async (a) => { a.file.push(m); vivants(a); const s = pousser(a, m); reveiller(a); await s; })); return { status: 200, data: { ok: true, remis: vers.length, n: m.n } };
    }
    if (methode === 'GET' && p === '/ecoute') {
      const a = la.get(u.searchParams.get('id')); if (!a) return non(404, 'déclare-toi d\'abord'); const de = +u.searchParams.get('de') || 0, attente = Math.min(55, Math.max(0, +u.searchParams.get('attente') || 0)) * 1000; a.vu = maintenant();
      const lire = () => vivants(a).filter((m) => m.n > de); let l = lire();
      if (!l.length && attente) { await new Promise((ok) => { const f = () => { clearTimeout(t); ok(); }, t = setTimeout(() => { a.attentes = a.attentes.filter((x) => x !== f); ok(); }, attente); a.attentes.push(f); }); l = lire(); }
      return { status: 200, data: { n: l.length ? l[l.length - 1].n : de, l } };
    }
    return non(404, 'pas ici');
  }
  return { repondre, appareils: la };
}

/** Apple : une connexion HTTP/2 gardée, un JWT réutilisé 40 minutes (il refuse qu'on en change sans cesse) ; hote : la production, ou un faux Apple dans les tests */
export function creerApns({ cle, kid, team, topic = 'ch.j0bot.ploxi0n', hote = 'https://api.push.apple.com', maintenant = () => Date.now() }) {
  let s = null, jwt = '', le = 0;
  const lien = () => { if (!s || s.closed || s.destroyed) { s = http2.connect(hote); s.on('error', () => { s = null; }); s.unref(); } return s; };
  const envoyer = ({ jeton, voip = false, corps }) => new Promise((ok, ko) => {
    if (maintenant() - le > 40 * 6e4) { le = maintenant(); jwt = jwtApns({ cle, kid, team, maintenant: le }); }
    const q = lien().request({ ':method': 'POST', ':path': '/3/device/' + jeton, authorization: 'bearer ' + jwt, 'apns-topic': topic + (voip ? '.voip' : ''), 'apns-push-type': voip ? 'voip' : 'alert', 'apns-priority': '10', 'apns-expiration': String(voip ? Math.floor(maintenant() / 1000) + 30 : Math.floor(maintenant() / 1000) + 86400), 'content-type': 'application/json' });
    let status = 0, t = ''; q.on('response', (h) => { status = h[':status']; }); q.on('data', (d) => { t += d; }); q.on('end', () => { let raison = ''; try { raison = JSON.parse(t || '{}').reason || ''; } catch (e) { /* */ } ok({ status, raison }); }); q.on('error', ko); q.setTimeout(10e3, () => q.close()); q.end(JSON.stringify(corps));
  });
  return Object.assign(envoyer, { fermer: () => { if (s) s.close(); s = null; } });
}
