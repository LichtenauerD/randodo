// Bandeau des lieux en bas de la carte, façon AllTrails : on fait défiler les cartes, la bulle du lieu s'allume
// sur la carte, un toucher ouvre sa fiche. Ce sont les lieux déjà affichés : rien n'est téléchargé en plus.
import { TYPES } from './config.js';
import { thumbOf } from './places.js';
import { store, bus } from './state.js';
import { glyph, highlight, mapState } from './map.js';
import { openPlace, sheetOpen } from './sheet.js';
import { esc } from './util.js';
import { morph } from './motion.js';

let box, strip, items = [], raf = 0;

export function initNearby() {
  box = document.createElement('section');
  box.id = 'nearby';
  box.className = 'nearby';
  box.setAttribute('aria-label', 'Lieux visibles sur la carte');
  box.innerHTML = '<div class="nb-strip"></div>';
  document.body.appendChild(box);
  strip = box.firstChild;
  bus.on('mapdrawn', render);
  bus.on('sheet', sync);
  bus.on('wish', () => render(items));
  bus.on('log', () => render(items));
  strip.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(pickCentered); }, { passive: true });
  strip.addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]');
    const p = b && items.find((x) => x.id === b.dataset.id);
    if (p) morph(b.querySelector('.nb-ph'), () => openPlace(p), () => document.querySelector('#sheet .place-head.has-hero .photo'));
  });
  // La carte a déjà pu se dessiner avant ce module : on part de ce qu'elle affiche.
  render(mapState.near);
}

function card(p) {
  const t = TYPES[p.type] || TYPES.lieu;
  const img = thumbOf(p);
  const sub = [t.one, p.ele ? p.ele + ' m' : '', p.massif || ''].filter(Boolean).join(', ');
  const done = store.isDone(p), wish = store.isWished(p);
  const flag = done ? '<em class="nb-flag ok">Faite</em>' : wish ? '<em class="nb-flag wish">Envie</em>' : '';
  return `<button type="button" class="nb-card" data-id="${esc(p.id)}"><span class="nb-ph"${img ? ` style="background-image:url('${String(img).replace(/'/g, '%27')}')"` : ` style="color:${t.color}"`}>${img ? '' : glyph(p.type)}</span>`
    + `<span class="nb-tx"><b>${esc(p.name)}</b><span>${esc(sub)}</span>${flag}${p.desc ? `<span class="nb-ds">${esc(p.desc)}</span>` : ''}</span></button>`;
}

function render(list) {
  if (!box) return;
  const keep = items.length ? currentId() : null;
  items = (list || []).slice();
  strip.innerHTML = items.map(card).join('');
  if (keep) { const el = strip.querySelector(`[data-id="${CSS.escape(keep)}"]`); if (el) strip.scrollLeft = el.offsetLeft - 16; }
  sync();
}

function currentId() {
  const cards = [...strip.children];
  if (!cards.length) return null;
  const x = strip.scrollLeft + 16;
  let best = cards[0], d = Infinity;
  for (const c of cards) { const k = Math.abs(c.offsetLeft - x); if (k < d) { d = k; best = c; } }
  return best.dataset.id;
}

function pickCentered() { if (box.classList.contains('on') && strip.scrollLeft > 4) highlight(currentId()); else highlight(null); }

function sync() {
  const on = items.length > 0 && !sheetOpen();
  box.classList.toggle('on', on);
  document.body.classList.toggle('has-nearby', on);
  if (!on) highlight(null);
}
