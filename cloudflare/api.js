// Randodo : API de la communauté (profils, cordées, sorties, avis publics, photos, signalements).
// Données dans deux bases D1 créées dans la juridiction UE : DB (tout sauf les fichiers photo) et PHOTOS (les fichiers).
// Identité : une clé tirée au hasard par le téléphone, envoyée en « Authorization: Bearer … ».
// Le serveur ne garde que son empreinte ; l'identifiant public d'un membre est une autre empreinte, courte.

// Version des conditions d'utilisation à avoir acceptée pour publier (la même que dans l'appli).
export const TERMS = '2026-12-30.1';
const TAGS = new Set(['bon', 'boue', 'neige', 'arbres', 'balisage', 'ferme', 'monde', 'parking']);
export const REASONS = {
  insulte: 'Contenu insultant, haineux ou harcèlement',
  sexuel: 'Contenu sexuel ou choquant, ou mineur exposé',
  perso: 'Personne reconnaissable ou informations personnelles sans accord',
  faux: 'Information fausse ou dangereuse',
  droit: 'Contenu qui ne lui appartient pas (droit d\'auteur)',
  spam: 'Spam ou publicité',
  autre: 'Autre raison',
};
// Signalements qui retirent la photo (ou, pour « sexuel », la sortie) dès le premier, en attendant l'examen.
const URGENT_PHOTO = new Set(['sexuel', 'perso']);
const URGENT_SORTIE = new Set(['sexuel']);
const AUTO_HIDE = 3; // signalements distincts qui retirent un contenu en attendant l'examen
const PENDING = 'Retiré en attendant l\'examen d\'un signalement par l\'éditeur. Pour donner ta version, écris depuis Réglages, « Un souci, une idée ? ».';
const LIMITS = { cordees: 10, membres: 50, photos: 3, jour: { sortie: 60, photo: 12, report: 20, cordee: 5, join: 20, bravo: 200, nom: 10 } };
const PHOTO_CAP = 450e6;   // la base des photos fait 500 Mo au plus en offre gratuite
const MAX_FULL = 600000, MAX_THUMB = 120000;

class E extends Error { constructor(status, message, code) { super(message); this.status = status; this.code = code; } }

const enc = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
export const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const ALPHA = 'abcdefghijkmnpqrstuvwxyz23456789';
const rid = (n = 12) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => ALPHA[x & 31]).join('');
const CODE_ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sans 0/O ni 1/I/L
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (x) => CODE_ALPHA[x % CODE_ALPHA.length]).join('');
const now = () => new Date().toISOString();
const today = () => now().slice(0, 10);
// Texte propre : sans caractères de contrôle, espaces resserrés, longueur bornée.
const text = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
const num = (v, lo, hi) => { const n = Number(v); return v === null || v === '' || v === undefined || !Number.isFinite(n) ? null : Math.min(hi, Math.max(lo, n)); };
export const norm = (n) => String(n || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s);

export const memberId = async (key) => (await sha('randodo:' + key)).slice(0, 12);
export const keyHash = (key) => sha('randodo-key:' + key);

async function readJson(req) {
  const t = await req.text();
  if (t.length > 65536) throw new E(413, 'Requête trop volumineuse');
  if (!t) return {};
  try { const d = JSON.parse(t); return d && typeof d === 'object' ? d : {}; } catch { throw new E(400, 'Requête illisible'); }
}

async function auth(req, env, required = true) {
  const m = /^Bearer ([A-Za-z0-9_-]{12,100})$/.exec(req.headers.get('Authorization') || '');
  if (!m) { if (required) throw new E(401, 'Profil communauté inconnu', 'profil'); return null; }
  const row = await env.DB.prepare('SELECT * FROM members WHERE key_hash = ?').bind(await keyHash(m[1])).first();
  if (!row && required) throw new E(401, 'Profil communauté inconnu', 'profil');
  if (row) row._key = m[1];
  return row || null;
}
const writer = (m) => {
  if (m.banned) throw new E(403, String(m.banned).startsWith('Profil exclu') ? m.banned : 'Ton profil a été exclu de la communauté : ' + m.banned);
  if (m.terms !== TERMS) throw new E(428, 'Accepte les conditions d\'utilisation pour continuer', 'conditions');
};
const isAdmin = (env, m) => !!m && String(env.ADMINS || '').split(',').map((s) => s.trim()).filter(Boolean).includes(m.id);

