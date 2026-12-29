// Démarrage, onglets, recherche.
import { CONFIG } from './config.js';
import { store, bus, wantActive } from './state.js';
import { initMap, map, layers, currentLayer, setLayer, trailsOn, setTrails, showMe, mapState, focus, wakeTiles } from './map.js';
import { openPlace, closeSheet, sheetOpen, openShared } from './sheet.js';
import { incoming, inviteBanner } from './share.js';
import { handleInvite } from './community.js';
import { showTab, setNavigator, openWant, wantLabel, importGpxFile, openModal, closeModal, askName, TAB_ORDER, slideIn, openMoveNotice } from './pages.js';
import { isGuiding, recenter, savedGuide, startGuide } from './guide.js';
import { searchLocal, searchRemote } from './places.js';
import { foldIntoGear, initPhotoReveal, initLazyPhotos, initFrenchSpacing } from './motion.js';
import { isOldHome } from './move.js';
import { initNearby } from './nearby.js';
import { TYPES } from './config.js';
import { debounce, esc, toast, settings } from './util.js';

const $ = (s) => document.querySelector(s);

let curTab = 'accueil';
let lastTab = 'accueil';
const bumped = new Set(['accueil']); // onglets dont l'icône s'est déjà animée dans la session
function go(tab, dir) {
  const prev = curTab; curTab = tab;
  const pg = document.getElementById('page');
  if (prev === 'reglages' && tab !== 'reglages') foldIntoGear(pg);
  pg.classList.remove('from-gear');
  const btns = [...document.querySelectorAll('#tabs button')];
  btns.forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  // Pastille de verre sous l'onglet actif : elle glisse d'un onglet à l'autre (aucune sur les réglages).
  const ix = btns.findIndex((b) => b.dataset.tab === tab);
  $('#tabs').classList.toggle('no-pill', ix < 0);
  if (ix >= 0) $('#tabs').style.setProperty('--i', ix);
  $('#tabs').classList.remove('compact');
  if (ix >= 0 && prev !== tab && !bumped.has(tab)) { bumped.add(tab); const b = btns[ix]; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  document.body.dataset.tab = tab;
  if (tab !== 'reglages') lastTab = tab;
  $('#gear').classList.toggle('on', tab === 'reglages');
  const onMap = tab === 'carte';
  if (onMap) wakeTiles();
  $('#top').hidden = !onMap;
  $('#fabs').hidden = !onMap;
  if (!onMap && sheetOpen()) closeSheet();
  showTab(tab);
  if (onMap) setTimeout(() => map.invalidateSize(), 50);
  // Transition : la nouvelle page arrive du côté de l'onglet choisi.
  if (prev !== tab) {
    const d = dir || Math.sign(TAB_ORDER.indexOf(tab) - TAB_ORDER.indexOf(prev));
    // Les réglages naissent de la roue ; en sortant, ils s'y replient (foldIntoGear plus haut).
    if (tab === 'reglages') { pg.classList.remove('slide-l', 'slide-r'); void pg.offsetWidth; pg.classList.add('from-gear'); }
    else if (prev === 'reglages') { /* la copie qui se replie suffit */ }
    else if (onMap) { const m = $('#map'); m.classList.remove('fade-in'); void m.offsetWidth; m.classList.add('fade-in'); }
    else if (d) slideIn(d);
  }
}

function updateWant() {
  $('#filter-label').textContent = wantLabel();
  $('#btn-filter').classList.toggle('set', wantActive());
}

function setStatus(text, warn) {
  const s = $('#status');
  s.hidden = !text; s.textContent = text || ''; s.classList.toggle('warn', !!warn);
}

// ---------- Recherche ----------
let searchSeq = 0;
function renderResults(local, remote, pending) {
  const ul = $('#results');
  const item = (p, sub) => `<li><button type="button" data-id="${esc(p.id)}"><span><b>${esc(p.name)}</b><br><span class="sub">${esc(sub)}</span></span></button></li>`;
  const seen = new Set(local.map((p) => p.name.toLowerCase()));
  const rem = remote.filter((p) => !seen.has(p.name.toLowerCase()));
  const html = local.map((p) => item(p, (TYPES[p.type] || TYPES.lieu).one + (p.massif ? ', ' + p.massif : ''))).join('')
    + rem.map((p) => item(p, [(TYPES[p.type] || TYPES.lieu).one, p.where].filter(Boolean).join(', '))).join('');
  ul.innerHTML = html || `<li class="hint">${pending ? 'Recherche en cours' : 'Aucun lieu trouvé. Essaie un autre nom, ou appuie longuement sur la carte pour partir d\'un point.'}</li>`;
  ul.hidden = false;
  const all = local.concat(rem);
  ul.querySelectorAll('button').forEach((b) => {
    b.onclick = () => {
      const p = all.find((x) => x.id === b.dataset.id);
      ul.hidden = true; $('#search').value = ''; $('#search').blur();
      if (p) openPlace(p);
    };
  });
}
const doSearch = debounce(async () => {
  const q = $('#search').value.trim();
  const my = ++searchSeq;
  if (q.length < 2) { $('#results').hidden = true; return; }
  const local = searchLocal(q, 6);
  renderResults(local, [], true);
  try {
    const remote = await searchRemote(q);
    if (my === searchSeq) renderResults(local, remote, false);
  } catch {
    if (my === searchSeq) renderResults(local, [], false);
  }
}, 320);

// Choix du fond de carte : le bouton grandit en carte posée au-dessus de lui, et s'y referme.
function openLayers() {
  if ($('#lymenu')) return;
  const list = layers();
  const r = $('#btn-layer').getBoundingClientRect();
  const m = document.createElement('div');
  m.id = 'lymenu';
  m.innerHTML = `<div class="lycard" role="dialog" aria-modal="true" aria-label="Fond de carte" style="--r:${Math.round(innerWidth - r.right)}px;--b:${Math.round(innerHeight - r.bottom)}px">
    <button type="button" class="lyx" aria-label="Fermer"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <h3>Fond de carte</h3>
    <div class="layerlist">${list.map((t) => `<button type="button" class="layer${t.id === currentLayer() ? ' on' : ''}" data-id="${t.id}"><b>${esc(t.label)}</b><span>${esc(t.note || '')}</span></button>`).join('')}</div>
    ${CONFIG.trailsOverlay ? `<label class="switch"><span>Afficher les itinéraires balisés</span><input type="checkbox" id="ly-trails"${trailsOn() ? ' checked' : ''}><i class="sw" aria-hidden="true"></i></label>` : ''}
    <p class="note" style="margin-top:12px">La carte IGN au 1:25 000 demande une clé d'accès, à saisir dans Réglages.</p>
  </div>`;
  document.body.appendChild(m);
  const close = () => {
    if (m.classList.contains('closing')) return;
    document.removeEventListener('keydown', onKey);
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { m.remove(); return; }
    m.classList.add('closing');
    setTimeout(() => m.remove(), 250);
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  m.onclick = (e) => { if (e.target === m) close(); };
  m.querySelector('.lyx').onclick = close;
  m.querySelectorAll('.layer').forEach((b) => {
    b.onclick = () => { setLayer(b.dataset.id); m.querySelectorAll('.layer').forEach((x) => x.classList.toggle('on', x === b)); };
  });
  const tr = m.querySelector('#ly-trails');
  if (tr) tr.onchange = () => setTrails(tr.checked);
  m.querySelector('.layer.on, .layer').focus({ preventScroll: true });
}

async function boot() {
  await store.load();
  initPhotoReveal();
  initLazyPhotos();
  initFrenchSpacing();
  initMap((p) => { $('#results').hidden = true; openPlace(p, { focus: true }); });
  initNearby();
  setNavigator(go);
  document.querySelectorAll('#tabs button').forEach((b) => { b.onclick = () => go(b.dataset.tab); });
  // La roue ouvre les réglages ; touchée à nouveau, elle ramène à l'onglet d'avant.
  $('#gear').onclick = () => go(curTab === 'reglages' ? lastTab : 'reglages');
  $('#btn-filter').onclick = openWant;
  bus.on('want', updateWant);
  bus.on('openPlace', (p) => { if (!p) return; go('carte'); openPlace(p, { focus: true }); });
  updateWant();
  bus.on('maphint', (h) => setStatus(h, /indisponible/.test(h)));
  bus.on('sheet', (open) => { if (open) $('#results').hidden = true; });
  $('#search').addEventListener('input', doSearch);
  $('#search').addEventListener('focus', () => { if ($('#search').value.trim().length >= 2) doSearch(); });
  map.on('click', () => { $('#results').hidden = true; $('#search').blur(); });

  $('#btn-layer').onclick = openLayers;
  // Administrateur : pastille sur la roue quand des messages ou des signalements attendent.
  bus.on('inbox', (n) => { $('#gear').classList.toggle('dot', n > 0); $('#gear').setAttribute('aria-label', n > 0 ? `Réglages, ${n} élément${n > 1 ? 's' : ''} à traiter` : 'Réglages'); });
  bus.on('layerfail', (label) => toast(`Le fond « ${label} » ne répond pas : retour au plan général.`, 5000));
  $('#btn-locate').onclick = () => {
    if (isGuiding()) { recenter(); return; }
    if (!('geolocation' in navigator)) { toast('La localisation n\'est pas disponible ici.'); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => { showMe(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy); focus(pos.coords.latitude, pos.coords.longitude, Math.max(map.getZoom(), 12)); },
      (err) => toast(err.code === 1 ? 'Localisation refusée : autorise-la dans les réglages du téléphone.' : 'Position introuvable pour l\'instant.'),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
    );
  };
  $('#gpx-file').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) importGpxFile(f); };

  if ('serviceWorker' in navigator && !CONFIG.mock) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  window.addEventListener('offline', () => toast('Hors ligne : les traces gardées et les lieux déjà vus restent disponibles.', 4500));
  window.__cairn = { go, openPlace, store, mapState, map };
  // Lien partagé par un pote : on ouvre directement la rando, l'accueil des nouveaux attendra la prochaine visite.
  const shared = incoming();
  if (shared) {
    go('carte');
    history.replaceState(null, '', location.pathname);
    openShared(shared.place, shared.n);
    inviteBanner();
    return;
  }
  // Rando interrompue (appli fermée par le téléphone en arrière-plan) : on la reprend directement.
  const run = savedGuide();
  if (run) {
    go('carte');
    startGuide(run.hike, { resume: run.run });
    toast('Rando reprise : chrono, distance et progression sont conservés.', 4500);
    return;
  }
  // Invitation dans une cordée (?cordee=CODE) : la fenêtre pour rejoindre s'ouvre après l'accueil.
  const invite = new URLSearchParams(location.search).get('cordee');
  go(new URLSearchParams(location.search).get('tab') || 'accueil');
  if (invite) { history.replaceState(null, '', location.pathname); handleInvite(invite); }
  askName();
  // Ancienne adresse : on annonce le déménagement une fois par jour, aux téléphones qui ont déjà l'appli.
  const today = new Date().toISOString().slice(0, 10);
  if (isOldHome() && settings.get('pseudo', '').trim() && settings.get('moveNotice', '') !== today) {
    settings.set('moveNotice', today);
    setTimeout(() => { if (document.getElementById('modal').hidden) openMoveNotice(); }, 900);
  }
}

