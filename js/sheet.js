// Fiche d'un lieu et fiche d'une randonnée (feuille basse).
import { slopeProfileSvg, slopeLegend } from './slope.js';
import { idealHike, idealLabel, isHidden } from './ideal.js';
import { weatherHtml, bindWeather } from './weather.js';
import { CONFIG, TYPES, seasonNote } from './config.js';
import { hikesFor, loadCircuit, ensureCorridor } from './hikes.js';
import { overpass } from './overpass.js';
import { imageOf, fillCredits } from './places.js';
import { store, want, fits, wantActive, bus } from './state.js';
import { showTrace, clearTrace, glyph, focus, map, wakeTiles } from './map.js';
import { shareGpx } from './gpx.js';
import { startGuide } from './guide.js';
import { shareHike, sharePlace } from './share.js';
import { openLogForm } from './pages.js';
import { fillAvis } from './community.js';
import { esc, fmtKm, fmtM, fmtDur, toast, settings, slugOf } from './util.js';
import { barButton, morph, swapContent } from './motion.js';
import { haptic } from './haptic.js';

const $ = (s, r = document) => r.querySelector(s);
const el = () => document.getElementById('sheet');
let current = { place: null, data: null, hike: null, more: false, back: null };
let token = 0;

const X = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const IC = {
  heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.500-7 10-7 10z"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  go: '<svg viewBox="0 0 24 24"><path d="M12 3l7 18-7-4-7 4 7-18z"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>',
  save: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4V3z"/></svg>',
  share: '<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.3M8.3 13.2l7.4 4.3"/></svg>',
};
const LV = { facile: 'Facile', moyenne: 'Moyenne', difficile: 'Difficile' };

function frame(inner) {
  const s = el();
  s.classList.remove('half');
  s.innerHTML = `<div class="grip" role="button" aria-label="Réduire ou agrandir la fiche"></div><button class="close" type="button" aria-label="Fermer">${X}</button><div class="body">${inner}</div>`;
  // Arrivée par le bas, avec un léger rebond, seulement quand la fiche était fermée.
  if (s.hidden) { s.classList.remove('enter'); void s.offsetWidth; s.classList.add('enter'); }
  s.hidden = false;
  $('.close', s).onclick = closeSheet;
  $('.grip', s).onclick = () => s.classList.toggle('peek');
  document.getElementById('fabs').style.transform = 'translateY(-9999px)';
}

// Retour en glissant : sur la fiche d'une rando, glisser vers la droite n'importe où ramène au lieu.
let backSwipeReady = false;
function initBackSwipe() {
  if (backSwipeReady) return;
  backSwipeReady = true;
  const s = el();
  let x0 = 0, y0 = 0, t0 = 0, on = false, drag = false, dx = 0;
  const blocked = (t) => {
    for (let n = t; n && n !== s; n = n.parentElement) {
      if (/^(INPUT|TEXTAREA|SELECT|CANVAS)$/.test(n.tagName) || n.hasAttribute('data-noswipe')) return true;
      if (n.scrollWidth > n.clientWidth + 4 && /(auto|scroll)/.test(getComputedStyle(n).overflowX)) return true;
    }
    return false;
  };
  const body = () => $('.body', s);
  const snap = () => { const b = body(); if (!b) return; b.style.transition = 'transform .25s cubic-bezier(.2,.9,.3,1.2), opacity .25s'; b.style.transform = ''; b.style.opacity = ''; setTimeout(() => { b.style.transition = ''; }, 260); };
  s.addEventListener('touchstart', (e) => {
    on = false; drag = false; dx = 0;
    if (e.touches.length !== 1 || !current.hike || !$('#back', s) || blocked(e.target)) return;
    on = true; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now();
  }, { passive: true });
  s.addEventListener('touchmove', (e) => {
    if (!on) return;
    dx = e.touches[0].clientX - x0;
    const dy = e.touches[0].clientY - y0;
    if (!drag) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { on = false; return; }
      if (dx < 12) return;
      drag = true;
    }
    const b = body();
    b.style.transition = '';
    b.style.transform = `translateX(${Math.max(0, dx)}px)`;
    b.style.opacity = String(1 - Math.min(0.5, dx / innerWidth));
  }, { passive: true });
  s.addEventListener('touchend', () => {
    if (!on) return;
    on = false;
    if (!drag) return;
    const dt = Math.max(1, Date.now() - t0);
    if (!(dx > 90 || (dx > 40 && dx / dt > 0.5))) { snap(); return; }
    const b = body();
    b.style.transition = 'transform .17s ease-in, opacity .17s';
    b.style.transform = `translateX(${innerWidth}px)`;
    b.style.opacity = '0';
    setTimeout(() => {
      const bk = $('#back', s);
      if (bk) bk.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: -1 }));
      const nb = body();
      if (nb) { nb.style.cssText = ''; nb.classList.remove('back-in'); void nb.offsetWidth; nb.classList.add('back-in'); }
    }, 170);
  }, { passive: true });
  s.addEventListener('touchcancel', () => { if (drag) snap(); on = false; }, { passive: true });
}

