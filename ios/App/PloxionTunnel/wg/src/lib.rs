//! ⌁ ploxiwg : le tunnel WireGuard du xion pour l'iPhone et Android (boringtun, Cloudflare). Une poignée de fonctions C, rien que des
//! entiers et des pointeurs (le Swift de PloxionTunnel les appelle par ploxiwg.h ; Android, par JNI : jni.rs) :
//!   pxwg_nouveau(secret[32], pair[32], keepalive, index) → un tunnel (null : clés invalides)
//!   pxwg_ecrire(t, paquet du téléphone) → à envoyer au hub (le paquet chiffré)
//!   pxwg_lire(t, datagramme du hub) → un paquet pour le téléphone, ou une réponse pour le hub (la poignée de main)
//!   pxwg_tic(t) → toutes les ~250 ms : les poignées de main, le keepalive
//! Le retour : le nombre d'octets écrits dans dst (0 : rien), *op dit où ils vont (OP_*) ; < 0 : une erreur (OP_ERREUR).
use boringtun::noise::{Tunn, TunnResult};
use boringtun::x25519::{PublicKey, StaticSecret};
use std::slice;

// ⌁ (0.99.106) Android : les mêmes fonctions par JNI (jni.rs) ; pas dans la bibliothèque de l'iPhone
#[cfg(not(target_os = "ios"))]
mod jni;

pub const OP_RIEN: i32 = 0;
pub const OP_RESEAU: i32 = 1; // vers le hub (UDP)
pub const OP_TUNNEL4: i32 = 4; // vers le téléphone, IPv4
pub const OP_TUNNEL6: i32 = 6; // vers le téléphone, IPv6
pub const OP_ERREUR: i32 = -1;

pub struct Tunnel {
    t: Tunn,
}

fn rendre(r: TunnResult, op: &mut i32) -> isize {
    match r {
        TunnResult::Done => { *op = OP_RIEN; 0 }
        TunnResult::Err(_) => { *op = OP_ERREUR; -1 }
        TunnResult::WriteToNetwork(b) => { *op = OP_RESEAU; b.len() as isize }
        TunnResult::WriteToTunnelV4(b, _) => { *op = OP_TUNNEL4; b.len() as isize }
        TunnResult::WriteToTunnelV6(b, _) => { *op = OP_TUNNEL6; b.len() as isize }
    }
}

/// un tunnel vers le hub ; secret : notre clé privée (32 octets), pair : la clé publique du hub (32 octets) ; keepalive en secondes (0 : aucun)
#[no_mangle]
pub unsafe extern "C" fn pxwg_nouveau(secret: *const u8, pair: *const u8, keepalive: u16, index: u32) -> *mut Tunnel {
    if secret.is_null() || pair.is_null() { return std::ptr::null_mut(); }
    let mut s = [0u8; 32];
    s.copy_from_slice(slice::from_raw_parts(secret, 32));
    let mut p = [0u8; 32];
    p.copy_from_slice(slice::from_raw_parts(pair, 32));
    let t = Tunn::new(StaticSecret::from(s), PublicKey::from(p), None, if keepalive == 0 { None } else { Some(keepalive) }, index, None);
    Box::into_raw(Box::new(Tunnel { t }))
}

#[no_mangle]
pub unsafe extern "C" fn pxwg_liberer(t: *mut Tunnel) {
    if !t.is_null() { drop(Box::from_raw(t)); }
}

/// un paquet IP du téléphone → le datagramme chiffré pour le hub (op = OP_RESEAU), ou rien (la poignée de main d'abord : le paquet attend)
#[no_mangle]
pub unsafe extern "C" fn pxwg_ecrire(t: *mut Tunnel, src: *const u8, n: usize, dst: *mut u8, cap: usize, op: *mut i32) -> isize {
    if t.is_null() || dst.is_null() || op.is_null() { return -1; }
    let s = if src.is_null() || n == 0 { &[][..] } else { slice::from_raw_parts(src, n) };
    let d = slice::from_raw_parts_mut(dst, cap);
    rendre((*t).t.encapsulate(s, d), &mut *op)
}

/// un datagramme du hub → un paquet pour le téléphone (OP_TUNNEL4/6), ou une réponse pour le hub (OP_RESEAU : la rappeler avec n = 0
/// tant qu'elle rend OP_RESEAU, pour vider les paquets en attente)
#[no_mangle]
pub unsafe extern "C" fn pxwg_lire(t: *mut Tunnel, src: *const u8, n: usize, dst: *mut u8, cap: usize, op: *mut i32) -> isize {
    if t.is_null() || dst.is_null() || op.is_null() { return -1; }
    let s = if src.is_null() || n == 0 { &[][..] } else { slice::from_raw_parts(src, n) };
    let d = slice::from_raw_parts_mut(dst, cap);
    rendre((*t).t.decapsulate(None, s, d), &mut *op)
}

/// les minuteries de WireGuard (poignée de main, keepalive) : à appeler toutes les ~250 ms
#[no_mangle]
pub unsafe extern "C" fn pxwg_tic(t: *mut Tunnel, dst: *mut u8, cap: usize, op: *mut i32) -> isize {
    if t.is_null() || dst.is_null() || op.is_null() { return -1; }
    let d = slice::from_raw_parts_mut(dst, cap);
    rendre((*t).t.update_timers(d), &mut *op)
}

