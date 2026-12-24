//! Le cerveau d'un bion dans ploxi0n (2.0.6, RS-7 : « mtn le bion-1 […] inclure tout le ui de bion-1 »). Pur : pas de réseau, pas d'horloge.
//!
//! - `etat`   : le document d'état d'un xion (J0bot/xion, spec/XION-v0.md § 4), lu avec indulgence (un champ inconnu est ignoré) ;
//! - `mesure` : ce qu'il envoie en direct ({"nom","imu":[roulis,tangage,lacet] en degrés,"gyro":[…] en degrés par seconde,"q":[w,x,y,z] sa pose
//!   entière (préférée : pas de saut près de la verticale),"tape":[combien,face,force] son dernier coup, compté depuis l'allumage}) (RS-B 22.12) ;
//! - `suivre` : l'orientation, la face du dessus, la face tournée vers toi, les gestes (un coup, deux coups, secoué, tourné).
//!
//! Le repère de l'écran : X à droite, Y vers le fond, Z en haut. Au zéro (la pose calibrée), la face « avant » te regarde.
//! Les angles d'un capteur ne disent pas comment il est monté : `quart` (0 à 3) tourne le montage d'un quart de tour autour de la verticale.

use crate::js::{champ, nombre};
use serde_json::{Value, json};

pub const FACES: [(&str, [f64; 3]); 6] =
    [("dessus", [0., 0., 1.]), ("dessous", [0., 0., -1.]), ("avant", [0., -1., 0.]), ("arriere", [0., 1., 0.]), ("gauche", [-1., 0., 0.]), ("droite", [1., 0., 0.])];

type Q = [f64; 4]; // w, x, y, z

fn mul(a: Q, b: Q) -> Q {
    [
        a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
        a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
        a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
        a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
    ]
}
fn inv(q: Q) -> Q { [q[0], -q[1], -q[2], -q[3]] }
fn norme(q: Q) -> Q {
    let n = q.iter().map(|x| x * x).sum::<f64>().sqrt();
    if n < 1e-9 { [1., 0., 0., 0.] } else { [q[0] / n, q[1] / n, q[2] / n, q[3] / n] }
}
fn autour_de_z(deg: f64) -> Q { let a = deg.to_radians() / 2.; [a.cos(), 0., 0., a.sin()] }
/// roulis (x), tangage (y), lacet (z) en degrés → le quaternion (lacet, puis tangage, puis roulis)
pub fn des_angles(r: f64, t: f64, l: f64) -> Q {
    let (x, y) = (r.to_radians() / 2., t.to_radians() / 2.);
    norme(mul(mul(autour_de_z(l), [y.cos(), 0., y.sin(), 0.]), [x.cos(), x.sin(), 0., 0.]))
}
fn tourner(q: Q, v: [f64; 3]) -> [f64; 3] { let r = mul(mul(q, [0., v[0], v[1], v[2]]), inv(q)); [r[1], r[2], r[3]] }
/// l'angle entre deux orientations, en degrés
fn angle(a: Q, b: Q) -> f64 { let d = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]).abs().min(1.); 2. * d.acos().to_degrees() }