// Départ de la boucle, dit franchement : parking repéré ou pas, pour qu'il n'y ait pas de surprise en arrivant.
const START = {
  parking: ['Départ d\'un parking', 'Itinéraire jusqu\'au parking', ''],
  gare: ['Départ de la gare', 'Itinéraire jusqu\'à la gare', 'En voiture, gare-toi sur le parking de la gare ou à proximité.'],
  village: ['Départ du village', 'Itinéraire jusqu\'au village', 'Pas de parking repéré : gare-toi dans le village, sur une place autorisée.'],
  route: ['Départ en bord de route', 'Itinéraire jusqu\'au départ', 'Pas de parking repéré : gare-toi en bord de forêt sans gêner, ou sur un parking proche.'],
  balise: ['Départ du sentier balisé', 'Itinéraire jusqu\'au début du sentier', 'Pas de parking repéré : gare-toi en bord de forêt sans gêner, ou sur un parking proche.'],
};
const LIFT_OF = { 'téléphérique': 'du téléphérique', 'télécabine': 'de la télécabine', 'télésiège': 'du télésiège', 'funiculaire': 'du funiculaire' };
// Rando qui commence en haut d'une remontée : on le dit dès la liste, et l'itinéraire mène à la station du bas.
function liftHtml(h) {
  const l = h.start.lift;
  const of = LIFT_OF[l.type] || 'de la remontée';
  const url = `https://www.google.com/maps/dir/?api=1&destination=${l.lat.toFixed(5)},${l.lon.toFixed(5)}`;
  return `<div class="start-box lift"><p><b>Montée en ${esc(l.type)}</b>${l.name ? ` : ${esc(l.name)}` : ''}. La rando part de l'arrivée en haut. <span class="note">Remontée payante, ouverte selon la saison et la météo : vérifie les horaires avant de partir, et l'heure de la dernière descente.</span></p><a class="btn small wide" href="${url}" target="_blank" rel="noopener">Itinéraire jusqu'à la station ${of}</a>${transitHtml(l)}</div>`;
}
function startHtml(h) {
  if (!h.start || h.start.kind === 'import') return '';
  if (h.start.kind === 'remontee' && h.start.lift) return liftHtml(h);
  const [what, btn, tip] = START[h.start.kind] || START.route;
  const name = h.start.name ? ` : ${esc(h.start.name)}` : '';
  const url = `https://www.google.com/maps/dir/?api=1&destination=${h.start.lat.toFixed(5)},${h.start.lon.toFixed(5)}`;
  return `<div class="start-box"><p><b>${what}</b>${name}.${tip ? ` <span class="note">${tip}</span>` : ''}</p><a class="btn small wide" href="${url}" target="_blank" rel="noopener">${btn}</a>${transitHtml(h.start)}</div>`;
}
// Sans voiture : arrêts de bus, gares et remontées proches du départ (OpenStreetMap, à la demande),
// puis l'itinéraire en transports en commun jusqu'au départ.
const transitHtml = (pt) => `<button type="button" class="btn small wide" id="a-transit" data-lat="${pt.lat.toFixed(5)}" data-lon="${pt.lon.toFixed(5)}">En train ou en bus</button><div class="transit" id="transit-box" hidden></div>`;
const STOP_KIND = { gare: 'Gare', bus: 'Arrêt de bus', tram: 'Arrêt de tram', remontee: 'Remontée' };
function distM(a, b) {
  const r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos(((a[0] + b[0]) / 2) * r), y = (b[0] - a[0]) * r;
  return Math.sqrt(x * x + y * y) * 6371000;
}
export async function showTransit(btn) {
  const box = btn.nextElementSibling;
  const lat = +btn.dataset.lat, lon = +btn.dataset.lon;
  const dir = `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(5)},${lon.toFixed(5)}&travelmode=transit`;
  btn.hidden = true; box.hidden = false;
  box.innerHTML = '<div class="loading small" role="status"><span class="spin"></span>Arrêts proches du départ</div>';
  let stops = [];
  try {
    const q = `[out:json][timeout:20];(node(around:1600,${lat},${lon})[railway~"^(station|halt)$"];node(around:1000,${lat},${lon})[highway=bus_stop];node(around:1000,${lat},${lon})[public_transport=platform][bus=yes];node(around:1000,${lat},${lon})[railway=tram_stop];node(around:1600,${lat},${lon})[aerialway=station];);out body 80;`;
    const els = await overpass(q, 25000);
    const seen = new Map();
    for (const e of els || []) {
      if (e.lat == null) continue;
      const t = e.tags || {};
      const kind = t.railway === 'station' || t.railway === 'halt' ? 'gare' : t.railway === 'tram_stop' ? 'tram' : t.aerialway ? 'remontee' : 'bus';
      const name = String(t.name || '').trim() || (kind === 'bus' ? 'Arrêt sans nom' : STOP_KIND[kind]);
      const d = Math.round(distM([lat, lon], [e.lat, e.lon]) * 1.25);
      const k = kind + '|' + name.toLowerCase();
      if (!seen.has(k) || seen.get(k).d > d) seen.set(k, { kind, name, d });
    }
    const rank = (x) => (x.kind === 'gare' && x.d < 1800 ? 0 : 1); // une gare à distance de marche passe devant
    let all = [...seen.values()];
    if (all.some((x) => x.name !== 'Arrêt sans nom')) all = all.filter((x) => x.name !== 'Arrêt sans nom');
    stops = all.sort((a, b) => rank(a) - rank(b) || a.d - b.d).slice(0, 3);
  } catch { stops = null; }
  const walk = (d) => `${d < 1000 ? Math.round(d / 10) * 10 + ' m' : fmtKm(d)}, ${Math.max(1, Math.round(d / 75))} min à pied`;
  box.innerHTML = (stops === null ? '<p class="note">Arrêts introuvables pour le moment (réseau ?). L\'itinéraire en transports te proposera les plus proches.</p>'
    : stops.length ? `<ul class="stops">${stops.map((x) => `<li><b>${esc(STOP_KIND[x.kind])}</b> ${esc(x.name)}<span class="note">${walk(x.d)}</span></li>`).join('')}</ul>`
    : '<p class="note">Aucun arrêt repéré à moins d\'un quart d\'heure à pied du départ : l\'itinéraire en transports te proposera le plus proche.</p>')
    + `<a class="btn small wide" href="${dir}" target="_blank" rel="noopener">Itinéraire en transports en commun</a><p class="note">Vérifie les horaires : en montagne, bien des lignes ne roulent qu'en saison ou le week-end.</p>`;
}

