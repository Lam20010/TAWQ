/* TAWQ 3D drone view: the selected case's live drone search in Google photorealistic 3D (CesiumJS).
   It draws the same deterministic simulation as the dashboard (T.simModel + T.simClock), so every screen shows
   the same drones, search area, drifting target, boats and detections at the same moment. Cesium loads only
   when this page is first opened. */
{
const T = window.TAWQ, $ = (id) => document.getElementById(id), esc = T.esc;
const CDN = 'https://cdn.jsdelivr.net/npm/cesium@1.123.0/Build/Cesium/';
const DCOL = ['#4fa3f7', '#9fd0ff', '#1e6be6', '#cfe6ff'];   // one blue family; drones are also named on the map and in the fleet list
const rad = (d) => d * Math.PI / 180;
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
const F = { C: null, viewer: null, loading: null, on: false, r: null, mdl: null, key: '', ents: [], view: 'overview', drone: 0,
  style: store('tawq.fly.style') || 'photo', tileset: null, seaH: 0, baseH: 0, list: [], boxes: [],
  look: { yaw: 0, pitch: -45, fov: 60 }, topH: 1, track: false, det: true, trails: true, night: null, thermal: null, drops: [], dropEnts: [] };

/* ---------- small glTF models built in code (no files to host) ---------- */
function Mesh() { this.m = {}; }
Mesh.prototype.tri = function (k, a, b, c, ctr) {
  const u = [b[0]-a[0], b[1]-a[1], b[2]-a[2]], v = [c[0]-a[0], c[1]-a[1], c[2]-a[2]];
  let n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]]; const L = Math.hypot(...n) || 1; n = n.map((x) => x / L);
  const g = [(a[0]+b[0]+c[0])/3-ctr[0], (a[1]+b[1]+c[1])/3-ctr[1], (a[2]+b[2]+c[2])/3-ctr[2]];
  if (n[0]*g[0]+n[1]*g[1]+n[2]*g[2] < 0) { [b, c] = [c, b]; n = n.map((x) => -x); }
  const M = this.m[k] || (this.m[k] = { p: [], n: [] });
  for (const q of [a, b, c]) { M.p.push(q[0], q[2], -q[1]); M.n.push(n[0], n[2], -n[1]); }
};
Mesh.prototype.quad = function (k, a, b, c, d, ctr) { this.tri(k, a, b, c, ctr); this.tri(k, a, c, d, ctr); };
Mesh.prototype.box = function (k, c, s, rz = 0) {
  const co = Math.cos(rz), si = Math.sin(rz), P = [];
  for (let i = 0; i < 8; i++) { const x = s[0]/2*(i&1?1:-1), y = s[1]/2*(i&2?1:-1), z = s[2]/2*(i&4?1:-1); P.push([c[0]+x*co-y*si, c[1]+x*si+y*co, c[2]+z]); }
  for (const f of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5]]) this.quad(k, P[f[0]], P[f[1]], P[f[2]], P[f[3]], c);
};
Mesh.prototype.cyl = function (k, c, r, h, axis = 'z', seg = 18) {
  const pt = (a, z) => { const x = r*Math.cos(a), y = r*Math.sin(a); return axis === 'z' ? [c[0]+x, c[1]+y, c[2]+z] : [c[0]+z, c[1]+x, c[2]+y]; };
  const top = axis === 'z' ? [c[0], c[1], c[2]+h/2] : [c[0]+h/2, c[1], c[2]], bot = axis === 'z' ? [c[0], c[1], c[2]-h/2] : [c[0]-h/2, c[1], c[2]];
  for (let i = 0; i < seg; i++) { const a0 = 2*Math.PI*i/seg, a1 = 2*Math.PI*(i+1)/seg;
    this.quad(k, pt(a0,-h/2), pt(a1,-h/2), pt(a1,h/2), pt(a0,h/2), c); this.tri(k, top, pt(a0,h/2), pt(a1,h/2), c); this.tri(k, bot, pt(a1,-h/2), pt(a0,-h/2), c); }
};
Mesh.prototype.sphere = function (k, c, r, sz = 1) {
  const S = 14, R = 8, p = (i, j) => { const t = Math.PI*j/R, f = 2*Math.PI*i/S; return [c[0]+r*Math.sin(t)*Math.cos(f), c[1]+r*Math.sin(t)*Math.sin(f), c[2]+r*sz*Math.cos(t)]; };
  for (let i = 0; i < S; i++) for (let j = 0; j < R; j++) this.quad(k, p(i,j), p(i+1,j), p(i+1,j+1), p(i,j+1), c);
};
Mesh.prototype.uri = function (cols) {
  const names = Object.keys(this.m), views = [], acc = [], prims = [], parts = []; let off = 0;
  names.forEach((nm, i) => {
    const P = new Float32Array(this.m[nm].p), N = new Float32Array(this.m[nm].n), mn = [1e9,1e9,1e9], mx = [-1e9,-1e9,-1e9];
    for (let k = 0; k < P.length; k += 3) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], P[k+a]); mx[a] = Math.max(mx[a], P[k+a]); }
    for (const [arr, pos] of [[P, 1], [N, 0]]) { views.push({ buffer: 0, byteOffset: off, byteLength: arr.byteLength, target: 34962 });
      acc.push(Object.assign({ bufferView: views.length-1, componentType: 5126, count: arr.length/3, type: 'VEC3' }, pos ? { min: mn, max: mx } : {})); parts.push(new Uint8Array(arr.buffer)); off += arr.byteLength; }
    prims.push({ attributes: { POSITION: acc.length-2, NORMAL: acc.length-1 }, material: i, mode: 4 });
  });
  const all = new Uint8Array(off); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
  let bin = ''; for (let i = 0; i < all.length; i += 8192) bin += String.fromCharCode.apply(null, all.subarray(i, i+8192));
  const g = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: prims }],
    materials: names.map((nm) => { const c = cols[nm]; return { pbrMetallicRoughness: { baseColorFactor: [c[0], c[1], c[2], 1], metallicFactor: c[3] || 0, roughnessFactor: c[4] ?? 0.55 }, emissiveFactor: c[5] ? [c[0], c[1], c[2]] : [0,0,0], doubleSided: true }; }),
    accessors: acc, bufferViews: views, buffers: [{ byteLength: off, uri: 'data:application/octet-stream;base64,' + btoa(bin) }] };
  return 'data:model/gltf+json;base64,' + btoa(JSON.stringify(g));
};
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
function droneModel(accent) {
  const m = new Mesh();
  m.box('body', [0,0,0], [0.42,0.26,0.12]); m.box('shell', [0.02,0,0.08], [0.3,0.2,0.05]);
  for (const a of [Math.PI/4, -Math.PI/4, 3*Math.PI/4, -3*Math.PI/4]) {
    m.box('body', [0.16*Math.cos(a), 0.16*Math.sin(a), 0.02], [0.36,0.035,0.03], a);
    const x = 0.33*Math.cos(a), y = 0.33*Math.sin(a); m.cyl('motor', [x, y, 0.05], 0.035, 0.06); m.cyl('prop', [x, y, 0.085], 0.17, 0.006, 'z', 24);
  }
  m.sphere('lens', [0.17,0,-0.1], 0.055);
  for (const s of [-1, 1]) { m.box('body', [0,s*0.12,-0.12], [0.34,0.02,0.02]); m.box('body', [0.08,s*0.11,-0.08], [0.02,0.02,0.08]); m.box('body', [-0.08,s*0.11,-0.08], [0.02,0.02,0.08]); }
  m.box('ledR', [0.22,0.08,0], [0.02,0.03,0.02]); m.box('ledG', [0.22,-0.08,0], [0.02,0.03,0.02]); m.box('acc', [-0.215,0,0], [0.01,0.18,0.06]);
  return m.uri({ body: [0.08,0.085,0.1,0.2,0.45], shell: [0.84,0.86,0.88,0.1,0.35], motor: [0.2,0.2,0.22,0.6,0.4], prop: [0.55,0.57,0.6,0,0.3],
    lens: [0.02,0.02,0.03,0.3,0.1], ledR: [1,0.1,0.1,0,0.5,1], ledG: [0.1,1,0.3,0,0.5,1], acc: [...hex(accent), 0, 0.4, 1] });
}
function swimmerModel(vest) {
  const m = new Mesh();
  m.cyl('suit', [0,0,-0.04], 0.17, 0.62, 'x'); m.sphere('skin', [0.42,0,0.02], 0.11); m.sphere('hair', [0.44,0,0.06], 0.105, 0.6);
  for (const s of [-1, 1]) { m.box('skin', [0.3, s*0.34, -0.01], [0.5,0.07,0.07], s*0.55); m.box('suit', [-0.55, s*0.1, -0.12], [0.6,0.11,0.1]); }
  return m.uri({ suit: vest ? [1,0.42,0.04,0,0.5] : [0.06,0.07,0.12,0,0.6], skin: [0.55,0.36,0.24,0,0.5], hair: [0.05,0.04,0.03,0,0.7] });
}
function boatModel() {
  const m = new Mesh();
  m.box('hull', [0,0,0.2], [6,2.2,0.8]); m.box('hull', [3.3,0,0.3], [1.2,1.2,0.6]); m.box('deck', [-0.2,0,0.62], [5.6,2,0.05]);
  m.box('cabin', [0.4,0,1.1], [1.8,1.7,0.9]); m.box('glass', [1.32,0,1.2], [0.05,1.5,0.5]); m.box('motor', [-3.15,0,0.4], [0.4,0.5,0.9]);
  return m.uri({ hull: [0.93,0.94,0.95,0,0.3], deck: [0.6,0.48,0.32,0,0.8], cabin: [0.96,0.96,0.96,0,0.4], glass: [0.05,0.12,0.18,0.5,0.05], motor: [0.1,0.1,0.1,0.3,0.4] });
}
function jetskiModel() { const m = new Mesh(); m.box('h', [0,0,0.2], [3,1.15,0.5]); m.box('s', [-0.3,0,0.55], [1.1,0.4,0.25]); return m.uri({ h: [0.96,0.77,0.26,0,0.35], s: [0.05,0.05,0.06,0,0.7] }); }
function buoyModel() { const m = new Mesh(); m.sphere('b', [0,0,0.15], 0.45); m.cyl('p', [0,0,0.8], 0.04, 0.9); return m.uri({ b: [1,0.35,0.08,0,0.45], p: [0.2,0.2,0.2,0.4,0.5] }); }
let MODELS = null;
const models = () => MODELS || (MODELS = { drone: DCOL.map(droneModel), swim: swimmerModel(false), swimVest: swimmerModel(true), boat: boatModel(), jetski: jetskiModel(), buoy: buoyModel() });

