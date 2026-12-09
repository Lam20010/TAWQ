/* TAWQ core: shared store, priority scoring, search-planning maths, deterministic drone simulation. */
{
const T = window.TAWQ = {};
T.PAL = { abyss: '#061826', steel: '#1C4E75', teal: '#2FA0C6', surf: '#58C9F3', mist: '#BDE5FF', yellow: '#38bdf8', coral: '#FF6B6B' };
T.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
T.num = (v, d) => { if (v == null || v === '') return d; const n = Number(v); return Number.isFinite(n) ? n : d; };
T.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
T.fmtTime = (ms) => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
T.fmtDur = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(x).padStart(2, '0'); };
T.ago = (ms) => { const m = Math.max(0, Math.round((Date.now() - ms) / 60000)); return m < 60 ? m + ' min' : m < 1440 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' m' : Math.floor(m / 1440) + ' d'; };
T.newId = () => { const d = new Date(); return 'TQ-' + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '-' + String(Math.floor(1000 + Math.random() * 9000)); };
T.toast = (msg, kind) => { const el = document.getElementById('toast'); if (!el) return; el.textContent = msg; el.dataset.kind = kind || ''; el.classList.add('show'); clearTimeout(T._tt); T._tt = setTimeout(() => el.classList.remove('show'), 4600); };
T.rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const rad = (d) => (d * Math.PI) / 180, deg = (r) => (r * 180) / Math.PI;
T.toXY = (lat, lon, o) => [(lon - o[1]) * 111320 * Math.cos(rad(o[0])), (lat - o[0]) * 110540];
T.fromXY = (x, y, o) => [o[0] + y / 110540, o[1] + x / (111320 * Math.cos(rad(o[0])))];
T.distM = (a, b) => { const [x, y] = T.toXY(b[0], b[1], a); return Math.hypot(x, y); };
T.dirName = (d) => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(((d % 360) + 360) % 360 / 45) % 8];
T.circlePoly = (lat, lon, r, n = 64) => { const pts = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; pts.push(T.fromXY(Math.cos(a) * r, Math.sin(a) * r, [lat, lon]).reverse()); } return pts; };

/* ---------- categories & priority ---------- */
T.EVENTS = {
  mob: { label: 'Man overboard', ar: 'سقوط من قارب', base: 50, color: '#FF6B6B' },
  swimmer: { label: 'Missing swimmer', ar: 'سبّاح مفقود', base: 46, color: '#38bdf8' },
  diver: { label: 'Missing diver', ar: 'غوّاص مفقود', base: 42, color: '#58C9F3' },
  boat: { label: 'Disabled boat', ar: 'قارب معطّل', base: 24, color: '#2FA0C6' },
  jetski: { label: 'Jet ski', ar: 'جت سكي', base: 22, color: '#BDE5FF' },
  other: { label: 'Other', ar: 'أخرى', base: 15, color: '#7FA3BF' }
};
T.STATUSES = ['new', 'confirmed', 'dispatched', 'searching', 'found', 'closed'];
T.ACTIVE = (r) => !['found', 'closed'].includes(r.status);
T.score = (r) => {
  const ev = T.EVENTS[r.event] || T.EVENTS.other;
  let s = ev.base;
  const mins = (Date.now() - (r.lastSeenAt || r.createdAt)) / 60000;
  s += T.clamp(mins / 4, 0, 22);
  s += T.clamp(((r.people || 1) - 1) * 5, 0, 15);
  if (r.flotation === false) s += 14; else if (r.flotation == null) s += 7;
  if (r.vulnerable) s += 10;
  const h = new Date().getHours(); if (h >= 18 || h < 5) s += 7;
  if (!T.ACTIVE(r)) s = 0;
  return Math.round(T.clamp(s, 0, 100));
};
T.level = (s) => (s >= 75 ? 'critical' : s >= 55 ? 'high' : s >= 35 ? 'medium' : 'low');