// Journal d'identification des contributions (art. 6 LCEN et décret n° 2021-1362) : pour chaque création,
// modification ou suppression d'un contenu, l'identifiant du contenu, l'opération, la date, l'identifiant public
// et le pseudo de l'auteur, l'adresse IP de connexion et le protocole. Gardé 1 an (purge), lu seulement sur
// réquisition judiciaire, jamais montré dans l'appli. Voir docs/rgpd/registre.md.
async function idlog(env, req, m, op, kind, target, who) {
  try {
    const ip = (req && req.headers.get('CF-Connecting-IP')) || '';
    const proto = (req && req.cf && req.cf.httpProtocol) || 'HTTP';
    await env.DB.prepare('INSERT INTO idlog (at, op, kind, target, member, who, ip, proto) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(now(), op, kind, String(target || ''), m ? m.id : '', String(who ?? (m ? m.who : '')), ip.slice(0, 64), String(proto).slice(0, 16) + '+TLS').run();
  } catch (err) { console.error('idlog', String(err)); }
}
// Interrupteur de l'espace public (avis et photos visibles de tous). Variable ESPACE_PUBLIC = "off" pour le couper :
// rien n'est effacé, les avis publics et leurs photos sont simplement cachés et plus rien ne peut être publié.
// Les cordées ne sont pas touchées.
export const publicOn = (env) => String(env.ESPACE_PUBLIC || 'on').toLowerCase() !== 'off';
const CLOSED = 'L\'espace public est fermé pour l\'instant : partage ta sortie avec tes cordées.';

async function bump(env, mid, what) {
  const r = await env.DB.prepare('INSERT INTO usage (member, day, what, n) VALUES (?1, ?2, ?3, 1) ON CONFLICT(member, day, what) DO UPDATE SET n = n + 1 RETURNING n')
    .bind(mid, today(), what).first();
  if (r && r.n > LIMITS.jour[what]) throw new E(429, 'Limite du jour atteinte, réessaie demain.');
}
async function touch(env, m) {
  if (String(m.seen).slice(0, 10) !== today()) await env.DB.prepare('UPDATE members SET seen = ? WHERE id = ?').bind(now(), m.id).run();
}

const pubMember = (m, withFaits) => ({ id: m.id, who: m.who, grade: m.grade || '', lieux: m.lieux || 0, since: String(m.since || '').slice(0, 10), ...(withFaits ? { faits: m.faits || '' } : {}) });

// ---------- Profil ----------
async function nameFree(env, who, selfId) {
  const r = await env.DB.prepare('SELECT id FROM members WHERE who_norm = ?').bind(norm(who)).first();
  return !r || r.id === selfId;
}
function checkName(who) {
  if (who.length < 2) throw new E(400, 'Le pseudo doit faire au moins deux lettres.');
  if (/https?:|www\.|@/.test(who)) throw new E(400, 'Pas de lien ni d\'adresse dans le pseudo.');
}

async function getMe(env, m) {
  if (!m) return { member: null, terms: TERMS, espacePublic: publicOn(env) };
  await touch(env, m);
  const admin = isAdmin(env, m);
  return { member: { ...pubMember(m, true), terms: m.terms, banned: m.banned || null }, cordees: await myCordees(env, m.id), admin, ...(admin ? { inbox: await inbox(env) } : {}), terms: TERMS, espacePublic: publicOn(env), signalements: await myReports(env, m.id) };
}

async function postMe(req, env, m) {
  const d = await readJson(req);
  const who = d.who === undefined ? null : text(d.who, 24);
  if (d.terms !== undefined && d.terms !== TERMS) throw new E(400, 'Conditions d\'utilisation périmées : mets à jour l\'appli.');
  if (m) {
    if (who !== null && who !== m.who) {
      checkName(who);
      await bump(env, m.id, 'nom');
      if (!(await nameFree(env, who, m.id))) throw new E(409, 'Nom déjà pris, veuillez en choisir un autre.', 'pris');
      await env.DB.prepare('UPDATE members SET who = ?, who_norm = ? WHERE id = ?').bind(who, norm(who), m.id).run();
      await idlog(env, req, m, 'modification', 'profil', m.id, who);
    }
    if (d.terms === TERMS && m.terms !== TERMS) await env.DB.prepare('UPDATE members SET terms = ? WHERE id = ?').bind(TERMS, m.id).run();
    return getMe(env, await env.DB.prepare('SELECT * FROM members WHERE id = ?').bind(m.id).first());
  }
  // Nouveau profil : pseudo et conditions obligatoires.
  const key = (/^Bearer ([A-Za-z0-9_-]{12,100})$/.exec(req.headers.get('Authorization') || '') || [])[1];
  if (!key) throw new E(400, 'Appareil non identifié');
  if (!who) throw new E(400, 'Pseudo manquant');
  checkName(who);
  if (d.terms !== TERMS) throw new E(428, 'Accepte les conditions d\'utilisation pour continuer', 'conditions');
  if (env.RL_REG) {
    const ip = req.headers.get('CF-Connecting-IP') || 'local';
    const { success } = await env.RL_REG.limit({ key: 'reg:' + ip });
    if (!success) throw new E(429, 'Trop de tentatives, réessaie dans une minute.');
  }
  if (!(await nameFree(env, who, null))) throw new E(409, 'Nom déjà pris, veuillez en choisir un autre.', 'pris');
  const id = await memberId(key), t = now();
  try {
    await env.DB.prepare('INSERT INTO members (id, key_hash, who, who_norm, since, seen, terms) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(id, await keyHash(key), who, norm(who), t, t, TERMS).run();
  } catch (err) {
    if (/UNIQUE/.test(String(err))) throw new E(409, 'Nom déjà pris, veuillez en choisir un autre.', 'pris');
    throw err;
  }
  await idlog(env, req, { id, who }, 'creation', 'profil', id, who);
  return getMe(env, await env.DB.prepare('SELECT * FROM members WHERE id = ?').bind(id).first());
}

async function progress(req, env, m) {
  const d = await readJson(req);
  const faits = text(d.faits, 20000).split(',').map((s) => s.trim()).filter((s) => /^[a-z0-9-]{1,80}$/.test(s)).slice(0, 2000).join(',');
  await env.DB.prepare('UPDATE members SET grade = ?, lieux = ?, faits = ?, seen = ? WHERE id = ?')
    .bind(text(d.grade, 40), num(d.lieux, 0, 100000) || 0, faits, now(), m.id).run();
  return { ok: true };
}

// Suppression complète d'un membre et de tout ce qu'il a publié.
export async function deleteMember(env, id) {
  const DB = env.DB;
  const photos = (await DB.prepare('SELECT id FROM photos WHERE member = ?').bind(id).all()).results.map((p) => p.id);
  const owned = (await DB.prepare('SELECT id FROM cordees WHERE owner = ?').bind(id).all()).results;
  for (const c of owned) await handOver(env, c.id, id);
  await DB.batch([
    DB.prepare('UPDATE sorties SET bravos = MAX(0, bravos - 1) WHERE id IN (SELECT sortie FROM bravos WHERE member = ?1)').bind(id),
    DB.prepare('DELETE FROM bravos WHERE member = ?1 OR sortie IN (SELECT id FROM sorties WHERE member = ?1)').bind(id),
    DB.prepare('DELETE FROM cordee_members WHERE member = ?1').bind(id),
    DB.prepare('DELETE FROM photos WHERE member = ?1').bind(id),
    DB.prepare('DELETE FROM sorties WHERE member = ?1').bind(id),
    DB.prepare('DELETE FROM reports WHERE author = ?1 OR (reporter = ?1 AND status <> \'ouvert\')').bind(id),
    DB.prepare('UPDATE reports SET reporter = \'parti-\' || id WHERE reporter = ?1').bind(id),
    DB.prepare('DELETE FROM usage WHERE member = ?1').bind(id),
    DB.prepare('DELETE FROM members WHERE id = ?1').bind(id),
  ]);
  if (photos.length) await env.PHOTOS.prepare('DELETE FROM blobs WHERE id IN (SELECT value FROM json_each(?1))').bind(JSON.stringify(photos)).run();
}

async function exportMe(env, m) {
  const DB = env.DB;
  const [cordees, sorties, photos, bravos, reports, ids] = await DB.batch([
    DB.prepare('SELECT c.name, c.owner = ?1 AS chef, cm.joined FROM cordee_members cm JOIN cordees c ON c.id = cm.cordee WHERE cm.member = ?1').bind(m.id),
    DB.prepare('SELECT date, place_name, lat, lon, title, km, up, minutes, level, rating, note, tags, share, bravos, created, updated, hidden FROM sorties WHERE member = ?1').bind(m.id),
    DB.prepare('SELECT id, sortie, w, h, bytes, created, hidden FROM photos WHERE member = ?1').bind(m.id),
    DB.prepare('SELECT sortie, created FROM bravos WHERE member = ?1').bind(m.id),
    DB.prepare('SELECT kind, target, reason, text, created, status FROM reports WHERE reporter = ?1').bind(m.id),
    DB.prepare('SELECT at, op, kind, target, who, ip, proto FROM idlog WHERE member = ?1 ORDER BY at').bind(m.id),
  ]);
  return {
    app: 'randodo', exportedAt: now(),
    profil: { id: m.id, pseudo: m.who, depuis: m.since, derniereVisite: m.seen, conditionsAcceptees: m.terms, grade: m.grade, lieux: m.lieux, lieuxFaits: m.faits, exclusion: m.banned || null },
    cordees: cordees.results, sorties: sorties.results,
    photos: photos.results.map((p) => ({ ...p, adresse: 'https://randodo.dlichtenauer.fr/photo/' + p.id + '.jpg' })),
    bravosDonnes: bravos.results, signalementsEnvoyes: reports.results,
    journalIdentification: { explication: 'Conservé un an au titre de l\'article 6 de la loi pour la confiance dans l\'économie numérique, communiqué seulement sur réquisition judiciaire.', lignes: ids.results },
  };
}

// ---------- Cordées ----------
async function myCordees(env, mid) {
  const DB = env.DB;
  const [cs, ms] = await DB.batch([
    DB.prepare('SELECT c.id, c.name, c.code, c.owner, c.created, cm.joined FROM cordee_members cm JOIN cordees c ON c.id = cm.cordee WHERE cm.member = ?1 ORDER BY cm.joined').bind(mid),
    DB.prepare('SELECT cm.cordee, cm.joined, m.id, m.who, m.grade, m.lieux, m.faits, m.since FROM cordee_members cm JOIN members m ON m.id = cm.member WHERE cm.cordee IN (SELECT cordee FROM cordee_members WHERE member = ?1) AND m.banned IS NULL').bind(mid),
  ]);
  return cs.results.map((c) => ({
    id: c.id, name: c.name, code: c.code, chef: c.owner === mid, owner: c.owner, created: c.created, joined: c.joined,
    members: ms.results.filter((x) => x.cordee === c.id).map((x) => ({ ...pubMember(x, true), joined: x.joined, chef: x.id === c.owner })).sort((a, b) => (a.joined < b.joined ? -1 : 1)),
  }));
}
async function cordeeOf(env, id, mid) {
  const c = await env.DB.prepare('SELECT c.* FROM cordees c JOIN cordee_members cm ON cm.cordee = c.id AND cm.member = ?2 WHERE c.id = ?1').bind(id, mid).first();
  if (!c) throw new E(404, 'Cordée introuvable, ou tu n\'en fais plus partie');
  return c;
}
async function uniqueCode(env) {
  for (let i = 0; i < 6; i++) { const c = newCode(); if (!(await env.DB.prepare('SELECT 1 FROM cordees WHERE code = ?').bind(c).first())) return c; }
  throw new E(500, 'Code d\'invitation impossible, réessaie');
}
// Le chef s'en va : la cordée passe au membre le plus ancien, ou disparaît si elle est vide.
async function handOver(env, cid, leaving) {
  const next = await env.DB.prepare('SELECT member FROM cordee_members WHERE cordee = ? AND member <> ? ORDER BY joined LIMIT 1').bind(cid, leaving).first();
  if (next) await env.DB.prepare('UPDATE cordees SET owner = ? WHERE id = ?').bind(next.member, cid).run();
  else await env.DB.batch([env.DB.prepare('DELETE FROM cordee_members WHERE cordee = ?').bind(cid), env.DB.prepare('DELETE FROM cordees WHERE id = ?').bind(cid)]);
}
const countMine = async (env, mid) => (await env.DB.prepare('SELECT COUNT(*) AS n FROM cordee_members WHERE member = ?').bind(mid).first()).n;

async function createCordee(req, env, m) {
  writer(m);
  const d = await readJson(req);
  const name = text(d.name, 40);
  if (name.length < 2) throw new E(400, 'Donne un nom à ta cordée.');
  if ((await countMine(env, m.id)) >= LIMITS.cordees) throw new E(409, `Tu fais déjà partie de ${LIMITS.cordees} cordées, c'est le maximum.`);
  await bump(env, m.id, 'cordee');
  const id = rid(10), t = now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO cordees (id, name, code, owner, created) VALUES (?, ?, ?, ?, ?)').bind(id, name, await uniqueCode(env), m.id, t),
    env.DB.prepare('INSERT INTO cordee_members (cordee, member, joined) VALUES (?, ?, ?)').bind(id, m.id, t),
  ]);
  await idlog(env, req, m, 'creation', 'cordee', id);
  return { cordees: await myCordees(env, m.id), id };
}
async function joinCordee(req, env, m) {
  writer(m);
  const d = await readJson(req);
  const code = String(d.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!/^[A-Z2-9]{6}$/.test(code)) throw new E(400, 'Le code fait 6 lettres et chiffres.');
  await limitIp(req, env, 'join');
  await bump(env, m.id, 'join');
  const c = await env.DB.prepare('SELECT * FROM cordees WHERE code = ?').bind(code).first();
  if (!c) throw new E(404, 'Aucune cordée avec ce code. Vérifie-le, ou demande un nouveau code.');
  if (!(await env.DB.prepare('SELECT 1 FROM cordee_members WHERE cordee = ? AND member = ?').bind(c.id, m.id).first())) {
    const n = (await env.DB.prepare('SELECT COUNT(*) AS n FROM cordee_members WHERE cordee = ?').bind(c.id).first()).n;
    if (n >= LIMITS.membres) throw new E(409, `Cette cordée est complète (${LIMITS.membres} membres).`);
    if ((await countMine(env, m.id)) >= LIMITS.cordees) throw new E(409, `Tu fais déjà partie de ${LIMITS.cordees} cordées, c'est le maximum.`);
    await env.DB.prepare('INSERT INTO cordee_members (cordee, member, joined) VALUES (?, ?, ?)').bind(c.id, m.id, now()).run();
  }
  return { cordees: await myCordees(env, m.id), id: c.id, name: c.name };
}
async function editCordee(req, env, m, id) {
  const c = await cordeeOf(env, id, m.id);
  if (c.owner !== m.id) throw new E(403, 'Seul le chef de cordée peut faire ça.');
  const d = await readJson(req);
  if (d.name !== undefined) {
    const name = text(d.name, 40);
    if (name.length < 2) throw new E(400, 'Donne un nom à ta cordée.');
    await env.DB.prepare('UPDATE cordees SET name = ? WHERE id = ?').bind(name, id).run();
    await idlog(env, req, m, 'modification', 'cordee', id);
  }
  if (d.newCode) await env.DB.prepare('UPDATE cordees SET code = ? WHERE id = ?').bind(await uniqueCode(env), id).run();
  return { cordees: await myCordees(env, m.id) };
}
async function leaveCordee(env, m, id) {
  const c = await cordeeOf(env, id, m.id);
  await env.DB.prepare('DELETE FROM cordee_members WHERE cordee = ? AND member = ?').bind(id, m.id).run();
  if (c.owner === m.id) await handOver(env, id, m.id);
  return { cordees: await myCordees(env, m.id) };
}
async function kick(req, env, m, id) {
  const c = await cordeeOf(env, id, m.id);
  if (c.owner !== m.id) throw new E(403, 'Seul le chef de cordée peut faire ça.');
  const d = await readJson(req);
  const who = String(d.member || '');
  if (who === m.id) throw new E(400, 'Pour partir, utilise « Quitter la cordée ».');
  await env.DB.prepare('DELETE FROM cordee_members WHERE cordee = ? AND member = ?').bind(id, who).run();
  return { cordees: await myCordees(env, m.id) };
}