/* ---------- elevation for the basic map (AWS Terrain Tiles, Terrarium encoding, no key) ---------- */
const DEM = new Map();
function demTile(z, x, y) {
  const k = z + '/' + x + '/' + y;
  if (!DEM.has(k)) DEM.set(k, new Promise((res) => {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, 256, 256).data, h = new Float32Array(65536); for (let i = 0; i < 65536; i++) h[i] = d[i*4]*256 + d[i*4+1] + d[i*4+2]/256 - 32768; res(h); } catch (e) { res(null); } };
    img.onerror = () => res(null); img.src = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
  }));
  return DEM.get(k);
}
const bil = (t, px, py) => { px = Math.min(255, Math.max(0, px)); py = Math.min(255, Math.max(0, py)); const x0 = Math.min(254, Math.floor(px)), y0 = Math.min(254, Math.floor(py)), fx = px - x0, fy = py - y0;
  return (t[y0*256+x0]*(1-fx) + t[y0*256+x0+1]*fx)*(1-fy) + (t[(y0+1)*256+x0]*(1-fx) + t[(y0+1)*256+x0+1]*fx)*fy; };
async function rawAt(lat, lon) {
  const n = 2 ** 14, xf = (lon + 180) / 360 * n, r = rad(lat), yf = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n;
  const tx = Math.floor(xf), ty = Math.floor(yf), t = await demTile(14, tx, ty); return t ? bil(t, (xf - tx) * 256 - 0.5, (yf - ty) * 256 - 0.5) : null;
}
function terrainProvider(C) {
  const N = 65;
  return new C.CustomHeightmapTerrainProvider({ width: N, height: N, tilingScheme: new C.WebMercatorTilingScheme(), callback: async (x, y, level) => {
    let z = level, tx = x, ty = y, sub = 1, ox = 0, oy = 0;
    if (z > 14) { const d = z - 14; sub = 1 << d; tx = x >> d; ty = y >> d; ox = x - (tx << d); oy = y - (ty << d); z = 14; }
    const t = await demTile(z, tx, ty), out = new Float32Array(N * N); if (!t) return out;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) out[r*N + c] = Math.max(0, bil(t, (ox + c/(N-1)) / sub * 256 - 0.5, (oy + r/(N-1)) / sub * 256 - 0.5));
    return out;
  } });
}

/* ---------- engine ---------- */
function loadCesium() {
  if (window.Cesium) return Promise.resolve(window.Cesium);
  if (F.loading) return F.loading;
  window.CESIUM_BASE_URL = CDN;
  F.loading = new Promise((res, rej) => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = CDN + 'Widgets/widgets.css'; document.head.appendChild(l);
    const s = document.createElement('script'); s.src = CDN + 'Cesium.js'; s.onload = () => res(window.Cesium); s.onerror = () => rej(new Error('engine')); document.head.appendChild(s);
  });
  return F.loading;
}
/* Cesium ion token: from the server setting TAWQ_ION_TOKEN, or pasted once on this page (kept in this browser only). */
async function ionToken() {
  const own = store('tawq.ion'); if (own) return own;
  try { const r = await fetch('api/config', { cache: 'no-store' }); if (r.ok) { const j = await r.json(); if (j.ionToken) return j.ionToken; } } catch (e) { /* offline */ }
  return '';
}
async function initViewer() {
  if (F.viewer) return;
  const C = F.C = await loadCesium();
  const tok = await ionToken();
  if (tok) C.Ion.defaultAccessToken = tok;
  const photo = F.style === 'photo' && !!tok;
  if (F.style === 'photo' && !tok) $('fly-key').hidden = false;
  const v = F.viewer = new C.Viewer('fly-map', { baseLayer: false, animation: false, timeline: false, baseLayerPicker: false, geocoder: false, homeButton: false, sceneModePicker: false,
    navigationHelpButton: false, fullscreenButton: false, infoBox: false, selectionIndicator: false, terrainProvider: photo ? undefined : terrainProvider(C), shadows: true,
    terrainShadows: C.ShadowMode.RECEIVE_ONLY, contextOptions: { webgl: { preserveDrawingBuffer: true } } });
  v.cesiumWidget.screenSpaceEventHandler.removeInputAction(C.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);
  const sc = v.scene; sc.globe.enableLighting = true; sc.globe.depthTestAgainstTerrain = true; sc.globe.baseColor = C.Color.fromCssColorString('#7fb3d5');
  sc.shadowMap.softShadows = true; sc.shadowMap.maximumDistance = 3000;
  sc.screenSpaceCameraController.minimumZoomDistance = 3;
  sc.backgroundColor = C.Color.fromCssColorString('#cfe3f3');
  v.clock.currentTime = C.JulianDate.now(); v.clock.shouldAnimate = true;   // real sun position
  if (photo) {
    try { F.tileset = await C.createGooglePhotorealistic3DTileset(); F.tileset.maximumScreenSpaceError = 8; sc.primitives.add(F.tileset); sc.globe.show = false; }
    catch (e) { console.error('Google 3D failed:', e); F.tileset = null; v.terrainProvider = terrainProvider(C); T.toast('Google 3D unavailable (' + ((e && e.message) || e) + '). Showing the basic 3D map.'); }
  }
  if (!F.tileset) {
    const sat = C.ImageryLayer.fromProviderAsync(C.ArcGisMapServerImageryProvider.fromUrl('https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer'));
    sat.errorEvent.addEventListener(() => v.imageryLayers.addImageryProvider(new C.OpenStreetMapImageryProvider({ url: 'https://tile.openstreetmap.org/' }), 0));
    v.imageryLayers.add(sat);
  }
  sc.preRender.addEventListener(cameraTick);
  sc.postRender.addEventListener(overlayTick);
  lookControls();
  v.camera.setView({ destination: C.Cartesian3.fromDegrees(44.5, 23.5, 3800000) });
}

