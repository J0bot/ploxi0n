//! Le cerveau du scanner (2.0.8, RS-7 : « un appareil scanner qui détecte les objets et trouve les instructions pour n'importe quoi »).
//! Pur : pas de caméra, pas de réseau. Les yeux (Vision sur l'iPhone, un petit réseau en WebAssembly ailleurs) rendent des indices ; ici on les croise.
//!
//! - `croire`     : plusieurs regards → ce que c'est, à quel point on en est sûr, et pourquoi. Un indice seul ne suffit pas : ces réseaux sont sûrs
//!   d'eux même quand ils se trompent (une page de texte vue « horloge » à 87 %, mesuré le 22.12). Alors : plusieurs regards d'accord, ou on ne sait pas ;
//! - `reconnaitre`: l'empreinte d'une image contre celles des objets que RS-7 lui a appris ;
//! - `plaque`     : ce qui est écrit → la marque et le modèle (la clé pour trouver une notice).

use crate::js::{champ, nombre};
use serde_json::{Value, json};
use std::collections::HashMap;

/// EAN-13, EAN-8, UPC-A : le dernier chiffre vérifie les autres ; un UPC-A devient un EAN-13
pub fn ean(code: &str) -> Option<String> {
    let c: String = code.chars().filter(|x| x.is_ascii_digit()).collect();
    if c.len() != code.trim().chars().filter(|x| !matches!(x, ' ' | '-')).count() || !matches!(c.len(), 8 | 12 | 13) || c.chars().all(|x| x == '0') { return None; }
    let s: u32 = c.bytes().rev().enumerate().map(|(i, b)| (b - b'0') as u32 * if i % 2 == 1 { 3 } else { 1 }).sum();
    (s % 10 == 0).then(|| if c.len() == 12 { format!("0{c}") } else { c })
}
/// ISBN-10 et ISBN-13 (978, 979) → ISBN-13
pub fn isbn(code: &str) -> Option<String> {
    let c: String = code.trim().to_uppercase().trim_start_matches("ISBN").chars().filter(|x| x.is_ascii_digit() || *x == 'X').collect();
    if c.len() == 13 && (c.starts_with("978") || c.starts_with("979")) { return ean(&c); }
    if c.len() != 10 || c[..9].contains('X') { return None; }
    let s: u32 = c.bytes().enumerate().map(|(i, b)| (10 - i as u32) * if b == b'X' { 10 } else { (b - b'0') as u32 }).sum();
    if s % 11 != 0 { return None; }
    let base = format!("978{}", &c[..9]);
    let k: u32 = base.bytes().enumerate().map(|(i, b)| (b - b'0') as u32 * if i % 2 == 1 { 3 } else { 1 }).sum();
    Some(format!("{base}{}", (10 - k % 10) % 10))
}

const MARQUES: &[&str] = &["Makita", "Bosch", "DeWalt", "Ryobi", "Metabo", "Festool", "Hilti", "Dremel", "Parkside", "Black+Decker", "Einhell", "Stihl", "Husqvarna", "Kärcher", "Gardena", "Arduino", "Raspberry Pi", "Espressif", "Adafruit", "SparkFun", "Seeed", "STMicroelectronics", "Texas Instruments", "Wemos", "Samsung", "Apple", "Sony", "LG", "Philips", "Panasonic", "Toshiba", "Sharp", "Xiaomi", "Huawei", "Google", "Nokia", "Motorola", "Lenovo", "Dell", "HP", "Asus", "Acer", "MSI", "Logitech", "Razer", "Corsair", "Microsoft", "Nintendo", "Canon", "Nikon", "Fujifilm", "GoPro", "DJI", "Epson", "Brother", "Creality", "Prusa", "Bambu Lab", "Anycubic", "TP-Link", "Netgear", "AVM", "Ubiquiti", "Sonos", "JBL", "Bose", "Sennheiser", "Marshall", "Yamaha", "Roland", "Korg", "Casio", "Focusrite", "Behringer", "Shure", "Rode", "Pioneer", "Denon", "Technics", "Siemens", "Miele", "V-Zug", "Electrolux", "AEG", "Whirlpool", "Bauknecht", "Zanussi", "Gorenje", "Liebherr", "Beko", "Candy", "Hoover", "Dyson", "Rowenta", "Moulinex", "Tefal", "Krups", "DeLonghi", "Nespresso", "Jura", "Braun", "Oral-B", "Koenig", "Trisa", "Solis", "Kenwood", "KitchenAid", "Russell Hobbs", "Severin", "IKEA", "Fluke", "Brennenstuhl", "Legrand", "Schneider Electric", "Hager", "Shimano", "SRAM", "Garmin", "Fitbit", "Casa", "Lego", "Anker", "Varta", "Duracell", "Energizer"];
const UNITES: &[&str] = &["V", "VAC", "VDC", "W", "KW", "A", "MA", "MAH", "AH", "WH", "HZ", "KHZ", "MHZ", "GHZ", "KG", "G", "MM", "CM", "M", "L", "ML", "BAR", "DB", "RPM", "MIN", "NM", "IP", "GB", "MB", "TB", "C", "K", "LM", "INCH", "OHM", "UF", "PF", "TR", "MIN1", "S", "H", "X", "PCS", "EN", "ISO", "IEC", "ED"];