/* ---------- environment ---------- */
T.beaufort = (kt) => [1, 4, 7, 11, 17, 22, 28, 34, 41, 48, 56, 64].findIndex((v) => kt < v) < 0 ? 12 : [1, 4, 7, 11, 17, 22, 28, 34, 41, 48, 56, 64].findIndex((v) => kt < v);
T.BF_NAME = ['Calm', 'Light air', 'Light breeze', 'Gentle breeze', 'Moderate breeze', 'Fresh breeze', 'Strong breeze', 'Near gale', 'Gale', 'Strong gale', 'Storm', 'Violent storm', 'Hurricane'];
T.waveHeight = (kt) => { const u = kt * 0.5144; return +(Math.min(6, 0.016 * u * u + 0.05)).toFixed(1); };
T.sunElev = (lat, lon, ms) => {
  const d = new Date(ms), jd = ms / 86400000 + 2440587.5, n = jd - 2451545.0;
  const L = (280.46 + 0.9856474 * n) % 360, g = rad((357.528 + 0.9856003 * n) % 360);
  const lam = rad(L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)), eps = rad(23.439 - 0.0000004 * n);
  const dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
  const gmst = (18.697374558 + 24.06570982441908 * n) % 24;
  const ha = rad(((gmst * 15 + lon) - deg(ra)));
  const el = Math.asin(Math.sin(rad(lat)) * Math.sin(dec) + Math.cos(rad(lat)) * Math.cos(dec) * Math.cos(ha));
  return deg(el);
};
T.survival = (t) => t < 0.3 ? 'under 15 min' : t < 4.5 ? '30–90 min' : t < 10 ? '1–3 h' : t < 15.5 ? '1–6 h' : t < 21 ? '2–40 h' : t < 26.5 ? '3 h – indefinite' : 'indefinite (exhaustion-limited)';
/* Typical sea conditions by area and month, used as a starting point until the operator enters observed values. */
T.defaultConditions = (lat, lon, ms = Date.now()) => {
  const gulf = lon > 47.5, m = new Date(ms).getMonth();
  const winter = m <= 2 || m >= 10;
  return gulf ? { windKt: winter ? 15 : 11, windFrom: 330, curKn: 0.4, curTo: 150, waterC: winter ? 20 : 31, visKm: 8 }
    : { windKt: lat > 22 ? 13 : 10, windFrom: lat > 20 ? 330 : 160, curKn: 0.5, curTo: lat > 20 ? 150 : 330, waterC: winter ? 25 : 30, visKm: 10 };
};

/* ---------- search planning ---------- */
T.LEEWAY = { piw: [0.011, 0.07], piw_vest: [0.017, 0.07], raft: [0.036, 0.05], jetski: [0.034, 0.04], boat: [0.042, 0.05] };
T.OBJ_FACTOR = { piw: 0.65, piw_vest: 1, raft: 1, jetski: 1, boat: 1 };
T.CAM = { hfov: 73.7, px: 3840, imgsz: 1280, model: 'YOLO26s', recall: 0.88 };
T.plan = (i) => {
  const lat = i.lat, lon = i.lon;
  const [a, b] = T.LEEWAY[i.obj] || T.LEEWAY.piw_vest;
  const lw = i.windKt > 0 ? a * i.windKt + b : 0;
  const lwTo = (i.windFrom + 180) % 360;
  const ve = lw * Math.sin(rad(lwTo)) + i.curKn * Math.sin(rad(i.curTo));
  const vn = lw * Math.cos(rad(lwTo)) + i.curKn * Math.cos(rad(i.curTo));
  const speedKn = Math.hypot(ve, vn), dir = (deg(Math.atan2(ve, vn)) + 360) % 360;
  const hrs = i.hours, distM = speedKn * hrs * 1852;
  const datum = T.fromXY(ve * hrs * 1852, vn * hrs * 1852, [lat, lon]);
  const X = i.lkpErrM ?? 500, De = 0.3 * distM, E = Math.sqrt(X * X + De * De);
  let R = Math.max(300, 1.1 * E);
  const bf = T.beaufort(i.windKt), wave = T.waveHeight(i.windKt);
  const sun = T.sunElev(lat, lon, i.when || Date.now());
  const light = sun > 6 ? 'day' : sun > -6 ? 'twilight' : 'night';
  const fw = 2 * i.alt * Math.tan(rad(T.CAM.hfov / 2));
  const gsd = fw / T.CAM.px;
  const pxModel = 0.5 / (fw / T.CAM.imgsz);
  const recall = T.CAM.recall / (1 + Math.exp(-(pxModel - 5.5) / 1.4));
  const fSea = [1, 1, 0.96, 0.88, 0.75, 0.6, 0.45, 0.32, 0.22, 0.15, 0.1, 0.1, 0.1][bf];
  const fLight = { day: 1, twilight: 0.65, night: 0.4 }[light];
  const fVis = T.clamp(i.visKm / 3, 0.2, 1);
  const pPass = T.clamp(recall * fSea * fLight * (T.OBJ_FACTOR[i.obj] || 1) * fVis, 0.02, 0.97);
  const S = fw * 0.8, W = fw * pPass, C = W / S, POD = 1 - Math.exp(-C);
  const sigma = E / 1.1774;
  const windPenalty0 = T.clamp(1 - 0.012 * Math.max(0, i.windKt - 10), 0.4, 1);
  /* one sortie covers the highest-probability core first */
  const Rfull = R, sortieTrack = i.nDrones * i.droneSpeed * i.endurance * windPenalty0 * 60 * 0.7;
  R = Math.max(250, Math.min(Rfull, 0.5 * Math.sqrt(sortieTrack * S)));
  const erf = (x) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
  const POC = Math.pow(erf(R / (sigma * Math.SQRT2)), 2);
  const A = 4 * R * R, L = A / S;
  const windPenalty = 1 - 0.012 * Math.max(0, i.windKt - 10);
  const endurance = i.endurance * T.clamp(windPenalty, 0.4, 1);
  const grounded = i.windKt > 30 || i.visKm < 0.5;
  const v = i.droneSpeed;
  const searchMin = L / (i.nDrones * v) / 60;
  const altMax = 0.5 * T.CAM.imgsz / (10 * 2 * Math.tan(rad(T.CAM.hfov / 2)));
  return { leewayKn: lw, speedKn, dir, distM, datum, E, R, Rfull, core: R < Rfull - 1, A, areaKm2: A / 1e6, bf, bfName: T.BF_NAME[bf], wave, sun, light, fw, gsd, pxModel, recall, fSea, fLight, fVis, pPass, S, W, C, POD, POC, POS: POC * POD, L, endurance, grounded, searchMin, altMax, survival: T.survival(i.waterC), dronesFor30: Math.max(1, Math.ceil(((4 * Rfull * Rfull) / S) / (v * 1800))) };
};

