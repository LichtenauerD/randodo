// Pages : traces, historique (mes randos, communauté, envies), réglages, diagnostic, envie du jour, saisie d'une rando.
import { shareApp, LEGAL } from './share.js';
import { startTour, maybeTour } from './tour.js';
import { CONFIG, TYPES, VERSION } from './config.js';
import { store, want, saveWant, wantActive, DEFAULT_WISH, bus } from './state.js';
import { openHike, openPlace, frDate, closeSheet } from './sheet.js';
import { renderObjectifs, SECTORS, sectorOf } from './objectifs.js';
import { glyph, showTrace } from './map.js';
import { needsOnboarding, openOnboarding } from './onboard.js';
import { gradeOf, dodoSvg } from './grades.js';
import { startGuide } from './guide.js';
import { fromGpx } from './hikes.js';
import { parseGpx, shareGpx } from './gpx.js';
import { overpassState } from './overpass.js';
import { renderHome, setHomeNavigator, GROUPS } from './home.js';
import { kv, settings, esc, fmtKm, fmtDur, toast, uid, fetchJson, slugOf, modalChrome } from './util.js';
import { holdToConfirm, barButton, slideSeg } from './motion.js';
import { NEW_HOME, isOldHome, createTransferCode, useTransferCode } from './move.js';
import { SITES } from './places.js';
import { apiBase, hasProfile, publicOpen, communityChoice, deviceKey, nameTaken, joinCommunity, soloCommunity, startCommunity, dropProfileOf, shareOf, shareNow, unshare,
  TAGS, photoPicker, applyPhotos, shareDefault, renderCordees, renderPublic, communityCardHtml, bindCommunityCard, renderModeration, renderInbox, cachedMe, renameOnServer, call, pushProgress } from './community.js';

const $ = (s, r = document) => r.querySelector(s);
const page = () => document.getElementById('page');
const LVC = { facile: 'var(--facile)', moyenne: 'var(--moyenne)', difficile: 'var(--difficile)' };
let tab = 'carte';
let histTab = 'mes';
let histShown = null; // onglet de l'historique affiché au rendu précédent, pour faire glisser la pastille
const HIST_TABS = ['mes', 'cordees', 'public', 'envies'];
let goTab = () => {};
export function setNavigator(fn) { goTab = fn; setHomeNavigator(fn); initSwipe(); }

// ---------- Glisser à gauche ou à droite : sous-onglet voisin, puis onglet voisin ----------
// Même ordre que la barre d'onglets. Sur la carte, qui garde ses gestes, on part du bord de l'écran.
export const TAB_ORDER = ['accueil', 'carte', 'objectifs', 'traces', 'historique'];
const EDGE = 28;
let swipeReady = false;
function initSwipe() {
  if (swipeReady) return;
  swipeReady = true;
  const el = page();
  let x0 = 0, y0 = 0, t0 = 0, ok = false, drag = false, dx = 0;
  // Zones qui ont leurs propres gestes horizontaux : champs, curseurs, cartes, bandeaux qui défilent.
  const blocked = (t) => {
    for (let n = t; n && n !== el; n = n.parentElement) {
      if (/^(INPUT|TEXTAREA|SELECT|CANVAS)$/.test(n.tagName) || n.classList.contains('leaflet-container') || n.hasAttribute('data-noswipe')) return true;
      if (n.scrollWidth > n.clientWidth + 4 && /(auto|scroll)/.test(getComputedStyle(n).overflowX)) return true;
    }
    return false;
  };
  const free = () => document.getElementById('modal').hidden && !document.getElementById('tour') && !document.getElementById('lymenu') && !document.body.classList.contains('guiding');
  const neighbour = (dir) => {
    const seg = tab === 'historique' ? el.querySelector('.seg') : null;
    if (seg) { const b = [...seg.querySelectorAll('button')], i = b.findIndex((x) => x.classList.contains('on')); if (i >= 0 && b[i + dir]) return true; }
    return !!TAB_ORDER[TAB_ORDER.indexOf(tab) + dir];
  };
  const reset = (animate) => {
    el.style.transition = animate ? 'transform .28s cubic-bezier(.2,.9,.3,1.2), opacity .28s' : '';
    el.style.transform = ''; el.style.opacity = '';
    if (animate) setTimeout(() => { el.style.transition = ''; }, 300);
  };
  // Pendant le geste, la pastille glisse vers l'onglet (ou le sous-onglet) visé ; elle revient si on renonce.
  const pill = (dir) => {
    const seg = tab === 'historique' ? el.querySelector('.seg.sl') : null;
    if (seg) { const b = [...seg.querySelectorAll('button')], i = b.findIndex((x) => x.classList.contains('on')); if (i >= 0 && b[i + dir]) return { box: seg, i }; }
    const i = TAB_ORDER.indexOf(tab);
    return i >= 0 && TAB_ORDER[i + dir] ? { box: document.getElementById('tabs'), i } : null;
  };
  const follow = (dir, frac) => {
    const p = pill(dir);
    if (!p) return;
    p.box.classList.add('dragging');
    p.box.style.setProperty('--i', (p.i + dir * frac).toFixed(3));
  };
  const settle = () => {
    document.querySelectorAll('#tabs.dragging, .seg.dragging').forEach((b) => {
      b.classList.remove('dragging');
      const on = [...b.querySelectorAll('button')].findIndex((x) => x.classList.contains('on'));
      if (on >= 0) b.style.setProperty('--i', on);
    });
  };
  document.addEventListener('touchstart', (e) => {
    ok = false; drag = false; dx = 0;
    if (e.touches.length !== 1 || !free()) return;
    const x = e.touches[0].clientX;
    if (tab === 'carte') ok = (x < EDGE || x > innerWidth - EDGE) && !e.target.closest('.sheet'); // sur la carte : seulement depuis les bords, hors fiche
    else ok = el.contains(e.target) && !blocked(e.target);
    if (!ok) return;
    x0 = x; y0 = e.touches[0].clientY; t0 = Date.now();
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!ok) return;
    dx = e.touches[0].clientX - x0;
    const dy = e.touches[0].clientY - y0;
    if (!drag) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { ok = false; return; } // défilement vertical
      if (Math.abs(dx) < 12) return;
      drag = true;
    }
    follow(dx < 0 ? 1 : -1, Math.min(1, Math.abs(dx) / (innerWidth * 0.6)));
    if (tab === 'carte') return;
    // La page suit le doigt, avec de la résistance quand il n'y a rien de ce côté.
    const dir = dx < 0 ? 1 : -1, k = neighbour(dir) ? 0.55 : 0.18;
    el.style.transition = '';
    el.style.transform = `translateX(${dx * k}px)`;
    el.style.opacity = String(1 - Math.min(0.35, Math.abs(dx) / innerWidth * 0.6));
  }, { passive: true });
  const end = (e) => {
    if (!ok) return;
    ok = false;
    if (!drag) return;
    const dt = Math.max(1, Date.now() - t0), dir = dx < 0 ? 1 : -1;
    const go = (Math.abs(dx) > 70 || (Math.abs(dx) > 30 && Math.abs(dx) / dt > 0.45)) && neighbour(dir);
    if (!go) { settle(); reset(true); return; }
    reset(false);
    settle();
    swipeTo(dir);
  };
  document.addEventListener('touchend', end, { passive: true });
  document.addEventListener('touchcancel', () => { if (drag) { settle(); reset(true); } ok = false; }, { passive: true });
  // En descendant dans une page, la barre d'onglets se resserre et le grand titre passe dans la barre du haut.
  let lastY = 0;
  el.addEventListener('scroll', () => {
    const y = el.scrollTop, bar = document.getElementById('tabs');
    if (y > lastY + 6 && y > 120) bar.classList.add('compact');
    else if (y < lastY - 6 || y < 60) bar.classList.remove('compact');
    lastY = y;
    foldTitle();
  }, { passive: true });
}
function swipeTo(dir) {
  const el = page();
  const seg = tab === 'historique' ? el.querySelector('.seg') : null; // seuls les sous-onglets de l'Historique
  if (seg) {
    const btns = [...seg.querySelectorAll('button')], i = btns.findIndex((b) => b.classList.contains('on'));
    const nb = btns[i + dir];
    if (i >= 0 && nb) { nb.click(); slideIn(dir); return; }
  }
  const j = TAB_ORDER.indexOf(tab), nt = TAB_ORDER[j + dir];
  if (j < 0 || !nt) return;
  // En arrivant par la droite, on ouvre le premier sous-onglet ; par la gauche, le dernier.
  if (nt === 'historique') histTab = dir > 0 ? 'mes' : 'envies';
  goTab(nt, dir);
}
// Entrée de la page par le côté d'où l'on vient.
export function slideIn(dir) {
  const el = page();
  el.classList.remove('slide-l', 'slide-r'); void el.offsetWidth;
  el.classList.add(dir > 0 ? 'slide-l' : 'slide-r');
}
export const navigate = (t, sub) => { if (sub) histTab = sub; if (goTab) goTab(t); };

