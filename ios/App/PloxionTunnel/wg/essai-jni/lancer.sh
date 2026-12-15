#!/usr/bin/env bash
# ⌁ (0.99.106) l'essai JNI de ploxiwg sur Linux : le cœur Rust en .so pour la machine, la classe Java de l'app, EssaiJni.
set -euo pipefail
ici="$(cd "$(dirname "$0")" && pwd)"
wg="$ici/.."
racine="$(cd "$wg/../../../.." && pwd)"
cargo rustc --release --lib --crate-type cdylib --manifest-path "$wg/Cargo.toml"
sortie="$(mktemp -d)"
javac -encoding UTF-8 -d "$sortie" "$racine/android/app/src/main/java/ch/j0bot/ploxi0n/Ploxiwg.java" "$ici/EssaiJni.java"
java -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 -Djava.library.path="$wg/target/release" -cp "$sortie" EssaiJni
rm -rf "$sortie"