/// la clé publique d'une clé privée (32 octets chacune) ; 0 : fait, -1 : un pointeur nul (Android s'en sert : pas de X25519 sûr avant l'API 33)
#[no_mangle]
pub unsafe extern "C" fn pxwg_publique(secret: *const u8, publique: *mut u8) -> i32 {
    if secret.is_null() || publique.is_null() { return -1; }
    let mut s = [0u8; 32];
    s.copy_from_slice(slice::from_raw_parts(secret, 32));
    let p = PublicKey::from(&StaticSecret::from(s));
    slice::from_raw_parts_mut(publique, 32).copy_from_slice(p.as_bytes());
    0
}

/// les secondes depuis la dernière poignée de main réussie (-1 : jamais)
#[no_mangle]
pub unsafe extern "C" fn pxwg_depuis_poignee(t: *mut Tunnel) -> i64 {
    if t.is_null() { return -1; }
    match (*t).t.time_since_last_handshake() { Some(d) => d.as_secs() as i64, None => -1 }
}

#[cfg(test)]
mod tests {
    use super::*;
    use boringtun::x25519::{PublicKey, StaticSecret};

    fn cle(n: u8) -> ([u8; 32], [u8; 32]) {
        let s = StaticSecret::from([n; 32]);
        let p = PublicKey::from(&s);
        (s.to_bytes(), p.to_bytes())
    }
    /// un paquet IPv4 minimal (20 octets d'en-tête + charge), de 10.77.5.9 vers 10.77.0.1
    fn paquet() -> Vec<u8> {
        let mut p = vec![0x45, 0, 0, 28, 0, 0, 0, 0, 64, 17, 0, 0, 10, 77, 5, 9, 10, 77, 0, 1];
        p.extend_from_slice(&[1, 2, 3, 4, 5, 6, 7, 8]);
        p
    }

    #[test]
    fn poignee_de_main_puis_un_paquet_aller_retour() {
        let (s_tel, p_tel) = cle(7);
        let (s_hub, p_hub) = cle(9);
        unsafe {
            let tel = pxwg_nouveau(s_tel.as_ptr(), p_hub.as_ptr(), 25, 1);
            let hub = pxwg_nouveau(s_hub.as_ptr(), p_tel.as_ptr(), 0, 2);
            assert!(!tel.is_null() && !hub.is_null());
            let mut a = vec![0u8; 2048];
            let mut b = vec![0u8; 2048];
            let mut op = 0i32;
            // le téléphone veut envoyer : d'abord l'initiation de la poignée de main
            let p = paquet();
            let n = pxwg_ecrire(tel, p.as_ptr(), p.len(), a.as_mut_ptr(), a.len(), &mut op);
            assert_eq!(op, OP_RESEAU, "l'initiation part vers le hub");
            assert!(n > 0);
            // le hub la lit et répond
            let n2 = pxwg_lire(hub, a.as_ptr(), n as usize, b.as_mut_ptr(), b.len(), &mut op);
            assert_eq!(op, OP_RESEAU, "la réponse repart vers le téléphone");
            // le téléphone lit la réponse : la session est établie ; il vide sa file (le paquet en attente part chiffré)
            let mut envoyes = vec![];
            let mut m = pxwg_lire(tel, b.as_ptr(), n2 as usize, a.as_mut_ptr(), a.len(), &mut op);
            while op == OP_RESEAU {
                envoyes.push(a[..m as usize].to_vec());
                m = pxwg_lire(tel, std::ptr::null(), 0, a.as_mut_ptr(), a.len(), &mut op);
            }
            assert!(pxwg_depuis_poignee(tel) >= 0, "la poignée de main a eu lieu");
            // un paquet après la poignée de main : chiffré tout de suite
            let n3 = pxwg_ecrire(tel, p.as_ptr(), p.len(), a.as_mut_ptr(), a.len(), &mut op);
            assert_eq!(op, OP_RESEAU);
            envoyes.push(a[..n3 as usize].to_vec());
            // le hub déchiffre : le paquet IPv4 d'origine, intact
            let mut recus = vec![];
            for d in envoyes {
                let k = pxwg_lire(hub, d.as_ptr(), d.len(), b.as_mut_ptr(), b.len(), &mut op);
                if op == OP_TUNNEL4 { recus.push(b[..k as usize].to_vec()); }
            }
            assert!(!recus.is_empty(), "au moins un paquet arrive");
            assert!(recus.iter().all(|r| r == &p), "le paquet, intact");
            // le tic : rien d'urgent juste après
            let _ = pxwg_tic(tel, a.as_mut_ptr(), a.len(), &mut op);
            assert!(op == OP_RIEN || op == OP_RESEAU);
            // la clé publique, comme celle de x25519 (et celle que le hub connaît)
            let mut pub_tel = [0u8; 32];
            assert_eq!(pxwg_publique(s_tel.as_ptr(), pub_tel.as_mut_ptr()), 0);
            assert_eq!(pub_tel, p_tel);
            assert_eq!(pxwg_publique(std::ptr::null(), pub_tel.as_mut_ptr()), -1);
            // une clé nulle : pas de tunnel
            assert!(pxwg_nouveau(std::ptr::null(), p_hub.as_ptr(), 0, 3).is_null());
            pxwg_liberer(tel);
            pxwg_liberer(hub);
        }
    }
}