// ---------- Fenêtre ----------
export function openModal(html, opts = {}) {
  const m = document.getElementById('modal');
  m.innerHTML = `<div class="box" role="dialog" aria-modal="true">${html}</div>`;
  m.hidden = false;
  // Nom de la fenêtre pour les lecteurs d'écran : son premier titre.
  const ttl = m.firstChild.querySelector('h2, h3');
  if (ttl) { ttl.id = ttl.id || 'modal-title'; m.firstChild.setAttribute('aria-labelledby', ttl.id); }
  m.onclick = (e) => { if (e.target === m) closeModal(); };
  if (opts.close !== false) modalChrome(m.firstChild, () => { m.classList.remove('over'); closeModal(); });
  return m.firstChild;
}
export function closeModal() { const m = document.getElementById('modal'); m.hidden = true; m.innerHTML = ''; }

// ---------- Envie du jour (filtres) ----------
export function openWant() {
  const lim = (v, max, unit) => (v >= max ? 'Sans limite' : String(v).replace('.', ',') + ' ' + unit);
  const box = openModal(`<h2>Mon envie du jour</h2><p class="note">Les propositions qui ne correspondent pas sont grisées, et la carte ne garde que les types choisis.</p>
    <div class="field"><span>Niveau</span><div class="checks" id="w-lv">${CONFIG.levels.map((l) => `<button type="button" class="chip${want.levels.includes(l.id) ? ' on' : ''}" data-v="${l.id}"><i class="lvdot" style="background:${LVC[l.id]};margin:0"></i>${l.label}</button>`).join('')}</div></div>
    <label class="field"><span>Distance maximale <b class="val" id="v-km"></b></span><input type="range" id="w-km" min="3" max="25" step="1" value="${want.maxKm}"></label>
    <label class="field"><span>Montée maximale <b class="val" id="v-up"></b></span><input type="range" id="w-up" min="100" max="1500" step="50" value="${want.maxUp}"></label>
    <label class="field"><span>Durée maximale <b class="val" id="v-h"></b></span><input type="range" id="w-h" min="1" max="9" step="0.5" value="${want.maxH}"></label>
    <div class="field"><span>Types de lieux</span><div class="checks" id="w-ty">${Object.entries(TYPES).filter(([k]) => k !== 'lieu').map(([k, t]) => `<button type="button" class="chip${want.types.includes(k) ? ' on' : ''}" data-v="${k}">${t.label}</button>`).join('')}</div></div>
    <label class="switch"><span>Masquer les lieux déjà faits</span><input type="checkbox" id="w-done"${want.hideDone ? ' checked' : ''}><i class="sw" aria-hidden="true"></i></label>
    <div class="foot"><button type="button" class="btn" id="w-reset">Tout remettre à zéro</button><button type="button" class="btn main" id="w-ok">Voir la carte</button></div>`);
  const sync = () => {
    $('#v-km', box).textContent = lim(+$('#w-km', box).value, 25, 'km');
    $('#v-up', box).textContent = lim(+$('#w-up', box).value, 1500, 'm');
    $('#v-h', box).textContent = lim(+$('#w-h', box).value, 9, 'h');
  };
  sync();
  box.querySelectorAll('input[type=range]').forEach((i) => { i.oninput = sync; });
  box.querySelectorAll('.checks .chip').forEach((b) => { b.onclick = () => b.classList.toggle('on'); });
  $('#w-reset', box).onclick = () => { Object.assign(want, JSON.parse(JSON.stringify(DEFAULT_WISH))); saveWant(); closeModal(); };
  $('#w-ok', box).onclick = () => {
    want.levels = [...box.querySelectorAll('#w-lv .on')].map((b) => b.dataset.v);
    want.types = [...box.querySelectorAll('#w-ty .on')].map((b) => b.dataset.v);
    want.maxKm = +$('#w-km', box).value; want.maxUp = +$('#w-up', box).value; want.maxH = +$('#w-h', box).value;
    want.hideDone = $('#w-done', box).checked;
    saveWant(); closeModal();
  };
}
export function wantLabel() {
  if (!wantActive()) return 'Mon envie';
  const bits = [];
  if (want.levels.length) bits.push(want.levels.map((l) => l[0].toUpperCase() + l.slice(1)).join(', '));
  if (want.maxKm < 25) bits.push('≤ ' + want.maxKm + ' km');
  if (!bits.length) bits.push('Filtres actifs');
  return bits.join(' ').slice(0, 22);
}

