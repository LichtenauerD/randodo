// Réglages de Randodo. Tout ce qui peut avoir besoin d'être corrigé sans toucher au reste est ici.

const params = new URLSearchParams(location.search);
// Mode test : ?mock=http://localhost:8765 remplace tous les services par un serveur local.
const MOCK = params.get('mock') || '';

export const VERSION = '3.0.1';

export const CONFIG = {
  mock: MOCK,

  // Vue de départ : entre Vosges et Forêt-Noire.
  home: { lat: 48.05, lon: 7.55, zoom: 9 },
  // Zone couverte par la sélection (l'appli fonctionne aussi en dehors).
  zone: { south: 45.8, west: 5.4, north: 49.4, east: 10.7 },

  // Niveaux validés : facile ≤ 8 km et 300 m, moyenne ≤ 15 km et 700 m, difficile au-delà.
  levels: [
    { id: 'facile', label: 'Facile', maxKm: 8, maxUp: 300 },
    { id: 'moyenne', label: 'Moyenne', maxKm: 15, maxUp: 700 },
    { id: 'difficile', label: 'Difficile', maxKm: Infinity, maxUp: Infinity },
  ],

  // Services de données ouvertes. Plusieurs serveurs Overpass : le suivant prend le relais si le premier échoue.
  overpass: MOCK ? [MOCK + '/overpass'] : [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
    'https://overpass.private.coffee/api/interpreter',
  ],
  // Temps de route (serveur de démonstration OSRM). En cas d'échec, l'appli estime la durée à partir de la distance.
  osrm: MOCK ? MOCK + '/osrm/' : 'https://router.project-osrm.org/table/v1/driving/',
  elevation: MOCK ? MOCK + '/elevation' : 'https://api.open-meteo.com/v1/elevation',
  forecast: MOCK ? MOCK + '/forecast' : 'https://api.open-meteo.com/v1/forecast',
  photon: MOCK ? MOCK + '/photon' : 'https://photon.komoot.io/api/',
  // Wikimedia (États-Unis) : relayé par le serveur de Randodo, le téléphone ne contacte jamais ses serveurs.
  wikipedia: MOCK ? MOCK + '/wikipedia' : 'https://randodo.dlichtenauer.fr/api/wm/fr',
  wikipediaDe: MOCK ? MOCK + '/wikipedia' : 'https://randodo.dlichtenauer.fr/api/wm/de',
  wikiApi: (lang) => (MOCK ? MOCK + '/wikipedia' : 'https://randodo.dlichtenauer.fr/api/wm/' + lang),
  wikidataSparql: MOCK ? MOCK + '/sparql' : 'https://randodo.dlichtenauer.fr/api/wm/wd',
  commonsFile: MOCK ? MOCK + '/photo/' : 'https://randodo.dlichtenauer.fr/api/wm/file/',
  // Adresse relayée d'une image de upload.wikimedia.org (anciennes réponses gardées sur le téléphone comprises).
  wmImage: (u) => {
    const m = /^https:\/\/(upload|thumb)\.wikimedia\.org\/(wikipedia\/.+)$/.exec(String(u || ''));
    return MOCK || !m ? u : 'https://randodo.dlichtenauer.fr/api/wm/' + (m[1] === 'thumb' ? 'th/' : 'up/') + m[2];
  },

  // Fonds de carte. Les tuiles ne sont jamais téléchargées d'avance : seules celles déjà vues restent en cache.
  // « probe » : tuile d'essai utilisée par le diagnostic (zoom, colonne, ligne).
  tiles: MOCK ? [
    { id: 'rando', label: 'Rando', note: 'Tuiles de test', url: MOCK + '/tiles/{z}/{x}/{y}.png', maxZoom: 19, attribution: 'Tuiles de test', probe: [10, 516, 377] },
    { id: 'osm', label: 'Plan', note: 'Tuiles de test', url: MOCK + '/tiles/{z}/{x}/{y}.png?plan', maxZoom: 19, attribution: 'Tuiles de test', probe: [10, 516, 377] },
  ] : [
    { id: 'rando', label: 'Rando', note: 'Relief, courbes de niveau et sentiers, tous pays', url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', maxZoom: 17,
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">contributeurs OpenStreetMap</a>, SRTM | style © <a href="https://opentopomap.org" target="_blank" rel="noopener">OpenTopoMap</a> (CC-BY-SA)', probe: [10, 532, 355] },
    { id: 'ign', label: 'IGN', note: 'Plan IGN, France seulement', maxZoom: 18, attribution: '© IGN', probe: [10, 532, 355],
      url: 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&FORMAT=image/png&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}' },
    { id: 'ign25', label: 'IGN 1:25 000', note: 'Carte de randonnée, France seulement', needsKey: true, maxZoom: 16, attribution: '© IGN', probe: [12, 2128, 1422],
      url: 'https://data.geopf.fr/private/wmts?apikey={key}&SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.MAPS&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}' },
    { id: 'swiss', label: 'Swisstopo', note: 'Carte nationale, Suisse seulement', maxZoom: 18, attribution: '© swisstopo', probe: [10, 533, 360],
      url: 'https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.pixelkarte-farbe/default/current/3857/{z}/{x}/{y}.jpeg' },
    { id: 'osm', label: 'Plan', note: 'Carte générale OpenStreetMap', url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">contributeurs OpenStreetMap</a>', probe: [10, 532, 355] },
  ],
  // Surcouche des itinéraires balisés : désactivée. Depuis octobre 2026, les tuiles de Waymarked Trails
  // sont réservées aux applications non commerciales dont le code est ouvert, ce qui n'est pas le cas de Randodo.
  // Les liens vers le site waymarkedtrails.org restent permis.
  trailsOverlay: '',
  // Clé d'accès aux cartes IGN au 1:25 000 (accès restreint). Peut aussi se saisir dans Réglages.
  ignScanKey: '',

  // Rayon de recherche des sentiers autour d'un lieu, en mètres.
  graphRadius: 5000,
  // Écart au tracé qui déclenche l'alerte, en mètres.
  offRoute: 50,

  // Serveur de la communauté (profils, cordées, avis publics, photos) : Cloudflare, données dans l'UE.
  api: MOCK ? MOCK + '/api' : 'https://randodo.dlichtenauer.fr/api',
  // Messages de retour, compteur anonyme d'utilisateurs et idées de la semaine passent aussi par ce serveur :
  // le téléphone ne contacte jamais le script Google (seul le serveur le lit, sans donnée personnelle).

  // Liens vers les plateformes. {q} = nom du lieu, {lat} {lon} = coordonnées, {s} {w} {n} {e} = cadre autour du lieu.
  // Les deux premiers sont des liens directs à confirmer en conditions réelles ; « web » est une recherche qui marche toujours.
  platforms: [
    { id: 'komoot', label: 'Komoot', main: true,
      direct: 'https://www.komoot.com/fr-fr/discover/{q}/@{lat},{lon}/tours?sport=hike&map=true&max_distance=10000',
      web: 'https://www.google.com/search?q=site%3Akomoot.com+{q}+randonn%C3%A9e' },
    { id: 'alltrails', label: 'AllTrails', main: true,
      direct: 'https://www.alltrails.com/fr/explore?b_tl_lat={n}&b_tl_lng={w}&b_br_lat={s}&b_br_lng={e}',
      web: 'https://www.google.com/search?q=site%3Aalltrails.com+{q}' },
    { id: 'visorando', label: 'Visorando',
      web: 'https://www.google.com/search?q=site%3Avisorando.com+{q}+randonn%C3%A9e' },
    { id: 'bergfex', label: 'Bergfex',
      web: 'https://www.google.com/search?q=site%3Abergfex.fr+OR+site%3Abergfex.com+{q}' },
    { id: 'outdooractive', label: 'Outdooractive',
      web: 'https://www.google.com/search?q=site%3Aoutdooractive.com+{q}+randonn%C3%A9e' },
    { id: 'schweizmobil', label: 'SuisseMobile', onlyCH: true,
      web: 'https://www.google.com/search?q=site%3Aschweizmobil.ch+{q}' },
    { id: 'waymarked', label: 'Waymarked Trails',
      direct: 'https://hiking.waymarkedtrails.org/#?map=14.0/{lat}/{lon}' },
  ],
  // Trace GPX d'un circuit balisé OpenStreetMap, par son numéro de relation.
  // Page du circuit sur Waymarked Trails : carte, profil et bouton GPX (l'export direct échoue sur les circuits mal ordonnés).
  waymarkedGpx: 'https://hiking.waymarkedtrails.org/#route?id={id}&type=relation',
};

export function levelOf(km, up) {
  for (const l of CONFIG.levels) if (km <= l.maxKm && up <= l.maxUp) return l.id;
  return 'difficile';
}

// Petit pictogramme par type de lieu, pour les listes.
export const EMOJI = { sommet: '⛰️', vue: '🔭', lac: '💧', cascade: '🌊', rocher: '🪨', chateau: '🏰', grotte: '🕳️', tourbiere: '🌲', gorge: '🏞️', refuge: '🛖', lieu: '📍' };
export const TYPES = {
  sommet: { label: 'Sommets', one: 'Sommet', color: '#7a5a3a' },
  vue: { label: 'Points de vue', one: 'Point de vue', color: '#b0762a' },
  lac: { label: 'Lacs', one: 'Lac', color: '#2f7fb3' },
  cascade: { label: 'Cascades', one: 'Cascade', color: '#2a9c9c' },
  rocher: { label: 'Rochers', one: 'Rocher', color: '#77706a' },
  chateau: { label: 'Châteaux et ruines', one: 'Château ou ruine', color: '#a04a5b' },
  grotte: { label: 'Grottes', one: 'Grotte', color: '#4d4a63' },
  tourbiere: { label: 'Forêts et marais', one: 'Forêt ou marais', color: '#6b8f3a' },
  gorge: { label: 'Gorges', one: 'Gorge', color: '#3d7d5c' },
  refuge: { label: 'Refuges', one: 'Refuge', color: '#8a6a1f' },
  lieu: { label: 'Autres lieux', one: 'Lieu', color: '#55606a' },
};

// Sites d'altitude : neige possible l'hiver, écartés des idées de la semaine de novembre à avril.
export const HIGH = new Set(['Säntis', 'Bachalpsee', 'Oeschinensee', 'Niesen', 'Pilatus', 'Grosser Mythen', 'Fronalpstock', 'Moléson', 'Rigi', 'Seealpsee', 'Ebenalp et Aescher', 'Schwarzsee', 'Sentier des Roches', 'Chasseral', 'Chasseron', 'Lac des Perches', 'Lac de Derborence', 'Lac Bleu d\'Arolla', 'Lac de Taney', 'Rochers de Naye', 'Monte Generoso', 'Bisse du Ro', 'Stäubifall', 'Mont Tendre', 'Lauenensee', 'Seebergsee', 'Gelmersee', 'Fälensee']);
// Lieux fermés ou inaccessibles une partie de l'année : encadré « attention » sur la fiche.
const CAVE = 'Grotte fermée en hiver. Vérifie les dates d\'ouverture avant de partir.';
export const SEASON_NOTES = {
  'Chutes de Trümmelbach': 'Fermées en hiver, ouvertes en général d\'avril à début novembre.',
  'Gorges du Trient': 'Fermées en hiver, ouvertes de mai à octobre.',
  'Gorges de la Tamina': 'Fermées en hiver, ouvertes de mai à octobre.',
  'Aareschlucht': 'Fermée en hiver, ouverte en général d\'avril à octobre.',
  'Lac de Derborence': 'Route d\'accès fermée en hiver.',
  'Grottes de Saint-Béat': CAVE, 'Grottes de Vallorbe': CAVE, 'Höllgrotten': CAVE, 'Grotte aux Fées': CAVE, 'Erdmannshöhle': CAVE, 'Grottes de Réclère': CAVE,
  'Gelmersee': 'Route du col du Grimsel fermée en hiver : vérifie l\'ouverture avant de partir. Accès par la Gelmerbahn, funiculaire depuis Handegg (payant, réservation conseillée, en service l\'été seulement). À pied, sentier de montagne depuis l\'arrêt Chüenzentennlen : environ 50 minutes et 270 m de montée.',
  'Oeschinensee': 'Accès en télécabine depuis Kandersteg (payante, en général fermée au printemps, de mi-mars à début mai). À pied depuis la station du bas : environ 1 h 30 et 450 m de montée, par un sentier exigeant. Sous le Spitze Stei, une zone d\'éboulement est fermée : suis les panneaux.',
};
export function seasonNote(p) {
  const n = SEASON_NOTES[p.name];
  if (n) return n;
  return HIGH.has(p.name) ? 'Site d\'altitude : neige possible de novembre à avril, certains sentiers peuvent être fermés.' : '';
}