/* ---------- drone fleet & bases ---------- */
T.BASES = [
  ['Haql', 29.29, 34.95], ['Duba', 27.35, 35.7], ['Al Wajh', 26.23, 36.47], ['Umluj', 25.05, 37.27], ['Yanbu', 24.08, 38.07], ['Rabigh', 22.8, 39.04],
  ['Jeddah', 21.48, 39.16], ['Al Lith', 20.15, 40.27], ['Al Qunfudhah', 19.12, 41.08], ['Jazan', 16.88, 42.55], ['Farasan', 16.7, 42.12],
  ['Al Khafji', 28.42, 48.5], ['Jubail', 27.01, 49.66], ['Ras Tanura', 26.64, 50.16], ['Dammam', 26.43, 50.11], ['Al Uqair', 25.65, 50.21]
];
T.FLEET = T.BASES.flatMap(([n, la, lo], bi) => [1, 2, 3].map((k) => ({ id: n.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() + '-' + k, base: n, lat: la, lon: lo, bi })));
T.nearestBase = (lat, lon) => T.BASES.map(([n, la, lo]) => ({ n, la, lo, d: T.distM([lat, lon], [la, lo]) })).sort((a, b) => a.d - b.d)[0];

/* ---------- deterministic search simulation ----------
   The case document stores only the launch parameters; every client rebuilds the same paths, target drift and detections from the seed. */
