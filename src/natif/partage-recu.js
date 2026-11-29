// @bion jOSPartageRecu — ce que « partager avec ploxi0n » (la feuille de partage d'iOS) a reçu : relever, montrer, ranger | api: creerPartageRecu, resume, aEffacer
// ⇪ (0.99.83, RS-7 : « avoir l'option partager avec ploxi0n »). L'extension PloxionPartage (ios/App/PloxionPartage) pose ce qu'on lui donne dans
// l'App Group ; PloxiPartage (AppDelegate.swift) le liste. Au lancement, au retour au premier plan et sur ploxi0n://partage, l'app le relève et
// le montre dans une feuille, un envoi à la fois : les photos en vignettes, les fichiers, le lien, le texte. Ranger :
//   ⬡ dans mon boxion   les fichiers (et le texte, le lien) dans le FS du labo, Reçus/ (connecté)
//   ✎ un tsoin          une ligne dans ton journal (le texte, le lien, les noms des fichiers)
//   ↗ ouvrir le lien    un lien de ploxion s'ouvre dans l'app, les autres dans le navigateur
//   ◇ à un ploxion      il s'ouvre avec le partage (params.partage) et le reçoit sur jOSPorts (« partage ») ; les fichiers restent un jour
//   plus tard · jeter
// Ce qui est rangé est effacé de l'App Group (le tsoin, le boxion) ; envoyé à un ploxion : effacé le lendemain (le ploxion a eu le temps de le lire).

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IMAGE = /\.(jpe?g|png|gif|heic|heif|webp)$/i, VIDEO = /\.(mov|mp4|m4v)$/i;
const taille = (n) => (!(n > 0) ? '' : n < 1024 ? n + ' o' : n < 1048576 ? Math.round(n / 1024) + ' Ko' : (n / 1048576).toFixed(1).replace('.', ',') + ' Mo');

/** un envoi en quelques mots (le titre de la feuille, la ligne du tsoin) */
export function resume(r) {
  const f = (r && r.fichiers) || [], l = (r && r.liens) || [], t = String((r && r.texte) || '').trim();
  const im = f.filter(x => IMAGE.test(x.nom || '')).length, vi = f.filter(x => VIDEO.test(x.nom || '')).length, au = f.length - im - vi;
  const morceaux = [im ? (im > 1 ? im + ' photos' : 'une photo') : '', vi ? (vi > 1 ? vi + ' vidéos' : 'une vidéo') : '', au ? (au > 1 ? au + ' fichiers' : 'un fichier') : '', l.length ? (l.length > 1 ? l.length + ' liens' : 'un lien') : '', t && !l.length ? 'un texte' : ''].filter(Boolean);
  return morceaux.length ? morceaux.join(', ') : 'rien';
}

/** les envois envoyés à un ploxion depuis plus d'un jour : à effacer */
export function aEffacer(envoyes, maintenant = Date.now()) {
  return Object.entries(envoyes || {}).filter(([, le]) => maintenant - le > 864e5).map(([id]) => id);
}

