//! L'epsylaeu (2.0.7, RS-7 : « trier tout, partout […] voir la fractale avec toutes les données : les endroits de ce moment-là, le son écouté à ce
//! moment-là »). Tous les tsoins en un instant. Pur : pas de réseau, pas d'horloge, pas d'écran.
//!
//! - `charger` : les moments, les lieux, les sons → chacun trouve son lieu et son son ;
//! - `voir`    : un chemin dans la fractale (« le système », puis « RS-1 »…), une clé de tri, une forme → les groupes, et la place de chaque moment ;
//! - `moment`  : tout ce qu'on sait d'un moment.
//!
//! La forme est la même à toutes les échelles : une étoile de bras, un bras par groupe ; entrer dans un bras en refait une étoile entière.
//! Un trou reste un trou : un moment sans lieu, sans son ou sans lignes va dans le bras « ? », il n'est jamais deviné.

use crate::js::{champ, nombre};
use serde_json::{Value, json};
use std::collections::HashMap;
use std::f64::consts::{PI, TAU};

pub const TROU: &str = "?";
const BRAS: usize = 12;
const LIEU_MS: f64 = 45. * 60e3; // un point du chemin vaut pour les 45 minutes autour
const SON_MS: f64 = 5. * 60e3; // un son fini depuis moins de 5 minutes est encore dans l'oreille
const ZONE_M: f64 = 120.;

#[derive(Clone, Default)]
struct Moment { id: String, t: f64, genre: String, nom: String, famille: String, rs: String, etat: String, lignes: Option<f64>, complexite: Option<f64>, fichiers: Option<f64>, mois: i64, jour: i64, heure: i64, la: Option<f64>, lo: Option<f64>, zone: Option<usize>, son: Option<usize> }
struct Lieu { a: f64, d: f64, la: f64, lo: f64 }
struct Son { t: f64, d: f64, titre: String, artiste: String }
struct Zone { la: f64, lo: f64, n: f64 }
#[derive(Default)]
pub struct Epsylaeu { m: Vec<Moment>, sons: Vec<Son>, zones: Vec<Zone> }

fn texte(v: &Value, k: &str, max: usize) -> String { champ(v, k).and_then(|x| x.as_str()).unwrap_or("").chars().take(max).collect() }
fn num(v: &Value, k: &str) -> Option<f64> { champ(v, k).filter(|x| !x.is_null()).map(|x| nombre(Some(x))).filter(|x| x.is_finite()) }
fn liste<'a>(v: &'a Value, k: &str) -> &'a [Value] { champ(v, k).and_then(|x| x.as_array()).map(|a| a.as_slice()).unwrap_or(&[]) }
fn metres(a: (f64, f64), b: (f64, f64)) -> f64 { ((a.0 - b.0) * 111_320.).hypot((a.1 - b.1) * 111_320. * a.0.to_radians().cos()) }
fn position(v: &Value) -> Option<(f64, f64)> { let p = (num(v, "la")?, num(v, "lo")?); (p.0.abs() <= 90. && p.1.abs() <= 180. && p != (0., 0.)).then_some(p) }

