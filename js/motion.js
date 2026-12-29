// Gestes et animations d'interface partagés : maintenir pour confirmer, bouton qui devient une barre,
// pastille qui glisse sous les onglets segmentés.
import { haptic } from './haptic.js';
import { toast } from './util.js';

const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHECK = '<svg class="okc" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

// Échange de contenu (texte, icône) en fondu avec un léger flou et un changement d'échelle, plutôt qu'un saut sec.
export function swapContent(el, html) {
  if (!el) return;
  if (calm()) { el.innerHTML = html; return; }
  let sc = el.querySelector(':scope > .sc');
  if (!sc) { el.innerHTML = `<span class="sc">${el.innerHTML}</span>`; sc = el.firstChild; }
  sc.classList.remove('in');
  sc.classList.add('out');
  setTimeout(() => { el.innerHTML = `<span class="sc in">${html}</span>`; }, 110);
}

// Le même objet s'agrandit : l'élément touché se transforme en celui qui le remplace (transition de vue du navigateur).
export function morph(fromEl, update, findTo) {
  if (!fromEl || !document.startViewTransition || calm()) { update(); return; }
  fromEl.style.viewTransitionName = 'vt-morph';
  const t = document.startViewTransition(() => {
    fromEl.style.viewTransitionName = '';
    document.documentElement.classList.add('vt-on'); // la fiche ne glisse pas en plus : la photo fait le chemin
    update();
    document.querySelectorAll('.sheet.enter, .page.slide-l, .page.slide-r').forEach((e) => e.classList.remove('enter', 'slide-l', 'slide-r'));
    const to = findTo && findTo();
    if (to) to.style.viewTransitionName = 'vt-morph';
  });
  t.finished.catch(() => {}).finally(() => { document.documentElement.classList.remove('vt-on'); document.querySelectorAll('.sign, .sheet *').forEach((e) => { if (e.style.viewTransitionName) e.style.viewTransitionName = ''; }); });
}

// Photos : la première fois qu'une photo apparaît dans la session, un voile se retire de bas en haut une fois l'image chargée.
const seenPhotos = new Set();
const PHOTO_SEL = '.hero, .pcard .th, .tile .ph, .place-head .photo';
function veil(el) {
  const m = /url\(["']?([^"')]+)/.exec(el.style.backgroundImage || '');
  if (!m || seenPhotos.has(m[1]) || el.querySelector(':scope > .veil')) return;
  seenPhotos.add(m[1]);
  const v = document.createElement('i');
  v.className = 'veil';
  v.setAttribute('aria-hidden', 'true');
  el.classList.add('veil-host');
  el.appendChild(v);
  let done = false;
  const go = () => { if (done) return; done = true; v.classList.add('off'); setTimeout(() => v.remove(), 900); };
  const img = new Image();
  img.onload = go;
  img.onerror = () => v.remove();
  img.src = m[1];
  if (img.complete) go();
  setTimeout(go, 4000);
}
export function initPhotoReveal() {
  if (calm() || !window.MutationObserver) return;
  const scan = (n) => { if (n.nodeType !== 1) return; if (n.matches(PHOTO_SEL)) veil(n); n.querySelectorAll(PHOTO_SEL).forEach(veil); };
  const obs = new MutationObserver((list) => { for (const r of list) r.addedNodes.forEach(scan); });
  ['page', 'sheet'].forEach((id) => { const el = document.getElementById(id); if (el) { obs.observe(el, { childList: true, subtree: true }); scan(el); } });
}

// Typographie française : espace insécable avant « : ; ! ? » et à l'intérieur des guillemets,
// pour qu'aucun signe ne se retrouve seul en début de ligne. Appliquée au texte affiché, au fil des rendus.
const SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|CODE|PRE)$/;
function frSpaces(root) {
  const fix = (t) => { const v = t.nodeValue; if (/ [:;!?»]|« /.test(v)) t.nodeValue = v.replace(/ ([:;!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); };
  if (root.nodeType === 3) { if (!root.parentElement || !SKIP.test(root.parentElement.tagName)) fix(root); return; }
  if (root.nodeType !== 1 || SKIP.test(root.tagName)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement && SKIP.test(n.parentElement.tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  for (let n = w.nextNode(); n; n = w.nextNode()) fix(n);
}
export function initFrenchSpacing() {
  if (!window.MutationObserver) return;
  const obs = new MutationObserver((ls) => { for (const r of ls) r.addedNodes.forEach(frSpaces); });
  ['page', 'sheet', 'modal', 'hud', 'results', 'toast', 'status'].forEach((id) => { const el = document.getElementById(id); if (el) { obs.observe(el, { childList: true, subtree: true }); frSpaces(el); } });
}

// Photos des listes : chargées quand elles approchent de l'écran (attribut data-bg), pas toutes d'un coup.
export function initLazyPhotos() {
  const load = (el) => {
    const u = el.dataset.bg; if (!u) return;
    el.style.backgroundImage = `url('${u.replace(/'/g, '%27')}')`;
    el.removeAttribute('data-bg');
    if (!calm()) veil(el);
  };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); load(e.target); } }, { rootMargin: '500px 400px' }) : null;
  const scan = (n) => {
    if (n.nodeType !== 1) return;
    const list = n.matches('[data-bg]') ? [n] : [];
    n.querySelectorAll('[data-bg]').forEach((x) => list.push(x));
    list.forEach((x) => (io ? io.observe(x) : load(x)));
  };
  const obs = new MutationObserver((ls) => { for (const r of ls) r.addedNodes.forEach(scan); });
  ['page', 'sheet', 'results', 'modal'].forEach((id) => { const el = document.getElementById(id); if (el) { obs.observe(el, { childList: true, subtree: true }); scan(el); } });
}

// Maintenir pour confirmer : pour les actions qu'on ne peut pas défaire. Un appui bref ne fait rien
// (utile téléphone en poche ou avec des gants) et rappelle le geste.
export function holdToConfirm(btn, onDone, { ms = 900, hint } = {}) {
  if (!btn) return;
  btn.classList.add('hold');
  btn.style.setProperty('--hold', ms + 'ms');
  const tip = hint || `Maintiens « ${btn.textContent.trim()} » pour confirmer.`;
  let t = null, t0 = 0, x0 = 0, y0 = 0;
  const start = (x, y) => {
    if (t || btn.disabled) return;
    t0 = Date.now(); x0 = x; y0 = y;
    btn.classList.remove('held');
    btn.classList.add('holding');
    t = setTimeout(() => {
      t = null;
      btn.classList.remove('holding');
      btn.classList.add('held');
      haptic();
      if (navigator.vibrate) navigator.vibrate(15);
      onDone();
    }, ms);
  };
  const cancel = (quick) => {
    if (!t) return;
    clearTimeout(t); t = null;
    btn.classList.remove('holding');
    if (quick && Date.now() - t0 < 320) toast(tip);
  };
  btn.addEventListener('pointerdown', (e) => { if (e.button > 0) return; start(e.clientX, e.clientY); });
  btn.addEventListener('pointermove', (e) => { if (t && Math.hypot(e.clientX - x0, e.clientY - y0) > 14) cancel(false); });
  btn.addEventListener('pointerup', () => cancel(true));
  btn.addEventListener('pointercancel', () => cancel(false));
  btn.addEventListener('pointerleave', () => cancel(false));
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  btn.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); start(0, 0); } });
  btn.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') cancel(true); });
  btn.setAttribute('aria-description', 'Maintenir appuyé pour confirmer');
}

