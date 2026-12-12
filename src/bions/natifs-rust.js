// ⧉ LES PLOXIONS EN RUST DANS L'APP (0.99.105, 12.12.2026). RS-7 : « tout ce qu'on a fait sur le labo, tous les ploxions en Rust pur, il faut
// les faire sur l'application ». La même source que xb labo (xerboxion-rt/dist/ploxions-natifs), compilée en wasm par
// xerboxion-rt/dist/ploxions-web (egui sur un canvas) : public/natifs/ (index.html, ploxions_web.js, ploxions_web_bg.wasm). Aujourd'hui :
// le pinout de chaque carte (Raspberry Pi, Arduino, ESP, les modules, gpio), fractal-fractal (le lapin de Douady), l'exemple ; ceux qui ont
// besoin de la machine (les fichiers, les caméras, le réseau local) viendront par le core.
// Une page plein écran posée par-dessus l'app (un iframe : le wasm garde sa mémoire à lui), fermée par ✕ ; `id` ouvre un ploxion précis.
export function adresseNatifs(id = '') { return 'natifs/index.html' + (id ? '#' + encodeURIComponent(id) : ''); }

export function ouvrirNatifs({ W = globalThis.window, id = '' } = {}) {
  const D = W.document;
  const p = D.createElement('div');
  p.className = 'px-natifs';
  p.style.cssText = 'position:fixed;inset:0;z-index:9000;background:#07050c;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top)';
  p.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;color:#e8e0f0;font:15px system-ui;padding:8px 14px"><b>⧉ les ploxions en Rust</b><button type="button" data-fermer style="background:none;border:0;color:inherit;font-size:22px">✕</button></div>';
  const f = D.createElement('iframe');
  f.src = adresseNatifs(id);
  f.title = 'les ploxions en Rust';
  f.style.cssText = 'flex:1;border:0;width:100%;background:#07050c';
  p.appendChild(f);
  D.body.appendChild(p);
  const fermer = () => p.remove();
  p.querySelector('[data-fermer]').onclick = fermer;
  return { fermer };
}
