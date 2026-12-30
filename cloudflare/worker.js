// Randodo sur randodo.dlichtenauer.fr : relais vers les fichiers publiés par GitHub Pages,
// pour que chaque mise à jour poussée sur GitHub arrive toute seule ici.
//   /                    page de présentation (site/index.html)
//   /mentions-legales, /confidentialite, /conditions   pages légales (site/*.html)
//   /app/…               l'application
//   /api/transfert       codes de transfert entre l'ancienne adresse et la nouvelle
//   /api/…               communauté : profils, cordées, sorties, avis publics (voir api.js)
//   /photo/<id>.jpg      photos des avis publics
import { api, servePhoto, purge } from './api.js';

const ORIGIN = 'https://lichtenauerd.github.io/randodo';
const OLD_SITE = 'https://lichtenauerd.github.io';
const HOST = 'https://randodo.dlichtenauer.fr';
const SITE = {
  '/': '/site/index.html',
  '/mentions-legales': '/site/mentions-legales.html',
  '/confidentialite': '/site/confidentialite.html',
  '/conditions': '/site/conditions.html',
  '/suppression-des-donnees': '/site/suppression-des-donnees.html',
  '/legal.css': '/site/legal.css',
  '/site.webmanifest': '/site/site.webmanifest',
  '/sw.js': '/site/sw.js',
  '/robots.txt': '/site/robots.txt',
};
// Anciennes adresses de l'appli, quand elle vivait à la racine (24 décembre 2026) : on renvoie vers /app/.
const OLD_APP = /^\/(index\.html|manifest\.webmanifest|bienvenue\.html|mentions\.html|(js|css|data|icons|photos|vendor|promo)\/.*)$/;
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sans 0/O ni 1/I/L, pour éviter les confusions à la saisie
const TTL = 72 * 3600; // un code vit 72 h au plus, puis Cloudflare l'efface
const MAX_BYTES = 8 * 1024 * 1024;

const cors = (req, env = {}) => {
  const o = req.headers.get('Origin');
  const dev = String(env.DEV_ORIGINS || '').split(',').map((x) => x.trim()).filter(Boolean);
  const allowed = o === OLD_SITE || o === HOST || dev.includes(o);
  return allowed ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Max-Age': '86400', Vary: 'Origin' } : { Vary: 'Origin' };
};
const json = (req, data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...cors(req) } });

function newCode() {
  const b = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(b, (x) => ALPHABET[x % ALPHABET.length]).join('');
}

// Les copies de transfert sont chiffrées (AES-256-GCM) avec une clé tirée du code et d'un secret du serveur
// (TRANSFER_SECRET), et rangées sous une autre empreinte du code : ni le code ni les données en clair ne sont stockés.
const te = new TextEncoder();
async function sealing(env, code) {
  const k = await crypto.subtle.importKey('raw', te.encode(env.TRANSFER_SECRET || 'randodo-transfert'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = async (s) => new Uint8Array(await crypto.subtle.sign('HMAC', k, te.encode(s)));
  const id = 't1:' + [...(await mac('id:' + code)).slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const key = await crypto.subtle.importKey('raw', await mac('cle:' + code), 'AES-GCM', false, ['encrypt', 'decrypt']);
  return { id, key };
}
async function seal(env, code, body) {
  const { id, key } = await sealing(env, code);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(body)));
  const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
  await env.TRANSFER.put(id, out, { expirationTtl: TTL });
}
async function unseal(env, code) {
  const { id, key } = await sealing(env, code);
  const b = await env.TRANSFER.get(id, 'arrayBuffer');
  if (!b) return { id, text: await env.TRANSFER.get(code), legacy: true }; // codes créés avant le chiffrement (effacés sous 72 h)
  try { return { id, text: new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(b, 0, 12) }, key, new Uint8Array(b, 12))) }; }
  catch { return { id, text: null }; }
}