/// l'orientation à l'écran : ce qui a tourné depuis le zéro, vu par quelqu'un qui avait la face avant devant lui
pub fn a_l_ecran(q: Q, zero: Option<Q>, quart: i64) -> Q {
    let z = zero.unwrap_or([1., 0., 0., 0.]);
    // le cap du zéro (la direction de son axe x, à plat) : retiré, pour que « devant » soit devant TOI et pas le nord du capteur
    let x = tourner(z, [1., 0., 0.]);
    let cap = if x[0].hypot(x[1]) < 1e-6 { 0. } else { x[1].atan2(x[0]).to_degrees() };
    let c = autour_de_z(-cap + 90. * quart as f64);
    norme(mul(mul(c, mul(q, inv(z))), inv(c)))
}
/// la matrice CSS (matrix3d, colonnes) : x à droite, y vers le bas, z vers toi
pub fn matrice(q: Q) -> [f64; 16] {
    let css = |v: [f64; 3]| [v[0], -v[2], -v[1]]; // l'écran → le CSS
    let (a, b, c) = (css(tourner(q, [1., 0., 0.])), css(tourner(q, [0., 0., -1.])), css(tourner(q, [0., -1., 0.])));
    [a[0], a[1], a[2], 0., b[0], b[1], b[2], 0., c[0], c[1], c[2], 0., 0., 0., 0., 1.]
}
fn face_vers(q: Q, vers: [f64; 3]) -> (&'static str, f64) {
    let mut m = ("dessus", f64::MIN);
    for (nom, n) in FACES { let t = tourner(q, n); let d = t[0] * vers[0] + t[1] * vers[1] + t[2] * vers[2]; if d > m.1 { m = (nom, d); } }
    m
}

/// l'axe d'un coup (±1 x, ±2 y, ±3 z, dans le repère du capteur) → la face du cube, comme il est monté (la pose du zéro, et le quart)
fn face_du_capteur(axe: f64, zero: Option<Q>, quart: i64) -> Option<&'static str> {
    let k = axe.abs() as usize;
    if !(1..=3).contains(&k) { return None; }
    let mut v = [0., 0., 0.];
    v[k - 1] = axe.signum();
    let z = zero.unwrap_or([1., 0., 0., 0.]);
    // à l'écran, le cube au zéro n'est pas tourné : la face touchée est la direction de cet axe dans la pose du zéro
    let x = tourner(z, [1., 0., 0.]);
    let cap = if x[0].hypot(x[1]) < 1e-6 { 0. } else { x[1].atan2(x[0]).to_degrees() };
    Some(face_vers([1., 0., 0., 0.], tourner(autour_de_z(-cap + 90. * quart as f64), tourner(z, v))).0)
}

/// (2.4.1) le bion tenu dans la main, pour un monde qui se dirige avec lui (le puits) : un message en direct et ton réglage →
/// { nom, q, gyro, cap (degrés, autour de la verticale : son devant devient le tien), faces (nos noms, dans l'ordre des axes du capteur +z −z −y +y −x +x), tape: [combien, laquelle de ces six] }
pub fn en_main(texte: &str, reglage: &Value) -> Value {
    let m = mesure(texte);
    if m.is_null() { return Value::Null; }
    let zero = quatre(champ(reglage, "zero"));
    let quart = champ(reglage, "quart").and_then(|x| x.as_i64()).unwrap_or(0);
    let i = trois(champ(&m, "imu")).unwrap_or([0., 0., 0.]);
    let q = quatre(champ(&m, "q")).unwrap_or_else(|| des_angles(i[0], i[1], i[2]));
    let x = tourner(zero.unwrap_or([1., 0., 0., 0.]), [1., 0., 0.]);
    let cap = if x[0].hypot(x[1]) < 1e-6 { 0. } else { x[1].atan2(x[0]).to_degrees() };
    const AXES: [f64; 6] = [3., -3., -2., 2., -1., 1.];
    let faces: Vec<_> = AXES.iter().map(|a| face_du_capteur(*a, zero, quart).unwrap_or("dessus")).collect();
    let tape = trois(champ(&m, "tape")).and_then(|t| AXES.iter().position(|a| *a == t[1]).map(|f| json!([t[0], f])));
    json!({ "nom": m["nom"], "q": q, "gyro": m["gyro"], "cap": 90. * quart as f64 - cap, "faces": faces, "tape": tape })
}
fn trois(v: Option<&Value>) -> Option<[f64; 3]> {
    let a = v?.as_array()?;
    if a.len() < 3 { return None; }
    let r = [a[0].as_f64()?, a[1].as_f64()?, a[2].as_f64()?];
    r.iter().all(|x| x.is_finite() && x.abs() < 1e6).then_some(r)
}

