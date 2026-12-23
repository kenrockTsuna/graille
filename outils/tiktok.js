// Lire TikTok sans compte, dans le navigateur (outil javascript_tool). Trois blocs à coller séparément.

// 1. LISTE : dans une page tiktok.com/tag/<hashtag> ou tiktok.com/@<compte>, après 6 à 8 s d'attente.
//    Rend les vidéos de moins de 30 jours qui parlent d'un prix ou d'une offre près de Toulouse.
//    vues = 0 : page mal chargée, à rouvrir une fois.
for (let i = 0, avant = 0; i < 12; i++) {
  scrollTo(0, document.body.scrollHeight);
  await new Promise((ok) => setTimeout(ok, 1200));
  const n = document.querySelectorAll('a[href*="/video/"]').length;
  if (i > 3 && n === avant) break;
  avant = n;
}
const vus = new Map();
for (const a of document.querySelectorAll('a[href*="/video/"], a[href*="/photo/"]')) {
  const [, compte, id] = a.href.match(/@([^/]+)\/(?:video|photo)\/(\d+)/) ?? [];
  const texte = a.querySelector('img')?.alt || a.textContent;
  if (id && texte.length >= (vus.get(id)?.texte.length ?? 0)) vus.set(id, { compte, texte });
}
const OFFRE = /€|\beuros?\b|offert|offre|gratuit|promo|bons? plan|deal|r[ée]duc|remise|-\s?\d+\s?%|achet[ée]|box|formule|menu|happy|[ée]tudiant|anniversaire|ouverture|inauguration/i;
const ICI = /toulous|\b31\d{3}\b|colomiers|blagnac|balma|portet|muret|tournefeuille|cugnaux|plaisance|ramonville|lab[èe]ge|l.?union|saint-?\s?orens|castanet|aucamville|launaguet|cornebarrieu|beauzelle|fenouillet|mirail/i;
const local = location.pathname.startsWith('/@') || ICI.test(location.pathname);
const videos = [...vus].map(([id, v]) => ({ date: new Date(Number(BigInt(id) >> 32n) * 1000).toISOString().slice(0, 10), lien: `/@${v.compte}/video/${id}`, texte: v.texte.replace(/\s+/g, ' ').slice(0, 700) }))
  .filter((v) => Date.now() - Date.parse(v.date) < 30 * 86400000);
({ page: location.pathname, vues: vus.size, recentes: videos.length, offres: videos.filter((v) => OFFRE.test(v.texte) && (local || ICI.test(v.texte))).sort((a, b) => b.date.localeCompare(a.date)) });

// 2. TEXTE COMPLET : depuis n'importe quelle page tiktok.com, pour plusieurs vidéos à la fois.
//    Donne le texte entier, l'adresse dans la bio et les textes ajoutés sur la vidéo.
const liens = ['/@compte/video/123']; // à remplacer
await Promise.all(liens.map(async (l) => {
  try {
    const page = new DOMParser().parseFromString(await (await fetch(l)).text(), 'text/html');
    const v = JSON.parse(page.getElementById('__UNIVERSAL_DATA_FOR_REHYDRATION__').textContent).__DEFAULT_SCOPE__['webapp.video-detail'].itemInfo.itemStruct;
    return { lien: l, date: new Date(v.createTime * 1000).toLocaleString('fr-FR'), texte: v.desc, bio: v.author.signature, ecrit: (v.stickersOnItem ?? []).flatMap((s) => s.stickerText) };
  } catch (e) { return { lien: l, erreur: e.message }; }
}));

// 3. PLANCHE : sur la page d'une vidéo, après 5 s. Affiche 12 images de la vidéo, à lire avec une capture d'écran.
//    Pour zoomer sur un passage, changer debut et fin (0 à 1).
const [debut, fin, n, colonnes] = [0, 1, 12, 4];
const video = document.querySelector('video');
video.pause();
document.getElementById('planche')?.remove();
const c = Object.assign(document.createElement('canvas'), { id: 'planche' });
const l = 400;
const h = Math.round(l * video.videoHeight / video.videoWidth);
c.width = l * colonnes;
c.height = h * Math.ceil(n / colonnes);
for (let i = 0; i < n; i++) {
  video.currentTime = video.duration * (debut + (fin - debut) * (i + 0.5) / n);
  await new Promise((ok) => { video.onseeked = ok; setTimeout(ok, 2500); });
  c.getContext('2d').drawImage(video, (i % colonnes) * l, Math.floor(i / colonnes) * h, l, h);
}
c.style.cssText = 'position:fixed;inset:0;z-index:2147483647;width:100vw;background:#000';
document.body.append(c);
video.duration;
