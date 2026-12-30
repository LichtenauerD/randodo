// Guidage le long d'une trace : position, progression, alerte de sortie de tracé. Fonctionne sans réseau.
import { CONFIG } from './config.js';
import { holdToConfirm, swapContent } from './motion.js';
import { map, showTrace, clearTrace, showMe, hideMe, setMarkersVisible, wakeTiles } from './map.js';
import { closeSheet } from './sheet.js';
import { openLogForm, openModal, closeModal } from './pages.js';
import { upAfter } from './elev.js';
import { cumulative, dist, projector, fmtKm, fmtM, fmtDur, esc, toast, settings } from './util.js';
import { slopeRuns, slopeProfileSvg, upcoming, SLOPE } from './slope.js';
import { symHtml, symName, turnText } from './sheet.js';
import { sunTimes, hhmm } from './sun.js';

// Flèche de direction : angle par consigne.
const ARROW = { G: -90, D: 90, LG: -45, LD: 45, TD: 0, DG: -150, DD: 150 };
const arrowSvg = (code) => `<svg viewBox="0 0 40 40" class="turn-arrow" style="transform:rotate(${ARROW[code] || 0}deg)" aria-hidden="true"><path d="M20 4l11 13h-7v19h-8V17H9z" fill="currentColor"/></svg>`;
const PROF_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 19l6-9 4 5 3-4 7 8z"/></svg>';
const clock = (ms) => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(x).padStart(2, '0'); };

let g = null;
const hud = () => document.getElementById('hud');
export const isGuiding = () => !!g;

// ---------- Sauvegarde de la rando en cours ----------
// iOS peut fermer l'appli quand elle passe en arrière-plan. On garde donc sur le téléphone la rando,
// le chrono, la progression et la trace marchée, pour reprendre exactement là où on en était.
const RUN = 'randodo.guideRun', HIKE = 'randodo.guideHike';
const MAX_AGE = 18 * 3600e3; // au-delà, on considère la rando abandonnée
function saveRun(force) {
  if (!g || g.sim) return;
  const now = Date.now();
  if (!force && now - (g.savedAt || 0) < 2000) return;
  g.savedAt = now;
  if (!g.paused) g.elapsed += now - g.tick;
  g.tick = now;
  try {
    localStorage.setItem(RUN, JSON.stringify({ id: g.hike.id, savedAt: now, elapsed: g.elapsed, paused: g.paused, along: g.along, walked: g.walked,
      track: g.track, last: g.last, lastT: g.lastT, started: g.started, arrived: g.arrived, t0: g.t0, maxAlong: g.maxAlong || 0, wasOn: !!g.wasOn }));
  } catch { /* stockage plein : la rando continue sans sauvegarde */ }
}
function clearRun() { try { localStorage.removeItem(RUN); localStorage.removeItem(HIKE); } catch { /* rien */ } }
// Rando interrompue à reprendre au lancement, ou null.
export function savedGuide() {
  try {
    const run = JSON.parse(localStorage.getItem(RUN) || 'null'), hike = JSON.parse(localStorage.getItem(HIKE) || 'null');
    if (!run || !hike || run.id !== hike.id || Date.now() - run.savedAt > MAX_AGE) { if (run || hike) clearRun(); return null; }
    return { hike, run };
  } catch { clearRun(); return null; }
}
const onHide = () => { if (document.visibilityState === 'hidden') saveRun(true); };
const onPageHide = () => saveRun(true);