pub fn charger(d: &Value) -> Epsylaeu {
    let mut vus = HashMap::new();
    let mut m: Vec<Moment> = vec![];
    for x in liste(d, "moments") {
        let (Some(t), id) = (num(x, "t"), texte(x, "id", 120)) else { continue };
        if id.is_empty() || vus.insert(id.clone(), ()).is_some() { continue; }
        let p = position(x);
        let ou = |k: &str, sinon: &str| { let s = texte(x, k, 60); if s.is_empty() { sinon.to_string() } else { s } };
        m.push(Moment { nom: texte(x, "n", 200), genre: ou("g", "tsoin"), famille: ou("f", "autre"), rs: ou("r", TROU), etat: ou("e", TROU), lignes: num(x, "l"), complexite: num(x, "c"), fichiers: num(x, "fi"), mois: num(x, "m").unwrap_or(0.) as i64, jour: num(x, "j").unwrap_or(0.) as i64, heure: num(x, "h").unwrap_or(0.) as i64, la: p.map(|p| p.0), lo: p.map(|p| p.1), id, t, ..Default::default() });
    }
    m.sort_by(|a, b| a.t.total_cmp(&b.t).then_with(|| a.id.cmp(&b.id)));
    let mut lieux: Vec<Lieu> = liste(d, "lieux").iter().filter_map(|x| { let (p, a) = (position(x)?, num(x, "a").or_else(|| num(x, "t"))?); let fin = num(x, "d").filter(|d| *d >= a).unwrap_or(a); Some(Lieu { a, d: fin, la: p.0, lo: p.1 }) }).collect();
    lieux.sort_by(|a, b| a.a.total_cmp(&b.a));
    let mut sons: Vec<Son> = liste(d, "sons").iter().filter_map(|x| { let t = num(x, "t")?; let titre = texte(x, "ti", 160); (!titre.is_empty()).then(|| Son { t, d: num(x, "d").unwrap_or(0.).clamp(0., 6. * 3600e3), titre, artiste: texte(x, "ar", 120) }) }).collect();
    sons.sort_by(|a, b| a.t.total_cmp(&b.t));

    // le lieu : la visite qui contient l'instant, sinon le point le plus proche dans le temps (45 min au plus). Les visites peuvent se chevaucher :
    // on garde la plus courte qui le contient. La recherche part des débuts triés, et remonte tant qu'une visite plus ancienne peut encore durer.
    let plus_longue = lieux.iter().map(|l| l.d - l.a).fold(0., f64::max);
    for x in m.iter_mut().filter(|x| x.la.is_none()) {
        let i = lieux.partition_point(|l| l.a <= x.t);
        let mut choix: Option<(f64, usize)> = None;
        for k in (0..i).rev() {
            let l = &lieux[k];
            if x.t - l.a > plus_longue.max(LIEU_MS) { break; }
            let note = if l.d > l.a && l.d >= x.t { (l.d - l.a) / 1e12 } else { x.t - l.d }; // dedans : presque 0
            if note <= LIEU_MS && choix.is_none_or(|c| note < c.0) { choix = Some((note, k)); }
        }
        if let Some(l) = lieux.get(i) { let n = l.a - x.t; if n <= LIEU_MS && choix.is_none_or(|c| n < c.0) { choix = Some((n, i)); } }
        if let Some((_, k)) = choix { x.la = Some(lieux[k].la); x.lo = Some(lieux[k].lo); }
    }
    // les zones : les lieux à moins de 120 m n'en font qu'un, la plus habitée d'abord
    let mut zones: Vec<Zone> = vec![];
    for x in m.iter_mut() {
        let (Some(la), Some(lo)) = (x.la, x.lo) else { continue };
        let pres = zones.iter().enumerate().map(|(i, z)| (metres((z.la, z.lo), (la, lo)), i)).filter(|c| c.0 < ZONE_M).min_by(|a, b| a.0.total_cmp(&b.0));
        let i = match pres { Some((_, i)) => i, None => { zones.push(Zone { la, lo, n: 0. }); zones.len() - 1 } };
        let z = &mut zones[i];
        z.la = (z.la * z.n + la) / (z.n + 1.); z.lo = (z.lo * z.n + lo) / (z.n + 1.); z.n += 1.;
        x.zone = Some(i);
    }
    let mut ordre: Vec<usize> = (0..zones.len()).collect();
    ordre.sort_by(|a, b| zones[*b].n.total_cmp(&zones[*a].n).then(a.cmp(b)));
    let mut rang = vec![0; zones.len()];
    for (r, i) in ordre.iter().enumerate() { rang[*i] = r; }
    for x in m.iter_mut() { x.zone = x.zone.map(|z| rang[z]); }
    let mut z2: Vec<Option<Zone>> = zones.into_iter().map(Some).collect();
    let zones = ordre.iter().filter_map(|i| z2[*i].take()).collect();
    // le son : celui qui jouait, ou qui vient de finir
    for x in m.iter_mut() { let i = sons.partition_point(|s| s.t <= x.t); if i > 0 && x.t <= sons[i - 1].t + sons[i - 1].d + SON_MS { x.son = Some(i - 1); } }
    Epsylaeu { m, sons, zones }
}

/// la taille d'un moment sur la carte : tous ensemble, ils couvrent un quart du carré
fn trame_rayon(n: usize) -> f64 { (1. / (n.max(12) as f64)).sqrt() }
/// la pile d'un instant, entre le premier et le dernier
fn bac(t: f64, de: f64, a: f64, bacs: f64) -> i64 { if a > de { ((t - de) / (a - de) * bacs).floor().min(bacs - 1.) as i64 } else { (bacs / 2.).floor() as i64 } }
/// l'angle, compté depuis le haut, dans le sens des aiguilles : 0 à 2π
fn tour(p: (f64, f64)) -> f64 { let a = (p.1.atan2(p.0) + PI / 2.).rem_euclid(TAU); if a > TAU - 1e-9 { 0. } else { a } }
/// n places d'une trame de trions, en hexagone : les anneaux pleins du centre, puis le dernier réparti tout autour
fn hexagone(n: usize) -> Vec<(f64, f64)> {
    let mut out = vec![];
    let mut k: i64 = 0;
    while out.len() < n {
        let mut a: Vec<(f64, f64)> = vec![];
        for q in -k..=k { for r in -k..=k { if (q.abs()).max(r.abs()).max((q + r).abs()) == k { a.push((r as f64 * 3f64.sqrt() / 2., q as f64 + r as f64 / 2.)); /* la pointe en haut : les côtés droits laissent la place aux noms */ } } }
        a.sort_by(|x, y| tour(*x).total_cmp(&tour(*y)));
        let reste = (n - out.len()).min(a.len());
        out.extend((0..reste).map(|i| a[i * a.len() / reste]));
        k += 1;
    }
    out
}