/* ---------- the mission in 3D ---------- */
const simT = () => (F.r && F.r.sim ? T.simClock(F.r.sim) : 0);
const W = (lat, lon, h) => F.C.Cartesian3.fromDegrees(lon, lat, h);
function droneState(d, t) {
  const m = F.mdl, p = m.p, ps = m.posAt(d, t), [la, lo] = m.toLL(ps.xy), home = d.seg[0].a;
  const dh = Math.hypot(ps.xy[0] - home[0], ps.xy[1] - home[1]), cruise = F.seaH + p.alt, ground = F.baseH + 0.4;
  let f = Math.min(1, Math.max(0, (t * 4) / Math.max(10, cruise - ground)));
  if (ps.mode === 'rtb' || ps.mode === 'landed') f = Math.min(f, Math.max(0, Math.min(1, (dh - 5) / 140)));
  if (ps.mode === 'landed') f = 0;
  return { la, lo, h: ground + (cruise - ground) * f, hdg: ps.hdg, mode: ps.mode, xy: ps.xy };
}
async function sampleHeights() {
  const C = F.C, p = F.mdl.p; F.seaH = 0; F.baseH = 0;
  if (F.tileset) {
    try { const r = await F.viewer.scene.sampleHeightMostDetailed([C.Cartographic.fromDegrees(p.datum[1], p.datum[0]), C.Cartographic.fromDegrees(p.base[1], p.base[0])]);
      if (Number.isFinite(r[0].height)) F.seaH = r[0].height; F.baseH = Number.isFinite(r[1].height) ? Math.max(F.seaH, r[1].height) : F.seaH; } catch (e) { console.warn(e); }
  } else { const b = await rawAt(p.base[0], p.base[1]); F.baseH = Math.max(0, b ?? 0); }
}
function clearMission() { if (!F.viewer) return; F.viewer.trackedEntity = undefined; F.ents.forEach((e) => F.viewer.entities.remove(e)); F.ents = []; F.dropEnts = []; (F.hitEnts || []).forEach((e) => F.viewer.entities.remove(e)); F.hitEnts = []; F.realKey = null; F.realTarget = null; (F.pinEnts || []).forEach((e) => F.viewer.entities.remove(e)); F.pinEnts = []; F.pinKey = null; }
async function buildMission(r) {
  const C = F.C, v = F.viewer, add = (o) => { const e = v.entities.add(o); F.ents.push(e); return e; };
  clearMission();
  F.r = r; F.mdl = T.simModel(r.sim); F.key = r.id + ':' + r.sim.seed; F.drops = [];
  const m = F.mdl, p = m.p, M = models(), key = F.key;
  await sampleHeights();
  if (F.key !== key) return;
  F.builtKey = key;
  const lbl = (text, col, far = 6000) => ({ text, font: '600 14px "IBM Plex Sans Arabic", sans-serif', fillColor: C.Color.fromCssColorString(col), outlineColor: C.Color.WHITE, outlineWidth: 4,
    style: C.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new C.Cartesian2(0, -26), distanceDisplayCondition: new C.DistanceDisplayCondition(0, far), disableDepthTestDistance: 3000 });
  const showTrails = new C.CallbackProperty(() => F.trails, false);
  add({ polyline: { positions: m.areaCorners.map((xy) => { const [la, lo] = m.toLL(xy); return W(la, lo, F.seaH + 1); }), width: 3, material: C.Color.fromCssColorString('#ffffff') } });
  if (r.lat != null) {
    add({ position: W(r.lat, r.lon, F.seaH + 1), point: { pixelSize: 12, color: C.Color.fromCssColorString('#e5484d'), outlineColor: C.Color.WHITE, outlineWidth: 2, disableDepthTestDistance: 3000 }, label: lbl('Last seen · ' + (r.id || ''), '#e5484d', 20000) });
    add({ polyline: { positions: [W(r.lat, r.lon, F.seaH + 1), W(p.datum[0], p.datum[1], F.seaH + 1)], width: 2, material: new C.PolylineDashMaterialProperty({ color: C.Color.fromCssColorString('#e5484d') }) } });
  }
  add({ position: W(p.base[0], p.base[1], F.baseH + 1), point: { pixelSize: 12, color: C.Color.WHITE, outlineColor: C.Color.fromCssColorString('#1f8fd6'), outlineWidth: 4, disableDepthTestDistance: 8000 }, label: lbl('Drone base · ' + p.baseName, '#1f8fd6', 40000) });
  m.drones.forEach((d, k) => {
    const col = DCOL[k % DCOL.length], cc = C.Color.fromCssColorString(col);
    add({ polyline: { show: showTrails, positions: d.wps.map((w) => { const [la, lo] = m.toLL(w.xy); return W(la, lo, F.seaH + p.alt); }), width: 1.5, material: new C.PolylineDashMaterialProperty({ color: cc.withAlpha(0.6), dashLength: 18 }) } });
    const pos = new C.CallbackProperty(() => { const s = droneState(d, simT()); return W(s.la, s.lo, s.h); }, false);
    const ori = new C.CallbackProperty(() => { const s = droneState(d, simT()), w = W(s.la, s.lo, s.h);
      return C.Transforms.headingPitchRollQuaternion(w, new C.HeadingPitchRoll(rad(s.hdg - 90), s.mode === 'landed' ? 0 : -0.1, 0)); }, false);
    let cacheT = -1, cache = [];
    const trail = new C.CallbackProperty(() => { const t = simT(), step = Math.floor(t / 4);
      if (step !== cacheT) { cacheT = step; cache = []; for (let s = 0; s <= t; s += Math.max(4, t / 400)) { const q = droneState(d, s); cache.push(W(q.la, q.lo, q.h)); } }
      const q = droneState(d, t); return cache.concat([W(q.la, q.lo, q.h)]); }, false);
    add({ polyline: { show: showTrails, positions: trail, width: 3, material: new C.PolylineGlowMaterialProperty({ glowPower: 0.18, color: cc }) } });
    d._ent = add({ position: pos, orientation: ori, viewFrom: new C.Cartesian3(-45, -45, 28), model: { uri: M.drone[k % 4], scale: 2.4, minimumPixelSize: 44, maximumScale: 600 }, label: lbl(d.id, col, 30000) });
  });
  const thermalCol = new C.CallbackProperty(() => (F.thermal ? C.Color.WHITE : C.Color.WHITE), false);
  const thermalMode = new C.CallbackProperty(() => (F.thermal ? C.ColorBlendMode.REPLACE : C.ColorBlendMode.HIGHLIGHT), false);
  m.objs.forEach((ob) => {
    if (r.sim.real && ob.target) return;   /* real-model mode: the person is only where the real model saw them */
    const pos = new C.CallbackProperty(() => { const [la, lo] = m.toLL(m.objAt(ob, simT())); return W(la, lo, F.seaH + (ob.cls === 'swimmer' ? 0.08 : 0.02)); }, false);
    const uri = ob.cls === 'boat' ? M.boat : ob.cls === 'jetski' ? M.jetski : ob.cls === 'buoy' ? M.buoy : ob.vest ? M.swimVest : M.swim;
    const hdg = rad((ob.hdg || 30) - 90), warm = ob.cls === 'swimmer';
    const e = add({ position: pos, orientation: new C.CallbackProperty(() => C.Transforms.headingPitchRollQuaternion(pos.getValue(), new C.HeadingPitchRoll(hdg, 0, 0)), false),
      model: Object.assign({ uri, scale: ob.cls === 'swimmer' ? 1.3 : 1 }, warm ? { color: thermalCol, colorBlendMode: thermalMode } : {}) });
    if (ob.target) F.targetEnt = e;
  });
  if (m.firstHit) {
    const ob = m.objs.find((o) => o.id === m.firstHit.obj) || m.objs[0], hit = m.firstHit;
    const pos = new C.CallbackProperty(() => { const [la, lo] = m.toLL(m.objAt(ob, simT())); return W(la, lo, F.seaH + 0.3); }, false);
    add({ position: pos, show: new C.CallbackProperty(() => simT() >= hit.t, false),
      ellipse: { semiMinorAxis: 9, semiMajorAxis: 9, height: F.seaH + 0.3, fill: false, outline: true, outlineColor: C.Color.fromCssColorString('#18a56b'), outlineWidth: 3 },
      label: lbl(`Person detected · ${hit.drone} · conf ${hit.conf.toFixed(2)}`, '#18a56b', 8000) });
  }
  F.drone = Math.min(F.drone, m.drones.length - 1);
  syncReal();
  panels(true); setView(F.view, true);
  if (F.pendingCtl) applyCtl();
}
function applyCtl() {
  const o = F.pendingCtl; if (!o || !F.mdl) return; F.pendingCtl = null;
  if (o.drone) { const k = F.mdl.drones.findIndex((d) => d.id.toLowerCase() === String(o.drone).toLowerCase()); if (k >= 0) F.drone = k; }
  panels(false); setView(o.view || F.view, true);
}

/* ---------- cameras (every mode lets you look around with the mouse) ---------- */
const HELP = { overview: 'Drag to pan · right-drag or scroll to zoom · Ctrl+drag to tilt', follow: 'Following the drone · drag to orbit around it · scroll to zoom',
  cam: 'Drone camera · drag to look around · scroll to zoom the lens', top: 'Straight-down camera, like the drone dataset images · scroll to change height', free: 'Free fly · drag, scroll and Ctrl+drag anywhere' };
