import { autour, offresAutour, classer, chercherLieux, distanceKm, lienSur, html } from './regles.js';

const $ = (id) => document.getElementById(id);
const TOULOUSE = { nom: 'Toulouse', lat: 43.6045, lon: 1.444 };
const TYPES = { tout: 'Tout', burger: 'Burger', kebab: 'Kebab', tacos: 'Tacos', pizza: 'Pizza', crousty: 'Crousty', autres: 'Autres' };
const VIGNETTES = { tout: 'autres-1', burger: 'burger-1', kebab: 'kebab-1', tacos: 'tacos-3', pizza: 'pizza-3', crousty: 'crousty-1', autres: 'autres-3' };
const ONGLETS = ['offres', 'avenir', 'averifier', 'restos'];

// --- État, retenu sur le téléphone ---
const etat = { lieu: TOULOUSE, gps: true, rayon: 10, type: 'tout' };
try {
  Object.assign(etat, JSON.parse(localStorage.getItem('graille')));
} catch { /* stockage indisponible ou abîmé : valeurs par défaut */ }

function changer(plus) {
  Object.assign(etat, plus);
  try {
    localStorage.setItem('graille', JSON.stringify(etat));
  } catch { /* l'appli marche aussi sans mémoire */ }
  afficher();
}

// --- Données ---
let donnees = null;
let chargeLe = 0;
let echec = false;
let messageGps = '';

async function lire(nom) {
  const r = await fetch(`data/${nom}.json`, { cache: 'no-cache' }); // jamais une vieille copie du navigateur
  if (!r.ok) throw new Error(`${nom} : ${r.status}`);
  return r.json();
}

async function charger() {
  try {
    const [restos, lieux, jour] = await Promise.all([lire('restos'), lire('lieux'), lire('jour')]);
    donnees = { ...jour, lieux, restos: [...jour.restos, ...restos] };
    chargeLe = Date.now();
    echec = false;
  } catch (e) {
    console.error(e);
    echec = !donnees; // des données déjà affichées valent mieux qu'un écran d'erreur
  }
  afficher();
  ouvrirFiche();
}

// --- Petits formats ---
const euros = (n) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(n) ? 0 : 2 });
const distance = (km) => (km < 1 ? `${Math.max(50, Math.round(km * 20) * 50)} m` : `${km.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} km`);
const date = (d) => new Date(d).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'long', ...(new Date(d).getFullYear() > new Date().getFullYear() + 1 && { year: 'numeric' }) });
const dateHeure = (d) => new Date(d).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const JOURS = { Mo: 'lun', Tu: 'mar', We: 'mer', Th: 'jeu', Fr: 'ven', Sa: 'sam', Su: 'dim', PH: 'fériés', off: 'fermé', closed: 'fermé' };
const horaires = (h) => h.replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH|off|closed)\b/g, (j) => JOURS[j]).replace(/;\s*/g, ' · ');
const genres = (r) => r.types.map((t) => TYPES[t]).join(', ');

// Photos d'illustration : distribuées à tour de rôle, pour que deux voisins n'aient pas la même.
const numeros = new Map();
function illus(r, dossier = 'photos', cle = r.id) {
  if (!numeros.has(cle)) numeros.set(cle, numeros.size % 6 + 1);
  const type = r.types.includes(etat.type) ? etat.type : r.types[0];
  return `${dossier}/${type}-${numeros.get(cle)}.webp`;
}
const mini = (r) => illus(r, 'photos/mini');
const SEMAINE = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const quand = (o) => [
  o.le && `${o.dans === 1 ? 'Demain' : `Dans ${o.dans} jours`}, ${date(o.le)}`,
  !o.raison && o.jours && `Le ${o.jours.map((n) => SEMAINE[n - 1]).join(', ')} seulement`,
  o.raison ? (o.datePost ? `Posté le ${date(o.datePost)}` : 'Date du post inconnue')
    : o.fin ? `Jusqu’au ${date(o.fin)}` : !o.le && `Vérifiée le ${date(o.verifieeLe)}`,
].filter(Boolean).join(' · ');

const photo = (o, r) => html`<img src="${lienSur(o.photo) ?? illus(r, 'photos', o.id)}" data-secours="${illus(r, 'photos', o.id)}" alt="" loading="lazy">`;
const mention = (o) => !lienSur(o.photo) && html`<span class="mention">Photo d’illustration</span>`;
const promo = (o) => {
  const texte = o.accroche ?? (o.prixAvant > o.prixApres && `-${Math.round((1 - o.prixApres / o.prixAvant) * 100)} %`);
  return texte && html`<span class="promo">${texte}</span>`;
};
const prix = (o) => o.prixApres != null && html`<span class="prix">${euros(o.prixApres)}${o.prixAvant != null && html`<s>${euros(o.prixAvant)}</s>`}</span>`;

