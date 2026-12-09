/* Tawqi (طوقي) — the reporter app's mascot: an original seal-pup lifeguard wearing the Tawq life ring.
   One SVG rig, six poses that follow the report:
   wave (home / report received) · salute (confirmed) · run (drones dispatched) ·
   search (binoculars, searching) · found (jumping) · help (person helped, heart).
   He walks along a wooden pier on the home screen and while the drones search. */
(function () {
  const NAVY = '#012C6C', BLUE = '#105EDD', YEL = '#FAD708', RED = '#D8372B', FUR = '#CBD9E8', FUR2 = '#E2EAF4', SPOT = '#A9BDD3', BELLY = '#F6F9FD';

  const arm = (side, deg) => {
    const x = side === 'L' ? 33 : 87;
    return `<g transform="translate(${x} 72)"><g class="tq-arm tq-arm${side}" style="--r:${deg}deg"><ellipse cx="0" cy="13" rx="7.5" ry="14.5" fill="${FUR}" stroke="${NAVY}" stroke-width="3"/><path d="M-3 22 l1.5 4 M1 23 l0 4 M4 22 l-1 4" stroke="${NAVY}" stroke-width="1.6" stroke-linecap="round"/></g></g>`;
  };

  const eyes = {
    open: `<g class="tq-eyes"><ellipse cx="48" cy="43" rx="5.6" ry="7.2" fill="#0B1B2E"/><ellipse cx="72" cy="43" rx="5.6" ry="7.2" fill="#0B1B2E"/><circle cx="50" cy="40" r="2.2" fill="#fff"/><circle cx="74" cy="40" r="2.2" fill="#fff"/><circle cx="46.5" cy="46" r="1" fill="#fff"/><circle cx="70.5" cy="46" r="1" fill="#fff"/></g>`,
    happy: `<g fill="none" stroke="#0B1B2E" stroke-width="3.4" stroke-linecap="round"><path d="M42 45 Q48 37 54 45"/><path d="M66 45 Q72 37 78 45"/></g>`,
    soft: `<g fill="none" stroke="#0B1B2E" stroke-width="3.2" stroke-linecap="round"><path d="M42 42 Q48 48 54 42"/><path d="M66 42 Q72 48 78 42"/></g>`
  };
  const mouth = {
    smile: `<path d="M55 59 Q60 63.5 65 59" fill="none" stroke="#0B1B2E" stroke-width="2.4" stroke-linecap="round"/>`,
    open: `<path d="M54 58 Q60 70 66 58 Z" fill="#7A1F2B" stroke="#0B1B2E" stroke-width="2.2" stroke-linejoin="round"/><path d="M56.5 62 Q60 66 63.5 62" fill="#F08A8A"/>`,
    o: `<ellipse cx="60" cy="61" rx="3.2" ry="3.8" fill="#7A1F2B" stroke="#0B1B2E" stroke-width="2"/>`
  };

  const binoculars = `<g class="tq-bino"><rect x="38" y="35" width="20" height="17" rx="7" fill="${NAVY}"/><rect x="62" y="35" width="20" height="17" rx="7" fill="${NAVY}"/><rect x="55" y="39" width="10" height="7" rx="2" fill="${NAVY}"/><circle cx="48" cy="43.5" r="6" fill="#58ACF4"/><circle cx="72" cy="43.5" r="6" fill="#58ACF4"/><circle cx="46" cy="41.5" r="2" fill="#fff" opacity=".9"/><circle cx="70" cy="41.5" r="2" fill="#fff" opacity=".9"/></g>`;
  const heart = (x, y, s, cls = '') => `<path class="${cls}" transform="translate(${x} ${y}) scale(${s})" d="M0 4 C0 -2 -8 -3 -8 3 C-8 8 0 12 0 14 C0 12 8 8 8 3 C8 -3 0 -2 0 4 Z" fill="${RED}" stroke="${NAVY}" stroke-width="${2 / s}"/>`;
  const star = (x, y, s, d) => `<path class="tq-spark" style="animation-delay:${d}s" transform="translate(${x} ${y}) scale(${s})" d="M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2 Z" fill="${YEL}" stroke="${NAVY}" stroke-width="1.4"/>`;

  /* pose → arms (deg, 0 = hanging straight down), eyes, mouth, extras */
  const POSES = {
    wave:   { L: 22, R: -150, eyes: 'open', mouth: 'smile', cls: 'tq-p-wave' },
    salute: { L: 20, R: 168, eyes: 'happy', mouth: 'smile', cls: 'tq-p-salute' },
    run:    { L: 40, R: -40, eyes: 'open', mouth: 'o', cls: 'tq-p-run' },
    search: { L: -150, R: 150, eyes: 'open', mouth: 'smile', cls: 'tq-p-search' },
    found:  { L: 158, R: -158, eyes: 'happy', mouth: 'open', cls: 'tq-p-found' },
    help:   { L: -42, R: 42, eyes: 'soft', mouth: 'smile', cls: 'tq-p-help' }
  };

  function svg(pose, label) {
    const p = POSES[pose] || POSES.wave;
    const behind = pose === 'search' ? '' : arm('L', p.L) + arm('R', p.R);
    const front = pose === 'search' ? arm('L', p.L) + arm('R', p.R) : '';
    return `<svg class="tq-svg ${p.cls}" viewBox="0 0 120 132" role="img" aria-label="${label || 'Tawqi'}">
<ellipse class="tq-shadow" cx="60" cy="126" rx="30" ry="4.5" fill="rgba(1,44,108,.22)"/>
<g class="tq-rig">
  <g class="tq-foot tq-footL"><path d="M50 116 C42 118 34 124 38 127 C42 129 52 126 56 120 Z" fill="#8FA6BF" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/></g>
  <g class="tq-foot tq-footR"><path d="M70 116 C78 118 86 124 82 127 C78 129 68 126 64 120 Z" fill="#8FA6BF" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/></g>
  <g class="tq-body">
    ${behind}
    <path d="M60 52 C86 52 96 82 92 101 C89 116 76 122 60 122 C44 122 31 116 28 101 C24 82 34 52 60 52 Z" fill="${FUR}" stroke="${NAVY}" stroke-width="3"/>
    <ellipse cx="60" cy="103" rx="20" ry="15" fill="${BELLY}"/>
    <g class="tq-ring" fill="none" stroke-linecap="round">
      <path d="M26 92 Q60 116 94 92" stroke="${NAVY}" stroke-width="14"/>
      <path d="M26 92 Q60 116 94 92" stroke="#FEFEFE" stroke-width="9"/>
      <path d="M26 92 Q60 116 94 92" stroke="${BLUE}" stroke-width="9" stroke-dasharray="11 11" stroke-linecap="butt"/>
    </g>
    <path d="M44 66 L60 78 L76 66 Z" fill="${RED}" stroke="${NAVY}" stroke-width="2.6" stroke-linejoin="round"/>
    <g class="tq-head">
      <circle cx="60" cy="44" r="30" fill="${FUR2}" stroke="${NAVY}" stroke-width="3"/>
      <ellipse cx="44" cy="28" rx="4" ry="2.6" fill="${SPOT}"/><ellipse cx="79" cy="32" rx="3" ry="2" fill="${SPOT}"/>
      <path d="M33 27 C35 9 85 9 87 27 C75 22 45 22 33 27 Z" fill="${YEL}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M31 27 C46 21 74 21 89 27 C90 31 84 32 82 30 C70 26 50 26 38 30 C35 32 30 31 31 27 Z" fill="${NAVY}"/>
      <circle cx="60" cy="16" r="5" fill="#fff" stroke="${BLUE}" stroke-width="3"/>
      ${eyes[p.eyes]}
      <ellipse cx="39" cy="54" rx="5" ry="3" fill="#F6A6A0" opacity=".75"/><ellipse cx="81" cy="54" rx="5" ry="3" fill="#F6A6A0" opacity=".75"/>
      <ellipse cx="54.5" cy="55" rx="7" ry="5.5" fill="#fff"/><ellipse cx="65.5" cy="55" rx="7" ry="5.5" fill="#fff"/>
      <path d="M56 49.5 Q60 47.5 64 49.5 Q63 54 60 54.5 Q57 54 56 49.5 Z" fill="#0B1B2E"/>
      ${mouth[p.mouth]}
      <g stroke="${NAVY}" stroke-width="1.3" stroke-linecap="round" opacity=".55"><path d="M47 54 L36 52 M47 57 L37 59"/><path d="M73 54 L84 52 M73 57 L83 59"/></g>
      ${pose === 'search' ? binoculars : ''}
    </g>
    ${front}
    ${pose === 'help' ? heart(60, 84, 1.35, 'tq-heartbeat') : ''}
  </g>
</g>
${pose === 'found' ? star(14, 30, 1, 0) + star(106, 24, 1.2, .4) + star(100, 70, .8, .8) + star(20, 76, .7, 1.1) : ''}
${pose === 'help' ? heart(16, 40, .7, 'tq-float') + heart(102, 30, .55, 'tq-float d2') : ''}
${pose === 'salute' ? `<g class="tq-badge"><circle cx="102" cy="22" r="12" fill="#1E8A55" stroke="${NAVY}" stroke-width="2.6"/><path d="M96 22 l4 4 l8 -8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>` : ''}
${pose === 'run' ? `<g class="tq-speed" stroke="${NAVY}" stroke-width="2.6" stroke-linecap="round" opacity=".5"><path d="M6 70 h12 M2 82 h16 M8 94 h10"/></g>` : ''}
</svg>`;
  }

  /* lines Tawqi says at each stage */
  const LINES = {
    ar: {
      hi: 'أهلاً! أنا طوقي. بلّغ عن أي شخص في الماء وأنا معك',
      new: 'وصلنا بلاغك! أنا معك خطوة بخطوة',
      confirmed: 'تم تأكيد البلاغ، فريق الإنقاذ جاهز',
      dispatched: 'الدرونات انطلقت، في الطريق!',
      searching: 'نبحث الآن… عيوننا على البحر',
      found: 'وجدناه! الفريق متجه إليه الآن',
      help: 'وصل الفريق وتم إنقاذه، الحمد لله على السلامة',
      name: 'طوقي'
    },
    en: {
      hi: "Hi! I'm Tawqi. Report anyone in the water and I'll stay with you",
      new: "Got your report! I'm with you every step",
      confirmed: 'Report confirmed. The rescue team is ready',
      dispatched: 'Drones launched. On our way!',
      searching: 'Searching now. Eyes on the water',
      found: 'Found! The team is heading there now',
      help: 'The team reached them. They are safe now',
      name: 'Tawqi'
    }
  };
  const L = (lang) => LINES[lang] || LINES.en;

  const POSE_OF = { new: 'wave', confirmed: 'salute', dispatched: 'run', searching: 'search', found: 'found', closed: 'help' };
  const WALKS = { wave: true, run: true, search: true };

  /* found → help once the team has had time to reach the person */
  function poseFor(r) {
    if (!r) return 'wave';
    if (r.status === 'found') {
      const u = (r.updates || []).find((x) => x.s === 'found');
      const at = u ? +new Date(u.t) : 0;
      if (at && Date.now() - at > 20000) return 'help';
    }
    return POSE_OF[r.status] || 'wave';
  }

  function scene(pose, line, lang, opts = {}) {
    const walk = opts.walk != null ? opts.walk : WALKS[pose];
    const name = L(lang).name;
    return `<div class="tq-scene ${walk ? 'walking' : 'still'} ${opts.cls || ''}" data-pose="${pose}">
  <span class="tq-cloud c1" aria-hidden="true"></span><span class="tq-cloud c2" aria-hidden="true"></span><span class="tq-gull" aria-hidden="true"></span>
  <div class="tq-sea" aria-hidden="true"></div>
  <div class="tq-pier" aria-hidden="true"></div>
  <div class="tq-walker"><div class="tq-face">${svg(pose, name)}</div></div>
  ${line ? `<p class="tq-say" dir="auto"><b>${name}</b>${line}</p>` : ''}
</div>`;
  }

  function card(r, lang) {
    const pose = poseFor(r), k = pose === 'help' ? 'help' : r.status;
    return `<div class="tq-card" data-key="${pose}">${scene(pose, L(lang)[k] || L(lang).new, lang)}</div>`;
  }
  const home = (lang) => scene('wave', L(lang).hi, lang, { walk: true, cls: 'home' });

  window.TAWQ_MASCOT = { svg, scene, card, home, poseFor, POSES: Object.keys(POSES) };
})();