function setView(v, fly) {
  F.view = v; const C = F.C; if (!C || !F.viewer) return;
  document.querySelectorAll('#fly-views button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.fv === v)));
  const vw = F.viewer, cam = vw.camera, d = F.mdl && F.mdl.drones[F.drone];
  if (v !== 'follow' || F.track) vw.trackedEntity = undefined;
  cam.lookAtTransform(C.Matrix4.IDENTITY);
  vw.scene.screenSpaceCameraController.enableInputs = v !== 'cam' && v !== 'top';
  $('fly-hud').hidden = v !== 'cam' && v !== 'top';
  const help = $('fly-help'); help.textContent = HELP[v]; help.hidden = false; clearTimeout(F.helpT); F.helpT = setTimeout(() => { help.hidden = true; }, 4500);
  if (v === 'follow' && d && d._ent) { const tgt = F.realTarget || F.targetEnt; vw.trackedEntity = F.track && tgt ? tgt : d._ent; }
  if (v === 'cam') { F.look.yaw = 0; F.look.pitch = -45; F.look.fov = 60; }
  if (v === 'overview' && F.mdl) overview(fly ? 2.5 : 1.5);
}
function overview(dur) {
  const C = F.C, p = F.mdl.p, c = W(p.datum[0], p.datum[1], F.seaH), b = W(p.base[0], p.base[1], F.baseH);
  const mid = C.Cartesian3.midpoint(c, b, new C.Cartesian3()), rad0 = Math.max(p.R * 1.4, C.Cartesian3.distance(c, b) * 0.6);
  const toSea = (Math.atan2(p.datum[1] - p.base[1], (p.datum[0] - p.base[0]) * Math.cos(rad(p.base[0]))) * 180 / Math.PI + 360) % 360;
  F.viewer.camera.flyToBoundingSphere(new C.BoundingSphere(mid, rad0), { offset: new C.HeadingPitchRange(rad(toSea), rad(-28), rad0 * 2.3), duration: dur });
}
function cameraTick() {
  if (!F.on || !F.mdl) return;
  const C = F.C, cam = F.viewer.camera, t = simT();
  if (F.view === 'cam' || F.view === 'top') {
    const d = F.mdl.drones[F.drone]; if (!d) return;
    const s = droneState(d, t);
    cam.frustum.fov = rad(F.view === 'cam' ? F.look.fov : 60);
    if (F.view === 'cam') cam.setView({ destination: W(s.la, s.lo, s.h - 0.45), orientation: { heading: rad(s.hdg + F.look.yaw), pitch: rad(F.look.pitch), roll: 0 } });
    else cam.setView({ destination: W(s.la, s.lo, F.seaH + Math.max(15, (s.h - F.seaH) * F.topH)), orientation: { heading: rad(s.hdg), pitch: -Math.PI / 2, roll: 0 } });
  } else cam.frustum.fov = rad(60);
}
function lookControls() {
  const C = F.C, h = new C.ScreenSpaceEventHandler(F.viewer.scene.canvas); let drag = null;
  h.setInputAction((e) => { drag = { x: e.position.x, y: e.position.y }; }, C.ScreenSpaceEventType.LEFT_DOWN);
  h.setInputAction(() => { drag = null; }, C.ScreenSpaceEventType.LEFT_UP);
  /* "Pick on map" for an uploaded image: one click on the globe sets where it was taken */
  h.setInputAction((e) => {
    if (!F.picking) return;
    const sc = F.viewer.scene; let cart = null;
    try { if (sc.pickPositionSupported) cart = sc.pickPosition(e.position); } catch (er) { cart = null; }
    if (!cart) cart = F.viewer.camera.pickEllipsoid(e.position, sc.globe.ellipsoid);
    if (!cart) return;
    const g = C.Cartographic.fromCartesian(cart), la = C.Math.toDegrees(g.latitude), lo = C.Math.toDegrees(g.longitude);
    F.picking = false; sc.canvas.style.cursor = '';
    const b = $('fly-up-pick'); if (b) { b.setAttribute('aria-pressed', 'false'); b.textContent = 'Pick on map'; }
    const i = $('fly-up-loc'); if (i) i.value = la.toFixed(6) + ', ' + lo.toFixed(6);
    const src = $('fly-up-src'); if (src) src.textContent = 'Location picked on the map.';
  }, C.ScreenSpaceEventType.LEFT_CLICK);
  h.setInputAction((e) => {
    if (!drag || F.view !== 'cam') return;
    F.look.yaw += (e.endPosition.x - drag.x) * 0.25; F.look.pitch = Math.max(-90, Math.min(20, F.look.pitch - (e.endPosition.y - drag.y) * 0.25));
    drag = { x: e.endPosition.x, y: e.endPosition.y };
  }, C.ScreenSpaceEventType.MOUSE_MOVE);
  h.setInputAction((delta) => {
    if (F.view === 'cam') F.look.fov = Math.max(12, Math.min(95, F.look.fov - delta * 0.02));
    if (F.view === 'top') F.topH = Math.max(0.4, Math.min(6, F.topH * (delta > 0 ? 0.9 : 1.1)));
  }, C.ScreenSpaceEventType.WHEEL);
}
function zoom(dir) {
  const cam = F.viewer.camera;
  if (F.view === 'cam') { F.look.fov = Math.max(12, Math.min(95, F.look.fov - dir * 10)); return; }
  if (F.view === 'top') { F.topH = Math.max(0.4, Math.min(6, F.topH * (dir > 0 ? 0.8 : 1.25))); return; }
  const C = F.C, h = C.Cartographic.fromCartesian(cam.positionWC).height - F.seaH;
  dir > 0 ? cam.zoomIn(Math.max(10, h * 0.35)) : cam.zoomOut(Math.max(10, h * 0.5));
}

/* ---------- overlay: HUD text + detection boxes ---------- */
const toWin = () => F.C.SceneTransforms.worldToWindowCoordinates || F.C.SceneTransforms.wgs84ToWindowCoordinates;
let lastPanel = 0;
function overlayTick() {
  if (!F.on || !F.mdl) return;
  const now = performance.now(); if (now - lastPanel > 350) { lastPanel = now; panels(false); }
  const C = F.C, m = F.mdl, p = m.p, d = m.drones[F.drone], t = simT(), cam = F.viewer.camera;
  const ht = $('fly-hud-t');
  if (d && (F.view === 'cam' || F.view === 'top')) {
    const s = droneState(d, t);
    ht.hidden = false; ht.innerHTML = `<span class="rec">● REC</span> ${esc(d.id)} · ${esc(s.mode)} · ALT ${Math.round(s.h - F.seaH)} m · HDG ${Math.round((s.hdg + F.look.yaw + 360) % 360)}° · ${s.la.toFixed(5)}, ${s.lo.toFixed(5)}`;
  } else ht.hidden = true;
  const box = $('fly-boxes'); let used = 0;
  if (F.det) {
    const seen = new Map(); m.events.forEach((e) => { if (!e.fp && e.t <= t && (!seen.has(e.obj) || e.conf > seen.get(e.obj).conf)) seen.set(e.obj, e); });
    const W2 = toWin(), rect = F.viewer.scene.canvas.getBoundingClientRect(), host = box.getBoundingClientRect();
    for (const ob of m.objs) {
      const e = seen.get(ob.id); if (!e) continue;
      const [la, lo] = m.toLL(m.objAt(ob, t)), wp = W(la, lo, F.seaH + 0.4), dist = C.Cartesian3.distance(wp, cam.positionWC);
      if (dist > 2500) continue;
      const to = C.Cartesian3.subtract(wp, cam.positionWC, new C.Cartesian3()); if (C.Cartesian3.dot(to, cam.direction) <= 0) continue;
      const sc = W2(F.viewer.scene, wp); if (!sc) continue;
      const fovK = 60 / (F.view === 'cam' ? F.look.fov : 60), sz = Math.max(14, ((ob.cls === 'boat' ? 5200 : ob.cls === 'jetski' ? 2600 : 1300) / dist) * fovK);
      const el = F.boxes[used] || (F.boxes[used] = box.appendChild(document.createElement('div'))); used++;
      const target = ob.target && e.conf >= p.thr, x = sc.x + rect.left - host.left, y = sc.y + rect.top - host.top;
      el.className = 'fly-box ' + (target ? 'hit' : ob.cls === 'swimmer' ? '' : 'ref'); el.hidden = false;
      el.style.cssText = `left:${x - sz / 2}px;top:${y - sz / 2}px;width:${ob.cls === 'boat' ? sz * 1.6 : sz}px;height:${sz}px`;
      el.innerHTML = `<i>${target ? 'PERSON ' : ''}${esc(ob.cls)} ${e.conf.toFixed(2)}</i>`;
    }
  }
  if (F.det && F.r && F.r.scan) {
    const W2 = toWin(), rect = F.viewer.scene.canvas.getBoundingClientRect(), host = box.getBoundingClientRect();
    for (const h of F.r.scan.hits || []) {
      if (h.t > t) continue;
      const [la, lo] = m.toLL(h.xy), wp = W(la, lo, F.seaH + 0.4), dist = C.Cartesian3.distance(wp, cam.positionWC);
      if (dist > 3000) continue;
      const to = C.Cartesian3.subtract(wp, cam.positionWC, new C.Cartesian3()); if (C.Cartesian3.dot(to, cam.direction) <= 0) continue;
      const sc = W2(F.viewer.scene, wp); if (!sc) continue;
      const fovK = 60 / (F.view === 'cam' ? F.look.fov : 60), sz = Math.max(16, (1300 / dist) * fovK), x = sc.x + rect.left - host.left, y = sc.y + rect.top - host.top;
      const el = F.boxes[used] || (F.boxes[used] = box.appendChild(document.createElement('div'))); used++;
      el.className = 'fly-box hit real'; el.hidden = false;
      el.style.cssText = `left:${x - sz / 2}px;top:${y - sz / 2}px;width:${sz}px;height:${sz}px`;
      el.innerHTML = `<i>PERSON swimmer ${(+h.conf).toFixed(2)} · REAL</i>`;
    }
  }
  for (let i = used; i < F.boxes.length; i++) F.boxes[i].hidden = true;
}

/* ---------- real model (YOLO on the drones' camera frames, run by vision.js) ---------- */
const PIN_COL = { swimmer: '#ff9466', boat: '#a6e06a', jetski: '#c7a2ff', lifesaving_appliances: '#ffd84d', buoy: '#ff86c0', person: '#66d9e8' };
/* smooth, eased camera move that ends looking down at the object from about 120 m */
function focusPin(pn) {
  const C = F.C; if (!C || !F.viewer) return;
  setView('free');
  const tgt = W(pn.lat, pn.lon, F.seaH + 1), d = F.mdl && F.mdl.drones[F.drone];
  const hdg = d ? rad(droneState(d, simT()).hdg) : F.viewer.camera.heading;
  F.viewer.camera.flyToBoundingSphere(new C.BoundingSphere(tgt, 8), { offset: new C.HeadingPitchRange(hdg, rad(-38), 120), duration: 2.4, easingFunction: C.EasingFunction.QUADRATIC_IN_OUT });
  T.toast(`${pn.cls} ${(+pn.conf).toFixed(2)} · ${pn.lat.toFixed(5)}, ${pn.lon.toFixed(5)}`);
}
/* where the uploaded image was taken: typed "lat, lon", a place name, a map pick, or the drone's current pose */
async function imageLocation(r) {
  const V = window.TAWQ_VISION, q = ($('fly-up-loc') && $('fly-up-loc').value || '').trim();
  const alt = T.clamp(+($('fly-up-alt') && $('fly-up-alt').value) || 50, 5, 500), hdg = ((+($('fly-up-hdg') && $('fly-up-hdg').value) || 0) % 360 + 360) % 360;
  const fw = Math.round(2 * alt * Math.tan(rad(HFOV / 2)));   // ground width the camera sees at this altitude
  if (q) {
    const m = q.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).match(/(-?\d+(?:\.\d+)?)\s*[,،\s]\s*(-?\d+(?:\.\d+)?)/);
    if (m) { const la = +m[1], lo = +m[2]; if (Math.abs(la) <= 90 && Math.abs(lo) <= 180) return { drone: 'Uploaded image', lat: la, lon: lo, hdg, fw, given: true }; }
    const hit = (await T.searchPlaces(q))[0];
    if (hit) return { drone: 'Uploaded image', lat: hit.la, lon: hit.lo, hdg, fw, given: true, place: hit.name };
    return { error: `Could not find "${q}". Type it as "lat, lon" (e.g. 25.0412, 37.2290) or pick it on the map.` };
  }
  const ctx = V.missionCtx(T.store.get(r.id) || r, F.drone);
  return ctx || { error: 'No drone is flying for this case. Type where the image was taken, or pick it on the map.' };
}
const HFOV = 73.7;   // typical drone camera horizontal field of view (24 mm equivalent)
async function uploadFrame(r) {
  const V = window.TAWQ_VISION, f = $('fly-up-file') && $('fly-up-file').files[0];
  F.upErr = '';
  if (!V) return;
  if (!f) { F.upErr = 'Choose a drone image first.'; syncReal(); return; }
  const ctx = await imageLocation(r);
  if (ctx.error) { F.upErr = ctx.error; syncReal(); return; }
  const job = V.analyze(T.store.get(r.id) || r, f, ctx, { frame: { lat: ctx.lat, lon: ctx.lon, hdg: ctx.hdg, fw: ctx.fw, given: !!ctx.given } });
  syncReal();
  const out = await job;
  syncReal();
  if (!out.ok) { F.upErr = out.error || 'Detection failed.'; syncReal(); return; }
  const pins = (out.pins || []).slice().sort((a, b) => (b.cls === 'swimmer') - (a.cls === 'swimmer') || b.conf - a.conf);
  const best = pins.find((p) => ['swimmer', 'person'].includes(p.cls) && p.conf >= 0.25) || pins[0] || null;
  const move = ctx.given && $('fly-up-move') && $('fly-up-move').checked;
  if (move) {
    const at = best || { lat: ctx.lat, lon: ctx.lon }, cur = T.store.get(r.id) || r;
    const lat = +at.lat.toFixed(5), lon = +at.lon.toFixed(5), rad_ = Math.max(50, Math.round(ctx.fw / 2));
    await T.pushUpdate(cur, { by: 'system', s: cur.status, note: best ? `Search area moved to ${best.cls} ${best.conf.toFixed(2)} found in an uploaded image at ${lat.toFixed(5)}, ${lon.toFixed(5)}` : `Search area moved to where the uploaded image was taken (${lat.toFixed(5)}, ${lon.toFixed(5)}) — nothing detected in it` },
      { lat, lon, locSource: 'image', locRadiusM: rad_, lastSeenAt: Date.now() });
    if (T.ACTIVE(cur) && window.TAWQ_REPLAN) { try { await window.TAWQ_REPLAN(r.id); } catch (e) { console.warn(e); } }
  }
  /* fly there: first the whole image footprint, then down to the best object */
  F.flyQueue = { lat: ctx.lat, lon: ctx.lon, fw: ctx.fw, hdg: ctx.hdg, pin: best, at: Date.now() };
  setTimeout(runFlyQueue, move ? 1600 : 300);
  if (!pins.length) T.toast('The model found nothing in this image. That does not prove nobody is there.');
}
function runFlyQueue() {
  const q = F.flyQueue, C = F.C; if (!q || !C || !F.viewer) return;
  if (F.builtKey !== F.key) { if (Date.now() - q.at < 15000) setTimeout(runFlyQueue, 500); return; }
  F.flyQueue = null; setView('free');
  const ctr = W(q.lat, q.lon, F.seaH + 1);
  F.viewer.camera.flyToBoundingSphere(new C.BoundingSphere(ctr, q.fw), { offset: new C.HeadingPitchRange(rad(q.hdg), rad(-50), q.fw * 2.6), duration: 2.6, easingFunction: C.EasingFunction.QUADRATIC_IN_OUT,
    complete: () => { if (q.pin) setTimeout(() => focusPin(q.pin), 500); } });
}
/* GPS, altitude and heading from a drone photo (EXIF GPS + DJI XMP), without any library */
async function readPhotoGeo(file) {
  try {
    const buf = await file.slice(0, 256 * 1024).arrayBuffer(), dv = new DataView(buf), out = {};
    const txt = new TextDecoder('latin1').decode(new Uint8Array(buf));
    const xmp = (k) => { const m = txt.match(new RegExp(k + '\\s*=\\s*"([+-]?[\\d.]+)"')) || txt.match(new RegExp('<' + k + '>([+-]?[\\d.]+)<')); return m ? +m[1] : null; };
    const ra = xmp('drone-dji:RelativeAltitude'), yaw = xmp('drone-dji:GimbalYawDegree') ?? xmp('drone-dji:FlightYawDegree');
    if (ra != null) out.alt = ra; if (yaw != null) out.hdg = yaw;
    const xla = xmp('drone-dji:GpsLatitude') ?? xmp('drone-dji:Latitude'), xlo = xmp('drone-dji:GpsLongitude') ?? xmp('drone-dji:Longitude') ?? xmp('drone-dji:GpsLongtitude');
    if (xla != null && xlo != null) { out.lat = xla; out.lon = xlo; }
    if (dv.getUint16(0) !== 0xFFD8) return out.lat != null ? out : null;
    let o = 2;
    while (o < dv.byteLength - 4) {
      const mk = dv.getUint16(o), len = dv.getUint16(o + 2);
      if (mk === 0xFFE1 && dv.getUint32(o + 4) === 0x45786966) {
        const t = o + 10, le = dv.getUint16(t) === 0x4949, u16 = (p) => dv.getUint16(p, le), u32 = (p) => dv.getUint32(p, le);
        const ifd = (p) => { const n = u16(p), e = {}; for (let k = 0; k < n; k++) { const q = p + 2 + k * 12; e[u16(q)] = { type: u16(q + 2), count: u32(q + 4), val: q + 8 }; } return e; };
        const rat = (p) => u32(p) / (u32(p + 4) || 1), off = (en) => t + u32(en.val);
        const i0 = ifd(t + u32(t + 4)), g = i0[0x8825];
        if (g) {
          const gi = ifd(t + u32(g.val)), dms = (en) => { const p = off(en); return rat(p) + rat(p + 8) / 60 + rat(p + 16) / 3600; };
          const ref = (en) => en ? String.fromCharCode(dv.getUint8(en.val)) : '';
          if (gi[2] && gi[4]) { out.lat = dms(gi[2]) * (ref(gi[1]) === 'S' ? -1 : 1); out.lon = dms(gi[4]) * (ref(gi[3]) === 'W' ? -1 : 1); }
          if (out.hdg == null && gi[17]) out.hdg = rat(off(gi[17]));
        }
        break;
      }
      if (mk === 0xFFDA) break; o += 2 + len;
    }
    return out.lat != null || out.alt != null ? out : null;
  } catch (e) { return null; }
}
function syncReal() {
  const r = F.r, C = F.C, box = $('fly-real');
  if (!r || !F.mdl || !C || F.builtKey !== F.key) { if (box && !r) box.hidden = true; return; }
  const sc = r.scan || null, hits = (sc && sc.hits) || [], acks = (r.sim && r.sim.acks) || [];
  /* 3D markers where the real model saw a swimmer */
  const key = r.id + '|' + hits.map((h) => h.k + (acks.includes(h.k) ? '+' : '')).join(',');
  if (key !== F.realKey) {
    F.realKey = key; (F.hitEnts || []).forEach((e) => F.viewer.entities.remove(e)); F.hitEnts = []; F.realTarget = null;
    hits.forEach((h) => {
      const [la, lo] = F.mdl.toLL(h.xy), ok = acks.includes(h.k);
      const e = F.viewer.entities.add({ position: W(la, lo, F.seaH + 0.3), show: new C.CallbackProperty(() => simT() >= h.t, false),
        ellipse: { semiMinorAxis: 12, semiMajorAxis: 12, height: F.seaH + 0.3, fill: false, outline: true, outlineColor: C.Color.fromCssColorString(ok ? '#1f8fd6' : '#18a56b'), outlineWidth: 3 },
        label: { text: `Real model · swimmer ${(+h.conf).toFixed(2)} · ${h.drone}${ok ? ' · reviewed' : ''}`, font: '600 14px "IBM Plex Sans Arabic", sans-serif', fillColor: C.Color.fromCssColorString(ok ? '#1f8fd6' : '#18a56b'),
          outlineColor: C.Color.WHITE, outlineWidth: 4, style: C.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new C.Cartesian2(0, -26), distanceDisplayCondition: new C.DistanceDisplayCondition(0, 12000), disableDepthTestDistance: 3000 } });
      F.hitEnts.push(e); F.realTarget = e;
    });
  }
  /* objects found in an uploaded drone image, pinned where they are on the water */
  const vis = r.vision, pins = (vis && vis.pins) || [];
  const pkey = r.id + '|' + (vis ? vis.rid : '') + '|' + pins.length + '|' + (vis && vis.frame ? vis.frame.lat + ',' + vis.frame.lon : '');
  if (pkey !== F.pinKey) {
    F.pinKey = pkey; (F.pinEnts || []).forEach((e) => F.viewer.entities.remove(e)); F.pinEnts = [];
    pins.forEach((pn) => {
      const col = C.Color.fromCssColorString(PIN_COL[pn.cls] || '#66d9e8');
      const base = W(pn.lat, pn.lon, F.seaH + 0.3), top = W(pn.lat, pn.lon, F.seaH + 22);
      F.pinEnts.push(F.viewer.entities.add({ position: base, ellipse: { semiMinorAxis: 7, semiMajorAxis: 7, height: F.seaH + 0.3, fill: true, material: col.withAlpha(0.25), outline: true, outlineColor: col, outlineWidth: 3 } }));
      F.pinEnts.push(F.viewer.entities.add({ polyline: { positions: [base, top], width: 2, material: col } }));
      F.pinEnts.push(F.viewer.entities.add({ position: top, point: { pixelSize: 9, color: col, outlineColor: C.Color.WHITE, outlineWidth: 2, disableDepthTestDistance: 4000 },
        label: { text: `${pn.cls} ${(+pn.conf).toFixed(2)}`, font: '600 14px "IBM Plex Sans Arabic", sans-serif', fillColor: C.Color.WHITE, showBackground: true, backgroundColor: col.withAlpha(0.85),
          pixelOffset: new C.Cartesian2(0, -18), distanceDisplayCondition: new C.DistanceDisplayCondition(0, 9000), disableDepthTestDistance: 4000 } }));
    });
    const fr = vis && vis.frame;
    if (fr && fr.lat != null) {
      const fh = fr.fw * 0.75, h = rad(fr.hdg || 0), c = (rx, fy) => { const e = rx * Math.cos(h) + fy * Math.sin(h), n = -rx * Math.sin(h) + fy * Math.cos(h); return W(fr.lat + n / 111320, fr.lon + e / (111320 * Math.cos(rad(fr.lat))), F.seaH + 1); };
      const ring = [c(-fr.fw / 2, fh / 2), c(fr.fw / 2, fh / 2), c(fr.fw / 2, -fh / 2), c(-fr.fw / 2, -fh / 2), c(-fr.fw / 2, fh / 2)];
      F.pinEnts.push(F.viewer.entities.add({ polyline: { positions: ring, width: 2.5, material: new C.PolylineDashMaterialProperty({ color: C.Color.fromCssColorString('#ffffff') }), clampToGround: false } }));
      F.pinEnts.push(F.viewer.entities.add({ position: c(0, fh / 2), label: { text: 'Uploaded image footprint', font: '600 13px "IBM Plex Sans Arabic", sans-serif', fillColor: C.Color.WHITE, showBackground: true, backgroundColor: C.Color.fromCssColorString('#0b1f3a').withAlpha(0.8), pixelOffset: new C.Cartesian2(0, -12), distanceDisplayCondition: new C.DistanceDisplayCondition(0, 6000), disableDepthTestDistance: 4000 } }));
    }
  }
  /* picture-in-picture: the latest real frame with the model's boxes (top), image upload (bottom, built once so a chosen file is kept) */
  if (!box) return;
  const V = window.TAWQ_VISION, on = V && V.scanning(r.id);
  box.hidden = false;
  if (!box.dataset.init) {
    box.dataset.init = '1';
    box.innerHTML = `<div id="fly-real-dyn"></div>
      <div class="fr-up"><b>Analyse a drone image</b><p class="fr-meta" id="fly-up-who"></p>
        <input type="file" id="fly-up-file" accept="image/jpeg,image/png" aria-label="Drone image">
        <div class="fr-loc"><label for="fly-up-loc">Where was it taken?</label>
          <div class="fr-row"><input id="fly-up-loc" type="text" dir="ltr" placeholder="lat, lon — or a place name" autocomplete="off"><button type="button" class="btn" id="fly-up-pick" aria-pressed="false">Pick on map</button></div>
          <div class="fr-row fr-two"><label>Altitude <input id="fly-up-alt" type="number" min="5" max="500" step="5" value="50"> m</label><label>Heading <input id="fly-up-hdg" type="number" min="0" max="359" step="5" value="0">°</label></div>
          <p class="fr-meta" id="fly-up-src">Empty = the drone's current position. Photo GPS is read automatically.</p>
          <label class="fr-chk"><input type="checkbox" id="fly-up-move" checked> Move the search area to what is found</label></div>
        <button type="button" class="btn primary" id="fly-up-btn">Analyse image</button>
        <p class="fr-err" id="fly-up-err" hidden></p><ul class="fr-pins" id="fly-up-pins"></ul></div>`;
    $('fly-up-btn').onclick = () => F.r && uploadFrame(F.r);
    $('fly-up-file').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; const g = await readPhotoGeo(f); const src = $('fly-up-src');
      if (g && g.lat != null) { $('fly-up-loc').value = g.lat.toFixed(6) + ', ' + g.lon.toFixed(6); if (g.alt) $('fly-up-alt').value = Math.round(g.alt); if (g.hdg != null) $('fly-up-hdg').value = Math.round(((g.hdg % 360) + 360) % 360); src.textContent = 'Location read from the photo GPS' + (g.alt ? ' · altitude' : '') + (g.hdg != null ? ' · heading' : '') + '.'; }
      else src.textContent = 'This photo has no GPS. Type the location, pick it on the map, or leave empty for the drone position.'; };
    $('fly-up-pick').onclick = () => { F.picking = !F.picking; $('fly-up-pick').setAttribute('aria-pressed', F.picking); $('fly-up-pick').textContent = F.picking ? 'Click the map…' : 'Pick on map'; F.viewer.scene.canvas.style.cursor = F.picking ? 'crosshair' : ''; };
    $('fly-up-pins').onclick = (e) => { const b = e.target.closest('[data-pin]'); if (!b || !F.r) return; const cur = T.store.get(F.r.id) || F.r; const pn = ((cur.vision && cur.vision.pins) || []).find((x) => x.id === b.dataset.pin); if (pn) focusPin(pn); };
    $('fly-real-dyn').onclick = (e) => { if (!e.target.closest('#fly-real-btn') || !V || !F.r) return; e.target.disabled = true; if (V.scanning(F.r.id)) V.stopScan(F.r.id); else V.startScan(T.store.get(F.r.id) || F.r); };
  }
  const last = sc && sc.last;
  if (last && last.rid !== F.realRid && V) { F.realRid = last.rid; V.blobUrl('api/vision/review-image/' + last.rid, F.realImg).then((u) => { F.realImg = u; const im = $('fly-real-img'); if (im) im.src = u; }); }
  const html = `<h3>Real camera · YOLO <small>${on ? '<span class="dot"></span>scanning' : r.sim.real ? 'real mode' : 'off'}</small></h3>
    ${last ? `<img id="fly-real-img" alt="Latest drone frame with model detections" ${F.realImg ? `src="${F.realImg}"` : ''}><p class="fr-meta">${esc(last.drone)} · ${esc(last.frame)} · ${Object.entries(last.counts || {}).filter(([, n]) => n > 0).map(([k, n]) => n + ' ' + esc(k)).join(', ') || 'nothing detected'}</p>` : ''}
    <p class="fr-meta"><b>${(sc && sc.frames) || 0}</b> frames · <b>${hits.length}</b> swimmer hit${hits.length === 1 ? '' : 's'}</p>
    <button type="button" class="btn" id="fly-real-btn" ${!on && r.status !== 'searching' ? 'disabled' : ''}>${on ? 'Stop real scan' : r.sim.real ? 'Resume real scan' : 'Start real scan'}</button>`;
  const dyn = $('fly-real-dyn');
  if (dyn.dataset.h !== html) { dyn.dataset.h = html; dyn.innerHTML = html; }
  const d = F.mdl.drones[F.drone], busy = V && V.busy(r.id);
  $('fly-up-who').textContent = 'YOLO finds objects, pins them on the map and flies the camera there.';
  const ub = $('fly-up-btn'); ub.disabled = !!busy; ub.textContent = busy ? 'Analysing…' : 'Analyse image';
  const er = $('fly-up-err'); er.hidden = !F.upErr; er.textContent = F.upErr || '';
  const ph = pins.slice().sort((a, b) => (b.cls === 'swimmer') - (a.cls === 'swimmer') || b.conf - a.conf).map((pn) => `<li><button type="button" data-pin="${esc(pn.id)}"><i style="background:${PIN_COL[pn.cls] || '#66d9e8'}"></i>${esc(pn.cls)}<span>${(+pn.conf).toFixed(2)}</span></button></li>`).join('');
  const pl = $('fly-up-pins'); if (pl.dataset.h !== ph) { pl.dataset.h = ph; pl.innerHTML = ph; }
}

