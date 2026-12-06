/* TAWQ 3D drone view: the selected case's live drone search in Google photorealistic 3D (CesiumJS).
   It draws the same deterministic simulation as the dashboard (T.simModel + T.simClock), so every screen shows
   the same drones, search area, drifting target, boats and detections at the same moment. Cesium loads only
   when this page is first opened. */
{
const T = window.TAWQ, $ = (id) => document.getElementById(id), esc = T.esc;
const CDN = 'https://cdn.jsdelivr.net/npm/cesium@1.123.0/Build/Cesium/';
const DCOL = ['#58C9F3', '#F5C542', '#FF6B6B', '#5fe0b5'];
const rad = (d) => d * Math.PI / 180;
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
const F = { C: null, viewer: null, loading: null, on: false, r: null, mdl: null, key: '', ents: [], view: 'third', drone: 0, gimbal: 50,
  style: store('tawq.fly.style') || 'photo', tileset: null, seaH: 0, baseH: 0, list: [], sel: null, boxes: [] };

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
    navigationHelpButton: false, fullscreenButton: false, infoBox: false, selectionIndicator: false, terrainProvider: photo ? undefined : terrainProvider(C), shadows: true, terrainShadows: C.ShadowMode.RECEIVE_ONLY });
  v.cesiumWidget.screenSpaceEventHandler.removeInputAction(C.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);
  const sc = v.scene; sc.globe.enableLighting = true; sc.globe.depthTestAgainstTerrain = true; sc.globe.baseColor = C.Color.fromCssColorString('#0b3a5c');
  sc.shadowMap.softShadows = true; sc.shadowMap.maximumDistance = 2500;
  v.clock.currentTime = C.JulianDate.now(); v.clock.shouldAnimate = true;   // real sun position for lighting
  if (photo) {
    try { F.tileset = await C.createGooglePhotorealistic3DTileset(); sc.primitives.add(F.tileset); sc.globe.show = false; }
    catch (e) { console.warn(e); F.tileset = null; v.terrainProvider = terrainProvider(C); T.toast('Google 3D unavailable, showing the basic 3D map'); }
  }
  if (!F.tileset) {
    const sat = C.ImageryLayer.fromProviderAsync(C.ArcGisMapServerImageryProvider.fromUrl('https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer'));
    sat.errorEvent.addEventListener(() => v.imageryLayers.addImageryProvider(new C.OpenStreetMapImageryProvider({ url: 'https://tile.openstreetmap.org/' }), 0));
    v.imageryLayers.add(sat);
  }
  sc.preRender.addEventListener(followCamera);
  sc.postRender.addEventListener(hud);
  v.camera.setView({ destination: C.Cartesian3.fromDegrees(44.5, 23.5, 3800000) });
}

