//! Le mode bion de ploxi0n (2.0.9). RS-7, relayé par RS-B le 22.12.2026 : « téléphone couché, le wormion à gauche, le portion à droite, collés ; quand le
//! bion est branché, il apparaît au milieu, il s'ouvre un trou, et les deux faces s'adaptent autour. Toucher les deux en même temps, c'est le trion : on se
//! déplace et on zoome à la fois. »
//!
//! Pur : pas d'horloge, pas d'écran. Le monde est un réseau d'hexagones (le trion), un ploxion par case, les familles côte à côte.
//! - `poser` : la place de chacun, en spirale depuis le centre ;
//! - `pas`   : une image de plus : ce que font les deux pouces et le bion → où l'on est, qui est devant, si l'on entre ;
//! - `trou`  : où va un point quand le trou s'ouvre (les surfaces sont gardées : rien ne disparaît, tout s'écarte).

use crate::js::{champ, nombre};
use serde_json::{Value, json};

/// un ploxion mesure 96 points à zoom 1
pub const UNITE: f64 = 96.;
pub const LOIN: f64 = -1.35; // ln du zoom, au plus loin
pub const PRES: f64 = 1.75;
pub const ENTRER: f64 = 1.45;

fn case(q: i64, r: i64) -> [f64; 2] { [q as f64 + r as f64 / 2., r as f64 * 3f64.sqrt() / 2.] }
/// les n premières cases de la spirale, chaque anneau commence en haut à gauche et tourne comme une montre
pub fn spirale(n: usize) -> Vec<[f64; 2]> {
    let mut v = vec![[0., 0.]];
    let pas: [(i64, i64); 6] = [(1, 0), (0, 1), (-1, 1), (-1, 0), (0, -1), (1, -1)];
    let mut a = 1;
    while v.len() < n {
        let (mut q, mut r) = (0, -a);
        for (dq, dr) in pas { for _ in 0..a { v.push(case(q, r)); q += dq; r += dr; } }
        a += 1;
    }
    v.truncate(n.max(1));
    v
}
fn num(d: &Value, k: &str) -> f64 { let x = nombre(champ(d, k)); if x.is_finite() { x } else { 0. } }
fn paire(v: Option<&Value>) -> Option<[f64; 2]> { let a = v?.as_array()?; let (x, y) = (nombre(a.first()), nombre(a.get(1))); if x.is_finite() && y.is_finite() { Some([x, y]) } else { None } }

/// tourner le doigt autour du centre du wormion : comme une montre, on s'approche. `r` : du centre au doigt ; `d` : son dernier pas. En ln du zoom.
pub fn tour(r: [f64; 2], d: [f64; 2]) -> f64 { let n = (r[0] * r[0] + r[1] * r[1]).sqrt().max(40.); ((r[0] * d[1] - r[1] * d[0]) / n).clamp(-60., 60.) / 150. }