// ---------- Sorties ----------
const SORTIE_COLS = 's.id, s.member, s.local_id, s.date, s.place_key, s.place_name, s.lat, s.lon, s.title, s.km, s.up, s.minutes, s.level, s.rating, s.note, s.tags, s.share, s.bravos, s.created, s.hidden, m.who, m.grade';
async function decorate(env, rows, viewer, admin) {
  if (!rows.length) return [];
  const ids = JSON.stringify(rows.map((r) => r.id));
  const [ph, bv] = await env.DB.batch([
    env.DB.prepare('SELECT id, sortie, w, h, hidden, member FROM photos WHERE sortie IN (SELECT value FROM json_each(?1)) ORDER BY created').bind(ids),
    env.DB.prepare('SELECT sortie FROM bravos WHERE member = ?2 AND sortie IN (SELECT value FROM json_each(?1))').bind(ids, viewer ? viewer.id : ''),
  ]);
  const mine = new Set(bv.results.map((b) => b.sortie));
  return rows.map((r) => {
    const own = !!viewer && r.member === viewer.id;
    return {
      id: r.id, mine: own, ...(own ? { localId: r.local_id } : {}),
      member: { id: r.member, who: r.who, grade: r.grade || '' },
      date: r.date, placeKey: r.place_key, placeName: r.place_name, lat: r.lat, lon: r.lon, title: r.title,
      km: r.km, up: r.up, minutes: r.minutes, level: r.level, rating: r.rating, note: r.note,
      tags: r.tags ? r.tags.split(',') : [], share: r.share, bravos: r.bravos, bravo: mine.has(r.id), created: r.created,
      ...((own || admin) && r.hidden ? { hidden: r.hidden } : {}),
      photos: ph.results.filter((p) => p.sortie === r.id && (!p.hidden || own || admin)).map((p) => ({ id: p.id, w: p.w, h: p.h, ...((own || admin) && p.hidden ? { hidden: p.hidden } : {}) })),
    };
  });
}

