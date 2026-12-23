// Logique pure, sans affichage : testée par test/regles.test.mjs

export function distanceKm(a, b) {
  const rad = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lon - a.lon) * rad / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export function autour(restos, centre, rayon, type) {
  return restos
    .filter((r) => type === 'tout' || r.types.includes(type))
    .map((r) => ({ ...r, km: distanceKm(centre, r) }))
    .filter((r) => r.km <= rayon)
    .sort((a, b) => a.km - b.km);
}

export function lienSur(url) {
  try {
    return new URL(url).protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

const jourParis = (date) => date.toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
const dateValide = (j) => /^\d{4}-\d\d-\d\d$/.test(j ?? '') && !Number.isNaN(Date.parse(j));
const JOUR = 86400000;
// Jours de validité : 1 = lundi … 7 = dimanche.
const joursValides = (j) => Array.isArray(j) && j.length > 0 && j.every((n) => Number.isInteger(n) && n >= 1 && n <= 7);

// Premier jour, à partir d'aujourd'hui, où l'offre est valable.
function prochainJour(o, jour) {
  let j = dateValide(o.debut) && o.debut > jour ? o.debut : jour;
  if (joursValides(o.jours)) {
    while (!o.jours.includes(new Date(j).getUTCDay() || 7)) j = new Date(Date.parse(j) + JOUR).toISOString().slice(0, 10);
  }
  return j;
}

export function classer(o, maintenant) {
  const cachee = { statut: 'cachee' };
  const jour = jourParis(maintenant);
  if (!lienSur(o.source?.url) || o.zone === 'ailleurs') return cachee;
  const le = prochainJour(o, jour);
  if (dateValide(o.fin) && o.fin < le) return cachee;

  // 26 h : tient jusqu'à la mise à jour du lendemain matin.
  const age = maintenant - Date.parse(o.verifieeLe);
  const vueCeMatin = Boolean(o.source.officielle) && age >= 0 && age < 26 * 3600000;
  const finConnue = dateValide(o.fin) || vueCeMatin;
  if (!finConnue) {
    if (!dateValide(o.datePost)) return cachee;
    if (Date.parse(jour) - Date.parse(o.datePost) > 30 * JOUR) return cachee;
  }

  const doutes = [];
  if (!finConnue) doutes.push('date de fin inconnue');
  if (o.debut && !dateValide(o.debut)) doutes.push('date de début inconnue');
  if (o.jours != null && !joursValides(o.jours)) doutes.push('jours de validité inconnus');
  if (o.zone !== 'toulouse') doutes.push('pas sûr que ce soit valable à Toulouse');
  const raison = doutes.join(', ');
  if (le > jour) return { statut: 'a_venir', raison, le, dans: Math.round((Date.parse(le) - Date.parse(jour)) / JOUR) };
  return raison ? { statut: 'a_verifier', raison } : { statut: 'confirmee' };
}

// restosProches : résultat de autour(), donc déjà trié par distance.
export function offresAutour(offres, restosProches, maintenant) {
  const confirmees = [];
  const aVerifier = [];
  const aVenir = [];
  for (const o of offres) {
    const resto = restosProches.find((r) => o.restoIds.includes(r.id));
    if (!resto) continue;
    const { statut, ...details } = classer(o, maintenant);
    if (statut === 'confirmee') confirmees.push({ ...o, resto });
    if (statut === 'a_verifier') aVerifier.push({ ...o, resto, ...details });
    if (statut === 'a_venir') aVenir.push({ ...o, resto, ...details });
  }
  const parDistance = (a, b) => a.resto.km - b.resto.km;
  return {
    confirmees: confirmees.sort(parDistance),
    aVerifier: aVerifier.sort(parDistance),
    aVenir: aVenir.sort((a, b) => a.dans - b.dans || parDistance(a, b)),
  };
}

const simplifier = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[-'’]/g, ' ').trim();

export function chercherLieux(lieux, texte) {
  const q = simplifier(texte);
  return lieux
    .filter((l) => simplifier(l.nom).includes(q))
    .sort((a, b) => simplifier(b.nom).startsWith(q) - simplifier(a.nom).startsWith(q));
}

// Gabarit HTML : tout ce qui est inséré est échappé, sauf un autre gabarit html``.
class Html extends String {}
const CARACTERES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
function inserer(v) {
  if (v instanceof Html) return v;
  if (Array.isArray(v)) return v.map(inserer).join('');
  if (v == null || v === false) return '';
  return String(v).replace(/[&<>"']/g, (c) => CARACTERES[c]);
}
export const html = (morceaux, ...valeurs) => new Html(String.raw({ raw: morceaux }, ...valeurs.map(inserer)));