// Point du tracé le plus proche, cherché d'abord autour de la progression connue :
// sur un aller-retour ou une boucle qui se recroise, cela évite de sauter d'un passage à l'autre.
function locate(p) {
  const { pts, cum } = g;
  const total = cum[cum.length - 1];
  const scan = (from, to) => {
    const proj = projector(p[0]);
    const [px, py] = proj(p);
    let best = { d: Infinity, along: 0 };
    for (let i = 0; i < pts.length - 1; i++) {
      if (cum[i + 1] < from || cum[i] > to) continue;
      const [ax, ay] = proj(pts[i]), [bx, by] = proj(pts[i + 1]);
      const vx = bx - ax, vy = by - ay, len2 = vx * vx + vy * vy;
      let t = len2 ? ((px - ax) * vx + (py - ay) * vy) / len2 : 0;
      t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(ax + t * vx - px, ay + t * vy - py);
      if (d < best.d) best = { d, along: cum[i] + (cum[i + 1] - cum[i]) * t };
    }
    return best;
  };
  // Entre deux coups d'œil, on a pu marcher longtemps : la fenêtre s'allonge avec le temps écoulé (allure de 5 km/h).
  const gap = g.lastT ? (Date.now() - g.lastT) / 1000 : 0;
  const near = scan(g.along - 120, g.along + 700 + 1.4 * gap);
  if (near.d <= 60) return near;
  const all = scan(0, total);
  // On ne quitte la fenêtre que si le reste du tracé est nettement plus proche.
  return all.d < near.d - 40 ? all : near;
}

function beep() {
  try {
    if (!g.audio) return;
    const t = g.audio.currentTime;
    for (const dt of [0, 0.28]) {
      const o = g.audio.createOscillator(), a = g.audio.createGain();
      o.frequency.value = 880; o.connect(a); a.connect(g.audio.destination);
      a.gain.setValueAtTime(0.25, t + dt); a.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.22);
      o.start(t + dt); o.stop(t + dt + 0.24);
    }
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  } catch { /* son indisponible */ }
}

function alertBox(text, kind, actions = '') {
  const a = document.getElementById('hud-alert');
  if (!a) return;
  if (!text) { a.hidden = true; a.dataset.k = ''; return; }
  a.hidden = false; a.className = 'hud-alert' + (kind ? ' ' + kind : '');
  // On ne reconstruit les boutons que si le contenu change, pour qu'un appui ne tombe pas entre deux positions GPS.
  const k = text + '|' + actions;
  if (a.dataset.k === k) return;
  a.dataset.k = k;
  a.innerHTML = `<span>${esc(text)}</span>${actions ? `<div class="hud-actions">${actions}</div>` : ''}`;
}

// Montre le départ de la trace sur la carte, sans que le suivi GPS ne ramène la vue sur soi.
function showStart() {
  if (!g) return;
  g.follow = false;
  map.setView(g.pts[0], Math.max(map.getZoom(), 15), { animate: true });
}

document.addEventListener('click', (e) => {
  if (e.target.closest('#hud-start')) showStart();
});

