// ◆ (0.99.85) l'outil des images de repli : le même rendu que l'app (src/app/icones-3d/scene.js), en 2× puis réduit, en WebP
import { creerRendu } from '/src/app/icones-3d/scene.js';
const R = creerRendu({ cote: 384 });
window.icones3d = {
  ids: R.ids,
  rendre: (id, rx = 0, ry = 0) => {
    R.dessiner(id, null, { rx, ry });
    const c = document.createElement('canvas'); c.width = c.height = 192; const x = c.getContext('2d');
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(R.canvas, 0, 0, 192, 192);
    return c.toDataURL('image/webp', 0.9);
  },
  /** (0.99.86) une forme du xerboxion et un glyphe (la planche, la galerie) */
  rendreForme: (forme, glyphe, ry = 0) => { const cle = R.ajouterForme('f|' + forme + '|' + glyphe.length + glyphe.slice(0, 40), forme, glyphe); return window.icones3d.rendre(cle, 0, ry); },
};
window.__pret = true;
