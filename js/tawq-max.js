/* TAWQ · "max" interaction layer.
   Adds: pointer-tilt buoy + sonar on the landing page, step-through "how it works",
   KPI count-up with a real 12-hour sparkline, a Ctrl/⌘+K command palette with
   case search, G-then-key page shortcuts, one staggered entrance per page view,
   and touch ripples in the reporter app. No data leaves the page; all text set
   through textContent. Respects reduced motion. */
(() => {
  'use strict';
  const T = window.TAWQ || {};
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const isAr = () => document.documentElement.lang === 'ar' || document.documentElement.dir === 'rtl';
  const svgNS = 'http://www.w3.org/2000/svg';
  const ICON = {
    ops: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    fly: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5',
    room: 'M8 8l8 8M16 8l-8 8M6 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM18 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM6 15.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM18 15.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z',
    cases: 'M4 6h16M4 12h16M4 18h10',
    stats: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    plus: 'M12 5v14M5 12h14',
    moon: 'M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z',
    globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18',
    pin: 'M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12zM12 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
    home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  };
  const icon = (k) => { const s = document.createElementNS(svgNS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(svgNS, 'path'); p.setAttribute('d', ICON[k] || ICON.cases); s.appendChild(p); return s; };
  const toast = (msg) => { const t = el('div', 'mx-toast', msg); t.setAttribute('role', 'status'); document.body.appendChild(t); setTimeout(() => t.remove(), 1800); };

  /* ---------- entrance stagger, once per page view ---------- */
  const seen = new Set();
  function stagger(root, sel) {
    if (RM.matches || !root) return;
    if (window.TAWQ_MOTION) return window.TAWQ_MOTION.stagger($$(sel, root));
    $$(sel, root).slice(0, 14).forEach((n, i) => { n.style.setProperty('--i', i); n.classList.remove('mx-in'); void n.offsetWidth; n.classList.add('mx-in'); n.addEventListener('animationend', () => n.classList.remove('mx-in'), { once: true }); });
  }
  function onRoute() {
    const h = (location.hash || '#home').slice(1).split(/[/?]/)[0] || 'home';
    if (seen.has(h)) return; seen.add(h);
    requestAnimationFrame(() => {
      if (h === 'home') { if (!window.TAWQ_MOTION) stagger($('.ld-copy'), ':scope > *'); }
      else if (h === 'ops') stagger($('#pg-ops'), '.kpi, .card, .panel, section > header');
      else if (h === 'cases' || h === 'stats') stagger($('#pg-' + h), '.kpi, .card, .panel, tr');
    });
  }

  /* ---------- landing ---------- */
  function landing() {
    const buoy = $('.ld-buoy'); if (!buoy || buoy.dataset.mx) return; buoy.dataset.mx = 1;
    const sonar = el('span', 'mx-sonar'); buoy.prepend(sonar);
    const hero = $('.ld-hero') || document.body;
    hero.addEventListener('pointermove', (e) => {
      if (RM.matches || e.pointerType !== 'mouse') return;
      const r = buoy.getBoundingClientRect(); const dx = (e.clientX - (r.left + r.width / 2)) / innerWidth, dy = (e.clientY - (r.top + r.height / 2)) / innerHeight;
      buoy.style.setProperty('--rx', (dx * 18).toFixed(2) + 'deg'); buoy.style.setProperty('--ry', (-dy * 18).toFixed(2) + 'deg');
    });
    hero.addEventListener('pointerleave', () => { buoy.style.setProperty('--rx', '0deg'); buoy.style.setProperty('--ry', '0deg'); });
    // cursor-lit cards
    $$('.ld-cards article').forEach((a) => a.addEventListener('pointermove', (e) => { const r = a.getBoundingClientRect(); a.style.setProperty('--mx', e.clientX - r.left + 'px'); a.style.setProperty('--my', e.clientY - r.top + 'px'); }));
    // steps light up in order while the section is on screen
    const steps = $$('.ld-steps li'); let k = 0, timer = null;
    const tick = () => { steps.forEach((s, i) => s.classList.toggle('mx-on', i === k)); k = (k + 1) % steps.length; };
    steps.forEach((s, i) => s.addEventListener('pointerenter', () => { clearInterval(timer); timer = null; k = i; tick(); }));
    if (steps.length && 'IntersectionObserver' in window) new IntersectionObserver(([en]) => { if (en.isIntersecting && !timer && !RM.matches) { tick(); timer = setInterval(tick, 1800); } else if (!en.isIntersecting) { clearInterval(timer); timer = null; } }, { threshold: .4 }).observe($('.ld-steps'));
    const top = $('.ld-top'); const scroller = $('#pg-home') || window;
    const onS = () => top && top.classList.toggle('mx-scrolled', (scroller.scrollTop ?? scrollY) > 12 || scrollY > 12);
    (scroller === window ? window : scroller).addEventListener('scroll', onS, { passive: true }); window.addEventListener('scroll', onS, { passive: true });
  }

  /* ---------- KPI count-up + real sparkline ---------- */
  const prev = new Map();
  function countUp(b, to, suffix, pre) {
    const from = prev.has(b.dataset.k) ? prev.get(b.dataset.k) : 0; prev.set(b.dataset.k, to);
    if (window.TAWQ_MOTION) return window.TAWQ_MOTION.count(b, from, to, (n) => pre + n + suffix);
    if (RM.matches || from === to) { b.textContent = pre + to + suffix; return; }
    const t0 = performance.now(), d = 650;
    const step = (t) => { const p = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - p, 3); b.textContent = pre + Math.round(from + (to - from) * e) + suffix; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  function hourly(list) {
    const now = Date.now(), H = 3.6e6, bins = new Array(12).fill(0);
    (list || []).forEach((r) => { const a = Math.floor((now - (r.createdAt || 0)) / H); if (a >= 0 && a < 12) bins[11 - a]++; });
    return bins;
  }
  function spark(vals, label) {
    const w = 120, h = 26, max = Math.max(1, ...vals), stepX = w / (vals.length - 1);
    const pts = vals.map((v, i) => [i * stepX, h - 2 - (v / max) * (h - 6)]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const s = document.createElementNS(svgNS, 'svg'); s.setAttribute('class', 'mx-spark'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('preserveAspectRatio', 'none'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', label);
    const defs = document.createElementNS(svgNS, 'defs'); defs.innerHTML = '<linearGradient id="mx-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fa3f7" stop-opacity=".35"/><stop offset="1" stop-color="#4fa3f7" stop-opacity="0"/></linearGradient>';
    const a = document.createElementNS(svgNS, 'path'); a.setAttribute('class', 'a'); a.setAttribute('d', d + ` L${w} ${h} L0 ${h} Z`);
    const l = document.createElementNS(svgNS, 'path'); l.setAttribute('class', 'l'); l.setAttribute('d', d); l.setAttribute('vector-effect', 'non-scaling-stroke');
    const title = document.createElementNS(svgNS, 'title'); title.textContent = label;
    s.append(title, defs, a, l); return s;
  }
  let busy = false;
  function decorateKpis() {
    const box = $('#kpis'); if (!box || busy) return; busy = true;
    $$('.kpi', box).forEach((k, i) => {
      const b = $('b', k); if (!b) return; b.dataset.k = 'kpi' + i;
      const m = b.textContent.trim().match(/^(\D*)(\d+)(.*)$/);
      if (m) countUp(b, +m[2], m[3], m[1]);
      if (i === 0 && !$('.mx-spark', k)) {
        const bins = hourly(T.store && T.store.view);
        k.appendChild(spark(bins, (isAr() ? 'بلاغات جديدة لكل ساعة، آخر ١٢ ساعة: ' : 'New reports per hour, last 12 hours: ') + bins.join(', ')));
      }
    });
    busy = false;
  }

  /* ---------- command palette ---------- */
  const L = (en, ar) => (isAr() ? ar : en);
  function actions() {
    return [
      { g: L('Go to', 'انتقال'), k: 'ops', t: L('Operations Deck', 'غرفة العمليات'), kb: 'G O', run: () => (location.hash = '#ops') },
      { g: L('Go to', 'انتقال'), k: 'fly', t: L('3D drone view', 'العرض ثلاثي الأبعاد'), kb: 'G F', run: () => (location.hash = '#fly') },
      { g: L('Go to', 'انتقال'), k: 'room', t: L('Drone Ops Room', 'غرفة عمليات الدرون'), kb: 'G R', run: () => (location.hash = '#room') },
      { g: L('Go to', 'انتقال'), k: 'cases', t: L('Cases', 'الحالات'), kb: 'G C', run: () => (location.hash = '#cases') },
      { g: L('Go to', 'انتقال'), k: 'stats', t: L('Statistics', 'الإحصائيات'), kb: 'G S', run: () => (location.hash = '#stats') },
      { g: L('Actions', 'إجراءات'), k: 'plus', t: L('New distress report', 'بلاغ استغاثة جديد'), run: () => (location.hash = '#app') },
      { g: L('Actions', 'إجراءات'), k: 'moon', t: L('Switch light / dark', 'تبديل الوضع الفاتح / الداكن'), kb: 'T', run: () => { const b = $('[data-ptheme]'); b && b.click(); } },
      { g: L('Actions', 'إجراءات'), k: 'globe', t: L('Switch language', 'تبديل اللغة'), run: () => { const b = $(`.langseg [data-plang="${isAr() ? 'en' : 'ar'}"]`); b && b.click(); } },
      { g: L('Actions', 'إجراءات'), k: 'home', t: L('Public landing page', 'الصفحة الرئيسية'), run: () => (location.hash = '#home') },
    ];
  }
  function caseItems(q) {
    const v = (T.store && T.store.view) || []; if (!q) return v.filter((r) => T.ACTIVE ? T.ACTIVE(r) : true).sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 5);
    const n = q.toLowerCase(); return v.filter((r) => [r.id, r.locText, r.event, r.desc, r.name].some((x) => x && String(x).toLowerCase().includes(n))).slice(0, 8);
  }
  let K = null;
  function buildK() {
    K = el('div', 'mx-k'); K.hidden = true; K.setAttribute('role', 'dialog'); K.setAttribute('aria-modal', 'true'); K.setAttribute('aria-label', 'Command palette');
    const box = el('div', 'mx-k-box'); const inw = el('div', 'mx-k-in'); const sv = document.createElementNS(svgNS, 'svg'); sv.setAttribute('viewBox', '0 0 24 24'); sv.innerHTML = '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>';
    const inp = el('input'); inp.type = 'text'; inp.id = 'mx-k-q'; inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-expanded', 'true'); inp.setAttribute('aria-controls', 'mx-k-list'); inp.setAttribute('aria-autocomplete', 'list'); inp.setAttribute('aria-label', 'Search cases or run a command'); inp.autocomplete = 'off';
    inw.append(sv, inp, el('kbd', '', 'Esc'));
    const ul = el('ul'); ul.id = 'mx-k-list'; ul.setAttribute('role', 'listbox');
    const foot = el('div', 'mx-k-foot'); [['↑ ↓', L('move', 'تنقل')], ['Enter', L('open', 'فتح')], ['G + key', L('jump to page', 'قفز لصفحة')]].forEach(([k, t]) => { const s = el('span'); s.append(el('kbd', '', k), document.createTextNode(' ' + t)); foot.appendChild(s); });
    box.append(inw, ul, foot); K.appendChild(box); document.body.appendChild(K);
    let items = [], sel = 0, last = null;
    const render = () => {
      const q = inp.value.trim(); ul.textContent = ''; items = [];
      inp.placeholder = L('Search cases, or type a command…', 'ابحث عن حالة أو اكتب أمراً…');
      const cs = T.isOps ? caseItems(q) : [];
      const acts = actions().filter((a) => !q || a.t.toLowerCase().includes(q.toLowerCase()));
      const group = (title, arr, mk) => { if (!arr.length) return; ul.appendChild(el('li', 'h', title)).setAttribute('role', 'presentation'); arr.forEach((x) => { const li = mk(x); li.setAttribute('role', 'option'); li.id = 'mx-o' + items.length; const idx = items.length; li.addEventListener('pointermove', () => set(idx)); li.addEventListener('click', () => go(idx)); items.push({ li, x }); ul.appendChild(li); }); };
      group(q ? L('Cases', 'الحالات') : L('Top priority cases', 'أعلى أولوية'), cs, (r) => { const li = el('li'); const i = el('i'); i.appendChild(icon('pin')); const ev = (T.EVENTS && (T.EVENTS[r.event] || T.EVENTS.other)) || {}; const sp = el('span', '', (ev.label || r.event || 'Case') + (r.locText ? ' — ' + r.locText : '')); li.append(i, sp, el('small', '', r.id)); li._run = () => { location.hash = '#ops'; setTimeout(() => window.TAWQ_SELECT && window.TAWQ_SELECT(r.id), 150); }; return li; });
      group(acts[0] ? acts[0].g : '', acts.filter((a) => a.g === acts[0]?.g), mkA);
      const rest = acts.filter((a) => a.g !== acts[0]?.g); group(rest[0] ? rest[0].g : '', rest, mkA);
      if (!items.length) { const e = el('li', 'mx-k-empty', L('No match. Try a case number like TQ-1205.', 'لا نتائج. جرّب رقم حالة مثل TQ-1205.')); e.setAttribute('role', 'presentation'); ul.appendChild(e); }
      sel = 0; set(0);
    };
    function mkA(a) { const li = el('li'); const i = el('i'); i.appendChild(icon(a.k)); li.append(i, el('span', '', a.t)); if (a.kb) li.appendChild(el('small', '', a.kb)); li._run = a.run; return li; }
    const set = (i) => { if (!items.length) { inp.removeAttribute('aria-activedescendant'); return; } sel = (i + items.length) % items.length; items.forEach((o, j) => o.li.setAttribute('aria-selected', j === sel ? 'true' : 'false')); inp.setAttribute('aria-activedescendant', items[sel].li.id); items[sel].li.scrollIntoView({ block: 'nearest' }); };
    const go = (i) => { const it = items[i]; if (!it) return; close(); it.li._run && it.li._run(); };
    const close = () => { K.hidden = true; if (last && last.focus) last.focus(); };
    inp.addEventListener('input', render);
    inp.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); set(sel + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); set(sel - 1); } else if (e.key === 'Enter') { e.preventDefault(); go(sel); } else if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') e.preventDefault(); });
    K.addEventListener('mousedown', (e) => { if (e.target === K) close(); });
    K.open = () => { last = document.activeElement; inp.value = ''; render(); K.hidden = false; inp.focus(); };
    K.close = close;
  }
  const typing = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  let gArmed = 0;
  document.addEventListener('keydown', (e) => {
    const page = (location.hash || '#home').slice(1);
    if (page === 'app' || page === 'home' || page === '') return; // shortcuts are for the operator portal only
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!K) buildK(); K.hidden ? K.open() : K.close(); return; }
    if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey || (K && !K.hidden) || document.querySelector('dialog[open],[role=dialog]:not([hidden]):not(.mx-k)')) return;
    if (e.key === '/') { const q = $('#top-q'); if (q) { e.preventDefault(); q.focus(); } return; }
    const k = e.key.toLowerCase();
    if (k === 'g') { gArmed = Date.now(); return; }
    if (gArmed && Date.now() - gArmed < 1200) {
      const map = { o: 'ops', f: 'fly', r: 'room', c: 'cases', s: 'stats' }; gArmed = 0;
      if (map[k]) { e.preventDefault(); location.hash = '#' + map[k]; toast(L('Opened ', 'فُتحت ') + ($(`.side nav a[data-pg="${map[k]}"]`)?.firstChild?.nextSibling?.textContent || map[k])); }
    }
  });

  function portalChrome() {
    const s = $('.top .search'); if (s && !$('.mx-khint', s)) { const h = el('span', 'mx-khint'); h.setAttribute('aria-hidden', 'true'); h.append(el('kbd', '', /Mac|iP/.test(navigator.platform) ? '⌘K' : 'Ctrl K')); s.appendChild(h); }
    const keys = { ops: 'G O', fly: 'G F', room: 'G R', cases: 'G C', stats: 'G S' };
    $$('.side nav a[data-pg]').forEach((a) => { if (!$('kbd', a) && keys[a.dataset.pg]) { const k = el('kbd', '', keys[a.dataset.pg]); k.setAttribute('aria-hidden', 'true'); a.appendChild(k); a.setAttribute('aria-keyshortcuts', keys[a.dataset.pg].replace(' ', ' ').toLowerCase()); } });
    const main = $('.main'); const top = $('.top');
    if (main && top && !main.dataset.mx) { main.dataset.mx = 1; const f = () => top.classList.toggle('mx-scrolled', main.scrollTop > 4 || scrollY > 4); main.addEventListener('scroll', f, { passive: true }); window.addEventListener('scroll', f, { passive: true }); }
  }

  /* ---------- reporter app: touch ripple + press ---------- */
  function appTouch() {
    const app = $('#app'); if (!app || app.dataset.mx) return; app.dataset.mx = 1;
    app.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('button, .cell, a'); if (!b || b.disabled || !app.contains(b)) return;
      if (!RM.matches) { const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2; const c = el('span', 'mx-ripple'); c.style.width = c.style.height = d + 'px'; c.style.left = e.clientX - r.left - d / 2 + 'px'; c.style.top = e.clientY - r.top - d / 2 + 'px'; if (getComputedStyle(b).position === 'static') b.style.position = 'relative'; if (getComputedStyle(b).overflow !== 'hidden') b.style.overflow = 'hidden'; b.appendChild(c); setTimeout(() => c.remove(), 600); }
      if (b.matches('.ios-sos, .sosbtn') && navigator.vibrate) try { navigator.vibrate(12); } catch (_) {}
    });
  }

  /* ---------- drone image analysis: folded until there is something to look at ---------- */
  function foldVision() {
    const card = $('#vision-card'); if (!card || card._mxBusy) return;
    const head = $('.card-h', card); if (!head || $(':scope > details.vis-fold', card)) return;
    const rest = Array.from(card.children).filter((n) => n !== head); if (!rest.length) return;
    card._mxBusy = true;
    const M = window.TAWQ_MORE || (window.TAWQ_MORE = {});
    const hasWork = !!card.querySelector('.vis-img, .vis-busy, .warnline, table');
    const d = document.createElement('details'); d.className = 'c-more vis-fold'; d.dataset.fold = 'vision';
    if (hasWork || M.vision) d.open = true;
    const sm = document.createElement('summary');
    sm.innerHTML = '<span class="c-more-l">Analyse a drone image</span><span class="c-more-h">Hide image analysis</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    const body = document.createElement('div'); body.className = 'vis-fold-b'; rest.forEach((n) => body.appendChild(n));
    d.append(sm, body); card.appendChild(d);
    card._mxBusy = false;
  }

  /* ---------- boot ---------- */
  function boot() {
    landing(); portalChrome(); appTouch(); onRoute();
    const k = $('#kpis'); if (k) new MutationObserver(() => decorateKpis()).observe(k, { childList: true });
    const vc = $('#vision-card'); if (vc) { new MutationObserver(() => foldVision()).observe(vc, { childList: true }); foldVision(); }
    decorateKpis();
    // landing / app markup can be re-rendered; re-attach lightly
    new MutationObserver(() => { landing(); appTouch(); }).observe(document.body, { childList: true });
  }
  window.addEventListener('hashchange', onRoute);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', boot) : boot();
})();
