/* TAWQ — Drone Operations Room.
   Live monitoring and control of connected drones through the drone service (/api/fleet):
   real drones over MAVLink, or a clearly labelled simulation fleet when none is connected.
   Every control sends a command and waits for the drone's acknowledgement — nothing on this
   screen changes because a button was pressed; it changes when the drone reports it. */
(() => {
'use strict';
const T = window.TAWQ;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rad = (d) => (d * Math.PI) / 180;
const NA = '<span class="na">Unavailable</span>';
const clsName = (c) => ({ swimmer: 'Swimmer', person: 'Person', boat: 'Boat', jetski: 'Jet ski', lifesaving_appliances: 'Life-saving gear', buoy: 'Buoy' }[c] || String(c || '').replace(/_/g, ' '));
const val = (v, fmt) => (v == null || Number.isNaN(v) ? NA : fmt ? fmt(v) : esc(v));
const CDN = 'https://cdn.jsdelivr.net/npm/cesium@1.123.0/Build/Cesium/';
const STATE = { landed: 'On ground', takeoff: 'Taking off', mission: 'Searching', hold: 'Holding', guided: 'Operator control', rth: 'Returning home', landing: 'Landing', terminated: 'Stopped' };
const TONE = { landed: 'idle', takeoff: 'go', mission: 'go', hold: 'warn', guided: 'op', rth: 'warn', landing: 'warn', terminated: 'bad' };
const COLORS = ['#60a5fa', '#93c5fd', '#38bdf8', '#a5b4fc', '#3b82f6', '#7dd3fc', '#c7d2fe', '#0ea5e9'];
const R = {
  on: false, drones: new Map(), info: null, sel: null, caseId: null, view: 'map', showAll: false, open: new Set(),
  pending: new Map(), log: [], tracks: new Map(), es: null, viewer: null, C: null, ents: new Map(), picking: null,
  detSel: null, auto: null, deploy: null, list: [], built: false,
};
window.TAWQ_ROOM = { show, hide, update };

/* ---------------- data: fleet stream ---------------- */
function connect() {
  if (R.es) return;
  R.es = new EventSource('api/fleet/stream');
  R.es.onmessage = (e) => {
    let m; try { m = JSON.parse(e.data); } catch (er) { return; }
    if (m.type === 'all') { R.info = m.info; R.drones.clear(); m.drones.forEach(put); }
    else if (m.type === 'telemetry') m.drones.forEach(put);
    else if (m.type === 'cmd') R.log.unshift(m.result), (R.log.length = Math.min(R.log.length, 40));
    R.lastMsg = Date.now();
    schedule();
  };
  R.es.onerror = () => { R.lastMsg = 0; schedule(); };
}
function put(d) {
  const prev = R.drones.get(d.id);
  R.drones.set(d.id, d);
  if (d.lat != null && d.alt != null && d.alt > 0.5) {
    const tr = R.tracks.get(d.id) || []; const last = tr[tr.length - 1];
    if (!last || T.distM([last[0], last[1]], [d.lat, d.lon]) > 4) { tr.push([d.lat, d.lon, d.alt]); if (tr.length > 600) tr.shift(); }
    R.tracks.set(d.id, tr);
  }
  if (prev && R.on) {   // announce what the drone itself reported
    (d.events || []).filter((ev) => !(prev.events || []).some((p) => p.t === ev.t)).forEach((ev) => T.toast(`${d.id}: ${ev.text}`, ev.level === 'danger' ? 'err' : ''));
  }
}
let raf = 0;
function schedule() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (R.on) paint(); }); }

async function api(path, body) {
  const r = await fetch('api/fleet/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  let j = {}; try { j = await r.json(); } catch (e) { j = { ok: false, status: 'FAILED', detail: 'No answer from the drone service' }; }
  return j;
}
/* send one command; the button shows "waiting for the drone…" until the ACK (or rejection / timeout) arrives */
async function send(id, cmd, args, label, extra) {
  const key = id + ':' + cmd;
  if (R.pending.has(key)) return { ok: false, status: 'BUSY' };
  const d = R.drones.get(id);
  if (!d || !d.connected) { T.toast(`${id} is not connected — command not sent.`, 'err'); return { ok: false, status: 'NOT_CONNECTED' }; }
  R.pending.set(key, label || cmd); paint();
  const r = await api(encodeURIComponent(id) + '/command', { cmd, args: args || {}, ...(extra || {}) });
  R.pending.delete(key);
  T.toast(r.ok ? `${id} · ${label || cmd}: ${r.detail || 'accepted'}` : `${id} · ${label || cmd} — ${r.status}: ${r.detail || ''}`, r.ok ? '' : 'err');
  paint();
  return r;
}

/* ---------------- page ---------------- */
function show(sel) {
  R.on = true;
  if (sel && !R.caseId) R.caseId = sel;
  connect();
  if (!R.built) build();
  paint();
  initMap();
}
function hide() { R.on = false; stopAuto(); }
function update(list) { R.list = list || []; if (R.on) schedule(); }
const cases = () => R.list.filter((r) => r.lat != null && (T.ACTIVE(r) || r.id === R.caseId));
const cur = () => (R.caseId && T.store.get(R.caseId)) || null;
const sel = () => R.drones.get(R.sel) || null;

const I = {
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>',
  cam: '<rect x="3" y="7" width="13" height="10" rx="2"/><path d="m16 11 5-3v8l-5-3"/>',
  fleet: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><rect x="10" y="10" width="4" height="4" rx="1"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>', down: '<path d="M12 5v14M6 13l6 6 6-6"/>', home: '<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 5v14l12-7z"/>', target: '<circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>', stop: '<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/><path d="M9 9l6 6M15 9l-6 6"/>',
  wind: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8"/>', sat: '<path d="M4 20l4-4M14 4l6 6-4 4-6-6zM6 10l8 8"/>', fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
};
const ic = (k, n = 20) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
function build() {
  R.built = true;
  R.fleetTab = R.fleetTab || 'active';
  $('room').innerHTML = `
  <div class="dor">
    <div class="dor-viz" id="dor-viz">
      <div id="dor-map" class="dor-map"></div>
      <div id="dor-cam" class="dor-cam" hidden></div>
    </div>
    <div class="dor-shade" aria-hidden="true"></div>

    <header class="dor-top">
      <span class="g-ico brand" aria-hidden="true">${ic('fleet', 18)}</span>
      <div class="g-chip"><b>Drone Operations Room</b></div>
      <div class="g-chip" id="dor-selchip"></div>
      <span id="dor-mode" class="dor-mode"></span>
    </header>
    <div class="dor-hud" aria-hidden="true"><div class="tape" id="dor-tape"></div></div>
    <div class="dor-cond" id="dor-cond"></div>

    <nav class="dor-rail" aria-label="View">
      <button type="button" class="g-ico" id="dor-tab-map" aria-pressed="true" title="3D map" aria-label="3D map">${ic('map')}</button>
      <button type="button" class="g-ico" id="dor-tab-cam" aria-pressed="false" title="Drone camera" aria-label="Drone camera">${ic('cam')}</button>
      <button type="button" class="g-ico" id="dor-fit" title="Show the whole search" aria-label="Show the whole search">${ic('fit')}</button>
    </nav>
    <div class="dor-pickhint" id="dor-pickhint" hidden></div>

    <aside class="dor-right">
      <div class="glass dor-casebox">
        <label class="dor-case"><span>Case</span><select id="dor-case"></select></label>
        <div class="dor-sum" id="dor-sum"></div>
        <button type="button" class="dbtn primary wide" id="dor-deploy">Deploy drones…</button>
      </div>
      <section class="glass dor-dets" aria-label="Detections">
        <div class="dor-dets-h"><h2>Detections</h2><span id="dor-dets-n"></span></div>
        <div class="dor-dets-act"><button type="button" class="dbtn sm" id="dor-frame">Analyse camera frame</button><label class="dor-auto"><input type="checkbox" id="dor-auto"> Auto 8 s</label></div>
        <input type="file" id="dor-file" accept="image/jpeg,image/png" hidden>
        <div class="dor-dets-list" id="dor-dets"></div>
      </section>
    </aside>

    <section class="glass dor-fleet" aria-label="UAV Center">
      <div class="dor-fleet-h"><h2>UAV Center</h2>
        <div class="tabs" role="tablist"><button type="button" role="tab" data-ftab="active">Active</button><button type="button" role="tab" data-ftab="reserve">Reserves</button></div>
        <label class="dor-all" title="Show drones of every base"><input type="checkbox" id="dor-all"> All bases</label></div>
      <div id="dor-fleet" class="dor-fleet-list"></div>
    </section>
    <section class="glass dor-ctl" id="dor-ctl" aria-label="Control Center"></section>
    <div class="dor-legend"><span><i class="lg go"></i>Searching</span><span><i class="lg op"></i>Operator</span><span><i class="lg warn"></i>Hold / return</span><span><i class="lg idle"></i>Ground</span><span><i class="lg lg-det"></i>Detection</span></div>
    <div class="dor-modal" id="dor-modal" hidden></div>
  </div>`;
  $('dor-case').onchange = (e) => { R.caseId = e.target.value || null; R.detSel = null; fitCase(); paint(); };
  $('dor-all').onchange = (e) => { R.showAll = e.target.checked; paint(); };
  $('dor-tab-map').onclick = () => setView('map');
  $('dor-tab-cam').onclick = () => setView('cam');
  $('dor-fit').onclick = () => { setView('map'); fitCase(); };
  $('dor-deploy').onclick = openDeploy;
  $('dor-frame').onclick = () => analyseFrame(false);
  $('dor-auto').onchange = (e) => (e.target.checked ? startAuto() : stopAuto());
  $('dor-file').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) runDetection(f); };
  $('room').addEventListener('click', onClick);
  $('room').addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
}
function setView(v) {
  R.view = v;
  $('dor-tab-map').setAttribute('aria-pressed', v === 'map'); $('dor-tab-cam').setAttribute('aria-pressed', v === 'cam');
  const d = sel(), video = d && d.camera && d.camera.video;
  $('dor-cam').hidden = v !== 'cam' || !video;
  $('dor-map').hidden = v === 'cam' && !!video;
  paint();
}