export function creerPartageRecu({ W = globalThis.window, plugin = null, convertir = (c) => c, boxion = null, versBoxion = null, ouvrirLien = null, ploxions = () => [], ouvrirPloxion = null, vibrer = () => {}, maintenant = () => Date.now() } = {}) {
  const D = W && W.document;
  let enCours = null, ouvert = false;
  const vus = new Set();   // montrés pendant cette session (« plus tard » : pas une seconde fois avant le prochain retour au premier plan)
  const lireEnvoyes = async () => { try { return (boxion && await boxion.get('reglages', 'partage-envoyes')) || {}; } catch (e) { return {}; } };
  const garderEnvoyes = (v) => (boxion ? boxion.put('reglages', 'partage-envoyes', v).catch(() => {}) : Promise.resolve());

  async function effacer(id) { try { if (plugin) await plugin.effacer({ id }); } catch (e) { /* déjà parti */ } }

  /** relever la boîte : montre le premier envoi pas encore vu ; → le nombre en attente */
  async function relever({ nouveau = false } = {}) {
    if (!plugin || !D) return 0;
    if (enCours) return enCours;
    enCours = (async () => {
      let l = [];
      try { const r = await plugin.recus(); l = (r && Array.isArray(r.recus)) ? r.recus : []; } catch (e) { l = []; }
      const env = await lireEnvoyes(), vieux = aEffacer(env, maintenant());
      for (const id of vieux) { await effacer(id); delete env[id]; }
      if (vieux.length) await garderEnvoyes(env);
      if (nouveau) vus.clear();
      const attente = l.filter(r => r && r.id && !env[r.id]);
      const premier = attente.find(r => !vus.has(r.id));
      if (premier && !ouvert) montrer(premier);
      return attente.length;
    })();
    try { return await enCours; } finally { enCours = null; }
  }

  function montrer(r) {
    vus.add(r.id); ouvert = true;
    const f = r.fichiers || [], l = r.liens || [], t = String(r.texte || '').trim();
    const v = D.createElement('div'); v.className = 'px-voile px-recu-voile';
    const vignettes = f.filter(x => IMAGE.test(x.nom || '') && x.chemin).slice(0, 8).map(x => '<img src="' + esc(convertir(x.chemin)) + '" alt="">').join('');
    const autres = f.filter(x => !IMAGE.test(x.nom || '') || !x.chemin).map(x => '<li>' + esc(x.nom) + (x.taille ? ' <small>' + taille(x.taille) + '</small>' : '') + '</li>').join('');
    const px = (ploxions() || []).filter(p => p && p.id && p.id !== 'accueil').slice(0, 60);
    v.innerHTML = '<div class="px-tiroir px-recu"><p class="px-recu-t">⇪ reçu : ' + esc(resume(r)) + '</p>'
      + (vignettes ? '<div class="px-recu-im">' + vignettes + '</div>' : '')
      + (autres ? '<ul class="px-recu-f">' + autres + '</ul>' : '')
      + l.map(u => '<p class="px-recu-l">' + esc(u) + '</p>').join('')
      + (t ? '<p class="px-recu-x">' + esc(t.slice(0, 600)) + '</p>' : '')
      + (versBoxion && f.length ? '<button type="button" data-recu="boxion">⬡ dans mon boxion<small>les fichiers dans Reçus/ (connecté au labo)</small></button>' : '')
      + (boxion ? '<button type="button" data-recu="tsoin">✎ un tsoin<small>une ligne dans ton journal</small></button>' : '')
      + (l.length && ouvrirLien ? '<button type="button" data-recu="lien">↗ ouvrir le lien</button>' : '')
      + (px.length && ouvrirPloxion ? '<button type="button" data-recu="ploxion">◇ à un ploxion<small>il s\'ouvre avec ce que tu partages</small></button><div class="px-recu-px" hidden>' + px.map(p => '<button type="button" data-recu-px="' + esc(p.id) + '">' + esc(p.nom || p.id) + '</button>').join('') + '</div>' : '')
      + '<button type="button" data-recu="jeter">✕ jeter</button>'
      + '<p class="px-recu-info" data-recu-info></p>'
      + '<button type="button" data-recu="plus-tard">plus tard</button></div>';
    D.body.appendChild(v);
    const info = (x) => { const p = v.querySelector('[data-recu-info]'); if (p) p.textContent = x; };
    const fermer = () => { v.remove(); ouvert = false; W.setTimeout(() => { relever().catch(() => {}); }, 400); };   // le suivant, s'il y en a
    v.addEventListener('click', async (e) => {
      if (e.target === v) { fermer(); return; }
      const b = e.target.closest('[data-recu],[data-recu-px]'); if (!b) return;
      const k = b.getAttribute('data-recu');
      try {
        if (k === 'plus-tard') { fermer(); return; }
        if (k === 'jeter') { await effacer(r.id); vibrer('selection'); fermer(); return; }
        if (k === 'tsoin') {
          const d = [t, ...l, ...f.map(x => x.nom)].filter(Boolean).join(' · ').slice(0, 1000);
          await boxion.append('tsoins', { kind: 'action', k: 'partage', d: '⇪ ' + resume(r) + (d ? ' : ' + d : ''), source: 'partage' });
          await effacer(r.id); vibrer('succes'); fermer(); return;
        }
        if (k === 'lien') { ouvrirLien(l[0]); await effacer(r.id); fermer(); return; }
        if (k === 'ploxion') { const z = v.querySelector('.px-recu-px'); if (z) z.hidden = !z.hidden; return; }
        if (k === 'boxion') {
          info('j\'envoie…'); let ok = 0, refus = false;
          for (const x of f) {
            if (!x.chemin) continue;
            const blob = await (await W.fetch(convertir(x.chemin))).blob();
            const res = await versBoxion(new W.File([blob], x.nom, { type: blob.type || '' }), 'Reçus/' + x.nom);
            if (res === null) { refus = true; break; } if (res) ok++;
          }
          if (refus) { info('pas connecté au labo : ⚙ › Compte'); vibrer('erreur'); return; }
          info(ok + ' sur ' + f.length + ' dans ton boxion (Reçus)'); vibrer(ok ? 'succes' : 'erreur');
          if (ok === f.length) { await effacer(r.id); W.setTimeout(fermer, 900); }
          return;
        }
        const id = b.getAttribute('data-recu-px');
        if (id && ouvrirPloxion) {
          const partage = { texte: t, liens: l, fichiers: f.map(x => ({ nom: x.nom, type: x.type, taille: x.taille, src: x.chemin ? convertir(x.chemin) : null })), le: r.le || maintenant() };
          const env = await lireEnvoyes(); env[r.id] = maintenant(); await garderEnvoyes(env);
          v.remove(); ouvert = false;
          await ouvrirPloxion(id, partage);
        }
      } catch (er) { info((er && er.message) || 'raté'); vibrer('erreur'); }
    });
  }

  return { relever, montrer };
}
