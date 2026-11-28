// △ (0.99.78) les koins d'un ploxion du labo lus dans son describe() (src/app/koins-describe.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { actionsDescribe, lancerAction } from '../src/app/koins-describe.js';

test('△ describe() → les actions (récursif, triées par p, 8 au plus), un describe cassé ne casse rien', () => {
  const A = { describe: () => ({ items: [
    { label: 'stat', kind: 'stat', value: 3 },
    { label: 'suivant', icon: '⇥', p: 2, act: { port: 'ploxion.musique.suivant' } },
    { label: 'groupe', items: [{ label: 'jouer', icon: '▶', p: 1, act: { port: 'jouer', payload: { a: 1 } } }] },
  ] }) };
  assert.deepEqual(actionsDescribe(A).map(a => a.nom), ['jouer', 'suivant']);
  assert.deepEqual(actionsDescribe({ describe: () => { throw new Error('x'); } }), []);
  assert.deepEqual(actionsDescribe(null), []);
});

test('△ lancer : « ploxion.<id>.<cmd> » ou une commande du ploxion, par jOSPorts', () => {
  const emis = []; const W = { jOSPorts: { emit: (...a) => emis.push(a) } };
  assert.equal(lancerAction('musique', { port: 'ploxion.musique.suivant', payload: {} }, W), true);
  assert.equal(lancerAction('musique', { port: 'jouer', payload: { a: 1 } }, W), true);
  assert.deepEqual(emis, [['musique', 'suivant', {}], ['musique', 'jouer', { a: 1 }]]);
  assert.equal(lancerAction('x', { port: 'y' }, {}), false, 'sans jOSPorts : rien');
});