boot().catch((err) => {
  document.body.insertAdjacentHTML('beforeend', `<div style="position:fixed;inset:auto 10px 80px;z-index:999;background:#c23a2b;color:#fff;padding:12px 14px;border-radius:12px">Randodo n'a pas pu démarrer : ${esc(err.message)}</div>`);
  console.error(err);
});

// iOS 26, appli installée : après fermeture du clavier, la page peut rester décalée et laisser une bande vide en bas.
// On remet la page en place et on recalcule la taille de la carte.
function healViewport() {
  setTimeout(() => {
    if (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0; document.body.scrollTop = 0;
    map.invalidateSize();
  }, 120);
}
document.addEventListener('focusout', healViewport);
// La page elle-même ne défile jamais (seuls ses panneaux défilent). Si un défilement automatique l'a décalée,
// par exemple en amenant un élément à l'écran, on la remet en place : sinon une bande vide apparaît en bas.
let fixing = 0;
window.addEventListener('scroll', () => {
  const se = document.scrollingElement || document.documentElement;
  if (!se.scrollTop && !document.body.scrollTop) return;
  if (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
  clearTimeout(fixing);
  fixing = setTimeout(() => { se.scrollTop = 0; document.body.scrollTop = 0; window.scrollTo(0, 0); map.invalidateSize(); }, 150);
}, { passive: true });
if (window.visualViewport) window.visualViewport.addEventListener('resize', healViewport);
window.addEventListener('orientationchange', healViewport);
