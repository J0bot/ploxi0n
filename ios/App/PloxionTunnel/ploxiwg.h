// ⌁ (0.99.105) ploxiwg : le tunnel WireGuard du xion (Rust, boringtun) vu du Swift de PloxionTunnel (l'en-tête de pont).
// Le retour : le nombre d'octets écrits dans dst (0 : rien) ; *op dit où ils vont ; < 0 : une erreur.
#ifndef PLOXIWG_H
#define PLOXIWG_H
#include <stdint.h>
#include <stddef.h>
#include <sys/types.h>

#define PXWG_OP_RIEN 0
#define PXWG_OP_RESEAU 1
#define PXWG_OP_TUNNEL4 4
#define PXWG_OP_TUNNEL6 6
#define PXWG_OP_ERREUR (-1)

typedef struct PxwgTunnel PxwgTunnel;

PxwgTunnel *pxwg_nouveau(const uint8_t *secret, const uint8_t *pair, uint16_t keepalive, uint32_t index);
void pxwg_liberer(PxwgTunnel *t);
ssize_t pxwg_ecrire(PxwgTunnel *t, const uint8_t *src, size_t n, uint8_t *dst, size_t cap, int32_t *op);
ssize_t pxwg_lire(PxwgTunnel *t, const uint8_t *src, size_t n, uint8_t *dst, size_t cap, int32_t *op);
ssize_t pxwg_tic(PxwgTunnel *t, uint8_t *dst, size_t cap, int32_t *op);
int64_t pxwg_depuis_poignee(PxwgTunnel *t);

#endif