fn quatre(v: Option<&Value>) -> Option<Q> {
    let a = v?.as_array()?;
    if a.len() != 4 { return None; }
    let q = [a[0].as_f64()?, a[1].as_f64()?, a[2].as_f64()?, a[3].as_f64()?];
    let n = q.iter().map(|x| x * x).sum::<f64>().sqrt();
    (n.is_finite() && (0.5..2.).contains(&n)).then(|| norme(q))
}

/// un message en direct → { nom, imu, gyro, q, tape } ; null si ce n'en est pas un
pub fn mesure(texte: &str) -> Value {
    let Ok(v) = serde_json::from_str::<Value>(texte.trim()) else { return Value::Null };
    let Some(i) = trois(champ(&v, "imu")) else { return Value::Null };
    json!({ "nom": champ(&v, "nom").and_then(|x| x.as_str()).unwrap_or("").chars().take(40).collect::<String>(), "imu": i, "gyro": trois(champ(&v, "gyro")).unwrap_or([0., 0., 0.]), "q": quatre(champ(&v, "q")), "tape": trois(champ(&v, "tape")) })
}

/// le document d'état → ce que l'écran montre ; null si ce n'est pas un xion ; an = l'année d'ici
pub fn etat(v: &Value, an: i64) -> Value {
    let texte = |k: &str| champ(v, k).and_then(|x| x.as_str()).map(|s| s.chars().take(60).collect::<String>());
    let Some(nom) = texte("nom") else { return Value::Null };
    if champ(v, "puce").is_none() && champ(v, "cubionlink").is_none() && champ(v, "boxion").is_none() { return Value::Null; }
    let n = |k: &str| { let x = nombre(champ(v, k)); if champ(v, k).is_some() && x.is_finite() { json!(x) } else { Value::Null } };
    let rien = Value::Null;
    let cl = champ(v, "cubionlink").unwrap_or(&rien);
    let pi = champ(cl, "pi_depth").and_then(|x| x.as_i64());
    // π date un appareil : il gagne un chiffre à chaque Nouvel An passé allumé ; ce qui lui manque, ce sont les années où il dormait
    let dormi = pi.map(|p| (an - 2000 - p).max(0));
    let rssi = champ(v, "rssi").and_then(|x| x.as_f64()).filter(|x| *x < 0.);
    let barres = rssi.map(|r| if r > -55. { 4 } else if r > -65. { 3 } else if r > -75. { 2 } else if r > -85. { 1 } else { 0 });
    let voisins: Vec<Value> = champ(v, "voisins").and_then(|x| x.as_array()).map(|l| l.iter().take(16).map(|w| json!({ "uid": champ(w, "uid").and_then(|x| x.as_str()).unwrap_or("").chars().take(32).collect::<String>(), "pi": champ(w, "pi_depth").and_then(|x| x.as_i64()) })).collect()).unwrap_or_default();
    json!({ "nom": nom, "puce": texte("puce"), "ip": texte("ip"), "mac": texte("mac"), "wifi": texte("wifi"), "rssi": rssi, "barres": barres, "uptime": n("uptime"), "memoire": n("memoire"), "pi": pi, "annee": champ(cl, "annee").and_then(|x| x.as_i64()).filter(|a| *a > 2000), "dormi": dormi,
        "uid": champ(cl, "uid").and_then(|x| x.as_str()), "voisins": voisins, "boxion": champ(v, "boxion").is_some() })
}

const COUP_FORT: f64 = 90.;
const COUP_FAIBLE: f64 = 35.;

