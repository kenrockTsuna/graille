// Met à jour site/data/restos.json et lieux.json depuis des données publiques : node outils/restos.mjs
import { writeFileSync } from 'node:fs';
import { distanceKm } from '../site/regles.js';

const TOULOUSE = { lat: 43.6045, lon: 1.444 };
const OSM = 'https://public.opendatasoft.com/api/explore/v2.1/catalog/datasets';
const cercle = (km) => encodeURIComponent(`within_distance(meta_geo_point, geom'POINT(${TOULOUSE.lon} ${TOULOUSE.lat})', ${km}km)`);

async function lire(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(50000) });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}
const point = ({ lat, lon }) => ({ lat: +lat.toFixed(5), lon: +lon.toFixed(5) });

const TYPES = {
  burger: /burger|mc ?donald|\bquick\b|five guys/i,
  kebab: /k[eé]bab|d[oö]ner|turkish/i,
  tacos: /tacos/i,
  pizza: /pizz|domino/i,
  crousty: /croust|crispy|chicken|poulet|\bkfc\b/i,
};

function resto(e) {
  if (!e.name || !/^(fast_food|restaurant)$/.test(e.type)) return null;
  let types = Object.keys(TYPES).filter((k) => TYPES[k].test([e.name, ...(e.cuisine ?? [])].join(' ')));
  if (!types.length) {
    if (e.type !== 'fast_food') return null;
    types = ['autres'];
  }
  return {
    id: e.meta_osm_type[0] + e.meta_osm_id, nom: e.name, types, ...point(e.meta_geo_point),
    adresse: e.meta_name_com ?? undefined, horaires: e.opening_hours ?? undefined,
    tel: e.phone ?? undefined, site: e.website ?? undefined,
  };
}

const [manger, cines, communes, quartiers, bowlings] = await Promise.all([
  lire(`${OSM}/osm-france-food-service/exports/json?where=${cercle(35)}`),
  lire(`${OSM}/osm-france-cinema/exports/json?where=${cercle(20)}`),
  lire('https://geo.api.gouv.fr/departements/31/communes?fields=nom,centre'),
  lire('https://data.toulouse-metropole.fr/api/explore/v2.1/catalog/datasets/recensement-population-2019-grands-quartiers-population/exports/json'),
  lire('https://photon.komoot.io/api/?q=bowling&limit=30&osm_tag=leisure:bowling_alley&bbox=1.19,43.42,1.70,43.79'),
]);

const restos = manger.map(resto).filter(Boolean);
if (restos.length < 500) throw new Error(`Seulement ${restos.length} restos reçus, les anciens fichiers sont gardés.`);

const depuisGeoJson = ({ coordinates: [lon, lat] }) => point({ lat, lon });
const lieux = [
  ...communes.map((c) => ({ nom: c.nom, genre: 'Ville', ...depuisGeoJson(c.centre) })),
  ...quartiers.map((q) => ({ nom: q.lib_grd_quart, genre: 'Quartier', ...point(q.geo_point_2d) })),
  ...cines.filter((c) => c.name).map((c) => ({ nom: c.name, genre: 'Cinéma', ...point(c.meta_geo_point) })),
  ...bowlings.features.filter((b) => b.properties.name).map((b) => ({ nom: b.properties.name, genre: 'Bowling', ...depuisGeoJson(b.geometry) })),
].filter((l) => distanceKm(l, TOULOUSE) <= 20).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));

const dossier = new URL('../site/data/', import.meta.url);
writeFileSync(new URL('restos.json', dossier), JSON.stringify(restos));
writeFileSync(new URL('lieux.json', dossier), JSON.stringify(lieux));
console.log(`${restos.length} restos, ${lieux.length} lieux`);