/// un mot qui ressemble à un modèle : des lettres et au moins deux chiffres, et pas « 220V », « IP54 », « 50Hz » ou une date
fn modele(mot: &str) -> bool {
    let m = mot.trim_matches(|c: char| !c.is_alphanumeric()).to_uppercase();
    let (l, c) = (m.chars().filter(|x| x.is_alphabetic()).count(), m.chars().filter(|x| x.is_ascii_digit()).count());
    if !(4..=18).contains(&m.chars().count()) || l == 0 || c < 2 || l > 8 || m.chars().any(|x| !(x.is_ascii_alphanumeric() || matches!(x, '-' | '/' | '.' | '_'))) { return false; }
    let lettres: String = m.chars().filter(|x| x.is_alphabetic()).collect();
    if UNITES.contains(&lettres.as_str()) { return false; }
    // « 220-240V~50Hz », « 5V/2A » : chaque morceau est une mesure
    !m.split(['/', '-', '_']).filter(|p| !p.is_empty()).all(|p| { let a: String = p.chars().filter(|x| x.is_alphabetic()).collect(); a.is_empty() || UNITES.contains(&a.as_str()) })
}
fn plat(s: &str) -> String { crate::epsylaeu::simple(s).chars().map(|c| if c.is_alphanumeric() { c } else { ' ' }).collect::<String>().split_whitespace().collect::<Vec<_>>().join(" ") }

/// ce qui est écrit dessus → { marque, modele } ; ce qui suit « Model », « Modèle », « Type », « Typ », « P/N » passe devant ; un numéro de série, jamais
pub fn plaque(textes: &[String]) -> (Option<String>, Option<String>) {
    let tout = format!(" {} ", plat(&textes.join(" ")));
    // « De'Longhi » s'écrit en deux morceaux : une ligne qui n'est QUE la marque, sans ses espaces, compte aussi
    let serre: Vec<String> = textes.iter().map(|t| plat(t).replace(' ', "")).collect();
    let marque = MARQUES.iter().filter(|m| tout.contains(&format!(" {} ", plat(m))) || (m.len() > 3 && serre.contains(&plat(m).replace(' ', "")))).max_by_key(|m| m.len()).map(|m| m.to_string());
    let mut choix: Option<(i32, usize, String)> = None;
    for (n, t) in textes.iter().enumerate() {
        let bas = plat(t);
        if ["s n", "sn", "serial", "serie", "seriennr", "fcc id", "imei", "mac", "lot"].iter().any(|k| format!(" {bas} ").contains(&format!(" {k} "))) { continue; }
        let dit = ["model", "modele", "modell", "type", "typ", "p n", "art", "ref", "mod"].iter().any(|k| format!(" {bas} ").contains(&format!(" {k} ")));
        for mot in t.split([' ', ':', ',', ';', '(', ')', '|']).filter(|m| modele(m)) {
            let m = mot.trim_matches(|c: char| !c.is_alphanumeric()).to_string();
            let note = if dit { 10 } else { 0 } + if marque.as_ref().is_some_and(|b| bas.contains(&plat(b))) { 4 } else { 0 } + (6 - (m.len() as i32 - 7).abs()).max(0);
            if choix.as_ref().is_none_or(|c| note > c.0) { choix = Some((note, n, m)); }
        }
    }
    (marque, choix.map(|c| c.2))
}

