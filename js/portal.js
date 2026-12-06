/* TAWQ rescue team portal */
{
const T = window.TAWQ, $ = (id) => document.getElementById(id), esc = T.esc;
const EL_AGENT = 'agent_9601m93pzfx4ed4sgrchv1c2ysyp';
const P = { page: 'ops', sel: null, filter: 'all', list: [], map: null, ready: false, picking: false, prob: true, view: '3d', feedDrone: null, brief: null, markers: new Map(), probCache: new Map() };
const IC = {
  mob: '<path d="M4 18c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 4-1.5"/><circle cx="12" cy="7" r="3"/><path d="M12 10v4"/>',
  swimmer: '<path d="M3 17c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/><circle cx="16" cy="7" r="2.5"/><path d="M5 13l5-4 3 3"/>',
  diver: '<circle cx="12" cy="12" r="5"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>', boat: '<path d="M3 15h18l-3 5H6z"/><path d="M12 15V4l6 8h-6"/>',
  jetski: '<path d="M3 16h14l4-4H8z"/><path d="M10 12l2-4h3"/>', other: '<circle cx="12" cy="12" r="8"/><path d="M12 8v5M12 16v.01"/>',
  alert: '<path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17v.01"/>', crit: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16v.01"/>', drone: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><rect x="9" y="9" width="6" height="6" rx="1"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', life: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6"/>',
  wind: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h8"/>', wave: '<path d="M2 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>', temp: '<path d="M10 14V4a2 2 0 1 1 4 0v10a4 4 0 1 1-4 0z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', current: '<path d="M4 12h12M12 6l6 6-6 6"/>'
};
const ico = (k, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k] || IC.other}</svg>`;
const LVC = { critical: '#C8472C', high: '#F8DE3C', medium: '#105EDD', low: '#FEFEFE' };
const evLabel = (r) => (T.EVENTS[r.event] || T.EVENTS.other).label;

/* ---------- routing ---------- */
const PAGES = ['ops', 'fly', 'cases', 'stats', 'fleet', 'voice'];
function route() {
  const h = (location.hash || '#ops').slice(1);
  const isApp = h === 'app';
  $('portal').hidden = isApp; $('app').hidden = !isApp;
  if (isApp) { window.TAWQ_APP && window.TAWQ_APP.show(); return; }
  P.page = PAGES.includes(h) ? h : 'ops';
  PAGES.forEach((p) => { $('pg-' + p).hidden = p !== P.page; });
  document.body.classList.toggle('on-fly', P.page === 'fly');
  document.querySelectorAll('.side nav a').forEach((a) => a.toggleAttribute('aria-current', a.dataset.pg === P.page) || a.removeAttribute('aria-current'));
  document.querySelectorAll('.side nav a').forEach((a) => { if (a.dataset.pg === P.page) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (P.page === 'ops' && P.map) setTimeout(() => P.map.resize(), 30);
  if (window.TAWQ_FLY) { if (P.page === 'fly') window.TAWQ_FLY.show(P.sel); else window.TAWQ_FLY.hide(); }
  renderAll(P.list);
}
window.addEventListener('hashchange', route);

/* ---------- map ---------- */
function initMap() {
  P.map = T.makeMap('map', { theme: 'light', imagery: document.documentElement.dataset.theme === 'dark' ? 'night' : 'natural', terrain: true, pitch: 52, bearing: -12, center: [44.6, 23.4], zoom: 4.7 }); T.portalMap = P.map;
  const m = P.map;
  m.on('tawq:ready', () => {
    P.ready = true;
    T.ensureSource(m, 'prob', T.FC([]));
    m.addLayer({ id: 'prob', type: 'fill-extrusion', source: 'prob', paint: { 'fill-extrusion-color': ['get', 'c'], 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-base': 0, 'fill-extrusion-opacity': 0.6 } });
    T.ensureSource(m, 'area', T.FC([]));
    m.addLayer({ id: 'area-fill', type: 'fill', source: 'area', filter: ['==', ['get', 'k'], 'area'], paint: { 'fill-color': '#F5C542', 'fill-opacity': 0.06 } });
    m.addLayer({ id: 'area-line', type: 'line', source: 'area', filter: ['in', ['get', 'k'], ['literal', ['area', 'preview']]], paint: { 'line-color': '#F5C542', 'line-width': 2, 'line-dasharray': [3, 2] } });
    m.addLayer({ id: 'lkp-area', type: 'line', source: 'area', filter: ['==', ['get', 'k'], 'lkp'], paint: { 'line-color': '#BDE5FF', 'line-width': 1.5, 'line-dasharray': [1, 2] } });
    m.addLayer({ id: 'drift', type: 'line', source: 'area', filter: ['==', ['get', 'k'], 'drift'], paint: { 'line-color': '#ffffff', 'line-width': 2, 'line-dasharray': [1, 1.5] } });
    T.ensureSource(m, 'plan', T.FC([]));
    m.addLayer({ id: 'plan', type: 'line', source: 'plan', paint: { 'line-color': '#BDE5FF', 'line-width': 1, 'line-opacity': 0.35, 'line-dasharray': [2, 3] } });
    T.ensureSource(m, 'cov', T.FC([]));
    m.addLayer({ id: 'cov', type: 'line', source: 'cov', layout: { 'line-cap': 'butt', 'line-join': 'round' }, paint: { 'line-color': '#58C9F3', 'line-opacity': 0.22, 'line-width': ['get', 'w'] } });
    T.ensureSource(m, 'trail', T.FC([]));
    m.addLayer({ id: 'trail', type: 'line', source: 'trail', paint: { 'line-color': '#58C9F3', 'line-width': 1.6, 'line-opacity': 0.9 } });
    T.ensureSource(m, 'cases', T.FC([]));
    m.addLayer({ id: 'cases-halo', type: 'circle', source: 'cases', paint: { 'circle-radius': ['case', ['get', 'sel'], 22, 14], 'circle-color': ['get', 'c'], 'circle-opacity': 0.18, 'circle-pitch-alignment': 'map' } });
    m.addLayer({ id: 'cases-core', type: 'circle', source: 'cases', paint: { 'circle-radius': ['case', ['get', 'sel'], 8, 6], 'circle-color': ['get', 'c'], 'circle-stroke-color': '#0B3075', 'circle-stroke-width': ['case', ['get', 'sel'], 4, 2.5], 'circle-opacity': ['case', ['get', 'act'], 1, 0.45] } });
    m.on('click', 'cases-core', (e) => { const f = e.features && e.features[0]; if (f) select(f.properties.id, true); });
    m.on('mouseenter', 'cases-core', () => (m.getCanvas().style.cursor = 'pointer'));
    m.on('mouseleave', 'cases-core', () => (m.getCanvas().style.cursor = P.picking ? 'crosshair' : ''));
    const pop = new maplibregl.Popup({ closeButton: false, offset: 12 });
    m.on('mousemove', 'cases-core', (e) => { const f = e.features[0]; pop.setLngLat(e.lngLat).setText(f.properties.label).addTo(m); });
    m.on('mouseleave', 'cases-core', () => pop.remove());
    m.on('click', async (e) => {
      if (!P.picking) return;
      const r = P.sel && T.store.get(P.sel); if (!r) return;
      const lat = +e.lngLat.lat.toFixed(5), lon = +e.lngLat.lng.toFixed(5);
      setPicking(false);
      await T.pushUpdate(r, { by: 'team', s: r.status, note: `Last known position set by operator: ${lat.toFixed(4)}, ${lon.toFixed(4)}` }, { lat, lon, locSource: 'operator' });
    });
    drawStatic(); updateSimLayers();
  });
  document.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => {
    P.view = b.dataset.v; document.querySelectorAll('[data-v]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    T.setTerrain(m, P.view === '3d'); m.easeTo({ pitch: P.view === '3d' ? 55 : 0, bearing: P.view === '3d' ? m.getBearing() || -12 : 0, duration: 900 });
  });
  document.querySelectorAll('[data-img]').forEach((b) => b.onclick = () => { document.querySelectorAll('[data-img]').forEach((x) => x.setAttribute('aria-pressed', x === b)); T.setImagery(m, b.dataset.img); });
  $('lyr-prob').onclick = () => { P.prob = !P.prob; $('lyr-prob').setAttribute('aria-pressed', P.prob); if (P.ready) m.setLayoutProperty('prob', 'visibility', P.prob ? 'visible' : 'none'); };
  $('fit-ksa').onclick = () => m.fitBounds(T.KSA_BOUNDS, { padding: 30, pitch: P.view === '3d' ? 45 : 0, duration: 1200 });
  $('pick-lkp').onclick = () => setPicking(!P.picking);
}
function setPicking(on) {
  if (on && !P.sel) { T.toast('Select a case first'); return; }
  P.picking = on; $('pick-lkp').setAttribute('aria-pressed', on); $('pick-lkp').textContent = on ? 'Click the map…' : 'Set LKP';
  P.map.getCanvas().style.cursor = on ? 'crosshair' : '';
}
function drawStatic() {
  if (!P.ready) return;
  const m = P.map;
  T.ensureSource(m, 'cases', T.FC(P.list.filter((r) => r.lat != null && (P.filter === 'all' || r.event === P.filter)).map((r) => ({ type: 'Feature', properties: { id: r.id, c: T.ACTIVE(r) ? LVC[r.level] : '#7FA3BF', sel: r.id === P.sel, act: T.ACTIVE(r), label: `${r.id} · ${evLabel(r)} · ${r.status} · score ${r.score}` }, geometry: { type: 'Point', coordinates: [r.lon, r.lat] } }))));
}

/* ---------- selection ---------- */
function select(id, fromMap) {
  P.sel = id; P.brief = null;
  const r = T.store.get(id);
  renderAll(P.list);
  if (r && r.lat != null && P.map && (!fromMap || P.map.getZoom() < 9)) {
    const z = r.sim ? 12.4 : 11.2;
    P.map.flyTo({ center: [r.lon, r.lat], zoom: z, pitch: P.view === '3d' ? 58 : 0, bearing: P.view === '3d' ? -20 : 0, duration: 1600 });
  }
  if (r && r.sim) { const mdl = T.simModel(r.sim); P.feedDrone = mdl.drones[0].id; }
}

/* ---------- conditions & planner ---------- */
const condOf = (r) => ({ ...T.defaultConditions(r.lat ?? 21.5, r.lon ?? 39), ...(r.cond || {}) });
const planInputs = (r) => {
  const c = condOf(r), o = r.planOpts || {};
  const obj = r.event === 'boat' ? 'boat' : r.event === 'jetski' ? 'jetski' : r.flotation === false ? 'piw' : 'piw_vest';
  const ref = r.sim ? r.sim.launchedAt : Date.now();
  return { lat: r.lat, lon: r.lon, hours: T.clamp((ref - (r.lastSeenAt || r.createdAt)) / 3.6e6 + (o.lead ?? 0.25), 0.1, 48), windKt: c.windKt, windFrom: c.windFrom, curKn: c.curKn, curTo: c.curTo, waterC: c.waterC, visKm: c.visKm, obj: o.obj || obj, alt: o.alt ?? 45, nDrones: o.n ?? 3, droneSpeed: o.v ?? 15, endurance: o.end ?? 40, lkpErrM: r.locRadiusM || (r.locSource === 'estimated' ? 2500 : 600), when: Date.now() };
};
function renderCond(r) {
  const el = $('cond-card');
  const c = r && r.lat != null ? condOf(r) : T.defaultConditions(21.5, 39);
  const lat = r && r.lat != null ? r.lat : 21.5, lon = r && r.lat != null ? r.lon : 39;
  const bf = T.beaufort(c.windKt), sun = T.sunElev(lat, lon, Date.now());
  const light = sun > 6 ? 'Daylight' : sun > -6 ? 'Twilight' : 'Night';
  const flyOk = c.windKt <= 30 && c.visKm >= 0.5;
  if (document.activeElement && el.contains(document.activeElement)) return;
  el.innerHTML = `<div class="card-h"><h2>Sea &amp; flight conditions</h2><span class="sub">${r ? esc(r.locText || r.id) : 'Jeddah'}${r && r.cond ? ' · observed' : ' · typical'}</span></div>
  <div class="cond-grid">
    <div class="cond">${ico('wind', 22)}<div><b>${c.windKt} kt</b><small>Wind from ${T.dirName(c.windFrom)} · BF ${bf}</small></div></div>
    <div class="cond">${ico('current', 22)}<div><b>${c.curKn} kn</b><small>Current to ${T.dirName(c.curTo)}</small></div></div>
    <div class="cond">${ico('temp', 22)}<div><b>${c.waterC} °C</b><small>Water · ${esc(T.survival(c.waterC).split(' (')[0])}</small></div></div>
    <div class="cond">${ico('drone', 22)}<div><b style="color:${flyOk ? '#1E8A55' : '#C8472C'}">${flyOk ? 'Fly' : 'No-fly'}</b><small>Drone limit 30 kt</small></div></div>
  </div>
  <p class="fine">Waves ${T.waveHeight(c.windKt)} m · ${T.BF_NAME[bf]} · ${light}</p>
  ${r && r.lat != null ? `<details class="more" data-more="cond" ${P.more && P.more.cond ? 'open' : ''}><summary>Edit observed conditions</summary><form class="edit-cond" id="cond-form"><label>Wind kt<input name="windKt" type="number" min="0" max="80" value="${c.windKt}"></label><label>From °<input name="windFrom" type="number" min="0" max="359" step="5" value="${c.windFrom}"></label><label>Visibility km<input name="visKm" type="number" min="0" max="30" step="0.5" value="${c.visKm}"></label><label>Current kn<input name="curKn" type="number" min="0" max="5" step="0.1" value="${c.curKn}"></label><label>To °<input name="curTo" type="number" min="0" max="359" step="5" value="${c.curTo}"></label><label>Water °C<input name="waterC" type="number" min="0" max="36" step="0.5" value="${c.waterC}"></label></form><p class="fine">Typical values for the area and month until you enter observed ones; they feed drift, sea state and detection odds.</p></details>` : ''}`;
  el.querySelectorAll('details[data-more]').forEach((d) => d.ontoggle = () => { P.more = P.more || {}; P.more[d.dataset.more] = d.open; });
  const f = $('cond-form');
  if (f) f.onchange = async () => { const fd = Object.fromEntries(new FormData(f)); const cond = {}; for (const k in fd) cond[k] = T.num(fd[k], 0); await T.store.patch(r.id, { cond }); };
}
function renderPlan(r) {
  const el = $('plan-card');
  if (document.activeElement && el.contains(document.activeElement) && ['INPUT', 'SELECT'].includes(document.activeElement.tagName) && document.activeElement.type !== 'range') return;
  if (!r || r.lat == null) { el.innerHTML = '<div class="card-h"><h2>Search planner</h2></div><p class="muted">Select a case with a position to plan a drone search. No position yet? Use “Set LKP” on the map.</p>'; return; }
  const i = planInputs(r), pl = T.plan(i);
  P.preview = r.sim ? null : pl;
  const o = r.planOpts || {};
  const sim = r.sim, mdl = sim && T.simModel(sim);
  el.innerHTML = `<div class="card-h"><h2>Search planner</h2><span class="sub">${sim ? 'mission running · ' + esc(sim.p.baseName) + ' base' : 'IAMSAR-style'}</span></div>
  <form class="plan-in" id="plan-form">
    <label>Object<select name="obj"><option value="piw_vest">Person, life jacket</option><option value="piw">Person, no flotation</option><option value="raft">Life raft</option><option value="jetski">Jet ski</option><option value="boat">Small boat</option></select></label>
    <label>Drones<select name="n">${[1, 2, 3, 4].map((n) => `<option ${n === i.nDrones ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <details class="more wide2" data-more="alt" ${P.more && P.more.alt ? 'open' : ''}><summary>Flight settings</summary><div class="plan-in">
    <label>Altitude ${i.alt} m<input name="alt" type="range" min="25" max="120" step="5" value="${i.alt}"></label>
    <label>Speed ${i.droneSpeed} m/s<input name="v" type="range" min="8" max="22" step="1" value="${i.droneSpeed}"></label></div></details>
  </form>
  <div class="plan-key">
    <div><small>Search area</small><b>${pl.areaKm2.toFixed(1)} km²</b></div>
    <div><small>Search time</small><b>${pl.searchMin.toFixed(0)} min</b></div>
    <div class="hi"><small>Chance of success</small><b>${(pl.POS * 100).toFixed(0)}%</b></div>
    <div><small>Survival time</small><b>${esc(pl.survival)}</b></div>
  </div>
  <details class="more" data-more="tech" ${P.more && P.more.tech ? 'open' : ''}><summary>Technical details</summary>
  <div class="plan-out">
    <div class="wide"><span><small>Datum (most likely position now)</small><b class="mono">${pl.datum[0].toFixed(4)}, ${pl.datum[1].toFixed(4)}</b></span><span class="st-pill confirmed">${(pl.distM / 1000).toFixed(2)} km ${T.dirName(pl.dir)}</span></div>
    <div><small>Drift</small><b>${pl.speedKn.toFixed(2)} kn</b></div><div><small>Leeway</small><b>${pl.leewayKn.toFixed(2)} kn</b></div><div><small>${pl.core ? 'Sortie radius' : 'Search radius'}</small><b>${(pl.R / 1000).toFixed(2)} km</b></div>
    <div><small>Area</small><b>${pl.areaKm2.toFixed(1)} km²</b></div><div><small>Footprint</small><b>${pl.fw.toFixed(0)} m</b></div><div><small>Track spacing</small><b>${pl.S.toFixed(0)} m</b></div>
    <div><small>GSD (4K)</small><b>${(pl.gsd * 100).toFixed(1)} cm/px</b></div><div><small>Head @1280</small><b>${pl.pxModel.toFixed(1)} px</b></div><div><small>P(detect)/pass</small><b>${(pl.pPass * 100).toFixed(0)}%</b></div>
    <div><small>POC</small><b>${(pl.POC * 100).toFixed(0)}%</b></div><div><small>POD</small><b>${(pl.POD * 100).toFixed(0)}%</b></div><div class="hi"><small>POS</small><b>${(pl.POS * 100).toFixed(0)}%</b></div>
    <div><small>Search time</small><b>${pl.searchMin.toFixed(0)} min</b></div><div><small>Endurance</small><b>${pl.endurance.toFixed(0)} min</b></div><div><small>Drones for 30 min</small><b>${pl.dronesFor30}</b></div>
    <div class="wide"><span><small>Expected survival at ${i.waterC} °C</small><b>${esc(pl.survival)}</b></span><span><small>Max altitude for 10 px</small><b>${pl.altMax.toFixed(0)} m</b></span></div>
  </div><p class="fine">Leeway, error and sweep-width figures are planning approximations; the YOLO detection odds use the person's size in pixels at the 1280 model input.</p></details>
  ${pl.grounded ? '<p class="warnline">Wind or visibility is beyond drone limits — dispatch a boat or helicopter.</p>' : pl.core ? `<p class="warnline">Full probable area is ±${(pl.Rfull / 1000).toFixed(1)} km; this sortie searches the most likely core first. ${pl.dronesFor30} drones would cover all of it in 30 min.</p>` : ''}
  <div class="btnrow">${sim ? `<button class="btn" id="sim-pause" type="button">${sim.paused ? 'Resume' : 'Pause'}</button><select id="sim-sp" class="btn" aria-label="Speed">${[1, 10, 30, 60].map((s) => `<option value="${s}" ${sim.speed === s ? 'selected' : ''}>${s}×</option>`).join('')}</select><button class="btn" id="sim-rtb2" type="button">Return to base</button><button class="btn" id="sim-new" type="button">Re-plan &amp; relaunch</button><a class="btn primary" href="#fly">View in 3D</a>` : `<button class="btn warn" id="launch" type="button" ${pl.grounded || !T.ACTIVE(r) ? 'disabled' : ''}>Launch drone search</button>`}</div>`;
  el.querySelectorAll('details[data-more]').forEach((d) => d.ontoggle = () => { P.more = P.more || {}; P.more[d.dataset.more] = d.open; });
  const f = $('plan-form');
  f.obj.value = i.obj;
  f.onchange = async () => { const fd = Object.fromEntries(new FormData(f)); await T.store.patch(r.id, { planOpts: { ...o, obj: fd.obj, n: +fd.n, alt: +fd.alt, v: +fd.v } }); };
  f.oninput = (e) => { if (e.target.type === 'range') e.target.parentElement.firstChild.textContent = (e.target.name === 'alt' ? 'Altitude ' + e.target.value + ' m' : 'Speed ' + e.target.value + ' m/s'); };
  if ($('launch')) $('launch').onclick = () => launch(r, pl, i);
  if ($('sim-new')) $('sim-new').onclick = () => launch(r, T.plan({ ...i, hours: T.clamp((Date.now() - (r.lastSeenAt || r.createdAt)) / 3.6e6 + 0.25, 0.1, 48) }), i, true);
  if ($('sim-pause')) $('sim-pause').onclick = () => simCtl(r, sim.paused ? 'resume' : 'pause');
  if ($('sim-sp')) $('sim-sp').onchange = (e) => simCtl(r, 'speed', +e.target.value);
  if ($('sim-rtb2')) $('sim-rtb2').onclick = () => simCtl(r, 'rtb');
}
function busyDrones(exceptId) { const s = new Set(); P.list.forEach((x) => { if (x.sim && T.ACTIVE(x) && x.id !== exceptId) { const m = T.simModel(x.sim); if (T.simClock(x.sim) < m.end) x.sim.p.droneIds.forEach((d) => s.add(d)); } }); return s; }
async function launch(r, pl, i, relaunch) {
  const busy = busyDrones(r.id);
  const ids = T.FLEET.filter((d) => !busy.has(d.id)).map((d) => ({ ...d, dist: T.distM([r.lat, r.lon], [d.lat, d.lon]) })).sort((a, b) => a.dist - b.dist).slice(0, i.nDrones).map((d) => d.id);
  if (!ids.length) { T.toast('No free drones'); return; }
  const p = T.simLaunchParams(r, pl, { droneSpeed: i.droneSpeed, obj: i.obj, alt: i.alt, droneIds: ids, windKt: i.windKt });
  const nb = T.FLEET.find((d) => d.id === ids[0]); p.base = [nb.lat, nb.lon]; p.baseName = nb.base;
  const now = Date.now();
  const sim = { v: 1, seed: Math.floor(Math.random() * 2 ** 31), p, launchedAt: now, anchorReal: now, anchorSim: 0, speed: 10, paused: false, acks: [] };
  const extra = { sim, status: 'searching', drone: ids[0], search: { datum: pl.datum, radiusM: Math.round(pl.R), at: now } };
  const notes = relaunch ? [{ by: 'system', s: 'searching', note: `Search re-planned and relaunched: ${ids.join(', ')}` }] : [{ by: 'system', s: 'dispatched', note: `Drones ${ids.join(', ')} launched from ${nb.base}` }, { by: 'system', s: 'searching', note: `Image search running (YOLO26s) · area ${pl.areaKm2.toFixed(1)} km² · POS ${(pl.POS * 100).toFixed(0)}%` }];
  const updates = [...(r.updates || []), ...notes.map((n, k) => ({ t: now + k, ...n }))].slice(-60);
  await T.store.patch(r.id, { ...extra, updates });
  P.feedDrone = ids[0];
  T.toast(`${ids.length} drone${ids.length > 1 ? 's' : ''} launched from ${nb.base}`, 'info');
}
async function simCtl(r, op, val) {
  const s = { ...r.sim }, now = Date.now(), t = T.simClock(r.sim);
  if (op === 'pause') { s.anchorSim = t; s.anchorReal = now; s.paused = true; }
  if (op === 'resume') { s.anchorSim = t; s.anchorReal = now; s.paused = false; }
  if (op === 'speed') { s.anchorSim = t; s.anchorReal = now; s.speed = val; }
  if (op === 'rtb') { s.p = { ...s.p, endurance: Math.max(1, Math.ceil(t / 60)) }; await T.pushUpdate(r, { by: 'system', s: r.status, note: 'All drones ordered back to base' }, { sim: s }); return; }
  await T.store.patch(r.id, { sim: s });
}

/* ---------- panels ---------- */
function renderKpis(list) {
  const act = list.filter(T.ACTIVE), crit = act.filter((r) => r.level === 'critical').length;
  let air = 0; list.forEach((r) => { if (r.sim && T.ACTIVE(r)) { const m = T.simModel(r.sim), t = T.simClock(r.sim); m.drones.forEach((d) => { if (m.posAt(d, t).mode !== 'landed') air++; }); } });
  const times = list.map((r) => { const u = (r.updates || []).find((x) => x.s === 'dispatched'); return u ? (u.t - r.createdAt) / 60000 : null; }).filter((x) => x != null).sort((a, b) => a - b);
  const med = times.length ? times[Math.floor(times.length / 2)] : null;
  const found = list.filter((r) => r.status === 'found' && Date.now() - r.createdAt < 864e5).length;
  const k = [['crit', '#FF6B6B', act.length, 'Active cases', `${crit} critical`], ['alert', '#F5C542', act.filter((r) => r.status === 'new').length, 'Awaiting review', 'confirm to dispatch'], ['drone', '#58C9F3', `${air}/${T.FLEET.length}`, 'Drones airborne', `${T.BASES.length} bases`], ['clock', '#2FA0C6', med == null ? '–' : Math.round(med) + 'm', 'Report → launch', 'median'], ['life', '#5fe0b5', found, 'Found today', 'last 24 h']];
  const SH = { crit: 'dia', alert: 'tri', drone: 'dot', clock: 'sq', life: 'sq' };
  $('kpis').innerHTML = k.slice(0, 4).map(([i, c, v, l, n]) => `<div class="kpi edge ruler"><div class="kh">${l}<i class="shp ${SH[i] || 'sq'}" aria-hidden="true"></i></div><b>${v}</b><small>${n}</small></div>`).join('');
  const nn = act.filter((r) => r.status === 'new').length;
  $('nav-new').hidden = !nn; $('nav-new').textContent = nn; $('bell-n').hidden = !nn;
}
/* page head line (date, time, sea state at the selected case) and the critical banner */
function renderDeck(list, r) {
  const c = r && r.lat != null ? condOf(r) : T.defaultConditions(21.5, 39), d = new Date(), f = (o) => d.toLocaleString('en-GB', { timeZone: 'Asia/Riyadh', ...o });
  const where = r && r.lat != null ? (r.locText || r.id) : 'Jeddah';
  $('deck-line').textContent = `${f({ weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })} · ${f({ hour: '2-digit', minute: '2-digit', hour12: false })} AST · ${where}: sea state ${T.beaufort(c.windKt)}, wind ${T.dirName(c.windFrom)} ${c.windKt} kn`;
  const b = $('crit-banner'), crit = list.filter((x) => T.ACTIVE(x) && x.level === 'critical' && !x.sim).sort((a, z) => z.score - a.score)[0];
  if (!crit) { b.hidden = false; b.className = 'crit-banner calm'; b.innerHTML = '<i aria-hidden="true"></i><p>Every critical case has drones searching or a unit on the way.</p>'; return; }
  b.hidden = false; b.className = 'crit-banner';
  b.innerHTML = `<i aria-hidden="true"></i><p>CRITICAL · ${esc((T.EVENTS[crit.event] || T.EVENTS.other).label)} — ${esc(crit.id)}, ${esc(crit.locText || 'position unknown')}, ${crit.people} ${crit.people > 1 ? 'people' : 'person'}${crit.flotation === false ? ', no life jacket' : ''} · no drones searching yet</p><button type="button" class="btn" data-open="${esc(crit.id)}">Open case</button>`;
}
function renderChips(list) {
  const counts = {}; list.filter(T.ACTIVE).forEach((r) => (counts[r.event] = (counts[r.event] || 0) + 1));
  $('chips').innerHTML = [['all', 'All', list.filter(T.ACTIVE).length], ...Object.entries(T.EVENTS).map(([k, e]) => [k, e.label, counts[k] || 0]).filter(([k, , n]) => n > 0 || P.filter === k)].map(([k, l, n]) => `<button class="chip" type="button" data-k="${k}" aria-pressed="${P.filter === k}">${k === 'all' ? '' : ico(k, 15)}${esc(l)} <span class="n">${n}</span></button>`).join('');
}
function renderQueue(list) {
  const q = list.filter(T.ACTIVE).filter((r) => P.filter === 'all' || r.event === P.filter).sort((a, b) => b.score - a.score);
  $('q-count').textContent = q.length + ' active';
  $('queue').innerHTML = q.length ? q.map((r) => `<button type="button" class="qitem${r.id === P.sel ? ' sel' : ''}" data-id="${esc(r.id)}"><span class="score ${r.level}">${r.score}</span><span><span class="qtop"><span class="mono">${esc(r.id)}</span><span>${r.status === 'new' ? '<span class="new-tag">NEW</span> · ' : esc(r.status) + ' · '}${T.ago(r.createdAt)}</span></span><span class="qsum">${esc(evLabel(r))} — ${esc(r.summary || r.text)}</span><span class="qtop"><span>${esc((r.lang || '').toUpperCase())} · ${esc(r.channel || '')}</span><span>${r.lat == null ? 'no position' : esc(r.locText || '')}</span></span></span></button>`).join('') : '<p class="muted">No active cases in this category.</p>';
}
function missionStats(r) {
  const m = T.simModel(r.sim), t = T.simClock(r.sim);
  let flown = 0, total = 0;
  m.drones.forEach((d) => d.seg.forEach((s) => { if (s.mode !== 'search') return; const segT = Math.min(s.t1, d.total); total += s.len; if (t > s.t0) flown += s.len * T.clamp((Math.min(t, segT) - s.t0) / (s.t1 - s.t0), 0, 1); }));
  const pc = probCells(r, m, t);
  return { cov: total ? flown / total : 0, pos: pc.pos, t, m, end: t >= m.end };
}
function renderMissions(list) {
  const ms = list.filter((r) => r.sim && (T.ACTIVE(r) || Date.now() - (r.sim.launchedAt || 0) < 36e5));
  $('missions').innerHTML = ms.length ? ms.map((r) => { const s = missionStats(r); return `<button type="button" class="mission${r.id === P.sel ? ' sel' : ''}" data-id="${esc(r.id)}"><div class="mh"><b>${esc(r.locText || r.id)}</b><span class="st-pill ${r.status}">${s.end && T.ACTIVE(r) ? 'complete' : esc(r.status)}</span></div><div class="mrow"><span class="mono">${esc(r.id)}</span><span>${r.sim.p.droneIds.length} drones · T+${T.fmtDur(s.t)}</span></div><div class="mrow"><span>Area covered</span><b>${Math.round(s.cov * 100)}%</b></div><div class="bar"><i style="width:${Math.round(s.cov * 100)}%"></i></div><div class="mrow"><span>Probability of success</span><b>${Math.round(s.pos * 100)}%</b></div><div class="bar y"><i style="width:${Math.round(s.pos * 100)}%"></i></div></button>`; }).join('') : '<p class="muted">No drone missions yet. Select a case and press “Launch drone search”.</p>';
}
const NEXT = { new: ['confirmed', 'Confirm report'], confirmed: null, dispatched: null, searching: ['found', 'Mark person found'] };
function renderCase(r) {
  const el = $('case-card');
  if (document.activeElement && el.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
  if (!r) { el.innerHTML = '<div class="card-h"><h2>Selected case</h2></div><p class="muted">Pick a case on the map or in the queue.</p>'; return; }
  const order = ['new', 'confirmed', 'dispatched', 'searching', 'found'], cur = order.indexOf(r.status);
  const nx = NEXT[r.status];
  el.innerHTML = `<div class="card-h"><h2>Case ${esc(r.id)}</h2><span class="score ${r.level}" style="width:auto;height:auto;padding:2px 10px;margin-inline-start:auto">${r.level} · ${r.score}</span></div>
  <p class="case-text" dir="auto">${esc(r.text || r.summary || '—')}</p>
  ${r.summary && r.text && r.summary !== r.text ? `<p class="muted" style="font-size:13px;margin:-4px 0 10px">EN: ${esc(r.summary)}</p>` : ''}
  <dl class="kv"><dt>Incident</dt><dd>${esc(evLabel(r))}</dd><dt>Missing</dt><dd>${esc(r.target || '—')} · ${r.people} · ${r.flotation === true ? 'life jacket' : r.flotation === false ? 'no flotation' : 'flotation unknown'}${r.vulnerable ? ' · vulnerable' : ''}</dd><dt>Description</dt><dd>${esc(r.description || '—')}</dd><dt>Last seen</dt><dd>${T.ago(r.lastSeenAt || r.createdAt)} ago</dd><dt>Position</dt><dd class="mono">${r.lat == null ? 'not set' : r.lat.toFixed(4) + ', ' + r.lon.toFixed(4)}${r.locRadiusM ? ' ±' + r.locRadiusM + ' m' : ''}</dd><dt>Place</dt><dd>${esc(r.locText || '—')} <span class="muted">(${esc(r.locSource || '')})</span></dd><dt>Reporter</dt><dd>${esc((r.lang || '').toUpperCase())} · ${esc(r.channel || '')} · <span class="mono">${esc(r.contact || '—')}</span></dd></dl>
  <div class="pipeline">${order.map((s, i) => `<span class="${i < cur || (s === r.status && s === 'found') ? 'done' : i === cur ? 'now' : ''}">${s}</span>`).join('')}</div>
  <div class="btnrow">${nx ? `<button class="btn ${nx[0] === 'found' ? 'ok' : 'warn'}" id="c-next" type="button">${nx[1]}</button>` : ''}${T.ACTIVE(r) ? '<button class="btn danger" id="c-close" type="button">Close case</button>' : '<button class="btn" id="c-reopen" type="button">Reopen</button>'}<button class="btn" id="c-brief" type="button">AI brief</button><button class="btn" id="c-lkp" type="button">Set position on map</button></div>
  ${P.brief ? `<div class="brief" dir="auto">${esc(P.brief)}</div>` : ''}
  <div class="chatbox"><div class="chatlog" id="c-chat">${(r.chat || []).map((m) => `<div class="cmsg ${m.by}" dir="auto">${esc(m.text)}<time>${T.fmtTime(m.t)} · ${m.by === 'team' ? 'team' : m.by === 'reporter' ? 'reporter' : 'system'}</time></div>`).join('') || '<p class="muted" style="font-size:12px">Messages with the reporter appear here and in their app.</p>'}</div><form class="chatin" id="c-chatf"><input id="c-msg" placeholder="Message the reporter…" aria-label="Message the reporter" autocomplete="off"><button class="btn primary" type="submit">Send</button></form></div>`;
  const log = $('c-chat'); log.scrollTop = log.scrollHeight;
  if ($('c-next')) $('c-next').onclick = async () => { await T.pushUpdate(r, { by: 'system', s: nx[0], note: nx[0] === 'confirmed' ? 'Report confirmed by operator' : 'Person found' }, { status: nx[0] }); if (nx[0] === 'found') T.pushChat(T.store.get(r.id), 'system', 'The rescue team confirmed the person was found.'); };
  const c = $('c-close') || $('c-reopen');
  c.onclick = async () => { const s = T.ACTIVE(r) ? 'closed' : 'confirmed'; await T.pushUpdate(r, { by: 'system', s, note: s === 'closed' ? 'Case closed' : 'Case reopened' }, { status: s }); };
  $('c-lkp').onclick = () => setPicking(true);
  $('c-brief').onclick = () => aiBrief(r);
  $('c-chatf').onsubmit = async (e) => { e.preventDefault(); const v = $('c-msg').value.trim(); if (!v) return; $('c-msg').value = ''; await T.pushChat(T.store.get(r.id), 'team', v); };
}
async function aiBrief(r) {
  const sample = await T.useCap('sample');
  if (!sample) { T.toast('AI brief is not available in this view'); return; }
  P.brief = 'Thinking…'; renderCase(r);
  const pl = r.lat != null ? T.plan(planInputs(r)) : null;
  const sim = r.sim ? missionStats(r) : null;
  const data = { id: r.id, event: r.event, text: r.text, summary: r.summary, target: r.target, description: r.description, people: r.people, flotation: r.flotation, vulnerable: r.vulnerable, minutes_since_last_seen: Math.round((Date.now() - (r.lastSeenAt || r.createdAt)) / 60000), position_source: r.locSource, reference_objects: r.refs, status: r.status, conditions: r.lat != null ? condOf(r) : null, plan: pl && { drift_km: +(pl.distM / 1000).toFixed(2), drift_dir: T.dirName(pl.dir), radius_km: +(pl.R / 1000).toFixed(2), area_km2: +pl.areaKm2.toFixed(1), sea_state: pl.bfName, light: pl.light, POD: +pl.POD.toFixed(2), POC: +pl.POC.toFixed(2), survival: pl.survival }, mission: sim && { coverage: +sim.cov.toFixed(2), POS: +sim.pos.toFixed(2) } };
  try {
    const out = await sample('You assist a maritime search-and-rescue operator in Saudi Arabia. Write a short operational brief in English: 1) one-line situation, 2) three to five next actions in priority order (search pattern, what the drone detector should look for given colours and reference objects, assets, what to ask the reporter), 3) one risk to watch. Plain text, numbered, under 120 words. Use only the data given.\nCase data: ' + JSON.stringify(data), { modelTier: 'quick', onText: ({ text }) => { P.brief = text; const b = document.querySelector('#case-card .brief'); if (b) b.textContent = text; } });
    P.brief = out.text;
  } catch (e) { P.brief = e && e.code === 'rate_limited' ? 'Too many requests — try again in a minute.' : 'The AI brief could not be produced.'; }
  if (P.sel === r.id) renderCase(T.store.get(r.id));
}
function renderActivity(list) {
  if (!$('activity')) return;
  const items = [];
  list.forEach((r) => (r.updates || []).forEach((u) => items.push({ t: u.t, id: r.id, note: u.note || u.s, by: u.by })));
  items.sort((a, b) => b.t - a.t);
  $('act-n').textContent = items.length + ' events';
  $('activity').innerHTML = items.slice(0, 40).map((x) => `<div class="row"><time>${T.fmtTime(x.t)}</time><span class="tag o">${esc(x.id)}</span><span dir="auto">${esc(x.by === 'reporter' ? 'Reporter: ' : x.by === 'team' ? 'Team: ' : '')}${esc(x.note)}</span></div>`).join('') || '<p class="muted">No activity yet.</p>';
}

/* ---------- probability grid ---------- */
function probCells(r, mdl, simT, pl) {
  const p = mdl ? mdl.p : null;
  const datum = p ? p.datum : pl.datum, R = p ? p.R : pl.R, E = p ? p.E : pl.E, dir = p ? p.dir : pl.dir;
  const ax = (dir * Math.PI) / 180, ux = [Math.sin(ax), Math.cos(ax)], uy = [Math.cos(ax), -Math.sin(ax)];
  const Pt = (a, c) => [a * ux[0] + c * uy[0], a * ux[1] + c * uy[1]];
  const G = 14, cs = (2 * R) / G, sig = E / 1.1774;
  const prior = []; let sum = 0;
  for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) { const a = -R + (i + 0.5) * cs, c = -R + (j + 0.5) * cs; const v = Math.exp(-(a * a + c * c) / (2 * sig * sig)); prior.push(v); sum += v; }
  const poc = p ? p.POC : pl.POC;
  for (let k = 0; k < prior.length; k++) prior[k] = (prior[k] / sum) * poc;
  let cov = new Float32Array(G * G);
  if (mdl) {
    const key = r.id + ':' + mdl.p.seed + ':' + JSON.stringify(mdl.p.droneIds) + mdl.p.endurance;
    let c = P.probCache.get(key);
    if (!c || c.t > simT) { c = { t: 0, cov: new Float32Array(G * G) }; P.probCache.set(key, c); }
    const dt = 3, W = mdl.p.fw * mdl.p.pPass;
    for (let t = c.t; t < simT; t += dt) {
      mdl.drones.forEach((d) => { const ps = mdl.posAt(d, t); if (ps.mode !== 'search') return; const a = ps.xy[0] * ux[0] + ps.xy[1] * ux[1], cc = ps.xy[0] * uy[0] + ps.xy[1] * uy[1]; const i = Math.floor((a + R) / cs), j = Math.floor((cc + R) / cs); if (i >= 0 && i < G && j >= 0 && j < G) c.cov[i * G + j] += (W * mdl.p.v * dt) / (cs * cs); });
      c.t = t + dt;
    }
    cov = c.cov;
  }
  let pos = 0, maxPost = 0;
  const post = prior.map((v, k) => { const pod = 1 - Math.exp(-cov[k]); pos += v * pod; const q = v * (1 - pod); if (q > maxPost) maxPost = q; return q; });
  const maxPrior = Math.max(...prior);
  const ramp = (x) => x > 0.75 ? '#F5C542' : x > 0.5 ? '#9fd07a' : x > 0.3 ? '#58C9F3' : x > 0.12 ? '#2FA0C6' : '#1C4E75';
  const feats = [];
  for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
    const k = i * G + j, a0 = -R + i * cs + cs * 0.06, a1 = -R + (i + 1) * cs - cs * 0.06, c0 = -R + j * cs + cs * 0.06, c1 = -R + (j + 1) * cs - cs * 0.06;
    const ring = [Pt(a0, c0), Pt(a1, c0), Pt(a1, c1), Pt(a0, c1), Pt(a0, c0)].map((xy) => T.fromXY(xy[0], xy[1], datum).reverse());
    const x = post[k] / maxPrior;
    if (x < 0.02) continue;
    feats.push({ type: 'Feature', properties: { h: Math.round(18 + x * 320), c: ramp(x) }, geometry: { type: 'Polygon', coordinates: [ring] } });
  }
  return { feats, pos, Pt, datum, R };
}