function onPos(lat, lon, acc) {
  if (g) g.fix = { lat, lon, acc: acc || null, t: Date.now() };
  if (!g || g.paused) return;
  const p = [lat, lon];
  showMe(lat, lon, acc);
  const total = g.cum[g.cum.length - 1];
  const loc = locate(p);
  // Distance marchée. Le téléphone reste surtout verrouillé : entre deux coups d'œil, si l'on était
  // et si l'on est encore sur le tracé, on compte le chemin du tracé (il suit les virages) ;
  // sinon la ligne droite, si l'écart reste à une allure de marche (au-delà, c'est un saut du GPS).
  const now = Date.now();
  const onNow = loc.d <= CONFIG.offRoute;
  if (!g.last || dist(g.last, p) > 8) {
    if (g.last) {
      const d = dist(g.last, p), sec = (now - (g.lastT || now)) / 1000;
      const byTrace = g.wasOn && onNow && loc.along > g.along ? loc.along - g.along : 0;
      if (byTrace && byTrace < d * 4 + 200) g.walked += byTrace;
      else if (d < 400 || (sec > 0 && d / sec < 2.2)) g.walked += d;
    }
    g.last = p; g.lastT = now; g.track.push([+lat.toFixed(5), +lon.toFixed(5)]);
  }
  g.wasOn = onNow;
  const precise = !acc || acc < 45;
  if (loc.d > 300 && g.along < 80 && !g.started) {
    const s = g.pts[0];
    alertBox(`Rejoins le départ : tu es à ${fmtM(dist(p, s))} à vol d'oiseau.`, 'info',
      `<button type="button" id="hud-start">Voir le départ</button><a href="https://maps.apple.com/?daddr=${s[0].toFixed(5)},${s[1].toFixed(5)}" target="_blank" rel="noopener">Itinéraire</a>`);
  } else if (loc.d > CONFIG.offRoute && precise) {
    g.offCount++;
    if (g.offCount >= 2) {
      alertBox(`Tu t'écartes du tracé : il est à ${fmtM(loc.d)}.`);
      if (!g.off) { g.off = true; beep(); }
    }
  } else if (loc.d <= CONFIG.offRoute * 0.6) {
    g.offCount = 0;
    if (g.off || !g.started) alertBox('');
    g.off = false; g.started = true;
    g.along = loc.along;
  } else if (loc.d <= CONFIG.offRoute) {
    g.started = true; g.along = loc.along; g.offCount = 0;
  }
  g.maxAlong = Math.max(g.maxAlong || 0, g.along);
  const left = stats();
  nightCheck(p, left, total);
  live();
  if (left < 40 && g.walked > total * 0.5 && !g.arrived) {
    g.arrived = true;
    alertBox('Arrivée. Tu peux terminer et noter la rando.', 'info');
    beep();
  }
  if (g.zoomNext) { g.zoomNext = false; g.follow = true; map.setView(p, Math.max(map.getZoom(), 17), { animate: false }); }
  else if (g.follow) map.panTo(p, { animate: true, duration: 0.5 });
  saveRun();
}

// Urgence : numéro des secours et position à leur donner, lisible et copiable.
function openSos() {
  const f = g && g.fix;
  const pos = f ? `${f.lat.toFixed(5)}, ${f.lon.toFixed(5)}` : '';
  const ago = f ? Math.round((Date.now() - f.t) / 60000) : 0;
  const box = openModal(`<div class="sos-box"><h2>En cas d'urgence</h2>
    <a class="btn go wide sos-call" href="tel:112">Appeler le 112</a>
    <p class="note">Le 112 répond dans toute l'Europe et passe par n'importe quel réseau mobile disponible, même s'il n'est pas le tien. En Suisse, la Rega répond aussi au <a href="tel:1414">1414</a>.</p>
    ${f ? `<div class="sos-pos"><span>Ma position${f.acc ? ` (à ${Math.round(f.acc)} m près)` : ''}${ago >= 2 ? `, il y a ${ago} min` : ''}</span><b>${pos}</b><button type="button" class="btn small" id="sos-copy">Copier</button></div>`
      : '<p class="note">Position pas encore connue : attends que le téléphone la trouve, ou décris le dernier lieu passé.</p>'}
    <p class="note">À dire : où tu es, ce qui s'est passé, combien vous êtes, et l'état de la personne. Reste joignable, et économise la batterie.</p></div>`);
  const c = box.querySelector('#sos-copy');
  if (c) c.onclick = async () => { try { await navigator.clipboard.writeText(pos); toast('Position copiée.'); } catch { prompt('Ta position :', pos); } };
}

// La nuit approche et il reste trop à marcher : on prévient, sans masquer une autre alerte,
// au plus toutes les dix minutes et trois fois par rando.
function nightCheck(p, left, total) {
  if (!g.started || g.arrived || (g.nightN || 0) >= 3 || (g.nightAt && Date.now() - g.nightAt < 10 * 60000)) return;
  const a = document.getElementById('hud-alert');
  if (a && !a.hidden) return;
  const st = sunTimes(new Date(), p[0], p[1]);
  if (!st) return;
  const toSet = (st.set.getTime() - Date.now()) / 60000, need = (g.hike.minutes || 0) * (left / total) * 1.1;
  if (need < 15 || need < toSet - 10) return;
  g.nightAt = Date.now(); g.nightN = (g.nightN || 0) + 1;
  alertBox(toSet > 0
    ? `La nuit tombe à ${hhmm(st.set)}, dans ${fmtDur(toSet)}, et il te reste environ ${fmtDur(need)} de marche. Sors la lampe frontale, ou prends le plus court.`
    : `Le soleil s'est couché à ${hhmm(st.set)} et il te reste environ ${fmtDur(need)} de marche. Lampe frontale, et prudence.`, 'info');
}