// ---------- Saisie d'une rando faite ----------
// Partage : gardée pour soi, partagée avec ses cordées, ou publiée pour tout le monde (avis avec état du sentier et photos).
export function openLogForm({ place, hike, walked, walkedMinutes, trace, onSaved, entry, publish }) {
  const e = entry || {};
  const km = e.km ?? (walked && hike && walked > 300 ? walked / 1000 : hike ? hike.meters / 1000 : '');
  const up = e.up ?? (hike && hike.up != null ? hike.up : '');
  const prof = hasProfile();
  // Rien n'est coché d'avance sans un choix de la personne : partage d'office si elle l'a choisi, avis public
  // seulement depuis « Donner mon avis ».
  const share0 = entry ? shareOf(e) : prof ? (publish ? 'public' : shareDefault() === true ? 'cordees' : 'prive') : 'prive';
  const tags = new Set(e.tags || []);
  let rating = e.rating || 0;
  const box = openModal(`<h2>${entry ? 'Modifier la rando' : 'Rando faite'}</h2>
    <label class="field"><span>Lieu</span><input type="text" id="l-place" value="${esc(e.placeName ?? (place ? place.name : hike ? hike.title : ''))}" placeholder="Nom du lieu"></label>
    ${hike ? `<p class="note" style="margin-top:6px">${esc(hike.title)}</p>` : ''}
    <label class="field"><span>Date</span><input type="date" id="l-date" value="${e.date || new Date().toISOString().slice(0, 10)}"></label>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <label class="field"><span>Distance (km)</span><input type="text" inputmode="decimal" id="l-km" value="${km === '' ? '' : String(Math.round(km * 10) / 10).replace('.', ',')}"></label>
      <label class="field"><span>Montée (m)</span><input type="text" inputmode="numeric" id="l-up" value="${up}"></label>
    </div>
    <div class="field"><span>Ma note</span><div class="stars" id="l-stars">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-n="${n}" class="${n <= rating ? 'on' : ''}">${n}</button>`).join('')}</div></div>
    <div class="field"><span>État du sentier <small class="opt">facultatif</small></span><div class="checks" id="l-tags">${Object.entries(TAGS).map(([k, l]) => `<button type="button" class="chip${tags.has(k) ? ' on' : ''}" data-t="${k}" aria-pressed="${tags.has(k)}">${esc(l)}</button>`).join('')}</div></div>
    <label class="field"><span>Avec qui</span><input type="text" id="l-with" value="${esc(e.with || '')}" placeholder="Facultatif, jamais partagé"></label>
    <label class="field"><span>Commentaire</span><textarea id="l-note" placeholder="Ce qu'il faut retenir pour la prochaine fois">${esc(e.note || '')}</textarea></label>
    ${prof ? `<div class="share-box">
      <label class="switch"><span>Partager avec mes cordées<small>Visible seulement par les membres de tes cordées</small></span><input type="checkbox" id="l-share"${share0 !== 'prive' ? ' checked' : ''}><i class="sw" aria-hidden="true"></i></label>
      ${publicOpen() ? '' : '<p class="note">Espace public fermé pour l\'instant : tes sorties se partagent avec tes cordées.</p>'}<label class="switch"${publicOpen() ? '' : ' hidden'}><span>Publier pour tout le monde<small>Avis visible par tous sur la fiche du lieu, sous ton pseudo</small></span><input type="checkbox" id="l-pub"${share0 === 'public' && publicOpen() ? ' checked' : ''}><i class="sw" aria-hidden="true"></i></label>
      <div id="l-photos" class="l-photos"${share0 === 'public' ? '' : ' hidden'}></div></div>`
    : apiBase() ? '<p class="note share-hint">Pour partager tes sorties avec tes amis ou publier un avis, crée ton profil communauté dans Historique, Cordées.</p>' : ''}
    <div class="foot"><button type="button" class="btn" id="l-cancel">Annuler</button><button type="button" class="btn main" id="l-ok">Enregistrer</button></div>`);
  box.querySelectorAll('#l-stars button').forEach((b) => {
    b.onclick = () => { rating = rating === +b.dataset.n ? 0 : +b.dataset.n; box.querySelectorAll('#l-stars button').forEach((x) => x.classList.toggle('on', +x.dataset.n <= rating)); };
  });
  box.querySelectorAll('#l-tags [data-t]').forEach((b) => {
    b.onclick = () => { const k = b.dataset.t; if (tags.has(k)) tags.delete(k); else tags.add(k); b.classList.toggle('on', tags.has(k)); b.setAttribute('aria-pressed', tags.has(k)); };
  });
  let picker = null;
  const pub = $('#l-pub', box), sh = $('#l-share', box);
  const syncShare = () => {
    if (!pub) return;
    if (pub.checked) sh.checked = true;
    $('#l-photos', box).hidden = !pub.checked;
    if (pub.checked && !picker) picker = photoPicker($('#l-photos', box), e);
  };
  if (pub) {
    pub.onchange = syncShare;
    sh.onchange = () => { if (!sh.checked) pub.checked = false; syncShare(); };
    syncShare();
  }
  $('#l-cancel', box).onclick = closeModal;
  $('#l-ok', box).onclick = async () => {
    const name = $('#l-place', box).value.trim();
    if (!name) { toast('Indique au moins le nom du lieu.'); return; }
    const num = (s) => { const v = parseFloat(String(s).replace(',', '.')); return isFinite(v) ? v : null; };
    const src = place || (hike && hike.place) || {};
    const share = !prof ? (entry ? shareOf(e) : 'prive') : pub.checked ? 'public' : sh.checked ? 'cordees' : 'prive';
    const saved = await store.addLog({
      ...e,
      ...(entry ? { id: entry.id } : {}),
      date: $('#l-date', box).value || new Date().toISOString().slice(0, 10),
      placeId: e.placeId ?? src.id ?? (hike ? hike.placeId : null), placeName: name,
      lat: e.lat ?? src.lat ?? (hike ? hike.pts[0][0] : null), lon: e.lon ?? src.lon ?? (hike ? hike.pts[0][1] : null),
      title: e.title ?? (hike ? hike.title : ''), km: num($('#l-km', box).value), up: num($('#l-up', box).value),
      minutes: e.minutes ?? (walkedMinutes && walkedMinutes > 20 ? walkedMinutes : hike ? hike.minutes : null),
      level: e.level ?? (hike ? hike.level : null), rating, with: $('#l-with', box).value.trim(), note: $('#l-note', box).value.trim(),
      tags: [...tags], share, shared: share !== 'prive', sent: false,
      ...(e.trace || trace ? { trace: e.trace || trace } : {}),
    });
    if (share === 'public' && picker) await applyPhotos(saved, picker);
    await kv.set('log', store.log);
    closeModal();
    toast('Rando ajoutée à ton historique.');
    if (share !== 'prive' || e.serverId || e.sent) shareNow(saved);
    if (onSaved) onSaved(saved);
    if (tab === 'historique') render();
  };
}

// ---------- Premier lancement : prénom, puis inscription dans la feuille du groupe ----------
export function askName() {
  pingUsage();
  if (settings.get('pseudo', '').trim()) { startCommunity(); if (needsOnboarding()) openOnboarding(() => { if (tab === 'accueil') render(); maybeTour(); }); else maybeTour(); return; }
  const box = openModal(`<div class="welcome"><img src="icons/icon-192.png" alt="" width="84" height="84"><h2>Bienvenue sur Randodo</h2><p class="motto">Le dodo ne vole pas. Il marche. Et toi ?</p>
    <p>Moi, c'est Didou le dodo : je t'accompagne sur les sentiers. Et toi, c'est quoi ton prénom (ou un pseudo) ? Il sert à signer tes sorties si tu les partages.</p>
    <label class="field"><input type="text" id="wn-name" placeholder="Ton prénom" maxlength="24" autocomplete="given-name" autocapitalize="words"></label>
    <button type="button" class="btn main" id="wn-ok" style="width:100%;margin-top:14px">C'est parti</button>
    <p class="legal-line">En continuant, tu acceptes les <a href="${LEGAL.terms}" target="_blank" rel="noopener">conditions d'utilisation</a>. Ce que l'appli fait de tes données : <a href="${LEGAL.privacy}" target="_blank" rel="noopener">confidentialité</a>.</p>
    ${isOldHome() ? '' : '<button type="button" class="linkish" id="wn-move">J\'ai déjà Randodo : récupérer mes données avec un code</button>'}</div>`, { close: false });
  document.getElementById('modal').onclick = null; // on ne ferme pas cette fenêtre en touchant à côté
  $('#wn-name', box).oninput = (e) => markField(e.target, '');
  const ok = async () => {
    const input = $('#wn-name', box), name = input.value.trim();
    if (name.length < 2) { markField(input, 'Écris ton prénom pour continuer.'); return; }
    if (await nameTaken(name)) { markField(input, TAKEN); return; }
    settings.set('pseudo', name);
    closeModal();
    startCommunity();
    if (tab === 'accueil') render();
    if (needsOnboarding()) openOnboarding(() => { if (tab === 'accueil' || tab === 'objectifs') render(); maybeTour(); });
    else maybeTour();
  };
  $('#wn-ok', box).onclick = ok;
  if ($('#wn-move', box)) $('#wn-move', box).onclick = () => openReceive(() => askName(), true);
  $('#wn-name', box).onkeydown = (e) => { if (e.key === 'Enter') ok(); };
  setTimeout(() => $('#wn-name', box).focus(), 100);
}
// ---------- Déménagement vers randodo.dlichtenauer.fr ----------
// Ancienne adresse : explique le déménagement et crée le code de transfert.
export function openMoveNotice() {
  const box = openModal(`<div class="move"><img src="icons/icon-192.png" alt="" width="64" height="64"><h2>Randodo déménage</h2>
    <p>L'appli a maintenant sa propre adresse : <b>randodo.dlichtenauer.fr</b>. Cette version-ci continue de marcher, mais les nouveautés arriveront là-bas.</p>
    <ol class="move-steps"><li>Crée ton code de transfert ci-dessous.</li><li>Ouvre la nouvelle adresse dans Safari, puis « Partager » et « Sur l'écran d'accueil ».</li><li>Dans la nouvelle appli, touche « J'ai déjà Randodo » et tape le code.</li></ol>
    <div id="mv-out"></div>
    <button type="button" class="btn main" id="mv-code" style="width:100%">Créer mon code de transfert</button>
    <a class="btn" href="${NEW_HOME}" target="_blank" rel="noopener" style="width:100%;margin-top:8px">Ouvrir la nouvelle adresse</a>
    <p class="note">Le code copie ton historique, tes traces, tes lieux faits, tes envies et ton prénom. Il marche 72 heures, puis la copie est effacée. Rien n'est supprimé ici.</p></div>`);
  const btn = $('#mv-code', box);
  btn.onclick = async () => {
    try {
      const r = await barButton(btn, () => createTransferCode(), { done: 'Code créé', fail: 'Pas de réseau' });
      const until = new Date(r.until).toLocaleString('fr-FR', { weekday: 'long', hour: '2-digit', minute: '2-digit' });
      $('#mv-out', box).innerHTML = `<div class="move-code" aria-live="polite"><span>${r.code.slice(0, 3)} ${r.code.slice(3)}</span><small>valable jusqu'à ${esc(until)}</small><button type="button" class="btn small" id="mv-copy">Copier le code</button></div>`;
      $('#mv-copy', box).onclick = async () => { try { await navigator.clipboard.writeText(r.code); toast('Code copié.'); } catch { toast('Note le code : ' + r.code, 6000); } };
      settings.set('moveCode', { code: r.code, until: r.until });
    } catch (err) { toast('Code impossible pour l\'instant (' + err.message + '). Réessaie avec du réseau.', 5000); }
  };
  const prev = settings.get('moveCode', null);
  if (prev && prev.until > Date.now()) $('#mv-out', box).innerHTML = `<div class="move-code"><span>${prev.code.slice(0, 3)} ${prev.code.slice(3)}</span><small>ton dernier code, encore valable</small></div>`;
}

