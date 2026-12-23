import test from 'node:test';
import assert from 'node:assert/strict';
import { distanceKm, autour, classer, offresAutour, chercherLieux, lienSur, html } from '../site/regles.js';

const midi = new Date('2026-12-22T12:00:00+01:00');
const offre = (plus) => ({
  id: 'o', restoIds: ['a'], zone: 'toulouse', fin: '2026-12-25', datePost: '2026-12-20',
  source: { url: 'https://www.tiktok.com/x' }, ...plus,
});
const statut = (plus, quand = midi) => classer(offre(plus), quand).statut;

test('distance Capitole - Balma : environ 4,5 km', () => {
  const d = distanceKm({ lat: 43.6045, lon: 1.444 }, { lat: 43.6103, lon: 1.4994 });
  assert.ok(d > 4 && d < 5, String(d));
});

test('autour : filtre par rayon et type, trie du plus proche au plus loin', () => {
  const c = { lat: 43.6, lon: 1.44 };
  const restos = [
    { id: 'loin', types: ['pizza'], lat: 43.9, lon: 1.44 },
    { id: 'b', types: ['pizza'], lat: 43.62, lon: 1.44 },
    { id: 'a', types: ['burger', 'pizza'], lat: 43.61, lon: 1.44 },
  ];
  assert.deepEqual(autour(restos, c, 10, 'tout').map((r) => r.id), ['a', 'b']);
  assert.deepEqual(autour(restos, c, 10, 'burger').map((r) => r.id), ['a']);
});

test('offre confirmée : à Toulouse et pas finie', () => assert.equal(statut({}), 'confirmee'));

test('le dernier jour compte en entier, à l’heure de Paris', () => {
  assert.equal(statut({ fin: '2026-12-22' }, new Date('2026-12-22T23:59:00+01:00')), 'confirmee');
  assert.equal(statut({ fin: '2026-12-22' }, new Date('2026-12-23T00:01:00+01:00')), 'cachee');
});

test('offre réservée à une autre ville : cachée', () => assert.equal(statut({ zone: 'ailleurs' }), 'cachee'));
test('ville incertaine : à vérifier', () => assert.equal(statut({ zone: 'inconnue' }), 'a_verifier'));
test('zone absente : à vérifier', () => assert.equal(statut({ zone: undefined }), 'a_verifier'));
test('pas encore commencée : à venir, avec le bon délai à l’heure de Paris', () => {
  const o = { debut: '2026-12-24' };
  assert.deepEqual(classer(offre(o), midi), { statut: 'a_venir', raison: '', le: '2026-12-24', dans: 2 });
  assert.equal(classer(offre(o), new Date('2026-12-23T00:01:00+01:00')).dans, 1);
  assert.equal(statut(o, new Date('2026-12-24T00:01:00+01:00')), 'confirmee');
  assert.equal(classer(offre({ ...o, zone: 'inconnue' }), midi).raison, 'pas sûr que ce soit valable à Toulouse');
  assert.equal(statut({ debut: '2026-12-30' }), 'cachee'); // finie avant de commencer
});

test('à venir : début et jour de la semaine combinés, jamais après la fin', () => {
  const lundi = { jours: [1], fin: '2027-01-31' };
  assert.equal(classer(offre(lundi), midi).le, '2026-12-28');
  assert.equal(classer(offre({ ...lundi, debut: '2026-12-29' }), midi).le, '2027-01-04');
  assert.equal(statut({ ...lundi, fin: '2026-12-27' }), 'cachee');
});
test('sans lien https : cachée', () => {
  assert.equal(statut({ source: { url: 'javascript:alert(1)' } }), 'cachee');
  assert.equal(statut({ source: undefined }), 'cachee');
});