// Chiffres du bandeau : reste à parcourir, à monter, temps restant, barre de progression.
function stats() {
  const total = g.cum[g.cum.length - 1];
  const left = Math.max(0, total - g.along);
  const upLeft = g.hike.prof ? upAfter(g.hike.prof, g.along) : null;
  document.getElementById('hud-left').textContent = fmtKm(left).replace(' km', '');
  document.getElementById('hud-up').textContent = upLeft === null ? '—' : upLeft;
  document.getElementById('hud-eta').textContent = fmtDur((g.hike.minutes || 0) * (left / total));
  document.getElementById('hud-fill').style.width = Math.round((g.along / total) * 100) + '%';
  return left;
}

// Panneau du bas et consigne d'intersection : recalculés à chaque position.
function live() {
  if (!g) return;
  const along = g.along;
  // Profil coloré, position marquée.
  const pr = document.getElementById('hud-prof');
  if (pr && g.hike.prof) {
    const bucket = Math.round(along / 25);
    if (bucket !== g.profBucket) { g.profBucket = bucket; pr.innerHTML = slopeProfileSvg(g.hike.prof, { pos: along, height: 58, cls: 'hud-profile' }); }
    const u = upcoming(g.runs, along);
    document.getElementById('hud-now').innerHTML = u.now ? `<i style="background:${SLOPE[u.cls].color}"></i>Maintenant : ${esc(u.now)}` : '';
    document.getElementById('hud-next').innerHTML = u.next ? `<i style="background:${SLOPE[u.nextCls].color}"></i>Ensuite : ${esc(u.next)}` : '';
  }
  // Balisage en cours et suivant.
  const mk = document.getElementById('hud-mark');
  if (mk) {
    const marks = g.hike.marks || [];
    const i = marks.findIndex(([a, b]) => along >= a && along < b);
    const m = marks[i];
    if (!m) mk.innerHTML = '';
    else {
      const left = m[1] - along, nx = marks[i + 1];
      const lenTxt = left >= 1000 ? fmtKm(left) : fmtM(Math.max(10, Math.round(left / 10) * 10));
      const then = nx ? (nx[2] ? `, puis ${symName(nx[2])}` : ', puis plus de balisage') : '';
      mk.innerHTML = m[2] ? `${symHtml(m[2])}<span>Suis <b>${symName(m[2])}</b> encore ${lenTxt}${then}</span>` : `<span class="sym rb-none"></span><span>Pas de balisage encore ${lenTxt}${then}</span>`;
    }
  }
  // Prochaine intersection : affichée à moins de 250 m, signal à 60 m.
  const tc = document.getElementById('hud-turn');
  if (tc) {
    const next = g.started && !g.off ? (g.hike.turns || []).find(([at]) => at > along - 8) : null;
    const d = next ? next[0] - along : Infinity;
    if (!next || d > 250) { tc.hidden = true; }
    else {
      tc.hidden = false;
      const txt = turnText(next[1]);
      tc.innerHTML = `${arrowSvg(next[1])}<div><b>${d < 20 ? txt.charAt(0).toUpperCase() + txt.slice(1) : 'Dans ' + fmtM(Math.max(10, Math.round(d / 10) * 10))}</b><span>${d < 20 ? 'maintenant' : txt}</span></div>`;
      if (d < 60 && g.warned !== next[0]) { g.warned = next[0]; if (navigator.vibrate) navigator.vibrate(120); }
    }
  }
  place();
}

