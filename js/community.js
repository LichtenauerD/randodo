// Communauté : profil, cordées (groupes privés), avis publics avec état du sentier et photos, bravos,
// signalements et modération. Serveur : randodo.dlichtenauer.fr/api (Cloudflare, données dans l'UE).
// Rien n'est envoyé sans profil, et rien n'est public sans la case « Publier pour tout le monde ».
import { CONFIG, TYPES } from './config.js';
import { store, bus } from './state.js';
import { kv, settings, esc, toast, slugOf, fmtDur } from './util.js';
import { openModal, closeModal, navigate, askOtherName } from './pages.js';
import { openPlace, frDate } from './sheet.js';
import { gradeOf, dodoSvg, GRADES } from './grades.js';
import { SITES } from './places.js';
import { SECTORS, sectorOf } from './objectifs.js';
import { GROUPS } from './home.js';
import { glyph } from './map.js';
import { barButton, holdToConfirm } from './motion.js';
import { LEGAL, SITE_URL } from './share.js';

const $ = (s, r = document) => r.querySelector(s);
const LVC = { facile: 'var(--facile)', moyenne: 'var(--moyenne)', difficile: 'var(--difficile)' };
const lvDot = (l) => (l && LVC[l] ? `<i class="lvdot" style="background:${LVC[l]}"></i>` : '');

// ---------- Réglages de base ----------
export const apiBase = () => String(settings.get('apiBase', '') || CONFIG.api || '').replace(/\/$/, '');
export const photoUrl = (id, thumb) => apiBase().replace(/\/api$/, '') + '/photo/' + id + (thumb ? '.t' : '') + '.jpg';
// Choix fait au tutoriel ou dans Réglages : 'oui' (profil communauté), 'non' (solo), vide (pas encore choisi).
export const communityChoice = () => settings.get('community', '');
export const hasProfile = () => communityChoice() === 'oui' && !!apiBase();
export function deviceKey() {
  let k = settings.get('deviceKey', '');
  if (!k) { k = [...crypto.getRandomValues(new Uint8Array(18))].map((b) => b.toString(16).padStart(2, '0')).join(''); settings.set('deviceKey', k); }
  return k;
}
// Identifiant public de ce téléphone dans la communauté : une empreinte de la clé, qui ne permet pas d'agir à sa place.
export async function myId(key = deviceKey()) {
  try {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('randodo:' + key)));
    return [...h.slice(0, 6)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch { return null; }
}

// Version des conditions d'utilisation (la même côté serveur). Si elles changent sur un point important,
// on change la version : la question revient avant le prochain partage.
export const TERMS_V = '2026-12-30.1';
export const TAGS = { bon: 'Sentier en bon état', boue: 'Boue', neige: 'Neige ou glace', arbres: 'Arbres tombés', balisage: 'Balisage effacé', ferme: 'Fermé ou dévié', monde: 'Beaucoup de monde', parking: 'Parking plein' };
const TAG_TONE = { bon: 'ok', ferme: 'bad' };
const REASONS = {
  insulte: 'Contenu insultant, haineux ou harcèlement',
  sexuel: 'Contenu sexuel ou choquant, ou mineur exposé',
  perso: 'Personne reconnaissable ou informations personnelles sans accord',
  faux: 'Information fausse ou dangereuse',
  droit: 'Contenu qui ne lui appartient pas (droit d\'auteur)',
  spam: 'Spam ou publicité',
  autre: 'Autre raison',
};

class Cancel extends Error { constructor() { super('annulé'); this.cancel = true; } }
export const isCancel = (e) => !!(e && e.cancel);

// ---------- Appels au serveur ----------
export async function call(method, path, body, { auth = true, key, timeout = 20000 } = {}) {
  const h = {};
  if (auth) h.Authorization = 'Bearer ' + (key || deviceKey());
  let b = body;
  if (body !== undefined && !(body instanceof FormData)) { b = JSON.stringify(body); h['Content-Type'] = 'application/json'; }
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(apiBase() + path, { method, headers: h, body: b, signal: ctl.signal, cache: 'no-store' });
    let j = null;
    try { j = await r.json(); } catch { /* réponse vide */ }
    if (!r.ok) { const e = new Error((j && j.error) || 'HTTP ' + r.status); e.status = r.status; e.code = j && j.code; throw e; }
    return j;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('le serveur ne répond pas');
    if (e instanceof TypeError) throw new Error('pas de réseau');
    throw e;
  } finally { clearTimeout(t); }
}
// Écriture : si le serveur demande d'accepter les conditions ou ne connaît pas encore le profil, on règle ça et on recommence.
async function write(method, path, body) {
  try { return await call(method, path, body); } catch (e) {
    if (e.status === 428) { if (!(await ensureTerms(true))) throw new Cancel(); await call('POST', '/me', { terms: TERMS_V }); return call(method, path, body); }
    if (e.status === 401 && e.code === 'profil') { await ensureProfile(); return call(method, path, body); }
    throw e;
  }
}

// ---------- Profil ----------
let ME = null;
// L'espace public (avis et photos visibles de tous) peut être fermé par l'éditeur : l'appli ne le propose plus.
export function publicOpen() { return !ME || ME.espacePublic !== false; }
export async function cachedMe() {
  if (!ME) { const c = await kv.get('cmMe'); if (c && c.key === (await myId())) ME = c; }
  return ME;
}
// Plusieurs rafraîchissements peuvent se croiser : seule la réponse la plus récente compte.
let meSeq = 0;
export async function refreshMe() {
  if (!apiBase()) return null;
  const n = ++meSeq;
  const j = await call('GET', '/me', undefined, { auth: true });
  const fresh = { ...j, key: await myId(), t: Date.now() };
  if (n === meSeq) { ME = fresh; await kv.set('cmMe', ME); bus.emit('inbox', inboxCount()); }
  return n === meSeq ? ME : fresh;
}
// Administrateur : messages non lus + signalements en attente (pastille sur la roue des réglages).
export const inboxCount = () => (ME && ME.admin && ME.inbox ? (ME.inbox.messages || 0) + (ME.inbox.signalements || 0) : 0);
function setInbox(ib) { if (ME && ib) { ME = { ...ME, inbox: ib }; kv.set('cmMe', ME); bus.emit('inbox', inboxCount()); } }
export const isAdmin = () => !!(ME && ME.admin);

export function termsOk() { return settings.get('termsOk', '') === TERMS_V; }
export function ensureTerms(force) {
  if (termsOk() && !force) return Promise.resolve(true);
  return new Promise((resolve) => {
    const box = openModal(`<div class="welcome"><h2>Avant de partager</h2>
      <p>Avec tes <b>cordées</b>, tes sorties, ton pseudo et tes lieux cochés ne sont vus que par leurs membres. Ce que tu <b>publies pour tout le monde</b> (avis, état du sentier, photos) est visible par tous, sous ton pseudo.</p>
      <p class="note">Pas d'insulte, rien d'illégal, seulement tes propres photos, et personne de reconnaissable sans son accord. Un contenu signalé peut être retiré.</p>
      <label class="terms-ok"><input type="checkbox" id="tm-ok"> <span>J'ai lu et j'accepte les <a href="${LEGAL.terms}" target="_blank" rel="noopener">conditions d'utilisation</a>.</span></label>
      <label class="terms-ok"><input type="checkbox" id="tm-age"> <span>J'ai 15 ans ou plus.</span></label>
      <button type="button" class="btn main" id="tm-yes" style="width:100%;margin-top:14px" disabled>Continuer</button>
      <button type="button" class="btn" id="tm-no" style="width:100%;margin-top:8px">Annuler</button></div>`, { close: false });
    document.getElementById('modal').onclick = null;
    document.getElementById('modal').classList.add('over');
    const ok = $('#tm-ok', box), age = $('#tm-age', box), yes = $('#tm-yes', box);
    const done = (v) => { document.getElementById('modal').classList.remove('over'); closeModal(); resolve(v); };
    ok.onchange = age.onchange = () => { yes.disabled = !(ok.checked && age.checked); };
    yes.onclick = () => { settings.set('termsOk', TERMS_V); done(true); };
    $('#tm-no', box).onclick = () => done(false);
  });
}

