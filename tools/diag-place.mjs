// Diagnostic d'un lieu sans boucle : réseau de sentiers, départs trouvés, raisons d'exclusion. FILE=nom du lieu
globalThis.location = new URL('http://localhost/');
const { SITES } = await import('../data/sites.js');
const { overpass, qGraph } = await import('../js/overpass.js');
const { buildGraph, nearestVertex, shortest, startPoints, wayExcluded } = await import('../js/router.js');
const { CONFIG } = await import('../js/config.js');
const name = process.env.FILE || 'Oeschinensee';
const place = SITES.find((s) => s.name === name);
const els = await overpass(qGraph(place.lat, place.lon, CONFIG.graphRadius));
const ways = els.filter((e) => e.type === 'way');
console.log(name, place.lat, place.lon, 'éléments', els.length, 'chemins', ways.length);
const reasons = {};
for (const w of ways) {
  const t = w.tags || {};
  if (!wayExcluded(t, false)) continue;
  const k = ['access=' + (t.access || ''), 'foot=' + (t.foot || ''), 'sac=' + (t.sac_scale || ''), 'vis=' + (t.trail_visibility || ''), 'informal=' + (t.informal || '')].join(' ');
  reasons[k] = (reasons[k] || 0) + 1;
}
console.log('exclus :', JSON.stringify(reasons));
const g = buildGraph(els);
const sizes = [...g.compSize].sort((a, b) => b - a).slice(0, 6);
console.log('sommets', g.n, 'composantes (plus grandes)', sizes.join(','));
const big = Math.min(200, Math.max(...g.compSize, 0));
const snap = nearestVertex(g, place.lat, place.lon, 800, big) || nearestVertex(g, place.lat, place.lon, 800);
console.log('accroche au lieu', snap ? `v${snap.v} à ${Math.round(snap.d || 0)} m, composante de ${g.compSize[g.comp[snap.v]]} sommets` : 'aucune');
if (snap) {
  const fromP = shortest(g, snap.v);
  const st = startPoints(g);
  console.log('départs repérés', st.length, 'reliés', st.filter((s) => fromP.cost[s.v] < Infinity).length);
  for (const s of st.slice(0, 15)) console.log('  ', s.kind, s.name || '', s.lat.toFixed(4), s.lon.toFixed(4), fromP.cost[s.v] < Infinity ? Math.round(fromP.meters[s.v]) + ' m' : 'non relié', 'comp', g.compSize[g.comp[s.v]]);
}