// Une photo distante peut disparaître : on retombe sur l'illustration.
document.addEventListener('error', ({ target: i }) => {
  if (i.dataset?.secours && !i.src.endsWith(i.dataset.secours)) i.src = i.dataset.secours;
}, true);

// --- Listes ---
const carteOffre = (o) => html`
  <button type="button" class="offre" data-ouvrir="offre/${o.id}">
    <span class="photo">${photo(o, o.resto)}${promo(o)}</span>
    <span class="texte">
      <strong>${o.titre}</strong>${prix(o)}
      <span class="infos">${o.resto.nom} · ${distance(o.resto.km)}</span>
      <span class="infos">${quand(o)}</span>
      ${o.raison && html`<span class="doute">À vérifier : ${o.raison}</span>`}
    </span>
  </button>`;

// Dans la fiche du resto, la photo est déjà en haut : une ligne suffit.
const ligneOffre = (o) => html`
  <button type="button" class="rang promo-rang" data-ouvrir="offre/${o.id}">
    <span><strong>${o.titre}</strong><small>${[(o.le || !o.raison) && quand(o), o.raison && `À vérifier : ${o.raison}`].filter(Boolean).join(' · ')}</small></span>${prix(o)}${fleche}
  </button>`;

const carteResto = (r, nb) => html`
  <button type="button" class="resto" data-ouvrir="resto/${r.id}">
    <img src="${mini(r)}" alt="" loading="lazy">
    <span><strong>${r.nom}</strong><small>${genres(r)} · ${distance(r.km)}</small>${/\d/.test(r.adresse) && html`<small>${r.adresse}</small>`}${nb > 0 && html`<small class="avec">${nb} offre${nb > 1 && 's'} en ce moment</small>`}</span>
  </button>`;

const vide = (titre, texte) => html`<div class="vide"><h2>${titre}</h2><p>${texte}</p><button type="button" class="principal" data-lieu>Changer de lieu ou de distance</button></div>`;

const onglet = () => (ONGLETS.includes(location.hash.slice(1)) ? location.hash.slice(1) : ongletActif);
let ongletActif = 'offres';

function afficher() {
  ongletActif = onglet();
  $('lieu-nom').firstElementChild.textContent = etat.lieu.nom;
  $('lieu-rayon').textContent = `${etat.rayon} km`;
  for (const b of $('types').children) b.setAttribute('aria-pressed', b.dataset.type === etat.type);
  for (const b of $('onglets').children) {
    if (b.dataset.onglet === ongletActif) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }

  if (!donnees) {
    $('liste').innerHTML = echec
      ? html`<div class="vide"><h2>Impossible de charger les offres</h2><p>Vérifie ta connexion, puis réessaie.</p><button type="button" class="principal" data-recharger>Réessayer</button></div>`
      : html`<div class="charge"></div><div class="charge"></div>`;
    return;
  }

  const age = Date.now() - Date.parse(donnees.maj);
  const perimees = age > 36 * 3600000 && `Offres pas mises à jour depuis ${dateHeure(donnees.maj)}. Vérifie la source avant d’y aller.`;
  const alerte = [perimees, messageGps].filter(Boolean).join('\n');
  if ($('alerte').textContent !== alerte) $('alerte').textContent = alerte;
  $('alerte').hidden = !alerte;

  const restos = autour(donnees.restos, etat.lieu, etat.rayon, etat.type);
  const { confirmees, aVerifier, aVenir } = offresAutour(donnees.offres, restos, new Date());
  for (const [nom, offres] of Object.entries({ offres: confirmees, avenir: aVenir, averifier: aVerifier })) {
    $('onglets').querySelector(`[data-onglet="${nom}"] b`).textContent = offres.length || '';
  }

  let contenu;
  if (ongletActif === 'restos') {
    const champ = html`<button type="button" class="champ" data-lieu="adresse"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/></svg>Taper une adresse, une ville, un quartier</button>`;
    contenu = restos.length
      ? html`${champ}<h1>${restos.length} resto${restos.length > 1 && 's'} à moins de ${etat.rayon} km</h1><p class="sous-titre">Avec ou sans offre, du plus proche au plus loin.</p>${restos.map((r) => carteResto(r, confirmees.filter((o) => o.restoIds.includes(r.id)).length))}`
      : html`${champ}${vide('Aucun resto par ici', 'Essaie plus loin ou un autre type.')}`;
  } else if (ongletActif === 'avenir') {
    contenu = aVenir.length ? html`<h1>Les offres à venir</h1>${aVenir.map(carteOffre)}` : vide('Rien de prévu par ici', 'Les offres qui commencent dans les prochains jours s’afficheront ici.');
  } else if (ongletActif === 'averifier') {
    contenu = aVerifier.length ? html`<h1>À confirmer avant d’y aller</h1>${aVerifier.map(carteOffre)}` : vide('Rien à vérifier', 'Toutes les offres trouvées par ici sont confirmées.');
  } else {
    contenu = confirmees.length ? html`<h1>Les offres du moment</h1>${confirmees.map(carteOffre)}` : vide('Pas d’offre confirmée par ici', 'Essaie plus loin, un autre type, ou regarde l’onglet « À vérifier ».');
  }
  $('liste').innerHTML = html`${contenu}<p class="pied">Offres mises à jour ${dateHeure(donnees.maj)}. Sauf vraie photo du resto, les images sont des illustrations (Unsplash).<br>Restos : © les contributeurs d’<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a></p>`;
}