async function transfer(req, env, url) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  const code = (url.pathname.split('/')[3] || '').toUpperCase();
  if (req.method === 'POST' && !code) {
    // Création limitée par adresse : protège le quota d'écritures de l'espace KV.
    if (env.RL_REG) {
      const { success } = await env.RL_REG.limit({ key: 'trp:' + (req.headers.get('CF-Connecting-IP') || 'local') });
      if (!success) return json(req, { error: 'Trop de tentatives, réessaie dans une minute.' }, 429);
    }
    const len = Number(req.headers.get('Content-Length') || 0);
    if (len > MAX_BYTES) return json(req, { error: 'Données trop volumineuses' }, 413);
    const body = await req.text();
    if (body.length > MAX_BYTES) return json(req, { error: 'Données trop volumineuses' }, 413);
    try { const d = JSON.parse(body); if (!d || d.app !== 'randodo') throw 0; } catch { return json(req, { error: 'Format inconnu' }, 400); }
    let c = newCode();
    for (let i = 0; i < 4 && (await env.TRANSFER.get((await sealing(env, c)).id)); i++) c = newCode();
    await seal(env, c, body);
    return json(req, { code: c, expiresIn: TTL });
  }
  if (env.RL_REG) {
    const { success } = await env.RL_REG.limit({ key: 'tr:' + (req.headers.get('CF-Connecting-IP') || 'local') });
    if (!success) return json(req, { error: 'Trop de tentatives, réessaie dans une minute.' }, 429);
  }
  if (!/^[A-Z2-9]{6}$/.test(code)) return json(req, { error: 'Code invalide' }, 400);
  if (req.method === 'GET') {
    const v = (await unseal(env, code)).text;
    if (!v) return json(req, { error: 'Code inconnu ou expiré' }, 404);
    return new Response(v, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...cors(req) } });
  }
  if (req.method === 'DELETE') { const { id } = await sealing(env, code); await Promise.all([env.TRANSFER.delete(id), env.TRANSFER.delete(code)]); return json(req, { ok: true }); }
  return json(req, { error: 'Méthode non permise' }, 405);
}

const redirect = (to, status = 302) => new Response(null, { status, headers: { Location: to, 'Cache-Control': 'no-store', 'Strict-Transport-Security': HSTS } });