async function cordeeFeed(env, m, id, url) {
  await cordeeOf(env, id, m.id);
  const [d, sid] = String(url.searchParams.get('avant') || '').split('|');
  const rows = (await env.DB.prepare(`SELECT ${SORTIE_COLS} FROM sorties s JOIN cordee_members cm ON cm.member = s.member AND cm.cordee = ?1 JOIN members m ON m.id = s.member
      WHERE (s.hidden IS NULL OR s.member = ?2) AND m.banned IS NULL AND (?3 = '' OR s.date < ?3 OR (s.date = ?3 AND s.id < ?4))
      ORDER BY s.date DESC, s.id DESC LIMIT 30`).bind(id, m.id, d || '', sid || '').all()).results;
  const items = await decorate(env, rows, m, false);
  return { items, next: rows.length === 30 ? rows[29].date + '|' + rows[29].id : null };
}

async function putSortie(req, env, m) {
  writer(m);
  const d = await readJson(req);
  const local = text(d.localId, 40);
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(local)) throw new E(400, 'Sortie sans identifiant');
  const share = d.share === 'public' ? 'public' : 'cordees';
  if (share === 'public' && !publicOn(env)) throw new E(403, CLOSED, 'ferme');
  const placeName = text(d.placeName, 80);
  if (!placeName) throw new E(400, 'Indique le lieu.');
  await bump(env, m.id, 'sortie');
  const tags = [...new Set((Array.isArray(d.tags) ? d.tags : []).map(String).filter((t) => TAGS.has(t)))].join(',');
  const date = isDate(String(d.date || '')) ? d.date : today();
  const lat = num(d.lat, -90, 90), lon = num(d.lon, -180, 180);
  const rating = num(d.rating, 0, 5);
  const t = now();
  const before = await env.DB.prepare('SELECT id, share FROM sorties WHERE member = ? AND local_id = ?').bind(m.id, local).first();
  const r = await env.DB.prepare(`INSERT INTO sorties (id, member, local_id, date, place_key, place_name, lat, lon, title, km, up, minutes, level, rating, note, tags, share, created, updated)
      VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?18)
      ON CONFLICT(member, local_id) DO UPDATE SET date = excluded.date, place_key = excluded.place_key, place_name = excluded.place_name, lat = excluded.lat, lon = excluded.lon,
        title = excluded.title, km = excluded.km, up = excluded.up, minutes = excluded.minutes, level = excluded.level, rating = excluded.rating, note = excluded.note,
        tags = excluded.tags, share = excluded.share, updated = excluded.updated
      RETURNING id`)
    .bind(rid(12), m.id, local, date, /^[a-z0-9-]{1,80}$/.test(String(d.placeKey || '')) ? d.placeKey : null, placeName, lat, lon, text(d.title, 120),
      num(d.km, 0, 1000), num(d.up, 0, 20000), num(d.minutes, 0, 100000) === null ? null : Math.round(num(d.minutes, 0, 100000)), ['facile', 'moyenne', 'difficile', 'expert'].includes(d.level) ? d.level : null,
      rating ? Math.round(rating) : null, text(d.note, 1000), tags, share, t).first();
  // Une sortie qui n'est plus publique perd ses photos (elles ne sont montrées qu'avec un avis public).
  await idlog(env, req, m, before ? 'modification' : 'creation', 'sortie', r.id);
  let removed = 0;
  if (before && before.share === 'public' && share !== 'public') removed = await dropPhotos(env, 'sortie = ?1', before.id);
  return { id: r.id, photosRemoved: removed };
}
async function dropPhotos(env, where, arg) {
  const ids = (await env.DB.prepare(`SELECT id FROM photos WHERE ${where}`).bind(arg).all()).results.map((p) => p.id);
  if (!ids.length) return 0;
  const j = JSON.stringify(ids);
  await env.DB.prepare('DELETE FROM photos WHERE id IN (SELECT value FROM json_each(?1))').bind(j).run();
  await env.PHOTOS.prepare('DELETE FROM blobs WHERE id IN (SELECT value FROM json_each(?1))').bind(j).run();
  return ids.length;
}
async function deleteSortie(req, env, m, local) {
  const s = await env.DB.prepare('SELECT id FROM sorties WHERE member = ? AND local_id = ?').bind(m.id, local).first();
  if (!s) return { ok: true };
  await idlog(env, req, m, 'suppression', 'sortie', s.id);
  await dropPhotos(env, 'sortie = ?1', s.id);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM bravos WHERE sortie = ?').bind(s.id),
    env.DB.prepare('DELETE FROM sorties WHERE id = ?').bind(s.id),
  ]);
  return { ok: true };
}

