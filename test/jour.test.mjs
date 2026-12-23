// Contrôle de site/data/jour.json, à passer avant chaque mise en ligne.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lienSur } from '../site/regles.js';

const lire = (nom) => JSON.parse(readFileSync(new URL(`../site/data/${nom}`, import.meta.url), 'utf8'));
const jour = lire('jour.json');
const restos = [...lire('restos.json'), ...jour.restos];
const ids = new Set(restos.map((r) => r.id));

const date = (v) => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v))
  && new Date(v).toISOString().startsWith(v);
const heure = (v) => typeof v === 'string' && /T.*([+-]\d\d:\d\d|Z)$/.test(v) && Date.parse(v) <= Date.now() + 60000;
const texte = (v) => typeof v === 'string' && v.trim() !== '';

test('jour.json : structure et date de mise à jour', () => {
  assert.ok(heure(jour.maj), 'maj invalide ou dans le futur');
  assert.ok(Array.isArray(jour.offres) && jour.cartes && typeof jour.cartes === 'object');
  assert.equal(ids.size, restos.length, 'id de resto en double');
  assert.equal(new Set(jour.offres.map((o) => o.id)).size, jour.offres.length, 'id d’offre en double');
});

for (const o of jour.offres) {
  test(`offre ${o.id}`, () => {
    assert.ok(texte(o.id));
    for (const champ of ['titre', 'achete', 'obtient', 'conditions']) assert.ok(texte(o[champ]), champ);
    assert.ok(o.restoIds?.length > 0, 'aucun resto');
    for (const id of o.restoIds) assert.ok(ids.has(id), `resto inconnu : ${id}`);
    assert.ok(['toulouse', 'inconnue', 'ailleurs'].includes(o.zone), 'zone');
    assert.ok(lienSur(o.source?.url), 'lien source');
    assert.ok(o.fin === null || date(o.fin), 'fin');
    for (const champ of ['debut', 'datePost']) if (o[champ] != null) assert.ok(date(o[champ]), champ);
    if (o.jours != null) assert.ok(o.jours.length && o.jours.every((n) => Number.isInteger(n) && n >= 1 && n <= 7), 'jours');
    for (const champ of ['prixAvant', 'prixApres']) if (o[champ] != null) assert.ok(o[champ] >= 0 && Number.isFinite(o[champ]), champ);
    if (o.source.officielle) assert.ok(heure(o.verifieeLe), 'verifieeLe invalide ou dans le futur');
  });
}
