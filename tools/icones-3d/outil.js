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
};
window.__pret = true;