// --- Fiches ---
const SOURCES = { 'tiktok.com': 'la vidéo TikTok', 'instagram.com': 'le post Instagram', 'youtube.com': 'la vidéo YouTube', 'youtu.be': 'la vidéo YouTube', 'x.com': 'le post X', 'twitter.com': 'le post X', 'facebook.com': 'le post Facebook' };
function nomSource(url) {
  const hote = new URL(url).hostname;
  const cle = Object.keys(SOURCES).find((s) => hote === s || hote.endsWith(`.${s}`));
  return cle ? SOURCES[cle] : 'la page web';
}
const retour = html`<div class="barre"><button type="button" class="rond" data-retour aria-label="Retour"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.500 5-7 7 7 7"/></svg></button></div>`;
const fleche = html`<svg class="fleche" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>`;
const lien = (url, texte) => html`<a class="rang" target="_blank" rel="noopener" href="${url}"><span>${texte}</span>${fleche}</a>`;
const itineraire = (r) => lien(`https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lon}`, 'Itinéraire');
const ligne = (nom, valeur) => valeur && html`<div><dt>${nom}</dt><dd>${valeur}</dd></div>`;

function ficheOffre(o) {
  const url = lienSur(o.source.url);
  return html`<div class="corps">${retour}
    <div class="photo">${photo(o, o.resto)}${promo(o)}${mention(o)}</div>
    <div class="bloc"><h1>${o.titre}</h1>${prix(o)}
      <p class="infos">${o.resto.nom} · ${distance(o.resto.km)}<br>${quand(o)}</p>
      ${o.raison && html`<p class="avis">À vérifier : ${o.raison}. Regarde la source ou appelle avant d’y aller.</p>`}
    </div>
    <div class="bloc"><dl>${ligne('Tu achètes', o.achete)}${ligne('Tu obtiens', o.obtient)}${ligne('Conditions', o.conditions)}</dl>
      <button type="button" class="rang" data-ouvrir="resto/${o.resto.id}"><span>Voir la carte de ${o.resto.nom}</span>${fleche}</button>
      ${itineraire(o.resto)}
    </div>
    <div class="bas"><a class="principal" href="${url}" target="_blank" rel="noopener">Voir ${nomSource(url)}</a></div>
  </div>`;
}

