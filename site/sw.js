// Hors ligne : on garde une copie de l'appli et des dernières offres.
const CACHE = 'graille-5';
const FICHIERS = ['./', 'style.css', 'app.js', 'regles.js', 'manifest.webmanifest', 'icones/icone-192.png',
  'police/figtree.woff2',
  ...['burger', 'kebab', 'tacos', 'pizza', 'crousty', 'autres'].flatMap((t) => [1, 2, 3, 4, 5, 6].map((n) => `photos/mini/${t}-${n}.webp`)),
  ...['restos', 'lieux', 'jour'].map((d) => `data/${d}.json`)];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'no-cache' })))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // Sur github.io, le stockage est partagé entre les sites du compte : ne toucher qu'aux caches de Graille.
    for (const n of await caches.keys()) if (n.startsWith('graille-') && n !== CACHE) await caches.delete(n);
    await self.clients.claim();
  })());
});

async function depuisReseau(requete) {
  const reponse = await fetch(requete.url, { cache: 'no-cache' });
  if (reponse.ok) await (await caches.open(CACHE)).put(requete, reponse.clone());
  return reponse;
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  if (url.pathname.includes('/photos/')) { // une photo ne change jamais : la copie suffit
    e.respondWith(caches.match(e.request).then((copie) => copie ?? depuisReseau(e.request)));
    return;
  }
  const reseau = depuisReseau(e.request);
  e.waitUntil(reseau.catch(() => {}));
  e.respondWith((async () => {
    const copie = await caches.match(e.request, { ignoreSearch: true });
    if (!copie) return reseau;
    // Offres : la version fraîche si elle arrive en 3 s. Le reste : la copie tout de suite, mise à jour pour la prochaine fois.
    if (!url.pathname.endsWith('/jour.json')) return copie;
    const attente = new Promise((ok) => setTimeout(ok, 3000, copie));
    return Promise.race([reseau.then((r) => (r.ok ? r : copie), () => copie), attente]);
  })());
});