// Crée le profil sur le serveur s'il n'existe pas encore (pseudo unique, conditions acceptées).
export async function ensureProfile() {
  let me = await refreshMe();
  if (me.member) {
    if (me.member.banned) throw new Error('ton profil a été exclu de la communauté (' + me.member.banned + ')');
    if (communityChoice() !== 'oui') settings.set('community', 'oui');
    return me;
  }
  if (!settings.get('pseudo', '').trim()) throw new Error('indique d\'abord ton prénom ou un pseudo dans Réglages');
  if (!(await ensureTerms())) throw new Cancel();
  for (let i = 0; i < 4; i++) {
    try { await call('POST', '/me', { who: settings.get('pseudo', '').trim(), terms: TERMS_V }); break; } catch (e) {
      if (e.code === 'pris' && i < 3) { if (!(await askOtherName())) throw new Cancel(); continue; }
      throw e;
    }
  }
  settings.set('community', 'oui');
  return refreshMe();
}
// Le pseudo est-il porté par quelqu'un d'autre ? (en cas de réseau absent, on laisse passer : le serveur vérifie aussi)
export async function nameTaken(name) {
  if (!apiBase() || String(name || '').trim().length < 2) return false;
  try { return (await call('GET', '/nom?who=' + encodeURIComponent(name.trim()), undefined, { auth: true, timeout: 8000 })).taken; } catch { return false; }
}
export async function renameOnServer(name) {
  if (!hasProfile() || !ME || !ME.member) return;
  await call('POST', '/me', { who: name });
  await refreshMe();
}

// Adhésion : profil créé, progression envoyée, puis les cordées.
export async function joinCommunity() {
  if (!apiBase()) { toast('La communauté n\'est pas reliée sur cette version.'); return false; }
  try {
    await ensureProfile();
  } catch (e) {
    if (!communityChoice()) settings.set('community', 'non');
    toast(isCancel(e) ? 'Tu restes en solo pour l\'instant.' : 'Profil non créé : ' + e.message + '.', 4500);
    return false;
  }
  settings.set('progressSent', '');
  pushProgress(true);
  flushSync();
  toast('Bienvenue dans la communauté ! Crée une cordée ou rejoins celle de tes amis.', 4500);
  bus.emit('community');
  return true;
}
// Départ : profil, sorties partagées, avis, photos et bravos effacés du serveur. Rien n'est effacé sur le téléphone.
export async function leaveCommunity() {
  try { if (apiBase()) await call('DELETE', '/me'); } catch (e) { toast('Le serveur ne répond pas, réessaie plus tard (' + e.message + ').', 5000); return false; }
  settings.set('community', 'non'); settings.set('progressSent', ''); settings.set('pendingDel', []);
  store.log.forEach((e) => { e.sent = false; delete e.serverId; e.photos = []; });
  await kv.set('log', store.log);
  ME = null; await kv.del('cmMe');
  for (const k of await kv.keys('cm')) await kv.del(k);
  toast('Tu randonnes en solo. Tes données ont été effacées du serveur.', 4500);
  bus.emit('community');
  return true;
}
export function soloCommunity() { settings.set('community', 'non'); }
// Profil d'une autre identité (après récupération des données d'un autre téléphone) : on l'efface.
export async function dropProfileOf(key) { try { await call('DELETE', '/me', undefined, { key }); } catch { /* tant pis */ } }

// ---------- Synchronisation des sorties ----------
export const shareOf = (e) => e.share || (e.shared ? 'cordees' : 'prive');
const placeKeyOf = (e) => {
  const s = SITES.find((p) => p.id === e.placeId) || SITES.find((p) => slugOf(p.name) === slugOf(e.placeName || ''));
  return s ? slugOf(s.name) : null;
};
async function saveLog() { await kv.set('log', store.log); }

export async function syncSortie(e) {
  if (!hasProfile()) return;
  const share = shareOf(e);
  e.shared = share !== 'prive';
  if (share === 'prive') { if (e.sent || e.serverId) await unshare(e.id); e.sent = false; delete e.serverId; e.photos = []; await saveLog(); return; }
  const r = await write('PUT', '/sorties', {
    localId: e.id, date: e.date, placeKey: placeKeyOf(e), placeName: e.placeName, lat: e.lat, lon: e.lon, title: e.title,
    km: e.km, up: e.up, minutes: e.minutes, level: e.level, rating: e.rating, note: e.note, tags: e.tags || [], share,
  });
  e.sent = true; e.serverId = r.id;
  if (r.photosRemoved) e.photos = [];
  for (const id of e.photosDel || []) { try { await write('DELETE', '/photos/' + id); } catch { /* déjà retirée */ } }
  e.photosDel = [];
  const pend = (await kv.get('ph:' + e.id)) || [];
  if (pend.length && share === 'public') {
    e.photos = e.photos || [];
    const left = [];
    for (const p of pend) {
      try {
        const fd = new FormData();
        fd.append('full', p.full, 'photo.jpg'); fd.append('thumb', p.thumb, 'vignette.jpg'); fd.append('w', String(p.w)); fd.append('h', String(p.h));
        e.photos.push(await write('POST', `/sorties/${encodeURIComponent(e.id)}/photos`, fd));
      } catch (err) {
        if (err.status && err.status < 500 && err.status !== 429) toast('Photo non publiée : ' + err.message, 5000);
        else left.push(p);
      }
    }
    if (left.length) await kv.set('ph:' + e.id, left); else await kv.del('ph:' + e.id);
  } else if (pend.length) await kv.del('ph:' + e.id);
  await saveLog();
}
// Retrait d'une sortie du serveur. En cas d'échec (réseau), la demande est gardée et refaite plus tard.
export async function unshare(localId) {
  const todo = new Set(settings.get('pendingDel', [])); todo.add(localId); settings.set('pendingDel', [...todo]);
  await flushDeletes();
}
async function flushDeletes() {
  const todo = settings.get('pendingDel', []);
  if (!todo.length || !hasProfile()) return;
  const left = [];
  for (const id of todo) { try { await call('DELETE', '/sorties/' + encodeURIComponent(id)); await kv.del('ph:' + id); } catch { left.push(id); } }
  settings.set('pendingDel', left);
}
// Au lancement et à l'ouverture des onglets : ce qui n'a pas pu partir part maintenant.
let flushing = null;
export function flushSync() {
  if (!hasProfile()) return Promise.resolve();
  if (flushing) return flushing;
  flushing = (async () => {
    await flushDeletes();
    for (const e of store.log) {
      if (shareOf(e) === 'prive' || (e.sent && !(e.photosDel || []).length && !(await kv.get('ph:' + e.id)))) continue;
      try { await syncSortie(e); } catch (err) {
        if (err.code === 'ferme' && e.share === 'public') { e.share = 'cordees'; e.sent = false; await saveLog(); try { await syncSortie(e); } catch { /* plus tard */ } continue; }
        if (isCancel(err) || err.status === 428) break;
      }
    }
  })().finally(() => { flushing = null; });
  return flushing;
}
// Partage après enregistrement : messages clairs pour la personne, nouvel essai plus tard en cas d'échec.
export async function shareNow(e) {
  if (shareOf(e) === 'prive') { if (e.sent || e.serverId) { try { await syncSortie(e); } catch { /* refait plus tard */ } } return; }
  if (!hasProfile()) return;
  try {
    await syncSortie(e);
    toast(shareOf(e) === 'public' ? 'Avis publié pour tout le monde.' : 'Partagée avec tes cordées.');
  } catch (err) {
    if (isCancel(err)) { e.share = 'prive'; e.shared = false; await saveLog(); toast('Sortie gardée pour toi.'); return; }
    if (err.code === 'ferme') { e.share = 'cordees'; e.sent = false; await saveLog(); toast(err.message, 5000); try { await syncSortie(e); } catch { /* plus tard */ } return; }
    e.sent = false; await saveLog();
    toast('Partage en attente (' + err.message + ') : il repartira tout seul avec du réseau.', 5000);
  }
}

// Progression envoyée aux cordées (grade, nombre de lieux, lieux faits), au plus une fois toutes les 20 secondes.
let progressTimer = null;
export function pushProgress(now) {
  if (!hasProfile()) return Promise.resolve();
  clearTimeout(progressTimer);
  return new Promise((fin) => { progressTimer = setTimeout(async () => {
    const done = SITES.filter((p) => store.isDone(p));
    const sig = done.length + ':' + done.map((p) => p.id).join(',');
    if (settings.get('progressSent', '') === sig) { fin(); return; }
    try {
      await call('POST', '/progress', { grade: gradeOf(done.length).name, lieux: done.length, faits: done.map((p) => slugOf(p.name)).join(',') });
      settings.set('progressSent', sig);
    } catch { /* nouvel essai au prochain changement */ }
    fin();
  }, now ? 0 : 20000); });
}
bus.on('log', () => pushProgress());