fn palier(v: Option<f64>, seuils: &[f64]) -> String { v.map(|x| seuils.iter().filter(|s| x >= **s).count().to_string()).unwrap_or_else(|| TROU.into()) }
const LIGNES: [f64; 5] = [10., 100., 1000., 3000., 10000.];
const COMPLEXE: [f64; 4] = [5., 20., 100., 300.];
/// les clés dont les groupes ont un ordre à eux (les autres : le plus gros d'abord)
fn ordonnee(cle: &str) -> bool { matches!(cle, "lignes" | "complexite" | "mois" | "jour" | "heure") }

impl Epsylaeu {
    fn groupe(&self, x: &Moment, cle: &str) -> String {
        match cle {
            "famille" => x.famille.clone(), "rs" => x.rs.clone(), "genre" => x.genre.clone(), "etat" => x.etat.clone(),
            "lignes" => palier(x.lignes, &LIGNES), "complexite" => palier(x.complexite, &COMPLEXE),
            "mois" => x.mois.to_string(), "jour" => x.jour.to_string(), "heure" => (x.heure.clamp(0, 23) / 3).to_string(),
            "lieu" => x.zone.map(|z| z.to_string()).unwrap_or_else(|| TROU.into()),
            "son" => x.son.map(|s| self.sons[s].artiste.clone()).filter(|a| !a.is_empty()).unwrap_or_else(|| TROU.into()),
            _ => "tout".into(),
        }
    }
    /// les lignes d'un groupe : (celles qui existent, celles que des commits ont écrites) ; les additionner compterait deux fois le même code (RS-B 22.12)
    fn lignes(&self, l: &[usize]) -> (f64, f64) { l.iter().fold((0., 0.), |s, i| { let x = &self.m[*i]; let v = x.lignes.unwrap_or(0.); if x.genre == "commit" { (s.0, s.1 + v) } else { (s.0 + v, s.1) } }) }
    fn dedans(&self, x: &Moment, etape: &Value) -> bool {
        let g = self.groupe(x, champ(etape, "cle").and_then(|c| c.as_str()).unwrap_or(""));
        match champ(etape, "vaut").and_then(|v| v.as_str()) { Some(v) => g == v, None => !liste(etape, "sauf").iter().any(|v| v.as_str() == Some(&g)) }
    }