/// le nom d'une chose, de l'anglais des réseaux au français ; ce qui n'est pas ici garde son nom anglais (et la source le cherche en anglais)
pub fn francais(en: &str) -> Option<&'static str> { let k = en.replace('_', " ").to_lowercase(); NOMS.iter().find(|n| n.0 == k).map(|n| n.1) }

fn liste<'a>(v: &'a Value, k: &str) -> &'a [Value] { champ(v, k).and_then(|x| x.as_array()).map(|a| a.as_slice()).unwrap_or(&[]) }
fn mot<'a>(v: &'a Value, k: &str) -> &'a str { champ(v, k).and_then(|x| x.as_str()).unwrap_or("") }

/// { regards: [{ classes: [{ n, s }], textes: […], codes: [v…], connus: [{ id, nom, s }] }] } → { sur, quoi, nom, marque, modele, code, chercher, pourquoi, sinon }
pub fn croire(d: &Value) -> Value {
    let regards = liste(d, "regards");
    let n = regards.len().max(1) as f64;
    let fini = |quoi: &str, nom: String, sur: f64, pourquoi: String, plus: Value| {
        let mut o = json!({ "quoi": quoi, "nom": nom, "sur": (sur.clamp(0., 1.) * 100.).round() / 100., "pourquoi": pourquoi });
        for (k, v) in plus.as_object().unwrap() { o[k] = v.clone(); }
        o
    };
    // 1. ce que RS-7 lui a appris : c'est SON objet
    let mut connus: HashMap<&str, (f64, f64, &str)> = HashMap::new();
    for r in regards { if let Some(c) = liste(r, "connus").first() { let e = connus.entry(mot(c, "id")).or_insert((0., 0., mot(c, "nom"))); e.0 += 1.; e.1 += nombre(champ(c, "s")); } }
    if let Some((id, (vu, s, nom))) = connus.iter().max_by(|a, b| a.1.0.total_cmp(&b.1.0).then(a.1.1.total_cmp(&b.1.1))) {
        if *vu >= 2f64.min(n) && vu / n >= 0.5 { return fini("connu", nom.to_string(), s / vu, format!("tu me l'as appris, je l'ai reconnu {vu} fois sur {n}"), json!({ "id": id })); }
    }
    // 2. un code qui se vérifie : c'est lui, sans deviner
    for r in regards { for c in liste(r, "codes").iter().filter_map(|c| c.as_str()) {
        if let Some(i) = isbn(c) { return fini("livre", format!("le livre {i}"), 0.99, "son code ISBN, et sa clé est juste".into(), json!({ "code": i })); }
        if let Some(e) = ean(c) { return fini("produit", format!("le produit {e}"), 0.98, "son code-barres, et sa clé est juste".into(), json!({ "code": e })); }
    } }
    // 3. ce que les yeux voient : la moyenne des regards, un regard qui ne le voit pas compte zéro
    let mut vues: HashMap<String, (f64, f64)> = HashMap::new();
    for r in regards { for c in liste(r, "classes") { let (k, s) = (mot(c, "n").replace('_', " ").to_lowercase(), nombre(champ(c, "s"))); if !k.is_empty() && s.is_finite() { let e = vues.entry(k).or_insert((0., 0.)); e.0 += s.clamp(0., 1.); e.1 += 1.; } } }
    let mut vues: Vec<(String, f64, f64)> = vues.into_iter().map(|(k, (s, v))| (k, s / n, v)).collect();
    vues.sort_by(|a, b| b.1.total_cmp(&a.1).then(a.0.cmp(&b.0)));
    let nom = |k: &str| francais(k).map(String::from).unwrap_or_else(|| k.to_string());
    let voit = vues.first().filter(|v| v.1 >= 0.45 && (n < 2. || v.2 >= (n * 0.6).ceil()) && vues.get(1).is_none_or(|w| v.1 - w.1 >= 0.12 || nom(&w.0) == nom(&v.0)));
    let sinon: Vec<Value> = { let mut deja = vec![]; vues.iter().filter(|v| v.1 >= 0.06).filter_map(|v| { let x = nom(&v.0); (!deja.contains(&x)).then(|| { deja.push(x.clone()); json!({ "nom": x, "en": v.0, "s": (v.1 * 100.).round() / 100. }) }) }).take(4).collect() };
    // 4. ce qui est écrit dessus
    let mut lignes: Vec<String> = vec![];
    for r in regards { for t in liste(r, "textes").iter().filter_map(|t| t.as_str()) { let t = t.trim(); if !t.is_empty() && !lignes.iter().any(|x| x == t) && lignes.len() < 80 { lignes.push(t.chars().take(160).collect()); } } }
    let (marque, modele) = plaque(&lignes);
    let chose = voit.map(|v| nom(&v.0));
    if let Some(m) = &modele { if marque.is_some() || chose.is_some() {
        let titre = [marque.clone(), Some(m.clone())].into_iter().flatten().collect::<Vec<_>>().join(" ");
        return fini("modele", titre.clone(), if marque.is_some() && chose.is_some() { 0.92 } else { 0.75 }, format!("c'est écrit dessus{}", chose.as_ref().map(|c| format!(", et ça ressemble à : {c}")).unwrap_or_default()), json!({ "marque": marque, "modele": m, "chose": chose, "chercher": titre, "sinon": sinon }));
    } }
    if let Some(v) = voit { let c = nom(&v.0); return fini("chose", c.clone(), v.1, format!("je l'ai vu {} fois sur {}", v.2, n), json!({ "en": v.0, "marque": marque, "chercher": marque.as_ref().map(|m| format!("{m} {c}")).unwrap_or(c), "sinon": sinon })); }
    if let Some(m) = marque { return fini("marque", m.clone(), 0.5, "je lis la marque, pas encore le modèle : montre-moi l'étiquette".into(), json!({ "marque": m, "chercher": m, "sinon": sinon })); }
    fini("inconnu", String::new(), 0., if vues.is_empty() { "je ne vois rien de net".into() } else { "mes yeux ne sont pas d'accord entre eux".to_string() }, json!({ "sinon": sinon, "lu": lignes.iter().take(6).collect::<Vec<_>>() }))
}