// ---------- Photos : réduites et réenregistrées sur le téléphone (ce qui retire position GPS et infos de l'appareil) ----------
async function shrink(file, max, quality) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('photo illisible')); i.src = url; });
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * s)), h = Math.max(1, Math.round(img.naturalHeight * s));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
    let q = quality, blob = null;
    for (let i = 0; i < 4; i++) { blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', q)); if (blob && blob.size <= (max > 600 ? 560000 : 110000)) break; q -= 0.12; }
    if (!blob) throw new Error('photo illisible');
    return { blob, w, h };
  } finally { URL.revokeObjectURL(url); }
}
export async function preparePhoto(file) {
  const full = await shrink(file, 1280, 0.8);
  const thumb = await shrink(file, 480, 0.72);
  return { full: full.blob, thumb: thumb.blob, w: full.w, h: full.h, preview: URL.createObjectURL(thumb.blob) };
}
// Bloc photos du formulaire de sortie : photos déjà publiées (à retirer d'une touche) et nouvelles photos.
export function photoPicker(host, entry) {
  const st = { keep: [...(entry.photos || [])], removed: [], added: [] };
  const paint = () => {
    const n = st.keep.length + st.added.length;
    host.innerHTML = `<div class="ph-grid">${st.keep.map((p, i) => `<span class="ph-it"><img src="${esc(photoUrl(p.id, true))}" alt=""><button type="button" data-k="${i}" aria-label="Retirer la photo">×</button></span>`).join('')}${st.added.map((p, i) => `<span class="ph-it"><img src="${p.preview}" alt=""><button type="button" data-a="${i}" aria-label="Retirer la photo">×</button></span>`).join('')}
      ${n < 3 ? '<label class="ph-add"><input type="file" accept="image/*" multiple hidden><span>+ Photo</span></label>' : ''}</div>
      <p class="note">3 photos au plus. Seulement tes photos, sans personne reconnaissable qui ne serait pas d'accord, ni enfant. La position et les infos de l'appareil sont retirées avant l'envoi.</p>`;
    host.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { st.removed.push(st.keep.splice(+b.dataset.k, 1)[0].id); paint(); }; });
    host.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { st.added.splice(+b.dataset.a, 1); paint(); }; });
    const inp = host.querySelector('input[type=file]');
    if (inp) inp.onchange = async () => {
      const files = [...inp.files].slice(0, 3 - st.keep.length - st.added.length);
      for (const f of files) { try { st.added.push(await preparePhoto(f)); } catch (e) { toast('Photo ignorée : ' + e.message); } }
      paint();
    };
  };
  paint();
  return st;
}
export async function applyPhotos(e, st) {
  if (!st) return;
  e.photos = st.keep;
  e.photosDel = [...(e.photosDel || []), ...st.removed];
  const pend = (await kv.get('ph:' + e.id)) || [];
  for (const p of st.added) pend.push({ full: p.full, thumb: p.thumb, w: p.w, h: p.h });
  if (pend.length) await kv.set('ph:' + e.id, pend.slice(0, 3));
  if (st.added.length || st.removed.length) e.sent = false;
}

// ---------- Morceaux d'affichage ----------
const dodoOf = (grade) => { const g = GRADES.find((x) => x.name === grade); return g ? g.dodo : 0; };
const starsHtml = (n) => (n ? `<span class="post-stars" aria-label="${n} sur 5">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>` : '');
export const tagsHtml = (tags) => (tags && tags.length ? `<div class="post-tags">${tags.filter((t) => TAGS[t]).map((t) => `<span class="ttag ${TAG_TONE[t] || 'warn'}">${esc(TAGS[t])}</span>`).join('')}</div>` : '');
const FLAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20l6-9 4 5 3-4 5 8z"/><path d="M13 9V3l5 2-5 2"/></svg>';
const numsLine = (o) => {
  const bits = [];
  if (o.km != null) bits.push(String(Math.round(o.km * 10) / 10).replace('.', ',') + ' km');
  if (o.up != null) bits.push(Math.round(o.up) + ' m de montée');
  if (o.minutes) bits.push(fmtDur(o.minutes));
  return bits.length ? `<div class="nums">${bits.map((b) => `<span>${b}</span>`).join('')}</div>` : '';
};

const hiddenList = () => settings.get('hiddenMates', []);
export const isHidden = (x) => hiddenList().some((h) => (h.pid && x.pid ? h.pid === x.pid : h.who === x.who));
export function hideMate(m) {
  const l = hiddenList().filter((h) => !(h.pid && m.pid ? h.pid === m.pid : h.who === m.who));
  l.push({ pid: m.pid || '', who: m.who || '' });
  settings.set('hiddenMates', l);
}

