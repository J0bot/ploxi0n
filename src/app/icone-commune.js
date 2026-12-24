// ◇ (2.3.2, l'audit des 732 ploxions) window.jOSIcone DANS L'APP. Au labo, la page de chaque ploxion charge /js/xerboxion-icones.js (le moteur d'icônes de ploxi0n,
// justement) puis un petit morceau qui ajoute jOSIcone.px(id). L'app recevait le bion sans son script (un <script> posé par innerHTML ne s'exécute pas) : l'atelier
// des glyphes disait « les icônes du xerboxion ne sont pas chargées », et cinq autres ploxions montraient des cases vides. Ici : le même contrat, avec le moteur
// que l'app a déjà ; aucun deuxième traducteur d'emojis (l'app a le sien), rien à télécharger.
import { svgXerkion, specXerkion, typeDe, categorieDe, TYPES, FORMES, GPAL, CATEGORIES } from './xerkion-icone.js';
import { glyphe, glyphePloxion, versGlyphe, nomDepuisEmoji, GLYPHES } from './glyphes.js';

export function poserIcone(W, { ploxion = () => null, icones = null } = {}) {
  if (W.jOSIcone && W.jOSIcone.px) return W.jOSIcone;
  const ico = () => (icones ? icones.tout() : { tous: {}, mien: {}, glyphes: [], avis: {} });
  const I = {
    source: 'ploxi0n', svg: svgXerkion, spec: specXerkion, typeDe, categorieDe, TYPES, FORMES, GPAL, CATEGORIES, glyphe, genere: glyphePloxion, versGlyphe, nomDepuisEmoji, GLYPHES,
    sansEmoji: () => null, coupe: () => false, icones: ico,
    recharger: () => (icones ? icones.recharger().catch(() => false) : Promise.resolve(false)).then(() => { try { W.document.dispatchEvent(new W.CustomEvent('jos:icones')); } catch (e) { /* */ } return ico(); }),
    /** l'icône d'un ploxion par son id : la retouche du labo, puis la tienne, puis celle que son nom donne */
    px(id, o = {}) {
      const m = ploxion(id) || {}, i = ico(), t = Math.round(+o.size) || 0;
      const svg = svgXerkion({ id, nom: m.nom || m.name || o.nom || id, cat: o.cat || m.cat || null, type: m.type || o.type, koins: m.koins != null ? m.koins : o.koins, xerkion: o.xerkion || i.tous[id] || m.xerkion },
        { fond: o.fond !== false, cls: o.cls || 'xki', perso: o.perso !== undefined ? o.perso : (i.mien[id] || null) });
      return t ? svg.replace('<svg ', '<svg width="' + t + '" height="' + t + '" ') : svg;
    },
  };
  W.jOSIcone = I;
  // l'ancien nom (jOSGlyphIcon(id, { size, cat })) : la même icône ; le bion servi sous ce nom par le labo est en fait sa coquille entière
  if (typeof W.jOSGlyphIcon !== 'function') { const G = (id, o = {}) => I.px(id, { size: o.size || 24, fond: false, cat: o.cat, cls: 'jos-glyphicon xki' }).replace('<svg ', '<svg style="overflow:visible;display:block" '); G.dataUri = (id, o) => 'data:image/svg+xml;utf8,' + encodeURIComponent(G(id, o)); W.jOSGlyphIcon = G; }
  return I;
}