/// une empreinte d'image en octets signés, en base64 (l'échelle ne compte pas : on compare des directions)
fn octets(b64: &str) -> Vec<i8> {
    let v = |c: u8| match c { b'A'..=b'Z' => Some(c - b'A'), b'a'..=b'z' => Some(c - b'a' + 26), b'0'..=b'9' => Some(c - b'0' + 52), b'+' => Some(62), b'/' => Some(63), _ => None };
    let (mut o, mut acc, mut n) = (vec![], 0u32, 0);
    for c in b64.bytes().filter_map(v) { acc = (acc << 6) | c as u32; n += 6; if n >= 8 { n -= 8; o.push((acc >> n) as u8 as i8); acc &= (1 << n) - 1; } }
    o
}
fn proche(a: &[i8], b: &[i8]) -> f64 {
    if a.is_empty() || a.len() != b.len() { return 0.; }
    let (mut ab, mut aa, mut bb) = (0i64, 0i64, 0i64);
    for (x, y) in a.iter().zip(b) { let (x, y) = (*x as i64, *y as i64); ab += x * y; aa += x * x; bb += y * y; }
    if aa == 0 || bb == 0 { 0. } else { ab as f64 / ((aa as f64) * (bb as f64)).sqrt() }
}
/// { v, connus: [{ id, nom, vs: […] }] } → les plus proches ; le premier n'est rendu que s'il est net (assez proche, et plus proche que le deuxième)
pub fn reconnaitre(d: &Value) -> Value {
    let v = octets(mot(d, "v"));
    let mut l: Vec<(f64, &str, &str)> = liste(d, "connus").iter().map(|c| (liste(c, "vs").iter().filter_map(|x| x.as_str()).map(|x| proche(&v, &octets(x))).fold(0., f64::max), mot(c, "id"), mot(c, "nom"))).collect();
    l.sort_by(|a, b| b.0.total_cmp(&a.0).then(a.1.cmp(b.1)));
    let seuil = { let s = nombre(champ(d, "seuil")); if s.is_nan() { 0.8 } else { s } };
    let net = l.first().is_some_and(|a| a.0 >= seuil && l.get(1).is_none_or(|b| a.0 - b.0 >= 0.03));
    json!({ "net": net, "l": l.iter().take(3).map(|x| json!({ "id": x.1, "nom": x.2, "s": (x.0 * 1000.).round() / 1000. })).collect::<Vec<_>>() })
}