function postHtml(s, { compact = false, showShare = false } = {}) {
  const ph = (s.photos || []).filter((p) => !p.hidden || s.mine);
  return `<article class="post${s.hidden ? ' is-hidden' : ''}" data-id="${esc(s.id)}">
    <header class="post-h">${dodoSvg(dodoOf(s.member.grade), 36)}<div><b>${esc(s.member.who)}</b><small>${esc(s.member.grade || 'Randonneur')}${s.date ? ' · ' + frDate(s.date) : ''}</small></div>${showShare && s.mine ? `<em class="post-share">${s.share === 'public' ? 'Public' : 'Cordées'}</em>` : ''}</header>
    <button type="button" class="post-place" data-a="place">${lvDot(s.level)}${esc(s.placeName || '')}</button>${s.title && s.title !== s.placeName ? `<p class="post-title">${esc(s.title)}</p>` : ''}
    ${starsHtml(s.rating)}${compact ? '' : numsLine(s)}${tagsHtml(s.tags)}
    ${s.note ? `<p class="post-note">${esc(s.note)}</p>` : ''}
    ${ph.length ? `<div class="post-ph">${ph.map((p) => `<button type="button" data-ph="${esc(p.id)}" style="aspect-ratio:${p.w}/${p.h}"><img src="${esc(photoUrl(p.id, true))}" alt="Photo de ${esc(s.member.who)} à ${esc(s.placeName || '')}" loading="lazy">${p.hidden ? '<em>Retirée</em>' : ''}</button>`).join('')}</div>` : ''}
    ${s.hidden ? `<p class="post-mod">Retirée de la communauté : ${esc(s.hidden)}. Si c'est une erreur, écris à <a href="mailto:d@dlichtenauer.fr">d@dlichtenauer.fr</a>.</p>` : ''}
    ${ph.some((p) => p.hidden) && s.mine ? `<p class="post-mod">Une photo a été retirée : ${esc(ph.find((p) => p.hidden).hidden)}.</p>` : ''}
    <footer class="post-f"><button type="button" class="bravo${s.bravo ? ' on' : ''}" data-a="bravo"${s.mine || !hasProfile() ? ' disabled' : ''} aria-pressed="${!!s.bravo}">${FLAG}<span>Bravo</span><b>${s.bravos || ''}</b></button>${s.mine ? '' : '<button type="button" class="linkish report-btn" data-a="report">Signaler</button>'}</footer>
  </article>`;
}
function openPhoto(id, label) {
  const box = openModal(`<div class="ph-view"><img src="${esc(photoUrl(id))}" alt="${esc(label || '')}"></div><button type="button" class="linkish report-btn" id="pv-rep" style="margin-top:10px">Signaler cette photo</button>`);
  box.classList.add('photo-box');
  return box;
}
// Branche les boutons d'une liste de sorties.
function bindPosts(root, items, { onChange } = {}) {
  const byId = new Map(items.map((s) => [s.id, s]));
  root.querySelectorAll('.post').forEach((card) => {
    const s = byId.get(card.dataset.id);
    if (!s) return;
    const place = card.querySelector('[data-a=place]');
    if (place) place.onclick = () => { closeModal(); navigate('carte'); openPlace({ id: s.placeKey ? (SITES.find((p) => slugOf(p.name) === s.placeKey) || {}).id || 'c' + s.id : 'c' + s.id, name: s.placeName, type: 'lieu', lat: s.lat, lon: s.lon, score: 0 }); };
    card.querySelectorAll('[data-ph]').forEach((b) => {
      b.onclick = () => {
        const box = openPhoto(b.dataset.ph, `${s.member.who}, ${s.placeName}`);
        $('#pv-rep', box).hidden = s.mine;
        $('#pv-rep', box).onclick = () => { closeModal(); setTimeout(() => openReport({ kind: 'photo', id: b.dataset.ph, who: s.member.who, pid: s.member.id }), 250); };
      };
    });
    const br = card.querySelector('[data-a=bravo]');
    if (br) br.onclick = async () => {
      const on = !s.bravo;
      s.bravo = on; s.bravos = Math.max(0, (s.bravos || 0) + (on ? 1 : -1));
      br.classList.toggle('on', on); br.setAttribute('aria-pressed', on); br.querySelector('b').textContent = s.bravos || '';
      if (on) { br.classList.remove('pop'); void br.offsetWidth; br.classList.add('pop'); }
      try { const r = await write('POST', '/bravo', { sortie: s.id, on }); s.bravos = r.bravos; br.querySelector('b').textContent = r.bravos || ''; if (onChange) onChange(); } catch (e) {
        s.bravo = !on; s.bravos = Math.max(0, (s.bravos || 0) + (on ? -1 : 1));
        br.classList.toggle('on', !on); br.querySelector('b').textContent = s.bravos || '';
        if (!isCancel(e)) toast('Bravo non envoyé (' + e.message + ').');
      }
    };
    const rp = card.querySelector('[data-a=report]');
    if (rp) rp.onclick = () => openReport({ kind: 'sortie', id: s.id, who: s.member.who, pid: s.member.id, label: s.placeName });
  });
}

// ---------- Signalement ----------
export function openReport(t) {
  const what = t.kind === 'photo' ? 'cette photo' : t.kind === 'membre' ? 'ce membre' : 'cette sortie';
  const box = openModal(`<div class="welcome report"><h2>Signaler ${what}</h2>
    <p class="note">${esc(t.who || '?')}${t.label ? ', ' + esc(t.label) : ''}. Le signalement part à Dorian, qui le regarde et peut retirer le contenu ou exclure le membre. ${esc(t.who || 'Ce membre')} ne sait pas qui l'a signalé. Pour une photo où l'on te reconnaît, ou un contenu choquant, elle est masquée tout de suite.</p>
    <div class="reasons">${Object.entries(REASONS).map(([k, r], i) => `<label><input type="radio" name="rp" value="${k}"${i === 0 ? ' checked' : ''}> ${esc(r)}</label>`).join('')}</div>
    <label class="field"><span>Précisions (facultatif)</span><textarea id="rp-txt" rows="3" maxlength="600"></textarea></label>
    <label class="terms-ok"><input type="checkbox" id="rp-hide" checked> <span>Masquer aussi ce membre sur mon téléphone</span></label>
    <button type="button" class="btn main" id="rp-send" style="width:100%;margin-top:12px">Envoyer le signalement</button>
    <button type="button" class="btn" id="rp-cancel" style="width:100%;margin-top:8px">Annuler</button></div>`);
  $('#rp-cancel', box).onclick = closeModal;
  $('#rp-send', box).onclick = async () => {
    if (!hasProfile()) {
      // Sans profil, le signalement passe par le formulaire de contact.
      location.href = `mailto:d@dlichtenauer.fr?subject=${encodeURIComponent('Signalement Randodo')}&body=${encodeURIComponent(`${t.kind} ${t.id} de ${t.who} : `)}`;
      return;
    }
    const reason = (box.querySelector('input[name=rp]:checked') || {}).value || 'autre';
    try {
      await barButton($('#rp-send', box), () => write('POST', '/report', { kind: t.kind, target: t.kind === 'membre' ? t.pid : t.id, reason, text: $('#rp-txt', box).value.trim() }), { done: 'Envoyé', fail: 'Pas envoyé' });
      if ($('#rp-hide', box).checked) hideMate({ pid: t.pid, who: t.who });
      setTimeout(() => { closeModal(); toast('Merci. Dorian va regarder ce signalement.', 4000); bus.emit('community'); }, 700);
    } catch (e) { if (!isCancel(e)) toast('Signalement non envoyé (' + e.message + '). Tu peux aussi écrire à d@dlichtenauer.fr.', 6000); }
  };
}

// ---------- Onglet Communauté : avis publics ----------
let pubItems = null, pubNext = null, pubSeq = 0;
export async function renderPublic(body, more) {
  const n = ++pubSeq;
  if (!apiBase()) { body.innerHTML = '<div class="empty"><b>Pas de communauté reliée</b>Cette version de l\'appli n\'est reliée à aucun serveur.</div>'; return; }
  const intro = `<p class="lead">Les avis publiés par les randonneurs : état du sentier, photos, conseils.</p>${hasProfile() ? '' : '<div class="cm-cta"><p>Crée ton profil pour publier tes avis, dire bravo et former des cordées avec tes amis.</p><button type="button" class="btn main small" id="pb-join">Créer mon profil</button></div>'}`;
  const paint = (items, stale) => {
    const list = items.filter((s) => !isHidden({ pid: s.member.id, who: s.member.who }));
    body.innerHTML = intro + (stale ? `<p class="note" style="margin-bottom:10px">${esc(stale)}</p>` : '')
      + (list.map((s) => postHtml(s)).join('') || `<div class="empty">${emptyArt()}<b>Aucun avis pour l'instant</b>Après ta prochaine sortie, coche « Publier pour tout le monde » : tu seras le premier !</div>`)
      + (pubNext ? '<button type="button" class="btn wide" id="pb-more" style="width:100%">Voir plus d\'avis</button>' : '');
    bindPosts(body, list);
    if ($('#pb-join', body)) $('#pb-join', body).onclick = () => joinCommunity();
    if ($('#pb-more', body)) $('#pb-more', body).onclick = () => renderPublic(body, true);
  };
  if (!more) {
    const cached = await kv.get('cmPublic');
    if (cached) { pubItems = cached.items; pubNext = cached.next; paint(pubItems, ''); } else body.innerHTML = intro + '<div class="loading"><span class="spin"></span>Chargement des avis</div>';
  }
  try {
    const j = await call('GET', '/public' + (more && pubNext ? '?avant=' + encodeURIComponent(pubNext) : ''), undefined, { auth: hasProfile() });
    if (n !== pubSeq || !body.isConnected) return;
    if (j.closed) {
      await kv.set('cmPublic', null); pubItems = null; pubNext = null;
      body.innerHTML = `<div class="empty">${emptyArt()}<b>Espace public fermé pour l'instant</b>Les avis publics et leurs photos sont en pause. Tes cordées marchent comme d'habitude.</div>`;
      return;
    }
    pubItems = more ? [...(pubItems || []), ...j.items] : j.items; pubNext = j.next;
    if (!more) await kv.set('cmPublic', { items: j.items, next: j.next, t: Date.now() });
    paint(pubItems, '');
  } catch (e) {
    if (n !== pubSeq || !body.isConnected) return;
    if (pubItems) paint(pubItems, 'Liste non actualisée (' + e.message + ').');
    else body.innerHTML = intro + `<div class="empty"><b>Avis injoignables</b>${esc(e.message)}. Vérifie le réseau puis réessaie.</div>`;
  }
}