// Nouvelle adresse : récupère les données de l'ancienne appli avec le code.
export function openReceive(onDone = () => {}, fromWelcome = false) {
  const box = openModal(`<div class="move"><h2>Récupérer mes données</h2>
    <p>Dans l'ancienne appli, ouvre « Randodo déménage » (ou Réglages, Sauvegarde) et crée ton code. Tape-le ici :</p>
    <label class="field"><input type="text" id="rc-code" placeholder="ABC 123" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="text" style="text-align:center;font-size:1.4rem;letter-spacing:.18em"></label>
    <button type="button" class="btn main" id="rc-ok" style="width:100%;margin-top:12px">Récupérer</button>
    ${fromWelcome ? '<button type="button" class="linkish" id="rc-back">Retour</button>' : ''}</div>`, { close: !fromWelcome });
  if (fromWelcome) document.getElementById('modal').onclick = null;
  const input = $('#rc-code', box), btn = $('#rc-ok', box);
  input.oninput = () => markField(input, '');
  const go = async () => {
    const before = deviceKey();
    try {
      const r = await barButton(btn, () => useTransferCode(input.value), { done: 'Données récupérées', fail: 'Échec' });
      const d = r.data || {};
      // L'identité provisoire de ce téléphone est effacée du serveur : on reprend celle de l'ancienne appli.
      if (d.deviceKey && d.deviceKey !== before) dropProfileOf(before);
      settings.set('onboarded', true);
      settings.set('tourDone', true);
      if (d.deviceKey) { settings.set('progressSent', ''); startCommunity(); }
      closeModal();
      toast(`Bienvenue sur la nouvelle adresse : ${r.log} rando${r.log > 1 ? 's' : ''} et ${r.hikes} trace${r.hikes > 1 ? 's' : ''} récupérée${r.log + r.hikes > 1 ? 's' : ''}.`, 5000);
      if (tab === 'accueil') render();
      onDone();
    } catch (err) { markField(input, err.message); }
  };
  btn.onclick = go;
  input.onkeydown = (e) => { if (e.key === 'Enter') go(); };
  if ($('#rc-back', box)) $('#rc-back', box).onclick = () => { closeModal(); askName(); };
  setTimeout(() => input.focus(), 100);
}

// ---------- Pseudos uniques dans la communauté ----------
const TAKEN = 'Nom déjà pris, veuillez en choisir un autre.';
function markField(input, msg) {
  input.classList.toggle('bad', !!msg);
  let hint = input.parentElement.querySelector('.field-err');
  if (!hint) { hint = document.createElement('small'); hint.className = 'field-err'; input.insertAdjacentElement('afterend', hint); }
  hint.textContent = msg || '';
  hint.hidden = !msg;
}
// Demande un autre pseudo quand celui-ci est pris (au moment de créer le profil communauté).
export function askOtherName() {
  return new Promise((resolve) => {
    const box = openModal(`<h2>Ce pseudo est déjà pris</h2><p class="meta">Quelqu'un utilise déjà ${esc(settings.get('pseudo', ''))} dans la communauté. Choisis un prénom ou un surnom différent, par exemple avec l'initiale de ton nom.</p>
      <label class="field"><input type="text" id="on-name" maxlength="24" value="${esc(settings.get('pseudo', ''))}" autocapitalize="words"></label>
      <div class="foot"><button type="button" class="btn" id="on-no">Annuler</button><button type="button" class="btn main" id="on-ok">Valider</button></div>`, { close: false });
    document.getElementById('modal').classList.add('over');
    const input = $('#on-name', box);
    markField(input, TAKEN);
    input.oninput = () => markField(input, '');
    const done = (v) => { document.getElementById('modal').classList.remove('over'); closeModal(); resolve(v); };
    $('#on-no', box).onclick = () => done(null);
    $('#on-ok', box).onclick = async () => {
      const n = input.value.trim();
      if (n.length < 2) { markField(input, 'Écris au moins deux lettres.'); return; }
      if (await nameTaken(n)) { markField(input, TAKEN); return; }
      settings.set('pseudo', n); done(n);
    };
  });
}

// ---------- Messages de retour et compteur anonyme ----------
// Les deux passent par le serveur de Randodo (Cloudflare, données dans l'UE) : rien ne part chez Google.
// Type d'appareil, sans identifiant : « iPhone, iOS 18.2 » plutôt que toute la signature du navigateur.
export function deviceLabel() {
  const ua = navigator.userAgent || '';
  const ios = /\b(iPhone|iPad|iPod)\b/.exec(ua), iosV = /OS (\d+)[_.](\d+)/.exec(ua);
  const andV = /Android (\d+(?:\.\d+)?)/.exec(ua);
  let d = ios ? `${ios[1]}${iosV ? ', iOS ' + iosV[1] + '.' + iosV[2] : ''}` : andV ? 'Android ' + andV[1] : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'Autre';
  const br = /CriOS|Chrome\//.test(ua) && !/Edg/.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Edg/.test(ua) ? 'Edge' : /Safari\//.test(ua) ? 'Safari' : '';
  const app = (navigator.standalone || matchMedia('(display-mode: standalone)').matches) ? 'appli installée' : br;
  return [d, app].filter(Boolean).join(', ').slice(0, 80);
}
// Compteur anonyme d'utilisateurs : un identifiant au hasard, renouvelé chaque année, sans prénom ni lien
// avec le profil communauté. Il sert seulement à savoir combien de personnes utilisent l'appli.
export async function pingUsage(force) {
  if (!apiBase() || CONFIG.mock && !settings.get('pingInMock', false) || !communityChoice() || settings.get('countOff', false)) return;
  let a = settings.get('anon', null);
  if (!a || Date.now() - a.t > 365 * 864e5) { a = { id: uid() + uid(), t: Date.now() }; settings.set('anon', a); }
  const last = settings.get('pinged', 0), solo = communityChoice() !== 'oui';
  if (!force && Date.now() - last < 7 * 864e5 && settings.get('pingedSolo', null) === solo) return;
  try { await call('POST', '/ping', { anon: a.id, solo }, { auth: false }); settings.set('pinged', Date.now()); settings.set('pingedSolo', solo); } catch { /* prochain lancement */ }
}
bus.on('community', () => { pingUsage(true); if (tab === 'historique' || tab === 'reglages') render(); });

