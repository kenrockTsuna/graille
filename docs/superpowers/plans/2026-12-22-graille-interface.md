# Graille, étape 1 (interface) : plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Exécution native, dans la session du 2026-12-22. Pas de commit tant que l'utilisateur ne l'a pas demandé.

**Goal:** une appli web installable qui affiche les vrais restos de Toulouse et des offres d'exemple.

**Architecture:** fichiers statiques dans `site/`. `regles.js` contient la logique pure, testée avec Node. `app.js` gère l'affichage et la navigation. `outils/` produit les données.

**Tech Stack:** HTML, CSS, JavaScript (modules ES), `node --test`. Aucune dépendance.

**Spec:** `docs/superpowers/specs/2026-12-22-graille-design.md`

## Global Constraints

- Gratuit, sans dépendance. Plein écran, sans aspect « site ».
- Rayon 1 à 15 km, 10 par défaut. Alerte si la mise à jour a plus de 36 h. Post sans date de fin : 30 jours maximum.
- Textes affichés comme du texte brut, liens `https` uniquement.
- Les offres d'exemple portent « EXEMPLE » et concernent des restos fictifs : le site sera public, on n'attribue pas de fausse promo à un vrai commerce.

## Review Focus

1. GPS refusé ou hors de Toulouse : message clair, l'appli reste utilisable.
2. Date absente, invalide ou offre pas encore commencée : jamais « confirmée ».
3. Texte contenant du HTML : affiché tel quel.
4. Offre disparue ouverte par un ancien lien : message, retour possible.
5. Données impossibles à charger : message et bouton « Réessayer ».

## Tâche 1 : données réelles

Fichiers : `outils/restos.mjs` → `site/data/restos.json`, `site/data/lieux.json`
- Resto : `{id, nom, types[], lat, lon, adresse, horaires, tel, site}`, 35 km autour de Toulouse.
- Lieu : `{nom, genre, lat, lon}`, 20 km (20 + rayon de 15 = 35).
- [x] Source finale : copies publiques d’OpenStreetMap (opendatasoft), communes (geo.api.gouv.fr), quartiers (Toulouse Métropole), bowlings (Photon), car Overpass était saturé. Refuse d’écraser les fichiers si la réponse contient moins de 500 restos.

## Tâche 2 : règles

Fichiers : `site/regles.js`, `test/regles.test.mjs`
- `distanceKm(a, b)`, `autour(restos, centre, rayon, type)`, `classer(offre, maintenant) → {statut: 'confirmee'|'a_verifier'|'cachee', raison}`, `offresAutour(offres, restosProches, maintenant)`, `chercherLieux(lieux, texte)`, `lienSur(url)`, `html` (gabarit qui échappe).
- [x] Tests d'abord, puis code : `node --test`.

## Tâche 3 : écrans

Fichiers : `site/index.html`, `site/style.css`, `site/app.js`, `site/illus/*.svg`, `outils/exemples.mjs` → `site/data/jour.json` `{maj, restos[], offres[], cartes{}}`
- [x] Listes, fiches, choix du lieu, bouton retour.

## Tâche 4 : installation et hors ligne

Fichiers : `site/manifest.webmanifest`, `site/sw.js`, `site/icones/*.png`
- [x] Recharger réseau coupé : l'appli s'ouvre avec les dernières données.

## Tâche 5 : vérification

- [x] Format téléphone : chaque écran, chaque point du Review Focus, aucune erreur dans la console.