const NOMS: &[(&str, &str)] = &[
    ("coffee mug", "tasse"), ("cup", "tasse"), ("mug", "tasse"), ("espresso", "expresso"), ("espresso maker", "machine à café"), ("coffee maker", "machine à café"), ("coffeepot", "cafetière"), ("teapot", "théière"), ("water bottle", "gourde"), ("bottle", "bouteille"), ("wine bottle", "bouteille de vin"), ("beer bottle", "bouteille de bière"), ("beer glass", "verre à bière"), ("wine glass", "verre à vin"), ("goblet", "verre à pied"), ("plate", "assiette"), ("bowl", "bol"), ("soup bowl", "bol"), ("mixing bowl", "saladier"), ("fork", "fourchette"), ("knife", "couteau"), ("spoon", "cuillère"), ("wooden spoon", "cuillère en bois"), ("spatula", "spatule"), ("ladle", "louche"), ("strainer", "passoire"), ("frying pan", "poêle"), ("wok", "wok"), ("dutch oven", "cocotte"), ("crock pot", "mijoteuse"), ("corkscrew", "tire-bouchon"), ("can opener", "ouvre-boîte"), ("measuring cup", "verre doseur"), ("saltshaker", "salière"), ("cocktail shaker", "shaker"),
    ("microwave", "four à micro-ondes"), ("oven", "four"), ("stove", "cuisinière"), ("toaster", "grille-pain"), ("waffle iron", "gaufrier"), ("refrigerator", "réfrigérateur"), ("dishwasher", "lave-vaisselle"), ("washer", "machine à laver"), ("washing machine", "machine à laver"), ("vacuum", "aspirateur"), ("vacuum cleaner", "aspirateur"), ("iron", "fer à repasser"), ("sewing machine", "machine à coudre"), ("electric fan", "ventilateur"), ("space heater", "radiateur d'appoint"), ("radiator", "radiateur"), ("hand blower", "sèche-cheveux"), ("hair drier", "sèche-cheveux"), ("toothbrush", "brosse à dents"), ("sink", "évier"), ("washbasin", "lavabo"), ("toilet", "toilettes"), ("toilet seat", "siège de toilettes"), ("bathtub", "baignoire"), ("tub", "baignoire"), ("shower curtain", "rideau de douche"), ("soap dispenser", "distributeur de savon"), ("toilet tissue", "papier toilette"), ("paper towel", "essuie-tout"), ("bucket", "seau"), ("broom", "balai"), ("plunger", "ventouse"), ("ashcan", "poubelle"), ("fire extinguisher", "extincteur"), ("fire hydrant", "borne d'incendie"),
    ("laptop", "ordinateur portable"), ("notebook", "ordinateur portable"), ("desktop computer", "ordinateur"), ("computer keyboard", "clavier d'ordinateur"), ("keyboard", "clavier"), ("typewriter keyboard", "clavier de machine à écrire"), ("mouse", "souris d'ordinateur"), ("monitor", "écran"), ("screen", "écran"), ("tv", "télévision"), ("television", "télévision"), ("remote", "télécommande"), ("remote control", "télécommande"), ("cell phone", "téléphone"), ("cellular telephone", "téléphone"), ("dial telephone", "téléphone à cadran"), ("hand-held computer", "assistant personnel"), ("ipod", "baladeur"), ("modem", "modem"), ("router", "routeur"), ("printer", "imprimante"), ("photocopier", "photocopieuse"), ("hard disc", "disque dur"), ("joystick", "manette"), ("game controller", "manette"), ("loudspeaker", "haut-parleur"), ("speaker", "haut-parleur"), ("headphones", "casque audio"), ("microphone", "microphone"), ("radio", "radio"), ("cassette player", "lecteur de cassettes"), ("cd player", "lecteur CD"), ("tape player", "magnétophone"), ("projector", "projecteur"), ("reflex camera", "appareil photo reflex"), ("camera", "appareil photo"), ("polaroid camera", "appareil photo instantané"), ("lens cap", "bouchon d'objectif"), ("tripod", "trépied"), ("oscilloscope", "oscilloscope"), ("switch", "interrupteur"), ("circuit board", "circuit imprimé"), ("spotlight", "projecteur de scène"),
    ("hammer", "marteau"), ("screwdriver", "tournevis"), ("power drill", "perceuse"), ("drill", "perceuse"), ("screw", "vis"), ("nail", "clou"), ("wrench", "clé de serrage"), ("pliers", "pince"), ("plane", "rabot"), ("chain saw", "tronçonneuse"), ("hatchet", "hachette"), ("cleaver", "couperet"), ("shovel", "pelle"), ("lawn mower", "tondeuse à gazon"), ("carpenter's kit", "caisse à outils"), ("tape measure", "mètre ruban"), ("rule", "règle"), ("scale", "balance"), ("padlock", "cadenas"), ("combination lock", "cadenas à code"), ("chain", "chaîne"), ("hook", "crochet"), ("safety pin", "épingle à nourrice"), ("buckle", "boucle"), ("torch", "lampe de poche"), ("flashlight", "lampe de poche"), ("lighter", "briquet"), ("matchstick", "allumette"), ("candle", "bougie"), ("scissors", "ciseaux"), ("syringe", "seringue"), ("stethoscope", "stéthoscope"), ("band aid", "pansement"), ("pill bottle", "boîte de médicaments"), ("magnetic compass", "boussole"), ("loupe", "loupe"), ("binoculars", "jumelles"), ("microscope", "microscope"),
    ("table lamp", "lampe de table"), ("lamp", "lampe"), ("lampshade", "abat-jour"), ("analog clock", "horloge"), ("wall clock", "horloge murale"), ("clock", "horloge"), ("digital clock", "réveil"), ("digital watch", "montre numérique"), ("watch", "montre"), ("stopwatch", "chronomètre"), ("hourglass", "sablier"), ("sundial", "cadran solaire"), ("vase", "vase"), ("pot", "pot de fleurs"), ("potted plant", "plante en pot"), ("bookcase", "bibliothèque"), ("book", "livre"), ("comic book", "bande dessinée"), ("book jacket", "jaquette de livre"), ("envelope", "enveloppe"), ("ballpoint", "stylo à bille"), ("pen", "stylo"), ("fountain pen", "stylo-plume"), ("pencil", "crayon"), ("pencil sharpener", "taille-crayon"), ("pencil box", "trousse"), ("rubber eraser", "gomme"), ("binder", "classeur"), ("jigsaw puzzle", "puzzle"), ("crossword puzzle", "mots croisés"), ("abacus", "boulier"), ("piggy bank", "tirelire"),
    ("chair", "chaise"), ("folding chair", "chaise pliante"), ("rocking chair", "fauteuil à bascule"), ("couch", "canapé"), ("studio couch", "canapé-lit"), ("bed", "lit"), ("four-poster", "lit à baldaquin"), ("pillow", "oreiller"), ("quilt", "couette"), ("dining table", "table"), ("table", "table"), ("desk", "bureau"), ("wardrobe", "armoire"), ("chest", "coffre"), ("crate", "caisse"), ("carton", "carton"), ("bath towel", "serviette de bain"), ("doormat", "paillasson"), ("window shade", "store"), ("mosquito net", "moustiquaire"),
    ("backpack", "sac à dos"), ("handbag", "sac à main"), ("purse", "sac à main"), ("suitcase", "valise"), ("wallet", "portefeuille"), ("umbrella", "parapluie"), ("sunglasses", "lunettes de soleil"), ("sunglass", "lunettes de soleil"), ("glasses", "lunettes"), ("tie", "cravate"), ("bow tie", "nœud papillon"), ("running shoe", "chaussure de sport"), ("shoe", "chaussure"), ("sandal", "sandale"), ("clog", "sabot"), ("sock", "chaussette"), ("jersey", "maillot"), ("sweatshirt", "sweat-shirt"), ("jean", "jean"), ("lab coat", "blouse de laboratoire"), ("apron", "tablier"), ("crash helmet", "casque de moto"), ("football helmet", "casque de football américain"), ("cowboy hat", "chapeau de cow-boy"), ("mask", "masque"), ("lipstick", "rouge à lèvres"), ("perfume", "parfum"), ("lotion", "lotion"), ("sunscreen", "crème solaire"), ("hair spray", "laque"),
    ("bicycle", "vélo"), ("mountain bike", "vélo tout-terrain"), ("motorcycle", "moto"), ("moped", "cyclomoteur"), ("motor scooter", "scooter"), ("car", "voiture"), ("sports car", "voiture de sport"), ("car wheel", "roue de voiture"), ("disk brake", "frein à disque"), ("car mirror", "rétroviseur"), ("oil filter", "filtre à huile"), ("bus", "bus"), ("train", "train"), ("truck", "camion"), ("boat", "bateau"), ("airplane", "avion"), ("traffic light", "feu de circulation"), ("parking meter", "parcmètre"), ("skateboard", "skateboard"), ("skis", "skis"), ("ski", "ski"), ("snowboard", "snowboard"), ("surfboard", "planche de surf"), ("tennis racket", "raquette de tennis"), ("racket", "raquette"), ("tennis ball", "balle de tennis"), ("soccer ball", "ballon de football"), ("basketball", "ballon de basket"), ("dumbbell", "haltère"), ("barbell", "barre d'haltères"), ("mountain tent", "tente"), ("sleeping bag", "sac de couchage"),
    ("acoustic guitar", "guitare acoustique"), ("electric guitar", "guitare électrique"), ("grand piano", "piano à queue"), ("upright", "piano droit"), ("violin", "violon"), ("cello", "violoncelle"), ("drum", "tambour"), ("flute", "flûte traversière"), ("harmonica", "harmonica"), ("accordion", "accordéon"), ("sax", "saxophone"), ("trombone", "trombone"), ("teddy", "ours en peluche"), ("teddy bear", "ours en peluche"), ("balloon", "ballon de baudruche"), ("dog", "chien"), ("cat", "chat"), ("tabby", "chat tigré"), ("egyptian cat", "chat"), ("tiger cat", "chat tigré"), ("bird", "oiseau"), ("horse", "cheval"),
    ("banana", "banane"), ("apple", "pomme"), ("granny smith", "pomme"), ("orange", "orange"), ("lemon", "citron"), ("strawberry", "fraise"), ("pineapple", "ananas"), ("fig", "figue"), ("pomegranate", "grenade"), ("broccoli", "brocoli"), ("cauliflower", "chou-fleur"), ("carrot", "carotte"), ("cucumber", "concombre"), ("zucchini", "courgette"), ("bell pepper", "poivron"), ("mushroom", "champignon"), ("head cabbage", "chou"), ("artichoke", "artichaut"), ("corn", "maïs"), ("pizza", "pizza"), ("cheeseburger", "cheeseburger"), ("sandwich", "sandwich"), ("hot dog", "hot-dog"), ("hotdog", "hot-dog"), ("french loaf", "baguette"), ("bagel", "bagel"), ("pretzel", "bretzel"), ("ice cream", "crème glacée"), ("donut", "donut"), ("cake", "gâteau"), ("red wine", "vin rouge"),
];