export function closeSheet() {
  token++;
  const s = el();
  s.hidden = true; s.classList.remove('peek', 'half');
  s.innerHTML = '';
  clearTrace();
  current = { place: null, data: null, hike: null, more: false, back: null };
  document.getElementById('fabs').style.transform = '';
  bus.emit('sheet', false);
}

function nums(h) {
  return `<span>${fmtKm(h.meters)}</span><span>${h.up === null ? '—' : h.up + ' m'}<small>montée</small></span><span>${fmtDur(h.minutes)}</span>`;
}
const HEART_D = 'M12 20s-7-4.5-7-10a4 4 0 017-2.5A4 4 0 0119 10c0 5.5-7 10-7 10z';
const LHEART = `<svg viewBox="0 0 24 24" class="lheart"><clipPath id="hclip"><path d="${HEART_D}"/></clipPath><g clip-path="url(#hclip)"><path class="liq" d="M-12 13q3-2.4 6 0t6 0t6 0t6 0t6 0t6 0t6 0t6 0t6 0V32H-12z"/></g><path d="${HEART_D}"/></svg>`;

function signHtml(h, extra = '') {
  const kind = (h.source === 'balise' ? 'Circuit balisé' : h.source === 'import' ? 'Trace importée' : h.kind === 'boucle' ? 'Boucle' : 'Aller-retour')
    + (h.start && h.start.lift ? ' · ' + h.start.lift.type : '');
  const off = wantActive() && !fits(h) ? ' off' : '';
  return `<button type="button" class="sign ${h.level}${off}${extra}" data-hike="${h.id}">
    <span class="blaze"><i></i></span>
    <span class="txt"><span class="lv">${LV[h.level]} · ${kind}</span><span class="ttl">${esc(h.title)}</span><span class="nums">${nums(h)}</span></span>
  </button>`;
}

// Mention de l'auteur et de la licence sous la photo du lieu (exigée par les licences Creative Commons).
function photoCredit(p, img) {
  if (p.local && p.local.credit) return `<p class="credit">Photo : ${p.local.url ? `<a href="${esc(p.local.url)}" target="_blank" rel="noopener">${esc(p.local.credit)}</a>` : esc(p.local.credit)}</p>`;
  if (!img) return '';
  setTimeout(() => fillCredits(), 0);
  return `<p class="credit" data-wcredit="${esc(img)}">Photo : Wikimedia</p>`;
}