// ---------- Onglet Cordées ----------
const emptyArt = () => `<div class="empty-art">${dodoSvg(3, 76)}</div>`;
let cdSeq = 0;
export async function renderCordees(body) {
  const n = ++cdSeq;
  const live = () => n === cdSeq && body.isConnected;
  if (!apiBase()) { body.innerHTML = '<div class="empty"><b>Pas de communauté reliée</b>Cette version de l\'appli n\'est reliée à aucun serveur.</div>'; return; }
  if (!hasProfile()) {
    body.innerHTML = `<div class="empty">${emptyArt()}<b>Les cordées, entre amis</b>Une cordée, c'est un petit groupe privé : tes amis, ta famille, ton club. Vous voyez les sorties et la progression les uns des autres, et personne d'autre. Tu peux faire partie de plusieurs cordées.</div><button type="button" class="btn main" id="cd-join" style="width:100%">Créer mon profil</button>`;
    $('#cd-join', body).onclick = () => joinCommunity();
    return;
  }
  const me = await cachedMe();
  if (!live()) return;
  if (me && me.member) paintCordees(body, me, ''); else body.innerHTML = '<div class="loading"><span class="spin"></span>Chargement de tes cordées</div>';
  try {
    const fresh = await refreshMe();
    if (!live()) return;
    if (!fresh.member) { await ensureProfile(); return renderCordees(body); }
    flushSync();
    paintCordees(body, fresh, '');
  } catch (e) {
    if (!live()) return;
    if (isCancel(e)) { body.innerHTML = '<div class="empty"><b>Profil non créé</b>Tu pourras le créer quand tu voudras.</div>'; return; }
    if (me && me.member) paintCordees(body, me, 'Liste non actualisée (' + e.message + ').');
    else body.innerHTML = `<div class="empty"><b>Cordées injoignables</b>${esc(e.message)}. Vérifie le réseau puis réessaie.</div>`;
  }
}
function paintCordees(body, me, stale) {
  const list = me.cordees || [];
  if (me.member && me.member.banned) { body.innerHTML = `<div class="empty"><b>Profil exclu</b>Ton profil a été exclu de la communauté : ${esc(me.member.banned)}. Pour en parler : d@dlichtenauer.fr.</div>`; return; }
  if (!list.length) {
    body.innerHTML = `${stale ? `<p class="note">${esc(stale)}</p>` : ''}<div class="empty">${emptyArt()}<b>Pas encore de cordée</b>Crée la tienne et invite tes amis avec un code, ou rejoins celle d'un ami. Vous verrez les sorties et la progression les uns des autres.</div>
      <div class="cd-actions"><button type="button" class="btn main" id="cd-new">Créer une cordée</button><button type="button" class="btn" id="cd-code">J'ai un code</button></div>`;
    $('#cd-new', body).onclick = () => openCreate(body);
    $('#cd-code', body).onclick = () => openJoin(body);
    return;
  }
  let sel = settings.get('cordeeSel', '');
  if (!list.some((c) => c.id === sel)) sel = list[0].id;
  offerPast();
  const c = list.find((x) => x.id === sel);
  const chief = c.members.find((m) => m.chef);
  const crew = c.members.filter((m) => !isHidden({ pid: m.id, who: m.who })).sort((a, b) => (b.lieux || 0) - (a.lieux || 0) || a.who.localeCompare(b.who));
  const mine = myDoneSlugs();
  body.innerHTML = `${stale ? `<p class="note" style="margin-bottom:10px">${esc(stale)}</p>` : ''}
    <div class="checks cd-tabs">${list.map((x) => `<button type="button" class="chip${x.id === sel ? ' on' : ''}" data-c="${esc(x.id)}">${esc(x.name)}</button>`).join('')}<button type="button" class="chip" id="cd-plus" aria-label="Créer ou rejoindre une cordée">+</button></div>
    <div class="cd-head"><div><h3>${esc(c.name)}</h3><p class="meta">${c.members.length} membre${c.members.length > 1 ? 's' : ''} · ${c.chef ? 'tu es chef de cordée' : 'chef : ' + esc(chief ? chief.who : '?')}</p></div>
      <div class="row"><button type="button" class="btn small main" id="cd-invite">Inviter</button><button type="button" class="btn small" id="cd-manage">Gérer</button></div></div>
    <div class="crew">${crew.map((m) => {
      const g = gradeOf(m.lieux || 0), self = me.member && m.id === me.member.id;
      const common = self ? 0 : faitsOf(m).filter((k) => mine.has(k)).length;
      const tag = self ? '<em class="mate-me">toi</em>' : common ? `<em class="mate-common">${common} lieu${common > 1 ? 'x' : ''} en commun</em>` : '';
      return `<button type="button" class="mate" data-m="${esc(m.id)}">${dodoSvg(g.dodo, 42)}<span><b>${esc(m.who)}${m.chef ? ' <small class="chef">chef</small>' : ''}</b><small>${esc(m.grade || g.name)} · ${m.lieux || 0} lieu${(m.lieux || 0) > 1 ? 'x' : ''}</small>${tag}</span><i class="mate-go">›</i></button>`;
    }).join('')}</div>
    <h3 class="cd-feed-h">Leurs sorties</h3><div id="cd-feed"><div class="loading small"><span class="spin"></span>Chargement</div></div>`;
  body.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { settings.set('cordeeSel', b.dataset.c); paintCordees(body, me, stale); }; });
  $('#cd-plus', body).onclick = () => {
    const box = openModal(`<h2>Une autre cordée</h2><p class="meta">Tu peux faire partie de plusieurs cordées, par exemple une avec tes amis et une avec ta famille. Chacune ne voit que ses membres.</p>
      <div class="cd-actions"><button type="button" class="btn main" id="cp-new">Créer une cordée</button><button type="button" class="btn" id="cp-code">J'ai un code</button></div>`);
    $('#cp-new', box).onclick = () => { closeModal(); setTimeout(() => openCreate(body), 200); };
    $('#cp-code', box).onclick = () => { closeModal(); setTimeout(() => openJoin(body), 200); };
  };
  $('#cd-invite', body).onclick = () => openInvite(c);
  $('#cd-manage', body).onclick = () => openManage(body, c);
  body.querySelectorAll('.mate').forEach((b) => { b.onclick = () => openProfile(c, c.members.find((m) => m.id === b.dataset.m), me, body); });
  loadFeed(c, $('#cd-feed', body));
}
const feeds = new Map();
async function loadFeed(c, box) {
  const paint = (items, stale) => {
    const list = items.filter((s) => !isHidden({ pid: s.member.id, who: s.member.who }));
    box.innerHTML = (stale ? `<p class="note">${esc(stale)}</p>` : '') + (list.map((s) => postHtml(s, { showShare: true })).join('') || '<div class="empty"><b>Rien de partagé pour l\'instant</b>Après une sortie, laisse « Partager avec mes cordées » coché : elle apparaîtra ici.</div>');
    bindPosts(box, list);
  };
  const ck = 'cmFeed:' + c.id;
  const cached = feeds.get(c.id) || (await kv.get(ck));
  if (cached) paint(cached.items, '');
  try {
    const j = await call('GET', `/cordees/${encodeURIComponent(c.id)}/feed`);
    feeds.set(c.id, j); await kv.set(ck, j);
    if (box.isConnected) paint(j.items, '');
  } catch (e) {
    if (!box.isConnected) return;
    if (cached) paint(cached.items, 'Sorties non actualisées (' + e.message + ').');
    else box.innerHTML = `<div class="empty"><b>Sorties injoignables</b>${esc(e.message)}.</div>`;
  }
}
// Après un changement de cordée : l'onglet est redessiné là où il est affiché maintenant
// (la page a pu être reconstruite entre-temps, par exemple à la création du profil).
function showCordees() {
  const hb = document.getElementById('h-body');
  if (hb && document.querySelector('.seg [data-k=cordees].on')) renderCordees(hb);
  else navigate('historique', 'cordees');
}
async function afterCordee(body, r, msg) {
  if (r.id) settings.set('cordeeSel', r.id);
  ME = { ...ME, cordees: r.cordees }; await kv.set('cmMe', ME);
  closeModal();
  toast(msg, 2500);
  showCordees();
  offerPast(2700);
}
function openCreate(body) {
  const box = openModal(`<h2>Créer une cordée</h2><p class="meta">Donne-lui un nom, puis invite tes amis avec le code ou le lien.</p>
    <label class="field"><input type="text" id="cc-name" maxlength="40" placeholder="Les dodos du dimanche" autocapitalize="sentences"></label>
    <div class="foot"><button type="button" class="btn" id="cc-no">Annuler</button><button type="button" class="btn main" id="cc-ok">Créer</button></div>`);
  const inp = $('#cc-name', box);
  $('#cc-no', box).onclick = closeModal;
  $('#cc-ok', box).onclick = async () => {
    const name = inp.value.trim();
    if (name.length < 2) { toast('Donne un nom à ta cordée.'); return; }
    try { const r = await barButton($('#cc-ok', box), () => write('POST', '/cordees', { name }), { done: 'Créée', fail: 'Échec' }); afterCordee(body, r, `Cordée « ${name} » créée. Invite tes amis !`); } catch (e) { if (!isCancel(e)) toast(e.message, 4500); }
  };
  setTimeout(() => inp.focus(), 100);
}
export function openJoin(body, code = '') {
  const box = openModal(`<h2>Rejoindre une cordée</h2><p class="meta">Tape le code reçu de ton ami (6 lettres et chiffres).</p>
    <label class="field"><input type="text" id="cj-code" maxlength="7" placeholder="ABC 123" value="${esc(code)}" autocomplete="off" autocapitalize="characters" spellcheck="false" style="text-align:center;font-size:1.4rem;letter-spacing:.18em"></label>
    <div class="foot"><button type="button" class="btn" id="cj-no">Annuler</button><button type="button" class="btn main" id="cj-ok">Rejoindre</button></div>`);
  const inp = $('#cj-code', box);
  $('#cj-no', box).onclick = closeModal;
  $('#cj-ok', box).onclick = async () => {
    try {
      if (!hasProfile()) { closeModal(); if (!(await joinCommunity())) return; }
      const r = await barButton($('#cj-ok', box), () => write('POST', '/cordees/join', { code: inp.value }), { done: 'C\'est fait', fail: 'Échec' });
      afterCordee(body || document.getElementById('h-body'), r, `Bienvenue dans la cordée « ${r.name} » !`);
    } catch (e) { if (!isCancel(e)) toast(e.message, 4500); }
  };
  setTimeout(() => inp.focus(), 100);
}
function openInvite(c) {
  const link = SITE_URL + '?cordee=' + c.code;
  const msg = `Rejoins ma cordée « ${c.name} » sur Randodo : ${link} (ou tape le code ${c.code} dans l'appli, Historique, Cordées).`;
  const box = openModal(`<div class="move"><h2>Inviter dans « ${esc(c.name)} »</h2>
    <div class="move-code"><span>${c.code.slice(0, 3)} ${c.code.slice(3)}</span><small>code de la cordée</small></div>
    <button type="button" class="btn main" id="iv-share" style="width:100%">Envoyer l'invitation</button>
    <button type="button" class="btn" id="iv-copy" style="width:100%;margin-top:8px">Copier le code</button>
    <p class="note">Toute personne qui a ce code peut rejoindre la cordée : envoie-le seulement aux personnes voulues. ${c.chef ? 'Tu peux créer un nouveau code dans « Gérer », l\'ancien ne marchera plus.' : 'Le chef de cordée peut créer un nouveau code.'}</p></div>`);
  $('#iv-share', box).onclick = async () => {
    try { if (navigator.share) { await navigator.share({ title: 'Randodo', text: msg }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(msg); toast('Invitation copiée : colle-la dans ta conversation.'); } catch { toast(msg, 8000); }
  };
  $('#iv-copy', box).onclick = async () => { try { await navigator.clipboard.writeText(c.code); toast('Code copié.'); } catch { toast('Code : ' + c.code, 6000); } };
}
function openManage(body, c) {
  const box = openModal(`<h2>${esc(c.name)}</h2>
    ${c.chef ? `<label class="field"><span>Nom de la cordée</span><input type="text" id="cm-name" maxlength="40" value="${esc(c.name)}"></label>
    <div class="row" style="margin-top:8px"><button type="button" class="btn small" id="cm-save">Renommer</button><button type="button" class="btn small" id="cm-code">Nouveau code d'invitation</button></div>
    <p class="note" style="margin-top:8px">Pour retirer quelqu'un, touche son nom dans la liste des membres.</p>` : '<p class="meta">Seul le chef de cordée peut la renommer ou changer le code.</p>'}
    <div class="row" style="margin-top:16px"><button type="button" class="btn small warnfill" id="cm-leave">Quitter la cordée</button></div>
    <p class="note">En partant, tu ne vois plus les sorties des membres et ils ne voient plus les tiennes.${c.chef ? ' Le membre le plus ancien devient chef.' : ''}</p>`);
  const done = async (r, msg) => { ME = { ...ME, cordees: r.cordees }; await kv.set('cmMe', ME); closeModal(); toast(msg); showCordees(); };
  if (c.chef) {
    $('#cm-save', box).onclick = async () => { try { done(await write('POST', `/cordees/${c.id}`, { name: $('#cm-name', box).value.trim() }), 'Cordée renommée.'); } catch (e) { if (!isCancel(e)) toast(e.message); } };
    $('#cm-code', box).onclick = async () => { try { done(await write('POST', `/cordees/${c.id}`, { newCode: true }), 'Nouveau code créé : l\'ancien ne marche plus.'); } catch (e) { if (!isCancel(e)) toast(e.message); } };
  }
  holdToConfirm($('#cm-leave', box), async () => { try { done(await call('POST', `/cordees/${c.id}/leave`), `Tu as quitté « ${c.name} ».`); } catch (e) { toast(e.message); } });
}
// Partage d'office avec les cordées : jamais coché d'avance, la personne le choisit elle-même
// (une fois, à sa première cordée, puis dans Réglages). null = pas encore demandé.
export const shareDefault = () => settings.get('shareDefault', null);
let askedNow = false;
function offerPast(delay = 900) {
  if (shareDefault() !== null || askedNow) return;
  askedNow = true;
  const past = store.log.filter((e) => shareOf(e) === 'prive');
  setTimeout(() => {
    const box = openModal(`<h2>Tes sorties et tes cordées</h2><p class="meta">Quand tu notes une sortie, veux-tu qu'elle soit partagée d'office avec tes cordées ? Tu pourras toujours décocher, sortie par sortie, et changer d'avis dans Réglages. Rien ne devient public sans que tu le coches.</p>
      ${past.length ? `<label class="terms-ok"><input type="checkbox" id="op-past"> <span>Partager aussi mes ${past.length} sortie${past.length > 1 ? 's' : ''} déjà notée${past.length > 1 ? 's' : ''}</span></label>` : ''}
      <div class="cd-actions" style="margin-top:14px"><button type="button" class="btn" id="op-yes">Oui, d'office</button><button type="button" class="btn" id="op-no">Je choisirai à chaque fois</button></div>`, { close: false });
    const past0 = $('#op-past', box);
    $('#op-no', box).onclick = () => { settings.set('shareDefault', false); closeModal(); };
    $('#op-yes', box).onclick = async () => {
      settings.set('shareDefault', true);
      const withPast = past0 && past0.checked;
      closeModal();
      if (!withPast) { toast('Tes prochaines sorties seront partagées avec tes cordées.'); return; }
      for (const e of past) { e.share = 'cordees'; e.shared = true; e.sent = false; }
      await saveLog();
      await flushSync();
      toast(`${past.length} sortie${past.length > 1 ? 's' : ''} partagée${past.length > 1 ? 's' : ''} avec tes cordées.`);
      bus.emit('community');
    };
  }, delay);
}

// ---------- Profil d'un membre de cordée ----------
const SITE_BY_SLUG = new Map(SITES.map((x) => [slugOf(x.name), x]));
const faitsOf = (m) => String(m.faits || '').split(',').map((k) => k.trim()).filter((k) => SITE_BY_SLUG.has(k));
const myDoneSlugs = () => new Set(SITES.filter((p) => store.isDone(p)).map((p) => slugOf(p.name)));
function placesByGroup(places, common) {
  const html = GROUPS.map((g) => {
    const list = places.filter((p) => g.types.includes(p.type));
    if (!list.length) return '';
    const col = (TYPES[g.types[0]] || TYPES.lieu).color;
    return `<div class="pf-group" style="--c:${col}"><div class="pf-gh"><span class="ic">${glyph(g.icon)}</span><b>${esc(g.label)}</b><small>${list.length}</small></div>
      <div class="pf-pills">${list.map((p) => `<span class="pf-pill${common.has(slugOf(p.name)) ? ' common' : ''}">${common.has(slugOf(p.name)) ? '✓ ' : ''}${esc(p.name)}</span>`).join('')}</div></div>`;
  }).join('');
  const rest = places.filter((p) => !GROUPS.some((g) => g.types.includes(p.type)));
  return html + (rest.length ? `<div class="pf-group" style="--c:${TYPES.lieu.color}"><div class="pf-gh"><span class="ic">${glyph('lieu')}</span><b>Autres lieux</b><small>${rest.length}</small></div><div class="pf-pills">${rest.map((p) => `<span class="pf-pill${common.has(slugOf(p.name)) ? ' common' : ''}">${esc(p.name)}</span>`).join('')}</div></div>` : '');
}
function openProfile(c, m, me, body) {
  if (!m) return;
  const g = gradeOf(m.lieux || 0), self = me.member && m.id === me.member.id;
  const feed = (feeds.get(c.id) || { items: [] }).items.filter((s) => s.member.id === m.id);
  const places = faitsOf(m).map((k) => SITE_BY_SLUG.get(k)).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  const mySet = self ? new Set() : myDoneSlugs();
  const common = new Set(places.map((p) => slugOf(p.name)).filter((k) => mySet.has(k)));
  const km = feed.reduce((s2, e) => s2 + (Number(e.km) || 0), 0);
  const sectors = SECTORS.map((sec) => {
    const total = SITES.filter((p) => sectorOf(p) === sec.id).length;
    const done = places.filter((p) => sectorOf(p) === sec.id).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return `<div class="pf-sec"><span>${esc(sec.name)}</span><div class="pf-bar"><i style="width:${Math.max(pct, done ? 3 : 0)}%"></i></div><b>${pct} %</b></div>`;
  }).join('');
  const box = openModal(`<div class="profile"><div class="pf-head">${dodoSvg(g.dodo, 76)}<div><h2>${esc(m.who)}${self ? ' <small class="mate-me">toi</small>' : ''}</h2><p class="meta">${esc(m.grade || g.name)}${m.since ? ', sur Randodo depuis le ' + frDate(m.since) : ''}</p></div></div>
    <div class="pf-secs"><h3>Exploré</h3>${sectors}</div>
    <div class="totals"><div><b>${m.lieux || 0}</b><span>lieu${(m.lieux || 0) > 1 ? 'x' : ''} fait${(m.lieux || 0) > 1 ? 's' : ''}</span></div><div><b>${feed.length}</b><span>sortie${feed.length > 1 ? 's' : ''}</span></div><div><b>${Math.round(km)}</b><span>km</span></div></div>
    <h3>Ses sorties récentes</h3><div id="pf-feed">${feed.map((s) => postHtml(s, { compact: true })).join('') || '<p class="meta">Aucune sortie partagée pour l\'instant.</p>'}</div>
    ${places.length ? `<h3>Ses lieux cochés</h3>${common.size ? `<p class="pf-legend"><span class="pf-pill common">✓ en vert</span> ${common.size} lieu${common.size > 1 ? 'x' : ''} que tu as fait${common.size > 1 ? 's' : ''} aussi</p>` : ''}${placesByGroup(places, common)}` : ''}
    ${self ? '' : `<div class="row pf-mod"><button type="button" class="btn small" id="pf-report">Signaler</button><button type="button" class="btn small" id="pf-hide">Masquer ce membre</button>${c.chef ? '<button type="button" class="btn small warnfill" id="pf-kick">Retirer de la cordée</button>' : ''}</div>`}
    <button type="button" class="btn main pf-close" id="pf-close">Fermer</button></div>`);
  box.classList.add('tall');
  bindPosts($('#pf-feed', box), feed);
  $('#pf-close', box).onclick = closeModal;
  if (!self) {
    $('#pf-report', box).onclick = () => { closeModal(); setTimeout(() => openReport({ kind: 'membre', pid: m.id, who: m.who }), 250); };
    $('#pf-hide', box).onclick = () => { hideMate({ pid: m.id, who: m.who }); closeModal(); toast(`${m.who} est masqué sur ton téléphone. Tu peux le réafficher dans Réglages, Vie privée.`, 4500); showCordees(); };
    if (c.chef) holdToConfirm($('#pf-kick', box), async () => {
      try { const r = await call('POST', `/cordees/${c.id}/kick`, { member: m.id }); ME = { ...ME, cordees: r.cordees }; await kv.set('cmMe', ME); closeModal(); toast(`${m.who} ne fait plus partie de « ${c.name} ».`); showCordees(); } catch (e) { toast(e.message); }
    });
  }
}

// ---------- Fiche d'un lieu : avis et état récent du sentier ----------
export const placeKeyFor = (place) => { const s = SITES.find((p) => p.id === place.id) || SITES.find((p) => p.name === place.name); return s ? slugOf(s.name) : null; };
export async function fillAvis(place, box, onGive) {
  if (!box || !apiBase() || place.lat == null) { if (box) box.hidden = true; return; }
  const key = placeKeyFor(place);
  const ck = 'cmAvis:' + (key || Number(place.lat).toFixed(3) + ',' + Number(place.lon).toFixed(3));
  const paint = (items) => {
    if (!box.isConnected) return;
    const list = items.filter((s) => !isHidden({ pid: s.member.id, who: s.member.who }));
    const recent = list.filter((s) => s.date && Date.now() - new Date(s.date).getTime() < 45 * 864e5);
    const tagLast = {};
    for (const s of recent) for (const t of s.tags || []) if (TAGS[t] && (!tagLast[t] || s.date > tagLast[t].date)) tagLast[t] = { date: s.date, n: (tagLast[t] ? tagLast[t].n : 0) + 1 };
    const rated = list.filter((s) => s.rating);
    const avg = rated.length ? rated.reduce((a, s) => a + s.rating, 0) / rated.length : 0;
    box.hidden = false;
    box.innerHTML = `<h3>Avis de la communauté</h3>
      ${list.length ? `<p class="avis-sum">${avg ? `<b>★ ${String(Math.round(avg * 10) / 10).replace('.', ',')}</b> · ` : ''}${list.length} avis</p>` : '<p class="note">Pas encore d\'avis ici. Après ta sortie, publie le tien : état du sentier, photos, conseils.</p>'}
      ${Object.keys(tagLast).length ? `<div class="avis-state"><small>État signalé ces dernières semaines</small><div class="post-tags">${Object.entries(tagLast).sort((a, b) => (a[1].date < b[1].date ? 1 : -1)).map(([t, v]) => `<span class="ttag ${TAG_TONE[t] || 'warn'}">${esc(TAGS[t])} <i>${frDate(v.date)}</i></span>`).join('')}</div></div>` : ''}
      <div class="avis-list">${list.slice(0, 2).map((s) => postHtml(s, { compact: true })).join('')}</div>
      <div class="row">${list.length > 2 ? `<button type="button" class="btn small" id="av-all">Voir les ${list.length} avis</button>` : ''}<button type="button" class="btn small" id="av-give">Donner mon avis</button></div>`;
    bindPosts(box.querySelector('.avis-list'), list.slice(0, 2));
    if ($('#av-all', box)) $('#av-all', box).onclick = () => {
      const m = openModal(`<div class="profile"><h2>Avis sur ${esc(place.name)}</h2><div id="av-l">${list.map((s) => postHtml(s)).join('')}</div><button type="button" class="btn main pf-close" id="av-x">Fermer</button></div>`);
      m.classList.add('tall');
      bindPosts($('#av-l', m), list);
      $('#av-x', m).onclick = closeModal;
    };
    $('#av-give', box).onclick = () => onGive && onGive();
  };
  const cached = await kv.get(ck);
  if (cached) paint(cached.items); else box.hidden = true;
  try {
    const q = new URLSearchParams({ lat: Number(place.lat).toFixed(5), lon: Number(place.lon).toFixed(5) });
    if (key) q.set('lieu', key);
    const j = await call('GET', '/public?' + q, undefined, { auth: hasProfile(), timeout: 12000 });
    await kv.set(ck, { items: j.items, t: Date.now() });
    paint(j.items);
  } catch { /* hors ligne : on garde ce qu'on avait */ }
}

// ---------- Réglages : carte Communauté ----------
// Suivi de ses signalements (règlement européen sur les services numériques, art. 16) : où en est chacun.
const REPORT_STATUS = { ouvert: 'en attente d\'examen', 'retiré': 'contenu retiré', 'rejeté': 'laissé en ligne après examen', 'classé': 'classé sans suite', exclu: 'auteur exclu' };
function myReportsHtml(on) {
  const reps = on && ME && Array.isArray(ME.signalements) ? ME.signalements : [];
  if (!reps.length) return '';
  const d = (x) => String(x || '').split('-').reverse().join('/');
  return `<details class="my-reports"><summary>Mes signalements (${reps.length})</summary><ul>${reps.map((r) => `<li>${esc(d(r.created))}, ${esc(r.reason)} : <b>${esc(REPORT_STATUS[r.status] || r.status)}</b>${r.decided ? ` (décidé le ${esc(d(r.decided))})` : ''}</li>`).join('')}</ul></details>`;
}
export function communityCardHtml() {
  const on = hasProfile();
  return `<div class="card" id="cm-card"><h3>Communauté</h3><p class="meta">${on
    ? 'Tu as un profil communauté : tes cordées voient les sorties que tu partages avec elles, et tes avis publics sont visibles par tous. Si tu quittes la communauté, tout ce que tu as partagé est effacé du serveur (seul reste un an le journal d\'identification imposé par la loi), mais rien n\'est effacé sur ton téléphone.'
    : 'Tu randonnes en solo : ni ton prénom ni tes sorties ne quittent ton téléphone. Avec un profil, tu peux former des cordées avec tes amis et publier des avis.'}</p>
    ${on ? `<label class="switch"><span>Partager d'office mes nouvelles sorties avec mes cordées</span><input type="checkbox" id="cm-default"${shareDefault() === true ? ' checked' : ''}><i class="sw" aria-hidden="true"></i></label>` : ''}
    ${myReportsHtml(on)}
    <div class="row">${on ? '<button type="button" class="btn small" id="cm-export">Télécharger mes données en ligne</button><button type="button" class="btn small warnfill" id="cm-leave">Quitter la communauté</button>' : '<button type="button" class="btn small main" id="cm-join">Créer mon profil communauté</button>'}</div></div>`;
}
export function bindCommunityCard(p, rerender) {
  if ($('#cm-default', p)) $('#cm-default', p).onchange = (e) => { settings.set('shareDefault', e.target.checked); toast(e.target.checked ? 'Tes nouvelles sorties seront partagées avec tes cordées.' : 'Tu choisiras à chaque sortie.'); };
  if ($('#cm-join', p)) $('#cm-join', p).onclick = async () => { if (await joinCommunity()) rerender(); };
  if ($('#cm-leave', p)) holdToConfirm($('#cm-leave', p), async () => { if (await leaveCommunity()) rerender(); }, { hint: 'Maintiens pour tout effacer du serveur' });
  if ($('#cm-export', p)) $('#cm-export', p).onclick = async () => {
    try {
      const j = await call('GET', '/me/export');
      const blob = new Blob([JSON.stringify(j, null, 2)], { type: 'application/json' });
      const file = new File([blob], 'randodo-mes-donnees-en-ligne.json', { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Mes données Randodo' }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch (e) { toast('Export impossible (' + e.message + ').'); }
  };
}

// ---------- Réglages : modération (Dorian seulement) ----------
export async function renderModeration(host) {
  if (!host) return;
  if (!isAdmin()) { host.hidden = true; return; }
  host.hidden = false;
  host.innerHTML = '<h3>Modération</h3><div class="loading small"><span class="spin"></span>Signalements</div>';
  let j;
  try { j = await call('GET', '/admin/reports'); } catch (e) { host.innerHTML = `<h3>Modération</h3><p class="meta">Injoignable : ${esc(e.message)}.</p>`; return; }
  const paint = (data) => {
    const list = data.reports;
    host.innerHTML = `<h3>Modération</h3><p class="meta">${list.length ? `${list.length} contenu${list.length > 1 ? 's' : ''} signalé${list.length > 1 ? 's' : ''}. Retirer ou exclure : la personne voit le motif sur son contenu.` : 'Aucun signalement en attente.'}</p>
      ${list.map((g, i) => `<div class="mod-it" data-i="${i}"><p><b>${g.kind === 'photo' ? 'Photo' : g.kind === 'membre' ? 'Membre' : 'Sortie'}</b> de ${esc(g.authorName)}${g.authorBanned ? ' (exclu)' : ''} · ${g.count} signalement${g.count > 1 ? 's' : ''}</p>
        <p class="note">${Object.entries(g.reasons).map(([k, n]) => esc(data.reasons[k] || k) + (n > 1 ? ' ×' + n : '')).join(' ; ')}</p>
        ${g.texts.length ? `<p class="note">« ${g.texts.map(esc).join(' » « ')} »</p>` : ''}
        ${g.kind === 'photo' ? '<div class="mod-ph"><img alt="Photo signalée"></div>' : ''}
        ${g.kind === 'sortie' && g.content ? `<div class="mod-s">${esc(g.content.placeName || '')} : ${esc(g.content.note || '(sans texte)')}${g.content.hidden ? ' <i>(retirée)</i>' : ''}</div>` : ''}
        ${g.kind === 'photo' && g.content && g.content.hidden ? '<p class="note">Masquée en attendant ta décision.</p>' : ''}
        <label class="field"><span>Motif montré à la personne</span><input type="text" class="mod-why" maxlength="200" placeholder="Contraire aux conditions d'utilisation"></label>
        <div class="row">${g.kind !== 'membre' ? '<button type="button" class="btn small warnfill" data-d="retirer">Retirer</button><button type="button" class="btn small" data-d="retablir">Laisser en ligne</button>' : '<button type="button" class="btn small" data-d="classer">Classer</button>'}<button type="button" class="btn small danger" data-d="exclure">Exclure le membre</button></div></div>`).join('')}`;
    host.querySelectorAll('.mod-it').forEach((it) => {
      const g = list[+it.dataset.i];
      const img = it.querySelector('.mod-ph img');
      if (img) fetch(apiBase() + '/admin/photo/' + g.target, { headers: { Authorization: 'Bearer ' + deviceKey() } }).then((r) => (r.ok ? r.blob() : null)).then((b) => { if (b) img.src = URL.createObjectURL(b); }).catch(() => {});
      it.querySelectorAll('[data-d]').forEach((b) => {
        const go = async () => {
          try { paint(await call('POST', '/admin/decide', { kind: g.kind, target: g.target, action: b.dataset.d, reason: it.querySelector('.mod-why').value.trim() })); toast('Décision enregistrée.'); refreshMe().catch(() => {}); } catch (e) { toast(e.message); }
        };
        if (b.dataset.d === 'exclure') holdToConfirm(b, go); else b.onclick = go;
      });
    });
  };
  paint(j);
}

// ---------- Réglages : messages reçus et fréquentation (Dorian seulement) ----------
// Les messages « Un souci, une idée ? » sont gardés un an sur le serveur de Randodo, puis effacés.
export async function renderInbox(host) {
  if (!host) return;
  if (!isAdmin()) { host.hidden = true; return; }
  host.hidden = false;
  host.innerHTML = '<h3>Messages reçus</h3><div class="loading small"><span class="spin"></span>Messages</div>';
  let j, st = null;
  try { [j, st] = await Promise.all([call('GET', '/admin/messages'), call('GET', '/admin/stats').catch(() => null)]); }
  catch (e) { host.innerHTML = `<h3>Messages reçus</h3><p class="meta">Injoignable : ${esc(e.message)}.</p>`; return; }
  let list = j.messages || [];
  const when = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); };
  const paint = () => {
    const unread = list.filter((m) => !m.lu).length;
    host.innerHTML = `<h3>Messages reçus${unread ? ` <span class="badge">${unread}</span>` : ''}</h3>
      ${st ? `<p class="meta">Utilisateurs comptés (anonymes)&nbsp;: <b>${st.semaine}</b> cette semaine, <b>${st.mois}</b> sur 30&nbsp;jours, dont ${st.solo} en solo. Profils communauté&nbsp;: ${st.profils}.</p>` : ''}
      ${list.length ? '' : '<p class="meta">Aucun message pour l\'instant.</p>'}
      ${list.map((m, i) => `<div class="msg-it${m.lu ? '' : ' new'}" data-i="${i}"><p class="msg-meta"><b>${esc(m.who || 'Anonyme')}</b> · ${esc(when(m.created))}${m.version ? ' · ' + esc(m.version) : ''}${m.device ? ' · ' + esc(m.device) : ''}</p>
        <p class="msg-txt">${esc(m.message)}</p>
        <div class="row">${m.lu ? '' : '<button type="button" class="btn small" data-m="lu">Marquer comme lu</button>'}<button type="button" class="btn small danger" data-m="del">Effacer</button></div></div>`).join('')}
      <p class="meta" style="margin-top:8px">Effacés automatiquement au bout d'un an.</p>`;
    host.querySelectorAll('.msg-it').forEach((it) => {
      const m = list[+it.dataset.i];
      it.querySelectorAll('[data-m]').forEach((b) => {
        const go = async () => {
          try {
            const r = await call(b.dataset.m === 'del' ? 'DELETE' : 'POST', '/admin/messages/' + encodeURIComponent(m.id), b.dataset.m === 'del' ? undefined : { lu: true });
            list = b.dataset.m === 'del' ? list.filter((x) => x.id !== m.id) : list.map((x) => (x.id === m.id ? { ...x, lu: true } : x));
            setInbox(r.inbox); paint();
          } catch (e) { toast(e.message); }
        };
        if (b.dataset.m === 'del') holdToConfirm(b, go, { ms: 900 }); else b.onclick = go;
      });
    });
  };
  paint();
}

// ---------- Invitation reçue par lien (?cordee=CODE) ----------
// Tant qu'une invitation attend, la question « Créer ton profil ? » n'est pas posée : l'invitation y mène.
export let inviteWaiting = false;
export function handleInvite(code) {
  const c = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  if (c.length !== 6) return;
  inviteWaiting = true;
  const go = () => {
    if (!document.getElementById('modal').hidden || !settings.get('pseudo', '').trim()) { setTimeout(go, 700); return; }
    navigate('historique', 'cordees');
    setTimeout(() => openJoin(document.getElementById('h-body'), c), 350);
  };
  setTimeout(go, 900);
}

// Au lancement : profil rafraîchi et envois en attente, sans rien demander.
export function startCommunity() {
  if (!hasProfile()) return;
  refreshMe().then((me) => { if (me && me.member) { flushSync(); pushProgress(); } }).catch(() => {});
}