#[cfg(test)]
mod tests {
    use super::*;
    fn l(t: &[&str]) -> Vec<String> { t.iter().map(|x| x.to_string()).collect() }
    fn vu(c: &[(&str, f64)]) -> Value { json!({ "classes": c.iter().map(|x| json!({ "n": x.0, "s": x.1 })).collect::<Vec<_>>() }) }

    #[test]
    fn les_codes_se_verifient() {
        assert_eq!(ean("3017620422003").as_deref(), Some("3017620422003")); assert_eq!(ean("3017620422004"), None); assert_eq!(ean("036000291452").as_deref(), Some("0036000291452")); assert_eq!(ean("96385074").as_deref(), Some("96385074"));
        assert_eq!(isbn("0-306-40615-2").as_deref(), Some("9780306406157")); assert_eq!(isbn("978-0-306-40615-7").as_deref(), Some("9780306406157")); assert_eq!(isbn("080442957X").as_deref(), Some("9780804429573")); assert_eq!(isbn("0306406153"), None);
        for x in ["", "https://exemple.org", "0000000000000", "12345", "30176204220o3"] { assert_eq!(ean(x), None, "{x}"); }
    }
    #[test]
    fn la_plaque_la_marque_et_le_modele_jamais_les_volts_ni_le_numero_de_serie() {
        assert_eq!(plaque(&l(&["makita", "Cordless Driver Drill", "DHP453", "18V ⎓ 2.1kg", "S/N 0123456A", "IP54"])), (Some("Makita".into()), Some("DHP453".into())));
        assert_eq!(plaque(&l(&["De'Longhi", "Mod. ECAM22.110.B", "220-240V~50/60Hz 1450W"])), (Some("DeLonghi".into()), Some("ECAM22.110.B".into())));
        assert_eq!(plaque(&l(&["BOSCH", "Type: SMS46II01E", "FD 9904 12345X"])), (Some("Bosch".into()), Some("SMS46II01E".into()))); assert_eq!(plaque(&l(&["Serial: AB12345678", "5V/2A", "2026", "bonjour"])), (None, None)); assert_eq!(plaque(&[]), (None, None));
        assert_eq!(plaque(&l(&["Raspberry Pi 4 Model B"])).0.as_deref(), Some("Raspberry Pi"));
    }
    #[test]
    fn plusieurs_regards_d_accord_ou_on_ne_sait_pas() {
        let sur = croire(&json!({ "regards": [vu(&[("coffee_mug", 0.7), ("espresso", 0.1)]), vu(&[("coffee mug", 0.8)]), vu(&[("coffee mug", 0.6)])] })); assert_eq!(sur["quoi"], "chose"); assert_eq!(sur["nom"], "tasse"); assert_eq!(sur["en"], "coffee mug"); assert_eq!(sur["sur"], 0.7);
        // un seul regard très sûr de lui, les autres ne le voient pas : on ne sait pas (la page de texte vue « clock » à 87 %)
        let non = croire(&json!({ "regards": [vu(&[("clock", 0.87)]), vu(&[("envelope", 0.3)]), vu(&[("jigsaw puzzle", 0.4)])] })); assert_eq!(non["quoi"], "inconnu"); assert_eq!(non["sinon"][0]["nom"], "horloge"); assert!(non["pourquoi"].as_str().unwrap().contains("pas d'accord"));
        assert_eq!(croire(&json!({ "regards": [vu(&[("moped", 0.5), ("motor scooter", 0.46)])] }))["quoi"], "inconnu", "deux choses à égalité"); assert_eq!(croire(&json!({}))["pourquoi"], "je ne vois rien de net"); assert_eq!(croire(&json!({ "regards": [vu(&[("zorglub", 0.9)])] }))["nom"], "zorglub");
    }
    #[test]
    fn l_indice_le_plus_sur_gagne() {
        let r = json!({ "classes": [{ "n": "power drill", "s": 0.8 }], "textes": ["MAKITA", "DHP453"], "codes": ["https://makita.com"] }); let m = croire(&json!({ "regards": [r] })); assert_eq!((m["quoi"].clone(), m["nom"].clone(), m["chose"].clone()), (json!("modele"), json!("Makita DHP453"), json!("perceuse"))); assert_eq!(m["sur"], 0.92);
        let mut c = r.clone(); c["codes"] = json!(["9780306406157"]); assert_eq!(croire(&json!({ "regards": [c] }))["quoi"], "livre"); let mut k = r.clone(); k["connus"] = json!([{ "id": "o1", "nom": "ma perceuse", "s": 0.91 }]); assert_eq!(croire(&json!({ "regards": [k, r] }))["quoi"], "modele", "reconnu une fois sur deux seulement : pas assez"); assert_eq!(croire(&json!({ "regards": [k, k, r] }))["nom"], "ma perceuse");
        assert_eq!(croire(&json!({ "regards": [{ "textes": ["Bosch"] }] }))["quoi"], "marque"); assert_eq!(croire(&json!({ "regards": [{ "textes": ["bonjour toi"] }] }))["lu"][0], "bonjour toi");
    }
    #[test]
    fn les_objets_appris() {
        // des octets signés en base64 : [100,0,0], [90,10,0], [0,100,0], [-100,0,0]
        let c = json!([{ "id": "a", "nom": "ma tasse", "vs": ["ZAAA"] }, { "id": "b", "nom": "ma clé", "vs": ["AGQA", "rien"] }]);
        let r = reconnaitre(&json!({ "v": "WgoA", "connus": c })); assert_eq!(r["net"], true); assert_eq!(r["l"][0]["nom"], "ma tasse"); assert_eq!(reconnaitre(&json!({ "v": "nAAA", "connus": c }))["net"], false); assert_eq!(reconnaitre(&json!({ "v": "", "connus": c }))["net"], false); assert_eq!(reconnaitre(&json!({ "v": "ZAAA" }))["l"], json!([]));
        assert_eq!(reconnaitre(&json!({ "v": "ZAAA", "connus": [{ "id": "a", "nom": "a", "vs": ["ZAAA"] }, { "id": "b", "nom": "b", "vs": ["ZAAA"] }] }))["net"], false, "deux objets pareils : il ne choisit pas");
    }
    #[test]
    fn chaque_nom_une_fois() { let mut v = std::collections::HashSet::new(); for n in NOMS { assert!(v.insert(n.0), "{}", n.0); assert_eq!(n.0, n.0.to_lowercase()); } }
}
