// Écrit des offres d'EXEMPLE, avec des dates relatives à aujourd'hui : node outils/exemples.mjs
// Restos fictifs exprès : le site sera public, pas de fausse promo sur un vrai commerce.
import { writeFileSync } from 'node:fs';

const jour = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const resto = (n, nom, types, lat, lon, ville) => ({ id: `ex${n}`, nom, types, lat, lon, adresse: `1 rue de l'Exemple, ${ville}`, horaires: 'Mo-Su 11:30-23:30', exemple: true });
const restos = [
  resto(1, 'Exemple Burger', ['burger'], 43.6052, 1.4462, 'Toulouse'),
  resto(2, 'Exemple Pizza', ['pizza'], 43.6098, 1.4985, 'Balma'),
  resto(3, 'Exemple Crousty', ['crousty'], 43.6361, 1.3902, 'Blagnac'),
  resto(4, 'Exemple Tacos', ['tacos'], 43.5405, 1.4041, 'Portet-sur-Garonne'),
  resto(5, 'Exemple Kebab', ['kebab'], 43.6112, 1.3369, 'Colomiers'),
];
const offre = (n, restoId, plus) => ({ id: `ex${n}`, restoIds: [restoId], zone: 'toulouse', datePost: jour(-2), exemple: true, ...plus });
const offres = [
  offre(1, 'ex1', { titre: '1 burger acheté = 1 burger offert', accroche: '1 acheté = 1 offert', achete: '1 burger steak haché au choix', obtient: '1 burger identique ou moins cher, offert', conditions: 'Sur place et à emporter. Hors menus.', fin: jour(25), source: { url: 'https://www.tiktok.com/' } }),
  offre(2, 'ex2', { titre: 'La grande pizza à moitié prix', achete: '1 grande pizza au choix', obtient: 'La même, à moitié prix', prixAvant: 14, prixApres: 7, conditions: 'À emporter, du lundi au jeudi.', fin: jour(40), source: { url: 'https://www.instagram.com/' } }),
  offre(3, 'ex3', { titre: 'Menu croustille à 5 €', achete: 'Menu croustille, frites et boisson', obtient: 'Le menu complet', prixAvant: 10, prixApres: 5, conditions: 'Un menu par personne.', fin: jour(30), source: { url: 'https://www.youtube.com/' } }),
  offre(4, 'ex4', { titre: 'Tacos 2 viandes au prix du 1 viande', prixAvant: 9.5, prixApres: 7.5, achete: '1 tacos 2 viandes', obtient: 'Le prix du tacos 1 viande', fin: null, source: { url: 'https://x.com/' } }),
  offre(5, 'ex5', { titre: 'Boisson offerte avec chaque kebab', accroche: 'Boisson offerte', achete: '1 kebab frites', obtient: '1 canette offerte', zone: 'inconnue', fin: jour(20), source: { url: 'https://example.com/' } }),
];
const plat = (nom, prix, description) => ({ nom, prix, description });
const carte = (...sections) => ({ date: jour(-2), sections: sections.map(([nom, ...plats]) => ({ nom, plats })) });
const cartes = {
  ex1: carte(['Burgers', plat('Le Classique', 8.5, 'Steak haché, cheddar, oignons, cornichons'), plat('Le Double', 10.9, 'Deux steaks hachés, double cheddar')], ['À côté', plat('Frites maison', 3), plat('Boisson 33 cl', 2)]),
  ex2: carte(['Pizzas', plat('Margherita', 10, 'Tomate, mozzarella, basilic'), plat('Reine', 14, 'Tomate, mozzarella, jambon, champignons')]),
  ex3: carte(['Croustilles', plat('Menu croustille', 10, 'Poulet croustillant, riz, sauce, frites, boisson'), plat('Croustille seul', 7.5)]),
};
writeFileSync(new URL('../site/data/jour.json', import.meta.url), JSON.stringify({ maj: new Date().toISOString(), restos, offres, cartes }, null, 1));