/// d = { e: { x, y, z, vx, vy, vz, t }, dt (ms), wormion: { r, d } | null, portion: [dx, dy] | null, bion: [droite, bas] (−1…1) | null, places: [[x, y]…] }
pub fn pas(d: &Value) -> Value {
    let rien = Value::Null;
    let e = champ(d, "e").unwrap_or(&rien);
    let (mut x, mut y, mut z, mut vx, mut vy, mut vz, mut t) = (num(e, "x"), num(e, "y"), num(e, "z"), num(e, "vx"), num(e, "vy"), num(e, "vz"), num(e, "t"));
    let dt = num(d, "dt").clamp(1., 64.);
    let places: Vec<[f64; 2]> = champ(d, "places").and_then(|p| p.as_array()).map(|a| a.iter().filter_map(|p| paire(Some(p))).collect()).unwrap_or_default();
    let w = champ(d, "wormion").and_then(|w| Some((paire(champ(w, "r"))?, paire(champ(w, "d"))?)));
    let p = paire(champ(d, "portion"));
    let b = paire(champ(d, "bion"));
    let avant = z;
    // le wormion : la vitesse est celle du doigt ; lâché, elle s'éteint
    if let Some((r, m)) = w { let k = tour(r, m); z += k; vz = 0.6 * vz + 0.4 * k / dt; } else { z += vz * dt; vz *= (-dt / 180.).exp(); }
    let ech = UNITE * z.clamp(LOIN, PRES).exp();
    // le portion : le monde suit le doigt
    if let Some(m) = p { x -= m[0] / ech; y -= m[1] / ech; vx = 0.6 * vx - 0.4 * m[0] / ech / dt; vy = 0.6 * vy - 0.4 * m[1] / ech / dt; } else { x += vx * dt; y += vy * dt; let f = (-dt / 220.).exp(); vx *= f; vy *= f; }
    // le bion penché : on glisse de son côté, plus vite s'il penche plus (rien sous 8°)
    if let Some(m) = b { let doux = |v: f64| { let a = (v.abs() - 0.14).max(0.); v.signum() * a * a * 2.2 }; x += doux(m[0]) * dt / 1000. * 5. / z.exp().max(0.5); y += doux(m[1]) * dt / 1000. * 5. / z.exp().max(0.5); }
    let butee = (z < LOIN && avant > LOIN + 1e-9) || (z > PRES && avant < PRES - 1e-9);
    if !(LOIN..=PRES).contains(&z) { z = z.clamp(LOIN, PRES); vz = 0.; }
    // qui est devant ; tout lâché et presque arrêté, on se pose dessus
    let devant = places.iter().enumerate().map(|(i, c)| (i, (c[0] - x).powi(2) + (c[1] - y).powi(2))).min_by(|a, b| a.1.total_cmp(&b.1));
    let penche = b.is_some_and(|m| m[0].abs().max(m[1].abs()) > 0.14);
    if let Some((i, l)) = devant {
        if p.is_none() && !penche && (vx * vx + vy * vy).sqrt() < 0.0016 { let f = 1. - (-dt / 130.).exp(); x += (places[i][0] - x) * f; y += (places[i][1] - y) * f; }
        if l > 9. { let f = 1. - (-dt / 160.).exp(); x += (places[i][0] - x) * f; y += (places[i][1] - y) * f; vx = 0.; vy = 0.; } // perdu au bord : on revient
    }
    // le trou s'ouvre quand le bion est là
    let vise = if champ(d, "la").and_then(|v| v.as_bool()).unwrap_or(false) { 1. } else { 0. };
    t += (vise - t) * (1. - (-dt / 260.).exp()); if (vise - t).abs() < 0.002 { t = vise; }
    let pres = devant.is_some_and(|(_, l)| l < 0.16);
    json!({ "e": { "x": x, "y": y, "z": z, "vx": vx, "vy": vy, "vz": vz, "t": t }, "devant": devant.map(|(i, _)| i), "trion": w.is_some() && p.is_some(), "butee": butee, "entre": avant < ENTRER && z >= ENTRER && pres,
        "bouge": w.is_some() || p.is_some() || penche || vx.abs() + vy.abs() > 1e-5 || vz.abs() > 1e-5 || (t - vise).abs() > 0. || devant.is_some_and(|(i, _)| (places[i][0] - x).abs() + (places[i][1] - y).abs() > 1e-3) })
}
/// un point (depuis le centre), le rayon du trou → où il va : r' = √(r² + R²)
pub fn trou(p: [f64; 2], rayon: f64) -> [f64; 2] { let r = (p[0] * p[0] + p[1] * p[1]).sqrt(); if r < 1e-6 { return [0., -rayon]; } let k = (r * r + rayon * rayon).sqrt() / r; [p[0] * k, p[1] * k] }

