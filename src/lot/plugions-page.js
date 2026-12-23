// ◈ LES PLUGIONS (2.1.0) : ce que ce téléphone sait faire, un par un, avec un essai ; et la partie web de ploxi0n, mise à jour depuis ton boxion.
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mo = (n) => (n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' Ko' : (Math.round(n / 104857.6) / 10).toLocaleString('fr-CH') + ' Mo');
export function creerPlugionsPage({ W = globalThis.window, liste = [], maj = null, ploxions = () => [], apercu = null, vibrer = () => {}, version = '' }) {
  const D = W.document, attendre = (ms) => new Promise((f) => W.setTimeout(f, ms));
  function mount(hote) {
    let vivant = true, trouve = null; const la = liste.filter((d) => !d.raison()), non = liste.filter((d) => d.raison());
    const ligne = (d) => '<div class="px-pn-l"><span>' + d.g + ' ' + esc(d.nom) + '<small data-pn-dit="' + d.id + '">' + esc(d.raison() || d.fait) + '</small></span>' + (d.raison() ? '' : '<button type="button" data-neurone data-pn="' + d.id + '" aria-label="essayer ' + esc(d.nom) + '">essayer</button>') + '</div>';
    hote.innerHTML = '<div class="px-page" data-neurones><p class="px-grave">◈ plugions</p>'
      + (maj ? '<div class="px-pn"><div class="px-pn-l"><span>⟳ ploxi0n ' + esc(version) + '<small data-pn-maj>une nouvelle version peut venir de ton boxion, sans nouveau build</small></span><button type="button" data-neurone data-pn-a="chercher">chercher</button></div></div>' : '')
      + (la.length ? '<p class="px-pn-t">ce téléphone sait</p><div class="px-pn">' + la.map(ligne).join('') + '</div>' : '') + (non.length ? '<p class="px-pn-t">pas ici</p><div class="px-pn">' + non.map(ligne).join('') + '</div>' : '') + '</div>';
    const dire = (id, t) => { const e = hote.querySelector('[data-pn-dit="' + id + '"]'); if (vivant && e) e.textContent = t; }, direMaj = (t) => { const e = hote.querySelector('[data-pn-maj]'); if (vivant && e) e.textContent = t; };
    async function clic(ev) {
      const b = ev.target.closest('[data-pn],[data-pn-a]'); if (!b || b.disabled) return; const id = b.getAttribute('data-pn'), a = b.getAttribute('data-pn-a'); b.disabled = true;
      try {
        if (id) { const d = liste.find((x) => x.id === id); dire(id, '…'); dire(id, '✓ ' + (await d.essai(d.x, { attendre, ploxions, apercu, ios: W.Capacitor && W.Capacitor.getPlatform && W.Capacitor.getPlatform() === 'ios' }))); vibrer('succes'); return; }
        if (a === 'revenir') { await maj.revenir(); return; }
        if (a === 'prendre' && trouve) { await maj.installer(trouve, ({ fait, total }) => direMaj(total ? 'je prends ' + mo(fait) + ' sur ' + mo(total) : 'je vérifie')); direMaj('✓ elle démarre'); return; }
        direMaj('je demande à tes boxions…'); trouve = await maj.chercher(); if (!vivant) return; if (!trouve) { direMaj('rien de plus récent chez tes boxions'); return; }
        direMaj(trouve.v + ' chez ' + trouve.boxion + (trouve.possible ? (trouve.notes.length ? ' : ' + trouve.notes.join(' · ') : '') : ' : elle demande un nouveau build')); if (trouve.possible) { b.setAttribute('data-pn-a', 'prendre'); b.textContent = 'prendre'; }
      } catch (e) { const t = '⚠ ' + String((e && e.message) || e); if (id) dire(id, t); else direMaj(t); vibrer('erreur'); } finally { b.disabled = false; }
    }
    hote.addEventListener('click', clic);
    if (maj) maj.etat().then((e) => { if (!vivant) return; if (e.ratee) direMaj('⚠ la version ' + e.ratee.replace(/-[0-9a-f]+$/, '') + ' n\'a pas démarré : je suis revenu à celle du build'); if (e.id) { const b = D.createElement('div'); b.className = 'px-pn-l'; b.innerHTML = '<span>↩ Revenir à celle du build<small>celle-ci est venue de ton boxion</small></span><button type="button" data-neurone data-pn-a="revenir">revenir</button>'; hote.querySelector('.px-pn').appendChild(b); } }).catch(() => {});
    return { unmount() { vivant = false; hote.removeEventListener('click', clic); hote.innerHTML = ''; } };
  }
  W.jOSApps = W.jOSApps || {}; W.jOSApps['plugions-natifs'] = { manifest: { id: 'plugions-natifs', name: 'Plugions', icon: '◈' }, mount };
  return { mount, ploxion: { id: 'plugions-natifs', nom: 'Plugions', icone: '◈', interne: true } };
}