// L'alerte se place sous le bandeau du haut, quelle que soit sa hauteur.
function place() {
  const top = document.querySelector('.hud-top'), a = document.getElementById('hud-alert');
  if (top && a) a.style.top = (top.getBoundingClientRect().bottom + 8) + 'px';
}

function tickClock() {
  if (!g) return;
  const now = Date.now();
  if (!g.paused) g.elapsed += now - g.tick;
  g.tick = now;
  const c = document.getElementById('hud-clock');
  if (c) c.textContent = clock(g.elapsed);
  if (now - (g.savedAt || 0) > 5000) saveRun(true);
}

async function wake() {
  try {
    if ('wakeLock' in navigator && document.visibilityState === 'visible') g.wake = await navigator.wakeLock.request('screen');
  } catch { /* le téléphone gérera sa mise en veille */ }
}
// Retour sur l'appli (coup d'œil à un embranchement) : on redemande tout de suite la position,
// et la carte se recentre, zoomée, sur l'endroit où l'on est.
function glance() {
  if (!g || g.sim || !('geolocation' in navigator)) return;
  g.zoomNext = true;
  navigator.geolocation.getCurrentPosition((pos) => { if (g) onPos(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy); }, () => {}, { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 });
}
function onVisible() { if (g && document.visibilityState === 'visible') { tickClock(); wake(); glance(); } }

// Avant le premier guidage (et à chaque nouvelle version du texte) : ce que le guidage est, et ce qu'il n'est pas.
// Une information claire plutôt qu'une clause : Randodo ne remplace ni le balisage, ni la météo, ni les secours.
const NOTICE_V = '2026-12-30';
function guideNotice(go) {
  const box = openModal(`<h2>Avant de partir</h2>
    <ul class="notice-list">
      <li><b>Le tracé est indicatif.</b> Il vient de données ouvertes (OpenStreetMap) et d'un calcul automatique : sur place, suis le balisage et les panneaux, et respecte les sentiers fermés et les propriétés privées.</li>
      <li><b>L'état du sentier peut avoir changé</b> : travaux, chutes d'arbres, neige, crues. Les avis des randonneurs datent de leur passage.</li>
      <li><b>La météo de l'appli est une prévision.</b> Regarde le ciel, emporte de l'eau, de quoi te couvrir et une lampe, et fais demi-tour si besoin.</li>
      <li><b>Le GPS et la batterie peuvent lâcher.</b> Garde une batterie chargée et, si possible, une carte papier.</li>
      <li><b>En cas d'urgence : 112</b> (Suisse : Rega 1414). Le bouton SOS du guidage affiche ta position pour la donner aux secours. Prévenir un proche de ton itinéraire reste la meilleure précaution.</li>
    </ul>
    <p class="note">Tu restes seul juge de ce que tu peux faire selon ton niveau, ton matériel et les conditions du jour.</p>
    <div class="foot"><button type="button" class="btn" id="gn-no">Plus tard</button><button type="button" class="btn main" id="gn-ok">J'ai compris, on y va</button></div>`);
  box.querySelector('#gn-no').onclick = () => { closeModal(); };
  box.querySelector('#gn-ok').onclick = () => { settings.set('guideNotice', NOTICE_V); closeModal(); go(); };
}