T.simClock = (sim) => sim ? sim.anchorSim + (Math.max(0, (sim.paused ? sim.anchorReal : Date.now()) - sim.anchorReal) / 1000) * sim.speed : 0;
const simCache = new Map();
T.simModel = (sim) => {
  const key = JSON.stringify([sim.seed, sim.p, !!sim.real]);
  if (simCache.has(key)) return simCache.get(key);
  const p = sim.p, rnd = T.rng(sim.seed), o = p.datum;
  const ax = rad(p.dir), ux = [Math.sin(ax), Math.cos(ax)], uy = [Math.cos(ax), -Math.sin(ax)]; /* along-drift, cross-drift */
  const P = (a, c) => [a * ux[0] + c * uy[0], a * ux[1] + c * uy[1]];
  const baseXY = T.toXY(p.base[0], p.base[1], o);
  const N = p.droneIds.length, R = p.R, strip = (2 * R) / N, S = p.S;
  const drones = p.droneIds.map((id, k) => {
    const c0 = -R + k * strip + S / 2, c1 = -R + (k + 1) * strip - S / 4;
    const wps = [{ xy: [baseXY[0] + (k - (N - 1) / 2) * 30, baseXY[1]], mode: 'transit' }];
    let dirA = k % 2 ? 1 : -1, first = true;
    for (let c = c0; c <= c1 + 1e-6; c += S) {
      const a0 = -R * dirA, a1 = R * dirA;
      wps.push({ xy: P(a0, c), mode: first ? 'transit' : 'search' }); first = false;
      wps.push({ xy: P(a1, c), mode: 'search' });
      dirA = -dirA;
    }
    wps.push({ xy: wps[0].xy, mode: 'rtb' });
    const seg = []; let t = 0;
    for (let j = 1; j < wps.length; j++) { const a = wps[j - 1].xy, b = wps[j].xy, len = Math.hypot(b[0] - a[0], b[1] - a[1]); const sp = wps[j].mode === 'search' ? p.v : p.v * 1.25; seg.push({ a, b, len, t0: t, t1: t + len / sp, mode: wps[j].mode }); t += len / sp; }
    const maxT = p.endurance * 60;
    return { id, k, seg, total: Math.min(t, maxT), full: t, wps };
  });
  const posAt = (d, t) => {
    const tt = T.clamp(t, 0, d.full);
    let s = d.seg.find((x) => tt <= x.t1) || d.seg[d.seg.length - 1];
    /* battery limit: after endurance, fly home in a straight line */
    if (t > d.total && d.total < d.full) {
      const cut = posAt({ ...d, total: Infinity }, d.total), home = d.seg[0].a, back = Math.hypot(home[0] - cut.xy[0], home[1] - cut.xy[1]) / (p.v * 1.25);
      const f = T.clamp((t - d.total) / back, 0, 1);
      return { xy: [cut.xy[0] + (home[0] - cut.xy[0]) * f, cut.xy[1] + (home[1] - cut.xy[1]) * f], hdg: (deg(Math.atan2(home[0] - cut.xy[0], home[1] - cut.xy[1])) + 360) % 360, mode: f >= 1 ? 'landed' : 'rtb' };
    }
    if (t >= d.full) return { xy: d.seg[0].a, hdg: 0, mode: 'landed' };
    const f = s.len ? (tt - s.t0) / (s.t1 - s.t0) : 1;
    return { xy: [s.a[0] + (s.b[0] - s.a[0]) * f, s.a[1] + (s.b[1] - s.a[1]) * f], hdg: (deg(Math.atan2(s.b[0] - s.a[0], s.b[1] - s.a[1])) + 360) % 360, mode: s.mode };
  };
  /* target and other objects (metres from datum); everything drifts with the surface drift */
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd());
  const sig = p.E / 1.1774;
  const vd = [Math.sin(ax) * p.driftMs, Math.cos(ax) * p.driftMs];
  const objs = [{ id: 'T', cls: 'swimmer', xy: [gauss() * sig * 0.8, gauss() * sig * 0.8], v: vd, target: true }];
  if (p.obj === 'piw_vest') objs[0].vest = true;
  const nB = 2 + Math.floor(rnd() * 3), nBu = 1 + Math.floor(rnd() * 2), nJ = rnd() < 0.5 ? 1 : 0;
  for (let j = 0; j < nB; j++) objs.push({ id: 'B' + j, cls: 'boat', xy: [(rnd() * 2 - 1) * R, (rnd() * 2 - 1) * R], v: [vd[0] * 0.4, vd[1] * 0.4], hdg: rnd() * 360 });
  for (let j = 0; j < nBu; j++) objs.push({ id: 'U' + j, cls: 'buoy', xy: [(rnd() * 2 - 1) * R, (rnd() * 2 - 1) * R], v: [0, 0] });
  for (let j = 0; j < nJ; j++) objs.push({ id: 'J' + j, cls: 'jetski', xy: [(rnd() * 2 - 1) * R, (rnd() * 2 - 1) * R], v: [(rnd() - 0.5) * 3, (rnd() - 0.5) * 3], hdg: rnd() * 360 });
  if (p.obj === 'boat' || p.obj === 'jetski') { objs[0].cls = p.obj === 'boat' ? 'boat' : 'jetski'; objs[0].hdg = rnd() * 360; }
  const objAt = (ob, t) => [ob.xy[0] + ob.v[0] * t, ob.xy[1] + ob.v[1] * t];
  /* precompute detections: one roll per second of contact, first hit per pass per object */
  const half = p.fw / 2, events = [];
  const pTarget = p.pPass, pOther = { boat: 0.97, buoy: 0.9, jetski: 0.93, swimmer: p.pPass };
  const fpRate = 1 / (300 / (1 + p.bf * 0.6));
  drones.forEach((d) => {
    const inPass = {};
    for (let t = 0; t <= d.total; t += 1) {
      const ps = posAt(d, t); if (ps.mode !== 'search') { for (const k in inPass) inPass[k] = false; continue; }
      for (const ob of objs) {
        const q = objAt(ob, t), dx = q[0] - ps.xy[0], dy = q[1] - ps.xy[1];
        const h = rad(ps.hdg), along = dx * Math.sin(h) + dy * Math.cos(h), cross = dx * Math.cos(h) - dy * Math.sin(h);
        const inside = Math.abs(cross) < half && Math.abs(along) < half * 0.56;
        if (!inside) { if (inPass[ob.id] === 'done') inPass[ob.id] = false; continue; }
        if (inPass[ob.id] === 'done') continue;
        const pp = ob.target ? pTarget : pOther[ob.cls];
        const contactS = Math.max(2, (half * 1.12) / p.v);
        const psec = 1 - Math.pow(1 - pp, 1 / contactS);
        if (rnd() < psec) {
          const conf = ob.target ? T.clamp(0.45 + pp * 0.45 + (rnd() - 0.5) * 0.12, 0.3, 0.97) : T.clamp(0.8 + rnd() * 0.17, 0.5, 0.99);
          events.push({ t, drone: d.id, obj: ob.id, cls: ob.cls, target: !!ob.target, conf: +conf.toFixed(2), xy: q });
          inPass[ob.id] = 'done';
        }
      }
      if (rnd() < fpRate) events.push({ t, drone: d.id, obj: 'FP' + t, cls: 'swimmer', fp: true, conf: +(0.22 + rnd() * 0.25).toFixed(2), xy: [ps.xy[0] + (rnd() - 0.5) * p.fw * 0.8, ps.xy[1] + (rnd() - 0.5) * p.fw * 0.4] });
    }
  });
  events.sort((a, b) => a.t - b.t);
  if (sim.real) events.length = 0;   /* real-model mode: detections come only from the YOLO backend (r.scan.hits) */
  const firstHit = events.find((e) => e.target && e.conf >= p.thr);
  const model = { p, drones, objs, posAt, objAt, events, firstHit, end: Math.max(...drones.map((d) => d.full + 1)), toLL: (xy) => T.fromXY(xy[0], xy[1], o), areaCorners: [P(-R, -R), P(R, -R), P(R, R), P(-R, R), P(-R, -R)], P, ux, uy };
  simCache.set(key, model);
  return model;
};
T.simLaunchParams = (r, pl, opts) => {
  const nb = T.nearestBase(r.lat, r.lon);
  return {
    datum: pl.datum, dir: Math.round(pl.dir), R: Math.round(pl.R), E: Math.round(pl.E), S: Math.round(pl.S), fw: Math.round(pl.fw), v: opts.droneSpeed,
    endurance: Math.round(pl.endurance), driftMs: +(pl.speedKn * 0.5144).toFixed(3), pPass: +pl.pPass.toFixed(3), bf: pl.bf, obj: opts.obj, thr: 0.5, alt: opts.alt,
    base: [nb.la, nb.lo], baseName: nb.n, droneIds: opts.droneIds, windKt: opts.windKt, POD: +pl.POD.toFixed(3), POC: +pl.POC.toFixed(3)
  };
};