// Pour ceux qui avaient déjà fait la visite : la question est posée une fois.
export function askCommunity(after) {
  if (!apiBase()) { if (after) after(); return; }
  const box = openModal(`<div class="welcome">${dodoSvg(3, 84)}<h2>Créer ton profil communauté ?</h2>
    <p>Forme des cordées avec tes amis pour voir vos sorties et vos progrès, et publie des avis sur les lieux, avec l'état du sentier et des photos.</p>
    <p class="note">Rien n'est partagé sans que tu le choisisses, sortie par sortie. Ou alors, tu randonnes en solo : ni ton prénom ni tes sorties ne quittent ton téléphone. Tu pourras changer d'avis dans Réglages.</p>
    <p class="legal-line">Réservé aux 15 ans et plus. Détails : <a href="${LEGAL.privacy}#communaute" target="_blank" rel="noopener">confidentialité</a>.</p>
    <div class="cd-actions" style="margin-top:14px"><button type="button" class="btn" id="cm-yes">Créer mon profil</button><button type="button" class="btn" id="cm-no">Je reste en solo</button></div></div>`, { close: false });
  document.getElementById('modal').onclick = null;
  $('#cm-yes', box).onclick = async () => { closeModal(); await joinCommunity(); if (after) after(); };
  $('#cm-no', box).onclick = () => { closeModal(); soloCommunity(); pingUsage(true); if (after) after(); };
}

// ---------- Rendu des pages ----------
export function showTab(t) {
  tab = t;
  const p = page();
  if (t === 'carte') { p.hidden = true; p.innerHTML = ''; foldTitle(); return; }
  p.hidden = false;
  p.scrollTop = 0;
  const r = render();
  foldTitle();
  // L'accueil se dessine un instant plus tard : la barre de titre se recale alors sur la nouvelle page.
  if (r && r.then) r.then(() => { if (tab === t) foldTitle(); }).catch(() => {});
}

// Grand titre de page : une fois sorti de l'écran, il réapparaît en petit dans une barre de verre en haut.
function foldTitle() {
  let bar = document.getElementById('ctitle');
  if (!bar) { bar = document.createElement('div'); bar.id = 'ctitle'; bar.setAttribute('aria-hidden', 'true'); bar.innerHTML = '<span></span>'; document.body.appendChild(bar); }
  const p = page();
  const h = p.hidden ? null : p.querySelector(':scope > h2:first-child, :scope > .obj > h2:first-child, .hello h1');
  if (!h) { bar.classList.remove('on'); return; }
  bar.firstChild.textContent = h.closest('.hello') ? 'Randodo' : h.textContent;
  bar.classList.toggle('on', h.getBoundingClientRect().bottom < bar.offsetHeight - 8);
}
function render() {
  page().dataset.view = tab;
  if (tab === 'accueil') return renderHome(page());
  else if (tab === 'objectifs') renderObjectifs(page());
  else if (tab === 'traces') renderTraces();
  else if (tab === 'historique') renderHistory();
  else if (tab === 'reglages') renderSettings();
}
bus.on('hikes', () => { if (tab === 'traces') render(); });
bus.on('log', () => { if (tab === 'historique' || tab === 'accueil') render(); });
bus.on('wish', () => { if (tab === 'historique') render(); });

const numsLine = (o) => `<div class="nums">${o.km != null ? `<span>${String(Math.round(o.km * 10) / 10).replace('.', ',')} km</span>` : ''}${o.up != null ? `<span>${Math.round(o.up)} m de montée</span>` : ''}${o.minutes ? `<span>${fmtDur(o.minutes)}</span>` : ''}</div>`;
const lvDot = (l) => (l ? `<i class="lvdot" style="background:${LVC[l]}"></i>` : '');

function renderTraces() {
  const p = page();
  const cards = store.hikes.map((h) => `<div class="card" data-id="${h.id}">
      <h3>${lvDot(h.level)}${esc(h.title)}</h3>
      <p class="meta">${h.place ? esc(h.place.name) + ', ' : ''}${h.source === 'import' ? 'trace importée' : h.source === 'balise' ? 'circuit balisé' : 'tracé calculé'}${h.corridor && h.corridor.length ? ', carte de terrain incluse' : ''}</p>
      ${numsLine({ km: h.meters / 1000, up: h.up, minutes: h.minutes })}
      <div class="row"><button type="button" class="btn small go" data-a="go">Lancer</button><button type="button" class="btn small" data-a="see">Voir</button><button type="button" class="btn small" data-a="gpx">GPX</button><button type="button" class="btn small warnfill" data-a="del">Supprimer</button></div>
    </div>`).join('');
  p.innerHTML = `<h2>Hors ligne</h2><p class="lead">Les randonnées gardées sur ce téléphone, à suivre sans réseau.</p>
    <button type="button" class="btn main wide" id="t-import" style="width:100%;margin-bottom:14px">Importer un fichier GPX</button>
    ${cards || '<div class="empty">' + emptyArt() + '<b>Aucune rando hors ligne</b>Ouvre un lieu sur la carte, choisis une proposition, puis « Garder hors ligne ». Tu peux aussi importer un GPX venu de Komoot ou d\'ailleurs.</div>'}`;
  $('#t-import', p).onclick = () => document.getElementById('gpx-file').click();
  p.querySelectorAll('.card [data-a]').forEach((b) => {
    if (b.dataset.a === 'del') {
      holdToConfirm(b, () => { const id = b.closest('.card').dataset.id; if (store.hikes.some((x) => x.id === id)) store.removeHike(id); });
      return;
    }
    b.onclick = async () => {
      const h = store.hikes.find((x) => x.id === b.closest('.card').dataset.id);
      if (!h) return;
      if (b.dataset.a === 'go') { goTab('carte'); startGuide(h); }
      else if (b.dataset.a === 'see') { goTab('carte'); openHike(h, {}); }
      else if (b.dataset.a === 'gpx') { const r = await shareGpx(h); if (r === 'telechargement') toast('Trace téléchargée.'); }
    };
  });
}

export async function importGpxFile(file) {
  try {
    const text = await file.text();
    toast('Lecture de la trace');
    const h = await fromGpx(parseGpx(text), file.name.replace(/\.gpx$/i, ''));
    await store.saveHike(h);
    goTab('carte');
    openHike(h, {});
    toast('Trace importée et gardée hors ligne.');
  } catch (err) { toast(err.message, 5000); }
}

// Didou accompagne les écrans vides.
const emptyArt = () => `<div class="empty-art">${dodoSvg(3, 76)}</div>`;