function headHtml(p) {
  const img = imageOf(p);
  const t = TYPES[p.type] || TYPES.lieu;
  const meta = [t.one, p.ele ? p.ele + ' m' : '', p.massif || p.where || ''].filter(Boolean).join(', ');
  const done = store.doneEntry(p);
  const caution = seasonNote(p) ? `<p class="caution"><span aria-hidden="true">⚠️</span> ${esc(seasonNote(p))}</p>` : '';
  // Rangée d'actions façon Plans : quatre gros boutons, icône au-dessus du libellé.
  const go = `https://www.google.com/maps/dir/?api=1&destination=${p.lat.toFixed(5)},${p.lon.toFixed(5)}`;
  const quick = `<div class="quick acts">
    <button type="button" class="chip heart act${store.isWished(p) ? ' on' : ''}" id="q-wish" aria-pressed="${store.isWished(p)}">${LHEART}<span>${store.isWished(p) ? 'Mon envie' : 'Envie'}</span></button>
    <button type="button" class="chip act${done ? ' on' : ''}" id="q-done"${done ? ` aria-label="${esc('Faite le ' + frDate(done.date))}"` : ''}>${IC.check}<span>${done ? 'Faite' : 'Déjà faite'}</span></button>
    <button type="button" class="chip act" id="q-share">${IC.share}<span>Partager</span></button>
    <a class="chip act" id="q-go" href="${go}" target="_blank" rel="noopener">${IC.go}<span>Y aller</span></a>
  </div>`;
  // Avec une photo : grande image en tête de fiche, nom par-dessus. Les photos Wikimedia sont demandées plus grandes.
  if (img) {
    const big = String(img).replace(/([?&]width=)\d+/, '$1900');
    return `<div class="place-head has-hero">
    <div class="photo" role="img" aria-label="${esc('Photo : ' + p.name)}" style="background-image:url('${big.replace(/'/g, '%27')}')"><div class="ph-tx"><h2>${esc(p.name)}</h2><p class="meta">${esc(meta)}</p></div></div>
    ${photoCredit(p, img)}${p.desc ? `<p class="desc">${esc(p.desc)}</p>` : ''}${caution}
  </div>${quick}`;
  }
  return `<div class="place-head">
    <div class="photo" style="color:${t.color}">${glyph(p.type)}</div>
    <div><h2>${esc(p.name)}</h2><p class="meta">${esc(meta)}</p>${p.desc ? `<p class="desc">${esc(p.desc)}</p>` : ''}${caution}</div>
  </div>${quick}`;
}
export const frDate = (iso) => {
  let s = String(iso || '');
  // Date complète venue de la feuille du groupe (« 2026-11-16T23:00:00.000Z ») : on la ramène au jour local.
  if (s.includes('T')) { const t = new Date(s); if (!isNaN(t)) s = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; }
  const [y, m, d] = s.split('-'); return d ? `${d.slice(0, 2)}/${m}/${y}` : s;
};

function fill(tpl, p) {
  const dLat = 0.035, dLon = 0.05;
  return tpl.replace('{q}', encodeURIComponent(p.adhoc ? 'Lieu' : p.name))
    .replace('{lat}', p.lat.toFixed(5)).replace('{lon}', p.lon.toFixed(5))
    .replace('{s}', (p.lat - dLat).toFixed(4)).replace('{n}', (p.lat + dLat).toFixed(4))
    .replace('{w}', (p.lon - dLon).toFixed(4)).replace('{e}', (p.lon + dLon).toFixed(4));
}
function inSwitzerland(p) {
  if (p.country) return p.country === 'CH';
  return p.lat > 45.8 && p.lat < 47.81 && p.lon > 5.95 && p.lon < 10.5 && !(p.lat > 47.6 && p.lon < 7.5);
}
function linksHtml(p) {
  const direct = settings.get('directLinks', true);
  const out = [];
  for (const pf of CONFIG.platforms) {
    if (pf.onlyCH && !inSwitzerland(p)) continue;
    const tpl = (direct && pf.direct) || (p.adhoc ? pf.direct : pf.web) || pf.direct;
    if (!tpl) continue;
    out.push(`<a href="${esc(fill(tpl, p))}" target="_blank" rel="noopener"${pf.main ? ' class="main"' : ''}>${pf.label}</a>`);
  }
  return `<div class="links">${out.join('')}</div>`;
}

const COL = { red: '#d9342b', blue: '#1f62b0', yellow: '#f5c400', green: '#2e8b57', white: '#ffffff', black: '#151515', orange: '#f08a24', brown: '#7a4b2a', purple: '#7b3fa0', gray: '#8a8f8c', grey: '#8a8f8c' };
export function symHtml(symbol) {
  const parts = (symbol || '').split(':');
  if (parts.length < 2) return '<span class="sym"></span>';
  const bg = COL[(parts[1] || 'white').split('_')[0]] || '#fff';
  const [fc, ...shapeParts] = (parts[2] || '').split('_');
  const color = COL[fc] || COL[parts[0]] || '#888';
  const shape = shapeParts.join('_');
  let st = `width:12px;height:12px;background:${color}`;
  if (shape === 'bar' || shape === 'rectangle' || shape === 'lower' || shape === 'upper') st = `width:20px;height:9px;background:${color}`;
  else if (shape === 'stripe') st = `width:8px;height:18px;background:${color}`;
  else if (shape === 'dot') st = `width:12px;height:12px;border-radius:50%;background:${color}`;
  else if (shape === 'circle') st = `width:14px;height:14px;border-radius:50%;border:3.5px solid ${color}`;
  else if (shape === 'triangle') st = `width:16px;height:14px;background:${color};clip-path:polygon(50% 0,100% 100%,0 100%)`;
  else if (shape === 'diamond') st = `width:13px;height:13px;background:${color};transform:rotate(45deg) scale(.85)`;
  else if (shape === 'cross') st = `width:16px;height:16px;background:${color};clip-path:polygon(38% 0,62% 0,62% 38%,100% 38%,100% 62%,62% 62%,62% 100%,38% 100%,38% 62%,0 62%,0 38%,38% 38%)`;
  else if (shape === 'x') st = `width:16px;height:16px;background:${color};clip-path:polygon(15% 0,50% 35%,85% 0,100% 15%,65% 50%,100% 85%,85% 100%,50% 65%,15% 100%,0 85%,35% 50%,0 15%)`;
  return `<span class="sym" style="background:${bg}"><i style="${st}"></i></span>`;
}

