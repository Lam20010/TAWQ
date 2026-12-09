/* TAWQ · "Our coastline" interactive map on the landing page.
   Fly to any of the drone bases, take an automatic tour, orbit a base, or drop to a top view.
   Uses the same MapLibre map and local terrain as the portal (T.makeMap), with satellite imagery
   when online. Loads only when the section scrolls into view. */
(() => {
  'use strict';
  const T = window.TAWQ; const root = document.getElementById('ld-coast');
  if (!root || !T || !window.maplibregl) return;
  const box = root.querySelector('.cm-map'), list = root.querySelector('.cm-list'), q = root.querySelector('.cm-q'), now = root.querySelector('.cm-now');
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const lang = () => (document.getElementById('landing')?.getAttribute('lang') === 'ar' ? 'ar' : 'en');
  const AR = { Haql: 'حقل', Duba: 'ضباء', 'Al Wajh': 'الوجه', Umluj: 'أملج', Yanbu: 'ينبع', Rabigh: 'رابغ', Jeddah: 'جدة', 'Al Lith': 'الليث', 'Al Qunfudhah': 'القنفذة', Jazan: 'جازان', Farasan: 'فرسان', 'Al Khafji': 'الخفجي', Jubail: 'الجبيل', 'Ras Tanura': 'رأس تنورة', Dammam: 'الدمام', 'Al Uqair': 'العقير' };
  const SEA = (lo) => (lo > 45 ? { en: 'Arabian Gulf', ar: 'الخليج العربي' } : { en: 'Red Sea', ar: 'البحر الأحمر' });
  const L = { en: { all: 'Whole coast', tour: 'Auto tour', stop: 'Stop tour', orbit: 'Orbit', top: 'Top view', tilt: '3D view', drones: '3 drones on standby', search: 'Search bases', none: 'No base matches' },
    ar: { all: 'كل الساحل', tour: 'جولة تلقائية', stop: 'إيقاف الجولة', orbit: 'دوران', top: 'منظر علوي', tilt: 'منظر ثلاثي', drones: '٣ طائرات جاهزة', search: 'ابحث عن قاعدة', none: 'لا توجد قاعدة مطابقة' } };
  let map = null, sel = -1, tourT = null, orbiting = false, markers = [];
  const name = (n) => (lang() === 'ar' ? AR[n] || n : n);

  function renderList() {
    const f = (q.value || '').trim().toLowerCase(); list.textContent = '';
    const items = T.BASES.map((b, i) => ({ b, i })).filter(({ b }) => !f || b[0].toLowerCase().includes(f) || (AR[b[0]] || '').includes(f));
    if (!items.length) { const li = document.createElement('li'); li.className = 'cm-empty'; li.textContent = L[lang()].none; list.appendChild(li); return; }
    items.forEach(({ b, i }) => {
      const li = document.createElement('li'); const bt = document.createElement('button'); bt.type = 'button'; bt.dataset.i = i;
      bt.setAttribute('aria-pressed', String(i === sel));
      const ic = document.createElement('span'); ic.className = 'cm-ic'; ic.setAttribute('aria-hidden', 'true');
      const tx = document.createElement('span'); tx.className = 'cm-tx';
      const b1 = document.createElement('b'); b1.textContent = name(b[0]);
      const sm = document.createElement('small'); sm.textContent = SEA(b[2])[lang()] + ' · ' + L[lang()].drones;
      tx.append(b1, sm); bt.append(ic, tx); bt.addEventListener('click', () => { stopTour(); fly(i); }); li.appendChild(bt); list.appendChild(li);
    });
  }
  function setNow(text) { now.textContent = text; }
  function fly(i, opts = {}) {
    if (!map) return; sel = i; stopOrbit();
    const [n, la, lo] = T.BASES[i];
    map.flyTo({ center: [lo, la], zoom: opts.zoom || 11.2, pitch: opts.pitch ?? 62, bearing: opts.bearing ?? (lo > 45 ? 40 : -35), duration: RM.matches ? 0 : 3600, curve: 1.6, essential: false });
    markers.forEach((m, k) => m.getElement().classList.toggle('on', k === i));
    setNow(name(n) + ' · ' + SEA(lo)[lang()]); renderList();
  }
  function whole() { if (!map) return; sel = -1; stopOrbit(); const sm = box.clientWidth < 600; map.flyTo({ center: sm ? [43, 23.4] : [44.4, 23.6], zoom: sm ? 3.7 : 4.7, pitch: sm ? 20 : 38, bearing: -8, duration: RM.matches ? 0 : 3000 }); markers.forEach((m) => m.getElement().classList.remove('on')); setNow(L[lang()].all); renderList(); }
  function startTour() {
    const b = root.querySelector('[data-cm=tour]'); b.setAttribute('aria-pressed', 'true'); b.textContent = L[lang()].stop;
    let k = sel < 0 ? 0 : (sel + 1) % T.BASES.length; fly(k); tourT = setInterval(() => { k = (k + 1) % T.BASES.length; fly(k); }, 6000);
  }
  function stopTour() { clearInterval(tourT); tourT = null; const b = root.querySelector('[data-cm=tour]'); if (b) { b.setAttribute('aria-pressed', 'false'); b.textContent = L[lang()].tour; } }
  function orbit() { if (!map || RM.matches) return; orbiting = true; root.querySelector('[data-cm=orbit]').setAttribute('aria-pressed', 'true'); const spin = () => { if (!orbiting) return; map.easeTo({ bearing: map.getBearing() + 30, duration: 3000, easing: (t) => t }); }; map.on('moveend', spin); map._spin = spin; spin(); }
  function stopOrbit() { orbiting = false; const b = root.querySelector('[data-cm=orbit]'); if (b) b.setAttribute('aria-pressed', 'false'); if (map && map._spin) { map.off('moveend', map._spin); map._spin = null; } }
  function labels() {
    const l = L[lang()];
    root.querySelector('[data-cm=all]').textContent = l.all; root.querySelector('[data-cm=orbit]').textContent = l.orbit;
    root.querySelector('[data-cm=top]').textContent = map && map.getPitch() < 5 ? l.tilt : l.top;
    if (!tourT) root.querySelector('[data-cm=tour]').textContent = l.tour; else root.querySelector('[data-cm=tour]').textContent = l.stop;
    q.placeholder = l.search; q.setAttribute('aria-label', l.search);
    markers.forEach((m, k) => (m.getElement().querySelector('span').textContent = name(T.BASES[k][0])));
    renderList(); if (sel >= 0) setNow(name(T.BASES[sel][0]) + ' · ' + SEA(T.BASES[sel][2])[lang()]); else setNow(l.all);
  }

  function boot() {
    map = T.makeMap(box, { real: true, terrain: true, theme: 'dark', imagery: 'natural', center: [44.4, 23.6], zoom: 4.7, pitch: 38, bearing: -8, navPos: 'top-right' });
    map.getCanvas().setAttribute('aria-label', 'Coverage map: drone bases on the Saudi coast');
    map.scrollZoom.disable(); // the page keeps scrolling; zoom with buttons, pinch or ctrl+scroll
    box.addEventListener('wheel', (e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); map.scrollZoom.enable(); clearTimeout(box._z); box._z = setTimeout(() => map.scrollZoom.disable(), 400); } }, { passive: false });
    {
      markers = T.BASES.map(([n, la, lo], i) => {
        const el = document.createElement('button'); el.type = 'button'; el.className = 'cm-pin';
        el.innerHTML = '<i aria-hidden="true"></i><span></span>'; el.querySelector('span').textContent = name(n);
        el.addEventListener('click', (e) => { e.stopPropagation(); stopTour(); fly(i); });
        return new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([lo, la]).addTo(map);
      });
      labels();
      if (box.clientWidth < 600) map.jumpTo({ center: [43, 23.4], zoom: 3.7, pitch: 20 });
    }
    map.on('dragstart', () => { stopTour(); stopOrbit(); });
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cm]'); if (!b || !map) return;
    const a = b.dataset.cm;
    if (a === 'all') { stopTour(); whole(); }
    else if (a === 'tour') tourT ? stopTour() : startTour();
    else if (a === 'orbit') orbiting ? stopOrbit() : orbit();
    else if (a === 'top') { stopOrbit(); const flat = map.getPitch() > 5; map.easeTo({ pitch: flat ? 0 : 62, bearing: flat ? 0 : -30, duration: RM.matches ? 0 : 1200 }); b.textContent = flat ? L[lang()].tilt : L[lang()].top; b.setAttribute('aria-pressed', String(flat)); }
  });
  q.addEventListener('input', renderList);
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const f = list.querySelector('button'); if (f) f.click(); } });
  new MutationObserver(() => map && labels()).observe(document.getElementById('landing'), { attributes: true, attributeFilter: ['lang'] });
  labels();
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); try { boot(); } catch (err) { console.error('TAWQ coast map', err); box.classList.add('sc-fail'); box.setAttribute('data-msg', 'The map could not load: ' + (err && err.message || err)); } } }, { rootMargin: '200px' }).observe(root);
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) { stopTour(); stopOrbit(); } }, { threshold: 0 }).observe(root);
})();