/// avance : e = l'état d'avant (null au début), m = une mesure, t = l'heure (ms), r = { zero, quart } → { e, vue, gestes }
pub fn suivre(e: &Value, m: &Value, t: f64, reglage: &Value) -> Value {
    let f = |k: &str, d: f64| { let x = nombre(champ(e, k)); if champ(e, k).is_none() || champ(e, k) == Some(&Value::Null) || !x.is_finite() { d } else { x } };
    let i = trois(champ(m, "imu")).unwrap_or([0., 0., 0.]);
    let g = trois(champ(m, "gyro")).unwrap_or([0., 0., 0.]);
    let brut = quatre(champ(m, "q")).unwrap_or_else(|| des_angles(i[0], i[1], i[2]));
    let (zero, quart) = (quatre(champ(reglage, "zero")), champ(reglage, "quart").and_then(|x| x.as_i64()).unwrap_or(0));
    let q = a_l_ecran(brut, zero, quart);
    let force = g.iter().map(|x| x * x).sum::<f64>().sqrt();
    let mut gestes: Vec<Value> = vec![];

    // la face du dessus : elle change quand elle est tenue 250 ms, presque droite (pas au milieu d'un tour)
    let (haut, droit) = face_vers(q, [0., 0., 1.]);
    let (vers_toi, _) = face_vers(q, [0., -1., 0.]);
    let cand = champ(e, "candidate").and_then(|x| x.as_str()).unwrap_or("").to_string();
    let depuis = if cand == haut && droit > 0.85 { f("depuis", t) } else { t };
    let mut tenue = champ(e, "haut").and_then(|x| x.as_str()).unwrap_or("").to_string();
    if droit > 0.85 && cand == haut && t - depuis >= 250. && tenue != haut {
        if !tenue.is_empty() { gestes.push(json!({ "geste": "tourne", "face": haut, "avant": tenue })); }
        tenue = haut.to_string();
    }

    // un coup : une secousse brève (moins de 160 ms) après laquelle il n'a presque pas bougé ; deux en moins de 450 ms : deux coups
    let mut pic = f("pic", -1.);
    let mut avant = quatre(champ(e, "avant")).unwrap_or(q);
    let mut dernier = f("dernier_coup", -1e9);
    let mut attend = f("coup_attend", -1.);
    let mut ou = champ(e, "ou").and_then(|x| x.as_str()).unwrap_or("").to_string();
    let mut toc = false;
    let mut face_coup = vers_toi;
    // il sent ses coups lui-même : on le croit, et le gyroscope ne devine plus (neuf quand le compte change ; le premier vu est un vieux)
    let mut compte = f("compte", -1.);
    if let Some(t3) = trois(champ(m, "tape")) {
        if compte >= 0. && t3[0] != compte { toc = true; if let Some(x) = face_du_capteur(t3[1], zero, quart) { face_coup = x; } }
        compte = t3[0];
    } else if pic < 0. { if force > COUP_FORT { pic = t; } else { avant = q; } } else if force < COUP_FAIBLE {
        if t - pic <= 160. && angle(avant, q) < 12. { toc = true; }
        pic = -1.;
    }
    if toc && t - dernier > 90. {
        if attend >= 0. && t - attend < 450. { gestes.push(json!({ "geste": "deux-coups", "face": face_coup })); attend = -1.; } else { attend = t; ou = face_coup.to_string(); }
        dernier = t;
    } else if attend >= 0. && t - attend >= 450. { gestes.push(json!({ "geste": "coup", "face": ou })); attend = -1.; }

    // secoué : l'axe le plus vif change de sens au moins 4 fois en une seconde
    let axe = (0..3).max_by(|a, b| g[*a].abs().total_cmp(&g[*b].abs())).unwrap_or(0);
    let mut sens = f("sens", 0.);
    let mut retours: Vec<f64> = champ(e, "retours").and_then(|x| x.as_array()).map(|l| l.iter().filter_map(|x| x.as_f64()).filter(|x| t - x < 1000.).collect()).unwrap_or_default();
    if g[axe].abs() > 150. { let s = (axe as f64 + 1.) * g[axe].signum(); if sens != 0. && s == -sens { retours.push(t); } sens = s; }
    if retours.len() >= 4 { gestes.retain(|x| x["geste"] == "tourne"); gestes.push(json!({ "geste": "secoue" })); retours.clear(); sens = 0.; attend = -1.; dernier = t + 400.; }

    // penché : de combien, et de quel côté, par rapport au zéro (pour déplacer quelque chose sans le retourner)
    let h = tourner(q, [0., 0., 1.]);
    let penche = h[2].clamp(-1., 1.).acos().to_degrees();
    let vers = if penche < 15. || penche > 75. { Value::Null } else if h[0].abs() > h[1].abs() { json!(if h[0] > 0. { "droite" } else { "gauche" }) } else { json!(if h[1] > 0. { "fond" } else { "toi" }) };
    json!({
        "e": { "candidate": haut, "depuis": depuis, "haut": tenue, "pic": pic, "avant": avant, "dernier_coup": dernier, "coup_attend": attend, "ou": ou, "compte": compte, "sens": sens, "retours": retours },
        "vue": { "matrice": matrice(q), "haut": if tenue.is_empty() { haut } else { &tenue }, "vers_toi": vers_toi, "penche": (penche * 10.).round() / 10., "vers": vers, "force": force.round(), "brut": brut },
        "gestes": gestes,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    fn m(r: f64, t: f64, l: f64, g: [f64; 3]) -> Value { json!({ "imu": [r, t, l], "gyro": g }) }
    /// joue une suite de (durée ms, mesure) à 100 Hz ; rend les gestes et la dernière vue
    fn jouer(suite: &[(f64, Value)], reg: &Value) -> (Vec<String>, Value) {
        let (mut e, mut t, mut l, mut vue) = (Value::Null, 0., vec![], Value::Null);
        for (d, x) in suite { let fin = t + d; while t < fin { let r = suivre(&e, x, t, reg); e = r["e"].clone(); vue = r["vue"].clone(); for g in r["gestes"].as_array().unwrap() { l.push(format!("{}{}", g["geste"].as_str().unwrap(), g["face"].as_str().map(|f| format!(":{f}")).unwrap_or_default())); } t += 10.; } }
        (l, vue)
    }
    const CALME: [f64; 3] = [1., 0., 0.];

    #[test]
    fn au_zero_la_face_avant_te_regarde_quel_que_soit_le_nord() {
        for lacet in [0., 37., 180., -120.] {
            let z = json!({ "zero": des_angles(12., -8., lacet), "quart": 0 });
            let (g, v) = jouer(&[(400., m(12., -8., lacet, CALME))], &z);
            assert!(g.is_empty()); assert_eq!(v["haut"], "dessus"); assert_eq!(v["vers_toi"], "avant");
            for (a, b) in v["matrice"].as_array().unwrap().iter().zip([1., 0., 0., 0., 0., 1., 0., 0., 0., 0., 1., 0., 0., 0., 0., 1.]) { assert!((a.as_f64().unwrap() - b).abs() < 1e-9); }
        }
    }
    #[test]
    fn quatre_quarts_font_un_tour_et_la_verticale_ne_bouge_pas() {
        let z = json!({ "zero": des_angles(0., 0., 50.) });
        let (_, v) = jouer(&[(400., m(0., 0., 140., CALME))], &z);
        assert_eq!(v["haut"], "dessus"); assert_eq!(v["vers_toi"], "gauche"); // tourné d'un quart vers la gauche, vu du dessus
        let (_, w) = jouer(&[(400., m(0., 0., 410., CALME))], &z); assert_eq!(w["vers_toi"], "avant");
    }
    #[test]
    fn retourne_dit_quelle_face_est_au_dessus_et_le_montage_change_l_axe() {
        let (g, v) = jouer(&[(400., m(0., 0., 0., CALME)), (500., m(90., 0., 0., CALME))], &json!({ "quart": 0 })); assert_eq!(g, ["tourne:arriere"], "basculé vers toi, c'est l'arrière qui monte"); assert_eq!(v["vers_toi"], "dessus");
        let (g, _) = jouer(&[(400., m(0., 0., 0., CALME)), (500., m(90., 0., 0., CALME))], &json!({ "quart": 1 })); assert_eq!(g, ["tourne:gauche"]);
        let (g, _) = jouer(&[(400., m(0., 0., 0., CALME)), (500., m(180., 0., 0., CALME))], &json!({})); assert_eq!(g, ["tourne:dessous"]);
        let (g, _) = jouer(&[(400., m(0., 0., 0., CALME)), (100., m(90., 0., 0., CALME)), (400., m(0., 0., 0., CALME))], &json!({})); assert!(g.is_empty(), "passé trop vite : {g:?}");
        let (g, _) = jouer(&[(400., m(0., 0., 0., CALME)), (900., m(45., 0., 0., CALME))], &json!({})); assert!(g.is_empty(), "sur l'arête : {g:?}");
    }
    #[test]
    fn un_coup_deux_coups_secoue() {
        let c = |d: f64| (d, m(0., 0., 0., CALME)); let toc = (60., m(3., 0., 0., [200., 0., 0.]));
        assert_eq!(jouer(&[c(400.), toc.clone(), c(700.)], &json!({})).0, ["coup:avant"]);
        assert_eq!(jouer(&[c(400.), toc.clone(), c(200.), toc.clone(), c(700.)], &json!({})).0, ["deux-coups:avant"]);
        assert!(jouer(&[c(400.), (300., m(3., 0., 0., [200., 0., 0.])), c(700.)], &json!({})).0.is_empty(), "un mouvement long n'est pas un coup");
        assert!(jouer(&[c(400.), (60., m(0., 0., 0., [200., 0., 0.])), (700., m(40., 0., 0., CALME))], &json!({})).0.is_empty(), "il a tourné : pas un coup");
        let mut s = vec![c(400.)]; for k in 0..8 { s.push((70., m(0., if k % 2 == 0 { 10. } else { -10. }, 0., [0., if k % 2 == 0 { 300. } else { -300. }, 0.]))); } s.push(c(700.));
        assert_eq!(jouer(&s, &json!({})).0, ["secoue"]);
        let (mut e, mut l) = (Value::Null, vec![]); for k in 0..80 { let mut x = m(0., 0., 0., CALME); x["tape"] = json!([if k < 10 { 4 } else { 5 }, 1, 2.1]); let r = suivre(&e, &x, k as f64 * 10., &json!({})); e = r["e"].clone(); l.extend(r["gestes"].as_array().unwrap().clone()); } assert_eq!(l, vec![json!({ "geste": "coup", "face": "droite" })], "un coup senti par le bion lui-même, sur la face de son axe x");
    }
    #[test]
    fn penche_d_un_cote() {
        assert_eq!(jouer(&[(300., m(0., 30., 0., CALME))], &json!({})).1["vers"], "droite"); assert_eq!(jouer(&[(300., m(0., -30., 0., CALME))], &json!({})).1["vers"], "gauche");
        assert_eq!(jouer(&[(300., m(30., 0., 0., CALME))], &json!({})).1["vers"], "toi"); assert_eq!(jouer(&[(300., m(5., 0., 0., CALME))], &json!({})).1["vers"], Value::Null);
    }
    #[test]
    fn lire_avec_indulgence() {
        assert_eq!(mesure(r#" {"nom":"bion-1","imu":[1,2.5,-3],"gyro":[0,0,9],"neuf":1} "#), json!({ "nom": "bion-1", "imu": [1., 2.5, -3.], "gyro": [0., 0., 9.], "q": null, "tape": null }));
        for x in ["", "bonjour", "{}", r#"{"imu":[1,2]}"#, r#"{"imu":["a",2,3]}"#, r#"{"imu":[1e99,0,0]}"#, "[1,2,3]"] { assert_eq!(mesure(x), Value::Null, "{x}"); }
        let d = json!({ "nom": "xion-3", "puce": "ESP8266", "ip": "192.168.1.42", "rssi": -61, "uptime": 3600, "memoire": 41000, "cubionlink": { "version": 0, "pi_depth": 24, "annee": 2026, "uid": "ab" }, "voisins": [{ "uid": "cd", "pi_depth": 26 }], "futur": {} });
        let e = etat(&d, 2026); assert_eq!((e["barres"].clone(), e["pi"].clone(), e["dormi"].clone(), e["voisins"][0]["pi"].clone()), (json!(3), json!(24), json!(2), json!(26)));
        assert_eq!(etat(&json!({ "nom": "x" }), 2026), Value::Null); assert_eq!(etat(&json!([]), 2026), Value::Null); assert_eq!(etat(&json!({ "nom": "iPhone", "boxion": 1 }), 2026)["boxion"], true);
    }
    #[test]
    fn la_pose_entiere_est_preferee_et_la_face_du_coup_suit_le_montage() {
        let q = des_angles(10., 20., 30.);
        let r = suivre(&Value::Null, &json!({ "imu": [99., 0., 0.], "gyro": CALME, "q": q }), 0., &json!({})); assert_eq!(r["vue"]["brut"], json!(q));
        for mauvais in [json!([0, 0, 0, 0]), json!([1, 0, 0]), json!("x")] { assert_eq!(suivre(&Value::Null, &json!({ "imu": [0., 0., 0.], "gyro": CALME, "q": mauvais }), 0., &json!({}))["vue"]["brut"], json!([1., 0., 0., 0.])); }
        assert_eq!(face_du_capteur(1., None, 0), Some("droite")); assert_eq!(face_du_capteur(-1., None, 1), Some("avant")); assert_eq!(face_du_capteur(3., None, 2), Some("dessus")); assert_eq!(face_du_capteur(0., None, 0), None); assert_eq!(face_du_capteur(9., None, 0), None);
        let couche = des_angles(90., 0., 0.); assert_eq!(face_du_capteur(2., Some(couche), 0), Some("dessus"), "monté couché : son axe y est vers le haut");
        for cap in [0., 45., 170., -90.] { assert_eq!(face_du_capteur(2., Some(des_angles(0., 0., cap)), 0), Some("arriere"), "le nord ne compte pas"); }
    }
    #[test]
    fn en_main_le_devant_du_bion_est_le_tien_et_ses_faces_suivent_le_montage() {
        let dire = |l: f64, tape: Value| json!({ "nom": "bion-1", "imu": [0., 0., l], "gyro": [1., 2., 3.], "q": des_angles(0., 0., l), "tape": tape }).to_string();
        for nord in [0., 45., 170., -90.] {
            let r = en_main(&dire(nord, json!([7, -1, 1.5])), &json!({ "zero": des_angles(0., 0., nord), "quart": 1 }));
            // au zéro, tourné du cap : l'axe −x du capteur (la face avant de bion-1, montée d'un quart) regarde vers toi (−y)
            let q = quatre(champ(&r, "q")).unwrap(); let v = tourner(mul(autour_de_z(r["cap"].as_f64().unwrap()), q), [-1., 0., 0.]);
            assert!(v[0].abs() < 1e-9 && (v[1] + 1.).abs() < 1e-9, "nord {nord} : {v:?}");
            assert_eq!(r["faces"], json!(["dessus", "dessous", "droite", "gauche", "avant", "arriere"])); assert_eq!(r["tape"], json!([7., 4])); assert_eq!(r["nom"], "bion-1");
        }
        let c = en_main(&dire(0., Value::Null), &json!({ "zero": des_angles(90., 0., 0.) })); let mut f: Vec<_> = c["faces"].as_array().unwrap().iter().map(|x| x.as_str().unwrap()).collect(); f.sort(); f.dedup(); assert_eq!(f.len(), 6, "monté couché : six faces encore");
        assert_eq!(c["tape"], Value::Null); assert_eq!(en_main("bonjour", &json!({})), Value::Null); assert_eq!(en_main(&dire(0., json!([1, 9, 1])), &Value::Null)["tape"], Value::Null);
    }
}
