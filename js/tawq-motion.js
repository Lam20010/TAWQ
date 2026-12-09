/* TAWQ · motion built on GSAP 3 + ScrollTrigger (bundled in lib/, GreenSock standard no-charge license).
   Rules: transforms + autoAlpha only (no layout properties), one orchestrated intro per page,
   scroll reveals play once, everything is skipped under prefers-reduced-motion via gsap.matchMedia().
   Exposes window.TAWQ_MOTION for tawq-max.js. If GSAP fails to load, tawq-max.js keeps its CSS fallback. */
(() => {
  'use strict';
  const gsap = window.gsap; if (!gsap) return;
  const ST = window.ScrollTrigger; if (ST) gsap.registerPlugin(ST);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dir = () => (document.documentElement.dir === 'rtl' ? -1 : 1);
  gsap.defaults({ ease: 'power3.out', duration: 0.6 });
  /* CSS transitions on transform fight GSAP's per-frame updates; switch them off for the tween */
  const calm = (vars) => ({ ...vars,
    onStart() { this.targets().forEach((t) => { t.style.transition = 'none'; }); },
    onComplete() { this.targets().forEach((t) => { t.style.transition = ''; }); } });

  const M = {
    /* staggered entrance for a set of nodes (dashboard cards, rows) */
    stagger(nodes) {
      nodes = (nodes || []).filter((n) => n && n.offsetParent !== null).slice(0, 16);
      if (!nodes.length || reduced()) return;
      gsap.fromTo(nodes, { autoAlpha: 0, y: 16, scale: 0.98 }, calm({ autoAlpha: 1, y: 0, scale: 1, duration: 0.45, ease: 'back.out(1.4)', stagger: { each: 0.05, from: 'start' }, clearProps: 'transform,opacity,visibility', overwrite: 'auto' }));
    },
    /* animated number; fmt(n) renders the text */
    count(node, from, to, fmt) {
      if (reduced() || from === to) { node.textContent = fmt(to); return; }
      const o = { v: from }; gsap.killTweensOf(node._mx || {}); node._mx = o;
      gsap.to(o, { v: to, duration: 0.7, ease: 'power2.out', onUpdate: () => (node.textContent = fmt(Math.round(o.v))) });
    },
    pulse(node) { if (!node || reduced()) return; gsap.fromTo(node, { scale: 1 }, { scale: 1.06, duration: 0.18, yoyo: true, repeat: 1, ease: 'power1.inOut', clearProps: 'transform' }); },
  };
  window.TAWQ_MOTION = M;

  /* ---------- landing: one intro timeline + once-only scroll reveals ---------- */
  let introDone = false;
  function landingIntro() {
    const ld = $('#landing'); if (!ld || ld.hidden || introDone) return; introDone = true;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('.ld-top', { autoAlpha: 0, y: -16, duration: 0.5 })
        .from('.ld-badge', { autoAlpha: 0, y: 12, duration: 0.45 }, '-=0.2')
        .from('.ld h1 .ld-name', { autoAlpha: 0, yPercent: 30, duration: 0.8, ease: 'expo.out' }, '-=0.15')
        .from('.ld h1 .ld-latin', { autoAlpha: 0, x: -24 * dir(), duration: 0.5 }, '-=0.45')
        .from('.ld .ld-tag', { autoAlpha: 0, y: 18, duration: 0.55 }, '-=0.3')
        .from('.ld .ld-desc', { autoAlpha: 0, y: 14, duration: 0.5 }, '-=0.35')
        .from('.ld .ld-cta', { autoAlpha: 0, y: 14, duration: 0.45, ease: 'back.out(1.6)' }, '-=0.3')
        .from('.ld .ld-note', { autoAlpha: 0, duration: 0.4 }, '-=0.2')
        .from('.ld .ld-buoy', { autoAlpha: 0, scale: 0.82, rotation: -25 * dir(), duration: 1.1, ease: 'expo.out' }, 0.25);
      if (ST) {
        gsap.from('.ld-how h2, .ld-feat h2', { autoAlpha: 0, y: 24, stagger: 0.1, scrollTrigger: { trigger: '.ld-how', start: 'top 80%', once: true } });
        gsap.from('.ld-steps li', calm({ autoAlpha: 0, y: 28, stagger: 0.12, duration: 0.6, clearProps: 'transform', scrollTrigger: { trigger: '.ld-steps', start: 'top 82%', once: true } }));
        gsap.from('.ld-cards article', calm({ autoAlpha: 0, y: 28, stagger: 0.12, duration: 0.6, clearProps: 'transform', scrollTrigger: { trigger: '.ld-cards', start: 'top 85%', once: true } }));
        // the contour chart drifts slower than the page: gentle depth
        const bg = $('.ld-hero-bg'); if (bg) gsap.to(bg, { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.ld-hero', start: 'top top', end: 'bottom top', scrub: true } });
      }
      return () => {}; // matchMedia reverts everything if the user turns on reduced motion
    });
  }

  function route() {
    const h = (location.hash || '#home').slice(1).split(/[/?]/)[0] || 'home';
    if (h === 'home') requestAnimationFrame(() => { landingIntro(); ST && ST.refresh(); });
  }
  window.addEventListener('hashchange', route);
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', route) : route();
  window.addEventListener('load', () => ST && ST.refresh());
})();