    pub fn voir(&self, d: &Value) -> Value {
        let (cle, forme, tri) = (texte(d, "cle", 20), texte(d, "forme", 10), texte(d, "tri", 20));
        let q: Vec<String> = simple(&texte(d, "q", 80)).split_whitespace().map(String::from).collect();
        let chemin = liste(d, "chemin");
        let mut l: Vec<usize> = (0..self.m.len()).filter(|i| { let x = &self.m[*i]; chemin.iter().all(|e| self.dedans(x, e)) && (q.is_empty() || { let s = simple(&format!("{} {} {} {} {}", x.nom, x.id, x.rs, x.famille, x.son.map(|s| format!("{} {}", self.sons[s].titre, self.sons[s].artiste)).unwrap_or_default())); q.iter().all(|m| s.contains(m)) }) }).collect();
        let valeur = |i: &usize| -> f64 { let x = &self.m[*i]; match tri.as_str() { "lignes" => x.lignes.unwrap_or(-1.), "complexite" => x.complexite.unwrap_or(-1.), _ => x.t } };
        // « couches » : dans un bras, les familles l'une sur l'autre, la plus nombreuse au cœur
        let mut combien: HashMap<&str, i64> = HashMap::new();
        if tri == "couches" { for i in &l { *combien.entry(&self.m[*i].famille).or_insert(0) += 1; } }
        let couche = |i: &usize| -> (i64, &str) { let f = self.m[*i].famille.as_str(); (-combien.get(f).copied().unwrap_or(0), if combien.is_empty() { "" } else { f }) };
        let ordre = |a: &usize, b: &usize| couche(a).cmp(&couche(b)).then(valeur(a).total_cmp(&valeur(b))).then(a.cmp(b));
        l.sort_by(ordre);

        let mut g: Vec<(String, Vec<usize>)> = vec![];
        let mut ou: HashMap<String, usize> = HashMap::new();
        for i in &l { let k = self.groupe(&self.m[*i], &cle); let j = *ou.entry(k.clone()).or_insert_with(|| { g.push((k, vec![])); g.len() - 1 }); g[j].1.push(*i); }
        // le « ? » est toujours le dernier ; ensuite l'ordre de la clé, ou le plus gros d'abord
        g.sort_by(|a, b| (a.0 == TROU).cmp(&(b.0 == TROU)).then_with(|| if ordonnee(&cle) { a.0.parse::<i64>().unwrap_or(0).cmp(&b.0.parse::<i64>().unwrap_or(0)) } else { b.1.len().cmp(&a.1.len()).then_with(|| a.0.cmp(&b.0)) }));
        // douze bras au plus : les autres ensemble, dans un bras qui s'ouvre comme les autres
        let mut reste: Option<Vec<String>> = None;
        if g.len() > BRAS {
            let trou = (g.last().map(|x| x.0 == TROU) == Some(true)).then(|| g.pop()).flatten();
            let garde = BRAS - 1 - usize::from(trou.is_some());
            let queue = g.split_off(garde);
            let mut ids: Vec<usize> = queue.into_iter().flat_map(|x| x.1).collect();
            ids.sort_by(ordre);
            let mut sauf: Vec<String> = g.iter().map(|x| x.0.clone()).collect();
            if trou.is_some() { sauf.push(TROU.into()); }
            reste = Some(sauf);
            g.push(("reste".into(), ids));
            if let Some(t) = trou { g.push(t); }
        }
        let n = g.len();
        let (mut ids, mut xs, mut ys, mut gs) = (vec![], vec![], vec![], vec![]);
        let mut angles = vec![(0., 0.); n];
        let mut sans = 0;
        let mut disques: Vec<Value> = vec![]; // les lieux, sur la carte
        let mut axe = 0.; // le sol, dans le temps
        let pas; // l'écart entre deux moments, en largeur et en hauteur
        match forme.as_str() {
            "temps" => {
                let (de, a) = (l.iter().map(|i| self.m[*i].t).fold(f64::MAX, f64::min), l.iter().map(|i| self.m[*i].t).fold(f64::MIN, f64::max));
                let col = nombre(champ(d, "colonnes")).clamp(12., 400.).floor();
                let col = if col.is_nan() { 48. } else { col };
                let haute = { let h = nombre(champ(d, "rangees")); if h.is_nan() { col } else { h.clamp(8., 400.) } }; // combien de moments tiendraient en hauteur
                let racine = |i: usize| matches!(self.m[i].genre.as_str(), "bion" | "outil" | "commande" | "commit");
                // la largeur d'une pile, en moments : la plus petite qui tient dans la hauteur (au plus un dixième de la largeur)
                let mut large = 1.;
                let mut hauts;
                loop {
                    let bacs = (col / large).floor().max(1.);
                    let mut n: HashMap<(i64, bool), f64> = HashMap::new();
                    for i in &l { *n.entry((bac(self.m[*i].t, de, a, bacs), racine(*i))).or_insert(0.) += 1.; }
                    let m = |b: bool| n.iter().filter(|(k, _)| k.1 == b).map(|(_, v)| (v / large).ceil()).fold(1., f64::max);
                    hauts = (m(false), m(true));
                    if hauts.0 + hauts.1 <= haute || large + 1. > (col / 10.).max(1.) { break; }
                    large += 1.;
                }
                let bacs = (col / large).floor().max(1.);
                // au-dessus, ce qui se voit et ce qui se vit ; en dessous, les racines (comme dans le xer de Rosa)
                let mut piles: HashMap<(i64, bool), f64> = HashMap::new();
                for (j, (_, v)) in g.iter().enumerate() { for i in v {
                    let (b, bas) = (bac(self.m[*i].t, de, a, bacs), racine(*i));
                    let k = piles.entry((b, bas)).or_insert(0.);
                    let (c, h) = (*k % large, (*k / large).floor() + 1.);
                    *k += 1.;
                    ids.push(*i); gs.push(j); xs.push(((b as f64 * large + c + 0.5) / (bacs * large)) * 2. - 1.); ys.push(if bas { h } else { -h });
                } }
                // toute la hauteur sert : la ligne du sol descend si presque rien ne pousse dessous
                let tout = (hauts.0 + hauts.1 + 2.).max(12.);
                let sol = ((hauts.0 + 1.) / (hauts.0 + hauts.1 + 2.)).clamp(0.12, 0.88);
                axe = sol * 2. - 1.;
                let k = (hauts.0 / (sol * tout)).max(hauts.1 / ((1. - sol) * tout)).max(1.) * tout;
                for y in ys.iter_mut() { *y = axe + *y / k * 2.; }
                pas = (2. / (bacs * large), 2. / k);
            }
            "carte" => {
                let la: Vec<(usize, usize)> = g.iter().enumerate().flat_map(|(j, (_, v))| v.iter().map(move |i| (j, *i))).filter(|(_, i)| self.m[*i].zone.is_some()).collect();
                sans = l.len() - la.len();
                let mut n: HashMap<usize, f64> = HashMap::new();
                for (_, i) in &la { *n.entry(self.m[*i].zone.unwrap_or(0)).or_insert(0.) += 1.; }
                let mut zs: Vec<usize> = n.keys().copied().collect();
                zs.sort();
                let borne = |f: &dyn Fn(&Zone) -> f64| zs.iter().map(|z| f(&self.zones[*z])).fold((f64::MAX, f64::MIN), |b, v| (b.0.min(v), b.1.max(v)));
                let ((a0, a1), (o0, o1)) = (borne(&|z| z.la), borne(&|z| z.lo));
                let k = ((a0 + a1) / 2.).to_radians().cos().max(0.05);
                let demi = (((a1 - a0) / 2.).max((o1 - o0) / 2. * k)).max(0.002);
                let place = trame_rayon(la.len()); // un moment, dans l'unité de la carte
                let mut p: Vec<(f64, f64, f64)> = zs.iter().map(|z| { let q = &self.zones[*z]; ((q.lo - (o0 + o1) / 2.) * k / demi, -(q.la - (a0 + a1) / 2.) / demi, place * (n[z].sqrt() * 0.62 + 0.8)) }).collect();
                for _ in 0..80 { let mut bouge = false; for i in 0..p.len() { for j in 0..i {
                    let (dx, dy) = (p[i].0 - p[j].0, p[i].1 - p[j].1);
                    let (d, veut) = (dx.hypot(dy), p[i].2 + p[j].2);
                    if d < veut - 1e-6 { let (ux, uy) = if d > 1e-9 { (dx / d, dy / d) } else { let a = i as f64 * 2.4; (a.cos(), a.sin()) }; let e = (veut - d) / 2.; p[i].0 += ux * e; p[i].1 += uy * e; p[j].0 -= ux * e; p[j].1 -= uy * e; bouge = true; }
                } } if !bouge { break; } }
                let (x0, x1) = p.iter().fold((f64::MAX, f64::MIN), |b, q| (b.0.min(q.0 - q.2), b.1.max(q.0 + q.2)));
                let (y0, y1) = p.iter().fold((f64::MAX, f64::MIN), |b, q| (b.0.min(q.1 - q.2), b.1.max(q.1 + q.2)));
                let e = ((x1 - x0) / 2.).max((y1 - y0) / 2.).max(1e-6);
                let ou: HashMap<usize, (f64, f64)> = zs.iter().zip(&p).map(|(z, q)| (*z, ((q.0 - (x0 + x1) / 2.) / e, (q.1 - (y0 + y1) / 2.) / e))).collect();
                let mut rang: HashMap<usize, Vec<(f64, f64)>> = n.iter().map(|(z, c)| { let mut h = hexagone(*c as usize); h.reverse(); (*z, h) }).collect();
                for (j, i) in la { let z = self.m[i].zone.unwrap_or(0); let (cx, cy) = ou[&z]; let (x, y) = rang.get_mut(&z).and_then(|h| h.pop()).unwrap_or((0., 0.)); ids.push(i); gs.push(j); xs.push(cx + x * place / e); ys.push(cy + y * place / e); }
                pas = (place / e, place / e);
                disques = zs.iter().zip(&p).map(|(z, q)| json!({ "zone": z, "n": n[z], "x": ou[z].0, "y": ou[z].1, "r": q.2 / e })).collect();
            }
            _ => {
                // l'hexagone : le cubion vu de face. Les places d'une trame de trions, du centre vers le bord ; les bras se les partagent en tournant
                let mut trame = hexagone(l.len());
                trame.sort_by(|a, b| tour(*a).total_cmp(&tour(*b)).then(a.0.hypot(a.1).total_cmp(&b.0.hypot(b.1))));
                let mut loin: f64 = 1.;
                let mut de = 0;
                for (j, (_, v)) in g.iter().enumerate() {
                    let mut p = trame[de..de + v.len()].to_vec();
                    de += v.len();
                    let (a0, a1) = (if j == 0 { 0. } else { angles[j - 1].1 }, if j + 1 == n { TAU } else { trame.get(de).map(|q| tour(*q)).unwrap_or(TAU) });
                    angles[j] = (a0, a1);
                    let loin_de = |a: &(f64, f64)| (a.0.hypot(a.1) * 1e6).round() as i64; // deux places du même anneau sont à la même distance, au bruit près
                    p.sort_by(|a, b| loin_de(a).cmp(&loin_de(b)).then(tour(*a).total_cmp(&tour(*b))));
                    // les bras s'écartent un peu : on voit les koins
                    let (m, k) = ((a0 + a1) / 2. - PI / 2., if n > 1 { (0.45 / ((a1 - a0) / 2.).sin().abs().max(0.05)).min(1.5) } else { 0. });
                    for (i, (x, y)) in v.iter().zip(p) { let (x, y) = (x + k * m.cos(), y + k * m.sin()); loin = loin.max(x.hypot(y)); ids.push(*i); gs.push(j); xs.push(x); ys.push(y); }
                }
                for a in angles.iter_mut() { *a = (a.0 - PI / 2., a.1 - PI / 2.); }
                for v in [&mut xs, &mut ys] { for x in v.iter_mut() { *x /= loin; } }
                pas = (1. / loin, 1. / loin);
            }
        }
        let arr = |v: &[f64]| v.iter().map(|x| (x * 1e4).round() / 1e4).collect::<Vec<f64>>();
        let groupes: Vec<Value> = g.iter().enumerate().map(|(j, (k, v))| json!({
            "k": k, "n": v.len(), "lignes": self.lignes(v).0, "ecrites": self.lignes(v).1, "a": [angles[j].0, angles[j].1],
            "etape": if k == "reste" && reste.is_some() { json!({ "cle": cle, "sauf": reste }) } else { json!({ "cle": cle, "vaut": k }) },
            "lieu": (cle == "lieu").then(|| k.parse::<usize>().ok().and_then(|z| self.zones.get(z)).map(|z| json!({ "la": z.la, "lo": z.lo }))).flatten(),
        })).collect();
        json!({ "total": l.len(), "sans": sans, "pas": [pas.0, pas.1], "axe": axe, "disques": disques, "lignes": self.lignes(&l).0, "ecrites": self.lignes(&l).1, "groupes": groupes, "i": ids, "g": gs, "x": arr(&xs), "y": arr(&ys),
            "de": l.iter().map(|i| self.m[*i].t).reduce(f64::min), "a": l.iter().map(|i| self.m[*i].t).reduce(f64::max) })
    }