// Lien partagé : ouvre le lieu puis la rando demandée (numéro dans la liste du lieu).
export async function openShared(place, n) {
  wakeTiles();
  await openPlace(place);
  const list = current.data && current.data.hikes;
  if (!n || !list || !list.length) return;
  const h = list.find((x) => x.id === `${slugOf(place.name)}-${n}`) || list[n - 1];
  if (h) openHike(h, { place });
}

// ---------- Fiche d'un lieu ----------
export async function openPlace(place, opts = {}) {
  wakeTiles();
  const my = ++token;
  current = { place, data: null, hike: null, more: false, back: null };
  bus.emit('sheet', true);
  frame(headHtml(place) + `<div class="section"><h3>Randonnées</h3><div id="hikes"><div class="skel" aria-hidden="true">${'<span class="sk"><i></i><b></b><b class="s"></b></span>'.repeat(3)}</div><div class="loading small" role="status"><span class="spin"></span><span id="step">Préparation</span></div><p class="note" id="slowhint" hidden>Les serveurs gratuits de sentiers sont chargés en ce moment : ça arrive. Les lieux de la sélection, cerclés de jaune sur la carte, s'ouvrent tout de suite.</p></div></div>
    <div class="section avis" id="avis" hidden></div>
    <div class="section"><h3>Sur les plateformes</h3>${linksHtml(place)}<p class="note" style="margin-top:8px">Pour d'autres avis, photos et variantes.</p></div>`);
  bindHead(place);
  avis(place);
  if (opts.focus !== false) focus(place.lat, place.lon, Math.max(map.getZoom(), 13), 120);
  // Compteur de secondes pendant le calcul, et un mot d'explication s'il traîne.
  const t0 = Date.now(); let stepText = 'Préparation';
  const tick = setInterval(() => {
    if (my !== token || !$('#step')) return clearInterval(tick);
    const s = Math.round((Date.now() - t0) / 1000);
    $('#step').textContent = stepText + (s >= 3 ? ` · ${s} s` : '');
    if (s >= 12 && $('#slowhint')) $('#slowhint').hidden = false;
  }, 1000);
  try {
    const data = await hikesFor(place, (s) => { stepText = s; if (my === token && $('#step')) $('#step').textContent = s; }, opts.force);
    clearInterval(tick);
    if (my !== token) return;
    current.data = data;
    renderHikes();
  } catch (err) {
    clearInterval(tick);
    if (my !== token) return;
    $('#hikes').innerHTML = `<div class="sign-empty">${esc(err.message)}. Vérifie le réseau puis réessaie.</div><button type="button" class="more" id="retry">Réessayer</button>`;
    $('#retry').onclick = () => openPlace(place, { focus: false, force: true });
  }
}

function bindHead(place) {
  $('#q-wish').onclick = async () => {
    await store.toggleWish(place);
    const b = $('#q-wish'), on = store.isWished(place);
    if (on) haptic();
    if (!b) return;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
    swapContent(b.querySelector(':scope > span'), on ? 'Mon envie' : 'Envie');
    b.classList.remove('fill-now');
    if (on) { void b.offsetWidth; b.classList.add('fill-now'); }
  };
  $('#q-done').onclick = () => openLogForm({ place, onSaved: refreshHead });
  if ($('#q-share')) $('#q-share').onclick = () => sharePlace(place);
}
// Avis de la communauté et état récent du sentier, chargés sans retarder la fiche.
function avis(place) {
  fillAvis(place, $('#avis'), () => openLogForm({ place, publish: true, onSaved: refreshHead }));
}
function refreshHead() {
  if (!current.place || current.hike) return;
  const body = $('.body', el());
  const tmp = document.createElement('div');
  tmp.innerHTML = headHtml(current.place);
  body.querySelector('.place-head').replaceWith(tmp.querySelector('.place-head'));
  body.querySelector('.quick').replaceWith(tmp.querySelector('.quick'));
  bindHead(current.place);
}