/* ---------- the mission in 3D ---------- */
const simT = () => (F.r && F.r.sim ? T.simClock(F.r.sim) : 0);
function W(lat, lon, h) { return F.C.Cartesian3.fromDegrees(lon, lat, h); }
function droneState(d, t) {
  const m = F.mdl, p = m.p, ps = m.posAt(d, t), [la, lo] = m.toLL(ps.xy), home = d.seg[0].a;
  const dh = Math.hypot(ps.xy[0] - home[0], ps.xy[1] - home[1]), cruise = F.seaH + p.alt, ground = F.baseH + 0.4;
  let f = Math.min(1, Math.max(0, (t * 4) / Math.max(10, cruise - ground)));
  if (ps.mode === 'rtb' || ps.mode === 'landed') f = Math.min(f, Math.max(0, Math.min(1, (dh - 5) / 140)));
  if (ps.mode === 'landed') f = 0;
  return { la, lo, h: ground + (cruise - ground) * f, hdg: ps.hdg, mode: ps.mode };
}
async function sampleHeights() {
  const C = F.C, p = F.mdl.p; F.seaH = 0; F.baseH = 0;
  if (F.tileset) {
    try { const r = await F.viewer.scene.sampleHeightMostDetailed([C.Cartographic.fromDegrees(p.datum[1], p.datum[0]), C.Cartographic.fromDegrees(p.base[1], p.base[0])]);
      if (Number.isFinite(r[0].height)) F.seaH = r[0].height; F.baseH = Number.isFinite(r[1].height) ? Math.max(F.seaH, r[1].height) : F.seaH; } catch (e) { console.warn(e); }
  } else { const b = await rawAt(p.base[0], p.base[1]); F.baseH = Math.max(0, b ?? 0); }
}
function clearMission() { if (!F.viewer) return; F.ents.forEach((e) => F.viewer.entities.remove(e)); F.ents = []; }
async function buildMission(r) {
  const C = F.C, v = F.viewer, add = (o) => { const e = v.entities.add(o); F.ents.push(e); return e; };
  clearMission();
  F.r = r; F.mdl = T.simModel(r.sim); F.key = r.id + ':' + r.sim.seed;
  const m = F.mdl, p = m.p, M = models();
  await sampleHeights();
  if (F.key !== r.id + ':' + r.sim.seed) return;
  const lbl = (text, col, far = 6000) => ({ text, font: '600 14px "IBM Plex Sans Arabic", sans-serif', fillColor: C.Color.fromCssColorString(col), outlineColor: C.Color.BLACK, outlineWidth: 3,
    style: C.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new C.Cartesian2(0, -24), distanceDisplayCondition: new C.DistanceDisplayCondition(0, far), disableDepthTestDistance: 2000 });
  // search area, last-seen point, drift line, base
  add({ polyline: { positions: m.areaCorners.map((xy) => { const [la, lo] = m.toLL(xy); return W(la, lo, F.seaH + 1); }), width: 3, material: C.Color.fromCssColorString('#F5C542') } });
  if (r.lat != null) {
    add({ position: W(r.lat, r.lon, F.seaH + 1), point: { pixelSize: 12, color: C.Color.fromCssColorString('#FF6B6B'), outlineColor: C.Color.WHITE, outlineWidth: 2, disableDepthTestDistance: 2000 }, label: lbl('Last seen · ' + (r.id || ''), '#FF6B6B', 20000) });
    add({ polyline: { positions: [W(r.lat, r.lon, F.seaH + 1), W(p.datum[0], p.datum[1], F.seaH + 1)], width: 2, material: new C.PolylineDashMaterialProperty({ color: C.Color.fromCssColorString('#FF6B6B') }) } });
  }
  add({ position: W(p.base[0], p.base[1], F.baseH + 1), point: { pixelSize: 11, color: C.Color.fromCssColorString('#061826'), outlineColor: C.Color.fromCssColorString('#58C9F3'), outlineWidth: 3, disableDepthTestDistance: 5000 }, label: lbl('Drone base · ' + p.baseName, '#58C9F3', 40000) });
  // drones: planned lawnmower route, live model, flown trail
  m.drones.forEach((d, k) => {
    const col = DCOL[k % DCOL.length], cc = C.Color.fromCssColorString(col);
    add({ polyline: { positions: d.wps.map((w) => { const [la, lo] = m.toLL(w.xy); return W(la, lo, F.seaH + p.alt); }), width: 1.5, material: new C.PolylineDashMaterialProperty({ color: cc.withAlpha(0.55), dashLength: 18 }) } });
    const pos = new C.CallbackProperty(() => { const s = droneState(d, simT()); return W(s.la, s.lo, s.h); }, false);
    const ori = new C.CallbackProperty(() => { const s = droneState(d, simT()), w = W(s.la, s.lo, s.h);
      return C.Transforms.headingPitchRollQuaternion(w, new C.HeadingPitchRoll(rad(s.hdg - 90), s.mode === 'landed' ? 0 : -0.1, 0)); }, false);
    let cacheT = -1, cache = [];
    const trail = new C.CallbackProperty(() => { const t = simT(), step = Math.floor(t / 4);
      if (step !== cacheT) { cacheT = step; cache = []; for (let s = 0; s <= t; s += Math.max(4, t / 400)) { const q = droneState(d, s); cache.push(W(q.la, q.lo, q.h)); } }
      const q = droneState(d, t); return cache.concat([W(q.la, q.lo, q.h)]); }, false);
    add({ polyline: { positions: trail, width: 3, material: new C.PolylineGlowMaterialProperty({ glowPower: 0.18, color: cc }) } });
    d._ent = add({ position: pos, orientation: ori, model: { uri: M.drone[k % 4], scale: 2.4, minimumPixelSize: 40, maximumScale: 600 }, label: lbl(d.id, col, 30000) });
  });
  // people and boats in the water, drifting with the current
  m.objs.forEach((ob) => {
    const pos = new C.CallbackProperty(() => { const [la, lo] = m.toLL(m.objAt(ob, simT())); return W(la, lo, F.seaH + (ob.cls === 'swimmer' ? 0.08 : 0.02)); }, false);
    const uri = ob.cls === 'boat' ? M.boat : ob.cls === 'jetski' ? M.jetski : ob.cls === 'buoy' ? M.buoy : ob.vest ? M.swimVest : M.swim;
    const hdg = rad((ob.hdg || 30) - 90);
    add({ position: pos, orientation: new C.CallbackProperty(() => C.Transforms.headingPitchRollQuaternion(pos.getValue(), new C.HeadingPitchRoll(hdg, 0, 0)), false), model: { uri, scale: ob.cls === 'swimmer' ? 1.25 : 1 } });
  });
  // the moment the person is detected
  if (m.firstHit) {
    const ob = m.objs.find((o) => o.id === m.firstHit.obj) || m.objs[0], hit = m.firstHit;
    const pos = new C.CallbackProperty(() => { const [la, lo] = m.toLL(m.objAt(ob, simT())); return W(la, lo, F.seaH + 0.3); }, false);
    add({ position: pos, show: new C.CallbackProperty(() => simT() >= hit.t, false),
      ellipse: { semiMinorAxis: 9, semiMajorAxis: 9, height: F.seaH + 0.3, fill: false, outline: true, outlineColor: C.Color.fromCssColorString('#5fe0b5'), outlineWidth: 3 },
      label: lbl(`Person detected · ${hit.drone} · conf ${hit.conf.toFixed(2)}`, '#5fe0b5', 8000) });
  }
  F.drone = Math.min(F.drone, m.drones.length - 1);
  renderBar(); setView(F.view, true);
}