    pub fn moment(&self, i: usize) -> Value {
        let Some(x) = self.m.get(i) else { return Value::Null };
        json!({ "id": x.id, "t": x.t, "g": x.genre, "n": x.nom, "f": x.famille, "r": x.rs, "e": x.etat, "l": x.lignes, "c": x.complexite, "fi": x.fichiers, "la": x.la, "lo": x.lo,
            "zone": x.zone, "ici": x.zone.map(|z| self.zones[z].n), "son": x.son.map(|s| json!({ "ti": self.sons[s].titre, "ar": self.sons[s].artiste, "t": self.sons[s].t })) })
    }
    /// ce qui a été relié : combien ont un lieu, un son, des lignes
    pub fn bilan(&self) -> Value { let n = |f: &dyn Fn(&Moment) -> bool| self.m.iter().filter(|x| f(x)).count(); json!({ "n": self.m.len(), "lieu": n(&|x| x.zone.is_some()), "son": n(&|x| x.son.is_some()), "lignes": n(&|x| x.lignes.is_some()), "zones": self.zones.len(), "sons": self.sons.len() }) }
    /// de quoi dessiner sans redemander : le genre, la famille, l'état et la date de chacun, dans l'ordre
    pub fn table(&self) -> Value { json!({ "g": self.m.iter().map(|x| &x.genre).collect::<Vec<_>>(), "f": self.m.iter().map(|x| &x.famille).collect::<Vec<_>>(), "e": self.m.iter().map(|x| &x.etat).collect::<Vec<_>>(), "t": self.m.iter().map(|x| x.t).collect::<Vec<_>>() }) }
}

