// Randodo sur randodo.dlichtenauer.fr : relais vers le site publié par GitHub Pages,
// pour que chaque mise à jour poussée sur GitHub arrive toute seule ici,
// plus le service de code de transfert qui fait passer les données de l'ancienne adresse à la nouvelle.
const ORIGIN = 'https://lichtenauerd.github.io/randodo';
const OLD_SITE = 'https://lichtenauerd.github.io';
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sans 0/O ni 1/I/L, pour éviter les confusions à la saisie
const TTL = 72 * 3600; // un code vit 72 h au plus, puis Cloudflare l'efface
const MAX_BYTES = 8 * 1024 * 1024;

const cors = (req) => {
  const o = req.headers.get('Origin');
  const allowed = o === OLD_SITE || o === 'https://randodo.dlichtenauer.fr';
  return allowed ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' } : { Vary: 'Origin' };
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

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/transfert')) return transfer(req, env, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Méthode non permise', { status: 405 });
    let path = url.pathname;
    if (path.endsWith('/')) path += 'index.html';
    const fresh = /\.(html|webmanifest)$|\/sw\.js$/.test(path);
    const r = await fetch(ORIGIN + path + url.search, { cf: { cacheEverything: true, cacheTtl: fresh ? 0 : 300 } });
    const h = new Headers(r.headers);
    for (const k of ['x-github-request-id', 'x-served-by', 'x-cache', 'x-cache-hits', 'x-timer', 'x-fastly-request-id', 'via', 'x-proxy-cache', 'access-control-allow-origin']) h.delete(k);
    h.set('X-Content-Type-Options', 'nosniff');
    h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    h.set('Permissions-Policy', 'geolocation=(self), camera=(), microphone=(), interest-cohort=()');
    if (fresh) h.set('Cache-Control', 'no-cache');
    return new Response(req.method === 'HEAD' ? null : r.body, { status: r.status, headers: h });
  },
};