/* ---------- places & search ---------- */
T.SPOTS = [
  ['Jeddah Corniche', 'كورنيش جدة', 21.585, 39.11], ['Obhur', 'أبحر', 21.71, 39.09], ['Thuwal (KAUST)', 'ثول', 22.3, 39.1], ['King Abdullah Economic City', 'مدينة الملك عبدالله الاقتصادية', 22.4, 39.09],
  ['Rabigh', 'رابغ', 22.8, 39.03], ['Yanbu', 'ينبع', 24.09, 38.06], ['Umluj', 'أملج', 25.05, 37.26], ['Al Wajh', 'الوجه', 26.24, 36.45], ['Duba', 'ضباء', 27.35, 35.69],
  ['Sharma', 'شرما', 28.02, 35.25], ['Magna', 'مقنا', 28.42, 34.75], ['Haql', 'حقل', 29.29, 34.94], ['Al Lith', 'الليث', 20.15, 40.27], ['Al Qunfudhah', 'القنفذة', 19.13, 41.08],
  ['Al Birk', 'البرك', 18.21, 41.54], ['Al Shuqaiq', 'الشقيق', 17.72, 42.02], ['Jazan', 'جازان', 16.89, 42.55], ['Farasan Island', 'جزيرة فرسان', 16.7, 42.12],
  ['Half Moon Bay', 'شاطئ نصف القمر', 26.2, 50.22], ['Al Khobar Corniche', 'كورنيش الخبر', 26.29, 50.22], ['Dammam Corniche', 'كورنيش الدمام', 26.45, 50.11], ['Jubail', 'الجبيل', 27.01, 49.66],
  ['Ras Tanura', 'رأس تنورة', 26.64, 50.16], ['Al Khafji', 'الخفجي', 28.42, 48.5], ['Al Uqair', 'العقير', 25.65, 50.21], ['Tarout Island', 'جزيرة تاروت', 26.57, 50.07]
];
/* land / sea (OpenStreetMap coastline, Saudi coasts) — so a search never starts on land */
T._land = null;
T.loadLand = () => (T._landP = T._landP || fetch('data/land_fine.json').then((r) => r.json()).then((g) => {
  const polys = g.geometry.type === 'Polygon' ? [g.geometry.coordinates] : g.geometry.coordinates;
  T._land = polys.map((rings) => { let a = 180, b = 90, c = -180, d = -90; rings[0].forEach(([x, y]) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }); return { box: [a, b, c, d], rings }; });
  return T._land; }).catch(() => (T._land = [])));