/// en minuscules, sans accents (pour chercher)
pub fn simple(s: &str) -> String {
    s.to_lowercase().chars().map(|c| match c { 'à' | 'â' | 'ä' | 'á' => 'a', 'é' | 'è' | 'ê' | 'ë' => 'e', 'î' | 'ï' | 'í' => 'i', 'ô' | 'ö' | 'ó' => 'o', 'ù' | 'û' | 'ü' | 'ú' => 'u', 'ç' => 'c', c => c }).collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    const H: f64 = 3600e3;
    fn mo(id: &str, t: f64, f: &str, r: &str, l: f64) -> Value { json!({ "id": id, "t": t, "n": format!("nom {id}"), "g": "ploxion", "f": f, "r": r, "l": l, "c": l / 10., "m": 24300, "j": 1, "h": 13 }) }
    fn voir(e: &Epsylaeu, d: Value) -> Value { e.voir(&d) }

    #[test]
    fn chacun_trouve_son_lieu_et_son_son_ou_reste_un_trou() {
        let e = charger(&json!({ "moments": [mo("a", 10. * H, "jeu", "1", 5.), mo("b", 20. * H, "jeu", "1", 5.), mo("c", 40. * H, "jeu", "1", 5.)],
            "lieux": [{ "a": 9. * H, "d": 11. * H, "la": 46.5, "lo": 6.6 }, { "t": 20.5 * H, "la": 46.5003, "lo": 6.6 }, { "a": 0., "d": 12. * H, "la": 47., "lo": 7. }, { "a": 40. * H, "la": 0, "lo": 0 }],
            "sons": [{ "t": 10. * H - 60e3, "d": 200e3, "ti": "Un titre", "ar": "Zoé" }, { "t": 19. * H, "d": 200e3, "ti": "Fini", "ar": "X" }] }));
        let (a, b, c) = (e.moment(0), e.moment(1), e.moment(2));
        assert_eq!(a["la"], 46.5, "la visite la plus courte qui le contient"); assert_eq!(a["son"]["ti"], "Un titre"); assert_eq!(b["zone"], a["zone"], "à 33 m : le même lieu"); assert_eq!(b["son"], Value::Null, "fini depuis une heure"); assert_eq!(c["la"], Value::Null, "0,0 n'est pas un lieu");
        assert_eq!(e.bilan(), json!({ "n": 3, "lieu": 2, "son": 1, "lignes": 3, "zones": 1, "sons": 2 }));
        let g = voir(&e, json!({ "cle": "lieu" })); assert_eq!(g["groupes"][1]["k"], "?"); assert_eq!(g["groupes"][1]["n"], 1); assert_eq!(voir(&e, json!({ "cle": "son" }))["groupes"][0]["k"], "Zoé");
    }
    #[test]
    fn une_etoile_a_toutes_les_echelles_rien_ne_se_perd_rien_ne_se_chevauche() {
        let l: Vec<Value> = (0..900).map(|i| mo(&format!("m{i}"), i as f64 * H, ["jeu", "son", "temps", "faire", "autre"][(i * i) % 5], &(i % 40).to_string(), (i * 37 % 5000) as f64)).collect();
        let e = charger(&json!({ "moments": l }));
        for cle in ["famille", "rs", "lignes", "complexite", "mois", "heure", "jour", "lieu", "son", "genre", "etat", "tout"] {
            let v = voir(&e, json!({ "cle": cle })); let (x, y) = (v["x"].as_array().unwrap(), v["y"].as_array().unwrap());
            let mut ids: Vec<i64> = v["i"].as_array().unwrap().iter().map(|i| i.as_i64().unwrap()).collect(); ids.sort(); assert_eq!(ids, (0..900).collect::<Vec<_>>(), "{cle}"); assert!(v["groupes"].as_array().unwrap().len() <= 12);
            assert_eq!(v["groupes"].as_array().unwrap().iter().map(|g| g["n"].as_i64().unwrap()).sum::<i64>(), 900);
            let p: Vec<(f64, f64)> = x.iter().zip(y).map(|(a, b)| (a.as_f64().unwrap(), b.as_f64().unwrap())).collect(); assert!(p.iter().all(|p| p.0.hypot(p.1) <= 1.0001));
            let mut pres = f64::MAX; for i in 0..p.len() { for j in 0..i { pres = pres.min((p[i].0 - p[j].0).hypot(p[i].1 - p[j].1)); } } assert!(pres > 0.01, "{cle} : deux moments au même endroit ({pres})");
        }
        // entrer dans « le reste », puis dans une famille : la même forme, moins de monde, et la somme tombe juste
        let v = voir(&e, json!({ "cle": "rs" })); let r = v["groupes"].as_array().unwrap().iter().find(|g| g["k"] == "reste").unwrap().clone();
        let w = voir(&e, json!({ "cle": "famille", "chemin": [r["etape"]] })); assert_eq!(w["total"], r["n"]); let f = w["groupes"][0].clone(); let z = voir(&e, json!({ "cle": "lignes", "chemin": [r["etape"], f["etape"]] })); assert_eq!(z["total"], f["n"]);
    }
    #[test]
    fn les_nombres_dans_leur_ordre_la_recherche_sans_accents_le_tri_dans_le_bras() {
        let e = charger(&json!({ "moments": [mo("é1", 3., "jeu", "1", 5000.), mo("b", 2., "jeu", "1", 5.), mo("c", 1., "son", "2", 50.), { "id": "d", "t": 4 }, { "id": "d", "t": 5 }, { "t": 5 }, { "id": "x" }] }));
        let v = voir(&e, json!({ "cle": "lignes" })); assert_eq!(v["groupes"].as_array().unwrap().iter().map(|g| g["k"].as_str().unwrap()).collect::<Vec<_>>(), ["0", "1", "4", "?"]); assert_eq!(v["lignes"], 5055.);
        let k = charger(&json!({ "moments": [mo("a", 1., "jeu", "1", 100.), { "id": "k", "t": 2, "g": "commit", "l": 100, "fi": 3 }] })); let v = voir(&k, json!({ "cle": "complexite" })); assert_eq!((v["lignes"].clone(), v["ecrites"].clone()), (json!(100.), json!(100.)), "le même code, compté une fois"); assert_eq!(v["groupes"][1]["k"], "?", "un commit n'a pas de complexité"); assert_eq!(k.moment(1)["fi"], 3.);
        assert_eq!(voir(&e, json!({ "cle": "tout", "q": "NOM E1" }))["total"], 1); assert_eq!(voir(&e, json!({ "cle": "tout", "q": "zzz" }))["total"], 0);
        let t = voir(&e, json!({ "cle": "tout", "tri": "lignes" })); let bord = t["x"].as_array().unwrap().iter().zip(t["y"].as_array().unwrap()).map(|(a, b)| a.as_f64().unwrap().hypot(b.as_f64().unwrap())).collect::<Vec<_>>(); let k = t["i"].as_array().unwrap().iter().position(|i| i == 2).unwrap(); assert!(bord.iter().all(|b| *b <= bord[k] + 1e-3), "le plus de lignes au bord"); assert_eq!(e.moment(99), Value::Null);
    }
    #[test]
    fn dans_le_temps_les_racines_sont_dessous_sur_la_carte_ceux_sans_lieu_sont_comptes() {
        let mut l = vec![mo("a", 0., "jeu", "1", 1.), mo("b", 10. * H, "jeu", "1", 1.)]; let mut c = mo("c", 10. * H, "jeu", "1", 1.); c["g"] = json!("bion"); c["la"] = json!(46.5); c["lo"] = json!(6.6); l.push(c);
        let e = charger(&json!({ "moments": l })); let v = voir(&e, json!({ "cle": "famille", "forme": "temps", "colonnes": 24 })); let (x, y) = (v["x"].as_array().unwrap(), v["y"].as_array().unwrap()); assert!(x[0].as_f64() < x[1].as_f64()); assert_eq!(x[1], x[2]); assert!(y[1].as_f64() < v["axe"].as_f64() && y[2].as_f64() > v["axe"].as_f64(), "le bion est une racine");
        let m = voir(&e, json!({ "cle": "famille", "forme": "carte" })); assert_eq!((m["sans"].clone(), m["i"].clone()), (json!(2), json!([2])));
        // beaucoup de monde : rien ne sort du cadre, rien ne se superpose, dans aucune vue
        let l: Vec<Value> = (0..1500).map(|i| { let mut x = mo(&format!("m{i}"), (i * i % 997) as f64 * H, "jeu", "1", 1.); if i % 3 == 0 { x["g"] = json!("bion"); } x["la"] = json!(46.5 + (i % 7) as f64 * 0.002 + if i % 50 == 0 { 1. } else { 0. }); x["lo"] = json!(6.6); x }).collect();
        let e = charger(&json!({ "moments": l }));
        for f in ["etoile", "temps", "carte"] { let v = voir(&e, json!({ "cle": "famille", "forme": f, "tri": "couches", "colonnes": 60, "rangees": 70 })); let lire = |k: &str| v[k].as_array().unwrap().iter().map(|a| a.as_f64().unwrap()).collect::<Vec<_>>(); let (x, y) = (lire("x"), lire("y")); assert_eq!(x.len(), 1500); assert!(x.iter().chain(&y).all(|a| a.abs() <= 1.0001), "{f}"); let (px, py) = (v["pas"][0].as_f64().unwrap(), v["pas"][1].as_f64().unwrap()); for i in 0..x.len() { for j in 0..i { assert!((x[i] - x[j]).abs() > px * 0.45 || (y[i] - y[j]).abs() > py * 0.45, "{f} : {i} sur {j}"); } } }
        for f in ["etoile", "temps", "carte"] { let v = voir(&charger(&json!({})), json!({ "cle": "famille", "forme": f })); assert_eq!(v["total"], 0); assert_eq!(v["i"], json!([])); }
    }
}