export function startGuide(h, opts = {}) {
  if (!opts.sim && !opts.resume && settings.get('guideNotice', '') !== NOTICE_V) { guideNotice(() => startGuide(h, opts)); return; }
  wakeTiles();
  if (g) stopGuide(false);
  closeSheet();
  document.querySelector('#page').hidden = true;
  g = { hike: h, pts: h.pts, cum: cumulative(h.pts), along: 0, walked: 0, track: [], last: null, off: false, offCount: 0, started: false, arrived: false, follow: true, paused: false, t0: Date.now(), sim: !!opts.sim,
    elapsed: 0, tick: Date.now(), runs: slopeRuns(h.prof), profBucket: -1, warned: null };
  const r = opts.resume;
  if (r) {
    // Reprise après fermeture : le chrono a continué de tourner pendant que l'appli était fermée.
    Object.assign(g, { along: r.along || 0, walked: r.walked || 0, track: r.track || [], last: r.last || null, lastT: r.lastT || null,
      started: !!r.started, arrived: !!r.arrived, paused: !!r.paused, t0: r.t0 || Date.now(), maxAlong: r.maxAlong || 0, wasOn: !!r.wasOn, zoomNext: true,
      elapsed: (r.elapsed || 0) + (r.paused ? 0 : Math.max(0, Date.now() - r.savedAt)) });
  } else if (!g.sim) {
    try { localStorage.setItem(HIKE, JSON.stringify(h)); } catch { /* trop gros pour être gardé : pas de reprise possible */ }
  }
  try { g.audio = new (window.AudioContext || window.webkitAudioContext)(); } catch { g.audio = null; }
  document.body.classList.add('guiding');
  setMarkersVisible(false);
  map.invalidateSize();
  showTrace(h, { corridor: true, pad: { top: 170, bottom: 250 } });
  const total = g.cum[g.cum.length - 1];
  hud().hidden = false;
  hud().innerHTML = `<div class="hud-top">
      <p class="name">${esc(h.title)}</p>
      <div class="row">
        <div><b id="hud-clock">${clock(g.elapsed)}</b><span>chrono</span></div>
        <div><b id="hud-left">${fmtKm(total).replace(' km', '')}</b><span>km restants</span></div>
        <div><b id="hud-up">${h.up == null ? '—' : h.up}</b><span>m à monter</span></div>
        <div><b id="hud-eta">${fmtDur(h.minutes || 0)}</b><span>encore</span></div>
      </div>
      <div class="hud-bar"><i id="hud-fill"></i></div>
      <div id="hud-turn" class="hud-turn" hidden></div>
    </div>
    <div id="hud-alert" class="hud-alert info" hidden></div>
    <div class="hud-panel${settings.get('hudProfile', false) ? ' open' : ''}">
      <button type="button" class="hud-ptog" id="hud-ptog" aria-label="Afficher ou masquer le profil">${PROF_IC}</button>
      <div id="hud-mark" class="hud-mark"></div>
      <div id="hud-prof"></div>
      <p id="hud-now" class="hud-run"></p>
      <p id="hud-next" class="hud-run soft"></p>
    </div>
    <div class="hud-bottom">
      <button type="button" class="btn sos" id="hud-sos" aria-label="SOS : appeler les secours et donner ma position">SOS</button>
      <button type="button" class="btn" id="hud-pause">${g.paused ? 'Reprendre' : 'Pause'}</button>
      <button type="button" class="btn go" id="hud-stop">Terminer</button>
    </div>`;
  document.getElementById('hud-pause').onclick = () => {
    tickClock();
    g.paused = !g.paused;
    saveRun(true);
    swapContent(document.getElementById('hud-pause'), g.paused ? 'Reprendre' : 'Pause');
    alertBox(g.paused ? 'Guidage en pause.' : '', 'info');
  };
  document.getElementById('hud-sos').onclick = () => openSos();
  holdToConfirm(document.getElementById('hud-stop'), () => finish(), { ms: 800, hint: 'Maintiens « Terminer » pour arrêter la rando. Un appui bref ne coupe rien.' });
  document.getElementById('hud-ptog').onclick = () => {
    const panel = document.querySelector('.hud-panel');
    const open = !panel.classList.contains('open');
    panel.classList.toggle('open', open);
    settings.set('hudProfile', open);
    g.profBucket = -1; live();
  };
  g.clock = setInterval(tickClock, 1000);
  if (r) stats();
  live();
  map.on('dragstart', unfollow);
  document.addEventListener('visibilitychange', onVisible);
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', onPageHide);
  wake();
  if (!g.sim) saveRun(true);
  if (g.sim) {
    // Démonstration : un marcheur virtuel parcourt la trace.
    let i = 0;
    const step = Math.max(1, Math.round(h.pts.length / 140));
    g.timer = setInterval(() => {
      if (!g || g.paused) return;
      i = Math.min(i + step, h.pts.length - 1);
      onPos(h.pts[i][0], h.pts[i][1], 8);
      if (i >= h.pts.length - 1) clearInterval(g.timer);
    }, 350);
    alertBox('Démonstration : la position est simulée.', 'info');
  } else if (!('geolocation' in navigator)) {
    alertBox('La localisation n\'est pas disponible sur cet appareil.', 'info');
  } else {
    alertBox('Recherche de ta position.', 'info');
    g.watch = navigator.geolocation.watchPosition(
      (pos) => { if (!g.started && !g.off) alertBox(''); onPos(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy); },
      (err) => {
        // Une alerte de sortie de tracé ne doit pas être remplacée par une erreur passagère de localisation.
        if (!g || g.off || (g.last && err.code !== 1)) return;
        alertBox(err.code === 1 ? 'Localisation refusée : autorise-la pour ce site dans les réglages du téléphone.' : 'Position introuvable pour l\'instant. Dégage la vue du ciel.', 'info');
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 25000 },
    );
  }
  // Crochet de test : permet d'injecter une position.
  window.__cairnPos = (la, lo, acc = 8) => onPos(la, lo, acc);
}