function renderHistory() {
  const p = page();
  const seg = `<div class="seg seg4">${[['mes', 'Mes randos'], ['cordees', 'Cordées'], ['public', 'Communauté'], ['envies', 'Envies']].map(([k, l]) => `<button type="button" data-k="${k}" class="${histTab === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  p.innerHTML = `<h2>Historique</h2>${seg}<div id="h-body"></div>`;
  slideSeg($('.seg', p), histShown === null ? null : HIST_TABS.indexOf(histShown));
  histShown = histTab;
  p.querySelectorAll('.seg button').forEach((b) => { b.onclick = () => { histTab = b.dataset.k; renderHistory(); }; });
  const body = $('#h-body', p);
  if (histTab === 'mes') {
    const km = store.log.reduce((s, e) => s + (e.km || 0), 0), up = store.log.reduce((s, e) => s + (e.up || 0), 0);
    body.innerHTML = (store.log.length ? `<div class="totals"><div><b>${store.log.length}</b><span>${store.log.length > 1 ? 'sorties' : 'sortie'}</span></div><div><b>${Math.round(km)}</b><span>km</span></div><div><b>${Math.round(up)}</b><span>m de montée</span></div></div>` : '')
      + (store.log.map((e) => `<div class="card" data-id="${e.id}">
        <h3>${lvDot(e.level)}${esc(e.placeName)}</h3>
        <p class="meta">${frDate(e.date)}${e.title && e.title !== e.placeName ? ', ' + esc(e.title) : ''}${e.with ? ', avec ' + esc(e.with) : ''}${e.rating ? ', note ' + e.rating + '/5' : ''}</p>
        ${numsLine(e)}${e.note ? `<p style="margin-top:6px;font-size:.92rem">${esc(e.note)}</p>` : ''}${shareBadge(e)}
        <div class="row">${e.lat != null || e.trace ? `<button type="button" class="btn small" data-a="map">${e.trace ? 'Voir mon parcours' : 'Voir sur la carte'}</button>` : ''}<button type="button" class="btn small" data-a="edit">Modifier</button>${hasProfile() && shareOf(e) === 'prive' ? '<button type="button" class="btn small" data-a="share">Partager</button>' : ''}<button type="button" class="btn small warnfill" data-a="del">Supprimer</button></div>
      </div>`).join('') || '<div class="empty">' + emptyArt() + '<b>Aucune rando notée</b>Après une sortie, touche « Je l\'ai faite » sur la fiche de la rando, ou « Déjà faite » sur un lieu. Les lieux faits sont cochés sur la carte.</div>')
      + '<button type="button" class="btn wide" id="h-add" style="width:100%">Ajouter une rando à la main</button>';
    $('#h-add', body).onclick = () => openLogForm({});
    body.querySelectorAll('.card [data-a]').forEach((b) => {
      if (b.dataset.a === 'del') {
        holdToConfirm(b, async () => {
          const e = store.log.find((x) => x.id === b.closest('.card').dataset.id);
          if (!e) return;
          await store.removeLog(e.id);
          if (hasProfile() && (e.sent || e.serverId || shareOf(e) !== 'prive')) unshare(e.id);
        });
        return;
      }
      b.onclick = async () => {
        const e = store.log.find((x) => x.id === b.closest('.card').dataset.id);
        if (!e) return;
        if (b.dataset.a === 'map') {
          goTab('carte');
          // Rando suivie avec le guidage : on montre le parcours fait ; sinon le lieu.
          if (e.trace && e.trace.length > 1) { closeSheet(); setTimeout(() => showTrace({ pts: e.trace }, { pad: { top: 120, bottom: 120 } }), 80); }
          else openPlace({ id: e.placeId || 'h' + e.id, name: e.placeName, type: 'lieu', lat: e.lat, lon: e.lon, score: 0 });
        }
        else if (b.dataset.a === 'edit') openLogForm({ entry: e });
        else if (b.dataset.a === 'share') openLogForm({ entry: e });

      };
    });
  } else if (histTab === 'envies') {
    body.innerHTML = store.wish.map((w) => `<div class="card" data-id="${esc(w.id)}"><h3>${esc(w.name)}</h3><p class="meta">${(TYPES[w.type] || TYPES.lieu).one}</p>
      <div class="row"><button type="button" class="btn small main" data-a="open">Voir les randos</button><button type="button" class="btn small" data-a="del">Retirer</button></div></div>`).join('')
      || '<div class="empty">' + emptyArt() + '<b>Aucune envie pour l\'instant</b>Sur la fiche d\'un lieu, touche « Ajouter à mes envies » pour le retrouver ici. Les envies sont cerclées de rouge sur la carte.</div>';
    body.querySelectorAll('.card [data-a]').forEach((b) => {
      b.onclick = () => {
        const w = store.wish.find((x) => x.id === b.closest('.card').dataset.id);
        if (!w) return;
        if (b.dataset.a === 'open') { goTab('carte'); openPlace({ ...w, score: 0 }); } else store.toggleWish(w);
      };
    });
  } else if (histTab === 'cordees') {
    renderCordees(body);
  } else {
    renderPublic(body);
  }
}
const shareBadge = (e) => {
  const s = shareOf(e);
  if (s === 'prive') return '';
  return `<p class="share-badge ${s}">${s === 'public' ? 'Avis public' : 'Partagée avec tes cordées'}${(e.photos || []).length ? ' · ' + e.photos.length + ' photo' + (e.photos.length > 1 ? 's' : '') : ''}${hasProfile() && !e.sent ? ' · envoi en attente' : ''}</p>`;
};

const hiddenList = () => settings.get('hiddenMates', []);

// Remise à zéro complète : départ de la communauté, puis effacement du stockage du téléphone.
async function wipeAll() {
  if (hasProfile()) {
    try { await call('DELETE', '/me'); }
    catch (err) { if (!confirm('Le serveur ne répond pas (' + err.message + '). Effacer quand même ce téléphone ? Ce que tu as partagé resterait alors en ligne.')) return; }
  }
  try { for (const k of await kv.keys('')) await kv.del(k); } catch { /* on continue */ }
  Object.keys(localStorage).filter((k) => k.startsWith('randodo.')).forEach((k) => localStorage.removeItem(k));
  location.reload();
}