test('offre du mardi : visible le mardi seulement, à l’heure de Paris', () => {
  const mardi = { jours: [2] };
  assert.equal(statut(mardi, new Date('2026-12-22T00:01:00+01:00')), 'confirmee');
  assert.equal(statut(mardi, new Date('2026-12-22T23:59:00+01:00')), 'confirmee');
  assert.equal(statut(mardi, new Date('2026-12-23T00:01:00+01:00')), 'cachee'); // finie le 25, avant le mardi suivant
  assert.equal(statut({ jours: [7], fin: '2026-12-31' }, new Date('2026-12-27T12:00:00+01:00')), 'confirmee');
  assert.equal(statut({ jours: ['mardi'] }), 'a_verifier');
  assert.equal(statut({ jours: 'mardi' }), 'a_verifier');
  assert.equal(statut({ jours: [] }), 'a_verifier');
});

test('sans date de fin : à vérifier 30 jours, puis cachée', () => {
  assert.equal(statut({ fin: null, datePost: '2026-11-22' }), 'a_verifier');
  assert.equal(statut({ fin: null, datePost: '2026-11-21' }), 'cachee');
  assert.equal(statut({ fin: null, datePost: null }), 'cachee');
});

test('date de fin invalide : jamais confirmée', () => {
  assert.equal(statut({ fin: 'dimanche' }), 'a_verifier');
  assert.equal(statut({ fin: '2026-13-45' }), 'a_verifier');
  assert.equal(statut({ debut: 'bientôt' }), 'a_verifier');
});

test('sans date de fin mais vue ce matin sur la page officielle : confirmée', () => {
  const vue = { fin: null, datePost: '2026-01-01', source: { url: 'https://x.fr', officielle: true } };
  assert.equal(statut({ ...vue, verifieeLe: '2026-12-22T06:30:00+01:00' }), 'confirmee');
  assert.equal(statut({ ...vue, verifieeLe: '2026-12-20T06:30:00+01:00' }), 'cachee');
  assert.equal(statut({ ...vue, verifieeLe: '2027-12-20T06:30:00+01:00' }), 'cachee');
});

test('offresAutour : une offre de chaîne prend son resto le plus proche', () => {
  const proches = [{ id: 'a', km: 1 }, { id: 'b', km: 3 }];
  const r = offresAutour([offre({ id: '1', restoIds: ['b'] }), offre({ id: '2', restoIds: ['b', 'a'] }),
    offre({ id: '3', restoIds: ['z'] }), offre({ id: '4', zone: 'inconnue' }),
    offre({ id: '5', debut: '2026-12-25' }), offre({ id: '6', debut: '2026-12-23', restoIds: ['b'] })], proches, midi);
  assert.deepEqual(r.confirmees.map((x) => [x.id, x.resto.id]), [['2', 'a'], ['1', 'b']]);
  assert.deepEqual(r.aVerifier.map((x) => x.id), ['4']);
  assert.deepEqual(r.aVenir.map((x) => x.id), ['6', '5']); // la plus proche dans le temps d'abord
});

test('recherche de lieu : sans accents, tirets ni majuscules, début du nom d’abord', () => {
  const lieux = ['Le Balma', 'Balma', 'Portet-sur-Garonne', 'Labège'].map((nom) => ({ nom }));
  assert.deepEqual(chercherLieux(lieux, 'balma').map((l) => l.nom), ['Balma', 'Le Balma']);
  assert.equal(chercherLieux(lieux, 'portet sur')[0].nom, 'Portet-sur-Garonne');
  assert.equal(chercherLieux(lieux, 'LABEGE')[0].nom, 'Labège');
});

test('html échappe les textes, lienSur ne laisse passer que https', () => {
  assert.equal(String(html`<p>${'<img onerror="x">'}</p>`), '<p>&lt;img onerror=&quot;x&quot;&gt;</p>');
  assert.equal(String(html`<ul>${['a&b', 'c'].map((x) => html`<li>${x}</li>`)}</ul>`), '<ul><li>a&amp;b</li><li>c</li></ul>');
  assert.equal(String(html`${null}${undefined}${false}${0}`), '0');
  assert.equal(lienSur('http://a.fr'), null);
  assert.equal(lienSur('https://a.fr/b'), 'https://a.fr/b');
});