#[cfg(test)]
mod tests {
    use super::*;
    fn aller(mut e: Value, n: usize, d: Value) -> Value { let mut r = json!({}); for _ in 0..n { let mut q = d.clone(); q["e"] = e; r = pas(&q); e = r["e"].clone(); } r }
    #[test]
    fn la_spirale() {
        let v = spirale(61);
        assert_eq!(v.len(), 61);
        for (i, a) in v.iter().enumerate() { for b in &v[i + 1..] { assert!(((a[0] - b[0]).powi(2) + (a[1] - b[1]).powi(2)).sqrt() > 0.999, "deux au même endroit"); } }
        for k in 1..61 { let d = ((v[k][0] - v[k - 1][0]).powi(2) + (v[k][1] - v[k - 1][1]).powi(2)).sqrt(); assert!(d < 1.8, "voisins : {k} {d}"); }
        assert_eq!(spirale(0).len(), 1);
    }
    #[test]
    fn tourner_zoome() {
        assert!(tour([0., -80.], [10., 0.]) > 0., "en haut, vers la droite : comme une montre");
        assert!(tour([0., -80.], [-10., 0.]) < 0.);
        assert!(tour([80., 0.], [0., 10.]) > 0.);
        assert!(tour([80., 0.], [10., 0.]).abs() < 1e-9, "s'éloigner du centre ne zoome pas");
        assert!(tour([1., 0.], [0., 500.]) <= 0.4, "près du centre : pas de saut");
    }
    #[test]
    fn deux_pouces_a_la_fois() {
        let places = json!(spirale(19));
        let r = aller(json!({}), 10, json!({ "dt": 16, "places": places, "wormion": { "r": [0, -80], "d": [6, 0] }, "portion": [-8, 0] }));
        assert_eq!(r["trion"], true);
        assert!(r["e"]["z"].as_f64().unwrap() > 0.3 && r["e"]["x"].as_f64().unwrap() > 0.5, "{r}");
        let l = aller(r["e"].clone(), 400, json!({ "dt": 16, "places": places }));
        assert_eq!(l["bouge"], false, "lâché, il se pose : {l}");
        let i = l["devant"].as_u64().unwrap() as usize;
        assert!((l["e"]["x"].as_f64().unwrap() - spirale(19)[i][0]).abs() < 2e-3);
    }
    #[test]
    fn entrer_buter_revenir() {
        let places = json!(spirale(7));
        let mut e = json!({});
        let (mut entre, mut butee) = (0, 0);
        for _ in 0..200 { let r = pas(&json!({ "e": e, "dt": 16, "places": places, "wormion": { "r": [0, -80], "d": [6, 0] } })); if r["entre"] == true { entre += 1; } if r["butee"] == true { butee += 1; } e = r["e"].clone(); }
        assert_eq!((entre, butee), (1, 1), "une fois chacun");
        let r = aller(json!({ "x": 40., "y": -30. }), 400, json!({ "dt": 16, "places": places }));
        assert!(r["e"]["x"].as_f64().unwrap().abs() < 1.6, "perdu loin : on revient : {r}");
    }
    #[test]
    fn le_bion_penche_et_le_trou() {
        let places = json!(spirale(37));
        let r = aller(json!({}), 130, json!({ "dt": 16, "places": places, "la": true, "bion": [0.5, 0] }));
        assert!(r["e"]["x"].as_f64().unwrap() > 0.8, "{r}");
        assert_eq!(r["e"]["t"], 1.0);
        let r = aller(json!({}), 200, json!({ "dt": 16, "places": places, "la": true, "bion": [0.05, -0.05] }));
        assert!(r["e"]["x"].as_f64().unwrap().abs() < 1e-3, "posé presque droit : on ne glisse pas");
        let p = trou([30., 40.], 120.);
        assert!(((p[0] * p[0] + p[1] * p[1]).sqrt() - 130.).abs() < 1e-9);
        assert_eq!(trou([0., 0.], 50.), [0., -50.]);
        assert!(pas(&json!({ "e": { "x": "nan" }, "dt": -4, "wormion": 3, "portion": [null, 1], "places": [[1], "x"] }))["devant"].is_null());
    }
}