function ficheResto(r) {
  const { confirmees, aVerifier, aVenir } = offresAutour(donnees.offres, [r], new Date());
  const carte = donnees.cartes[r.id];
  const page = lienSur(carte?.source ?? r.site);
  return html`<div class="corps">${retour}
    <div class="photo">${photo({}, r)}${mention({})}</div>
    <div class="bloc"><h1>${r.nom}</h1><p class="infos">${genres(r)} · ${distance(r.km)}</p></div>
    ${confirmees.length > 0 && html`<div class="bloc"><h2>En promo</h2>${confirmees.map(ligneOffre)}</div>`}
    ${aVenir.length > 0 && html`<div class="bloc"><h2>À venir</h2>${aVenir.map(ligneOffre)}</div>`}
    ${aVerifier.length > 0 && html`<div class="bloc"><h2>À vérifier</h2>${aVerifier.map(ligneOffre)}</div>`}
    ${carte && html`<div class="bloc"><h2>La carte</h2>
      ${carte.sections.map((s) => html`<h3>${s.nom}</h3><ul>${s.plats.map((p) => html`
        <li class="plat"><span><strong>${p.nom}</strong>${p.description && html`<small>${p.description}</small>`}</span>${p.prix != null && html`<b>${euros(p.prix)}</b>`}${lienSur(p.photo) && html`<img src="${p.photo}" data-secours="${mini(r)}" alt="" loading="lazy">`}</li>`)}</ul>`)}
      <p class="note">Carte relevée le ${date(carte.date)}. Les prix ont pu changer.</p></div>`}
    <div class="bloc"><h2>Infos</h2>
      <dl>${ligne('Adresse', r.adresse)}${ligne('Horaires', r.horaires && horaires(r.horaires))}${!carte && ligne('Carte', 'Pas encore disponible ici')}</dl>
      ${page && lien(page, 'Site du resto')}
      ${r.tel && html`<a class="rang" href="tel:${r.tel.split(';')[0].replace(/[^+\d]/g, '')}"><span>Appeler</span>${fleche}</a>`}
      ${itineraire(r)}
    </div>
  </div>`;
}

function contenuFiche() {
  const [genre, id] = location.hash.slice(1).split('/');
  if (genre !== 'offre' && genre !== 'resto') return null;
  if (!donnees) return null;
  const avecKm = (r) => ({ ...r, km: distanceKm(etat.lieu, r) });
  if (genre === 'resto') {
    const r = donnees.restos.find((x) => x.id === id);
    if (r) return ficheResto(avecKm(r));
  } else {
    const o = donnees.offres.find((x) => x.id === id);
    const etatOffre = o && classer(o, new Date());
    const resto = o && donnees.restos.filter((r) => o.restoIds.includes(r.id)).map(avecKm).sort((a, b) => a.km - b.km)[0];
    if (resto && etatOffre.statut !== 'cachee') return ficheOffre({ ...o, resto, ...etatOffre });
  }
  return html`<div class="corps">${retour}<div class="vide" style="padding-top:120px"><h2>Cette page n’existe plus</h2><p>L’offre est sûrement terminée.</p><button type="button" class="principal" data-retour>Revenir aux offres</button></div></div>`;
}

let origine = null;
function ouvrirFiche() {
  const contenu = contenuFiche();
  const etaitOuverte = !$('fiche').hidden;
  $('fiche').hidden = !contenu;
  document.body.classList.toggle('fige', Boolean(contenu));
  $('ecran').inert = $('onglets').inert = Boolean(contenu);
  if (contenu) {
    $('fiche').innerHTML = contenu;
    $('fiche').scrollTop = 0;
    $('fiche').focus({ preventScroll: true });
  } else if (etaitOuverte) {
    $('fiche').innerHTML = '';
    document.querySelector(`#liste [data-ouvrir="${origine}"]`)?.focus({ preventScroll: true });
  }
}

// --- Navigation : le bouton retour du téléphone ferme les fiches ---
function ouvrir(chemin) {
  if ($('fiche').hidden) origine = chemin;
  history.pushState({ interne: true }, '', `#${chemin}`);
  ouvrirFiche();
}
function revenir() {
  if (history.state?.interne) return history.back();
  history.replaceState(null, '', `#${ongletActif}`);
  ouvrirFiche();
  afficher();
}
addEventListener('popstate', () => {
  ouvrirFiche();
  if (onglet() !== ongletActif) afficher();
});

document.addEventListener('click', ({ target }) => {
  const b = target.closest('button');
  if (!b) return;
  if (b.dataset.ouvrir) ouvrir(b.dataset.ouvrir);
  else if ('retour' in b.dataset) revenir();
  else if ('recharger' in b.dataset) charger();
  else if ('lieu' in b.dataset || b.id === 'lieu') ouvrirChoix(b.dataset.lieu === 'adresse');
  else if (b.dataset.type) { changer({ type: b.dataset.type }); scrollTo(0, 0); }
  else if (b.dataset.onglet) {
    history.replaceState(null, '', `#${b.dataset.onglet}`);
    afficher();
    scrollTo(0, 0);
  }
});

// --- Choix du lieu ---
function ouvrirChoix(clavier) {
  trouves = [];
  $('recherche').value = '';
  $('resultats').innerHTML = '';
  $('rayon').value = etat.rayon;
  $('rayon-valeur').textContent = `${etat.rayon} km`;
  $('choix').showModal();
  if (clavier) $('recherche').focus();
}
$('choix-fermer').onclick = () => $('choix').close();
$('choix').onclick = (e) => { if (e.target === $('choix')) $('choix').close(); };
$('rayon').oninput = () => { $('rayon-valeur').textContent = `${$('rayon').value} km`; };
$('rayon').onchange = () => changer({ rayon: Number($('rayon').value) });

