// @bion appel — appeler tes potes (la voix, la vidéo) depuis tes contacts : le meilleur chemin (Téléphone, FaceTime, WhatsApp, Signal, Telegram) | api: creerAppels, cheminsAppel, cleFiche
// ☏ (0.99.96, RS-7 : « je veux […] le ploxion appel, et le ploxion appel vidéo, pour pouvoir appeler mes potes »). Composé, pas rebâti : les fiches du
// ploxion Contacts (src/lot/contacts.js : l'iPhone, .vcf, Telegram… fusionnés), les liens qui ouvrent l'app qui appelle (comme « écrire » de
// bions/contacts.js). Deux ploxions, un bion : ☏ Appel (la voix) et ◉ Appel vidéo. Tes potes (★) en haut, tes appels récents ; tout reste sur le
// téléphone (boxion local « appel/potes », « appel/recents »). Un appel du xerboxion à xerboxion (WebRTC, sans numéro) : le palier d'après (docs).
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
/** la clé stable d'une fiche (son premier numéro, sinon son e-mail, sinon son nom) */
export const cleFiche = (f) => String((f.tel && f.tel[0]) || (f.mail && f.mail[0]) || f.nom || '');

/** les chemins pour appeler une fiche, le meilleur d'abord ; video : FaceTime vidéo ; ios : FaceTime existe */
export function cheminsAppel(f, { video = false, ios = true } = {}) {
  const out = [], t = f && f.tel && f.tel[0], t9 = t ? t.replace(/^\+/, '') : '', m = f && f.mail && f.mail[0], tg = f && f.social && f.social.telegram;
  if (!f) return out;
  if (video) { if (ios && (t || m)) out.push({ via: 'facetime', nom: 'FaceTime', url: 'facetime:' + (t || m) }); }
  else {
    if (t) out.push({ via: 'tel', nom: 'Téléphone', url: 'tel:' + t });
    if (ios && (t || m)) out.push({ via: 'facetime-audio', nom: 'FaceTime audio', url: 'facetime-audio:' + (t || m) });
  }
  if (t) out.push({ via: 'whatsapp', nom: 'WhatsApp', url: 'https://wa.me/' + t9 });
  if (t) out.push({ via: 'signal', nom: 'Signal', url: 'sgnl://signal.me/#p/' + t });
  if (tg) out.push({ via: 'telegram', nom: 'Telegram', url: 'tg://resolve?domain=' + encodeURIComponent(tg) });
  else if (t) out.push({ via: 'telegram', nom: 'Telegram', url: 'tg://resolve?phone=' + t9 });
  return out;
}

