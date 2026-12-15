//! ⌁ (0.99.106) ploxiwg pour Android : les mêmes fonctions que pxwg_* (lib.rs), appelées par JNI depuis la classe Java
//! ch.j0bot.ploxi0n.Ploxiwg (android/app/src/main/java/ch/j0bot/ploxi0n/Ploxiwg.java). Un seul cœur WireGuard pour l'iPhone et Android.
//! Les paquets passent en byte[] (lus et écrits sans copie, en section critique) ; l'op revient dans op[0] (OP_* de lib.rs).
//! Le Java tient un verrou autour de chaque appel sur un même tunnel (boringtun veut &mut).
use crate::{pxwg_depuis_poignee, pxwg_ecrire, pxwg_liberer, pxwg_lire, pxwg_nouveau, pxwg_publique, pxwg_tic, Tunnel};
use jni_sys::{jbyteArray, jclass, jint, jintArray, jlong, JNIEnv, JNI_ABORT};
use std::ptr;

unsafe fn longueur(env: *mut JNIEnv, a: jbyteArray) -> usize {
    if a.is_null() { 0 } else { ((**env).GetArrayLength.unwrap())(env, a).max(0) as usize }
}

/// les 32 octets d'une clé (null si la longueur n'est pas 32)
unsafe fn cle32(env: *mut JNIEnv, a: jbyteArray) -> Option<[u8; 32]> {
    if longueur(env, a) != 32 { return None; }
    let mut k = [0u8; 32];
    ((**env).GetByteArrayRegion.unwrap())(env, a, 0, 32, k.as_mut_ptr() as *mut i8);
    Some(k)
}

unsafe fn poser_op(env: *mut JNIEnv, op: jintArray, v: i32) {
    if !op.is_null() && ((**env).GetArrayLength.unwrap())(env, op) >= 1 {
        ((**env).SetIntArrayRegion.unwrap())(env, op, 0, 1, &v);
    }
}

/// un appel sur (src[0..n], dst) en section critique : f(tunnel, src, n, dst, cap, op) → longueur
unsafe fn avec_tampons(env: *mut JNIEnv, t: jlong, src: jbyteArray, n: jint, dst: jbyteArray, op: jintArray,
                       f: unsafe extern "C" fn(*mut Tunnel, *const u8, usize, *mut u8, usize, *mut i32) -> isize) -> jint {
    let t = t as *mut Tunnel;
    let cap = longueur(env, dst);
    let ls = longueur(env, src);
    let n = if src.is_null() || n <= 0 { 0 } else { (n as usize).min(ls) };
    if t.is_null() || cap == 0 { poser_op(env, op, crate::OP_ERREUR); return -1; }
    let mut o = 0i32;
    let get = (**env).GetPrimitiveArrayCritical.unwrap();
    let rel = (**env).ReleasePrimitiveArrayCritical.unwrap();
    let ps = if n > 0 { get(env, src, ptr::null_mut()) as *const u8 } else { ptr::null() };
    let pd = get(env, dst, ptr::null_mut()) as *mut u8;
    let r = if pd.is_null() || (n > 0 && ps.is_null()) { o = crate::OP_ERREUR; -1 } else { f(t, ps, n, pd, cap, &mut o) };
    if !pd.is_null() { rel(env, dst, pd as *mut _, 0); }
    if !ps.is_null() { rel(env, src, ps as *mut _, JNI_ABORT); }
    poser_op(env, op, o);
    r as jint
}

#[no_mangle]
pub unsafe extern "system" fn Java_ch_j0bot_ploxi0n_Ploxiwg_nouveau(env: *mut JNIEnv, _c: jclass, secret: jbyteArray, pair: jbyteArray, keepalive: jint, index: jint) -> jlong {
    match (cle32(env, secret), cle32(env, pair)) {
        (Some(s), Some(p)) => pxwg_nouveau(s.as_ptr(), p.as_ptr(), keepalive.clamp(0, u16::MAX as i32) as u16, index as u32) as jlong,
        _ => 0,
    }
}

#[no_mangle]
pub unsafe extern "system" fn Java_ch_j0bot_ploxi0n_Ploxiwg_liberer(_env: *mut JNIEnv, _c: jclass, t: jlong) {
    pxwg_liberer(t as *mut Tunnel);
}

#[no_mangle]
pub unsafe extern "system" fn Java_ch_j0bot_ploxi0n_Ploxiwg_ecrire(env: *mut JNIEnv, _c: jclass, t: jlong, src: jbyteArray, n: jint, dst: jbyteArray, op: jintArray) -> jint {
    avec_tampons(env, t, src, n, dst, op, pxwg_ecrire)
}

#[no_mangle]
pub unsafe extern "system" fn Java_ch_j0bot_ploxi0n_Ploxiwg_lire(env: *mut JNIEnv, _c: jclass, t: jlong, src: jbyteArray, n: jint, dst: jbyteArray, op: jintArray) -> jint {
    avec_tampons(env, t, src, n, dst, op, pxwg_lire)
}

#[no_mangle]
pub unsafe extern "system" fn Java_ch_j0bot_ploxi0n_Ploxiwg_tic(env: *mut JNIEnv, _c: jclass, t: jlong, dst: jbyteArray, op: jintArray) -> jint {
    unsafe extern "C" fn sans_src(t: *mut Tunnel, _s: *const u8, _n: usize, d: *mut u8, cap: usize, op: *mut i32) -> isize { pxwg_tic(t, d, cap, op) }
    avec_tampons(env, t, ptr::null_mut(), 0, dst, op, sans_src)
}

#[no_mangle]
pub unsafe extern "system" fn Java_ch_j0bot_ploxi0n_Ploxiwg_depuisPoignee(_env: *mut JNIEnv, _c: jclass, t: jlong) -> jlong {
    pxwg_depuis_poignee(t as *mut Tunnel)
}

/// la clé publique (32 octets) d'une clé privée (32 octets) ; null si la clé n'a pas 32 octets
#[no_mangle]
pub unsafe extern "system" fn Java_ch_j0bot_ploxi0n_Ploxiwg_publique(env: *mut JNIEnv, _c: jclass, secret: jbyteArray) -> jbyteArray {
    let Some(s) = cle32(env, secret) else { return ptr::null_mut() };
    let mut p = [0u8; 32];
    if pxwg_publique(s.as_ptr(), p.as_mut_ptr()) != 0 { return ptr::null_mut(); }
    let a = ((**env).NewByteArray.unwrap())(env, 32);
    if !a.is_null() { ((**env).SetByteArrayRegion.unwrap())(env, a, 0, 32, p.as_ptr() as *const i8); }
    a
}
