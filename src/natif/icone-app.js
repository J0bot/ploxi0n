// ◆ L'ICÔNE DE L'APP (0.99.68, RS-7 coord #2127 « je veux changer l'icône de l'application depuis ploxi0n, pck je suis un xeroction » ; #2368
// « je veux que l'icône de l'application soit mon logo dans cette couleur, c'est le logo de ce build LSDION »). iOS ne change l'icône que par
// une icône alternative compilée dans l'app (Assets.xcassets/AppIcon-Xeroction.appiconset, nommée dans ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES)
// et UIApplication.setAlternateIconName (PloxiApple.icone / iconeActuelle, AppDelegate.swift). Hors iPhone : rien ne change, on le dit.
import { surPromesse } from './plugin-sur.js';

export const ICONES = [['', '◇', 'l\'icône de base'], ['AppIcon-Xeroction', '◆', 'ton logo de xeroction, violet']];

/** plugin : PloxiApple (ou un double dans les tests) ; natif : est-on dans l'app iOS */
export function creerIconeApp({ plugin = null, natif = () => false } = {}) {
  const P = () => (plugin ? surPromesse(plugin) : null);
  async function actuelle() {
    if (!natif() || !P() || !P().iconeActuelle) return { nom: '', possible: false };
    try { const r = await P().iconeActuelle(); return { nom: (r && r.nom) || '', possible: !!(r && r.possible) }; } catch (e) { return { nom: '', possible: false }; }
  }
  async function changer(nom) {
    if (!ICONES.some(([k]) => k === nom)) throw new Error('icône inconnue');
    if (!natif() || !P() || !P().icone) throw new Error('seulement dans l\'app sur l\'iPhone');
    await P().icone({ nom });
    return nom;
  }
  return { actuelle, changer };
}
