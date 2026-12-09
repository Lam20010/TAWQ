/* TAWQ · "Follow one rescue" — a guided story on the real map.
   Satellite imagery (Esri World Imagery) over real terrain, at a real beach (North Obhur, Jeddah).
   The search area, drift and track spacing come from TAWQ's own planner (T.plan) with typical
   conditions for the place and month, so every number on screen is computed, not drawn by hand.
   The witness, swimmer and detection are an example scenario and labelled as such. */
(() => {
  'use strict';
  const T = window.TAWQ, root = document.getElementById('ld-scene');
  if (!root || !T || !window.maplibregl) return;
  const box = root.querySelector('.sc-map'), card = root.querySelector('.sc-card'), tabs = root.querySelector('.sc-tabs');
  const h = card.querySelector('h3'), p = card.querySelector('p'), stepN = card.querySelector('.sc-n'), facts = card.querySelector('.sc-facts');
  const prevB = root.querySelector('[data-sc=prev]'), nextB = root.querySelector('[data-sc=next]'), playB = root.querySelector('[data-sc=play]');
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const lang = () => (document.getElementById('landing')?.getAttribute('lang') === 'ar' ? 'ar' : 'en');
  const fmt = (n, d = 0) => Number(n).toLocaleString(lang() === 'ar' ? 'ar-SA' : 'en-US', { maximumFractionDigits: d, minimumFractionDigits: d });

  /* ---------- the scenario: real place, computed plan ---------- */
  const WITNESS = [21.7000, 39.0886];          // on the beach (checked against the OSM coastline)
  const LKP = [21.7004, 39.0842];               // last seen, ~450 m offshore
  const MIN_AGO = 25;
  const cond = T.defaultConditions(LKP[0], LKP[1]);
  const plan = T.plan({ lat: LKP[0], lon: LKP[1], hours: MIN_AGO / 60 + 0.25, ...cond, obj: 'piw', alt: 45, nDrones: 3, droneSpeed: 15, endurance: 40, lkpErrM: 80, when: Date.now() });
  const D = plan.datum, R = plan.R, S = Math.max(plan.S, 40);
  const ll = (x, y) => T.fromXY(x, y, D);
  const square = [[-R, -R], [R, -R], [R, R], [-R, R], [-R, -R]].map(([x, y]) => ll(x, y));
  /* three strips, one per drone, north-south lawnmower legs spaced S apart */
  const strips = [0, 1, 2].map((k) => {
    const x0 = -R + (2 * R * k) / 3, x1 = -R + (2 * R * (k + 1)) / 3, pts = [];
    let i = 0; for (let x = x0 + S / 2; x < x1; x += S, i++) { const y0 = i % 2 ? R - S / 2 : -R + S / 2, y1 = i % 2 ? -R + S / 2 : R - S / 2; pts.push([x, y0], [x, y1]); }
    return pts;
  });
  const lenOf = (pts) => pts.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
  const SWIM = (() => { const pts = strips[1]; const a = pts[Math.max(0, Math.floor(pts.length / 2) - 1)] || [0, 0]; return [a[0], R * 0.18]; })();
  const SWIM_LL = ll(SWIM[0], SWIM[1]);
  const BOAT_PATH = [[21.7235, 39.0735], [21.7105, 39.0765], ll(SWIM[0] - 25, SWIM[1] + 30)];
  const routeM = BOAT_PATH.slice(1).reduce((s, q, i) => s + T.distM(BOAT_PATH[i], q), 0);
  const BOAT_KN = 25, boatMin = routeM / (BOAT_KN * 0.5144) / 60;
  const searchMin = Math.max(...strips.map(lenOf)) / 15 / 60;
  const compass = (d) => (lang() === 'ar' ? ['الشمال', 'الشمال الشرقي', 'الشرق', 'الجنوب الشرقي', 'الجنوب', 'الجنوب الغربي', 'الغرب', 'الشمال الغربي'] : ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'])[Math.round(d / 45) % 8];

  const STOPS = [
    { key: 'report', cam: { center: [WITNESS[1] - 0.0012, WITNESS[0] + 0.0004], zoom: 16.6, pitch: 58, bearing: 68 },
      en: () => ['A witness reports it', 'On North Obhur beach, someone opens the app. The phone sends the exact spot, and the app asks who is missing, how many, whether they wear a life jacket and when they were last seen.', [['Last seen', `${MIN_AGO} min ago`], ['Person', '1 adult, no life jacket'], ['Phone accuracy', '±20 m']]],
      ar: () => ['شاهد يبلّغ', 'على شاطئ أبحر الشمالية يفتح شخص التطبيق. يرسل الجوال الموقع بدقة، ويسأل التطبيق عن المفقود وعددهم وهل عليهم سترة نجاة ومتى شوهدوا آخر مرة.', [['آخر مشاهدة', `قبل ${fmt(MIN_AGO)} دقيقة`], ['المفقود', 'بالغ واحد بلا سترة'], ['دقة الجوال', '±٢٠ م']]] },
    { key: 'plan', cam: { center: [D[1] + 0.001, D[0] + 0.001], zoom: 14.4, pitch: 45, bearing: 20 },
      en: () => ['The search area is planned', `Wind from the ${compass(cond.windFrom)} and the current push a person in the water about ${fmt(plan.speedKn, 1)} knots toward the ${compass(plan.dir)}. The planner moves the last-seen point to where they are most likely now and sizes the first search box.`, [['Drift', `${fmt(plan.distM)} m to the ${compass(plan.dir)}`], ['Search box', `${fmt(plan.areaKm2, 2)} km²`], ['Chance it holds them', `${fmt(plan.POC * 100)}%`]]],
      ar: () => ['تخطيط منطقة البحث', `الرياح القادمة من ${compass(cond.windFrom)} والتيار يدفعان الشخص في الماء بنحو ${fmt(plan.speedKn, 1)} عقدة نحو ${compass(plan.dir)}. ينقل المخطط نقطة آخر مشاهدة إلى المكان الأرجح الآن ويحدد مربع البحث الأول.`, [['الانجراف', `${fmt(plan.distM)} م نحو ${compass(plan.dir)}`], ['مربع البحث', `${fmt(plan.areaKm2, 2)} كم²`], ['احتمال وجوده فيه', `${fmt(plan.POC * 100)}٪`]]] },
    { key: 'search', cam: { center: [D[1], D[0] - 0.0006], zoom: 15.1, pitch: 55, bearing: -25 },
      en: () => ['Drones sweep the water', `Three drones fly at 45 m, each covering its own strip. Legs are ${fmt(S)} m apart so the camera footprints overlap. Playback here is sped up.`, [['Altitude', '45 m'], ['Camera width', `${fmt(plan.fw)} m`], ['Time to cover', `${fmt(searchMin)} min`]]],
      ar: () => ['الدرون تمسح المياه', `تطير ثلاث طائرات على ارتفاع ٤٥ م، كل واحدة تغطي شريطها. المسافة بين المسارات ${fmt(S)} م لتتداخل صور الكاميرا. العرض هنا مُسرَّع.`, [['الارتفاع', '٤٥ م'], ['عرض الكاميرا', `${fmt(plan.fw)} م`], ['زمن التغطية', `${fmt(searchMin)} دقيقة`]]] },
    { key: 'detect', cam: { center: [SWIM_LL[1], SWIM_LL[0] - 0.00025], zoom: 17.6, pitch: 62, bearing: 30 },
      en: () => ['The model flags a possible swimmer', 'The drone’s camera frame is checked by the YOLO model. A match is only a candidate: the drone holds position and an operator looks at the image before anyone is sent.', [['Class', 'swimmer'], ['Confidence', '0.87 (example)'], ['Status', 'Waiting for operator']]],
      ar: () => ['النموذج يرصد سبّاحاً محتملاً', 'يفحص نموذج YOLO صورة كاميرا الدرون. التطابق مجرد احتمال: تثبت الدرون مكانها وينظر المشغّل في الصورة قبل إرسال أي أحد.', [['الفئة', 'سبّاح'], ['الثقة', '0.87 (مثال)'], ['الحالة', 'بانتظار المشغّل']]] },
    { key: 'rescue', cam: { center: [BOAT_PATH[0][1] * 0.22 + SWIM_LL[1] * 0.78, BOAT_PATH[0][0] * 0.22 + SWIM_LL[0] * 0.78], zoom: 13.9, pitch: 40, bearing: -15 },
      en: () => ['A boat is sent', 'The operator confirms. The rescue boat runs straight to the drone, which stays overhead as a marker, and the witness gets an update in the app.', [['Route', `${fmt(routeM / 1000, 1)} km`], ['At 25 knots', `${fmt(boatMin, 1)} min`], ['Reporter', 'Notified']]],
      ar: () => ['إرسال قارب', 'يؤكد المشغّل. يتجه قارب الإنقاذ مباشرة إلى الدرون التي تبقى فوق الموقع كعلامة، ويصل تحديث للمبلّغ في التطبيق.', [['المسار', `${fmt(routeM / 1000, 1)} كم`], ['بسرعة ٢٥ عقدة', `${fmt(boatMin, 1)} دقيقة`], ['المبلّغ', 'تم إشعاره']]] },
  ];

  let cur = 0, auto = false, autoT = null, map = null, ready = false, raf = 0, stopT0 = performance.now(), visible = false;
  const W = {}, markers = [];

  /* ---------- card + tabs ---------- */
  STOPS.forEach((s, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.id = 'sc-tab-' + i; b.setAttribute('aria-controls', 'sc-card');
    b.innerHTML = '<span class="sc-dot" aria-hidden="true"></span><span class="sc-lbl"></span>';
    b.addEventListener('click', () => { stopAuto(); go(i); }); tabs.appendChild(b);
  });
  tabs.addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return; e.preventDefault(); stopAuto(); go((cur + (lang() === 'ar' ? -k : k) + STOPS.length) % STOPS.length); tabs.children[cur].focus(); });
  prevB.addEventListener('click', () => { stopAuto(); go((cur - 1 + STOPS.length) % STOPS.length); });
  nextB.addEventListener('click', () => { stopAuto(); go((cur + 1) % STOPS.length); });
  playB.addEventListener('click', () => (auto ? stopAuto() : startAuto()));
  function texts() {
    const L = lang();
    Array.from(tabs.children).forEach((b, i) => { b.querySelector('.sc-lbl').textContent = STOPS[i][L]()[0]; b.setAttribute('aria-selected', String(i === cur)); b.tabIndex = i === cur ? 0 : -1; });
    const [t, d, f] = STOPS[cur][L](); h.textContent = t; p.textContent = d;
    facts.textContent = ''; f.forEach(([k, v]) => { const g = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; g.append(dt, dd); facts.append(g); });
    stepN.textContent = (L === 'ar' ? 'الخطوة ' : 'Step ') + fmt(cur + 1) + (L === 'ar' ? ' من ' : ' of ') + fmt(STOPS.length);
    playB.setAttribute('aria-label', auto ? (L === 'ar' ? 'إيقاف الجولة' : 'Pause tour') : (L === 'ar' ? 'تشغيل الجولة' : 'Play tour'));
    prevB.setAttribute('aria-label', L === 'ar' ? 'السابق' : 'Previous step'); nextB.setAttribute('aria-label', L === 'ar' ? 'التالي' : 'Next step');
    card.setAttribute('aria-labelledby', 'sc-tab-' + cur); root.dataset.stop = STOPS[cur].key;
    markers.forEach((m) => { const s = m.el.querySelector('[data-l]'); if (s && m.label) s.textContent = m.label[L]; });
  }
  new MutationObserver(texts).observe(document.getElementById('landing'), { attributes: true, attributeFilter: ['lang'] });

  /* ---------- markers (crisp SVG, top-down) ---------- */
  const svgDrone = '<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="#0b1f3a" stroke-width="2.4"><path d="M20 20L44 44M44 20L20 44"/></g><g fill="rgba(255,255,255,.16)" stroke="#fff" stroke-width="1.6"><circle cx="16" cy="16" r="10"/><circle cx="48" cy="16" r="10"/><circle cx="16" cy="48" r="10"/><circle cx="48" cy="48" r="10"/></g><rect x="24" y="22" width="16" height="20" rx="5" fill="#f4f7fc" stroke="#0b1f3a" stroke-width="1.6"/><path d="M32 22l4 5h-8z" fill="#1e6be6"/><circle cx="32" cy="36" r="2.6" fill="#0b1f3a"/></svg>';
  const svgBoat = '<svg viewBox="0 0 40 80" aria-hidden="true"><path d="M20 3C29 14 32 26 32 40v30c0 4-3 7-7 7H15c-4 0-7-3-7-7V40C8 26 11 14 20 3z" fill="#f4f7fc" stroke="#0b1f3a" stroke-width="2"/><rect x="13" y="38" width="14" height="16" rx="3" fill="#1d3b63"/><path d="M8 62h24" stroke="#c62828" stroke-width="3"/></svg>';
  function mk(cls, html, lngLat, label) {
    const el = document.createElement('div'); el.className = 'sc-mk ' + cls; el.innerHTML = html; el.setAttribute('aria-hidden', 'true');
    if (label) { const s = document.createElement('span'); s.className = 'sc-tag'; s.dataset.l = 1; s.textContent = label[lang()]; el.appendChild(s); }
    const m = new maplibregl.Marker({ element: el, rotationAlignment: cls.includes('flat') ? 'map' : 'viewport', pitchAlignment: cls.includes('flat') ? 'map' : 'viewport' }).setLngLat(lngLat).addTo(map);
    const o = { el, m, label }; markers.push(o); return o;
  }
  function circle([la, lo], r) { const c = []; for (let a = 0; a <= 360; a += 10) { const q = T.fromXY(r * Math.sin(a * Math.PI / 180), r * Math.cos(a * Math.PI / 180), [la, lo]); c.push([q[1], q[0]]); } return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [c] } }; }
  function footprint([x, y], hd) { const w = plan.fw / 2, l = plan.fw * 0.28, c = Math.cos(hd), s = Math.sin(hd); const pts = [[-w, -l], [w, -l], [w, l], [-w, l], [-w, -l]].map(([a, b]) => ll(x + a * c + b * s, y - a * s + b * c)); return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [pts.map(([la, lo]) => [lo, la])] } }; }
  function along(pts, d) { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= L) { const t = d / L; return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], hd: Math.atan2(b[0] - a[0], b[1] - a[1]) }; } d -= L; } const n = pts.length; return { p: pts[n - 1], hd: Math.atan2(pts[n - 1][0] - pts[n - 2][0], pts[n - 1][1] - pts[n - 2][1]) }; }

  /* ---------- map ---------- */
  function fail(e) { console.error('TAWQ story map', e); box.classList.add('sc-fail'); box.setAttribute('data-msg', (lang() === 'ar' ? 'تعذّر تحميل الخريطة: ' : 'The map could not load: ') + (e && e.message ? e.message : e)); }
  function boot() {
    try { bootMap(); } catch (e) { fail(e); }
  }
  function bootMap() {
    map = T.makeMap(box, { real: true, terrain: true, theme: 'dark', imagery: 'natural', center: STOPS[0].cam.center, zoom: 12, pitch: 40, bearing: 40, nav: false, scale: true });
    map.getCanvas().setAttribute('aria-label', 'Rescue story map: North Obhur, Jeddah');
    map.scrollZoom.disable();
    box.addEventListener('wheel', (e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); map.scrollZoom.enable(); clearTimeout(box._z); box._z = setTimeout(() => map.scrollZoom.disable(), 400); } }, { passive: false });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    map.on('dragstart', stopAuto);
    map.on('error', (e) => { if (e && e.error && !/Failed to fetch|NetworkError|Load failed|status 4/.test(String(e.error.message || ''))) console.warn('map', e.error); });
    const setup = () => {
      if (ready || !(map.style && map.style._loaded)) return; ready = true;
      const gj = (f) => ({ type: 'geojson', data: f });
      const line = (coords) => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: coords.map(([a, b]) => [b, a]) } });
      map.addSource('sc-acc', gj(circle(WITNESS, 20)));
      map.addLayer({ id: 'sc-acc', type: 'fill', source: 'sc-acc', paint: { 'fill-color': '#4fa3f7', 'fill-opacity': 0.22 } });
      map.addLayer({ id: 'sc-acc-l', type: 'line', source: 'sc-acc', paint: { 'line-color': '#9fd0ff', 'line-width': 1.2 } });
      map.addSource('sc-drift', gj(line([LKP, D])));
      map.addLayer({ id: 'sc-drift', type: 'line', source: 'sc-drift', paint: { 'line-color': '#ffffff', 'line-width': 2, 'line-dasharray': [2, 1.5], 'line-opacity': 0 } });
      map.addSource('sc-box', gj({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [square.map(([a, b]) => [b, a])] } }));
      map.addLayer({ id: 'sc-box', type: 'fill', source: 'sc-box', paint: { 'fill-color': '#1e6be6', 'fill-opacity': 0 } });
      map.addLayer({ id: 'sc-box-l', type: 'line', source: 'sc-box', paint: { 'line-color': '#9fd0ff', 'line-width': 1.6, 'line-opacity': 0 } });
      map.addSource('sc-trk', gj({ type: 'FeatureCollection', features: strips.map((s) => line(s.map(([x, y]) => ll(x, y)))) }));
      map.addLayer({ id: 'sc-trk', type: 'line', source: 'sc-trk', paint: { 'line-color': '#e6f1ff', 'line-width': 1, 'line-opacity': 0 } });
      map.addSource('sc-fp', gj({ type: 'FeatureCollection', features: [] }));
      map.addLayer({ id: 'sc-fp', type: 'fill', source: 'sc-fp', paint: { 'fill-color': '#9fd0ff', 'fill-opacity': 0.18 } });
      map.addLayer({ id: 'sc-fp-l', type: 'line', source: 'sc-fp', paint: { 'line-color': '#cfe6ff', 'line-width': 1 } });
      map.addSource('sc-route', gj(line(BOAT_PATH)));
      map.addLayer({ id: 'sc-route', type: 'line', source: 'sc-route', paint: { 'line-color': '#ffffff', 'line-width': 2.2, 'line-dasharray': [1, 1.4], 'line-opacity': 0 } });
      map.addSource('sc-wake', gj({ type: 'FeatureCollection', features: [] }));
      map.addLayer({ id: 'sc-wake', type: 'line', source: 'sc-wake', paint: { 'line-color': '#ffffff', 'line-width': ['interpolate', ['linear'], ['zoom'], 14, 2, 18, 8], 'line-opacity': 0.55, 'line-blur': 2 } });
      W.wit = mk('sc-me', '<i></i>', [WITNESS[1], WITNESS[0]], { en: 'Witness · report sent', ar: 'الشاهد · أُرسل البلاغ' });
      W.lkp = mk('sc-pt', '<i></i>', [LKP[1], LKP[0]], { en: 'Last seen', ar: 'آخر مشاهدة' });
      W.dat = mk('sc-pt dat', '<i></i>', [D[1], D[0]], { en: 'Most likely now', ar: 'الموقع الأرجح الآن' });
      W.det = mk('sc-det flat', '<b></b><b></b><b></b><b></b>', [SWIM_LL[1], SWIM_LL[0]]);
      W.detTag = mk('sc-dtag', '', [SWIM_LL[1], SWIM_LL[0]], { en: 'swimmer 0.87 · needs review', ar: 'سبّاح 0.87 · بانتظار المراجعة' });
      W.drones = [0, 1, 2].map(() => mk('sc-drone flat', svgDrone, [D[1], D[0]]));
      W.boat = mk('sc-boat flat', svgBoat, [BOAT_PATH[0][1], BOAT_PATH[0][0]]);
      go(cur, true);
    };
    map.on('style.load', () => setTimeout(setup, 0)); map.on('styledata', () => setTimeout(setup, 50)); map.on('load', setup);
  }

  /* per-stop visibility */
  const SHOW = { report: ['wit'], plan: ['wit', 'lkp', 'dat', 'drift', 'box'], search: ['dat', 'box', 'trk', 'drones', 'fp'], detect: ['box', 'drones', 'fp', 'det'], rescue: ['box', 'drones', 'det', 'route', 'boat'] };
  function applyStop(k) {
    const on = new Set(SHOW[k]), tr = { duration: RM.matches ? 0 : 900, delay: 0 };
    const paint = (id, prop, v) => { if (!map.getLayer(id)) return; map.setPaintProperty(id, prop + '-transition', tr); map.setPaintProperty(id, prop, v); };
    paint('sc-drift', 'line-opacity', on.has('drift') ? 0.95 : 0);
    paint('sc-box', 'fill-opacity', on.has('box') ? (k === 'plan' ? 0.16 : 0.07) : 0);
    paint('sc-box-l', 'line-opacity', on.has('box') ? 0.9 : 0);
    paint('sc-trk', 'line-opacity', on.has('trk') ? 0.6 : 0);
    paint('sc-route', 'line-opacity', on.has('route') ? 0.95 : 0);
    const lay = (id, v) => map.getLayer(id) && map.setLayoutProperty(id, 'visibility', v ? 'visible' : 'none');
    lay('sc-fp', on.has('fp')); lay('sc-fp-l', on.has('fp')); lay('sc-acc', on.has('wit')); lay('sc-acc-l', on.has('wit')); lay('sc-wake', on.has('boat'));
    const vis = (o, v) => o.el.classList.toggle('off', !v);
    vis(W.wit, on.has('wit')); vis(W.lkp, on.has('lkp')); vis(W.dat, on.has('dat')); vis(W.det, on.has('det')); vis(W.detTag, on.has('det')); vis(W.boat, on.has('boat'));
    W.drones.forEach((d) => vis(d, on.has('drones')));
  }

  /* ---------- motion (sped-up playback of computed tracks) ---------- */
  function frame(now) {
    if (!ready) return;
    const k = STOPS[cur].key, t = RM.matches ? 6 : (now - stopT0) / 1000, fps = [];
    W.drones.forEach((d, i) => {
      const pts = strips[i], L = lenOf(pts); let pos;
      if (k === 'search') pos = along(pts, (t * 70 + i * 160) % L);
      else if ((k === 'detect' || k === 'rescue') && i === 1) { const a = along(pts, (6 * 70 + 160) % L).p; const e = k === 'rescue' ? 1 : 1 - Math.pow(1 - Math.min(1, t / 2.5), 3); pos = { p: [a[0] + (SWIM[0] - a[0]) * e, a[1] + (SWIM[1] - a[1]) * e], hd: 0 }; }
      else pos = along(pts, ((6 * 70 + i * 160) % L) + (k === 'detect' || k === 'rescue' ? t * 25 : 0));
      const q = ll(pos.p[0], pos.p[1]); d.m.setLngLat([q[1], q[0]]); d.m.setRotation((pos.hd * 180) / Math.PI);
      if (k === 'search' || (k === 'detect' && i === 1)) fps.push(footprint(pos.p, pos.hd));
    });
    map.getSource('sc-fp')?.setData({ type: 'FeatureCollection', features: fps });
    if (k === 'rescue') {
      const e = Math.min(1, t / 9), ee = e < 0.5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2;
      let d = routeM * ee, a = BOAT_PATH[0], b = BOAT_PATH[1], seg = 0;
      for (let i = 1; i < BOAT_PATH.length; i++) { const L = T.distM(BOAT_PATH[i - 1], BOAT_PATH[i]); if (d <= L || i === BOAT_PATH.length - 1) { a = BOAT_PATH[i - 1]; b = BOAT_PATH[i]; seg = Math.min(1, d / L); break; } d -= L; }
      const pos = [a[0] + (b[0] - a[0]) * seg, a[1] + (b[1] - a[1]) * seg];
      const [bx, by] = T.toXY(b[0], b[1], a), hd = (Math.atan2(bx, by) * 180) / Math.PI;
      W.boat.m.setLngLat([pos[1], pos[0]]).setRotation(hd);
      const tail = e < 1 ? 110 : 20, back = T.fromXY(-Math.sin(hd * Math.PI / 180) * tail, -Math.cos(hd * Math.PI / 180) * tail, pos);
      map.getSource('sc-wake')?.setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: [[back[1], back[0]], [pos[1], pos[0]]] } });
    }
  }
  function loop() { cancelAnimationFrame(raf); const step = (n) => { frame(n); if (visible && !RM.matches) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); }

  function go(i, instant) {
    cur = i; texts(); stopT0 = performance.now();
    if (!ready) return;
    const c = STOPS[i].cam;
    if (RM.matches || instant) map.jumpTo(c); else map.flyTo({ ...c, duration: 2600, curve: 1.35, essential: false });
    applyStop(STOPS[i].key); frame(performance.now()); if (!RM.matches) loop();
    if (window.gsap && !RM.matches && !instant) gsap.fromTo(card, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power2.out', clearProps: 'transform' });
  }
  function startAuto() { auto = true; playB.classList.add('on'); texts(); autoT = setInterval(() => go((cur + 1) % STOPS.length), 9000); }
  function stopAuto() { if (!auto) return; auto = false; clearInterval(autoT); playB.classList.remove('on'); texts(); }

  texts();
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); boot(); } }, { rootMargin: '300px' }).observe(root);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && ready) loop(); if (!visible) stopAuto(); }, { threshold: 0.1 }).observe(root);
  window.TAWQ_SCENE = {
    go: (i) => go(i), get stop() { return STOPS[cur].key; }, plan,
    drones: () => W.drones.map((d) => d.m.getLngLat().toArray().map((v) => +v.toFixed(5))), box: square, check: async () => { await T.loadLand(); const seg = (a, b) => [0.1, 0.3, 0.5, 0.7, 0.9].some((f) => T.onLand(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f));
      return { witnessOnLand: T.onLand(WITNESS[0], WITNESS[1]), lkpOnLand: T.onLand(LKP[0], LKP[1]), swimmerOnLand: T.onLand(SWIM_LL[0], SWIM_LL[1]), datumOnLand: T.onLand(D[0], D[1]), routeHitsLand: BOAT_PATH.slice(1).some((b, i) => seg(BOAT_PATH[i], b)), boatStartOnLand: T.onLand(BOAT_PATH[0][0], BOAT_PATH[0][1]), R, S, fw: plan.fw, km2: plan.areaKm2, POC: plan.POC, dist: plan.distM, dir: plan.dir }; },
  };
})();