// Bouton qui devient une barre : pendant l'attente il se resserre en jauge, puis reprend sa forme
// avec le résultat. thick : la jauge garde la taille du bouton et affiche le décompte (longs téléchargements).
// work(progress) reçoit progress(part de 0 à 1, texte) ; sans appel, la jauge avance seule vers 90 %.
export async function barButton(btn, work, { done, fail = 'Échec', keep = false, thick = false, min = 650 } = {}) {
  if (!btn || btn.classList.contains('busy')) return undefined;
  const html = btn.innerHTML;
  let p = 0, real = false;
  const set = (v) => { p = Math.max(p, Math.min(1, v)); btn.style.setProperty('--p', p.toFixed(3)); };
  btn.classList.add('morph');
  btn.classList.toggle('thick', thick);
  btn.classList.remove('ok', 'ko');
  btn.style.setProperty('--p', 0);
  void btn.offsetWidth;
  btn.classList.add('busy');
  btn.setAttribute('aria-busy', 'true');
  const creep = setInterval(() => { if (!real) set(p + (0.9 - p) * 0.06); }, 120);
  const progress = (v, label) => { real = true; set(v); if (thick && label != null) btn.textContent = label; };
  const t0 = Date.now();
  let res, err = null;
  try { res = await work(progress); } catch (e) { err = e; }
  const left = min - (Date.now() - t0);
  if (left > 0 && !calm()) await sleep(left);
  clearInterval(creep);
  set(1);
  if (!calm()) await sleep(280);
  btn.classList.remove('busy');
  btn.removeAttribute('aria-busy');
  btn.classList.add(err ? 'ko' : 'ok');
  const out = err ? fail : done;
  const final = typeof out === 'function' ? out(err || res) : (out == null ? html : out);
  // Réussite : une coche se dessine à la place de l'icône, le temps que le vert s'affiche.
  const label = final.replace(/<svg[\s\S]*?<\/svg>/g, '').trim();
  btn.innerHTML = `<span class="sc in">${err ? '' : CHECK}${label}</span>`;
  setTimeout(() => {
    btn.classList.remove('ok', 'ko');
    swapContent(btn, keep && !err ? final : html);
  }, 2200);
  if (err) throw err;
  return res;
}

// Onglets segmentés : une pastille glisse sous le choix actif. from : index affiché avant un nouveau rendu.
export function slideSeg(seg, from) {
  if (!seg) return;
  const btns = [...seg.querySelectorAll('button')];
  const to = Math.max(0, btns.findIndex((b) => b.classList.contains('on')));
  seg.classList.add('sl');
  seg.style.setProperty('--n', btns.length);
  let th = seg.querySelector('.thumb');
  if (!th) { th = document.createElement('span'); th.className = 'thumb'; th.setAttribute('aria-hidden', 'true'); seg.prepend(th); }
  if (from != null && from >= 0 && from !== to && !calm()) { seg.style.setProperty('--i', from); void th.offsetWidth; }
  seg.style.setProperty('--i', to);
}

// La page des réglages se replie dans la roue : copie figée de la page, qui se referme au-dessus du nouvel onglet.
export function foldIntoGear(pageEl) {
  if (!pageEl || pageEl.hidden || calm()) return;
  const c = pageEl.cloneNode(true);
  c.removeAttribute('id');
  c.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
  c.classList.remove('from-gear', 'slide-l', 'slide-r');
  c.classList.add('to-gear');
  c.setAttribute('aria-hidden', 'true');
  document.body.appendChild(c);
  c.scrollTop = pageEl.scrollTop;
  const bye = () => c.remove();
  c.addEventListener('animationend', bye);
  setTimeout(bye, 900);
}
