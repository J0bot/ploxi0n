//! La mesure d'un xerbion minuscule : trois couches denses de n sur n, `fois` fois. Des poids inventés : ce n'est pas un modèle, c'est un chronomètre.
//! Compilé en WebAssembly avec les instructions vectorielles (simd128 : Safari 16.4 et après). Lu par src/banc/sondes-bions.js.

/// une couche : y = max(0, W·x), par paquets de seize (le compilateur les vectorise)
fn dense(w: &[f32], x: &[f32], y: &mut [f32]) {
    let n = x.len();
    for (i, o) in y.iter_mut().enumerate() {
        let l = &w[i * n..i * n + n];
        let mut s = [0f32; 16];
        for (a, b) in l.chunks_exact(16).zip(x.chunks_exact(16)) { for k in 0..16 { s[k] += a[k] * b[k]; } }
        *o = s.iter().sum::<f32>().max(0.);
    }
}
/// n : un multiple de 16, de 16 à 2048 ; rend la somme de la sortie (pour que rien ne soit effacé par le compilateur)
#[unsafe(no_mangle)]
pub extern "C" fn passe(n: usize, fois: usize) -> f32 {
    let n = (n.clamp(16, 2048) / 16) * 16;
    let w: Vec<f32> = (0..n * n).map(|i| ((i * 7919 % 1000) as f32 - 480.) / (500. * n as f32)).collect();
    let (mut x, mut y) = (vec![0.5f32; n], vec![0f32; n]);
    for _ in 0..fois { for _ in 0..3 { dense(&w, &x, &mut y); std::mem::swap(&mut x, &mut y); } x[0] += 1.; }
    x.iter().sum()
}
#[cfg(test)]
mod tests { #[test] fn elle_calcule() { let a = super::passe(64, 3); assert!(a.is_finite() && a > 0.); assert_eq!(a, super::passe(70, 3), "arrondi à 64"); } }
