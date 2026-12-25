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
const json = (req, data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors(req) } });

function newCode() {
  const b = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(b, (x) => ALPHABET[x % ALPHABET.length]).join('');
}

async function transfer(req, env, url) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  const code = (url.pathname.split('/')[3] || '').toUpperCase();
  if (req.method === 'POST' && !code) {
    const len = Number(req.headers.get('Content-Length') || 0);
    if (len > MAX_BYTES) return json(req, { error: 'Données trop volumineuses' }, 413);
    const body = await req.text();
    if (body.length > MAX_BYTES) return json(req, { error: 'Données trop volumineuses' }, 413);
    try { const d = JSON.parse(body); if (!d || d.app !== 'randodo') throw 0; } catch { return json(req, { error: 'Format inconnu' }, 400); }
    let c = newCode();
    for (let i = 0; i < 4 && (await env.TRANSFER.get(c)); i++) c = newCode();
    await env.TRANSFER.put(c, body, { expirationTtl: TTL });
    return json(req, { code: c, expiresIn: TTL });
  }
  if (!/^[A-Z2-9]{6}$/.test(code)) return json(req, { error: 'Code invalide' }, 400);
  if (req.method === 'GET') {
    const v = await env.TRANSFER.get(code);
    if (!v) return json(req, { error: 'Code inconnu ou expiré' }, 404);
    return new Response(v, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...cors(req) } });
  }
  if (req.method === 'DELETE') { await env.TRANSFER.delete(code); return json(req, { ok: true }); }
  return json(req, { error: 'Méthode non permise' }, 405);
}

const redirect = (to, status = 302) => new Response(null, { status, headers: { Location: to, 'Cache-Control': 'no-store' } });

const NOT_FOUND = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page introuvable, Randodo</title><link rel="stylesheet" href="/legal.css"></head>
<body><main><h1>Page introuvable</h1><p>Cette adresse n'existe pas, ou plus.</p><p><a href="/">Découvrir Randodo</a> · <a href="/app/">Ouvrir l'appli</a></p></main></body></html>`;

async function relay(req, path, search) {
  const fresh = /\.(html|webmanifest)$|\/sw\.js$/.test(path);
  const r = await fetch(ORIGIN + path + search, { cf: { cacheEverything: true, cacheTtl: fresh ? 0 : 300 } });
  if (r.status === 404 && !path.startsWith('/site/')) return new Response(NOT_FOUND, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' } });
  const h = new Headers(r.headers);
  for (const k of ['x-github-request-id', 'x-served-by', 'x-cache', 'x-cache-hits', 'x-timer', 'x-fastly-request-id', 'via', 'x-proxy-cache', 'access-control-allow-origin']) h.delete(k);
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('Permissions-Policy', 'geolocation=(self), camera=(), microphone=(), interest-cohort=()');
  if (fresh) h.set('Cache-Control', 'no-cache');
  return new Response(req.method === 'HEAD' ? null : r.body, { status: r.status, headers: h });
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const path = url.pathname;
    if (path.startsWith('/api/transfert')) return transfer(req, env, url);
    if (path.startsWith('/api/')) return api(req, env, ctx, url, cors(req, env));
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Méthode non permise', { status: 405 });
    const ph = /^\/photo\/([a-z0-9]{16})(\.t)?\.jpg$/.exec(path);
    if (ph) return servePhoto(req, env, ctx, ph[1], !!ph[2]);
    // Liens partagés avant le déménagement de l'appli sous /app/ (?lieu=…, ?tab=…), et invitations de cordée (?cordee=…).
    if (path === '/' && /(^|[?&])(lieu|rando|tab|cordee)=/.test(url.search)) return redirect(HOST + '/app/' + url.search);
    if (SITE[path]) return relay(req, SITE[path], '');
    if (/^\/(mentions-legales|confidentialite|conditions|suppression-des-donnees)\/$/.test(path)) return redirect(HOST + path.slice(0, -1), 301);
    if (path === '/app') return redirect(HOST + '/app/' + url.search, 301);
    if (path.startsWith('/app/')) {
      let p = path.slice(4);
      if (p.endsWith('/')) p += 'index.html';
      return relay(req, p, url.search);
    }
    if (OLD_APP.test(path)) return redirect(HOST + '/app' + path + url.search, 301);
    return new Response(req.method === 'HEAD' ? null : NOT_FOUND, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' } });
  },
  // Ménage quotidien de la base communauté (durées de conservation annoncées dans la politique de confidentialité).
  async scheduled(event, env, ctx) { ctx.waitUntil(purge(env)); },
};