// ---------- Photos ----------
// JPEG sans métadonnées : on refuse tout bloc EXIF ou XMP (APP1) et IPTC (APP13).
function cleanJpeg(b) {
  if (b.length < 4 || b[0] !== 0xFF || b[1] !== 0xD8 || b[2] !== 0xFF) return false;
  if (b[b.length - 2] !== 0xFF || b[b.length - 1] !== 0xD9) return false; // rien de caché après la fin de l'image
  let i = 2;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xFF) return false;
    const mk = b[i + 1];
    if (mk === 0xD9 || mk === 0xDA) return true; // fin ou début de l'image : plus d'en-têtes après
    if (mk === 0xE1 || mk === 0xED || mk === 0xFE) return false; // EXIF/XMP, IPTC, commentaire
    const len = (b[i + 2] << 8) | b[i + 3];
    if (len < 2) return false;
    i += 2 + len;
  }
  return false;
}
async function addPhoto(req, env, m, local) {
  writer(m);
  const s = await env.DB.prepare('SELECT id, share, hidden FROM sorties WHERE member = ? AND local_id = ?').bind(m.id, local).first();
  if (!s) throw new E(404, 'Sortie introuvable');
  if (s.share !== 'public') throw new E(400, 'Les photos accompagnent seulement les avis publics.');
  if (!publicOn(env)) throw new E(403, CLOSED, 'ferme');
  if (s.hidden) throw new E(403, 'Cette sortie a été retirée par la modération.');
  if ((await env.DB.prepare('SELECT COUNT(*) AS n FROM photos WHERE sortie = ?').bind(s.id).first()).n >= LIMITS.photos) throw new E(409, `${LIMITS.photos} photos au plus par sortie.`);
  const len = Number(req.headers.get('Content-Length') || 0);
  if (len > MAX_FULL + MAX_THUMB + 4096) throw new E(413, 'Photo trop lourde');
  let form;
  try { form = await req.formData(); } catch { throw new E(400, 'Envoi illisible'); }
  const full = form.get('full'), thumb = form.get('thumb');
  if (!full || !thumb || typeof full === 'string' || typeof thumb === 'string') throw new E(400, 'Photo manquante');
  const fb = new Uint8Array(await full.arrayBuffer()), tb = new Uint8Array(await thumb.arrayBuffer());
  if (fb.length > MAX_FULL || tb.length > MAX_THUMB) throw new E(413, 'Photo trop lourde');
  if (!cleanJpeg(fb) || !cleanJpeg(tb)) throw new E(400, 'Photo refusée : réenvoie-la depuis l\'appli à jour.');
  const w = num(form.get('w'), 1, 4000), h = num(form.get('h'), 1, 4000);
  if (!w || !h) throw new E(400, 'Dimensions manquantes');
  const used = (await env.DB.prepare('SELECT COALESCE(SUM(bytes), 0) AS b FROM photos').first()).b;
  if (used + fb.length + tb.length > PHOTO_CAP) throw new E(507, 'Le stockage des photos est plein pour l\'instant. Ton avis est publié sans photo.');
  await bump(env, m.id, 'photo');
  const id = rid(16);
  await env.PHOTOS.prepare('INSERT INTO blobs (id, full, thumb) VALUES (?, ?, ?)').bind(id, fb, tb).run();
  await env.DB.prepare('INSERT INTO photos (id, sortie, member, w, h, bytes, created) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, s.id, m.id, Math.round(w), Math.round(h), fb.length + tb.length, now()).run();
  await idlog(env, req, m, 'creation', 'photo', id);
  return { id, w: Math.round(w), h: Math.round(h) };
}
async function deletePhoto(req, env, m, id) {
  const p = await env.DB.prepare('SELECT id FROM photos WHERE id = ? AND member = ?').bind(id, m.id).first();
  if (p) { await idlog(env, req, m, 'suppression', 'photo', id); await dropPhotos(env, 'id = ?1', id); }
  return { ok: true };
}
// Photo publique : seulement si elle n'est pas retirée et accompagne un avis public visible.
export async function servePhoto(req, env, ctx, id, thumb) {
  if (!publicOn(env)) return new Response('Photo introuvable', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  const cache = caches.default;
  const hit = await cache.match(req);
  if (hit) return hit;
  const nf = () => new Response('Photo introuvable', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  const meta = await env.DB.prepare('SELECT p.hidden AS ph, s.share, s.hidden AS sh, m.banned FROM photos p JOIN sorties s ON s.id = p.sortie JOIN members m ON m.id = p.member WHERE p.id = ?').bind(id).first();
  if (!meta || meta.ph || meta.sh || meta.banned || meta.share !== 'public') return nf();
  const row = await env.PHOTOS.prepare(`SELECT ${thumb ? 'thumb' : 'full'} AS b FROM blobs WHERE id = ?`).bind(id).first();
  if (!row) return nf();
  const res = new Response(new Uint8Array(row.b), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400, s-maxage=600', 'X-Content-Type-Options': 'nosniff', 'Access-Control-Allow-Origin': '*', 'Cross-Origin-Resource-Policy': 'cross-origin' } });
  ctx.waitUntil(cache.put(req, res.clone()));
  return res;
}
async function forget(url) {
  const base = 'https://randodo.dlichtenauer.fr/photo/';
  try { await caches.default.delete(base + url + '.jpg'); await caches.default.delete(base + url + '.t.jpg'); } catch { /* cache local seulement */ }
}

// ---------- Avis publics ----------
async function publicFeed(env, viewer, url) {
  if (!publicOn(env)) return { items: [], next: null, closed: true };
  const q = url.searchParams;
  const lieu = String(q.get('lieu') || ''), lat = num(q.get('lat'), -90, 90), lon = num(q.get('lon'), -180, 180), membre = String(q.get('membre') || '');
  const base = `SELECT ${SORTIE_COLS} FROM sorties s JOIN members m ON m.id = s.member WHERE s.share = 'public' AND s.hidden IS NULL AND m.banned IS NULL`;
  let rows, next = null;
  if (lieu || (lat !== null && lon !== null)) {
    const dl = 0.008, dn = 0.012; // environ 900 m autour du point
    rows = (await env.DB.prepare(`${base} AND (s.place_key = ?1 OR (s.lat BETWEEN ?2 AND ?3 AND s.lon BETWEEN ?4 AND ?5)) ORDER BY s.date DESC, s.created DESC LIMIT 40`)
      .bind(lieu || '-', (lat ?? 999) - dl, (lat ?? 999) + dl, (lon ?? 999) - dn, (lon ?? 999) + dn).all()).results;
  } else if (membre) {
    rows = (await env.DB.prepare(`${base} AND s.member = ?1 ORDER BY s.date DESC LIMIT 40`).bind(membre).all()).results;
  } else {
    const avant = String(q.get('avant') || '');
    rows = (await env.DB.prepare(`${base} AND (?1 = '' OR s.created < ?1) ORDER BY s.created DESC LIMIT 20`).bind(avant).all()).results;
    next = rows.length === 20 ? rows[19].created : null;
  }
  return { items: await decorate(env, rows, viewer, false), next };
}

async function visible(env, viewer, sid) {
  const s = await env.DB.prepare('SELECT s.id, s.member, s.share, s.hidden FROM sorties s JOIN members m ON m.id = s.member WHERE s.id = ? AND m.banned IS NULL').bind(sid).first();
  if (!s || (s.hidden && s.member !== viewer.id)) return null;
  if (s.share === 'public' || s.member === viewer.id) return s;
  const shared = await env.DB.prepare('SELECT 1 FROM cordee_members a JOIN cordee_members b ON a.cordee = b.cordee WHERE a.member = ? AND b.member = ? LIMIT 1').bind(viewer.id, s.member).first();
  return shared ? s : null;
}
async function bravo(req, env, m) {
  if (m.banned) throw new E(403, 'Ton profil a été exclu de la communauté.');
  const d = await readJson(req);
  const s = await visible(env, m, String(d.sortie || ''));
  if (!s) throw new E(404, 'Sortie introuvable');
  if (s.member === m.id) throw new E(400, 'Pas de bravo pour soi-même !');
  await bump(env, m.id, 'bravo');
  const had = await env.DB.prepare('SELECT 1 FROM bravos WHERE sortie = ? AND member = ?').bind(s.id, m.id).first();
  if (d.on && !had) await env.DB.batch([env.DB.prepare('INSERT INTO bravos (sortie, member, created) VALUES (?, ?, ?)').bind(s.id, m.id, now()), env.DB.prepare('UPDATE sorties SET bravos = bravos + 1 WHERE id = ?').bind(s.id)]);
  if (!d.on && had) await env.DB.batch([env.DB.prepare('DELETE FROM bravos WHERE sortie = ? AND member = ?').bind(s.id, m.id), env.DB.prepare('UPDATE sorties SET bravos = MAX(0, bravos - 1) WHERE id = ?').bind(s.id)]);
  const r = await env.DB.prepare('SELECT bravos FROM sorties WHERE id = ?').bind(s.id).first();
  return { bravos: r.bravos, bravo: !!d.on };
}

// ---------- Signalements et modération ----------
async function report(req, env, ctx, m) {
  const d = await readJson(req);
  const kind = ['sortie', 'photo', 'membre'].includes(d.kind) ? d.kind : null;
  const reason = REASONS[d.reason] ? d.reason : null;
  if (!kind || !reason) throw new E(400, 'Signalement incomplet');
  const target = String(d.target || '').slice(0, 40);
  let author = null;
  if (kind === 'sortie') {
    const s = await visible(env, m, target);
    if (!s) throw new E(404, 'Contenu introuvable');
    author = s.member;
  } else if (kind === 'photo') {
    const p = await env.DB.prepare('SELECT p.member, p.sortie FROM photos p WHERE p.id = ?').bind(target).first();
    if (!p || !(await visible(env, m, p.sortie))) throw new E(404, 'Photo introuvable');
    author = p.member;
  } else {
    const x = await env.DB.prepare('SELECT id FROM members WHERE id = ?').bind(target).first();
    if (!x) throw new E(404, 'Membre introuvable');
    author = x.id;
  }
  if (author === m.id) throw new E(400, 'Tu ne peux pas te signaler toi-même.');
  await bump(env, m.id, 'report');
  await env.DB.prepare('INSERT OR IGNORE INTO reports (id, kind, target, author, reporter, reason, text, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(rid(12), kind, target, author, m.id, reason, text(d.text, 600), now()).run();
  const n = (await env.DB.prepare('SELECT COUNT(*) AS n FROM reports WHERE kind = ? AND target = ? AND status = \'ouvert\'').bind(kind, target).first()).n;
  let hidden = false;
  if (kind === 'photo' && (URGENT_PHOTO.has(reason) || n >= AUTO_HIDE)) {
    await env.DB.prepare('UPDATE photos SET hidden = COALESCE(hidden, ?) WHERE id = ?').bind(PENDING, target).run(); hidden = true; await forget(target);
  }
  if (kind === 'sortie' && (URGENT_SORTIE.has(reason) || n >= AUTO_HIDE)) {
    await env.DB.prepare('UPDATE sorties SET hidden = COALESCE(hidden, ?) WHERE id = ?').bind(PENDING, target).run(); hidden = true;
  }
  // Avis sans aucune donnée personnelle (ni pseudo, ni contenu) : seulement quand c'est le premier signalement en attente.
  const open = await env.DB.prepare('SELECT COUNT(DISTINCT kind || target) AS n FROM reports WHERE status = \'ouvert\'').first();
  if (open && open.n === 1) notify(env, ctx, 'Nouveau signalement à examiner dans l\'appli : Réglages, Modération.');
  return { ok: true, hidden };
}

// ---------- Messages de retour, compteur anonyme, idées de la semaine ----------
// Ces trois services passaient par un script Google appelé depuis le téléphone. Ils sont maintenant ici :
// le téléphone ne parle plus qu'à ce serveur (données dans l'UE), et aucune donnée personnelle ne part chez Google.
const MSG_DAY = 300; // messages par jour au plus, tous expéditeurs confondus
async function limitIp(req, env, prefix) {
  if (!env.RL_REG) return;
  const ip = req.headers.get('CF-Connecting-IP') || 'local';
  const { success } = await env.RL_REG.limit({ key: prefix + ':' + ip });
  if (!success) throw new E(429, 'Trop de tentatives, réessaie dans une minute.');
}
// Avis à l'administrateur dans sa feuille Google : un texte fixe, sans aucune donnée personnelle.
function notify(env, ctx, message) {
  if (!env.SCRIPT_URL || !ctx) return;
  ctx.waitUntil(fetch(env.SCRIPT_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'feedback', owner: 'serveur', who: 'Randodo', version: 'serveur', screen: 'avis', message, device: '', key: env.NOTIFY_KEY || '' }) }).catch(() => {}));
}
async function postMessage(req, env, ctx) {
  await limitIp(req, env, 'msg');
  const d = await readJson(req);
  const message = text(d.message, 4000);
  if (message.length < 3) throw new E(400, 'Message trop court');
  const day = await env.DB.prepare('SELECT COUNT(*) AS n FROM messages WHERE created >= ?').bind(today()).first();
  if (day && day.n >= MSG_DAY) throw new E(429, 'Trop de messages aujourd\'hui, réessaie demain.');
  const unread = await env.DB.prepare('SELECT COUNT(*) AS n FROM messages WHERE lu = 0').first();
  await env.DB.prepare('INSERT INTO messages (id, created, who, version, screen, device, message) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(rid(), now(), text(d.who, 40), text(d.version, 20), text(d.screen, 40), text(d.device, 80), message).run();
  if (!unread || !unread.n) notify(env, ctx, 'Nouveau message reçu. À lire dans l\'appli : Réglages, Messages.');
  return { ok: true };
}
// Compteur anonyme : on ne garde que l'empreinte d'un identifiant tiré au hasard par le téléphone (renouvelé chaque année),
// le jour de la première et de la dernière visite, et « solo ou profil ». Ni adresse IP, ni lien avec un profil.
async function ping(req, env) {
  await limitIp(req, env, 'ping');
  const d = await readJson(req);
  const anon = String(d.anon || '');
  if (!/^[a-z0-9]{8,40}$/i.test(anon)) throw new E(400, 'Identifiant invalide');
  const h = (await sha('randodo-anon:' + anon)).slice(0, 24), t = today();
  await env.DB.prepare('INSERT INTO pings (anon, solo, first, seen) VALUES (?1, ?2, ?3, ?3) ON CONFLICT(anon) DO UPDATE SET solo = ?2, seen = ?3')
    .bind(h, d.solo === false ? 0 : 1, t).run();
  return { ok: true };
}
// Compteur coupé dans les réglages : la ligne est effacée aussitôt.
async function unping(req, env) {
  await limitIp(req, env, 'ping');
  const anon = String((await readJson(req)).anon || '');
  if (!/^[a-z0-9]{8,40}$/i.test(anon)) throw new E(400, 'Identifiant invalide');
  await env.DB.prepare('DELETE FROM pings WHERE anon = ?').bind((await sha('randodo-anon:' + anon)).slice(0, 24)).run();
  return { ok: true };
}
// Idées repérées sur le web : lues par le serveur dans la feuille Google (aucune donnée du visiteur n'y part), gardées 6 h.
const IDEA_KEY = 'https://randodo.dlichtenauer.fr/__cache/idees';
const safeLink = (u) => (/^https:\/\/[^\s"'<>]+$/i.test(String(u || '')) ? String(u).slice(0, 500) : '');
async function ideas(env, ctx) {
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const hit = cache ? await cache.match(IDEA_KEY) : null;
  const out = (list, age) => new Response(JSON.stringify({ suggestions: list }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=' + age } });
  if (hit) return out((await hit.json()).suggestions || [], 1800);
  let list = [];
  try {
    if (env.SCRIPT_URL) {
      const r = await fetch(env.SCRIPT_URL + '?action=list', { redirect: 'follow' });
      const j = await r.json();
      list = (Array.isArray(j.suggestions) ? j.suggestions : []).filter((x) => x && x.title).slice(0, 60).map((x) => ({
        title: text(x.title, 140), place: text(x.place, 80), type: /^[a-z]{2,12}$/.test(String(x.type || '')) ? x.type : '', level: ['facile', 'moyenne', 'difficile'].includes(x.level) ? x.level : '',
        km: num(x.km, 0, 200), why: text(x.why, 400), url: safeLink(x.url), source: text(x.source, 60), week: text(x.week, 12),
        lat: num(x.lat, -90, 90), lon: num(x.lon, -180, 180),
      }));
    }
  } catch { list = []; }
  if (cache && list.length) ctx.waitUntil(cache.put(IDEA_KEY, new Response(JSON.stringify({ suggestions: list }), { headers: { 'Cache-Control': 'max-age=21600' } })));
  return out(list, list.length ? 1800 : 120);
}
async function adminMessages(env) {
  const rs = (await env.DB.prepare('SELECT id, created, who, version, screen, device, message, lu FROM messages ORDER BY created DESC LIMIT 200').all()).results;
  return { messages: rs.map((r) => ({ ...r, lu: !!r.lu })) };
}
async function adminStats(env) {
  const d = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
  const q = (sql, ...b) => env.DB.prepare(sql).bind(...b).first();
  const [w, m, s, p] = await Promise.all([
    q('SELECT COUNT(*) AS n FROM pings WHERE seen >= ?', d(7)), q('SELECT COUNT(*) AS n FROM pings WHERE seen >= ?', d(30)),
    q('SELECT COUNT(*) AS n FROM pings WHERE seen >= ? AND solo = 1', d(30)), q('SELECT COUNT(*) AS n FROM members WHERE banned IS NULL'),
  ]);
  return { semaine: w ? w.n : 0, mois: m ? m.n : 0, solo: s ? s.n : 0, profils: p ? p.n : 0 };
}
async function inbox(env) {
  const [a, b] = await Promise.all([
    env.DB.prepare('SELECT COUNT(*) AS n FROM messages WHERE lu = 0').first(),
    env.DB.prepare('SELECT COUNT(DISTINCT kind || target) AS n FROM reports WHERE status = \'ouvert\'').first(),
  ]);
  return { messages: a ? a.n : 0, signalements: b ? b.n : 0 };
}

async function adminReports(env) {
  const DB = env.DB;
  const rs = (await DB.prepare('SELECT kind, target, author, reason, text, created FROM reports WHERE status = \'ouvert\' ORDER BY created DESC LIMIT 200').all()).results;
  const groups = new Map();
  for (const r of rs) {
    const k = r.kind + ':' + r.target;
    if (!groups.has(k)) groups.set(k, { kind: r.kind, target: r.target, author: r.author, reasons: {}, texts: [], last: r.created, count: 0 });
    const g = groups.get(k); g.count++; g.reasons[r.reason] = (g.reasons[r.reason] || 0) + 1; if (r.text) g.texts.push(r.text);
  }
  const list = [...groups.values()];
  for (const g of list) {
    const a = await DB.prepare('SELECT id, who, banned FROM members WHERE id = ?').bind(g.author).first();
    g.authorName = a ? a.who : '?'; g.authorBanned = a ? a.banned : null;
    if (g.kind === 'sortie') {
      const s = await DB.prepare(`SELECT ${SORTIE_COLS} FROM sorties s JOIN members m ON m.id = s.member WHERE s.id = ?`).bind(g.target).first();
      g.content = s ? (await decorate(env, [s], null, true))[0] : null;
    } else if (g.kind === 'photo') {
      const p = await DB.prepare('SELECT p.id, p.sortie, p.hidden, s.place_name, s.date FROM photos p JOIN sorties s ON s.id = p.sortie WHERE p.id = ?').bind(g.target).first();
      g.content = p ? { photo: p.id, hidden: p.hidden, placeName: p.place_name, date: p.date } : null;
    }
  }
  return { reports: list, reasons: REASONS };
}
// Exposé des motifs montré à l'auteur (art. 17 du règlement européen sur les services numériques) : la décision,
// son motif, son fondement et la façon de la contester.
function statement(reason, action) {
  const what = action === 'exclure' ? 'Profil exclu de la communauté' : 'Contenu retiré';
  return `${what} après examen par l'éditeur. Motif : ${reason}. Fondement : conditions d'utilisation de Randodo. Pour contester, écris depuis Réglages, « Un souci, une idée ? », ou à d@dlichtenauer.fr.`.slice(0, 600);
}
// Suivi de ses propres signalements (art. 16 DSA : la personne qui signale est informée de la décision).
async function myReports(env, mid) {
  const rs = (await env.DB.prepare('SELECT kind, reason, created, status, decided FROM reports WHERE reporter = ? ORDER BY created DESC LIMIT 20').bind(mid).all()).results;
  return rs.map((r) => ({ kind: r.kind, reason: REASONS[r.reason] || r.reason, created: String(r.created).slice(0, 10), status: r.status, decided: r.decided ? String(r.decided).slice(0, 10) : null }));
}
async function decide(req, env, admin) {
  const d = await readJson(req);
  const kind = d.kind, target = String(d.target || ''), action = d.action;
  const reason = statement(text(d.reason, 200) || 'Contraire aux conditions d\'utilisation', action);
  const close = (status) => env.DB.prepare('UPDATE reports SET status = ?, decided = ? WHERE kind = ? AND target = ? AND status = \'ouvert\'').bind(status, now(), kind, target).run();
  if (action === 'retirer') {
    if (kind === 'sortie') await env.DB.prepare('UPDATE sorties SET hidden = ? WHERE id = ?').bind(reason, target).run();
    if (kind === 'photo') { await env.DB.prepare('UPDATE photos SET hidden = ? WHERE id = ?').bind(reason, target).run(); await forget(target); }
    await close('retiré');
  } else if (action === 'retablir') {
    if (kind === 'sortie') await env.DB.prepare('UPDATE sorties SET hidden = NULL WHERE id = ?').bind(target).run();
    if (kind === 'photo') await env.DB.prepare('UPDATE photos SET hidden = NULL WHERE id = ?').bind(target).run();
    await close('rejeté');
  } else if (action === 'exclure') {
    const author = kind === 'membre' ? target : (await env.DB.prepare(`SELECT member FROM ${kind === 'photo' ? 'photos' : 'sorties'} WHERE id = ?`).bind(target).first() || {}).member;
    if (!author) throw new E(404, 'Membre introuvable');
    if (author === admin.id) throw new E(400, 'Tu ne peux pas t\'exclure toi-même.');
    await env.DB.batch([
      env.DB.prepare('UPDATE members SET banned = ? WHERE id = ?').bind(reason, author),
      env.DB.prepare('DELETE FROM cordee_members WHERE member = ?').bind(author),
    ]);
    const owned = (await env.DB.prepare('SELECT id FROM cordees WHERE owner = ?').bind(author).all()).results;
    for (const c of owned) await handOver(env, c.id, author);
    await env.DB.prepare('UPDATE reports SET status = \'exclu\', decided = ? WHERE author = ? AND status = \'ouvert\'').bind(now(), author).run();
  } else if (action === 'classer') {
    await close('classé');
  } else throw new E(400, 'Action inconnue');
  return adminReports(env);
}
async function adminPhoto(env, id, thumb) {
  const row = await env.PHOTOS.prepare(`SELECT ${thumb ? 'thumb' : 'full'} AS b FROM blobs WHERE id = ?`).bind(id).first();
  if (!row) throw new E(404, 'Photo introuvable');
  return new Response(new Uint8Array(row.b), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, no-store' } });
}

// Ménage quotidien : profils sans visite depuis deux ans, signalements et messages de plus d'un an,
// compteur anonyme 13 mois après la dernière visite, compteurs d'abus au bout de deux jours.
export async function purge(env) {
  const lim = new Date(Date.now() - 730 * 864e5).toISOString();
  const old = (await env.DB.prepare('SELECT id FROM members WHERE seen < ? LIMIT 4').bind(lim).all()).results;
  for (const m of old) await deleteMember(env, m.id);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM reports WHERE created < ?').bind(new Date(Date.now() - 365 * 864e5).toISOString()),
    env.DB.prepare('DELETE FROM usage WHERE day < ?').bind(new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10)),
    env.DB.prepare('DELETE FROM photos WHERE sortie NOT IN (SELECT id FROM sorties)'),
    env.DB.prepare('DELETE FROM messages WHERE created < ?').bind(new Date(Date.now() - 365 * 864e5).toISOString()),
    env.DB.prepare('DELETE FROM pings WHERE seen < ?').bind(new Date(Date.now() - 395 * 864e5).toISOString().slice(0, 10)),
    env.DB.prepare('DELETE FROM idlog WHERE at < ?').bind(new Date(Date.now() - 365 * 864e5).toISOString()),
  ]);
}

// ---------- Aiguillage ----------
async function route(req, env, ctx, url, p) {
  const M = req.method;
  const [a, b, c] = p;
  if (a === 'nom' && M === 'GET') {
    const me = await auth(req, env, false);
    const who = text(url.searchParams.get('who'), 24);
    return { taken: who.length >= 2 && !(await nameFree(env, who, me ? me.id : null)) };
  }
  if (a === 'public' && M === 'GET') return publicFeed(env, await auth(req, env, false), url);
  if (a === 'messages' && !b && M === 'POST') return postMessage(req, env, ctx);
  if (a === 'ping' && !b && M === 'POST') return ping(req, env);
  if (a === 'ping' && !b && M === 'DELETE') return unping(req, env);
  if (a === 'idees' && !b && M === 'GET') return ideas(env, ctx);
  if (a === 'me' && !b) {
    if (M === 'GET') return getMe(env, await auth(req, env, false));
    if (M === 'POST') return postMe(req, env, await auth(req, env, false));
    if (M === 'DELETE') { const m = await auth(req, env); await idlog(env, req, m, 'suppression', 'profil', m.id); await deleteMember(env, m.id); return { ok: true }; }
  }
  const m = await auth(req, env);
  if (a === 'me' && b === 'export' && M === 'GET') return exportMe(env, m);
  if (a === 'progress' && M === 'POST') return progress(req, env, m);
  if (a === 'cordees') {
    if (!b && M === 'GET') return { cordees: await myCordees(env, m.id) };
    if (!b && M === 'POST') return createCordee(req, env, m);
    if (b === 'join' && M === 'POST') return joinCordee(req, env, m);
    if (b && !c && M === 'POST') return editCordee(req, env, m, b);
    if (b && c === 'leave' && M === 'POST') return leaveCordee(env, m, b);
    if (b && c === 'kick' && M === 'POST') return kick(req, env, m, b);
    if (b && c === 'feed' && M === 'GET') return cordeeFeed(env, m, b, url);
  }
  if (a === 'sorties') {
    if (!b && M === 'PUT') return putSortie(req, env, m);
    if (b && !c && M === 'DELETE') return deleteSortie(req, env, m, b);
    if (b && c === 'photos' && M === 'POST') return addPhoto(req, env, m, b);
  }
  if (a === 'photos' && b && M === 'DELETE') return deletePhoto(req, env, m, b);
  if (a === 'bravo' && M === 'POST') return bravo(req, env, m);
  if (a === 'report' && M === 'POST') return report(req, env, ctx, m);
  if (a === 'admin') {
    if (!isAdmin(env, m)) throw new E(403, 'Réservé à la modération');
    if (b === 'reports' && M === 'GET') return adminReports(env);
    if (b === 'decide' && M === 'POST') return decide(req, env, m);
    if (b === 'photo' && c && M === 'GET') return adminPhoto(env, c.replace(/\.t$/, ''), c.endsWith('.t'));
    if (b === 'messages' && !c && M === 'GET') return adminMessages(env);
    if (b === 'messages' && c && M === 'POST') { await env.DB.prepare('UPDATE messages SET lu = 1 WHERE id = ?').bind(c).run(); return { ok: true, inbox: await inbox(env) }; }
    if (b === 'messages' && c && M === 'DELETE') { await env.DB.prepare('DELETE FROM messages WHERE id = ?').bind(c).run(); return { ok: true, inbox: await inbox(env) }; }
    if (b === 'stats' && M === 'GET') return adminStats(env);
  }
  throw new E(404, 'Adresse inconnue');
}

export async function api(req, env, ctx, url, headers) {
  const J = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  try {
    let p;
    try { p = url.pathname.replace(/\/+$/, '').split('/').slice(2).map(decodeURIComponent); } catch { return J({ error: 'Adresse illisible', code: null }, 400); }
    const r = await route(req, env, ctx, url, p);
    if (r instanceof Response) { for (const [k, v] of Object.entries(headers)) r.headers.set(k, v); return r; }
    return J(r);
  } catch (e) {
    if (e instanceof E) return J({ error: e.message, code: e.code || null }, e.status);
    console.error(e && e.stack || e);
    return J({ error: 'Erreur du serveur, réessaie plus tard' }, 500);
  }
}
