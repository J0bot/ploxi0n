// ⬡ (2.3.2, l'audit des 732 ploxions du marketplace) QUELS FICHIERS SONT DANS L'APP. Un ploxion du labo demande « /data/recettes.json », « /bions/doom_core.wasm »,
// « /vendor/mqtt.min.js » : trois dossiers que l'app gardait pour elle SANS les avoir (36 fichiers, une quarantaine de ploxions : cuisine sans recettes, DOOM sans
// moteur, chillout sans sa carte…). Règle : un dossier partagé avec le labo ne compte que pour les fichiers réellement embarqués ; le reste se demande au labo.
// La liste suit public/ : tests/fichiers-app.test.mjs échoue si un fichier est ajouté ou retiré sans elle.
const A_NOUS = /^\/(ploxions|assets|marketplace|coeur|oeil|epsylaeu|icons\/3d|vendor\/three-addons|_capacitor_file_|_capacitor_content_)\//;
export const EMBARQUES = new Set(['/fonts/chilltekk.woff2', '/icons/ploxi0n-1024.png', '/icons/ploxi0n-blanc.svg', '/icons/ploxi0n-trait.svg', '/icons/ploxi0n.svg',
  '/bions/jOSBug.js', '/bions/jOSCapturesXion.js', '/bions/jOSFiles.js', '/bions/jOSGame.js', '/bions/jOSGlyphe.js', '/bions/jOSGpg.js', '/bions/jOSKnob.js',
  '/bions/jOSPartage.js', '/bions/jOSSession.js', '/bions/jOSShare.js', '/bions/jOSStore.js', '/bions/jOSSwipe.js', '/bions/jOSXion.js', '/vendor/css/cropper.min.css',
  '/vendor/css/jsxgraph.css', '/vendor/jOSb.js', '/vendor/js/cropper.min.js', '/vendor/js/fflate.min.js', '/vendor/js/jsxgraph.min.js', '/vendor/js/lamejs.min.js',
  '/vendor/js/mammoth.browser.min.js', '/vendor/js/openpgp.min.js', '/vendor/js/pdf-lib.min.js', '/vendor/js/qrcode-generator.js', '/vendor/js/qrcode.min.js',
  '/vendor/js/three.module.js', '/vendor/js/webtorrent.min.js', '/vendor/js/xlsx.full.min.js', '/vendor/three.min.js']);
const nu = (u) => String(u || '').split(/[?#]/)[0];
/** ce chemin (« /vendor/three.min.js?v=2 ») est-il un fichier de l'app ? sinon il se demande au labo */
export const estDeLApp = (u) => { const p = nu(u); return A_NOUS.test(p) || EMBARQUES.has(p); };
/** un fichier public qui n'est pas du texte : le relais rend du texte, il lui faut ses octets */
export const estBinaire = (u) => /^\/(?!px\/boxion\/|fs\/|chaoxion\/)[A-Za-z0-9_./-]+\.(wasm|bin|glb|gltf|stl|obj|ply|splat|png|jpe?g|webp|gif|mp3|ogg|wav|m4a|ttf|otf|woff2?|zip|pdf)$/i.test(nu(u));
export const blobEnB64 = async (b) => { const o = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < o.length; i += 32768) s += String.fromCharCode.apply(null, o.subarray(i, i + 32768)); return btoa(s); };
export const b64EnBlob = (b64, type = '') => { const s = atob(b64), o = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return new Blob([o], type ? { type } : {}); };