const NOT_FOUND = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page introuvable, Randodo</title><link rel="stylesheet" href="/legal.css"></head>
<body><main><h1>Page introuvable</h1><p>Cette adresse n'existe pas, ou plus.</p><p><a href="/">Découvrir Randodo</a> · <a href="/app/">Ouvrir l'appli</a></p></main></body></html>`;

// En-têtes de sécurité, sur toutes les pages.
// CSP : seuls les scripts de ce site s'exécutent. Les scripts écrits dans une page (page de présentation) sont autorisés
// un par un par leur empreinte, calculée ici à chaque envoi : une modification de la page ne casse donc rien.
const HSTS = 'max-age=31536000; includeSubDomains';
function secure(h) {
  h.set('Strict-Transport-Security', HSTS);
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('Permissions-Policy', 'geolocation=(self), camera=(), microphone=(), payment=(), usb=(), interest-cohort=(), browsing-topics=()');
  return h;
}
async function csp(html, env = {}) {
  const dev = String(env.DEV_ORIGINS || '').split(',').map((x) => x.trim()).filter(Boolean).join(' ');
  const hashes = [];
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)) {
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(m[1]));
    hashes.push(`'sha256-${btoa(String.fromCharCode(...new Uint8Array(d)))}'`);
  }
  return ["default-src 'self'", `script-src 'self'${hashes.length ? ' ' + hashes.join(' ') : ''}`, "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https:${dev ? ' ' + dev : ''}`, `connect-src 'self' https:${dev ? ' ' + dev : ''}`, "font-src 'self'", "media-src 'self' blob:", "worker-src 'self'",
    "manifest-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'", ...(dev ? [] : ['upgrade-insecure-requests'])].join('; ');
}
async function htmlResponse(req, html, status, h, env) {
  h.set('Content-Security-Policy', await csp(html, env));
  h.set('X-Frame-Options', 'DENY');
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  return new Response(req.method === 'HEAD' ? null : html, { status, headers: h });
}
const notFound = (req, env) => htmlResponse(req, NOT_FOUND, 404, secure(new Headers({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' })), env);

// Aperçu des liens partagés (Messages, WhatsApp…) : titre, description et photo du lieu ou de la rando,
// tirés des fichiers publiés de l'appli. Le crédit de la photo accompagne la description (licences Creative Commons).
const escH = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LV_FR = { facile: 'facile', moyenne: 'moyen', difficile: 'difficile' };
async function preview(env, html, search) {
  const q = new URLSearchParams(search);
  const slug = String(q.get('lieu') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 80);
  if (!slug) return html;
  const src = env.PAGES_ORIGIN || ORIGIN;
  const get = async (path, ttl) => { try { const r = await fetch(src + path, { cf: { cacheEverything: true, cacheTtl: ttl } }); return r.ok ? r : null; } catch { return null; } };
  const hr = await get(`/data/hikes/${slug}.json`, 3600);
  let d = null;
  try { d = hr ? await hr.json() : null; } catch { d = null; }
  if (!d || !Array.isArray(d.hikes) || !d.hikes.length || !d.hikes[0].place) return html;
  const place = d.hikes[0].place, n = parseInt(q.get('rando') || '', 10);
  const h = n > 0 ? d.hikes.find((x) => x.id === `${slug}-${n}`) : null;
  // Même arrondi que dans l'appli (5 minutes).
  const dur = (min) => { const hh = Math.floor(min / 60), mm = Math.round((min % 60) / 5) * 5; return mm === 60 ? `${hh + 1} h` : !hh ? `${mm} min` : `${hh} h${mm ? ' ' + String(mm).padStart(2, '0') : ''}`; };
  const title = h ? (h.title.toLowerCase().includes(String(place.name).toLowerCase()) ? h.title : `${h.title}, ${place.name}`) : `${place.name}, ${d.hikes.length} randonnées`;
  let desc = h ? `${(h.meters / 1000).toFixed(1).replace('.', ',')} km, ${Math.round(h.up || 0)} m de montée, ${dur(h.minutes || 0)} de marche, niveau ${LV_FR[h.level] || h.level}. À suivre même sans réseau avec Randodo.`
    : `${d.hikes.length} randonnées sur place, de la plus facile à la plus sportive, à suivre même sans réseau avec Randodo.`;
  let img = `${HOST}/app/icons/icon-512.png`;
  const ph = await get('/data/photos.js', 3600);
  if (ph) {
    const m = new RegExp(`file: 'photos/${slug}\\.jpg', credit: '((?:[^'\\\\]|\\\\.)*)'`).exec(await ph.text());
    if (m) { img = `${HOST}/app/photos/${slug}.jpg`; desc += ` Photo : ${m[1].replace(/\\'/g, "'")}.`; }
  }
  const url = `${HOST}/app/?lieu=${slug}${h ? '&rando=' + n : ''}`;
  const tags = `<meta property="og:type" content="website"><meta property="og:site_name" content="Randodo"><meta property="og:locale" content="fr_FR">`
    + `<meta property="og:title" content="${escH(title)}"><meta property="og:description" content="${escH(desc)}"><meta property="og:image" content="${escH(img)}">`
    + `<meta property="og:url" content="${escH(url)}"><meta name="twitter:card" content="summary_large_image">`;
  return html.replace(/<title>[^<]*<\/title>/, `<title>${escH(title)}, Randodo</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${escH(desc)}">`)
    .replace('</head>', tags + '\n</head>');
}

// Relais Wikimedia (photos et descriptions des lieux OpenStreetMap hors catalogue). Le téléphone ne contacte plus
// les serveurs américains de la Wikimedia Foundation : le serveur fait la demande à sa place, sans transmettre
// l'adresse IP, les cookies ni l'en-tête Referer du visiteur. Seules ces adresses Wikimedia sont relayées.
const WM_API = { fr: 'https://fr.wikipedia.org/w/api.php', de: 'https://de.wikipedia.org/w/api.php', en: 'https://en.wikipedia.org/w/api.php', commons: 'https://commons.wikimedia.org/w/api.php', wd: 'https://query.wikidata.org/sparql' };
const WM_UA = 'Randodo/3 (https://randodo.dlichtenauer.fr; d@dlichtenauer.fr) Cloudflare-Worker';
async function wikimedia(req, env, ctx, url) {
  if (req.method !== 'GET') return new Response('Méthode non permise', { status: 405 });
  const rest = url.pathname.slice('/api/wm/'.length);
  let target, image = false;
  if (WM_API[rest]) {
    const q = url.searchParams;
    if (rest === 'wd') { if (!/^SELECT /i.test(q.get('query') || '') || (q.get('query') || '').length > 4000) return new Response('Requête refusée', { status: 400 }); }
    else if (q.get('action') !== 'query') return new Response('Requête refusée', { status: 400 });
    target = WM_API[rest] + url.search;
  } else if (/^file\/[^/]{1,240}$/.test(rest)) {
    const w = Math.min(1280, Math.max(60, parseInt(url.searchParams.get('width') || '360', 10) || 360));
    target = 'https://commons.wikimedia.org/wiki/Special:FilePath/' + rest.slice(5) + '?width=' + w; image = true;
  } else if (/^(up|th)\/wikipedia\/[a-z-]+\/[a-zA-Z0-9%_.,()'~!/+-]{3,400}$/.test(rest)) {
    target = (rest.startsWith('th/') ? 'https://thumb.wikimedia.org/' : 'https://upload.wikimedia.org/') + rest.slice(3); image = true;
  } else return new Response('Adresse inconnue', { status: 404 });
  const cache = caches.default, key = new Request(url.toString());
  const hit = await cache.match(key);
  if (hit) return hit;
  // Limite large par adresse (300 par minute) : le relais ne doit pas servir à épuiser le quota du serveur.
  if (env.RL_WM) {
    const { success } = await env.RL_WM.limit({ key: 'wm:' + (req.headers.get('CF-Connecting-IP') || 'local') });
    if (!success) return new Response('Trop de demandes, réessaie dans une minute.', { status: 429 });
  }
  let r;
  try { r = await fetch(target, { headers: { 'User-Agent': WM_UA, Accept: image ? 'image/*' : 'application/json, application/sparql-results+json' }, redirect: 'follow', cf: { cacheEverything: true, cacheTtl: 86400 } }); }
  catch { return new Response('Wikimedia injoignable', { status: 502 }); }
  const final = new URL(r.url || target);
  const okHost = /^(upload|commons|thumb)\.wikimedia\.org$|^(fr|de|en)\.wikipedia\.org$|^query\.wikidata\.org$/.test(final.hostname);
  const type = r.headers.get('Content-Type') || '';
  if (!r.ok || !okHost || (image ? !/^image\/(jpeg|png|webp|gif)/.test(type) : !/json/.test(type))) return new Response('Introuvable', { status: r.ok ? 502 : r.status, headers: { 'Cache-Control': 'no-store' } });
  const len = Number(r.headers.get('Content-Length') || 0);
  if (len > 5e6) return new Response('Trop lourd', { status: 413 });
  const h = new Headers({ 'Content-Type': type, 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'same-origin', ...cors(req, env) });
  const res = new Response(r.body, { status: 200, headers: h });
  ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}

// PAGES_ORIGIN : seulement pour les essais en local (sinon GitHub Pages).
async function relay(req, env, path, search) {
  const fresh = /\.(html|webmanifest)$|\/sw\.js$/.test(path);
  const r = await fetch((env.PAGES_ORIGIN || ORIGIN) + path + search, { cf: { cacheEverything: true, cacheTtl: fresh ? 0 : 300 } });
  if (r.status === 404 && !path.startsWith('/site/')) return notFound(req, env);
  const h = new Headers(r.headers);
  for (const k of ['x-github-request-id', 'x-served-by', 'x-cache', 'x-cache-hits', 'x-timer', 'x-fastly-request-id', 'via', 'x-proxy-cache', 'access-control-allow-origin']) h.delete(k);
  secure(h);
  if (fresh) h.set('Cache-Control', 'no-cache');
  if (/text\/html/.test(h.get('Content-Type') || '') && r.ok) {
    h.delete('Content-Length'); h.delete('Content-Encoding');
    let html = await r.text();
    if (path === '/index.html' && /(^|[?&])lieu=/.test(search)) html = await preview(env, html, search);
    return htmlResponse(req, html, r.status, h, env);
  }
  return new Response(req.method === 'HEAD' ? null : r.body, { status: r.status, headers: h });
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const path = url.pathname;
    if (path.startsWith('/api/transfert')) return transfer(req, env, url);
    if (path.startsWith('/api/wm/')) return wikimedia(req, env, ctx, url);
    if (path.startsWith('/api/')) return api(req, env, ctx, url, cors(req, env));
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Méthode non permise', { status: 405 });
    const ph = /^\/photo\/([a-z0-9]{16})(\.t)?\.jpg$/.exec(path);
    if (ph) return servePhoto(req, env, ctx, ph[1], !!ph[2]);
    // Liens partagés avant le déménagement de l'appli sous /app/ (?lieu=…, ?tab=…), et invitations de cordée (?cordee=…).
    if (path === '/' && /(^|[?&])(lieu|rando|tab|cordee)=/.test(url.search)) return redirect(HOST + '/app/' + url.search);
    // Lien entre l'appli Android et le site (Digital Asset Links), lu par Android et Google Play.
    if (path === '/.well-known/assetlinks.json') return relay(req, env, '/site/assetlinks.json', '');
    if (SITE[path]) return relay(req, env, SITE[path], '');
    if (/^\/(mentions-legales|confidentialite|conditions|suppression-des-donnees)\/$/.test(path)) return redirect(HOST + path.slice(0, -1), 301);
    if (path === '/app') return redirect(HOST + '/app/' + url.search, 301);
    if (path.startsWith('/app/')) {
      let p = path.slice(4);
      if (p.endsWith('/')) p += 'index.html';
      return relay(req, env, p, url.search);
    }
    if (OLD_APP.test(path)) return redirect(HOST + '/app' + path + url.search, 301);
    return notFound(req, env);
  },
  // Ménage quotidien de la base communauté (durées de conservation annoncées dans la politique de confidentialité).
  async scheduled(event, env, ctx) { ctx.waitUntil(purge(env)); },
};