/* the fleet shown: all bases, or the bases near the selected case (and anything already on its mission) */
function visible() {
  const all = [...R.drones.values()];
  if (R.showAll) return all;
  const r = cur();
  if (!r) { const busy = all.filter((d) => d.source !== 'sim' || (d.state && d.state !== 'landed')); return busy.length ? busy : all.filter((d) => d.base === 'Jeddah'); }
  return all.filter((d) => d.source !== 'sim' || (d.home && T.distM(d.home, [r.lat, r.lon]) < 60000) || (d.mission && d.mission.caseId === r.id))
    .sort((a, b) => T.distM(a.home || [0, 0], [r.lat, r.lon]) - T.distM(b.home || [0, 0], [r.lat, r.lon]));
}

/* ---------------- painting ---------------- */
function paint() {
  if (!R.built) return;
  const info = R.info || {}, live = Date.now() - (R.lastMsg || 0) < 5000;
  $('dor-mode').className = 'dor-mode ' + (info.mode === 'sim' ? 'sim' : info.mode === 'mavlink' ? 'real' : 'mixed');
  $('dor-mode').innerHTML = !live ? 'Drone service offline' : info.mode === 'sim' ? 'SIMULATION — no real drone connected' : info.mode === 'mavlink' ? 'LIVE · MAVLink' : info.mode === 'mixed' ? 'LIVE + SIMULATION' : 'No drones';
  // case select
  const cs = cases(), selEl = $('dor-case');
  const opts = '<option value="">No case selected</option>' + cs.map((r) => `<option value="${esc(r.id)}">${esc(r.id)} · ${esc((r.locText || '').slice(0, 28))}${T.ACTIVE(r) ? '' : ' · ' + esc(r.status.toUpperCase())}</option>`).join('');
  if (selEl.dataset.k !== opts) { selEl.innerHTML = opts; selEl.dataset.k = opts; }
  selEl.value = R.caseId && cs.some((r) => r.id === R.caseId) ? R.caseId : '';
  if (!selEl.value) R.caseId = null;
  const vis = visible();
  if (!R.sel || !R.drones.has(R.sel) || (R.caseId && !vis.some((d) => d.id === R.sel))) R.sel = (vis.find((d) => d.mission && R.caseId && d.mission.caseId === R.caseId) || vis[0] || {}).id || null;
  const air = vis.filter((d) => d.state && !['landed', 'terminated'].includes(d.state)).length;
  const low = vis.filter((d) => d.battery != null && d.battery <= 30).length, lost = vis.filter((d) => !d.connected).length;
  $('dor-sum').innerHTML = `<span><b>${vis.length}</b> drones</span><span class="go"><b>${air}</b> airborne</span>${low ? `<span class="warn"><b>${low}</b> low battery</span>` : ''}${lost ? `<span class="bad"><b>${lost}</b> no link</span>` : ''}`;
  $('dor-deploy').disabled = !cur();
  paintFleet(vis); paintCtl(); paintDets(); paintSelChip(); paintCam(); paintMap(vis);
}
const batt = (b) => (b == null ? '' : b <= 20 ? 'bad' : b <= 30 ? 'warn' : 'ok');
const fmtT = (s) => (s == null ? null : `${Math.floor(s / 60)} min`);
function paintFleet(vis0) {
  $('dor-all').checked = R.showAll;
  document.querySelectorAll('[data-ftab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.ftab === R.fleetTab));
  const flying = (d) => d.state && !['landed', 'terminated'].includes(d.state);
  let vis = vis0.filter((d) => (R.fleetTab === 'active' ? flying(d) || !d.connected : !flying(d)));
  if (!vis.length && R.fleetTab === 'active') vis = [];
  $('dor-fleet').innerHTML = vis.length ? vis.map((d) => {
    const open = R.open.has(d.id), st = d.state || 'unknown', m = d.mission;
    return `<div class="fl ${d.id === R.sel ? 'sel' : ''} ${d.connected ? '' : 'off'}">
      <button type="button" class="fl-row" data-sel="${esc(d.id)}" aria-pressed="${d.id === R.sel}">
        <span class="fl-dot ${d.connected ? TONE[st] || 'idle' : 'bad'}" aria-hidden="true"></span>
        <span class="fl-name"><b>${esc(d.id)}</b><small>${d.connected ? esc(STATE[st] || d.mode || 'Unknown') : 'No link'}${d.source === 'sim' ? ' · sim' : ''}</small></span>
        <span class="fl-bat ${batt(d.battery)}" title="Battery">${d.battery == null ? '—' : Math.round(d.battery) + '%'}<i style="width:${d.battery == null ? 0 : Math.max(4, d.battery)}%"></i></span>
        <span class="fl-sig" title="Signal">${sigIcon(d.signal, d.connected)}</span>
      </button>
      <button type="button" class="fl-x" data-open="${esc(d.id)}" aria-expanded="${open}" aria-label="Details for ${esc(d.id)}">${open ? '−' : '+'}</button>
      ${open ? `<dl class="fl-det">
        <dt>ID</dt><dd>${esc(d.id)} · ${d.source === 'sim' ? 'simulated' : esc(d.autopilot || 'MAVLink')}</dd>
        <dt>Connection</dt><dd>${d.connected ? 'Connected' : 'Lost'}${d.lastSeen ? ` · ${Math.max(0, Math.round((Date.now() / 1000 - d.lastSeen)))} s ago` : ''}</dd>
        <dt>Status</dt><dd>${val(d.mode)}${d.armed ? ' · armed' : ''}</dd>
        <dt>Battery</dt><dd>${val(d.battery, (v) => Math.round(v) + '%')} · ${val(fmtT(d.timeLeftS))} left</dd>
        <dt>Altitude</dt><dd>${val(d.alt, (v) => v.toFixed(0) + ' m')}</dd>
        <dt>Speed</dt><dd>${val(d.speed, (v) => (v * 3.6).toFixed(0) + ' km/h')}</dd>
        <dt>GPS</dt><dd class="mono">${d.lat == null ? NA : d.lat.toFixed(5) + ', ' + d.lon.toFixed(5)}${d.gps ? ` · ${esc(d.gps.fix)}${d.gps.sats ? ' · ' + d.gps.sats + ' sats' : ''}` : ''}</dd>
        <dt>Wind</dt><dd>${d.wind ? `${d.wind.kt} kt from ${d.wind.dir}°${d.source === 'sim' ? ' (sim)' : ''}` : NA}</dd>
        <dt>Heading</dt><dd>${val(d.hdg, (v) => v + '°')}</dd>
        <dt>Mission</dt><dd>${m ? `${esc(m.caseId || '—')} · waypoint ${Math.min(m.wp + 1, m.count)}/${m.count}` : 'None'}</dd>
        <dt>Camera</dt><dd>${val(d.camera && d.camera.status)}</dd>
        <dt>Signal</dt><dd>${d.connected ? val(d.signal, (v) => v + '%') : 'Lost'}</dd>
        <dt>Base</dt><dd>${esc(d.base || '—')}</dd></dl>` : ''}
    </div>`;
  }).join('') : `<p class="dor-empty">${R.fleetTab === 'active' ? 'No drone in the air. Deploy drones for a case, or take one off from Reserves.' : 'No reserve drones here.'}</p>`;
}
function sigIcon(s, con) {
  const n = !con ? 0 : s == null ? -1 : s > 70 ? 4 : s > 45 ? 3 : s > 20 ? 2 : 1;
  if (n < 0) return '<span class="na">n/a</span>';
  return `<svg viewBox="0 0 20 14" width="20" height="14">${[0, 1, 2, 3].map((i) => `<rect x="${i * 5}" y="${10 - i * 3}" width="3.5" height="${4 + i * 3}" rx="1" fill="${i < n ? (n <= 1 ? '#fc8181' : '#60a5fa') : 'rgba(255,255,255,.18)'}"/>`).join('')}</svg>`;
}
function btn(id, cmd, label, opts = {}) {
  const d = R.drones.get(id), busy = R.pending.has(id + ':' + cmd);
  const dis = !d || !d.connected || opts.disabled || busy;
  return `<button type="button" class="dbtn ${opts.cls || ''}" data-cmd="${cmd}" ${opts.args ? `data-args='${esc(JSON.stringify(opts.args))}'` : ''} ${dis ? 'disabled' : ''} title="${esc(opts.title || '')}">${busy ? '<span class="spin" aria-hidden="true"></span>Waiting for drone…' : label}</button>`;
}
function tile(id, cmd, icon, label, opts = {}) {
  const d = R.drones.get(id), busy = R.pending.has(id + ':' + cmd);
  const dis = !d || !d.connected || opts.disabled || busy;
  return `<button type="button" class="tile ${opts.cls || ''}" data-cmd="${cmd}" ${opts.args ? `data-args='${esc(JSON.stringify(opts.args))}'` : ''} ${dis ? 'disabled' : ''} title="${esc(opts.title || label)}">${busy ? '<span class="spin" aria-hidden="true"></span>' : ic(icon, 22)}<span>${busy ? 'Waiting…' : label}</span></button>`;
}
function paintCtl() {
  const d = sel(), el = $('dor-ctl');
  if (!d) { el.innerHTML = '<div class="cc-h"><h2>Control Center</h2></div><p class="dor-empty">Select a drone in the UAV Center.</p>'; return; }
  const st = d.state, air = st && !['landed', 'terminated'].includes(st), m = d.mission, cam = d.camera || {};
  const recent = R.log.filter((x) => x.drone === d.id).slice(0, 3);
  const opMode = st === 'guided' || (st === 'hold' && /Operator|selected point/.test(d.holdReason || ''));
  el.innerHTML = `
    <div class="cc-h"><h2>Control Center</h2><span class="cc-d"><b>${esc(d.id)}</b><span class="pill ${d.connected ? TONE[st] || 'idle' : 'bad'}">${d.connected ? esc(STATE[st] || d.mode || 'Unknown') : 'No link'}</span>${d.source === 'sim' ? '<em class="simtag">SIM</em>' : '<em class="simtag real">LIVE</em>'}</span>
      <span class="cc-tele"><span title="Battery">Batt <b class="${batt(d.battery)}">${val(d.battery, (v) => Math.round(v) + '%')}</b></span><span title="Flight time left">Left <b>${val(fmtT(d.timeLeftS))}</b></span><span>Alt <b>${val(d.alt, (v) => v.toFixed(0) + ' m')}</b></span><span>Spd <b>${val(d.speed, (v) => (v * 3.6).toFixed(0) + ' km/h')}</b></span></span></div>
    ${recent.length ? `<p class="cc-last ${recent[0].ok ? 'ok' : 'bad'}">Last command: <b>${esc(recent[0].cmd)}</b> ${esc(recent[0].status)}${recent[0].detail ? ' — ' + esc(recent[0].detail) : ''}</p>` : ''}
    ${(d.warnings || []).length ? `<p class="ctl-warn">${(d.warnings || []).map(esc).join(' · ')}</p>` : ''}
    <div class="cc-body">
      <div class="cc-tiles">
        ${tile(d.id, 'takeoff', 'up', 'Take off', { disabled: air, args: { alt: 40 }, title: 'Arm and climb to 40 m' })}
        ${tile(d.id, 'land', 'down', 'Land', { disabled: !air })}
        ${tile(d.id, 'rth', 'home', 'Return', { disabled: !air, title: 'Return home' })}
        ${st === 'hold' || st === 'guided' ? tile(d.id, 'resume', 'play', 'Resume', { disabled: !m || m.wp >= m.count, title: 'Resume mission' }) : tile(d.id, 'pause', 'pause', 'Pause', { disabled: !air || st === 'landing' })}
        <button type="button" class="tile ${R.picking === d.id ? 'on' : ''}" data-pick="${esc(d.id)}" ${!d.connected || !air ? 'disabled' : ''} title="Fly to a point on the map">${ic('target', 22)}<span>${R.picking === d.id ? 'Click map' : 'Fly to'}</span></button>
        ${tile(d.id, 'gimbal', 'eye', 'Look down', { args: { pitch: -90, yaw: 0 } })}
        ${tile(d.id, 'gimbal', 'cam', 'Forward', { args: { pitch: -20, yaw: 0 }, title: 'Camera forward' })}
        ${tile(d.id, 'emergency_stop', 'stop', 'E-stop', { cls: 'danger', disabled: !air, title: 'Emergency stop — motors off' })}
      </div>
      <div class="cc-cam">
        <div class="gpad" role="group" aria-label="Gimbal">
          <button type="button" class="dbtn sq" data-gim="up" ${!d.connected ? 'disabled' : ''} aria-label="Tilt up">▲</button>
          <button type="button" class="dbtn sq" data-gim="left" ${!d.connected ? 'disabled' : ''} aria-label="Pan left">◀</button>
          <span class="gval">${cam.pitch == null ? 'n/a' : Math.round(cam.pitch) + '°'}</span>
          <button type="button" class="dbtn sq" data-gim="right" ${!d.connected ? 'disabled' : ''} aria-label="Pan right">▶</button>
          <button type="button" class="dbtn sq" data-gim="down" ${!d.connected ? 'disabled' : ''} aria-label="Tilt down">▼</button>
        </div>
        <div class="zoom"><small>Zoom</small><button type="button" class="dbtn sq" data-zoom="-1" ${!d.connected ? 'disabled' : ''} aria-label="Zoom out">−</button><b>${cam.zoom == null ? 'n/a' : cam.zoom.toFixed(1) + '×'}</b><button type="button" class="dbtn sq" data-zoom="1" ${!d.connected ? 'disabled' : ''} aria-label="Zoom in">+</button></div>
      </div>
      <div class="cc-mode">
        <div class="seg" role="group" aria-label="Control mode">
          ${btn(d.id, 'set_mode', 'Auto', { args: { mode: 'auto' }, cls: st === 'mission' ? 'on' : '', disabled: !air || !m, title: 'Autonomous mission' })}
          ${btn(d.id, 'set_mode', 'Operator', { args: { mode: 'manual' }, cls: opMode ? 'on' : '', disabled: !air, title: 'Operator control' })}
        </div>
        <details class="c-more cc-more" data-fold="ccParams"${(window.TAWQ_MORE || {}).ccParams ? ' open' : ''}><summary><span class="c-more-l">Flight settings</span><span class="c-more-h">Hide flight settings</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary>
        <div class="ctl-param"><label for="ctl-alt">Altitude</label><input id="ctl-alt" type="number" min="5" max="${d.limits ? d.limits.maxAlt : 120}" step="5" value="${Math.round(d.alt > 2 ? d.alt : 40)}"><span>m</span>${btn(d.id, 'set_alt', 'Set', { disabled: !air, cls: 'sm' })}</div>
        <div class="ctl-param"><label for="ctl-spd">Speed</label><input id="ctl-spd" type="number" min="2" max="20" step="1" value="12"><span>m/s</span>${btn(d.id, 'set_speed', 'Set', { disabled: !air, cls: 'sm' })}</div>
        <div class="ctl-param"><label for="ctl-wp">Waypoint</label><select id="ctl-wp" ${!m ? 'disabled' : ''} aria-label="Waypoint">${m ? m.waypoints.map((_, i) => `<option value="${i}" ${i === m.wp ? 'selected' : ''}>${i + 1} / ${m.count}</option>`).join('') : '<option>—</option>'}</select>${btn(d.id, 'waypoint', 'Go', { disabled: !m || !air, cls: 'sm' })}</div>
        </details>
      </div>
    </div>`;
}
function paintSelChip() {
  const d = sel(), el = $('dor-selchip');
  if (!d) { el.innerHTML = 'No drone selected'; $('dor-tape').innerHTML = ''; $('dor-cond').innerHTML = ''; return; }
  el.innerHTML = `<b>${esc(d.id)}</b><span class="sep"></span><span class="mono">${d.lat == null ? 'Position unavailable' : `${Math.abs(d.lat).toFixed(4)}°${d.lat >= 0 ? 'N' : 'S'}, ${Math.abs(d.lon).toFixed(4)}°${d.lon >= 0 ? 'E' : 'W'}`}</span>`;
  const h = d.hdg;
  if (h == null) $('dor-tape').innerHTML = '<span class="na">Heading unavailable</span>';
  else {
    const marks = []; for (let a = -60; a <= 60; a += 5) { const v = (Math.round(h / 5) * 5 + a + 360) % 360, x = (a - (h - Math.round(h / 5) * 5)) * 4; marks.push(`<i style="left:calc(50% + ${x}px)" class="${v % 45 === 0 ? 'big' : v % 15 === 0 ? 'mid' : ''}">${v % 45 === 0 ? `<em>${({ 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' })[v]}</em>` : ''}</i>`); }
    $('dor-tape').innerHTML = marks.join('') + `<b class="tape-v">${h}°</b>`;
  }
  $('dor-cond').innerHTML = `<span class="g-chip sm" title="Wind">${ic('wind', 15)}${d.wind ? `${d.wind.kt} kt · ${d.wind.dir}°` : 'n/a'}</span><span class="g-chip sm" title="GPS">${ic('sat', 15)}${d.gps ? esc(d.gps.fix) + (d.gps.sats ? ' · ' + d.gps.sats : '') : 'n/a'}</span><span class="g-chip sm" title="Signal">${sigIcon(d.signal, d.connected)}${d.connected ? (d.signal == null ? 'n/a' : d.signal + '%') : 'lost'}</span>`;
}
function paintCam() {
  const d = sel(), el = $('dor-cam');
  const video = d && d.camera && d.camera.video;
  if (R.view !== 'cam') { $('dor-map').hidden = false; el.hidden = true; return; }
  if (video) {
    if (el.dataset.src !== video) { el.innerHTML = `<img id="dor-video" src="${esc(video)}" alt="Live camera of ${esc(d.id)}" crossorigin="anonymous"><span class="cam-tag live">LIVE · ${esc(d.id)}</span>`; el.dataset.src = video; }
    el.hidden = false; $('dor-map').hidden = true;
  } else { el.hidden = true; $('dor-map').hidden = false; el.dataset.src = ''; }
}
function paintDets() {
  const r = cur(), dets = r ? (r.dets || []) : [];
  const open = dets.filter((x) => x.status === 'new' || x.status === 'investigating');
  $('dor-dets-n').textContent = r ? (dets.length ? `${dets.length} · ${open.length} need attention` : 'none yet') : 'select a case';
  $('dor-frame').disabled = !r || !sel();
  $('dor-dets').innerHTML = !r ? '<p class="dor-empty">Select a case to see its detections.</p>' : !dets.length ? '<p class="dor-empty">No detections. Run the camera analysis on the selected drone, or wait for the auto scan.</p>'
    : dets.slice().reverse().map((x) => `<button type="button" class="det ${x.status} ${R.detSel === x.id ? 'sel' : ''}" data-det="${esc(x.id)}">
        ${x.thumb ? `<img src="${esc(x.thumb)}" alt="">` : '<span class="det-ph"></span>'}
        <span><b>${esc(clsName(x.cls))} ${(x.conf * 100).toFixed(0)}%</b><small>${esc(x.drone)} · ${new Date(x.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small><em>${{ new: 'Needs attention', investigating: 'Investigating', dismissed: 'Not relevant', found: 'FOUND' }[x.status]}</em></span></button>`).join('');
  const x = R.detSel && dets.find((y) => y.id === R.detSel);
  const old = $('dor-detcard'); if (old) old.remove();
  if (x) {
    const d = sel(), air = d && d.state && !['landed', 'terminated'].includes(d.state);
    const card = document.createElement('div'); card.id = 'dor-detcard'; card.className = 'detcard';
    card.innerHTML = `<div class="detcard-h"><h3>${esc(clsName(x.cls))} · ${(x.conf * 100).toFixed(0)}% <small>model output (YOLO)</small></h3><button type="button" class="dbtn sq" data-detclose aria-label="Close">×</button></div>
      ${x.thumb ? `<img class="detcard-img" src="${esc(x.thumb)}" alt="Detection evidence">` : ''}
      <dl><dt>Location</dt><dd class="mono">${x.lat != null ? x.lat.toFixed(5) + ', ' + x.lon.toFixed(5) : NA}</dd><dt>Seen by</dt><dd>${esc(x.drone)} at ${new Date(x.at).toLocaleTimeString()}</dd>
      <dt>Evidence</dt><dd>${x.rid ? `<a href="#ops" data-evid="${esc(r.id)}">Open the evidence review</a>` : NA}</dd><dt>Status</dt><dd>${esc({ new: 'Needs attention — not confirmed', investigating: 'Being investigated', dismissed: 'Not relevant', found: 'Confirmed found' }[x.status])}</dd></dl>
      <p class="ctl-note">A detection is a lead, not a confirmed person. The operator decides.</p>
      <div class="ctl-grid">
        <button type="button" class="dbtn primary" data-invest="${esc(x.id)}" ${!d || !d.connected || !air || x.lat == null || x.status === 'found' ? 'disabled' : ''}>Investigate with ${esc(d ? d.id : 'drone')}</button>
        <button type="button" class="dbtn" data-backmission ${!d || !d.connected || !air || !d.mission ? 'disabled' : ''}>Return to mission</button>
        <button type="button" class="dbtn" data-dismiss="${esc(x.id)}" ${x.status === 'found' ? 'disabled' : ''}>Not relevant</button>
        <button type="button" class="dbtn found" data-found="${esc(x.id)}" ${x.status === 'found' ? 'disabled' : ''}>Mark as FOUND…</button>
      </div>`;
    document.querySelector('.dor-right').appendChild(card);
  }
}

/* ---------------- interactions ---------------- */
async function onClick(e) {
  const b = e.target.closest('button, a[data-evid]'); if (!b || b.disabled) return;
  const d = sel();
  if (b.dataset.ftab) { R.fleetTab = b.dataset.ftab; paint(); return; }
  if (b.dataset.sel) { R.sel = b.dataset.sel; R.picking = null; flyToDrone(); paint(); return; }
  if (b.dataset.open) { R.open.has(b.dataset.open) ? R.open.delete(b.dataset.open) : R.open.add(b.dataset.open); paint(); return; }
  if (b.dataset.det) { R.detSel = R.detSel === b.dataset.det ? null : b.dataset.det; const x = (cur().dets || []).find((y) => y.id === R.detSel); if (x) flyTo(x.lat, x.lon, 220); paint(); return; }
  if (b.hasAttribute('data-detclose')) { R.detSel = null; paint(); return; }
  if (b.dataset.evid) { e.preventDefault(); location.hash = '#ops'; setTimeout(() => { const s = document.querySelector(`[data-id="${b.dataset.evid}"]`); if (s) s.click(); setTimeout(() => { const v = document.getElementById('vis-card') || document.querySelector('.vision'); if (v) v.scrollIntoView({ behavior: 'smooth' }); }, 500); }, 300); return; }
  if (b.dataset.invest) return investigate(b.dataset.invest);
  if (b.hasAttribute('data-backmission')) { if (d) await send(d.id, 'set_mode', { mode: 'auto' }, 'Return to mission'); return; }
  if (b.dataset.dismiss) return setDet(b.dataset.dismiss, { status: 'dismissed' }, 'Detection marked not relevant');
  if (b.dataset.found) return confirmFound(b.dataset.found);
  if (b.dataset.pick) { R.picking = R.picking ? null : b.dataset.pick; $('dor-pickhint').hidden = !R.picking; $('dor-pickhint').textContent = 'Click the map where the drone should fly. Esc to cancel.'; paint(); return; }
  if (b.dataset.gim && d) {
    const c = d.camera || {}, p = c.pitch ?? -30, y = c.yaw ?? 0, step = 15;
    const np = b.dataset.gim === 'up' ? Math.min(30, p + step) : b.dataset.gim === 'down' ? Math.max(-90, p - step) : p;
    const ny = b.dataset.gim === 'left' ? Math.max(-180, y - step) : b.dataset.gim === 'right' ? Math.min(180, y + step) : y;
    return send(d.id, 'gimbal', { pitch: np, yaw: ny }, 'Gimbal');
  }
  if (b.dataset.zoom && d) { const z = (d.camera && d.camera.zoom) || 1; return send(d.id, 'zoom', { level: Math.max(1, Math.min(10, z + +b.dataset.zoom)) }, 'Zoom'); }
  if (b.dataset.cmd && d) {
    const cmd = b.dataset.cmd; let args = b.dataset.args ? JSON.parse(b.dataset.args) : {};
    if (cmd === 'set_alt') args = { alt: +$('ctl-alt').value };
    if (cmd === 'set_speed') args = { speed: +$('ctl-spd').value };
    if (cmd === 'waypoint') args = { index: +$('ctl-wp').value };
    const label = b.textContent.trim();
    if (cmd === 'emergency_stop') return confirmStop(d);
    if (['land', 'rth', 'takeoff'].includes(cmd)) {
      const ok = await ask(`${label} — ${d.id}`, cmd === 'takeoff' ? `${d.id} will arm its motors and climb to ${args.alt} m.` : cmd === 'land' ? `${d.id} will land where it is now${d.lat != null ? ` (${d.lat.toFixed(4)}, ${d.lon.toFixed(4)})` : ''}. Over water this means ditching.` : `${d.id} will stop its current task and fly back to its home point.`, label);
      if (!ok) return;
    }
    return send(d.id, cmd, args, label);
  }
}

/* ---------------- confirmation dialogs ---------------- */
function ask(title, body, okLabel, opts = {}) {
  return new Promise((res) => {
    const m = $('dor-modal');
    m.innerHTML = `<div class="mbox ${opts.danger ? 'danger' : ''}" role="dialog" aria-modal="true" aria-labelledby="mtitle"><h2 id="mtitle">${esc(title)}</h2><div class="mbody">${opts.html ? body : `<p>${esc(body)}</p>`}</div>
      ${opts.type ? `<label class="mtype">Type <b>${esc(opts.type)}</b> to confirm <input id="mtype" autocomplete="off"></label>` : ''}
      <div class="mact"><button type="button" class="dbtn" id="m-no">Cancel</button><button type="button" class="dbtn ${opts.danger ? 'danger' : 'primary'}" id="m-ok" ${opts.type ? 'disabled' : ''}>${esc(okLabel)}</button></div></div>`;
    m.hidden = false;
    const back = document.activeElement;
    const done = (v) => { m.hidden = true; m.innerHTML = ''; m.onkeydown = null; if (back && back.focus) back.focus(); res(v); };
    m.onkeydown = (e) => {   // keep keyboard focus inside the dialog
      if (e.key !== 'Tab') return;
      const f = [...m.querySelectorAll('button:not([disabled]),input,select,a[href]')]; if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    };
    $('m-no').onclick = () => done(false);
    $('m-ok').onclick = () => done(opts.collect ? opts.collect() : true);
    if (opts.type) { $('mtype').oninput = (e) => { $('m-ok').disabled = e.target.value.trim().toUpperCase() !== opts.type; }; $('mtype').focus(); } else $('m-ok').focus();
    m.onclick = (e) => { if (e.target === m) done(false); };
  });
}
function closeModal() { const m = $('dor-modal'); if (m && !m.hidden && $('m-no')) $('m-no').click(); if (R.picking) { R.picking = null; $('dor-pickhint').hidden = true; paint(); } }
async function confirmStop(d) {
  const ok = await ask('Emergency stop', `This turns the motors of ${d.id} OFF in flight. The drone will fall${d.alt != null ? ` from ${Math.round(d.alt)} m` : ''}. Use it only to prevent a worse accident — to stop safely use Pause or Land.`, 'Stop motors', { danger: true, type: 'STOP' });
  if (ok) send(d.id, 'emergency_stop', {}, 'Emergency stop', { confirm: 'STOP' });
}

/* ---------------- map (Cesium) ---------------- */
function loadCesium() {
  if (window.Cesium) return Promise.resolve(window.Cesium);
  if (R.loading) return R.loading;
  window.CESIUM_BASE_URL = CDN;
  R.loading = new Promise((res, rej) => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = CDN + 'Widgets/widgets.css'; document.head.appendChild(l);
    const s = document.createElement('script'); s.src = CDN + 'Cesium.js'; s.onload = () => res(window.Cesium); s.onerror = () => rej(new Error('3D engine failed to load')); document.head.appendChild(s);
  });
  return R.loading;
}
async function initMap() {
  if (R.viewer || R.mapInit) return; R.mapInit = true;
  let C; try { C = R.C = await loadCesium(); } catch (e) { $('dor-map').innerHTML = '<p class="dor-empty">The 3D map could not load (no internet?). Telemetry and controls still work.</p>'; return; }
  let tok = ''; try { tok = localStorage.getItem('tawq.ion') || ''; } catch (e) { tok = ''; }
  if (tok) C.Ion.defaultAccessToken = tok;
  const v = R.viewer = new C.Viewer('dor-map', { baseLayer: false, animation: false, timeline: false, baseLayerPicker: false, geocoder: false, homeButton: false, sceneModePicker: false,
    navigationHelpButton: false, fullscreenButton: false, infoBox: false, selectionIndicator: false, terrainProvider: new C.EllipsoidTerrainProvider() });
  v.cesiumWidget.screenSpaceEventHandler.removeInputAction(C.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);
  v.scene.globe.baseColor = C.Color.fromCssColorString('#0a2244');
  let photo = false;
  if (tok) { try { const ts = await C.createGooglePhotorealistic3DTileset(); v.scene.primitives.add(ts); v.scene.globe.show = false; photo = true; } catch (e) { photo = false; } }
  if (!photo) {
    const sat = C.ImageryLayer.fromProviderAsync(C.ArcGisMapServerImageryProvider.fromUrl('https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer'));
    sat.errorEvent.addEventListener(() => v.imageryLayers.addImageryProvider(new C.OpenStreetMapImageryProvider({ url: 'https://tile.openstreetmap.org/' }), 0));
    v.imageryLayers.add(sat);
  }
  v.camera.setView({ destination: C.Cartesian3.fromDegrees(39.0, 22.0, 900000) });
  const h = new C.ScreenSpaceEventHandler(v.scene.canvas);
  h.setInputAction((e) => {
    const picked = v.scene.pick(e.position);
    if (R.picking) {
      let cart = null; try { if (v.scene.pickPositionSupported) cart = v.scene.pickPosition(e.position); } catch (er) { cart = null; }
      if (!cart) cart = v.camera.pickEllipsoid(e.position, v.scene.globe.ellipsoid);
      if (!cart) return;
      const g = C.Cartographic.fromCartesian(cart); const la = C.Math.toDegrees(g.latitude), lo = C.Math.toDegrees(g.longitude);
      const id = R.picking; R.picking = null; $('dor-pickhint').hidden = true; paint();
      return gotoPoint(id, la, lo);
    }
    if (picked && picked.id && picked.id._tawq) {
      const t = picked.id._tawq;
      if (t.drone) { R.sel = t.drone; paint(); }
      if (t.det) { R.detSel = t.det; paint(); }
    }
  }, C.ScreenSpaceEventType.LEFT_CLICK);
  v.scene.preRender.addEventListener(camTick);
  fitCase();
  paint();
}
async function gotoPoint(id, la, lo) {
  const d = R.drones.get(id); if (!d) return;
  const alt = Math.round(d.alt > 5 ? d.alt : 40);
  const dist = d.lat != null ? Math.round(T.distM([d.lat, d.lon], [la, lo])) : null;
  const ok = await ask(`Fly ${id} to this point?`, `${la.toFixed(5)}, ${lo.toFixed(5)} at ${alt} m${dist != null ? ` · ${dist} m from the drone` : ''}. The drone leaves its mission and waits there under operator control.`, 'Fly there');
  if (ok) send(id, 'goto', { lat: la, lon: lo, alt }, 'Fly to point');
}
const icons = {};
function droneIcon(color, sel) {
  const k = color + sel; if (icons[k]) return icons[k];
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.translate(32, 32);
  if (sel) { g.beginPath(); g.arc(0, 0, 28, 0, Math.PI * 2); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.setLineDash([6, 4]); g.stroke(); g.setLineDash([]); }
  g.beginPath(); g.moveTo(0, -20); g.lineTo(14, 16); g.lineTo(0, 9); g.lineTo(-14, 16); g.closePath();
  g.fillStyle = color; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#061a36'; g.stroke();
  return (icons[k] = c.toDataURL());
}
const toneColor = (d) => (!d.connected ? '#fc8181' : { go: '#60a5fa', op: '#b794f4', warn: '#f6ad55', idle: '#a0aec0', bad: '#fc8181' }[TONE[d.state] || 'idle']);
function ent(key, make) { let e = R.ents.get(key); if (!e) { e = make(); R.ents.set(key, e); } e._seen = R.frame; return e; }
function paintMap(vis) {
  const v = R.viewer, C = R.C; if (!v) return;
  R.frame = (R.frame || 0) + 1;
  const W = (la, lo, h) => C.Cartesian3.fromDegrees(lo, la, h || 0);
  const r = cur();
  // case: last-known position and proposed / approved search area
  if (r) {
    const pl = window.TAWQ_PLAN_FOR ? window.TAWQ_PLAN_FOR(r.id) : null;
    ent('lkp:' + r.id, () => v.entities.add({ position: W(r.lat, r.lon, 1), point: { pixelSize: 12, color: C.Color.fromCssColorString('#2563eb'), outlineColor: C.Color.WHITE, outlineWidth: 2 },
      label: { text: 'Last seen · ' + r.id, font: '600 13px "IBM Plex Sans", sans-serif', fillColor: C.Color.WHITE, showBackground: true, backgroundColor: C.Color.fromCssColorString('#2563eb').withAlpha(0.85), pixelOffset: new C.Cartesian2(0, -20), disableDepthTestDistance: Number.POSITIVE_INFINITY } }));
    if (pl) {
      const ring = areaRing(pl);
      const k = 'area:' + r.id + ':' + Math.round(pl.R) + ':' + pl.datum.join(',');
      ent(k, () => v.entities.add({ polygon: { hierarchy: ring.map(([a, b]) => W(a, b)), material: C.Color.fromCssColorString('#60a5fa').withAlpha(0.10), outline: false },
        polyline: { positions: ring.concat([ring[0]]).map(([a, b]) => W(a, b, 1)), width: 2, material: new C.PolylineDashMaterialProperty({ color: C.Color.fromCssColorString('#60a5fa') }) } }));
    }
    (r.dets || []).forEach((x) => {
      if (x.lat == null) return;
      const col = x.status === 'found' ? '#68d391' : x.status === 'dismissed' ? '#a0aec0' : '#38bdf8';
      const e = ent('det:' + x.id + ':' + x.status, () => v.entities.add({ position: W(x.lat, x.lon, 1), point: { pixelSize: x.status === 'found' ? 16 : 12, color: C.Color.fromCssColorString(col), outlineColor: C.Color.WHITE, outlineWidth: 2, disableDepthTestDistance: Number.POSITIVE_INFINITY },
        label: { text: `${x.cls} ${(x.conf * 100).toFixed(0)}%${x.status === 'found' ? ' · FOUND' : ''}`, font: '600 12px "IBM Plex Sans", sans-serif', fillColor: C.Color.WHITE, showBackground: true, backgroundColor: C.Color.fromCssColorString(col).withAlpha(0.85), pixelOffset: new C.Cartesian2(0, -18), distanceDisplayCondition: new C.DistanceDisplayCondition(0, 20000), disableDepthTestDistance: Number.POSITIVE_INFINITY } }));
      e._tawq = { det: x.id };
    });
  }
  // drones, their tracks and missions
  vis.forEach((d, i) => {
    if (d.lat == null) return;
    const color = toneColor(d), isSel = d.id === R.sel;
    const e = ent('dr:' + d.id, () => v.entities.add({ billboard: { width: 34, height: 34, alignedAxis: C.Cartesian3.UNIT_Z, disableDepthTestDistance: Number.POSITIVE_INFINITY },
      label: { font: '600 12px "IBM Plex Sans", sans-serif', fillColor: C.Color.WHITE, showBackground: true, backgroundColor: C.Color.fromCssColorString('#061a36').withAlpha(0.8), pixelOffset: new C.Cartesian2(0, 26), distanceDisplayCondition: new C.DistanceDisplayCondition(0, 60000), disableDepthTestDistance: Number.POSITIVE_INFINITY } }));
    e._tawq = { drone: d.id };
    e.position = W(d.lat, d.lon, Math.max(1, d.alt || 0));
    e.billboard.image = droneIcon(color, isSel);
    e.billboard.rotation = -rad(d.hdg || 0);
    e.billboard.width = e.billboard.height = isSel ? 44 : 32;
    e.label.text = `${d.id}${d.alt != null ? ' · ' + Math.round(d.alt) + ' m' : ''}`;
    const tr = R.tracks.get(d.id);
    if (tr && tr.length > 1) {
      const te = ent('tr:' + d.id, () => v.entities.add({ polyline: { width: 2, material: C.Color.fromCssColorString(COLORS[i % COLORS.length]).withAlpha(0.85) } }));
      te.polyline.positions = tr.map(([a, b, h]) => W(a, b, h));
    }
    const m = d.mission;
    if (m && m.waypoints && m.waypoints.length) {
      const mk = 'ms:' + d.id + ':' + m.count + ':' + m.waypoints[0].join(',');
      ent(mk, () => v.entities.add({ polyline: { positions: m.waypoints.map(([a, b]) => W(a, b, 2)), width: 1.5, material: new C.PolylineDashMaterialProperty({ color: C.Color.fromCssColorString(COLORS[i % COLORS.length]).withAlpha(0.7), dashLength: 10 }) } }));
      if (m.area) ent('ma:' + mk, () => v.entities.add({ polygon: { hierarchy: m.area.map(([a, b]) => W(a, b)), material: C.Color.fromCssColorString(COLORS[i % COLORS.length]).withAlpha(0.12) } }));
    }
  });
  // what the selected drone's camera sees: ground footprint from its pose, gimbal and zoom
  const sd = sel();
  if (sd && sd.lat != null && sd.alt != null && sd.alt > 2 && sd.camera && sd.camera.pitch != null) {
    const f = frameCtx(sd), fh = f.fw * 0.75, h = rad(f.hdg);
    const c = (x, y) => T.fromXY(x * Math.cos(h) + y * Math.sin(h), -x * Math.sin(h) + y * Math.cos(h), [f.lat, f.lon]);
    const ring = [c(-f.fw / 2, fh / 2), c(f.fw / 2, fh / 2), c(f.fw / 2, -fh / 2), c(-f.fw / 2, -fh / 2)];
    const fp = ent('fp:' + sd.id, () => v.entities.add({ polygon: { material: C.Color.fromCssColorString('#60a5fa').withAlpha(0.16), outline: false },
      polyline: { width: 1.5, material: C.Color.fromCssColorString('#93c5fd') } }));
    fp.polygon.hierarchy = new C.PolygonHierarchy(ring.map(([a1, b1]) => W(a1, b1, 0.5)));
    fp.polyline.positions = ring.concat([ring[0]]).map(([a1, b1]) => W(a1, b1, 1));
    const ray = ent('ray:' + sd.id, () => v.entities.add({ polyline: { width: 1.2, material: new C.PolylineDashMaterialProperty({ color: C.Color.fromCssColorString('#93c5fd').withAlpha(0.8), dashLength: 8 }) } }));
    ray.polyline.positions = [W(sd.lat, sd.lon, sd.alt), W(f.lat, f.lon, 0.5)];
  }
  // drop what no longer exists
  for (const [k, e] of R.ents) if (e._seen !== R.frame) { v.entities.remove(e); R.ents.delete(k); }
  // proposed deployment preview
  if (R.deploy && R.deploy.preview) R.deploy.preview.forEach((p, i) => {
    ent('pv:' + i + ':' + p.key, () => v.entities.add({ polygon: { hierarchy: p.area.map(([a, b]) => W(a, b)), material: C.Color.fromCssColorString(COLORS[i % COLORS.length]).withAlpha(0.18) },
      polyline: { positions: p.wps.map(([a, b]) => W(a, b, 2)), width: 1.5, material: C.Color.fromCssColorString(COLORS[i % COLORS.length]) } }));
  });
}
function areaRing(pl) {
  const ax = rad(pl.dir), ux = [Math.sin(ax), Math.cos(ax)], uy = [Math.cos(ax), -Math.sin(ax)], R0 = pl.R;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => T.fromXY(a * R0 * ux[0] + c * R0 * uy[0], a * R0 * ux[1] + c * R0 * uy[1], pl.datum));
}
function flyTo(la, lo, range) {
  const v = R.viewer, C = R.C; if (!v || la == null) return;
  v.camera.flyToBoundingSphere(new C.BoundingSphere(C.Cartesian3.fromDegrees(lo, la, 0), range / 3), { offset: new C.HeadingPitchRange(0, rad(-55), range), duration: 1.8, easingFunction: C.EasingFunction.QUADRATIC_IN_OUT });
}
function flyToDrone() { const d = sel(); if (d && d.lat != null && R.view === 'map') flyTo(d.lat, d.lon, 900); }
function fitCase() {
  const r = cur(); if (!r || !R.viewer) return;
  const pl = window.TAWQ_PLAN_FOR ? window.TAWQ_PLAN_FOR(r.id) : null;
  flyTo(r.lat, r.lon, Math.max(2500, (pl ? pl.R : 1000) * 4));
}
/* camera view for a drone without video: the 3D map seen from the drone's pose — labelled as a simulated view */
function camTick() {
  const v = R.viewer, C = R.C, d = sel();
  const simView = R.view === 'cam' && d && !(d.camera && d.camera.video) && d.lat != null;
  const tag = $('dor-camtag');
  if (!simView) { if (tag) tag.remove(); if (R.camWas) { R.camWas = false; v.camera.frustum.fov = rad(60); } return; }
  R.camWas = true;
  const cam = d.camera || {}, zoom = cam.zoom || 1, hf = cam.hfov || 73.7;
  v.camera.frustum.fov = rad(Math.max(6, hf / zoom));
  v.camera.setView({ destination: C.Cartesian3.fromDegrees(d.lon, d.lat, Math.max(2, (d.alt || 0) + 0.5)), orientation: { heading: rad((d.hdg || 0) + (cam.yaw || 0)), pitch: rad(cam.pitch == null ? -30 : cam.pitch), roll: 0 } });
  if (!tag) { const t = document.createElement('span'); t.id = 'dor-camtag'; t.className = 'cam-tag sim'; t.textContent = d.source === 'sim' ? 'SIMULATED VIEW — map seen from the drone pose, not a camera' : 'NO VIDEO STREAM — map seen from the drone pose'; $('dor-map').parentElement.appendChild(t); }
}

/* ---------------- detections ---------------- */
function frameCtx(d) {
  /* ground point the camera is looking at, from the drone pose and gimbal (flat-sea approximation) */
  const cam = d.camera || {}, pitch = cam.pitch == null ? -90 : cam.pitch, alt = Math.max(5, d.alt || 0);
  const off = pitch <= -85 ? 0 : Math.min(alt * Math.tan(rad(90 + pitch)), 600);
  const hdg = ((d.hdg || 0) + (cam.yaw || 0) + 360) % 360;
  const [la, lo] = T.fromXY(off * Math.sin(rad(hdg)), off * Math.cos(rad(hdg)), [d.lat, d.lon]);
  const slant = Math.hypot(alt, off), fw = 2 * slant * Math.tan(rad((cam.hfov || 73.7) / 2)) / (cam.zoom || 1);
  return { drone: d.id, lat: la, lon: lo, hdg, fw: Math.round(fw), given: true };
}
async function analyseFrame(auto) {
  const d = sel(), r = cur();
  if (!d || !r) return;
  if (d.lat == null) { T.toast(`${d.id} has no GPS position — the detection could not be placed on the map.`, 'err'); }
  const img = $('dor-video');
  if (img && img.naturalWidth) {
    try {
      const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d').drawImage(img, 0, 0);
      const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.9));
      if (blob) return runDetection(new File([blob], `${d.id}-${Date.now()}.jpg`, { type: 'image/jpeg' }));
    } catch (e) { /* the stream is on another origin without CORS: fall back to a file */ }
  }
  if (d.source === 'sim') {
    /* a simulated drone has no camera: use the test frames in the "frames" folder, labelled as such */
    try {
      R.fi = (R.fi ?? -1) + 1;
      const res = await fetch('api/room/frame?i=' + R.fi, { cache: 'no-store' });
      if (res.ok) {
        const name = res.headers.get('X-Frame-Name') || 'frame.jpg', b = await res.blob();
        T.toast(`Test frame "${name}" analysed as ${d.id}'s camera (simulation).`);
        return runDetection(new File([b], name, { type: b.type || 'image/jpeg' }));
      }
    } catch (e) { /* no frames folder */ }
  }
  if (auto) { stopAuto(); T.toast('No camera frame available — auto analysis stopped. Add test images to the "frames" folder or connect a video stream.', 'err'); return; }
  $('dor-file').click();
}
async function runDetection(file) {
  const d = sel(), r = cur(), V = window.TAWQ_VISION;
  if (!d || !r || !V) return;
  if (R.detBusy) return; R.detBusy = true;
  $('dor-frame').disabled = true; $('dor-frame').innerHTML = '<span class="spin"></span>Running YOLO…';
  try {
    const ctx = d.lat != null ? frameCtx(d) : null;
    const out = await V.analyze(T.store.get(r.id) || r, file, ctx, { frame: ctx ? { lat: ctx.lat, lon: ctx.lon, hdg: ctx.hdg, fw: ctx.fw, given: true } : null });
    if (!out.ok) { T.toast(out.error || 'Detection failed', 'err'); return; }
    const rel = (out.pins || (out.result && out.result.detections || []).map((x) => ({ id: x.id, cls: x.class, conf: +(x.confidence || 0).toFixed(2), bbox: x.bbox, lat: null, lon: null })))
      .filter((p) => p.conf >= 0.25);   // every class of the marine model (swimmer, boat, jet ski, life-saving gear, buoy) is a lead for the operator
    if (!rel.length) { T.toast(`${d.id}: nothing relevant found in this frame.`); return; }
    const thumbs = await crops(out.img, rel);
    const now = Date.now(), cur0 = T.store.get(r.id) || r;
    const add = rel.map((p, i) => ({ id: `D${now.toString(36)}${i}`, cls: p.cls, conf: p.conf, lat: p.lat, lon: p.lon, drone: d.id, at: now, rid: out.rid || null, thumb: thumbs[i] || null, status: 'new' }));
    await T.pushUpdate(cur0, { by: 'system', s: cur0.status, note: `${d.id} camera: ${add.map((x) => `${x.cls} ${(x.conf * 100).toFixed(0)}%`).join(', ')} — needs operator attention` }, { dets: [...(cur0.dets || []), ...add] });
    R.detSel = add[0].id;
    T.toast(`⚠ ${add.length} detection${add.length > 1 ? 's' : ''} from ${d.id} need your attention.`, 'err');
    try { navigator.vibrate && navigator.vibrate(200); } catch (e) { /* */ }
    if (add[0].lat != null) flyTo(add[0].lat, add[0].lon, 250);
  } finally {
    R.detBusy = false; $('dor-frame').innerHTML = 'Analyse camera frame'; paint();
  }
}
/* small evidence crops from the model's own bounding boxes */
async function crops(url, pins) {
  if (!url) return [];
  try {
    const im = new Image(); im.src = url; await im.decode();
    return pins.map((p) => {
      const b = p.bbox; if (!b) return null;
      const pad = 0.6, w = b[2] - b[0], h = b[3] - b[1], cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, s = Math.max(w, h) * (1 + pad) + 24;
      const c = document.createElement('canvas'); c.width = c.height = 160;
      c.getContext('2d').drawImage(im, Math.max(0, cx - s / 2), Math.max(0, cy - s / 2), s, s, 0, 0, 160, 160);
      return c.toDataURL('image/jpeg', 0.78);
    });
  } catch (e) { return []; }
}
function startAuto() { stopAuto(); R.auto = setInterval(() => { if (R.on && !R.detBusy) analyseFrame(true); }, 8000); analyseFrame(true); }
function stopAuto() { if (R.auto) clearInterval(R.auto); R.auto = null; const a = $('dor-auto'); if (a) a.checked = false; }
async function setDet(id, patch, note) {
  const r = cur(); if (!r) return;
  const dets = (r.dets || []).map((x) => (x.id === id ? { ...x, ...patch } : x));
  await T.pushUpdate(r, { by: 'operator', s: r.status, note: `${note} (${id})` }, { dets });
  paint();
}
/* Phase 4: the operator takes the drone to the detection and looks closer — every step is acknowledged by the drone */
async function investigate(id) {
  const r = cur(), d = sel(), x = r && (r.dets || []).find((y) => y.id === id);
  if (!x || !d) return;
  const ok = await ask(`Investigate with ${d.id}?`, `${d.id} leaves its mission, flies to ${x.lat.toFixed(5)}, ${x.lon.toFixed(5)} at 30 m and points its camera down. You then control it. "Return to mission" sends it back.`, 'Investigate');
  if (!ok) return;
  const r1 = await send(d.id, 'goto', { lat: x.lat, lon: x.lon, alt: 30 }, 'Fly to detection');
  if (!r1.ok) return;
  await send(d.id, 'gimbal', { pitch: -90, yaw: 0 }, 'Camera down');
  await send(d.id, 'zoom', { level: 3 }, 'Zoom 3×');
  await setDet(id, { status: 'investigating', by: d.id }, `Operator investigating with ${d.id}`);
  setView('cam');
}
/* Phase 5: only the operator can confirm a person was found */
async function confirmFound(id) {
  const r = cur(), d = sel(), x = r && (r.dets || []).find((y) => y.id === id);
  if (!x) return;
  const res = await ask('Confirm: person found', `<p>Record <b>${esc(x.cls)}</b> at <span class="mono">${x.lat != null ? x.lat.toFixed(5) + ', ' + x.lon.toFixed(5) : 'unknown position'}</span> as the missing person FOUND for ${esc(r.id)}?</p>
    <label class="mchk"><input type="checkbox" id="m-conf"> The rescue team has confirmed this person visually</label>
    <fieldset class="mnext"><legend>Then ${esc(d ? d.id : 'the drone')} should</legend>
      <label><input type="radio" name="m-next" value="hold" checked> Stay over the person (hold position)</label>
      <label><input type="radio" name="m-next" value="rth"> Return home</label>
      <label><input type="radio" name="m-next" value="resume"> Continue the search mission</label></fieldset>`, 'Record as FOUND', { html: true, collect: () => ($('m-conf').checked ? (document.querySelector('input[name="m-next"]:checked') || {}).value || 'hold' : null) });
  if (!res) { if (res === null) T.toast('Not recorded — the rescue team confirmation box was not ticked.', 'err'); return; }
  const dets = (r.dets || []).map((y) => (y.id === id ? { ...y, status: 'found', foundAt: Date.now() } : y));
  await T.pushUpdate(r, { by: 'operator', s: 'found', note: `FOUND — ${x.cls} confirmed by the rescue team at ${x.lat != null ? x.lat.toFixed(5) + ', ' + x.lon.toFixed(5) : 'unknown position'} (detection ${id}, ${x.drone})` },
    { status: 'found', dets, foundAt: Date.now(), foundLat: x.lat, foundLon: x.lon });
  T.toast(`${r.id} marked FOUND.`);
  if (d && d.connected && d.state && !['landed', 'terminated'].includes(d.state)) {
    if (res === 'hold') await send(d.id, 'hold', {}, 'Hold over person');
    else if (res === 'rth') await send(d.id, 'rth', {}, 'Return home');
    else await send(d.id, 'set_mode', { mode: 'auto' }, 'Continue mission');
  }
  paint();
}

/* ---------------- Phase 1: deployment ---------------- */
function strips(pl, n) {
  /* split the approved search area into n non-overlapping strips, each flown as a lawn-mower pattern */
  const ax = rad(pl.dir), ux = [Math.sin(ax), Math.cos(ax)], uy = [Math.cos(ax), -Math.sin(ax)];
  const P = (a, c) => T.fromXY(a * ux[0] + c * uy[0], a * ux[1] + c * uy[1], pl.datum);
  const R0 = pl.R, S = Math.max(20, pl.S || pl.fw || 60), w = (2 * R0) / n;
  return [...Array(n)].map((_, k) => {
    const c0 = -R0 + k * w, c1 = c0 + w, wps = []; let dir = k % 2 ? 1 : -1;
    for (let c = c0 + S / 2; c <= c1 - S / 4 + 1e-6; c += S) { wps.push(P(-R0 * dir, c), P(R0 * dir, c)); dir = -dir; }
    if (!wps.length) wps.push(P(-R0, (c0 + c1) / 2), P(R0, (c0 + c1) / 2));
    return { area: [P(-R0, c0), P(R0, c0), P(R0, c1), P(-R0, c1)], wps };
  });
}
const pathLen = (pts) => pts.reduce((s, p, i) => (i ? s + T.distM(pts[i - 1], p) : s), 0);
function checks(d, plan, pl, windKt) {
  const out = [], add = (ok, level, text) => out.push({ ok, level, text });
  add(d.connected, 'block', d.connected ? 'Connected' : 'Not connected');
  if (d.battery == null) add(false, 'block', 'Battery level unavailable');
  else add(d.battery >= 50, d.battery < 35 ? 'block' : 'warn', `Battery ${Math.round(d.battery)}%${d.battery < 35 ? ' — below 35%' : d.battery < 50 ? ' — below 50%' : ''}`);
  add(!!(d.gps && /3D|RTK|DGPS/.test(d.gps.fix || '')), d.gps ? 'warn' : 'block', d.gps ? `GPS ${d.gps.fix}${d.gps.sats ? ', ' + d.gps.sats + ' satellites' : ''}` : 'GPS status unavailable');
  add(!d.state || ['landed', 'hold'].includes(d.state) || (d.mission && d.mission.caseId === R.caseId), 'block', d.mission && d.mission.caseId && d.mission.caseId !== R.caseId && !['landed'].includes(d.state) ? `Busy on ${d.mission.caseId}` : 'Free for a new mission');
  if (plan && d.home) {
    const far = Math.max(...plan.wps.map((p) => T.distM(d.home, p)));
    const lim = (d.limits && d.limits.geofenceM) || 8000;
    add(far <= lim, 'block', `Farthest waypoint ${(far / 1000).toFixed(1)} km from home (geofence ${(lim / 1000).toFixed(0)} km)`);
    const metres = T.distM(d.home, plan.wps[0]) + pathLen(plan.wps) + T.distM(plan.wps[plan.wps.length - 1], d.home), mins = metres / 12 / 60;
    const left = d.timeLeftS != null ? d.timeLeftS / 60 : null;
    add(left == null || mins <= left, 'warn', `Mission ≈ ${Math.round(mins)} min${left != null ? `, battery allows ≈ ${Math.round(left)} min${mins > left ? ' — will return home before finishing' : ''}` : ''}`);
  }
  const wk = d.wind ? d.wind.kt : windKt;
  if (wk != null) add(wk <= 25, wk > 30 ? 'block' : 'warn', `Wind ${wk} kt${wk > 25 ? ' — above 25 kt' : ''}`);
  return out;
}
function openDeploy() {
  const r = cur(); if (!r) return;
  const pl = window.TAWQ_PLAN_FOR && window.TAWQ_PLAN_FOR(r.id);
  if (!pl) { T.toast('This case has no last-known position yet.', 'err'); return; }
  const cand = [...R.drones.values()].filter((d) => d.home).map((d) => ({ d, km: T.distM(d.home, pl.datum) / 1000 })).sort((a, b) => a.km - b.km).slice(0, 8);
  const pre = new Set(cand.filter((c) => c.d.connected && (c.d.battery || 0) >= 50 && (!c.d.state || c.d.state === 'landed') && c.km < 8).slice(0, 3).map((c) => c.d.id));
  R.deploy = { r, pl, cand, chosen: pre, preview: null };
  renderDeploy();
}
function renderDeploy() {
  const D = R.deploy; if (!D) return;
  const { r, pl, cand } = D;
  const ids = [...D.chosen], plans = ids.length ? strips(pl, ids.length) : [];
  D.plans = Object.fromEntries(ids.map((id, i) => [id, plans[i]]));
  D.preview = plans.map((p, i) => ({ ...p, key: ids[i] + ids.length }));
  const cond = { ...(T.defaultConditions ? T.defaultConditions(r.lat, r.lon) : {}), ...(r.cond || {}) }, windKt = cond.windKt != null ? Math.round(cond.windKt) : null;
  const rows = cand.map(({ d, km }) => {
    const on = D.chosen.has(d.id), ch = checks(d, D.plans[d.id], pl, windKt), block = ch.some((c) => !c.ok && c.level === 'block');
    return `<div class="dep-d ${on ? 'on' : ''} ${block ? 'blocked' : ''}"><label><input type="checkbox" data-depd="${esc(d.id)}" ${on ? 'checked' : ''}> <b>${esc(d.id)}</b> <small>${esc(d.base || '')} · ${km.toFixed(1)} km · ${d.battery == null ? 'battery n/a' : Math.round(d.battery) + '%'} · ${esc(STATE[d.state] || d.mode || '—')}${d.source === 'sim' ? ' · sim' : ''}</small></label>
      ${on ? `<ul class="dep-checks">${ch.map((c) => `<li class="${c.ok ? 'ok' : c.level}">${c.ok ? '✓' : c.level === 'block' ? '✕' : '!'} ${esc(c.text)}</li>`).join('')}</ul>` : ''}</div>`;
  }).join('');
  const anyBlock = ids.some((id) => checks(R.drones.get(id), D.plans[id], pl, windKt).some((c) => !c.ok && c.level === 'block'));
  const area = ((2 * pl.R) ** 2 / 1e6).toFixed(2);
  const m = $('dor-modal');
  m.innerHTML = `<div class="mbox wide" role="dialog" aria-modal="true" aria-labelledby="dep-t">
    <h2 id="dep-t">Deploy drones · ${esc(r.id)}</h2>
    <div class="dep-grid">
      <div><h3>Search assignment</h3>
        <dl class="kv2"><dt>Last seen</dt><dd class="mono">${r.lat.toFixed(5)}, ${r.lon.toFixed(5)}</dd><dt>Area</dt><dd>${area} km² · ${(2 * pl.R / 1000).toFixed(1)} km square, drifting ${Math.round(pl.dir)}°</dd>
        <dt>Track spacing</dt><dd>${Math.round(pl.S || pl.fw)} m</dd><dt>Plan</dt><dd>${pl.approved ? 'Approved in the Operations Deck' : '<b class="warnt">Proposed — not yet approved</b>'}</dd>
        <dt>Environment</dt><dd>${windKt != null ? `Wind ${windKt} kt` : 'Wind unavailable'}${cond.waveM != null ? ` · waves ${cond.waveM} m` : ''}</dd></dl>
        <p class="ctl-note">Each selected drone gets its own strip of the area — no two drones are given the same water.</p></div>
      <div><h3>Available drones</h3><div class="dep-list">${rows || '<p class="dor-empty">No drones near this case.</p>'}</div></div>
    </div>
    <div class="dep-status" id="dep-status"></div>
    <div class="mact"><button type="button" class="dbtn" id="dep-no">Cancel</button><button type="button" class="dbtn primary" id="dep-go" ${!ids.length || anyBlock || !pl.approved ? 'disabled' : ''}>${!pl.approved ? 'Approve the search area in the Operations Deck first' : !ids.length ? 'Select at least one drone' : anyBlock ? 'Fix the ✕ checks first' : `Deploy ${ids.length} drone${ids.length > 1 ? 's' : ''}`}</button></div></div>`;
  m.hidden = false;
  m.querySelectorAll('[data-depd]').forEach((c) => (c.onchange = () => { c.checked ? D.chosen.add(c.dataset.depd) : D.chosen.delete(c.dataset.depd); renderDeploy(); paint(); }));
  $('dep-no').onclick = () => { R.deploy = null; m.hidden = true; paint(); };
  $('dep-go').onclick = () => deploy(ids);
  paint();
  flyTo(pl.datum[0], pl.datum[1], Math.max(3000, pl.R * 4.5));
}
async function deploy(ids) {
  const D = R.deploy; if (!D) return;
  const ok = await new Promise((res) => {
    const s = $('dep-status'); s.innerHTML = `<p><b>Confirm:</b> ${ids.length} drone${ids.length > 1 ? 's' : ''} will take off and fly the search for ${esc(D.r.id)}.</p><div class="mact"><button type="button" class="dbtn" id="dep-c-no">Back</button><button type="button" class="dbtn primary" id="dep-c-ok">Yes, deploy</button></div>`;
    $('dep-c-no').onclick = () => { s.innerHTML = ''; res(false); }; $('dep-c-ok').onclick = () => res(true);
  });
  if (!ok) return;
  $('dep-go').disabled = true;
  const s = $('dep-status'), line = (id, t, cls) => { let p = s.querySelector(`[data-l="${id}"]`); if (!p) { p = document.createElement('p'); p.dataset.l = id; s.appendChild(p); } p.className = cls || ''; p.innerHTML = `<b>${esc(id)}</b> ${t}`; };
  s.innerHTML = '';
  const done = [];
  for (const id of ids) {
    const p = D.plans[id], alt = 40;
    line(id, '<span class="spin"></span>uploading mission…');
    const up = await api(encodeURIComponent(id) + '/mission', { waypoints: p.wps.map(([a, b]) => [a, b, alt]), meta: { caseId: D.r.id, label: `${D.r.id} strip ${ids.indexOf(id) + 1}/${ids.length}`, area: p.area } });
    if (!up.ok) { line(id, `mission ${esc(up.status)} — ${esc(up.detail || '')}`, 'bad'); continue; }
    line(id, '<span class="spin"></span>mission accepted, starting…');
    const st = await api(encodeURIComponent(id) + '/command', { cmd: 'start_mission', args: {} });
    if (!st.ok) { line(id, `start ${esc(st.status)} — ${esc(st.detail || '')}`, 'bad'); continue; }
    line(id, `✓ ${esc(st.detail || 'started')}`, 'ok'); done.push(id);
  }
  if (done.length) {
    const r = T.store.get(D.r.id) || D.r;
    await T.pushUpdate(r, { by: 'operator', s: ['new', 'confirmed'].includes(r.status) ? 'searching' : r.status, note: `Drones deployed from the Operations Room: ${done.join(', ')}` }, ['new', 'confirmed', 'dispatched'].includes(r.status) ? { status: 'searching' } : {});
    R.sel = done[0];
  }
  const s2 = document.createElement('div'); s2.className = 'mact'; s2.innerHTML = '<button type="button" class="dbtn primary" id="dep-close">Close</button>'; s.appendChild(s2);
  $('dep-close').onclick = () => { R.deploy = null; $('dor-modal').hidden = true; paint(); };
}
})();