/* ---------- live loop ---------- */
let lastGeo = 0, lastPanels = 0;
function tick(force) {
  const now = performance.now();
  if (P.ready && (force || now - lastGeo > 250)) { lastGeo = now; updateSimLayers(); }
  if (force || now - lastPanels > 2000) { lastPanels = now; if (P.page === 'ops') { renderMissions(P.list); renderKpis(P.list); } }
  drawFeeds();
  $('clock').textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  requestAnimationFrame(() => tick(false));
}
function droneSvg(c) { return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l7 19-7-4-7 4z" fill="${c}" stroke="#061826" stroke-width="1.5" stroke-linejoin="round"/></svg>`; }
function updateSimLayers() {
  const m = P.map, sel = P.sel && T.store.get(P.sel);
  const area = [], plan = [], cov = [], trail = [], live = new Set();
  let probFeats = [];
  if (sel && sel.lat != null) {
    if (sel.locRadiusM) area.push({ ...T.geoCircle(sel.lat, sel.lon, sel.locRadiusM), properties: { k: 'lkp' } });
    if (!sel.sim && P.preview) {
      const pc = probCells(sel, null, 0, P.preview);
      const R = P.preview.R, ring = [[-R, -R], [R, -R], [R, R], [-R, R], [-R, -R]].map(([a, c]) => pc.Pt(a, c)).map((xy) => T.fromXY(xy[0], xy[1], P.preview.datum).reverse());
      area.push({ type: 'Feature', properties: { k: 'preview' }, geometry: { type: 'Polygon', coordinates: [ring] } });
      area.push({ type: 'Feature', properties: { k: 'drift' }, geometry: { type: 'LineString', coordinates: [[sel.lon, sel.lat], [P.preview.datum[1], P.preview.datum[0]]] } });
      probFeats = pc.feats;
    }
  }
  P.list.forEach((r) => {
    if (!r.sim || (!T.ACTIVE(r) && r.id !== P.sel)) return;
    const mdl = T.simModel(r.sim), t = T.simClock(r.sim), isSel = r.id === P.sel;
    area.push({ type: 'Feature', properties: { k: 'area' }, geometry: { type: 'Polygon', coordinates: [mdl.areaCorners.map((xy) => mdl.toLL(xy).reverse())] } });
    if (isSel) {
      area.push({ type: 'Feature', properties: { k: 'drift' }, geometry: { type: 'LineString', coordinates: [[r.lon, r.lat], [mdl.p.datum[1], mdl.p.datum[0]]] } });
      probFeats = probCells(r, mdl, t).feats;
    }
    mdl.drones.forEach((d) => {
      if (isSel) plan.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: d.seg.filter((s) => s.mode === 'search').flatMap((s) => [mdl.toLL(s.a).reverse(), mdl.toLL(s.b).reverse()]) } });
      const step = Math.max(3, t / 400), tr = [], runs = []; let run = [];
      for (let x = 0; x <= Math.min(t, d.full); x += step) { const ps = mdl.posAt(d, x); const ll = mdl.toLL(ps.xy).reverse(); tr.push(ll); if (ps.mode === 'search') run.push(ll); else if (run.length) { runs.push(run); run = []; } }
      const ps = mdl.posAt(d, t); tr.push(mdl.toLL(ps.xy).reverse()); if (ps.mode === 'search') run.push(mdl.toLL(ps.xy).reverse()); if (run.length > 1) runs.push(run);
      if (tr.length > 1) trail.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: tr } });
      runs.forEach((rr) => rr.length > 1 && cov.push({ type: 'Feature', properties: { w: 1 }, geometry: { type: 'LineString', coordinates: rr } }));
      /* drone marker */
      const key = 'd:' + d.id; live.add(key);
      let mk = P.markers.get(key);
      if (!mk) { const el = document.createElement('div'); el.className = 'mk-drone'; el.innerHTML = droneSvg('#58C9F3') + '<b></b>'; el.onclick = () => { P.feedDrone = d.id; select(r.id, true); }; mk = new maplibregl.Marker({ element: el }).setLngLat([0, 0]).addTo(m); P.markers.set(key, mk); }
      const ll = mdl.toLL(ps.xy); mk.setLngLat([ll[1], ll[0]]); mk.getElement().querySelector('svg').style.transform = `rotate(${ps.hdg - m.getBearing()}deg)`; mk.getElement().querySelector('b').textContent = d.id + (ps.mode === 'landed' ? ' ✓' : '');
      mk.getElement().querySelector('path').setAttribute('fill', ps.mode === 'search' ? '#58C9F3' : ps.mode === 'landed' ? '#7FA3BF' : '#BDE5FF');
    });
    /* detections */
    mdl.events.forEach((e, k) => {
      if (e.t > t) return;
      if (!isSel && !e.target) return;
      const key = 'e:' + r.id + ':' + k; live.add(key);
      if (P.markers.has(key)) return;
      const el = document.createElement('div'); const strong = e.target && e.conf >= mdl.p.thr;
      el.className = 'mk-det ' + (e.fp ? 'fp' : strong ? 'target' : e.cls === 'swimmer' ? '' : 'obj');
      const s = document.createElement('span'); s.textContent = `${e.cls} ${e.conf.toFixed(2)}`; if (!e.fp && (isSel || strong)) el.appendChild(s);
      const ll = mdl.toLL(e.xy); P.markers.set(key, new maplibregl.Marker({ element: el }).setLngLat([ll[1], ll[0]]).addTo(m));
    });
    if (r.status === 'found' && mdl.firstHit) { const key = 'truth:' + r.id; live.add(key); if (!P.markers.has(key)) { const el = document.createElement('div'); el.className = 'mk-truth'; el.title = 'Person located'; const q = mdl.objAt(mdl.objs[0], Math.min(t, mdl.firstHit.t)); const ll = mdl.toLL(q); P.markers.set(key, new maplibregl.Marker({ element: el }).setLngLat([ll[1], ll[0]]).addTo(m)); } }
  });
  for (const [k, mk] of P.markers) if (!live.has(k)) { mk.remove(); P.markers.delete(k); }
  T.ensureSource(m, 'area', T.FC(area)); T.ensureSource(m, 'plan', T.FC(plan)); T.ensureSource(m, 'trail', T.FC(trail)); T.ensureSource(m, 'prob', T.FC(P.prob ? probFeats : []));
  const sr = sel && sel.sim ? T.simModel(sel.sim).p : P.preview;
  if (sr) m.setPaintProperty('cov', 'line-width', T.mWidth(sr.fw || 80, sel.lat));
  T.ensureSource(m, 'cov', T.FC(cov));
  renderAlert();
}
function renderAlert() {
  const box = $('alert');
  const cand = [];
  P.list.forEach((r) => { if (!r.sim || r.status !== 'searching') return; const mdl = T.simModel(r.sim), t = T.simClock(r.sim); mdl.events.forEach((e, k) => { if (e.t <= t && e.cls === 'swimmer' && !e.fp && e.conf >= mdl.p.thr && !(r.sim.acks || []).includes(k)) cand.push({ r, e, k, mdl }); }); });
  if (!cand.length) { box.hidden = true; box.dataset.k = ''; return; }
  const c = cand[0], key = c.r.id + ':' + c.k;
  if (box.dataset.k === key) return;
  box.dataset.k = key; box.hidden = false;
  const d = Math.round(Math.hypot(c.e.xy[0], c.e.xy[1]));
  box.innerHTML = `${ico('alert', 18)}<span>Swimmer detected · ${c.e.conf.toFixed(2)} · ${esc(c.e.drone)} · ${d} m from datum · ${esc(c.r.id)}</span><button class="btn" type="button" data-a="show">Show</button><button class="btn" type="button" data-a="ok">Confirm &amp; send boat</button><button class="btn" type="button" data-a="no">Reject</button>`;
  box.onclick = async (ev) => {
    const a = ev.target.closest('button'); if (!a) return;
    const r = T.store.get(c.r.id); const ll = c.mdl.toLL(c.e.xy);
    if (a.dataset.a === 'show') { P.feedDrone = c.e.drone; select(r.id, true); P.map.flyTo({ center: [ll[1], ll[0]], zoom: 15, pitch: 60, duration: 1400 }); return; }
    const acks = [...(r.sim.acks || []), c.k];
    if (a.dataset.a === 'ok') {
      await T.pushUpdate(r, { by: 'system', s: 'found', note: `Swimmer confirmed by operator from ${c.e.drone} (${c.e.conf.toFixed(2)}) at ${ll[0].toFixed(5)}, ${ll[1].toFixed(5)} — rescue boat dispatched` }, { status: 'found', sim: { ...r.sim, acks }, foundAt: { lat: ll[0], lon: ll[1], t: Date.now() } });
      await T.pushChat(T.store.get(r.id), 'system', 'Good news: the drone found the person and a rescue boat is on its way.');
    } else { await T.pushUpdate(r, { by: 'team', s: r.status, note: `Detection from ${c.e.drone} (${c.e.conf.toFixed(2)}) rejected by operator` }, { sim: { ...r.sim, acks } }); }
    box.hidden = true; box.dataset.k = '';
  };
}

