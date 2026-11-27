// ◍ (0.99.73) les contacts de toutes les plateformes (src/bions/contacts.js) — identifiants neutres seulement (xerion-1, xerion-2)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normTel, lireVcard, lireTelegram, lireInstagram, lireFichier, depuisIos, fusionner, ecrire } from '../src/bions/contacts.js';

const VCF = `BEGIN:VCARD\r\nVERSION:3.0\r\nN:Un;Xerion;;;\r\nFN:Xerion Un\r\nTEL;type=CELL:079 123 45 67\r\nEMAIL;type=INTERNET:Xerion1@Exemple.ch\r\nitem1.X-SOCIALPROFILE;type=instagram:x-apple:xerion_1\r\nNOTE:une note qui conti\r\n nue\r\nEND:VCARD\r\nBEGIN:VCARD\r\nVERSION:3.0\r\nN:Deux;Xerion;;;\r\nTEL:+41 78 000 00 02\r\nEND:VCARD\r\n`;

test('◍ les numéros se comparent', () => {
  assert.equal(normTel('079 123 45 67'), '+41791234567'); assert.equal(normTel('0041 79 123 45 67'), '+41791234567'); assert.equal(normTel('+33 6 12 34 56 78'), '+33612345678');
});

test('◍ une vCard : nom, numéros, e-mails, profils sociaux, lignes repliées', () => {
  const l = lireVcard(VCF);
  assert.equal(l.length, 2);
  assert.deepEqual([l[0].nom, l[0].tel, l[0].mail, l[0].social.instagram, l[0].note], ['Xerion Un', ['+41791234567'], ['xerion1@exemple.ch'], 'xerion_1', 'une note qui continue']);
  assert.equal(l[1].nom, 'Xerion Deux', 'sans FN : le N'); assert.deepEqual(l[1].sources, ['vcard']);
});

test('◍ Telegram, Instagram, iOS, et la reconnaissance du fichier', () => {
  const tg = { contacts: { list: [{ first_name: 'Xerion', last_name: 'Un', phone_number: '+41791234567' }] } };
  assert.equal(lireTelegram(tg)[0].tel[0], '+41791234567');
  const ig = [{ string_list_data: [{ value: 'xerion_1', href: 'https://instagram.com/xerion_1' }] }];
  assert.equal(lireInstagram(ig)[0].social.instagram, 'xerion_1');
  assert.equal(lireFichier('result.json', JSON.stringify(tg)).length, 1); assert.equal(lireFichier('c.vcf', VCF).length, 2); assert.deepEqual(lireFichier('x.json', '{}'), []);
  assert.equal(depuisIos({ prenom: 'Xerion', famille: 'Deux', tels: ['078 000 00 02'] }).tel[0], '+41780000002');
});

test('◍ la fusion : même numéro, même e-mail ou même pseudo → une fiche, ses sources gardées', () => {
  const f = fusionner(lireVcard(VCF), lireTelegram({ contacts: { list: [{ first_name: 'X1', phone_number: '0791234567' }] } }), lireInstagram([{ string_list_data: [{ value: 'xerion_1' }] }]), [depuisIos({ nom: 'Xerion Deux', tels: ['+41780000002'], mails: ['x2@exemple.ch'] })]);
  assert.equal(f.length, 2);
  assert.deepEqual(f[0].sources, ['vcard', 'telegram', 'instagram']); assert.equal(f[0].nom, 'Xerion Un', 'le nom le plus complet reste');
  assert.deepEqual(f[1].sources, ['vcard', 'ios']); assert.deepEqual(f[1].mail, ['x2@exemple.ch']);
});

test('◍ écrire : Proche s\'il est autour, le xerboxion s\'il est lié, puis les apps', () => {
  const [f] = fusionner(lireVcard(VCF)); f.lien = { proche: 'cle-xerion-1', xerion: 'RS-3' };
  const l = ecrire(f, { autour: ['cle-xerion-1'] });
  assert.deepEqual(l.slice(0, 4).map(x => x.via), ['proche', 'xerboxion', 'sms', 'whatsapp']);
  assert.equal(l.find(x => x.via === 'whatsapp').url, 'https://wa.me/41791234567');
  assert.equal(l.find(x => x.via === 'mail').url, 'mailto:xerion1@exemple.ch');
  assert.equal(ecrire(f).find(x => x.via === 'proche'), undefined, 'pas autour : pas de Proche');
});

test('◍ le ploxion : importer l\'iPhone, chercher, ouvrir une fiche, écrire, lier', async () => {
  const { JSDOM } = await import('jsdom'); const { creerContacts } = await import('../src/lot/contacts.js');
  const W = new JSDOM('<!doctype html><body><div id="h"></div></body>').window, store = new Map(), liens = [];
  const boxion = { get: async (c, k) => store.get(c + '/' + k) ?? null, put: async (c, k, v) => { store.set(c + '/' + k, v); } };
  const plugin = { lister: async () => ({ contacts: [{ prenom: 'Xerion', famille: 'Un', tels: ['079 123 45 67'], mails: [], social: {} }, { prenom: 'Xerion', famille: 'Deux', tels: [], mails: ['x2@exemple.ch'], social: {} }] }) };
  const C = creerContacts({ W, boxion, plugin, ouvrirLien: (u) => liens.push(u) });
  const h = W.document.getElementById('h'); C.mount(h); await C.pret;
  const r = await C.importerIphone(); assert.deepEqual(r, { lus: 2, nouvelles: 2, total: 2 });
  assert.equal(store.get('contacts/fiches').length, 2, 'gardé dans boxion_local');
  assert.equal((await C.importerIphone()).nouvelles, 0, 'réimporter ne duplique rien');
  h.querySelector('[data-ct-q]').value = 'deux'; h.querySelector('[data-ct-q]').dispatchEvent(new W.Event('input', { bubbles: true }));
  assert.equal(h.querySelectorAll('[data-ct-i]').length, 1);
  h.querySelector('[data-ct-i]').click(); assert.match(h.querySelector('.px-ct-nom').textContent, /Xerion Deux/);
  h.querySelector('[data-ct-ecrire]').click(); assert.deepEqual(liens, ['mailto:x2@exemple.ch']);
  const x = h.querySelector('[data-ct-lien="xerion"]'); x.value = 'RS-3'; x.dispatchEvent(new W.Event('change', { bubbles: true }));
  assert.equal(C.liees(), 1);
});
