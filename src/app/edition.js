// @bion edition — quelle version de ploxi0n est là, et rien n'est perdu en passant de l'une à l'autre : le dire, une fois | api: quoiDire, creerEdition
// ⬡ (2.0.10, RS-7 23.12, le build de l'App Store reçu à la place du complet : « j'ai plus rien, vraiment rien »). Tout était là : la version App Store cachait ses
// ploxions, et rien ne le disait. Trois phrases, chacune une fois :
//   la version App Store sur un téléphone qui en avait plus   → combien sont cachés, et qu'ils reviennent
//   la version complète, de retour                            → ils sont revenus
//   un compte ici, le labo coupé, et il répond (2.2.1)        → il est de retour ; le rallumer, c'est un geste (ce qui est ici part alors chez lui)
//   un compte ici, et le labo qui ne répond pas               → ce qui manque vient de lui ; ce que garde le téléphone est là
// (23.12) RS-7 leur a donné leurs noms : le mode bion (l'App Store) et le mode xeroction (la complète) ; src/app/magasin.js, nomEdition
import { nomEdition } from './magasin.js';
const s = (n) => (n > 1 ? 's' : '');
/** pur : { magasin, avant, version, caches, ploxions, tsoins, compte, labo } → { titre, texte, sauver } | null ; avant = { magasin, labo } gardé la fois d'avant */
export function quoiDire({ magasin, avant = null, version = '', caches = 0, ploxions = 0, tsoins = 0, compte = false, labo = true, coupe = false }) {
  const garde = 'Ce téléphone garde ' + (tsoins ? tsoins + ' tsoin' + s(tsoins) + ' et ' : '') + ploxions + ' ploxion' + s(ploxions) + '. Rien n\'a été effacé.';
  if (magasin) return caches && !(avant && avant.magasin) ? { titre: 'Le mode bion', texte: 'C\'est ploxi0n de l\'App Store : il ne montre que ses ploxions. ' + (caches > 1 ? caches + ' autres sont toujours dans ce téléphone, cachés : ils reviennent' : 'Un autre est toujours dans ce téléphone, caché : il revient') + ' avec le mode xeroction. ' + garde, sauver: true } : null;
  if (avant && avant.magasin) return { titre: 'Le mode xeroction', texte: 'Tes ploxions sont revenus. ' + garde, sauver: false };
  if (compte && coupe && labo && !(avant && avant.retour)) return { titre: 'Le labo est de retour', texte: 'Il est coupé dans ce téléphone. Rallumé, tes ploxions retrouvent ce qu\'il garde, et ce que tu as écrit ici, aussi pendant la coupure, part chez lui avec ton compte. Tu peux le couper quand tu veux : ⚙ › Réseau.', sauver: false, allumer: true };
  if (compte && !labo && !(avant && avant.labo === version)) return { titre: 'Le labo ne répond pas', texte: 'Ce qui venait de lui ne s\'affiche pas en ce moment. ' + garde, sauver: true };
  return null;
}
/** compter() → { caches, ploxions, tsoins } ; labo() → Promise<bool> : répond-il ? ; sauver() → le fichier de sauvegarde */
export function creerEdition({ W = globalThis.window, boxion, magasin, version, compter, compte = () => false, labo = async () => true, coupe = () => false, allumer = null, sauver = null, vibrer = () => {}, attente = 400 }) {
  const D = W.document;
  function montrer(x) {
    const f = D.createElement('div'); f.className = 'px-voile px-edition'; f.innerHTML = '<div class="px-tiroir" role="dialog" aria-label="' + x.titre + '"><p class="px-ft">' + x.titre + '</p><p>' + x.texte + '</p><p class="px-sous" data-ed-dit></p>' + (x.allumer && allumer ? '<button class="p" data-ed="allumer">rallumer le labo</button><button data-ed="ok">le laisser coupé</button>' : '<button class="p" data-ed="ok">d\'accord</button>') + (x.sauver && sauver ? '<button data-ed="sauver">tout sauvegarder dans un fichier</button>' : '') + '</div>';
    f.addEventListener('click', async (e) => { const b = e.target.closest('[data-ed]'), a = b ? b.getAttribute('data-ed') : e.target === f ? 'ok' : ''; if (a === 'ok') { f.remove(); vibrer('leger'); } else if (a === 'allumer') { b.disabled = true; vibrer('succes'); f.remove(); await allumer(); } else if (a === 'sauver') { const dit = f.querySelector('[data-ed-dit]'); dit.textContent = '…'; try { dit.textContent = '✓ ' + await sauver(); } catch (er) { dit.textContent = '⚠ ' + String((er && er.message) || er); } } });
    D.body.appendChild(f); return f;   // (2.2.1) pas dans #ploxi0n : le xerminal, posé sur la page, le recouvrait
  }
  /** au lancement ; après les nouveautés et le guide, jamais par-dessus */
  async function auDemarrage() {
    const avant = await boxion.get('reglages', 'edition').catch(() => null), n = await compter(), c = !!compte(), la = magasin || !c || (avant && avant.labo === version) ? true : await labo().catch(() => false);
    const x = quoiDire({ magasin, avant, version, ...n, compte: c, labo: la, coupe: !!coupe() }), retour = (x && x.allumer) || (avant && avant.retour); await boxion.put('reglages', 'edition', { magasin: !!magasin, version, ...(retour ? { retour: true } : {}), ...(!la ? { labo: version } : avant && avant.labo ? { labo: avant.labo } : {}) }).catch(() => {});
    if (!x) return null; for (let i = 0; i < 900 && D.querySelector('.px-voile,.px-guide,.px-tuto'); i++) await new Promise((r) => W.setTimeout(r, attente)); return montrer(x);
  }
  return { auDemarrage, montrer, nom: nomEdition(!!magasin) };
}
