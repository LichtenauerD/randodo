// Partage : un lien vers une rando (ou vers l'appli) qui s'ouvre directement sur la bonne fiche.
// Sur iPhone, un lien s'ouvre dans Safari : Randodo y fonctionne pareil, avec une invitation à l'installer.
import { SITES } from '../data/sites.js';
import { slugOf, esc, toast, fmtKm, settings } from './util.js';
import { walkerSvg } from './grades.js';

// Adresses publiques : la page de présentation (partage de l'appli) et l'appli elle-même (partage d'une rando),
// quel que soit l'écran d'où l'on partage.
export const SITE_URL = 'https://randodo.dlichtenauer.fr/';
export const APP_URL = SITE_URL + 'app/';
export const LEGAL = { mentions: SITE_URL + 'mentions-legales', privacy: SITE_URL + 'confidentialite', terms: SITE_URL + 'conditions', deletion: SITE_URL + 'suppression-des-donnees' };
const local = () => /^https?:\/\/(127\.0\.0\.1|localhost)/.test(location.href);
const base = () => (local() ? new URL('./', location.href).href : APP_URL);
export const isStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;

// Numéro de la rando dans la liste du lieu : stable pour les randos précalculées (« slug-3 »).
function hikeNumber(place, hike, list) {
  const m = /-(\d+)$/.exec(hike.id || '');
  if (m && hike.id.startsWith(slugOf(place.name) + '-')) return +m[1];
  const i = (list || []).findIndex((h) => h.id === hike.id);
  return i >= 0 ? i + 1 : null;
}

export function linkFor(place, hike = null, list = null) {
  if (!place || !SITES.some((s) => s.name === place.name)) return base();
  const u = new URL(base());
  u.searchParams.set('lieu', slugOf(place.name));
  const n = hike ? hikeNumber(place, hike, list) : null;
  if (n) u.searchParams.set('rando', String(n));
  return u.href;
}

// Le lien est mis dans le texte lui-même : selon l'appli choisie (Messages, WhatsApp, Mail, Copier…),
// iOS garde tantôt le texte, tantôt l'adresse ; ainsi le lien part toujours.
async function send(url, title, text) {
  const msg = `${text} ${url}`;
  try {
    if (navigator.share) { await navigator.share({ title, text: msg }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(msg); toast('Lien copié : colle-le dans ta conversation.'); }
  catch { prompt('Copie ce lien :', url); }
}

export function shareHike(place, hike, list) {
  const url = linkFor(place, hike, list);
  const bits = [fmtKm(hike.meters), hike.up != null ? `${hike.up} m de montée` : ''].filter(Boolean).join(', ');
  return send(url, hike.title, `On y va ? ${hike.title} (${bits}), vers ${place.name}. Sur Randodo :`);
}

export function sharePlace(place) {
  const url = linkFor(place);
  return send(url, place.name, `On y va ? ${place.name}, et ses randos sur Randodo :`);
}

export function shareApp() {
  return send(local() ? base() : SITE_URL, 'Randodo', 'Le dodo ne vole pas. Il marche. Et toi ? Des randos près de chez toi, même sans réseau :');
}

// Lien reçu : ?lieu=slug&rando=n. Renvoie le lieu et le numéro, ou null.
export function incoming() {
  const q = new URLSearchParams(location.search);
  const slug = slugOf(q.get('lieu') || '');
  if (!slug) return null;
  const place = SITES.find((s) => slugOf(s.name) === slug);
  if (!place) return null;
  return { place, n: +q.get('rando') || null };
}

// Bandeau pour qui ouvre un lien sans avoir installé l'appli.
export function inviteBanner() {
  if (isStandalone() || settings.get('inviteSeen', false)) return;
  const b = document.createElement('div');
  b.className = 'invite';
  b.innerHTML = `${walkerSvg(42)}<div><b>Un pote t'a envoyé cette rando</b><span>Randodo s'installe en une minute sur ton écran d'accueil, sans passer par l'App Store.</span>
    <p><a class="btn main small" href="${esc(SITE_URL)}#installer">Voir comment</a><button type="button" class="btn small">Plus tard</button></p></div>`;
  document.body.appendChild(b);
  b.querySelector('button').onclick = () => { settings.set('inviteSeen', true); b.remove(); };
}