/* ---------- panels ---------- */
const STATUS = { search: 'Searching', transit: 'En route', rtb: 'Returning', landed: 'Landed' };
function rates(d, t) {
  const a = droneState(d, Math.max(0, t - 1)), b = droneState(d, t);
  const hs = Math.hypot(b.xy[0] - a.xy[0], b.xy[1] - a.xy[1]), vs = b.h - a.h;
  return { kmh: hs * 3.6, vs, alt: b.h - F.seaH, s: b };
}
function signal(d, t) { const s = droneState(d, t), home = d.seg[0].a, km = Math.hypot(s.xy[0] - home[0], s.xy[1] - home[1]) / 1000; return Math.max(35, Math.round(99 - km * 6)); }
function battery(d, t) { const p = F.mdl.p; return Math.max(5, 100 - (Math.min(t, d.full) / (p.endurance * 60)) * 82); }
function spark(fn) { let h = ''; const vals = []; for (let i = 11; i >= 0; i--) vals.push(fn(i)); const mx = Math.max(...vals.map(Math.abs), 1e-6); for (const v of vals) h += `<i style="height:${Math.max(8, Math.abs(v) / mx * 100)}%"></i>`; return `<span class="spark">${h}</span>`; }
function panels(force) {
  const r = F.r, m = F.mdl; if (!r || !m) return;
  const t = simT(), d = m.drones[F.drone], p = m.p, hit = m.firstHit && t >= m.firstHit.t ? m.firstHit : null;
  $('fly-ft').textContent = T.fmtDur(Math.min(t, m.end));
  $('fly-up').textContent = (d ? signal(d, t) : 0) + '%';
  $('fly-play').textContent = r.sim.paused ? 'Resume' : 'Pause';
  $('fly-speed').value = String(r.sim.speed);
  // fleet
  $('fly-fleet-n').textContent = m.drones.length + ' active';
  const fl = $('fly-fleet');
  if (force || fl.children.length !== m.drones.length) fl.innerHTML = m.drones.map((x, k) => `<button type="button" data-fd="${k}"><i style="background:${DCOL[k % 4]}"></i>${esc(x.id)}<em></em><span></span></button>`).join('');
  m.drones.forEach((x, k) => { const q = rates(x, t), b = fl.children[k]; b.setAttribute('aria-pressed', String(k === F.drone));
    b.querySelector('em').textContent = q.kmh.toFixed(1) + ' km/h'; const sp = b.querySelector('span'); sp.className = 'st-' + q.s.mode; sp.textContent = STATUS[q.s.mode] || q.s.mode; });
  if (!d) return;
  const q = rates(d, t), bat = battery(d, t), sig = signal(d, t);
  $('fly-tele').innerHTML = [
    ['Airspeed', `${q.kmh.toFixed(1)} <small>km/h</small>`, spark((i) => rates(d, Math.max(0, t - i * 5)).kmh)],
    ['Vertical speed', `${q.vs >= 0 ? '+' : ''}${q.vs.toFixed(1)} <small>m/s</small>`, spark((i) => rates(d, Math.max(0, t - i * 5)).vs)],
    ['Altitude', `${Math.round(q.alt)} <small>m</small>`, spark((i) => rates(d, Math.max(0, t - i * 5)).alt)],
    ['Signal strength', `${sig}<small>%</small>`, spark((i) => signal(d, Math.max(0, t - i * 5)))],
  ].map(([a, b, c]) => `<div><span>${a}</span><b>${b}</b>${c}</div>`).join('');
  const kwh = 0.53 * bat / 100, remain = Math.max(0, d.total - t), amps = q.s.mode === 'landed' ? 0 : 16 + q.kmh / 6;
  $('fly-pow-id').textContent = d.id;
  $('fly-pow').innerHTML = `<div><label>Battery level</label><div class="big">${bat.toFixed(1)}%</div></div><div><label>Remaining energy</label><b>${kwh.toFixed(2)} kWh</b></div>
    <div class="f-batt"><i style="width:${bat}%"></i></div>
    <div><label>Est. flight left</label><b>${T.fmtDur(remain)}</b></div><div><label>Voltage · current</label><b>${(44.4 * (0.9 + bat / 1000)).toFixed(1)} V</b> <b>${amps.toFixed(0)} A</b></div>`;
  // navigation
  const fi = d.seg.findIndex((s) => t < s.t1), segI = fi < 0 ? d.seg.length - 1 : fi, seg = d.seg[segI], done = t >= d.full;
  const nextXY = done ? d.seg[0].a : seg.b, sx = q.s.xy, dist = done ? 0 : Math.hypot(nextXY[0] - sx[0], nextXY[1] - sx[1]) + d.seg.slice(segI + 1).reduce((a, s) => a + s.len, 0);
  const brg = (Math.atan2(nextXY[0] - sx[0], nextXY[1] - sx[1]) * 180 / Math.PI + 360) % 360;
  $('fly-nav-id').textContent = d.id + ' · WP' + Math.min(segI + 1, d.seg.length) + '/' + d.seg.length;
  $('fly-nav3').innerHTML = `<div><label>Distance left</label><b>${(dist / 1000).toFixed(2)} km</b></div><div><label>Bearing</label><b>${Math.round(brg)}°</b></div><div><label>ETA home</label><b>${T.fmtDur(Math.max(0, d.full - t))}</b></div>`;
  const nP = 24; let prog = ''; for (let i = 0; i < nP; i++) { const f = (i + 0.5) / nP, now = Math.min(1, t / d.full); prog += `<i class="${f < now - 1 / nP ? 'd' : f < now + 1 / nP ? 'c' : ''}"></i>`; } $('fly-prog').innerHTML = prog;
  chart(t);
  // waypoint chips
  const from = Math.max(0, Math.min(segI - 1, d.seg.length - 4));
  $('fly-wps').innerHTML = d.seg.slice(from, from + 4).map((s, i) => { const n = from + i; return `<div class="f-wp ${n < segI || done ? 'd' : n === segI ? 'c' : ''}"><b>WP${n + 1}</b><i></i><u></u></div>`; }).join('');
  // drone card + control header
  $('fly-ctl-n').textContent = `Drone: ${m.drones.filter((x) => droneState(x, t).mode !== 'landed').length} active`;
  $('fly-uav').innerHTML = `<b>${esc(d.id)}</b><span class="chip st-${q.s.mode}">● ${STATUS[q.s.mode] || q.s.mode}</span><div class="row"><span>Base</span><span>${esc(p.baseName)}</span></div>
    <div class="row"><span>Status</span><span>${hit ? 'Person found' : t >= m.end ? 'Search complete' : 'Searching'}</span></div><div class="row"><span>Battery</span><span>${Math.round(bat)}%</span></div><div class="f-batt"><i style="width:${bat}%"></i></div>`;
  minimap(t);
  if (force) fillCases();
}
function chart(t) {
  const m = F.mdl, p = m.p, el = $('fly-chart'), w = el.clientWidth || 290, h = el.clientHeight || 118, N = 60, A = 4 * p.R * p.R;
  const cov = (tt) => Math.min(1, m.drones.reduce((a, d) => a + d.seg.reduce((b, s) => b + (s.mode === 'search' ? Math.max(0, Math.min(tt, s.t1) - s.t0) * p.v : 0), 0), 0) * p.fw / A);
  const pts = []; for (let i = 0; i <= N; i++) { const tt = m.end * i / N; pts.push([8 + (w - 16) * i / N, h - 18 - (h - 34) * cov(tt)]); }
  const nowX = 8 + (w - 16) * Math.min(1, t / m.end), nowY = h - 18 - (h - 34) * cov(t), path = (a) => a.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ',' + q[1].toFixed(1)).join('');
  const past = pts.filter((q) => q[0] <= nowX).concat([[nowX, nowY]]), fut = [[nowX, nowY]].concat(pts.filter((q) => q[0] > nowX));
  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" aria-label="Search coverage over time"><text x="10" y="14" font-size="10" fill="#55728d" font-family="IBM Plex Sans Arabic">SEARCH COVERAGE ${Math.round(cov(t) * 100)}%</text>
    <path d="${path(past)}" fill="none" stroke="#1e6be6" stroke-width="2"/><path d="${path(fut)}" fill="none" stroke="#1e6be6" stroke-width="1.4" stroke-dasharray="3 3" opacity=".55"/>
    <line x1="${nowX}" x2="${nowX}" y1="16" y2="${h - 16}" stroke="#f0a400" stroke-dasharray="2 3"/><circle cx="${nowX}" cy="${nowY}" r="5" fill="#fff" stroke="#f0a400" stroke-width="2.5"/>
    <text x="10" y="${h - 4}" font-size="10" fill="#55728d">T+0</text><text x="${w - 10}" y="${h - 4}" font-size="10" fill="#55728d" text-anchor="end">T+${T.fmtDur(m.end)}</text></svg>`;
}
function minimap(t) {
  const m = F.mdl, p = m.p, cv = $('fly-mm-c'), w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
  const dpr = window.devicePixelRatio || 1; if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  const pts = [...m.areaCorners, ...m.drones.map((d) => d.seg[0].a)], xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = Math.min((w - 24) / (x1 - x0 || 1), (h - 24) / (y1 - y0 || 1));
  const X = (q) => [w / 2 + (q[0] - (x0 + x1) / 2) * k, h / 2 - (q[1] - (y0 + y1) / 2) * k];
  g.strokeStyle = '#f0a400'; g.lineWidth = 2; g.beginPath(); m.areaCorners.forEach((q, i) => { const [a, b] = X(q); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke();
  m.drones.forEach((d, k2) => {
    g.strokeStyle = DCOL[k2 % 4] + '55'; g.lineWidth = 1; g.beginPath(); d.wps.forEach((w2, i) => { const [a, b] = X(w2.xy); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.stroke();
    g.strokeStyle = DCOL[k2 % 4]; g.lineWidth = 2; g.beginPath(); for (let s = 0; s <= t; s += Math.max(5, t / 200)) { const [a, b] = X(m.posAt(d, s).xy); s ? g.lineTo(a, b) : g.moveTo(a, b); } g.stroke();
    const [a, b] = X(m.posAt(d, t).xy); g.fillStyle = '#fff'; g.beginPath(); g.arc(a, b, k2 === F.drone ? 6 : 4.5, 0, 7); g.fill(); g.fillStyle = DCOL[k2 % 4]; g.beginPath(); g.arc(a, b, k2 === F.drone ? 4 : 3, 0, 7); g.fill();
  });
  const [bx, by] = X(m.drones[0].seg[0].a); g.fillStyle = '#0f2f4c'; g.fillRect(bx - 4, by - 4, 8, 8);
  if (m.firstHit && t >= m.firstHit.t) { const ob = m.objs.find((o) => o.id === m.firstHit.obj); if (ob) { const [a, b] = X(m.objAt(ob, t)); g.strokeStyle = '#18a56b'; g.lineWidth = 2.5; g.beginPath(); g.arc(a, b, 8, 0, 7); g.stroke(); } }
  $('fly-mm-n').textContent = (2 * p.R / 1000).toFixed(1) + ' km box';
}
function fillCases() {
  const sel = $('fly-case'), opts = F.list.map((r) => `<option value="${esc(r.id)}" ${F.r && F.r.id === r.id ? 'selected' : ''}>${esc(r.id)} · ${esc(r.locText || (T.EVENTS[r.event] || T.EVENTS.other).label)}</option>`).join('');
  if (sel.dataset.h !== opts) { sel.innerHTML = opts; sel.dataset.h = opts; }
}

/* ---------- flight-control actions ---------- */
const THERMAL_GLSL = `uniform sampler2D colorTexture; in vec2 v_textureCoordinates;
void main(){ vec3 c = texture(colorTexture, v_textureCoordinates).rgb; float l = dot(c, vec3(0.299,0.587,0.114));
  vec3 a = vec3(0.03,0.0,0.18), b = vec3(0.45,0.0,0.55), d = vec3(0.95,0.25,0.1), e = vec3(1.0,0.85,0.2), f = vec3(1.0,1.0,0.95);
  vec3 o = l < 0.25 ? mix(a,b,l/0.25) : l < 0.5 ? mix(b,d,(l-0.25)/0.25) : l < 0.75 ? mix(d,e,(l-0.5)/0.25) : mix(e,f,(l-0.75)/0.25);
  out_FragColor = vec4(o, 1.0); }`;
function tile(name, on) { const b = document.querySelector(`#fly-tiles [data-ft="${name}"]`); if (b) b.setAttribute('aria-pressed', String(!!on)); }
function action(name) {
  const C = F.C, sc = F.viewer && F.viewer.scene; if (!sc || !F.mdl) return;
  const t = simT(), d = F.mdl.drones[F.drone];
  if (name === 'track') {
    if (!F.realTarget && (!F.mdl.firstHit || t < F.mdl.firstHit.t)) { T.toast('No person detected yet, keep searching'); return; }
    F.track = !F.track; tile('track', F.track); setView('follow');
  } else if (name === 'drop') {
    const s = droneState(d, t); if (s.mode === 'landed') { T.toast(d.id + ' is on the ground'); return; }
    const t0 = t, la = s.la, lo = s.lo, h0 = s.h;
    const e = F.viewer.entities.add({ position: new C.CallbackProperty(() => W(la, lo, Math.max(F.seaH + 0.05, h0 - Math.max(0, simT() - t0) * 9)), false),
      model: { uri: ringModel(), scale: 1.6 }, show: new C.CallbackProperty(() => simT() >= t0, false) });
    F.ents.push(e); T.toast(`${d.id} dropped a life ring at ${la.toFixed(5)}, ${lo.toFixed(5)}`);
  } else if (name === 'det') { F.det = !F.det; tile('det', F.det); }
  else if (name === 'night') {
    if (F.thermal) { sc.postProcessStages.remove(F.thermal); F.thermal = null; tile('thermal', false); }
    if (F.night) { sc.postProcessStages.remove(F.night); F.night = null; } else F.night = sc.postProcessStages.add(C.PostProcessStageLibrary.createNightVisionStage());
    tile('night', !!F.night);
  } else if (name === 'thermal') {
    if (F.night) { sc.postProcessStages.remove(F.night); F.night = null; tile('night', false); }
    if (F.thermal) { sc.postProcessStages.remove(F.thermal); F.thermal = null; } else F.thermal = sc.postProcessStages.add(new C.PostProcessStage({ fragmentShader: THERMAL_GLSL }));
    tile('thermal', !!F.thermal);
  } else if (name === 'trails') { F.trails = !F.trails; tile('trails', F.trails); }
  else if (name === 'next') { F.drone = (F.drone + 1) % F.mdl.drones.length; panels(false); if (F.view === 'overview' || F.view === 'free') setView('follow'); else setView(F.view); }
  else if (name === 'photo') {
    sc.render(); const a = document.createElement('a'); a.href = sc.canvas.toDataURL('image/jpeg', 0.92);
    a.download = `tawq-${F.r.id}-${d.id}-T${Math.round(t)}s.jpg`; document.body.appendChild(a); a.click(); a.remove();
  }
}
let RING = null;
function ringModel() {
  if (RING) return RING; const m = new Mesh(), S = 16;
  for (let i = 0; i < S; i++) { const a = 2 * Math.PI * i / S; m.box(i % 4 < 2 ? 'o' : 'w', [0.32 * Math.cos(a), 0.32 * Math.sin(a), 0.03], [0.14, 0.13, 0.1], a + Math.PI / 2); }
  return (RING = m.uri({ o: [1, 0.35, 0.05, 0, 0.5], w: [0.95, 0.95, 0.95, 0, 0.5] }));
}