function renderHikes() {
  const { data, place } = current;
  const box = $('#hikes');
  if (!box) return;
  if (!data.hikes.length) {
    box.innerHTML = `<div class="sign-empty">${esc(data.reason)}</div>`;
  } else {
    const firsts = [], rest = [];
    const html = CONFIG.levels.map((l) => {
      const list = data.hikes.filter((h) => h.level === l.id);
      // À niveau égal, on met en avant la proposition qui colle à l'envie du jour.
      const pick = list.find((h) => fits(h)) || list[0];
      if (!pick) return `<div class="sign-empty">Pas de proposition ${l.label.toLowerCase()} autour de ce lieu.</div>`;
      firsts.push(pick.id);
      rest.push(...list.filter((h) => h !== pick));
      return signHtml(pick);
    }).join('');
    const more = rest.length ? (current.more
      ? `<div class="signs" style="margin-top:10px">${rest.map((h) => signHtml(h)).join('')}</div>`
      : `<button type="button" class="more" id="more">${rest.length > 1 ? `Voir les ${rest.length} autres propositions` : 'Voir l\'autre proposition'}</button>`) : '';
    const hidden = wantActive() && data.hikes.every((h) => !fits(h)) ? '<p class="note" style="margin-bottom:8px">Aucune proposition ne correspond à ton envie du jour. Les voici quand même, en grisé.</p>' : '';
    box.innerHTML = hidden + `<div class="signs">${html}</div>${more}`;
  }
  const way = [];
  if (data.partial.length || data.passing.length) {
    const rows = data.partial.map((p) => `<li>${symHtml(p.symbol)}<span>${esc(p.name)}</span><button type="button" data-rel="${p.id}">Charger ce circuit</button></li>`)
      .concat(data.passing.filter((p) => !data.partial.some((q) => q.id === p.id)).map((p) => `<li>${symHtml(p.symbol)}<span>${esc(p.name)}</span></li>`));
    way.push(`<div class="section" id="waysec"><h3>Balisage sur place</h3><ul class="waymarks">${rows.join('')}</ul></div>`);
  }
  const foot = `<p class="note" style="margin-top:16px">Tracés calculés sur les sentiers d'OpenStreetMap, dénivelé approché${data.noEle ? ' (altitudes indisponibles pour certaines propositions)' : ''}. <button type="button" class="more" id="recalc" style="margin:0;font-size:inherit">Recalculer</button></p>`;
  const old = document.getElementById('waysec'); if (old) old.remove();
  const oldFoot = document.getElementById('foot'); if (oldFoot) oldFoot.remove();
  $('.body', el()).insertAdjacentHTML('beforeend', way.join('') + `<div id="foot">${foot}</div>`);
  box.querySelectorAll('[data-hike]').forEach((b) => { b.onclick = () => morph(b, () => openHike(data.hikes.find((h) => h.id === b.dataset.hike), { place }), () => $('.sign.sel', el())); });
  if ($('#more')) $('#more').onclick = () => { current.more = true; renderHikes(); };
  $('#recalc').onclick = () => openPlace(place, { focus: false, force: true });
  document.querySelectorAll('#waysec [data-rel]').forEach((b) => {
    b.onclick = async () => {
      b.disabled = true; b.textContent = 'Chargement';
      try {
        const meta = data.partial.find((p) => String(p.id) === b.dataset.rel);
        const h = await loadCircuit(meta, place);
        data.hikes.push(h);
        openHike(h, { place });
      } catch (err) { toast(err.message, 5000); b.disabled = false; b.textContent = 'Charger ce circuit'; }
    };
  });
}

// ---------- Fiche d'une randonnée ----------
export function profileSvg(prof) {
  if (!prof || prof.length < 3) return '';
  let lo = Infinity, hi = -Infinity;
  for (const [, e] of prof) { if (e < lo) lo = e; if (e > hi) hi = e; }
  return slopeProfileSvg(prof) + slopeLegend() + `<p class="note" style="display:flex;justify-content:space-between"><span>Point bas ${Math.round(lo)} m</span><span>Point haut ${Math.round(hi)} m</span></p>`;
}

// Nom d'un balisage en toutes lettres : « le rectangle rouge », « l'anneau bleu ».
const SHAPES = { bar: ['rectangle', 'm'], rectangle: ['rectangle', 'm'], lower: ['bande', 'f'], upper: ['bande', 'f'], stripe: ['bande verticale', 'f'], circle: ['anneau', 'm'], dot: ['disque', 'm'], triangle: ['triangle', 'm'], diamond: ['losange', 'm'], cross: ['croix', 'f'], x: ['croix de Saint-André', 'f'], corner: ['coin', 'm'], turned_t: ['T', 'm'] };
const COLN = { red: ['rouge', 'rouge'], blue: ['bleu', 'bleue'], yellow: ['jaune', 'jaune'], green: ['vert', 'verte'], white: ['blanc', 'blanche'], black: ['noir', 'noire'], orange: ['orange', 'orange'], brown: ['marron', 'marron'], purple: ['violet', 'violette'] };
export function symName(symbol) {
  const parts = (symbol || '').split(':');
  const [fc, ...sp] = (parts[2] || '').split('_');
  const shape = SHAPES[sp.join('_')];
  const col = COLN[fc] || COLN[parts[0]];
  if (!shape || !col) return 'son balisage';
  const [noun, g] = shape;
  const adj = col[g === 'f' ? 1 : 0];
  const art = /^[aeiouyé]/i.test(noun) ? "l'" : g === 'f' ? 'la ' : 'le ';
  if (noun.includes(' ')) { const [n0, ...rest] = noun.split(' '); return `${art}${n0} ${adj} ${rest.join(' ')}`.replace(/ de Saint-André$/, ' de Saint-André'); }
  return `${art}${noun} ${adj}`;
}
const TURN_TXT = { G: 'à gauche', D: 'à droite', LG: 'légèrement à gauche', LD: 'légèrement à droite', TD: 'tout droit', DG: 'en épingle à gauche', DD: 'en épingle à droite' };
export const turnText = (code) => TURN_TXT[code] || '';