function unfollow() { if (g) g.follow = false; }
export function recenter() {
  if (!g) return;
  g.follow = true;
  if (g.last) map.setView(g.last, Math.max(map.getZoom(), 16));
}

export function stopGuide(restoreUi = true) {
  if (!g) return;
  if (g.watch != null) navigator.geolocation.clearWatch(g.watch);
  if (g.timer) clearInterval(g.timer);
  if (g.clock) clearInterval(g.clock);
  if (g.wake) g.wake.release().catch(() => {});
  if (g.audio) g.audio.close().catch(() => {});
  map.off('dragstart', unfollow);
  document.removeEventListener('visibilitychange', onVisible);
  document.removeEventListener('visibilitychange', onHide);
  window.removeEventListener('pagehide', onPageHide);
  if (!g.sim) clearRun();
  g = null;
  hud().hidden = true; hud().innerHTML = '';
  document.body.classList.remove('guiding');
  if (restoreUi) { clearTrace(); hideMe(); setMarkersVisible(true); map.invalidateSize(); }
}

// Trace gardée dans l'historique : le tracé prévu, jusqu'au point le plus loin atteint, allégé (300 points au plus).
function doneTrace(upTo) {
  const out = [];
  for (let i = 0; i < g.pts.length; i++) { if (g.cum[i] > upTo + 1) break; out.push(g.pts[i]); }
  if (out.length < 2) return null;
  const step = Math.max(1, Math.ceil(out.length / 300));
  const thin = out.filter((_, i) => i % step === 0 || i === out.length - 1);
  return thin.map(([a, b]) => [+a.toFixed(5), +b.toFixed(5)]);
}

function finish() {
  tickClock();
  const total = g.cum[g.cum.length - 1];
  const done = { hike: g.hike, walked: g.walked, minutes: Math.round(g.elapsed / 60000), ratio: g.along / total, trace: doneTrace(Math.max(g.maxAlong || 0, g.along) / total > 0.9 ? total : Math.max(g.maxAlong || 0, g.along)) };
  if (done.ratio < 0.15 && done.walked < 300) {
    stopGuide();
    toast('Guidage arrêté.');
    return;
  }
  stopGuide();
  // Parcours terminé : on retient la longueur de la trace, plus fiable que la somme des positions GPS.
  openLogForm({ place: done.hike.place, hike: done.hike, walked: done.ratio > 0.9 ? null : done.walked, walkedMinutes: done.minutes, trace: done.trace });
}