/** contacts : le ploxion Contacts ({ pret, fiches(), importerIphone? }) ; ouvrirLien(url) ; ouvrir(id) ; ios ; boxion ; vibrer */
export function creerAppels({ W = globalThis.window, contacts = null, ouvrirLien = () => {}, ouvrir = () => {}, ios = true, boxion = null, vibrer = () => {}, xb = null } = {}) {
  let potes = [], recents = [];
  const pret = (async () => {
    if (boxion) { try { potes = (await boxion.get('appel', 'potes')) || []; } catch (e) { potes = []; } try { recents = (await boxion.get('appel', 'recents')) || []; } catch (e) { recents = []; } }
    if (contacts && contacts.pret) { try { await contacts.pret; } catch (e) { /* */ } }
  })();
  const fiches = () => ((contacts && contacts.fiches && contacts.fiches()) || []).filter(f => (f.tel && f.tel.length) || (f.mail && f.mail.length));
  const garder = () => { if (boxion) { boxion.put('appel', 'potes', potes).catch(() => {}); boxion.put('appel', 'recents', recents).catch(() => {}); } };
  function basculerPote(cle) { potes = potes.includes(cle) ? potes.filter(x => x !== cle) : [cle, ...potes].slice(0, 50); garder(); vibrer('selection'); }
  function appeler(f, ch, video) {
    recents = [{ cle: cleFiche(f), nom: f.nom || cleFiche(f), via: ch.via, video: !!video, le: Date.now() }, ...recents].slice(0, 40); garder();
    vibrer('selection'); ouvrirLien(ch.url);
  }

  function monter(video) {
    return (h) => {
      let q = '', ouverte = null;
      h.innerHTML = '<div class="px-page px-ap"><p class="px-grave">' + (video ? '◉ appel vidéo' : '☏ appel') + '</p>'
        + '<input type="search" class="px-ap-q" data-ap-q placeholder="un pote, un numéro…" enterkeyhint="search" autocomplete="off" aria-label="chercher">'
        + (xb ? '<div data-ap-xb></div>' : '') + '<div data-ap-corps></div></div>';   // ◉ (2.2.0) de ploxi0n à ploxi0n, par ton boxion (src/lot/sonnette-px.js)
      const zx = h.querySelector('[data-ap-xb]'), finXb = xb ? xb.monter(() => { zx.innerHTML = xb.html(video); }) : () => {};
      const corps = h.querySelector('[data-ap-corps]');
      const ligne = (f, etoile) => { const k = cleFiche(f), ch = cheminsAppel(f, { video, ios });
        return '<div class="px-ap-f' + (ouverte === k ? ' ouverte' : '') + '"><button type="button" class="px-ap-nom" data-ap-f="' + esc(k) + '"><b>' + esc(f.nom || k) + '</b><small>' + esc((f.tel && f.tel[0]) || (f.mail && f.mail[0]) || '') + '</small></button>'
          + (ch[0] ? '<button type="button" class="px-ap-vite" data-ap-a="' + esc(k) + '" data-ap-i="0" aria-label="' + esc(ch[0].nom) + '">' + (video ? '◉' : '☏') + '</button>' : '')
          + '<button type="button" class="px-ap-pote' + (etoile ? ' on' : '') + '" data-ap-pote="' + esc(k) + '" aria-label="' + (etoile ? 'retirer de tes potes' : 'ajouter à tes potes') + '">★</button>'
          + (ouverte === k ? '<div class="px-ap-ch">' + ch.map((c, i) => '<button type="button" data-ap-a="' + esc(k) + '" data-ap-i="' + i + '">' + esc(c.nom) + '</button>').join('') + '</div>' : '') + '</div>'; };
      function peindre() {
        const tout = fiches(), s = norm(q), par = new Map(tout.map(f => [cleFiche(f), f]));
        if (!tout.length) {
          corps.innerHTML = '<p class="px-sous">aucun contact avec un numéro dans ploxi0n.</p>' + (contacts && contacts.importerIphone ? '<button type="button" class="px-gros" data-ap-imp><b>◍ importer les contacts de l\'iPhone</b><small>ils restent sur le téléphone</small></button>' : '')
            + '<button type="button" class="px-gros" data-ap-ct><b>◍ ouvrir Contacts</b><small>un .vcf, Telegram, Instagram…</small></button>';
          return;
        }
        if (s) { corps.innerHTML = tout.filter(f => norm([f.nom, ...(f.tel || []), ...(f.mail || [])].join(' ')).includes(s)).slice(0, 80).map(f => ligne(f, potes.includes(cleFiche(f)))).join('') || '<p class="px-sous">personne</p>'; return; }
        const lesPotes = potes.map(k => par.get(k)).filter(Boolean), rec = [], vus = new Set();
        for (const r of recents) { if (vus.has(r.cle) || potes.includes(r.cle)) continue; const f = par.get(r.cle); if (f) { vus.add(r.cle); rec.push(f); } if (rec.length >= 6) break; }
        corps.innerHTML = (lesPotes.length ? '<p class="px-ft">★ tes potes</p>' + lesPotes.map(f => ligne(f, true)).join('') : '<p class="px-sous">★ touche l\'étoile d\'un contact : il monte ici, ton pote à un toucher</p>')
          + (rec.length ? '<p class="px-ft">◷ récents</p>' + rec.map(f => ligne(f, false)).join('') : '')
          + '<p class="px-ft">◍ tous (' + tout.length + ')</p>' + tout.filter(f => !potes.includes(cleFiche(f))).slice(0, 200).map(f => ligne(f, false)).join('');
      }
      const champ = h.querySelector('[data-ap-q]'); champ.addEventListener('input', () => { q = champ.value; peindre(); });
      h.addEventListener('click', async (e) => {
        const so = xb && e.target.closest('[data-so]'); if (so) { xb.clic(so, video); return; }
        if (e.target.closest('[data-ap-imp]')) { try { await contacts.importerIphone(); } catch (er) { /* refusé */ } peindre(); return; }
        if (e.target.closest('[data-ap-ct]')) { ouvrir('contacts'); return; }
        const p = e.target.closest('[data-ap-pote]'); if (p) { basculerPote(p.getAttribute('data-ap-pote')); peindre(); return; }
        const a = e.target.closest('[data-ap-a]');
        if (a) { const f = fiches().find(x => cleFiche(x) === a.getAttribute('data-ap-a')), ch = f && cheminsAppel(f, { video, ios })[+a.getAttribute('data-ap-i') || 0]; if (ch) appeler(f, ch, video); return; }
        const n = e.target.closest('[data-ap-f]'); if (n) { const k = n.getAttribute('data-ap-f'); ouverte = ouverte === k ? null : k; peindre(); }
      });
      pret.then(peindre);
      return { unmount() { finXb(); h.innerHTML = ''; } };
    };
  }
  const voix = monter(false), video = monter(true);
  if (W) { W.jOSApps = W.jOSApps || {}; W.jOSApps.appel = { manifest: { id: 'appel', name: 'Appel', icon: '☏' }, mount: voix }; W.jOSApps['appel-video'] = { manifest: { id: 'appel-video', name: 'Appel vidéo', icon: '◉' }, mount: video }; }

  return { pret, appeler, basculerPote, potes: () => potes.slice(), recents: () => recents.slice(),
    ploxions: [
      { id: 'appel', nom: 'Appel', icone: '☏', interne: true, cat: 'quotidien', description: 'Appelle tes potes : Téléphone, FaceTime audio, WhatsApp, Signal, Telegram ; tes potes en haut, tes appels récents' },
      { id: 'appel-video', nom: 'Appel vidéo', icone: '◉', interne: true, cat: 'quotidien', description: 'Un appel vidéo avec tes potes : FaceTime, WhatsApp, Signal, Telegram, depuis tes contacts' }] };
}