// Carnet de route : de quoi marcher en regardant les balises plutôt que le téléphone.
export function roadbookHtml(h) {
  const marks = h.marks || [];
  if (!marks.length) return '';
  const turns = h.turns || [];
  const len = (m) => (m >= 1000 ? fmtKm(m) : fmtM(Math.round(m / 10) * 10));
  const startTxt = h.start && h.start.name ? esc(h.start.name) : 'le point de départ';
  const rows = [`<li class="rb-end"><span class="sym rb-dot"></span><span><b>Départ</b> depuis ${startTxt}</span></li>`];
  for (const [a, b, sym, name] of marks) {
    const n = turns.filter(([at]) => at >= a && at < b).length;
    const crossings = n ? `, ${n} intersection${n > 1 ? 's' : ''}` : '';
    if (sym) rows.push(`<li>${symHtml(sym)}<span>Suis <b>${symName(sym)}</b>${name ? ` <span class="note">(${esc(name)})</span>` : ''} sur ${len(b - a)}${crossings}</span></li>`);
    else rows.push(`<li><span class="sym rb-none"></span><span>Pas de balisage sur ${len(b - a)} : suis la trace${crossings}</span></li>`);
  }
  rows.push(`<li class="rb-end"><span class="sym rb-dot"></span><span><b>Arrivée</b> ${h.kind === 'itinéraire' ? 'au bout de l\'itinéraire' : 'de retour au départ'}</span></li>`);
  const tlist = turns.length ? `<details class="rb-turns"><summary>Voir les ${turns.length} intersections</summary><ol>${turns.map(([at, c]) => `<li><b>${fmtKm(at)}</b> ${turnText(c)}</li>`).join('')}</ol></details>` : '';
  return `<div class="section" id="roadbook"><h3>Carnet de route</h3><p class="note">De quoi marcher les yeux sur les balises : repère les symboles avant de partir, le téléphone peut rester dans le sac.</p><ol class="rb">${rows.join('')}</ol>${tlist}</div>`;
}

export function warnsOf(h) {
  const w = [];
  if (h.alpine) w.push('Passage de niveau alpin sur le tracé : réservé aux randonneurs expérimentés et équipés.');
  else if (h.demanding) w.push('Passage exigeant sur le tracé (pied sûr nécessaire).');
  if (h.road > 0.25) w.push(`Environ ${Math.round(h.road * 100)} % du parcours sur route ou rue.`);
  if (h.source === 'calcul' && h.marked < 0.4) w.push('Peu de sentiers balisés sur ce tracé : garde la trace sous les yeux.');
  if (h.source === 'calcul' && h.maxUnsure > 100) w.push(`Environ ${Math.round(h.unsure * h.meters / 10) * 10} m de sentier peu décrit sur la carte, en pointillés orange sur le tracé : il peut être étroit ou peu marqué. Repère-le avant de partir.`);
  if (h.up === null) w.push('Altitudes indisponibles : le niveau est estimé sur la distance seule.');
  if (h.kind === 'itinéraire') w.push('Itinéraire en ligne : prévois le retour depuis l\'arrivée.');
  return w;
}

