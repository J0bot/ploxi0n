// (23.12) l'app se construit : un nom déclaré deux fois dans src/main.js a été poussé, parce qu'aucun test n'ouvrait main.js et qu'un essai tournait sur l'ancien « dist ». Les deux éditions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { Script } from 'node:vm';
import { fileURLToPath } from 'node:url';
const RACINE = fileURLToPath(new URL('../', import.meta.url));   // sous Windows, pathname donnait « /Y:/… »
const construire = (magasin) => new Promise((ok) => execFile(process.execPath, ['--input-type=module', '-e', "import { build } from 'vite'; await build({ logLevel: 'silent', build: { write: false } });"], { cwd: RACINE, env: { ...process.env, PLOXI0N_MAGASIN: magasin ? '1' : '' }, maxBuffer: 1e8 }, (e, o, err) => ok(e ? String(err || e.message).replace(/\x1b\[[0-9;]*m/g, '').slice(0, 800) : '')));
const dedans = () => { try { return readdirSync(RACINE + 'dist/ploxions').sort(); } catch (e) { return null; } };
test('l\'app se construit, la complète et celle du magasin ; et le dossier déjà construit n\'y perd rien', async () => { const avant = dedans(); assert.deepEqual(await Promise.all([construire(false), construire(true)]), ['', '']); assert.deepEqual(dedans(), avant); });
test('les ploxions embarqués se lisent', () => { const l = readdirSync(RACINE + 'public/ploxions', { recursive: true }).filter((f) => /\.js$/.test(f)); assert.ok(l.length > 5); for (const f of l) assert.doesNotThrow(() => new Script(readFileSync(RACINE + 'public/ploxions/' + f, 'utf8'), { filename: f }), f); });