const inRing = (x, y, ring) => { let ins = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins; } return ins; };
T.onLand = (lat, lon) => { if (!T._land) return false; for (const p of T._land) { const [a, b, c, d] = p.box; if (lon < a || lon > c || lat < b || lat > d) continue; if (inRing(lon, lat, p.rings[0]) && !p.rings.slice(1).some((h) => inRing(lon, lat, h))) return true; } return false; };
/* nearest water to a point on land (searched in growing rings up to 6 km); null if already at sea */
T.toSea = async (lat, lon) => {
  await T.loadLand(); if (!T.onLand(lat, lon)) return null;
  const kx = 111320 * Math.cos(lat * Math.PI / 180);
  for (let d = 40; d <= 6000; d = Math.round(d * 1.25)) for (let a = 0; a < 360; a += 10) {
    const la = lat + (d * Math.cos(a * Math.PI / 180)) / 111320, lo = lon + (d * Math.sin(a * Math.PI / 180)) / kx;
    if (!T.onLand(la, lo)) { const la2 = lat + ((d + 60) * Math.cos(a * Math.PI / 180)) / 111320, lo2 = lon + ((d + 60) * Math.sin(a * Math.PI / 180)) / kx; return { lat: +la2.toFixed(5), lon: +lo2.toFixed(5), movedM: d + 60 }; }
  }
  return null;
};
T.places = null;
T.loadPlaces = () => (T._plP = T._plP || fetch('data/places.json').then((r) => r.json()).then((d) => (T.places = d)).catch(() => (T.places = { places: [], ports: [], airports: [] })));
T.searchPlaces = async (q) => {
  const d = await T.loadPlaces();
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ًͯ-ٰٟ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/[‘’'`ʻ]/g, '').trim();
  const n = norm(q); if (n.length < 2) return [];
  const all = [...T.SPOTS.map(([en, ar, la, lo]) => ({ name: en, alt: ar, la, lo, kind: 'coast', rank: 4 })),
    ...d.ports.map(([nm, la, lo]) => ({ name: nm + ' port', la, lo, kind: 'port', rank: 2 })),
    ...d.airports.map(([nm, la, lo]) => ({ name: nm, la, lo, kind: 'airport', rank: 1 })),
    ...d.places.map(([nm, ar, la, lo, pop]) => ({ name: nm, alt: ar, la, lo, kind: 'town', rank: pop > 1e5 ? 3 : 0 }))];
  return all.filter((p) => norm(p.name).includes(n) || (p.alt && norm(p.alt).includes(n)))
    .sort((a, b) => ((norm(b.name).startsWith(n) || norm(b.alt).startsWith(n)) - (norm(a.name).startsWith(n) || norm(a.alt).startsWith(n))) || b.rank - a.rank).slice(0, 6);
};

/* ---------- geolocation (works where the page is allowed to ask) ---------- */
T.locate = () => new Promise((res, rej) => {
  if (!navigator.geolocation) { rej({ code: 'unsupported' }); return; }
  let done = false; const to = setTimeout(() => { if (!done) { done = true; rej({ code: 'timeout' }); } }, 12000);
  try {
    navigator.geolocation.getCurrentPosition((p) => { if (done) return; done = true; clearTimeout(to); res({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy }); },
      (e) => { if (done) return; done = true; clearTimeout(to); rej({ code: e && e.code === 1 ? 'denied' : 'unavailable', msg: e && e.message }); }, { enableHighAccuracy: true, timeout: 11000, maximumAge: 30000 });
  } catch (e) { done = true; clearTimeout(to); rej({ code: 'blocked' }); }
});

/* ---------- store (shared db when available, this browser otherwise) ---------- */
const listeners = new Set();
(() => {
  const f0 = window.fetch.bind(window);
  window.fetch = (url, opt = {}) => {
    const u = typeof url === 'string' ? url : (url && url.url) || '';
    const m = (opt.method || 'GET').toUpperCase();
    if (/^(\/?api\/|\.\/api\/)/.test(u)) {
      const h = new Headers(opt.headers || {});
      h.set('ngrok-skip-browser-warning', '1');               // never get ngrok's warning page instead of data
      if (m !== 'GET' && T.isOps && !h.has('X-Tawq')) h.set('X-Tawq', '1');
      opt = { ...opt, headers: h };
    }
    return f0(url, opt);
  };
})();
T.store = {
  mode: 'connecting', reports: [], db: null,
  on(fn) { listeners.add(fn); if (this.view) fn(this.view); return () => listeners.delete(fn); },
  emit() { const list = this.reports.map((r) => ({ ...r, score: T.score(r) })); list.forEach((r) => (r.level = T.level(r.score))); this.view = list; listeners.forEach((fn) => { try { fn(list); } catch (e) { console.error(e); } }); },
  setConn(mode, text) { this.mode = mode; document.querySelectorAll('[data-conn]').forEach((c) => { c.className = 'conn ' + mode; c.querySelector('span').textContent = text; }); },
  async init() {
    let db = null;
    try { db = window.claude && window.claude.use ? await window.claude.use('db') : null; } catch (e) { db = null; }
    if (!db) { if (await this.useServer()) return; this.useLocal(); return; }
    this.db = db;
    const timer = setTimeout(() => this.setConn('local', 'Database slow — showing what is loaded'), 10000);
    db.collection('reports').orderBy('createdAt', 'desc').limit(500).onSnapshot((snap) => {
      if (!snap.metadata.fromCache) clearTimeout(timer);
      const prev = new Set(this.reports.map((r) => r.id));
      this.reports = snap.docs.map((d) => ({ ...d.data(), id: d.id }));
      if (this._loaded) this.reports.forEach((r) => { if (!prev.has(r.id)) T.onNewReport && T.onNewReport(r); });
      this._loaded = true;
      this.setConn('live', 'Live · shared');
      this.emit();
    }, () => { clearTimeout(timer); this.setConn('local', 'Database unavailable — local session'); this.db = null; });
  },
  /* hosted version: the TAWQ server keeps the reports and streams changes (Server-Sent Events).
     Operators (signed in) get every report; a reporter's browser only gets its own, proven by per-report tokens. */
  async useServer() {
    if (!/^https?:$/.test(location.protocol)) return false;
    let ses;
    try { const r = await fetch('api/session', { cache: 'no-store' }); if (!r.ok) return false; ses = await r.json(); } catch (e) { return false; }
    T.isOps = !!ses.ops;
    this.api = true;
    await this.connect();
    window.dispatchEvent(new Event('tawq:store-ready'));
    return true;
  },
  toks() { try { return JSON.parse(localStorage.getItem('tawq.toks') || '{}'); } catch (e) { return {}; } },
  async connect() {
    if (this.es) { this.es.close(); this.es = null; }
    const t = this.toks(), ids = Object.keys(t).slice(-30);
    const q = `ids=${encodeURIComponent(ids.join(','))}&tok=${encodeURIComponent(ids.map((i) => t[i]).join(','))}`;
    const list = T.isOps ? 'api/reports' : 'api/my?' + q, stream = T.isOps ? 'api/stream' : 'api/my/stream?' + q;
    try { const r = await fetch(list, { cache: 'no-store' }); if (r.ok) this.reports = await r.json(); else if (r.status === 401) { T.isOps = false; return this.connect(); } } catch (e) { /* offline */ }
    this._loaded = true; this.setConn('live', T.isOps ? 'Live · shared' : 'Live'); this.emit();
    const es = this.es = new EventSource(stream);
    es.onopen = () => this.setConn('live', T.isOps ? 'Live · shared' : 'Live');
    es.onmessage = (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
      if (m.type === 'all') { this.reports = m.reports || []; this.emit(); return; }
      if (m.type === 'upsert' && m.report) {
        const i = this.reports.findIndex((x) => x.id === m.report.id);
        if (i >= 0) this.reports[i] = m.report; else { this.reports.unshift(m.report); T.onNewReport && T.onNewReport(m.report); }
        this.reports.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)); this.emit();
      }
    };
    es.onerror = () => { this.setConn('local', 'Reconnecting…'); };
  },
  async login(key) {
    const r = await fetch('api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) });
    let j = {}; try { j = await r.json(); } catch (e) { j = {}; }
    if (!r.ok) throw new Error(j.error || 'Sign-in failed');
    T.isOps = true; await this.connect(); return true;
  },
  async logout() { try { await fetch('api/logout', { method: 'POST', headers: { 'X-Tawq': '1' } }); } catch (e) { /* */ } T.isOps = false; location.hash = '#home'; location.reload(); },
  async _send(method, url, body) {
    const h = { 'Content-Type': 'application/json' };
    if (T.isOps) h['X-Tawq'] = '1';
    const m = url.match(/^api\/reports\/(.+)$/);
    if (m && !T.isOps) { const t = this.toks()[decodeURIComponent(m[1])]; if (t) h['X-Report-Token'] = t; }
    const r = await fetch(url, { method, headers: h, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('server ' + r.status);
    let j = {}; try { j = await r.json(); } catch (e) { j = {}; }
    if (j.token && body && body.id) { const t = this.toks(); t[body.id] = j.token; try { localStorage.setItem('tawq.toks', JSON.stringify(t)); } catch (e) { /* */ } if (!T.isOps) this.connect(); }
    return j;
  },
  useLocal() { this.db = null; this.setConn('local', 'Local session (not shared)'); this.reports = []; this.emit(); },
  async add(r) {
    if (this.api) { if (!this.reports.some((x) => x.id === r.id)) { this.reports.unshift(r); this.emit(); } await this._send('POST', 'api/reports', r); return; }
    if (this.db) await this.db.collection('reports').doc(r.id).set(r);
    else { this.reports.unshift(r); this.emit(); T.onNewReport && T.onNewReport(r); }
  },
  async patch(id, data) {
    const apply = (x) => { const { _append, ...rest } = data; Object.assign(x, rest); if (_append) Object.entries(_append).forEach(([k, v]) => { x[k] = [...(x[k] || []), v].slice(-80); }); };
    if (this.api) { const x = this.reports.find((q) => q.id === id); if (x) { apply(x); this.emit(); } await this._send('PATCH', 'api/reports/' + encodeURIComponent(id), data); return; }
    if (this.db) { const cur = this.get(id) || {}; const x = { ...cur }; apply(x); const { _append, ...rest } = data; const out = { ...rest }; if (_append) Object.keys(_append).forEach((k) => (out[k] = x[k])); await this.db.doc('reports/' + id).update(out); return; }
    const r = this.reports.find((x) => x.id === id); if (r) apply(r); this.emit();
  },
  get(id) { return (this.view || []).find((r) => r.id === id); }
};
T.pushUpdate = async (r, entry, extra = {}) => {
  await T.store.patch(r.id, { ...extra, _append: { updates: { t: Date.now(), ...entry } } });
};

/* ---------- capabilities ---------- */
T.cap = {};
T.useCap = async (name) => {
  if (name in T.cap) return T.cap[name];
  try { T.cap[name] = window.claude && window.claude.use ? await window.claude.use(name) : null; } catch (e) { T.cap[name] = null; }
  return T.cap[name];
};

/* ---------- report building & parsing ---------- */
T.parseReport = async (text, hints) => {
  const sample = await T.useCap('sample');
  if (sample) {
    try {
      const prompt = 'You extract structured data from a maritime emergency report for a search-and-rescue system in Saudi Arabia (Red Sea and Arabian Gulf). The report may be in any Saudi dialect, MSA, English, Urdu, Hindi, Filipino or a mix. Return ONLY JSON with keys: event (one of mob, swimmer, diver, boat, jetski, other), target (short English), description (short English: clothing, colours, flotation), people (integer), flotation (true, false or null), vulnerable (true if child, elderly, injured or non-swimmer), last_seen_minutes_ago (number or null), location_text (short English), reference_objects (array of short English nouns), summary_en (one sentence in English), language (ISO code). Hints: ' + JSON.stringify(hints) + '\nReport:\n"""' + text + '"""';
      const out = await sample.json(prompt, { modelTier: 'quick' });
      if (out && typeof out === 'object') return { ...out, _by: 'claude' };
    } catch (e) { /* fall back */ }
  }
  const t = text.toLowerCase(), has = (...w) => w.some((x) => t.includes(x));
  const event = hints.event || (has('overboard', 'fell', 'سقط', 'طاح', 'وقع', 'گر', 'गिर', 'nahulog') ? 'mob' : has('diver', 'غواص', 'غوّاص') ? 'diver' : has('jet', 'جت') ? 'jetski' : has('engine', 'disabled', 'معطل', 'عطل', 'خربان') ? 'boat' : has('swim', 'سباح', 'سبّاح', 'تیراک', 'तैराक', 'langoy') ? 'swimmer' : 'other');
  const m = t.match(/(\d+)\s*(min|دقيق|منٹ|मिनट|minuto)/);
  return { event, target: event === 'boat' ? 'Vessel' : 'Person in water', description: has('orange', 'برتقال', 'نارنج') ? 'Orange clothing / life jacket' : '', people: hints.people || 1, flotation: hints.flotation ?? null, vulnerable: has('child', 'طفل', 'ولد', 'بنت', 'بچ', 'बच्च', 'bata'), last_seen_minutes_ago: hints.minutes ?? (m ? Number(m[1]) : null), location_text: '', reference_objects: [], summary_en: text.slice(0, 160), language: /[؀-ۿ]/.test(text) ? 'ar' : /[ऀ-ॿ]/.test(text) ? 'hi' : 'en', _by: 'keywords' };
};
T.buildReport = (p, extra) => {
  const now = Date.now(), mins = T.num(p.last_seen_minutes_ago, null);
  return {
    id: T.newId(), createdAt: now, status: 'new', channel: extra.channel, lang: p.language || extra.lang || 'en',
    text: extra.text || '', summary: p.summary_en || '', event: T.EVENTS[p.event] ? p.event : 'other',
    target: p.target || '', description: p.description || '', people: Math.max(1, Math.round(T.num(p.people, 1))),
    flotation: p.flotation === true ? true : p.flotation === false ? false : null, vulnerable: !!p.vulnerable,
    lastSeenAt: mins != null ? now - mins * 60000 : now, refs: Array.isArray(p.reference_objects) ? p.reference_objects.slice(0, 6).map(String) : (typeof p.reference_objects === 'string' ? p.reference_objects.split(',').map((s) => s.trim()).filter(Boolean) : []),
    locText: p.location_text || '', lat: T.num(extra.lat ?? p.lat, null), lon: T.num(extra.lon ?? p.lon, null),
    locSource: extra.locSource || (extra.lat != null ? 'pin' : (p.lat != null ? 'estimated' : 'none')), locRadiusM: extra.radius || null, contact: extra.contact || p.contact || '',
    drone: null, search: null, sim: null, chat: [], updates: [{ t: now, by: 'system', s: 'new', note: 'Report received via ' + extra.channel }]
  };
};
/* reporter leads: every new message the reporter sends after the report (typed in the app or told to the voice agent).
   A lead that sounds like something seen on the water is flagged as a possible sighting. */
T.SIGHT_RE = /(float|floating|see |saw|seen|spot|something|object|waving|wave at|light|flare|smoke|debris|orange|jacket|head|swimm|boat|kayak|يطف|طاف|أشوف|اشوف|شفت|شايف|اشوفه|أشوفه|لمحت|شي |شيء|شي$|أحد|احد|يلوح|يأشر|ضوء|نور|دخان|قارب|طرّاد|جاكيت|سترة|راس|رأس|بعيد|قريب|يسبح)/i;
T.leads = (r) => (r && r.chat || []).filter((m) => m.by === 'reporter').map((m) => ({ t: m.t, text: m.text, sighting: T.SIGHT_RE.test(' ' + m.text + ' ') }));
T.unseenLeads = (r) => T.leads(r).filter((l) => l.t > (r.leadsSeenT || 0));
T.pushChat = async (r, by, text, extra = {}) => {
  await T.store.patch(r.id, { ...extra, _append: { chat: { t: Date.now(), by, text: String(text).slice(0, 600) } } });
};

window.addEventListener('DOMContentLoaded', () => T.store.init());
}