// Adresses : service public gratuit de l'IGN. Sans résultat dans le coin, on suppose Toulouse même.
async function chercherAdresses(texte) {
  for (const q of [texte, `${texte} Toulouse`]) {
    const r = await fetch(`https://data.geopf.fr/geocodage/search?${new URLSearchParams({ q, limit: 20, autocomplete: 1, lat: TOULOUSE.lat, lon: TOULOUSE.lon })}`);
    if (!r.ok) throw new Error(`adresses : ${r.status}`);
    const ici = (await r.json()).features
      .map(({ geometry: { coordinates: [lon, lat] }, properties: p }) => ({ nom: p.name, genre: p.city, lat, lon }))
      .filter((a) => distanceKm(a, TOULOUSE) < 35);
    if (ici.length) return ici.slice(0, 5);
  }
  return [];
}

let trouves = [];
let minuterie;
function montrerResultats(message) {
  $('resultats').innerHTML = html`${trouves.map((l, i) => html`<li><button type="button" data-resultat="${i}">${l.nom}<small>${l.genre}</small></button></li>`)}${message && html`<li><p>${message}</p></li>`}`;
}
$('recherche').oninput = () => {
  clearTimeout(minuterie);
  const texte = $('recherche').value.trim();
  const lieux = texte && donnees ? chercherLieux(donnees.lieux, texte).slice(0, 6) : [];
  trouves = lieux;
  if (texte.length < 4) return montrerResultats();
  montrerResultats('Recherche des adresses…');
  minuterie = setTimeout(async () => {
    let message;
    let adresses = [];
    try {
      adresses = await chercherAdresses(texte);
      if (!lieux.length && !adresses.length) message = 'Aucun lieu trouvé autour de Toulouse.';
    } catch {
      message = 'Recherche d’adresse indisponible. Vérifie ta connexion.';
    }
    if ($('recherche').value.trim() !== texte) return; // la saisie a changé entre-temps
    trouves = [...lieux, ...adresses];
    montrerResultats(message);
  }, 300);
};
function choisir(l) {
  messageGps = '';
  $('choix').close();
  changer({ lieu: { nom: l.nom, lat: l.lat, lon: l.lon }, gps: false });
  scrollTo(0, 0);
}
$('resultats').onclick = (e) => {
  const b = e.target.closest('[data-resultat]');
  if (b) choisir(trouves[b.dataset.resultat]);
};
$('recherche').onkeydown = (e) => { if (e.key === 'Enter' && trouves[0]) choisir(trouves[0]); };

function localiser() {
  const rate = (texte) => {
    messageGps = texte;
    if (etat.lieu.nom === 'Autour de moi') etat.lieu = { ...etat.lieu, nom: 'Dernière position' };
    afficher();
  };
  if (!navigator.geolocation) return rate('Position indisponible : choisis un lieu en haut.');
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    if (!etat.gps) return; // un lieu a été choisi entre-temps
    const ici = { nom: 'Autour de moi', lat: coords.latitude, lon: coords.longitude };
    if (distanceKm(ici, TOULOUSE) > 35) {
      etat.lieu = TOULOUSE;
      return rate('Tu es trop loin : Graille ne couvre que Toulouse et ses alentours.');
    }
    messageGps = '';
    changer({ lieu: ici });
  }, (e) => {
    if (etat.gps) rate(e.code === 1 ? 'Position refusée : choisis un lieu en haut, ou autorise la position dans les réglages.' : 'Position introuvable : choisis un lieu en haut.');
  }, { timeout: 10000, maximumAge: 60000 });
}
$('gps').onclick = () => {
  $('choix').close();
  changer({ gps: true });
  localiser();
};

// L'appli installée reste ouverte en arrière-plan : on rafraîchit à chaque retour.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (Date.now() - chargeLe > 10 * 60000) {
    if ($('fiche').hidden) charger();
    if (etat.gps) localiser();
  }
});

$('types').innerHTML = html`${Object.entries(TYPES).map(([cle, nom]) => html`<button type="button" data-type="${cle}"><img src="photos/mini/${VIGNETTES[cle]}.webp" alt="">${nom}</button>`)}`;
afficher();
charger();
if (etat.gps) localiser();
navigator.serviceWorker?.register('sw.js').catch(console.error);
