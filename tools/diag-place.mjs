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
// Où le réseau du lieu se coupe-t-il du grand réseau ? Paire de sommets la plus proche entre les deux composantes.
if (snap) {
  const cl = g.comp[snap.v];
  const bigC = g.compSize.indexOf(Math.max(...g.compSize));
  if (cl !== bigC) {
    let best = null;
    const A = [], B = [];
    for (let v = 0; v < g.n; v++) { if (g.comp[v] === cl) A.push(v); else if (g.comp[v] === bigC) B.push(v); }
    const d = (a, b) => Math.hypot((g.lat[a] - g.lat[b]) * 111320, (g.lon[a] - g.lon[b]) * 76000);
    for (let i = 0; i < A.length; i += 2) for (let j = 0; j < B.length; j += 2) { const x = d(A[i], B[j]); if (!best || x < best.x) best = { x, a: A[i], b: B[j] }; }
    const mid = [(g.lat[best.a] + g.lat[best.b]) / 2, (g.lon[best.a] + g.lon[best.b]) / 2];
    console.log('coupure la plus courte', Math.round(best.x), 'm vers', mid.map((x) => x.toFixed(5)).join(','));
    const near = ways.filter((w) => w.geometry && w.geometry.some((p) => Math.hypot((p.lat - mid[0]) * 111320, (p.lon - mid[1]) * 76000) < 250));
    for (const w of near.slice(0, 15)) console.log('   chemin', w.id, JSON.stringify(w.tags));
    // Tous les chemins de la zone, sans filtre, pour voir ce que la requête écarte.
    const all = await overpass(`[out:json][timeout:60];way["highway"](around:900,${mid[0].toFixed(5)},${mid[1].toFixed(5)});out tags qt;`);
    const seen = {};
    for (const w of all) { const t = w.tags; const k = `${t.highway} access=${t.access || ''} foot=${t.foot || ''} motor=${t.motor_vehicle || ''} sac=${t.sac_scale || ''} vis=${t.trail_visibility || ''} name=${t.name || ''}`; seen[k] = (seen[k] || 0) + 1; }
    console.log('zone de coupure, chemins sans filtre :'); for (const k in seen) console.log('   ', seen[k], 'x', k);
  }
}