function renderSettings() {
  const p = page();
  p.innerHTML = `<h2>Réglages</h2>
    <div class="card"><h3>Mon pseudo</h3><p class="meta">Ton prénom ou un surnom, affiché à côté de ce que tu partages. Il est unique dans la communauté.</p>
      <label class="field"><input type="text" id="s-pseudo" value="${esc(settings.get('pseudo', ''))}" placeholder="Prénom ou pseudo" maxlength="24" autocapitalize="words"></label></div>
    ${communityCardHtml()}
    <div class="card mod-card" id="s-inbox" hidden></div>
    <div class="card mod-card" id="s-mod" hidden></div>
    <div class="card"><h3>Sauvegarde</h3><p class="meta">Historique, envies et traces dans un seul fichier, pour changer de téléphone ou garder une copie.${hasProfile() ? ' Le fichier contient aussi la clé de ton profil communauté : garde-le pour toi, comme un mot de passe.' : ''}</p>
      <div class="row"><button type="button" class="btn small" id="s-export">Exporter</button><button type="button" class="btn small" id="s-import">Importer</button></div><input type="file" id="s-file" accept=".json,application/json" hidden>
      <div class="row">${isOldHome() ? '<button type="button" class="btn small main" id="s-move">Déménager vers la nouvelle adresse</button>' : '<button type="button" class="btn small" id="s-receive">Récupérer avec un code</button>'}</div></div>
    <div class="card"><h3>Un souci, une idée ?</h3><p class="meta">Un bug, un lieu à ajouter, une remarque : ton message arrive directement à Dorian, avec la version de l'appli et le type de téléphone (système et navigateur), sans ton prénom. N'y mets pas d'informations sensibles.</p>
      <label class="field"><textarea id="s-fb" rows="3" maxlength="2000" placeholder="Ce qui ne marche pas, ou ce qui manque"></textarea></label>
      <div class="row"><button type="button" class="btn small main" id="s-fb-send">Envoyer</button></div></div>
    <div class="card"><h3>Faire découvrir Randodo</h3><p class="meta">Envoie le lien de l'appli à tes amis.</p>
      <div class="row"><button type="button" class="btn small main" id="s-share">Partager Randodo</button></div></div>
    <div class="card"><h3>Visite guidée</h3><p class="meta">Le petit tour de l'appli du premier lancement, avec Didou le dodo.</p>
      <div class="row"><button type="button" class="btn small main" id="s-tuto">Rejouer le tutoriel</button></div></div>
    <details class="card adv-tools"><summary><h3>Outils avancés</h3><span class="meta">Liens vers les plateformes, carte IGN, diagnostic</span></summary>
      <div class="sub"><h4>Liens vers les plateformes</h4>
      <label class="switch" style="margin-top:6px"><span>Liens directs Komoot et AllTrails</span><input type="checkbox" id="s-direct"${settings.get('directLinks', true) ? ' checked' : ''}><i class="sw" aria-hidden="true"></i></label>
      <p class="meta" style="margin-top:6px">Si un lien direct n'ouvre pas la bonne page, décoche : les boutons lanceront une recherche web limitée au site.</p></div>
      <div class="sub"><h4>Carte IGN au 1:25 000</h4><p class="meta">La carte de randonnée de l'IGN est en accès restreint. Si tu disposes d'une clé d'accès Géoplateforme, colle-la ici : le fond « IGN 1:25 000 » s'ajoute au choix des cartes. Son usage relève de la licence liée à ta clé.</p>
      <label class="field"><input type="text" id="s-ign" value="${esc(settings.get('ignScanKey', '') || CONFIG.ignScanKey)}" placeholder="Clé d'accès" autocapitalize="off" autocorrect="off" spellcheck="false"></label></div>
      <div class="sub"><h4>Diagnostic</h4><p class="meta">Vérifie en conditions réelles que chaque service répond.</p>
      <div class="row"><button type="button" class="btn small main" id="s-diag">Lancer le diagnostic</button><button type="button" class="btn small" id="s-demo">Démonstration du guidage</button></div><ul class="diag" id="diag" style="margin-top:8px"></ul></div>
    </details>
    <div class="card"><h3>Vie privée</h3><p class="meta">Pas de compte, pas de publicité, pas de traceur. Tes randos, traces et réglages restent sur ce téléphone, sauf les sorties que tu choisis de partager avec tes cordées ou de publier.</p>
      <label class="switch" style="margin-top:6px"><span>Être compté parmi les utilisateurs (anonyme)</span><input type="checkbox" id="s-count"${settings.get('countOff', false) ? '' : ' checked'}><i class="sw" aria-hidden="true"></i></label>
      <p class="meta" style="margin-top:6px">Un identifiant tiré au hasard, sans lien avec toi ni avec ton profil, sert seulement à savoir combien de personnes utilisent l'appli. Décoche pour ne plus être compté.</p>
      ${hiddenList().length ? `<p class="meta" style="margin-top:8px">Membres masqués : ${hiddenList().map((h, i) => `<span class="hid-mate">${esc(h.who || '?')} <button type="button" class="linkish" data-unhide="${i}">réafficher</button></span>`).join(', ')}</p>` : ''}
      <p class="meta legal-links" style="margin-top:8px"><a href="${LEGAL.privacy}" target="_blank" rel="noopener">Confidentialité</a> · <a href="${LEGAL.terms}" target="_blank" rel="noopener">Conditions d'utilisation</a> · <a href="${LEGAL.mentions}" target="_blank" rel="noopener">Mentions légales</a> · <a href="${LEGAL.deletion}" target="_blank" rel="noopener">Suppression des données</a></p></div>
    <div class="card"><h3>Supprimer mes données</h3><p class="meta">Efface tout ce que l'appli garde sur ce téléphone (historique, lieux cochés, traces, envies, réglages), ainsi que ton profil et tout ce que tu as partagé en ligne. L'appli repart de zéro, avec le tutoriel. C'est définitif : exporte une sauvegarde avant si tu veux les garder.</p>
      <div class="row"><button type="button" class="btn small danger warnfill" id="s-wipe">Supprimer mes données</button></div></div>
    <div class="card"><h3>Sources</h3><p class="meta">Lieux, sentiers, balisage et tracés : © contributeurs OpenStreetMap (ODbL). Altitudes : Copernicus DEM GLO-30 (© DLR, © Airbus, fourni par l'Union européenne et l'ESA). Occupation du sol : © ESA WorldCover 2021 (CC BY 4.0). Météo : Open-Meteo.com (CC BY 4.0). Fonds de carte : OpenTopoMap (CC BY-SA), OpenStreetMap, IGN, swisstopo. Photos : Wikimedia Commons et Wikipédia, auteur et licence sous chaque photo. Recherche de lieux : Photon (Komoot). Temps de route : OSRM (FOSSGIS). Les « Circuits balisés » sont des itinéraires officiels, tels qu'ils sont enregistrés dans OpenStreetMap. Les « Boucles » sont assemblées par l'appli sur de vrais sentiers cartographiés, en privilégiant les chemins balisés ou bien décrits ; un bout de sentier peu décrit apparaît en pointillés orange. Ni l'un ni l'autre ne remplace ton jugement sur le terrain.</p>
      <p class="meta" style="margin-top:8px">Une erreur sur la carte ? <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener">Signale-la à OpenStreetMap</a>.</p>
      <p class="meta" style="margin-top:8px">Randodo ${VERSION}</p></div>
    
    <p class="signature">Le dodo ne vole pas. Il marche. Et toi ?<br>Par Dorian Lichtenauer</p>`;
  $('#s-share', p).onclick = () => shareApp();
  $('#s-fb-send', p).onclick = async () => {
    const t = $('#s-fb', p).value.trim();
    if (t.length < 3) { toast('Écris quelques mots d\'abord.'); return; }
    const info = { message: t, version: VERSION, screen: 'réglages', device: deviceLabel() };
    if (!apiBase()) { location.href = 'mailto:d@dlichtenauer.fr?subject=' + encodeURIComponent('Randodo ' + VERSION) + '&body=' + encodeURIComponent(t); return; }
    try {
      await barButton($('#s-fb-send', p), () => call('POST', '/messages', info, { auth: false }), { done: 'Envoyé', fail: 'Pas envoyé' });
      $('#s-fb', p).value = '';
    } catch (err) { toast('Envoi impossible : ' + err.message, 5000); }
  };
  $('#s-tuto', p).onclick = () => startTour();
  holdToConfirm($('#s-wipe', p), () => wipeAll(), { ms: 1500 });
  bindCommunityCard(p, () => renderSettings());
  cachedMe().then(() => { renderInbox($('#s-inbox', p)); renderModeration($('#s-mod', p)); });
  $('#s-pseudo', p).oninput = (e) => markField(e.target, '');
  $('#s-pseudo', p).onchange = async (e) => {
    const n = e.target.value.trim();
    if (n.length < 2) { markField(e.target, 'Écris au moins deux lettres.'); return; }
    if (hasProfile()) {
      try { await renameOnServer(n); } catch (err) { markField(e.target, err.code === 'pris' ? TAKEN : 'Pas enregistré : ' + err.message); return; }
    }
    settings.set('pseudo', n); toast('Pseudo enregistré.');
  };
  $('#s-ign', p).onchange = (e) => { settings.set('ignScanKey', e.target.value.trim()); toast(e.target.value.trim() ? 'Clé enregistrée : le fond « IGN 1:25 000 » est disponible sur la carte.' : 'Clé retirée.'); };
  $('#s-direct', p).onchange = (e) => settings.set('directLinks', e.target.checked);
  p.querySelectorAll('[data-unhide]').forEach((b) => { b.onclick = () => { const l = hiddenList(); l.splice(+b.dataset.unhide, 1); settings.set('hiddenMates', l); renderSettings(); }; });
  $('#s-count', p).onchange = async (e) => {
    const on = e.target.checked;
    settings.set('countOff', !on);
    if (on) { settings.set('pinged', 0); pingUsage(true); toast('Tu es de nouveau compté, de façon anonyme.'); return; }
    // Coupé : l'identifiant est effacé du compteur tout de suite, puis remplacé par un nouveau si le compteur est rallumé.
    const a = settings.get('anon', null);
    settings.set('anon', null); settings.set('pinged', 0);
    try { if (a && apiBase()) await call('DELETE', '/ping', { anon: a.id }, { auth: false }); toast('Tu n\'es plus compté. Ton identifiant anonyme est effacé du compteur.', 4500); }
    catch { toast('Tu n\'es plus compté. Ton identifiant anonyme s\'effacera du compteur d\'ici 13 mois.', 4500); }
  };
  $('#s-export', p).onclick = async () => {
    const blob = new Blob([await store.exportAll()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'randodo-sauvegarde-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
  };
  $('#s-import', p).onclick = () => $('#s-file', p).click();
  if ($('#s-move', p)) $('#s-move', p).onclick = () => openMoveNotice();
  if ($('#s-receive', p)) $('#s-receive', p).onclick = () => openReceive(() => renderSettings());
  $('#s-file', p).onchange = async (e) => {
    try {
      const text = await e.target.files[0].text();
      let d = null; try { d = JSON.parse(text); } catch { /* importAll signale l'erreur */ }
      // Identité différente : la provisoire (créée depuis la réinstallation) est effacée du serveur.
      if (d && d.deviceKey && d.deviceKey !== deviceKey() && hasProfile()) await dropProfileOf(deviceKey());
      const r = await store.importAll(text);
      if (d && d.deviceKey) { settings.set('progressSent', ''); startCommunity(); }
      toast(`Sauvegarde importée : ${r.log} randos, ${r.hikes} traces.`);
      renderSettings();
    } catch (err) { toast(err.message, 5000); }
  };
  $('#s-diag', p).onclick = () => runDiag($('#diag', p));
  $('#s-demo', p).onclick = () => {
    const h = store.hikes[0];
    if (!h) { toast('Garde d\'abord une trace hors ligne : la démonstration la parcourt.', 4500); return; }
    goTab('carte'); startGuide(h, { sim: true });
  };
}

// ---------- Diagnostic ----------
async function runDiag(ul) {
  const rows = [];
  const add = (label) => { const r = { label, state: '', detail: 'en cours' }; rows.push(r); paint(); return r; };
  const paint = () => {
    ul.innerHTML = rows.map((r) => `<li><i class="${r.state}"></i><span>${esc(r.label)}</span><span class="d">${esc(r.detail)}</span></li>`).join('')
      + (rows.every((r) => r.state) ? '<li style="border:0"><button type="button" class="btn small" id="d-copy">Copier le rapport</button></li>' : '');
    const c = document.getElementById('d-copy');
    if (c) c.onclick = async () => {
      const txt = 'Randodo ' + VERSION + ' — diagnostic du ' + new Date().toLocaleString('fr-FR') + '\n' + rows.map((r) => (r.state === 'ok' ? 'OK  ' : 'KO  ') + r.label + ' : ' + r.detail).join('\n') + '\n' + navigator.userAgent;
      try { await navigator.clipboard.writeText(txt); toast('Rapport copié.'); } catch { prompt('Copie ce rapport :', txt); }
    };
  };
  const run = async (label, fn) => {
    const r = add(label), t0 = performance.now();
    try { const d = await fn(); r.state = 'ok'; r.detail = (d ? d + ', ' : '') + Math.round(performance.now() - t0) + ' ms'; } catch (err) { r.state = 'ko'; r.detail = String(err && err.message || err).slice(0, 80); }
    paint();
  };
  const img = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(); i.onerror = () => ko(new Error('image refusée')); i.src = src; setTimeout(() => ko(new Error('délai dépassé')), 12000); });
  await run('Écran', async () => {
    const st = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
    document.body.appendChild(probe);
    const cs = getComputedStyle(probe), ins = parseInt(cs.paddingTop) + '/' + parseInt(cs.paddingBottom);
    probe.remove();
    const meta = (document.querySelector('meta[name=apple-mobile-web-app-status-bar-style]') || {}).content;
    return `${st ? 'installée' : 'navigateur'}, fenêtre ${innerHeight}/${screen.height} px, marges ${ins}, barre ${meta}`;
  });
  for (const url of CONFIG.overpass) {
    await run('Sentiers et lieux : ' + new URL(url).host, async () => {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' }, body: 'data=' + encodeURIComponent('[out:json][timeout:15];node["natural"="peak"]["name"](48.02,7.00,48.05,7.04);out 3;') });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return ((await res.json()).elements || []).length + ' sommets';
    });
  }
  await run('Altitudes (Open-Meteo)', async () => { const j = await fetchJson(CONFIG.elevation + '?latitude=48.0375&longitude=7.0178', {}, 12000); return Math.round(j.elevation[0]) + ' m au Hohneck'; });
  await run('Temps de route (OSRM)', async () => { const j = await fetchJson(CONFIG.osrm + '7.7521,48.5734;7.0178,48.0375?sources=0&annotations=duration', {}, 12000); if (j.code !== 'Ok') throw new Error('réponse inattendue'); return Math.round(j.durations[0][1] / 60) + ' min de Strasbourg au Hohneck'; });
  await run('Recherche de lieux (Photon)', async () => { const j = await fetchJson(CONFIG.photon + '?q=Hohneck&limit=1&lang=fr', {}, 12000); return (j.features || []).length ? 'trouvé' : 'aucun résultat'; });
  await run('Photos (Wikipédia)', async () => {
    const j = await fetchJson(CONFIG.wikipedia + '?action=query&generator=geosearch&ggscoord=48.0375%7C7.0178&ggsradius=1500&ggslimit=5&prop=pageimages&piprop=thumbnail&pithumbsize=200&format=json&origin=*', {}, 12000);
    return Object.keys((j.query && j.query.pages) || {}).length + ' articles';
  });
  await run('Photos (Wikidata)', async () => {
    const j = await fetchJson(CONFIG.wikidataSparql + '?format=json&query=' + encodeURIComponent('SELECT ?img WHERE { wd:Q64 wdt:P18 ?img }'), { headers: { Accept: 'application/sparql-results+json' } }, 12000);
    return j.results.bindings.length ? 'image trouvée' : 'aucune image';
  });
  const key = (settings.get('ignScanKey', '') || CONFIG.ignScanKey || '').trim();
  for (const t of CONFIG.tiles) {
    if (t.needsKey && !key) continue;
    const [z, x, y] = t.probe || [10, 532, 355];
    const u = t.url.replace('{key}', encodeURIComponent(key)).replace('{s}', 'a').replace('{z}', z).replace('{x}', x).replace('{y}', y);
    await run('Fond de carte : ' + t.label, () => img(u + (u.includes('?') ? '&' : '?') + 'd=' + Date.now()).then(() => ''));
  }
  if (CONFIG.trailsOverlay) await run('Itinéraires balisés (surcouche)', () => img(CONFIG.trailsOverlay.replace('{z}', 10).replace('{x}', 532).replace('{y}', 355) + '?d=' + Date.now()).then(() => ''));
  await run('Stockage sur le téléphone', async () => {
    await kv.set('diag', 1); if ((await kv.get('diag')) !== 1) throw new Error('lecture impossible');
    const persisted = navigator.storage && navigator.storage.persist ? await navigator.storage.persist() : false;
    return persisted ? 'durable' : 'ordinaire';
  });
  await run('Mode hors ligne', async () => { if (!('serviceWorker' in navigator)) throw new Error('non pris en charge'); const reg = await navigator.serviceWorker.getRegistration(); if (!reg) throw new Error('pas encore installé, recharge la page'); return navigator.serviceWorker.controller ? 'actif' : 'actif au prochain lancement'; });
  await run('Partage de fichier GPX', async () => { const f = new File(['x'], 'a.gpx', { type: 'application/gpx+xml' }); if (!(navigator.canShare && navigator.canShare({ files: [f] }))) throw new Error('indisponible ici, la trace sera téléchargée'); return 'feuille de partage disponible'; });
  await run('Localisation', async () => {
    if (!('geolocation' in navigator)) throw new Error('indisponible');
    if (navigator.permissions) { try { const s = await navigator.permissions.query({ name: 'geolocation' }); return s.state === 'granted' ? 'autorisée' : s.state === 'denied' ? 'refusée dans les réglages' : 'sera demandée au premier guidage'; } catch { /* ci-dessous */ } }
    return 'sera demandée au premier guidage';
  });
  if (apiBase()) await run('Communauté (serveur Randodo)', async () => { const j = await call('GET', '/public', undefined, { auth: false, timeout: 12000 }); return j.items.length + ' avis récents'; });
  if (hasProfile()) await run('Mon profil communauté', async () => { const me = await cachedMe(); return me && me.member ? me.member.who + ', ' + (me.cordees || []).length + ' cordée(s)' : 'pas encore créé'; });
  if (overpassState.last) rows.push({ label: 'Serveur de données utilisé', state: 'ok', detail: new URL(overpassState.last, location.href).host });
  paint();
}