/* ---------- drone camera feed (simulated) ---------- */
const feedCtx = {};
function feedTarget() {
  const r = P.sel && T.store.get(P.sel);
  const cands = (r && r.sim ? [r] : P.list.filter((x) => x.sim && T.ACTIVE(x)));
  for (const c of cands) { const mdl = T.simModel(c.sim); const d = mdl.drones.find((x) => x.id === P.feedDrone) || mdl.drones[0]; if (d) return { r: c, mdl, d, t: T.simClock(c.sim) }; }
  return null;
}
function drawFeeds() {
  const ft = feedTarget();
  if (P.page === 'ops') drawFeed($('feed-mini'), ft, false);
  if (P.page === 'feed') drawFeed($('feed-big'), ft, true);
}
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function drawFeed(cv, ft, big) {
  if (!cv) return;
  if (!cv || !cv.clientWidth) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const g = cv.getContext('2d'), time = performance.now() / 1000;
  g.textAlign = 'left'; g.direction = 'ltr';
  const bf = ft ? ft.mdl.p.bf : 2;
  const grad = g.createLinearGradient(0, 0, W, H); grad.addColorStop(0, '#0c3a57'); grad.addColorStop(0.55, '#0b3550'); grad.addColorStop(1, '#082b42');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  if (!ft) { g.fillStyle = '#8fb3cf'; g.font = `${14 * dpr}px IBM Plex Sans Arabic, sans-serif`; g.textAlign = 'center'; g.fillText('No drone in the air — launch a search from the planner', W / 2, H / 2); if (!big) $('feed-mini-meta').textContent = 'No drone in the air.'; return; }
  const { mdl, d, t } = ft, ps = mdl.posAt(d, t), p = mdl.p;
  const fw = p.fw * (ps.mode === 'search' ? 1 : 1.6), fh = fw * (H / W), sc = W / fw;
  const h = (ps.hdg * Math.PI) / 180, ch = Math.cos(h), sh = Math.sin(h);
  const toScr = (xy) => { const dx = xy[0] - ps.xy[0], dy = xy[1] - ps.xy[1]; const rx = dx * ch - dy * sh, ry = dx * sh + dy * ch; return [W / 2 + rx * sc, H / 2 - ry * sc]; };
  /* waves in world coordinates, so they slide as the drone moves */
  const step = Math.max(2.5, fw / 26);
  g.lineCap = 'round';
  const x0 = ps.xy[0] - fw, x1 = ps.xy[0] + fw, y0 = ps.xy[1] - fw, y1 = ps.xy[1] + fw;
  for (let wx = Math.floor(x0 / step) * step; wx < x1; wx += step) for (let wy = Math.floor(y0 / step) * step; wy < y1; wy += step) {
    const hh = hash(wx, wy); const [sx, sy] = toScr([wx + hh * step, wy + hash(wy, wx) * step]);
    if (sx < -20 || sy < -20 || sx > W + 20 || sy > H + 20) continue;
    const len = (0.4 + hh) * step * sc * 0.6, ph = Math.sin(time * 1.6 + hh * 6.28);
    g.strokeStyle = `rgba(189,229,255,${0.06 + 0.06 * ph})`; g.lineWidth = Math.max(1, 1.2 * dpr);
    g.beginPath(); g.moveTo(sx - len / 2, sy); g.quadraticCurveTo(sx, sy - len * 0.18, sx + len / 2, sy); g.stroke();
    if (hh < 0.025 * Math.max(0, bf - 2)) { g.fillStyle = `rgba(255,255,255,${0.35 + 0.25 * ph})`; g.beginPath(); g.ellipse(sx, sy, len * 0.25, len * 0.1, 0, 0, Math.PI * 2); g.fill(); }
  }
  const glint = g.createRadialGradient(W * 0.72, H * 0.25, 0, W * 0.72, H * 0.25, W * 0.5); glint.addColorStop(0, 'rgba(189,229,255,0.10)'); glint.addColorStop(1, 'rgba(189,229,255,0)'); g.fillStyle = glint; g.fillRect(0, 0, W, H);
  /* objects */
  const m2p = sc;
  mdl.objs.forEach((ob) => {
    const q = mdl.objAt(ob, t), [sx, sy] = toScr(q);
    if (sx < -60 || sy < -60 || sx > W + 60 || sy > H + 60) return;
    g.save(); g.translate(sx, sy);
    if (ob.cls === 'boat') { g.rotate(((ob.hdg || 0) - ps.hdg) * Math.PI / 180); const L = 9 * m2p, B = 3 * m2p; g.fillStyle = '#f4f1ea'; g.beginPath(); g.moveTo(0, -L / 2); g.lineTo(B / 2, -L / 6); g.lineTo(B / 2, L / 2); g.lineTo(-B / 2, L / 2); g.lineTo(-B / 2, -L / 6); g.closePath(); g.fill(); g.fillStyle = '#b8644a'; g.fillRect(-B / 3, -L / 10, (2 * B) / 3, L / 3); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = dpr; g.beginPath(); g.moveTo(-B / 2, L / 2); g.lineTo(-B, L * 1.1); g.moveTo(B / 2, L / 2); g.lineTo(B, L * 1.1); g.stroke(); }
    else if (ob.cls === 'jetski') { g.rotate(((ob.hdg || 0) - ps.hdg) * Math.PI / 180); const L = 3.2 * m2p, B = 1.2 * m2p; g.fillStyle = '#F5C542'; g.beginPath(); g.ellipse(0, 0, B / 2, L / 2, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#061826'; g.fillRect(-B / 4, -L / 8, B / 2, L / 4); }
    else if (ob.cls === 'buoy') { const r0 = 0.9 * m2p; g.fillStyle = '#e5484d'; g.beginPath(); g.arc(0, 0, r0, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = Math.max(1, r0 * 0.3); g.stroke(); }
    else { const r0 = Math.max(1.5, 0.32 * m2p); for (let k = 1; k <= 3; k++) { g.strokeStyle = `rgba(255,255,255,${0.22 / k})`; g.lineWidth = dpr; g.beginPath(); g.arc(0, 0, r0 * (1.6 + k * 0.9 + ((time * 0.6) % 1)), 0, Math.PI * 2); g.stroke(); } if (ob.vest !== false && (ob.vest || mdl.p.obj === 'piw_vest')) { g.fillStyle = '#ff7a3d'; g.beginPath(); g.arc(0, 0, r0 * 1.7, 0, Math.PI * 2); g.fill(); } g.fillStyle = '#3b2a1e'; g.beginPath(); g.arc(0, 0, r0, 0, Math.PI * 2); g.fill(); }
    g.restore();
  });
  /* detection boxes: shown while the object is in view during the pass where it was detected */
  const box = (xy, sz, col, label, dash) => { const [sx, sy] = toScr(xy); const s = sz * m2p; g.save(); g.strokeStyle = col; g.lineWidth = 2 * dpr; if (dash) g.setLineDash([5 * dpr, 4 * dpr]); g.strokeRect(sx - s / 2, sy - s / 2, s, s); g.setLineDash([]); g.font = `600 ${11 * dpr}px IBM Plex Mono, monospace`; const tw = g.measureText(label).width + 8 * dpr; g.fillStyle = col; g.fillRect(sx - s / 2, sy - s / 2 - 16 * dpr, tw, 16 * dpr); g.fillStyle = '#061826'; g.fillText(label, sx - s / 2 + 4 * dpr, sy - s / 2 - 4 * dpr); g.restore(); };
  mdl.events.forEach((e) => {
    if (e.drone !== d.id || e.t > t || t - e.t > (e.fp ? 2.5 : 25)) return;
    const ob = mdl.objs.find((o) => o.id === e.obj), xy = ob ? mdl.objAt(ob, t) : e.xy;
    const [sx, sy] = toScr(xy); if (sx < 0 || sy < 0 || sx > W || sy > H) return;
    const sz = e.cls === 'boat' ? 11 : e.cls === 'jetski' ? 4.5 : e.cls === 'buoy' ? 3 : 2.6;
    if (e.fp) box(xy, sz, '#8fb3cf', `swimmer ${e.conf.toFixed(2)} · below 0.50`, true);
    else box(xy, sz, e.target && e.cls === 'swimmer' ? '#FF6B6B' : '#58C9F3', `${e.cls} ${e.conf.toFixed(2)}`);
  });
  /* HUD */
  g.strokeStyle = 'rgba(232,245,255,.28)'; g.lineWidth = dpr;
  for (let k = 1; k < 3; k++) { g.beginPath(); g.moveTo((W * k) / 3, 0); g.lineTo((W * k) / 3, H); g.stroke(); g.beginPath(); g.moveTo(0, (H * k) / 3); g.lineTo(W, (H * k) / 3); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2 * dpr; const cr = Math.min(W, H) * 0.07;
  g.beginPath(); g.moveTo(W / 2 - cr, H / 2); g.lineTo(W / 2 + cr, H / 2); g.moveTo(W / 2, H / 2 - cr); g.lineTo(W / 2, H / 2 + cr); g.stroke(); g.beginPath(); g.arc(W / 2, H / 2, 5 * dpr, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
  const bat = Math.max(0, Math.round(100 - (Math.min(t, d.total) / (p.endurance * 60)) * 78));
  const fs = (big ? 13 : 11) * dpr; g.font = `600 ${fs}px IBM Plex Mono, monospace`;
  const pill = (x, y, txt, col) => { const w = g.measureText(txt).width + 14 * dpr; g.fillStyle = 'rgba(6,24,38,.72)'; g.fillRect(x, y, w, fs + 10 * dpr); g.fillStyle = col || '#e8f5ff'; g.fillText(txt, x + 7 * dpr, y + fs + 2 * dpr); return w; };
  let x = 10 * dpr; x += pill(x, 10 * dpr, `● REC T+${T.fmtDur(t)}`, '#FF6B6B') + 6 * dpr; x += pill(x, 10 * dpr, d.id) + 6 * dpr; pill(x, 10 * dpr, ps.mode.toUpperCase(), ps.mode === 'search' ? '#5fe0b5' : '#F5C542');
  const rt = [`ALT ${p.alt} m`, `SPD ${ps.mode === 'landed' ? 0 : (ps.mode === 'search' ? p.v : p.v * 1.25).toFixed(0)} m/s`, `HDG ${Math.round(ps.hdg)}°`, `BAT ${bat}%`];
  rt.forEach((s, k) => { const w = g.measureText(s).width + 14 * dpr; pill(W - w - 10 * dpr, 10 * dpr + k * (fs + 14 * dpr), s, k === 3 && bat < 30 ? '#FF6B6B' : null); });
  const ll = mdl.toLL(ps.xy);
  pill(10 * dpr, H - fs - 20 * dpr, big ? `${ll[0].toFixed(5)} N  ${ll[1].toFixed(5)} E` : `${ll[0].toFixed(4)}, ${ll[1].toFixed(4)}`);
  const mtxt = big ? `${T.CAM.model} @${T.CAM.imgsz} · 4K · GSD ${((p.fw / T.CAM.px) * 100).toFixed(1)} cm/px` : T.CAM.model; const mw = g.measureText(mtxt).width + 14 * dpr; pill(W - mw - 10 * dpr, H - fs - 20 * dpr, mtxt, '#58C9F3');
  if (!big) $('feed-mini-meta').textContent = `${ft.r.id} · ${d.id} · ${ps.mode} · ${esc(ft.r.locText || '')} · simulated camera with simulated detections`;
}

/* ---------- console page ---------- */
function ensureMiniMap() {
  if (P.mini) return;
  P.mini = T.makeMap('c-minimap', { theme: 'dark', nav: false, scale: false, rotate: false, zoom: 12, attrib: false });
  P.mini.on('tawq:ready', () => { T.ensureSource(P.mini, 'tr', T.FC([])); P.mini.addLayer({ id: 'tr', type: 'line', source: 'tr', paint: { 'line-color': '#58C9F3', 'line-width': 2 } }); T.ensureSource(P.mini, 'ar', T.FC([])); P.mini.addLayer({ id: 'ar', type: 'line', source: 'ar', paint: { 'line-color': '#F5C542', 'line-width': 1.5, 'line-dasharray': [3, 2] } }); });
}
function renderConsole() {
  const sims = P.list.filter((r) => r.sim && (T.ACTIVE(r) || r.id === P.sel));
  $('c-rail').innerHTML = '<div class="c-panel"><h3>Drones in mission</h3>' + (sims.length ? sims.map((r) => { const mdl = T.simModel(r.sim), t = T.simClock(r.sim); return `<p class="muted" style="font-size:11px;margin:8px 0 4px">${esc(r.id)} · ${esc(r.locText || '')}</p>` + mdl.drones.map((d) => { const ps = mdl.posAt(d, t); return `<button type="button" class="drone-btn" data-dr="${esc(d.id)}" data-case="${esc(r.id)}" aria-pressed="${P.feedDrone === d.id}"><span><b class="mono">${esc(d.id)}</b><small>${ps.mode} · ${esc(mdl.p.baseName)}</small></span>${ico('drone', 18)}</button>`; }).join(''); }).join('') : '<p class="muted">No drones in the air.</p>') + '</div>';
  const ft = feedTarget();
  if (!ft) { $('c-stats').innerHTML = '<p class="muted">Launch a search from the dashboard planner to see live telemetry.</p>'; $('c-drone').innerHTML = ''; $('c-dets').innerHTML = ''; drawCompass(0); return; }
  const { mdl, d, t, r } = ft, ps = mdl.posAt(d, t), p = mdl.p;
  const flown = Math.min(t, d.full) * p.v;
  const bat = Math.max(0, Math.round(100 - (Math.min(t, d.total) / (p.endurance * 60)) * 78));
  $('c-stats').innerHTML = [['Speed', ps.mode === 'landed' ? '0 km/h' : `${(ps.mode === 'search' ? p.v : p.v * 1.25) * 3.6 | 0} km/h`], ['Mode', ps.mode], ['Distance', `${(flown / 1000).toFixed(1)} km`], ['Flight time', T.fmtDur(Math.min(t, d.full))], ['Sea state', `BF ${p.bf}`], ['Wind', `${p.windKt} kt`]].map(([k, v]) => `<div><small>${k}</small><b>${esc(v)}</b></div>`).join('');
  $('c-drone').innerHTML = `<h3>${esc(d.id)}</h3><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:20px">${esc(r.id)}</b>${ico('drone', 40)}</div><p class="muted" style="font-size:12px">${esc(r.locText || '')} · base ${esc(p.baseName)}</p><div class="meter"><span>Altitude</span><b>${p.alt} m</b></div><div class="bar"><i style="width:${(p.alt / 120) * 100}%"></i></div><div class="meter"><span>Battery</span><b>${bat}%</b></div><div class="bar ${bat < 30 ? 'y' : ''}"><i style="width:${bat}%"></i></div><div class="meter"><span>Footprint</span><b>${p.fw} m</b></div><div class="meter"><span>Track spacing</span><b>${p.S} m</b></div><div class="meter"><span>P(detect)/pass</span><b>${Math.round(p.pPass * 100)}%</b></div>`;
  const evs = mdl.events.filter((e) => e.drone === d.id && e.t <= t).slice(-30).reverse();
  $('c-dets').innerHTML = evs.map((e) => `<div class="row"><time>T+${T.fmtDur(e.t)}</time><span class="tag ${e.fp ? 'f' : e.cls === 'swimmer' ? 't' : 'o'}">${esc(e.cls)} ${e.conf.toFixed(2)}</span><span>${e.fp ? 'rejected (below 0.50)' : e.cls === 'swimmer' ? 'candidate' : 'reference object'}</span></div>`).join('') || '<p class="muted">Nothing detected yet.</p>';
  drawCompass(ps.hdg);
  const ll = mdl.toLL(ps.xy); $('c-coord').textContent = `${ll[0].toFixed(5)} N, ${ll[1].toFixed(5)} E`;
  $('sim-play').textContent = r.sim.paused ? 'Resume' : 'Pause'; $('sim-speed').value = String(r.sim.speed);
  $('sim-play').onclick = () => simCtl(r, r.sim.paused ? 'resume' : 'pause'); $('sim-speed').onchange = (e) => simCtl(r, 'speed', +e.target.value); $('sim-rtb').onclick = () => simCtl(r, 'rtb');
  if (P.mini && P.mini.loaded()) {
    P.mini.jumpTo({ center: [ll[1], ll[0]], zoom: 13.2 });
    const tr = []; for (let x = 0; x <= Math.min(t, d.full); x += Math.max(3, t / 300)) tr.push(mdl.toLL(mdl.posAt(d, x).xy).reverse());
    if (P.mini.getSource('tr')) { T.ensureSource(P.mini, 'tr', T.FC(tr.length > 1 ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: tr } }] : [])); T.ensureSource(P.mini, 'ar', T.FC([{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: mdl.areaCorners.map((xy) => mdl.toLL(xy).reverse()) } }])); }
  }
}
function drawCompass(h) {
  const s = $('compass'); let ticks = '';
  for (let a = 0; a < 360; a += 10) { const r1 = a % 30 ? 78 : 72, rr = (a * Math.PI) / 180; ticks += `<line x1="${100 + Math.sin(rr) * r1}" y1="${100 - Math.cos(rr) * r1}" x2="${100 + Math.sin(rr) * 84}" y2="${100 - Math.cos(rr) * 84}" stroke="#8fb3cf" stroke-width="${a % 30 ? 1 : 2}"/>`; if (!(a % 30)) ticks += `<text x="${100 + Math.sin(rr) * 96}" y="${104 - Math.cos(rr) * 96}" text-anchor="middle" font-size="10" fill="#8fb3cf" font-family="IBM Plex Mono">${a}</text>`; }
  s.innerHTML = `<g transform="rotate(${-h} 100 100)">${ticks}<path d="M100 18 l5 10 h-10z" fill="#FF6B6B"/></g><circle cx="100" cy="100" r="26" fill="#e8f5ff"/><path d="M100 82 l9 26 -9 -5 -9 5z" fill="#061826"/><text x="100" y="150" text-anchor="middle" font-size="14" fill="#e8f5ff" font-family="IBM Plex Mono">${Math.round(h)}°</text>`;
}

/* ---------- cases, stats, fleet ---------- */
function renderCases(list) {
  const q = ($('case-q').value || '').toLowerCase(), st = $('case-st').value;
  const rows = list.filter((r) => (!q || JSON.stringify([r.id, r.text, r.summary, r.locText]).toLowerCase().includes(q)) && (!st || (st === 'active' ? T.ACTIVE(r) : r.status === st)));
  $('case-tbl').querySelector('tbody').innerHTML = rows.map((r) => `<tr data-id="${esc(r.id)}"><td class="mono">${esc(r.id)}</td><td><span class="score ${r.level}" style="width:auto;height:auto;padding:2px 8px;display:inline-block">${T.ACTIVE(r) ? r.score : '–'}</span></td><td>${esc(evLabel(r))}</td><td>${esc(r.locText || '—')}</td><td>${esc((r.lang || '').toUpperCase())}</td><td>${esc(r.channel || '')}</td><td><span class="st-pill ${r.status}">${esc(r.status)}</span></td><td>${T.ago(r.createdAt)} ago</td></tr>`).join('') || '<tr><td colspan="8" class="muted">No cases.</td></tr>';
}
function svgSize(id) { const s = $(id); return [s, s.clientWidth, s.clientHeight]; }
function lineChart(id, pts, labels) {
  const [s, W, H] = svgSize(id); if (!W) return;
  const max = Math.max(2, ...pts), pl = 28, pb = 22, pt = 10, n = pts.length;
  const x = (i) => pl + (i * (W - pl - 10)) / Math.max(1, n - 1), y = (v) => pt + (1 - v / max) * (H - pt - pb);
  const d = pts.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  s.innerHTML = [0, Math.round(max / 2), max].map((v) => `<line x1="${pl}" x2="${W - 10}" y1="${y(v)}" y2="${y(v)}" stroke="#173e5c"/><text x="${pl - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#8fb3cf">${v}</text>`).join('') + `<polygon points="${x(0)},${y(0)} ${d} ${x(n - 1)},${y(0)}" fill="#2FA0C6" opacity=".2"/><polyline points="${d}" fill="none" stroke="#58C9F3" stroke-width="2.5"/>` + pts.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="3.5" fill="#061826" stroke="#58C9F3" stroke-width="2"/>`).join('') + labels.map((l, i) => (W < 420 && i % 2 ? '' : `<text x="${x(i)}" y="${H - 5}" text-anchor="middle" font-size="10" fill="#8fb3cf">${esc(l)}</text>`)).join('');
}
function barChart(id, vals, labels, color) {
  const [s, W, H] = svgSize(id); if (!W) return;
  const max = Math.max(1, ...vals), n = vals.length, bw = (W - 20) / n;
  s.innerHTML = vals.map((v, i) => { const h = (v / max) * (H - 30); return `<rect x="${10 + i * bw + 2}" y="${H - 20 - h}" width="${Math.max(2, bw - 4)}" height="${Math.max(1, h)}" rx="2" fill="${color}" opacity="${v ? 1 : 0.3}"/>${v && bw > 14 ? `<text x="${10 + i * bw + bw / 2}" y="${H - 24 - h}" text-anchor="middle" font-size="10" fill="#8fb3cf">${v}</text>` : ''}${labels[i] != null && (bw > 18 || i % 3 === 0) ? `<text x="${10 + i * bw + bw / 2}" y="${H - 5}" text-anchor="middle" font-size="10" fill="#8fb3cf">${esc(labels[i])}</text>` : ''}`; }).join('');
}
function renderStats(list) {
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const days = []; for (let i = 13; i >= 0; i--) { const d = new Date(now); d.setDate(d.getDate() - i); days.push(d); }
  const per = days.map((d) => list.filter((r) => { const t = new Date(r.createdAt); t.setHours(0, 0, 0, 0); return t.getTime() === d.getTime(); }).length);
  lineChart('ch-trend', per, days.map((d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })));
  const c = {}; list.forEach((r) => (c[r.event] = (c[r.event] || 0) + 1));
  const rows = Object.entries(T.EVENTS).map(([k, e]) => ({ k, l: e.label, col: e.color, n: c[k] || 0 })).filter((x) => x.n);
  const [s, W, H] = svgSize('ch-donut'); const tot = rows.reduce((a, x) => a + x.n, 0);
  if (W && tot) { const cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 10; let a0 = -Math.PI / 2; s.innerHTML = rows.map((x) => { const a1 = a0 + (x.n / tot) * Math.PI * 2 - 0.05; const pth = `M${cx + R * Math.cos(a0)} ${cy + R * Math.sin(a0)} A${R} ${R} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${cx + R * Math.cos(a1)} ${cy + R * Math.sin(a1)}`; a0 = a1 + 0.05; return `<path d="${pth}" fill="none" stroke="${x.col}" stroke-width="16" stroke-linecap="round"/>`; }).join('') + `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="28" font-weight="700" fill="#e8f5ff">${tot}</text><text x="${cx}" y="${cy + 22}" text-anchor="middle" font-size="11" fill="#8fb3cf">reports</text>`; }
  $('ch-donut-l').innerHTML = rows.map((x) => `<div><span><i style="background:${x.col}"></i>${esc(x.l)}</span><b>${Math.round((x.n / Math.max(1, tot)) * 100)}% · ${x.n}</b></div>`).join('');
  const resp = list.map((r) => { const u = (r.updates || []).find((x) => x.s === 'dispatched'); return u ? (u.t - r.createdAt) / 60000 : null; }).filter((x) => x != null);
  const bins = [0, 5, 10, 15, 20, 30, 45, 60], cnt = bins.map((b, i) => resp.filter((v) => v >= b && v < (bins[i + 1] ?? 1e9)).length);
  barChart('ch-resp', cnt, bins.map((b, i) => (bins[i + 1] ? `${b}–${bins[i + 1]}` : `${b}+`)), '#2FA0C6');
  const hrs = new Array(24).fill(0); list.forEach((r) => hrs[new Date(r.createdAt).getHours()]++); barChart('ch-hour', hrs, hrs.map((_, i) => String(i)), '#58C9F3');
  const bars = (id, obj, names) => { const mx = Math.max(1, ...Object.values(obj)); $(id).innerHTML = Object.entries(obj).sort((a, b) => b[1] - a[1]).map(([k, n]) => `<div class="row"><span>${esc(names[k] || k)}</span><span class="track"><i style="width:${(n / mx) * 100}%"></i></span><b>${n}</b></div>`).join(''); };
  const lc = {}; list.forEach((r) => { const l = (r.lang || '?').slice(0, 3).toLowerCase(); lc[l] = (lc[l] || 0) + 1; });
  bars('ch-lang', lc, { ar: 'Arabic', en: 'English', ur: 'Urdu', hi: 'Hindi', tl: 'Filipino', fil: 'Filipino', bn: 'Bengali', fr: 'French' });
  const ch = {}; list.forEach((r) => (ch[r.channel || 'other'] = (ch[r.channel || 'other'] || 0) + 1)); bars('ch-chan', ch, { app: 'App form', agent: 'AI chat', voice: 'Voice agent', elevenlabs: 'Voice call', form: 'Web form' });
  const out = { Active: list.filter(T.ACTIVE).length, Found: list.filter((r) => r.status === 'found').length, Closed: list.filter((r) => r.status === 'closed').length }; bars('ch-out', out, {});
  const found = list.filter((r) => r.status === 'found').length;
  $('stat-kpis').innerHTML = [['life', '#5fe0b5', found, 'People found', 'all time'], ['crit', '#FF6B6B', list.length, 'Reports', 'all time'], ['clock', '#2FA0C6', resp.length ? Math.round(resp.reduce((a, b) => a + b, 0) / resp.length) + 'm' : '–', 'Avg report → launch', ''], ['drone', '#58C9F3', list.filter((r) => r.sim).length, 'Drone missions', ''], ['alert', '#F5C542', Object.keys(lc).length, 'Languages', '']].map(([i, c2, v, l, n]) => `<div class="kpi"><span class="ki" style="color:${c2};background:${c2}1f">${ico(i, 20)}</span><div><b>${v}</b><small>${l}</small><br><em>${n}</em></div></div>`).join('');
}
function renderFleet(list) {
  const inUse = new Map();
  list.forEach((r) => { if (!r.sim || !T.ACTIVE(r)) return; const m = T.simModel(r.sim), t = T.simClock(r.sim); m.drones.forEach((d) => { const ps = m.posAt(d, t); if (ps.mode !== 'landed') inUse.set(d.id, { r, mode: ps.mode, bat: Math.max(0, Math.round(100 - (Math.min(t, d.total) / (m.p.endurance * 60)) * 78)) }); }); });
  $('fleet').innerHTML = T.BASES.map(([n, la, lo]) => { const ds = T.FLEET.filter((d) => d.base === n); return `<div class="card base"><div class="card-h"><h2>${esc(n)}</h2><span class="sub mono">${la.toFixed(2)}, ${lo.toFixed(2)}</span></div>${ds.map((d) => { const u = inUse.get(d.id); return `<div class="dr-row"><span class="mono">${esc(d.id)}</span><span>${u ? `<span class="st-pill searching">${esc(u.mode)}</span> ${esc(u.r.id)}` : '<span class="st-pill closed">ready</span>'}</span><span class="mono">${u ? u.bat : 100}%</span></div>`; }).join('')}</div>`; }).join('');
}

/* ---------- ElevenLabs voice agent ---------- */
function renderVoice() {
  $('el-card').innerHTML = `<div class="card-h"><h2>Tawq voice agent</h2><span class="st-pill searching">ElevenLabs</span></div>
  <dl class="kv"><dt>Agent</dt><dd>طَوْق – مساعد البلاغات البحرية</dd><dt>Agent ID</dt><dd class="mono" style="font-size:11px">${EL_AGENT}</dd><dt>Voice</dt><dd>Mona · warm, calm White Saudi</dd><dt>Speed / stability</dt><dd>0.92 · 0.65 (slow, steady)</dd><dt>Languages</dt><dd>Saudi Arabic (all dialects), MSA, English, Urdu, Hindi, Filipino, Bengali, French — auto-switch</dd><dt>App tools</dt><dd>set_location · use_my_location · set_incident · set_details · submit_report · add_info · get_report_status · go_to_screen</dd><dt>Call data</dt><dd>14 fields extracted after every call</dd></dl>
  <div class="btnrow"><a class="btn primary" style="display:inline-flex;align-items:center;text-decoration:none" href="https://elevenlabs.io/app/talk-to?agent_id=${EL_AGENT}" target="_blank" rel="noopener">Open voice test page</a><a class="btn" style="display:inline-flex;align-items:center;text-decoration:none" href="#app">Try it in the app</a></div>
  <p class="fine">Inside the app the agent fills the report screen by screen through its tools. On the ElevenLabs test page there is no app, so its tools can't run there; calls still arrive here through “Import calls”.</p>`;
}
async function elImport(auto) {
  const box = $('el-list');
  const mcp = await T.useCap('mcp');
  if (!mcp) { if (!auto) box.innerHTML = '<p class="muted">The ElevenLabs connector is not available in this view. Open the page on claude.ai with the ElevenLabs connector connected.</p>'; return; }
  if (!auto) box.innerHTML = '<p class="muted">Loading calls…</p>';
  try {
    const res = await mcp.callTool('ElevenLabs', 'agents_list_conversations', { agent_id: EL_AGENT, page_size: 30, summary_mode: 'include', data_collection_ids: ['event', 'location_text', 'lat', 'lon', 'minutes_ago', 'people', 'life_jacket', 'vulnerable', 'description', 'reference_objects', 'contact', 'report_id', 'summary_en', 'caller_language'] }, { cache: false });
    const pay = res.payload || {}; const convs = pay.conversations || pay.items || [];
    P.elConvs = convs;
    const have = new Set(P.list.map((r) => r.elConv).filter(Boolean));
    box.innerHTML = convs.length ? convs.map((c, i) => {
      const dc = c.data_collection_results || c.analysis?.data_collection_results || {};
      const v = (k) => { const x = dc[k]; return x == null ? null : (typeof x === 'object' ? (x.value ?? x.json_value ?? null) : x); };
      const id = c.conversation_id || c.id, when = (c.start_time_unix_secs || 0) * 1000;
      const done = have.has(id) || P.list.some((r) => r.id === v('report_id'));
      return `<div class="row" style="align-items:center"><time>${when ? T.fmtTime(when) : ''}</time><span class="tag o">${esc(v('caller_language') || c.main_language || '?')}</span><span style="flex:1" dir="auto">${esc(v('summary_en') || c.transcript_summary || c.call_summary_title || 'Call ' + id)}</span>${done ? '<span class="st-pill closed">in system</span>' : `<button class="btn primary" type="button" data-el="${i}">Create case</button>`}</div>`;
    }).join('') : '<p class="muted">No calls yet. Open the voice test page or the app’s Tawq screen to make one.</p>';
    if (auto) convs.forEach((c, i) => { const id = c.conversation_id || c.id; if (!have.has(id) && (c.status === 'done' || !c.status)) elCreate(i, true); });
  } catch (e) {
    const msg = { needs_reauth: 'Reconnect ElevenLabs in claude.ai Settings → Connectors.', server_not_connected: 'Add the ElevenLabs connector in claude.ai Settings → Connectors.', not_in_manifest: 'ElevenLabs is turned off for this page.', approval_required: 'Approve the ElevenLabs connector for this page, then press Import again.' }[e && e.code] || 'Could not read calls from ElevenLabs' + (e && e.message ? ': ' + e.message : '.');
    box.innerHTML = `<p class="muted">${esc(msg)}</p>`;
  }
}
async function elCreate(i, silent) {
  const c = (P.elConvs || [])[i]; if (!c) return;
  const dc = c.data_collection_results || c.analysis?.data_collection_results || {};
  const v = (k) => { const x = dc[k]; return x == null ? null : (typeof x === 'object' ? (x.value ?? x.json_value ?? null) : x); };
  const id = c.conversation_id || c.id;
  if (P.list.some((r) => r.elConv === id)) return;
  let lat = T.num(v('lat'), null), lon = T.num(v('lon'), null), src = lat != null ? 'voice' : 'none';
  if (lat == null && v('location_text')) { const hit = (await T.searchPlaces(String(v('location_text')).split(',')[0]))[0]; if (hit) { lat = hit.la; lon = hit.lo; src = 'estimated'; } }
  const lj = String(v('life_jacket') || '').toLowerCase();
  const rep = T.buildReport({ event: v('event'), description: v('description'), people: v('people'), flotation: lj === 'yes' ? true : lj === 'no' ? false : null, vulnerable: v('vulnerable') === true || v('vulnerable') === 'true', last_seen_minutes_ago: v('minutes_ago'), location_text: v('location_text'), reference_objects: v('reference_objects'), summary_en: v('summary_en') || c.transcript_summary, language: v('caller_language') }, { channel: 'elevenlabs', text: c.transcript_summary || v('summary_en') || '', lat, lon, locSource: src, radius: src === 'estimated' ? 3000 : 800, contact: v('contact') });
  rep.elConv = id; if (c.start_time_unix_secs) rep.createdAt = c.start_time_unix_secs * 1000;
  await T.store.add(rep);
  if (!silent) { T.toast('Case ' + rep.id + ' created from voice call', 'info'); elImport(false); }
}

/* ---------- top search ---------- */
async function topSearch(q) {
  const box = $('top-res'); if (!q || q.length < 2) { box.innerHTML = ''; return; }
  const cases = P.list.filter((r) => JSON.stringify([r.id, r.locText, r.summary]).toLowerCase().includes(q.toLowerCase())).slice(0, 4);
  const places = await T.searchPlaces(q);
  box.innerHTML = cases.map((r) => `<button type="button" data-case="${esc(r.id)}"><span>${esc(r.id)} · ${esc(r.locText || evLabel(r))}</span><small>case</small></button>`).join('') + places.map((p, i) => `<button type="button" data-pl="${i}"><span dir="auto">${esc(p.name)}${p.alt ? ' · ' + esc(p.alt) : ''}</span><small>${esc(p.kind)}</small></button>`).join('');
  P.topPlaces = places;
}

/* ---------- render all ---------- */
function renderAll(list) {
  P.list = list;
  if (P.sel && !list.find((r) => r.id === P.sel)) P.sel = null;
  if (!P.sel) { const top = list.filter(T.ACTIVE).sort((a, b) => (b.sim ? 1 : 0) - (a.sim ? 1 : 0) || b.score - a.score)[0]; if (top) P.sel = top.id; }
  const r = P.sel ? list.find((x) => x.id === P.sel) : null;
  renderKpis(list);
  if (P.page === 'ops') { renderDeck(list, r); renderChips(list); renderQueue(list); renderMissions(list); renderCase(r); renderCond(r); renderPlan(r); renderActivity(list); renderDetLog(); drawStatic(); }
  if (P.page === 'cases') renderCases(list);
  if (P.page === 'stats') renderStats(list);
  if (P.page === 'fleet') renderFleet(list);
  if (P.page === 'voice') renderVoice();
  if (window.TAWQ_FLY) window.TAWQ_FLY.update(list, P.sel);
}
function renderDetLog() {
  if (!$('det-log')) return;
  const items = [];
  P.list.forEach((r) => { if (!r.sim) return; const mdl = T.simModel(r.sim), t = T.simClock(r.sim); mdl.events.forEach((e) => { if (e.t <= t && (r.id === P.sel || (e.cls === 'swimmer' && !e.fp))) items.push({ r, e }); }); });
  items.sort((a, b) => b.e.t - a.e.t);
  $('det-log').innerHTML = items.slice(0, 40).map(({ r, e }) => `<div class="row"><time>T+${T.fmtDur(e.t)}</time><span class="tag ${e.fp ? 'f' : e.cls === 'swimmer' ? 't' : 'o'}">${esc(e.cls)} ${e.conf.toFixed(2)}</span><span class="mono">${esc(e.drone)}</span><span>${e.fp ? 'rejected — below threshold' : e.cls === 'swimmer' ? (e.conf >= r.sim.p.thr ? 'swimmer candidate' : 'weak swimmer signal') : 'reference object'} · ${esc(r.id)}</span></div>`).join('') || '<p class="muted">No detections yet. Detections from the drones’ cameras appear here.</p>';
}

T.portal = { simCtl: (r, op, val) => simCtl(r, op, val), select: (id) => select(id), get sel() { return P.sel; },
  planFor: (r) => (r && r.lat != null ? (() => { const i = planInputs(r); return { i, pl: T.plan(i), c: condOf(r) }; })() : null) };
window.addEventListener('DOMContentLoaded', () => {
  initMap();
  $('chips').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; P.filter = b.dataset.k; renderAll(P.list); });
  $('queue').addEventListener('click', (e) => { const b = e.target.closest('.qitem'); if (b) select(b.dataset.id); });
  $('missions').addEventListener('click', (e) => { const b = e.target.closest('.mission'); if (b) select(b.dataset.id); });
  $('case-tbl').addEventListener('click', (e) => { const tr = e.target.closest('tr[data-id]'); if (tr) { location.hash = '#ops'; setTimeout(() => select(tr.dataset.id), 60); } });
  $('case-q').oninput = () => renderCases(P.list); $('case-st').onchange = () => renderCases(P.list);
  $('el-import').onclick = () => elImport(false);
  $('el-list').addEventListener('click', (e) => { const b = e.target.closest('[data-el]'); if (b) { b.disabled = true; elCreate(+b.dataset.el); } });
  $('el-auto').onchange = (e) => { clearInterval(P.elTimer); if (e.target.checked) { elImport(true); P.elTimer = setInterval(() => elImport(true), 60000); } };
  $('top-q').addEventListener('input', (e) => { clearTimeout(P.tq); P.tq = setTimeout(() => topSearch(e.target.value), 180); });
  $('top-res').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; $('top-res').innerHTML = ''; $('top-q').value = '';
    if (b.dataset.case) { location.hash = '#ops'; setTimeout(() => select(b.dataset.case), 60); }
    else { const p = P.topPlaces[+b.dataset.pl]; location.hash = '#ops'; setTimeout(() => P.map.flyTo({ center: [p.lo, p.la], zoom: p.kind === 'town' ? 10.5 : 12, pitch: P.view === '3d' ? 55 : 0, duration: 1500 }), 60); }
  });
  $('bell').onclick = () => { const r = P.list.filter((x) => x.status === 'new').sort((a, b) => b.score - a.score)[0]; if (r) { location.hash = '#ops'; select(r.id); } };
  $('crit-banner').addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) { select(b.dataset.open); document.getElementById('case-card').scrollIntoView({ behavior: 'smooth', block: 'center' }); } });
  T.store.on(renderAll);
  T.onNewReport = (r) => !$('portal').hidden && T.toast(`New report ${r.id} — ${(T.EVENTS[r.event] || T.EVENTS.other).label}${r.locText ? ' · ' + r.locText : ''}`);
  const ro = new ResizeObserver(() => { if (P.page === 'stats') renderStats(P.list); });
  ro.observe(document.body);
  route();
  setInterval(() => T.store.emit(), 30000);
  requestAnimationFrame(() => tick(true));
});
}
