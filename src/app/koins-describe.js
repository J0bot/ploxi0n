// @bion jOSKoinsDescribe — les koins d'un ploxion du labo, lus dans son describe() (comme jOSXerkoin au labo), lancés par jOSPorts | api: actionsDescribe, lancerAction
// △ (0.99.78, RS-1 dans docs/LOT-DU-JOUR.md : « au labo, les koins d'un ploxion = jOSApps[id].describe().items dont act.port est posé, lancés par
// jOSPorts.emit(port, payload) ; relire describe() après mount, pas une seule fois »). L'app relit describe() à CHAQUE ouverture des koins.
// Le même tri que jOSXerkoin (le champ p, 9 par défaut), les mêmes ports (« ploxion.<id>.<cmd> » ou une commande du ploxion lui-même).

/** les actions d'un ploxion (son describe()) : [{ glyphe, nom, port, payload }] ; 8 au plus */
export function actionsDescribe(A) {
  let d = null; try { d = A && typeof A.describe === 'function' ? A.describe() : null; } catch (e) { d = null; }
  const acts = [];
  (function f(l) { for (const x of (Array.isArray(l) ? l : [])) { if (!x) continue; if (x.act && x.act.port) acts.push(x); if (x.items) f(x.items); } })(d && d.items);
  acts.sort((a, b) => (a.p || 9) - (b.p || 9));
  return acts.slice(0, 8).map(x => ({ glyphe: String(x.icon || x.glyphe || x.emoji || '◇').slice(0, 4), nom: String(x.label || x.title || x.nom || x.id || '').slice(0, 14), port: String(x.act.port), payload: x.act.payload || {} }));
}

/** lancer une action : « ploxion.<id>.<cmd> » → jOSPorts.emit(id, cmd, payload) ; sinon emit(<le ploxion>, port, payload) */
export function lancerAction(id, a, W = globalThis.window) {
  if (!a || !W || !W.jOSPorts || typeof W.jOSPorts.emit !== 'function') return false;
  const m = /^ploxion\.([^.]+)\.(.+)$/.exec(a.port);
  try { if (m) W.jOSPorts.emit(m[1], m[2], a.payload || {}); else W.jOSPorts.emit(id, a.port, a.payload || {}); return true; } catch (e) { return false; }
}
