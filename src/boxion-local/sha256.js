// SHA-256 d'un texte, en hexadécimal. WebCrypto quand il est là ; sinon en JS : un navigateur ne donne pas crypto.subtle à une page en http, et
// c'est ainsi qu'un PC ouvre ploxi0n servi par ton téléphone (2.0.5, src/natif/servir.js). (tests/servir.test.mjs les compare)
const hex = (u) => Array.from(u, (b) => b.toString(16).padStart(2, '0')).join('');
export function sha256Js(octets) {
  const K = [], H = []; let n = 2; const frac = (x) => ((x - Math.floor(x)) * 4294967296) | 0;
  while (K.length < 64) { let p = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; } if (p) { if (H.length < 8) H.push(frac(Math.sqrt(n))); K.push(frac(Math.cbrt(n))); } n++; }
  const l = octets.length, m = new Uint8Array((((l + 8) >> 6) + 1) << 6), v = new DataView(m.buffer), w = new Int32Array(64), r = (x, k) => (x >>> k) | (x << (32 - k)); m.set(octets); m[l] = 128; v.setUint32(m.length - 8, Math.floor(l / 536870912)); v.setUint32(m.length - 4, (l << 3) >>> 0);
  for (let i = 0; i < m.length; i += 64) {
    for (let t = 0; t < 16; t++) w[t] = v.getInt32(i + t * 4); for (let t = 16; t < 64; t++) { const a = w[t - 15], b = w[t - 2]; w[t] = (w[t - 16] + (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) + w[t - 7] + (r(b, 17) ^ r(b, 19) ^ (b >>> 10))) | 0; }
    let [a, b, c, d, e, f, g, h] = H; for (let t = 0; t < 64; t++) { const x = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[t] + w[t]) | 0, y = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0; h = g; g = f; f = e; e = (d + x) | 0; d = c; c = b; b = a; a = (x + y) | 0; }
    [a, b, c, d, e, f, g, h].forEach((x, k) => { H[k] = (H[k] + x) | 0; });
  }
  const o = new Uint8Array(32), d = new DataView(o.buffer); H.forEach((x, k) => d.setInt32(k * 4, x)); return o;
}
export async function sha256(texte) {
  const o = new TextEncoder().encode(texte), S = globalThis.crypto && globalThis.crypto.subtle;
  return hex(S ? new Uint8Array(await S.digest('SHA-256', o)) : sha256Js(o));
}