export function openHike(h, ctx = {}) {
  wakeTiles();
  if (!h) return;
  initBackSwipe();
  token++;
  current.hike = h;
  if (ctx.place) current.place = ctx.place;
  bus.emit('sheet', true);
  const saved = store.isSaved(h.id);
  const back = ctx.place ? `<button type="button" class="back" id="back" aria-label="Retour à ${esc(ctx.place.name)}"><span class="chev" aria-hidden="true"></span>${esc(ctx.place.name)}</button>` : '';
  const warns = warnsOf(h);
  const startTxt = startHtml(h);
  const wmt = h.relId ? `<a class="btn small wide" href="${CONFIG.waymarkedGpx.replace('{id}', h.relId)}" target="_blank" rel="noopener">Fiche officielle du circuit (Waymarked Trails)</a>` : '';
  const site = h.website ? `<a class="btn small wide" href="${esc(h.website)}" target="_blank" rel="noopener">Page officielle du circuit</a>` : '';
  frame(`${back}${signHtml(h, ' sel')}
    <div class="hike-card">
      <div class="facts">
        <div><b>${fmtKm(h.meters)}</b><span>distance</span></div>
        <div><b>${h.up === null ? '—' : h.up + ' m'}</b><span>montée</span></div>
        <div><b>${h.down == null ? '—' : h.down + ' m'}</b><span>descente</span></div>
        <div><b>${fmtDur(h.minutes)}</b><span>de marche</span></div>
      </div>
      ${(() => { const pl = ctx.place || current.place; const t = pl ? idealLabel([...idealHike({ km: h.meters / 1000, up: h.up || 0 }, pl.type), ...(isHidden(pl) ? ['baroudeur'] : [])]) : ''; return t ? `<p class="ideal-line"><span class="ideal-tag">${esc(t)}</span></p>` : ''; })()}
      ${profileSvg(h.prof)}
      ${roadbookHtml(h)}
      ${weatherHtml()}
      ${startTxt}
      ${warns.length ? `<ul class="warns">${warns.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
      <div class="actions">
        <button type="button" class="btn main" id="a-gpx">${IC.down}Trace GPX</button>
        <button type="button" class="btn" id="a-save">${IC.save}${saved ? 'Gardée hors ligne' : 'Garder hors ligne'}</button>
        <button type="button" class="btn wide" id="a-done">${IC.check}Je l'ai faite</button>
        <button type="button" class="btn wide" id="a-share">${IC.share}Envoyer à un pote</button>
        ${site}${wmt}
      </div>
    </div>
    <p class="note" style="margin-top:12px">Le bouton « Trace GPX » ouvre le partage de l'iPhone : choisis Organic Maps pour l'y importer.</p>
    <div class="cta-bar"><button type="button" class="btn go" id="a-go">${IC.go}Lancer la rando</button></div>`);
  el().classList.remove('peek');
  el().classList.add('half');
  // Le tracé tient en entier dans la partie de carte visible au-dessus de la fiche (hauteur réelle de la fiche).
  showTrace(h, { corridor: true, pad: { top: 84, bottom: Math.max(el().offsetHeight, Math.round(window.innerHeight * 0.5)) + 14 } });
  if ($('#a-transit')) $('#a-transit').onclick = (e) => showTransit(e.currentTarget);
  if ($('#back')) $('#back').onclick = (e) => {
    const back = () => { clearTrace(); reopenPlace(); };
    if (e && e.detail === -1) return back(); // retour glissé : la fiche est déjà partie sur le côté
    morph($('.sign.sel', el()), back, () => el().querySelector(`#hikes [data-hike="${h.id}"]`));
  };
  // Jour de rando choisi : gardé en date réelle, ramené à aujourd'hui une fois passé.
  const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  bindWeather(h, el(), {
    get: () => { const s = settings.get('hikeDay', null); if (!s) return 0; const [y, m, d] = s.split('-').map(Number); return Math.max(0, Math.round((new Date(y, m - 1, d) - today()) / 86400000)); },
    set: (i) => { const d = today(); d.setDate(d.getDate() + i); settings.set('hikeDay', `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`); },
  });
  $('.sign.sel', el()).onclick = () => el().classList.toggle('peek');
  $('#a-gpx').onclick = async () => {
    const r = await shareGpx(h);
    if (r === 'telechargement') toast('Trace téléchargée : ouvre le fichier avec Organic Maps.');
  };
  // Les sentiers voisins (carte de terrain hors ligne) se chargent en arrière-plan : on n'attend pas les serveurs.
  const corridorLater = () => ensureCorridor(h).then(() => store.saveHike(h)).catch(() => {});
  $('#a-save').onclick = async () => {
    let trails = true;
    await barButton($('#a-save'), async () => {
      await store.saveHike(h);
      try { await ensureCorridor(h); await store.saveHike(h); } catch { trails = false; }
    }, { done: IC.save + 'Gardée hors ligne', keep: true });
    toast(trails ? 'Rando gardée dans l\'onglet Hors ligne, utilisable sans réseau.' : 'Rando gardée dans l\'onglet Hors ligne. Les sentiers autour n\'ont pas pu se charger : réessaie avec du réseau.', trails ? 3200 : 5000);
  };
  $('#a-go').onclick = async () => {
    haptic();
    await store.saveHike(h);
    startGuide(h);
    corridorLater();
  };
  $('#a-done').onclick = () => openLogForm({ place: ctx.place || h.place, hike: h });
  $('#a-share').onclick = () => shareHike(ctx.place || current.place || h.place, h, current.data && current.data.hikes);
}

function reopenPlace() {
  const p = current.place, data = current.data;
  if (!p) return closeSheet();
  if (!data) return openPlace(p, { focus: false });
  current.hike = null;
  frame(headHtml(p) + `<div class="section"><h3>Randonnées</h3><div id="hikes"></div></div>
    <div class="section avis" id="avis" hidden></div>
    <div class="section"><h3>Sur les plateformes</h3>${linksHtml(p)}<p class="note" style="margin-top:8px">Pour d'autres avis, photos et variantes.</p></div>`);
  bindHead(p);
  avis(p);
  renderHikes();
  // Au retour, les panneaux déjà vus ne rejouent pas leur entrée.
  const sg = el().querySelector('#hikes .signs'); if (sg) sg.classList.add('no-in');
}

bus.on('want', () => { if (current.place && current.data && !current.hike && !el().hidden) renderHikes(); });
bus.on('log', () => { if (current.place && !current.hike && !el().hidden) refreshHead(); });
export const sheetOpen = () => !el().hidden;