/* ---------- cameras ---------- */
function setView(v, fly) {
  F.view = v; const C = F.C; if (!C || !F.viewer) return;
  document.querySelectorAll('#fly-views button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.fv === v)));
  const cam = F.viewer.camera; cam.lookAtTransform(C.Matrix4.IDENTITY);
  F.viewer.scene.screenSpaceCameraController.enableInputs = v === 'free' || v === 'overview';
  $('fly-hud').hidden = v !== 'first';
  if ((v === 'overview' || fly) && F.mdl && v !== 'first' && v !== 'third') {
    const p = F.mdl.p, c = W(p.datum[0], p.datum[1], F.seaH);
    cam.flyToBoundingSphere(new C.BoundingSphere(c, p.R * 1.25), { offset: new C.HeadingPitchRange(rad(p.dir + 200), rad(-32), p.R * 3.2), duration: 3 });
  }
}
function followCamera() {
  if (!F.on || !F.mdl || (F.view !== 'third' && F.view !== 'first')) return;
  const C = F.C, d = F.mdl.drones[F.drone]; if (!d) return;
  const s = droneState(d, simT()), pos = W(s.la, s.lo, s.h), cam = F.viewer.camera;
  if (F.view === 'third') cam.lookAt(pos, new C.HeadingPitchRange(rad(s.hdg), rad(-20), 32));
  else { cam.lookAtTransform(C.Matrix4.IDENTITY); cam.setView({ destination: W(s.la, s.lo, s.h - 0.4), orientation: { heading: rad(s.hdg), pitch: -rad(F.gimbal), roll: 0 } }); }
}
const toWin = () => F.C.SceneTransforms.worldToWindowCoordinates || F.C.SceneTransforms.wgs84ToWindowCoordinates;
let lastBar = 0;
function hud() {
  if (!F.on || !F.mdl) return;
  const now = performance.now(); if (now - lastBar > 400) { lastBar = now; renderBar(); }
  if (F.view !== 'first') return;
  const C = F.C, m = F.mdl, p = m.p, d = m.drones[F.drone], t = simT(); if (!d) return;
  const s = droneState(d, t), cam = F.viewer.camera;
  $('fly-hud-t').innerHTML = `<b>${esc(d.id)}</b> · ${esc(s.mode)}<br>ALT ${Math.round(s.h - F.seaH)} m<br>SPD ${s.mode === 'search' ? (p.v * 3.6).toFixed(0) : s.mode === 'landed' ? 0 : (p.v * 4.5).toFixed(0)} km/h<br>BAT ${Math.max(5, Math.round(100 - (t / (p.endurance * 60)) * 80))}%<br>${s.la.toFixed(5)}, ${s.lo.toFixed(5)}`;
  const seen = new Map(); m.events.forEach((e) => { if (!e.fp && e.drone === d.id && e.t <= t && !seen.has(e.obj)) seen.set(e.obj, e); });
  let used = 0; const box = $('fly-boxes'), W2 = toWin();
  for (const ob of m.objs) {
    const e = seen.get(ob.id); if (!e) continue;
    const [la, lo] = m.toLL(m.objAt(ob, t)), wp = W(la, lo, F.seaH + 0.3), dist = C.Cartesian3.distance(wp, cam.positionWC);
    if (dist > p.fw * 4) continue;
    const to = C.Cartesian3.subtract(wp, cam.positionWC, new C.Cartesian3()); if (C.Cartesian3.dot(to, cam.direction) <= 0) continue;
    const sc = W2(F.viewer.scene, wp); if (!sc) continue;
    const sz = Math.max(12, (ob.cls === 'boat' ? 5200 : ob.cls === 'jetski' ? 2600 : 1300) / dist);
    const el = F.boxes[used] || (F.boxes[used] = box.appendChild(document.createElement('div'))); used++;
    const target = ob.target && e.conf >= p.thr;
    el.className = 'fly-box ' + (target ? 'hit' : ob.cls === 'swimmer' ? 'weak' : 'ref'); el.hidden = false;
    el.style.cssText = `left:${sc.x - sz/2}px;top:${sc.y - sz/2}px;width:${ob.cls === 'boat' ? sz * 1.6 : sz}px;height:${sz}px`;
    el.innerHTML = `<i>${target ? 'PERSON ' : ''}${esc(ob.cls)} ${e.conf.toFixed(2)}</i>`;
  }
  for (let i = used; i < F.boxes.length; i++) F.boxes[i].hidden = true;
}

/* ---------- toolbar ---------- */
function renderBar() {
  const r = F.r; if (!r || !F.mdl) return;
  const m = F.mdl, t = simT(), hit = m.firstHit && t >= m.firstHit.t ? m.firstHit : null, end = t >= m.end;
  $('fly-drones').innerHTML = m.drones.map((d, k) => `<button type="button" data-fd="${k}" aria-pressed="${k === F.drone}"><i style="background:${DCOL[k % 4]}"></i>${esc(d.id)}</button>`).join('');
  $('fly-play').textContent = r.sim.paused ? 'Resume' : 'Pause';
  $('fly-speed').value = String(r.sim.speed);
  $('fly-stat').innerHTML = `<span class="mono">${esc(r.id)}</span> · ${esc(r.locText || '')} · T+${T.fmtDur(Math.min(t, m.end))} · ${m.drones.length} drones from ${esc(m.p.baseName)} · `
    + (hit ? `<b class="ok">Person detected by ${esc(hit.drone)} at T+${T.fmtDur(hit.t)}</b>` : end ? '<b>Search complete</b>' : '<b class="srch">Searching</b>');
}
function fillCases() {
  const sel = $('fly-case'), opts = F.list.map((r) => `<option value="${esc(r.id)}" ${F.r && F.r.id === r.id ? 'selected' : ''}>${esc(r.id)} · ${esc(r.locText || (T.EVENTS[r.event] || T.EVENTS.other).label)}</option>`).join('');
  if (sel.dataset.h !== opts) { sel.innerHTML = opts; sel.dataset.h = opts; }
}

/* ---------- page hooks called by portal.js ---------- */
window.TAWQ_FLY = {
  async show(selId) {
    F.on = true; $('fly-empty').hidden = true;
    if (F.viewer) F.viewer.useDefaultRenderLoop = true;
    if (!F.viewer) {
      $('fly-load').hidden = false;
      try { await initViewer(); } catch (e) { $('fly-load').textContent = 'Could not load the 3D engine. Check the internet connection and reload.'; return; }
      $('fly-load').hidden = true;
    }
    this.update(F.allList || [], selId, true);
  },
  hide() { F.on = false; if (F.viewer) F.viewer.useDefaultRenderLoop = false; },
  update(list, selId, force) {
    F.allList = list;
    F.list = list.filter((r) => r.sim && r.lat != null && (T.ACTIVE(r) || r.id === selId));
    if (!F.on || !F.viewer) return;
    const want = F.list.find((r) => r.id === (F.pick || selId)) || F.list.find((r) => r.id === selId) || F.list[0];
    fillCases();
    if (!want) { clearMission(); F.r = null; F.mdl = null; $('fly-empty').hidden = false; $('fly-hud').hidden = true; return; }
    $('fly-empty').hidden = true;
    if (force || !F.r || want.id + ':' + want.sim.seed !== F.key || JSON.stringify(want.sim.p) !== JSON.stringify(F.r.sim.p)) { buildMission(want); return; }
    F.r = want; renderBar();   // pause / speed changes only
  }
};
window.addEventListener('DOMContentLoaded', () => {
  $('fly-views').addEventListener('click', (e) => { const b = e.target.closest('[data-fv]'); if (b) setView(b.dataset.fv, true); });
  $('fly-drones').addEventListener('click', (e) => { const b = e.target.closest('[data-fd]'); if (!b) return; F.drone = +b.dataset.fd; renderBar(); if (F.view === 'overview' || F.view === 'free') setView('third'); });
  $('fly-case').onchange = (e) => { F.pick = e.target.value; const r = F.list.find((x) => x.id === F.pick); if (r) buildMission(r); };
  $('fly-play').onclick = () => { if (F.r && T.portal) T.portal.simCtl(F.r, F.r.sim.paused ? 'resume' : 'pause'); };
  $('fly-speed').onchange = (e) => { if (F.r && T.portal) T.portal.simCtl(F.r, 'speed', +e.target.value); };
  $('fly-gimbal').oninput = (e) => { F.gimbal = +e.target.value; };
  $('fly-style').value = F.style;
  $('fly-style').onchange = (e) => { store('tawq.fly.style', e.target.value); location.reload(); };
  $('fly-key-save').onclick = () => { const v = $('fly-key-in').value.trim(); if (!v) return; store('tawq.ion', v); store('tawq.fly.style', 'photo'); location.reload(); };
  $('fly-key-x').onclick = () => { $('fly-key').hidden = true; };
});
}