/* ---------- page hooks called by portal.js ---------- */
window.TAWQ_FLY = {
  async show(selId) {
    F.on = true;
    if (F.viewer) F.viewer.useDefaultRenderLoop = true;
    if (!F.viewer) {
      $('fly-load').hidden = false;
      try { await initViewer(); } catch (e) { console.error(e); $('fly-load').textContent = 'Could not load the 3D engine. Check the internet connection and reload.'; return; }
      $('fly-load').hidden = true;
    }
    this.update(F.allList || [], selId, true);
  },
  hide() { F.on = false; if (F.viewer) F.viewer.useDefaultRenderLoop = false; },
  /* used by the voice assistant: pick a case, a drone and a camera */
  control(o) {
    F.pendingCtl = o;
    if (o.caseId && (!F.r || F.r.id !== o.caseId)) { F.pick = o.caseId; const r = F.list.find((x) => x.id === o.caseId); if (r && F.viewer) { buildMission(r); return; } }
    if (F.mdl) applyCtl();
  },
  drones() { return F.mdl ? F.mdl.drones.map((d) => d.id) : []; },
  /* used by the voice assistant: press a Flight Control tile. on=true/false sets toggles, undefined flips them */
  features() { return { track: !!F.track, det: !!F.det, night: !!F.night, thermal: !!F.thermal, trails: !!F.trails }; },
  ready() { return !!(F.on && F.viewer && F.mdl); },
  feature(name, on) {
    const st = this.features();
    if (!['track', 'drop', 'det', 'night', 'thermal', 'trails', 'next', 'photo'].includes(name)) return { error: 'Unknown feature ' + name };
    if (!this.ready()) return { error: 'No drone mission is open in the 3D view' };
    if (name in st && on != null && st[name] === !!on) return { ok: true, feature: name, on: st[name], note: 'already ' + (st[name] ? 'on' : 'off') };
    action(name);
    const now = this.features();
    if (name === 'track' && !now.track && on !== false) return { error: 'No person detected yet, auto-track becomes available after the first detection' };
    return Object.assign({ ok: true, feature: name, drone: F.mdl.drones[F.drone].id }, name in now ? { on: now[name] } : {});
  },
  update(list, selId, force) {
    F.allList = list;
    F.list = list.filter((r) => r.sim && r.lat != null && (T.ACTIVE(r) || r.id === selId));
    if (!F.on || !F.viewer) return;
    const want = F.list.find((r) => r.id === F.pick) || F.list.find((r) => r.id === selId) || F.list[0];
    fillCases();
    if (!want) { clearMission(); F.r = null; F.mdl = null; $('fly-empty').hidden = false; return; }
    $('fly-empty').hidden = true;
    if (force || !F.r || want.id + ':' + want.sim.seed !== F.key || JSON.stringify(want.sim.p) !== JSON.stringify(F.r.sim.p) || !!want.sim.real !== !!F.r.sim.real) { buildMission(want); return; }
    F.r = want; syncReal(); panels(false);
  }
};
window.addEventListener('DOMContentLoaded', () => {
  $('fly-views').addEventListener('click', (e) => { const b = e.target.closest('[data-fv]'); if (b) setView(b.dataset.fv, true); });
  $('fly-fleet').addEventListener('click', (e) => { const b = e.target.closest('[data-fd]'); if (!b) return; F.drone = +b.dataset.fd; panels(false); setView(F.view === 'overview' || F.view === 'free' ? 'follow' : F.view); });
  $('fly-tiles').addEventListener('click', (e) => { const b = e.target.closest('[data-ft]'); if (b) action(b.dataset.ft); });
  $('fly-case').onchange = (e) => { F.pick = e.target.value; const r = F.list.find((x) => x.id === F.pick); if (r) buildMission(r); };
  $('fly-play').onclick = () => { if (F.r && T.portal) T.portal.simCtl(F.r, F.r.sim.paused ? 'resume' : 'pause'); };
  $('fly-speed').onchange = (e) => { if (F.r && T.portal) T.portal.simCtl(F.r, 'speed', +e.target.value); };
  $('fly-zin').onclick = () => F.viewer && zoom(1);
  $('fly-zout').onclick = () => F.viewer && zoom(-1);
  $('fly-home').onclick = () => { if (F.mdl) setView('overview', true); };
  $('fly-panels').onclick = () => $('fly-fx').classList.toggle('nopanels');
  $('fly-mm').onclick = () => { if (F.mdl) setView('overview', true); };
  $('fly-mm').onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && F.mdl) { e.preventDefault(); setView('overview', true); } };
  $('fly-style').value = F.style;
  $('fly-style').onchange = (e) => { store('tawq.fly.style', e.target.value); location.reload(); };
  $('fly-key-save').onclick = () => { const v = $('fly-key-in').value.trim(); if (!v) return; store('tawq.ion', v); store('tawq.fly.style', 'photo'); location.reload(); };
  $('fly-key-x').onclick = () => { $('fly-key').hidden = true; };
});
}
