/* TAWQ reporter app (phone application) with the Tawq voice agent */
{
const T = window.TAWQ, I = window.TAWQ_I18N, M = null, $ = (id) => document.getElementById(id), esc = T.esc;
const EL_AGENT = 'agent_9601m93pzfx4ed4sgrchv1c2ysyp';
const HOSTED = 'https://tawq.onrender.com/#app';
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
const blankForm = () => ({ lat: null, lon: null, radius: 500, locText: '', locSource: null, event: null, text: '', people: 1, flotation: null, flTouched: false, minutes: null, contact: (() => { try { return localStorage.getItem('tawq.phone') || ''; } catch (e) { return ''; } })(), vulnerable: false, refs: '', summary: '' });
const R = { lang: store('tawq.lang') || 'ar', screen: 'home', here: store('tawq.here'), f: blankForm(), busy: false, mine: store('tawq.mine') || [], track: null, dict: null, tts: null, whereFrom: 'flow', locMsg: '' };
const V = { mode: 'idle', backend: null, conv: null, log: [], typed: '', dictBuf: '', reportId: null };
Object.assign(I.s.ar, { locAskT: 'اسمح بالوصول إلى موقعك', locAskS: 'يستخدم طَوْق موقعك ليعرف فريق الإنقاذ أين أنت بالضبط. لا يُرسَل إلا عند تقديم بلاغ.', locAllow: 'السماح بالموقع', locLater: 'ليس الآن',
  hereT: 'موقعك', hereOff: 'الموقع غير مفعّل', hereOn: 'تشغيل', hereAcc: 'الدقة', appSub: 'البحث والإنقاذ البحري', reportCap: 'أقل من دقيقة · ٤ خطوات', callsH: 'اتصال طوارئ', moreH: 'المزيد' });
Object.assign(I.s.en, { locAskT: 'Allow access to your location', locAskS: 'Tawq uses your location so the rescue team knows exactly where you are. It is only sent when you report.', locAllow: 'Allow location', locLater: 'Not now',
  hereT: 'Your location', hereOff: 'Location is off', hereOn: 'Turn on', hereAcc: 'accuracy', appSub: 'Maritime search & rescue', reportCap: 'Under a minute · 4 steps', callsH: 'Emergency calls', moreH: 'More' });
const t = (k) => (I.s[R.lang] && I.s[R.lang][k]) || I.s.en[k] || k;
const svg = (p, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC = {
  back: '<path class="flip" d="M15 18l-6-6 6-6"/>', chev: '<path class="flip" d="M9 6l6 6-6 6"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', micoff: '<path d="M3 3l18 18"/><path d="M9 9v2a3 3 0 0 0 5 2.2M15 9.3V6a3 3 0 0 0-5.9-.8"/><path d="M5 11a7 7 0 0 0 11.2 5.6M19 11a7 7 0 0 1-.6 2.8M12 18v3"/>', home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>', list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', send: '<path d="M4 12l16-8-6 16-2-7z"/>', phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4l2.7.7a2 2 0 0 1 1.7 2z"/>',
  sos: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6"/>', loc: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7"/>',
  wave: '<path d="M3 8c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M3 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M3 18c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>', check: '<path d="M20 6L9 17l-5-5"/>',
  mob: '<path d="M3 18c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/><circle cx="12" cy="7" r="3"/><path d="M12 10v4"/>', swimmer: '<path d="M3 17c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0"/><circle cx="16" cy="7" r="2.5"/><path d="M5 13l5-4 3 3"/>',
  diver: '<circle cx="12" cy="12" r="5"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>', boat: '<path d="M3 15h18l-3 5H6z"/><path d="M12 15V4l6 8h-6"/>', jetski: '<path d="M3 16h14l4-4H8z"/><path d="M10 12l2-4h3"/>', other: '<circle cx="12" cy="12" r="8"/><path d="M12 8v5M12 16v.01"/>'
};
const EVK = ['mob', 'swimmer', 'diver', 'boat', 'jetski', 'other'];
const RADII = [100, 500, 1000, 5000];
const rLabel = (m) => (m >= 1000 ? m / 1000 + ' km' : m + ' m');
const IN_FRAME = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();

function setLang(code) {
  if (code !== R.lang && V.listen && V.backend === 'claude' && R.dict) { R.dict.stop().catch(() => {}); }
  R.lang = code; store('tawq.lang', code);
  const L0 = I.langs.find((l) => l.code === code) || I.langs[0];
  const ph = $('phone'); ph.lang = code; ph.dir = L0.dir;
  render();
}
const isDark = () => document.documentElement.dataset.theme === 'dark';
function toggleTheme() {
  const next = isDark() ? 'light' : 'dark';
  if (window.TAWQ_PORTAL_UI) window.TAWQ_PORTAL_UI.setTheme(next); else { document.documentElement.dataset.theme = next; try { localStorage.setItem('tawq.theme', next); } catch (e) { /* ignore */ } }
  render();
}
const head = (title, back, step, backLabel) => `<header class="navbar"><button class="nb-back" data-go="${back}" type="button">${svg(IC.back, 24)}<span>${esc(backLabel || t('back'))}</span></button><h1 class="nb-title">${esc(title)}</h1><span class="nb-trail"></span></header>${step ? `<div class="stepbar" role="progressbar" aria-valuemin="1" aria-valuemax="4" aria-valuenow="${step}"><i style="width:${step * 25}%"></i></div>` : ''}`;
const nav = (cur) => `<nav class="tabbar" aria-label="App">${[['home', IC.home, 'navHome'], ['voice', IC.wave, 'navTalk'], ['mine', IC.list, 'navMine']].map(([k, ic, l]) => `<button type="button" data-go="${k}" ${cur === k ? 'aria-current="page"' : ''}>${svg(ic, 26)}<span>${esc(t(l))}</span></button>`).join('')}</nav>`;
const sbar = () => `<div class="sbar" aria-hidden="true"><span class="sb-time" dir="ltr">${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span><span class="sb-island"></span><span class="sb-ic">${svg('<path d="M2 20h2v-3H2zM7 20h2v-6H7zM12 20h2v-9h-2zM17 20h2V8h-2z" fill="currentColor" stroke="none"/>', 16)}${svg('<rect x="2" y="7" width="18" height="10" rx="3"/><rect x="4" y="9" width="12" height="6" rx="1" fill="currentColor" stroke="none"/><path d="M22 11v2"/>', 22)}</span></div>`;
const row = (o) => `<${o.tag || 'button'} ${o.attrs || ''} class="cell ${o.cls || ''}" ${o.tag === 'a' ? '' : 'type="button"'}>${o.icon ? `<span class="ci" style="background:${o.bg || 'var(--steel)'}">${svg(o.icon, 18)}</span>` : ''}<span class="ct"><b>${esc(o.title)}</b>${o.sub ? `<small dir="auto">${esc(o.sub)}</small>` : ''}</span>${o.value ? `<span class="cv" dir="auto">${esc(o.value)}</span>` : ''}${o.chev === false ? '' : `<span class="cchev">${svg(IC.chev, 16)}</span>`}</${o.tag || 'button'}>`;

/* ---------- screens ---------- */
const QI = ['float', 'wave', 'lost', 'loc'];
const QIT = {
  ar: { h: 'تشوف شي جديد؟ أرسله للفريق', float: 'أشوف شي يطفو بعيد', wave: 'أشوف شخص يلوّح في الماء', lost: 'اختفى عن نظري', loc: 'أرسل موقعي الحالي', locMsg: 'موقعي الآن (المبلّغ)', sent: 'وصلت للفريق' },
  en: { h: 'See something new? Send it to the team', float: 'I see something floating far away', wave: 'I see someone waving in the water', lost: 'I lost sight of them', loc: 'Send my current location', locMsg: 'My location now (reporter)', sent: 'Sent to the team' }
};
const qi = (k) => (QIT[R.lang] || QIT.en)[k];
const SHORT = { ar: { e911: 'الطوارئ', e994: 'حرس الحدود', reports: 'بلاغ' }, en: { e911: 'Emergency', e994: 'Border Guard', reports: 'reports' } };
const sh = (k) => (SHORT[R.lang] || SHORT.en)[k];
const GLOBE = '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>';
const PIN_IC = '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>';
const RING_IC = '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6"/>';
function hereText() { const h = R.here; return h ? `${h.lat.toFixed(4)}, ${h.lon.toFixed(4)} · ±${Math.round(h.acc || 0)} m` : ''; }
function home() {
  const last = R.mine.length ? T.store.get(R.mine[R.mine.length - 1]) : null;
  const theme = isDark() ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>' : '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>';
  const L0 = I.langs.find((l) => l.code === R.lang) || I.langs[0];
  return `<div class="r-scroll"><header class="ios-top">
    <div class="ios-tools">
      <label class="ios-pill" title="${esc(t('lang'))}">${svg(GLOBE, 16)}<span>${esc(L0.name)}</span><select id="langsel" aria-label="${esc(t('lang'))}">${I.langs.map((l) => `<option value="${l.code}" ${l.code === R.lang ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>
      <button type="button" class="ios-round" id="themebtn" aria-label="${isDark() ? 'Light mode' : 'Dark mode'}">${svg(theme, 18)}</button>
    </div>
    <div class="ios-title tq-brand"><img src="assets/tawq-logo-192.png" alt="" width="34" height="34"><div><h1 class="tq-h"><span class="tq-word" dir="ltr"><b class="tq-en">TAWQ</b><i aria-hidden="true"></i><b class="tq-ar" lang="ar">طَوْق</b></span></h1><small>${esc(t('appSub'))}</small></div></div>
  </header>
  <div class="r-pad">
    <div class="group">${R.here
      ? `<div class="cell static"><span class="ci" style="background:#007AFF">${svg(PIN_IC, 18)}</span><span class="ct"><b>${esc(t('hereT'))}</b><small class="mono" dir="ltr">${esc(hereText())}</small></span><button type="button" class="linkb" id="hererefresh" aria-label="${esc(R.lang === 'ar' ? 'تحديث موقعي' : 'Refresh my location')}">${svg(IC.loc, 20)}</button></div>`
      : `<div class="cell static"><span class="ci" style="background:#8E8E93">${svg(PIN_IC, 18)}</span><span class="ct"><b>${esc(t('hereOff'))}</b><small>${esc(t('locWhy'))}</small></span><button type="button" class="linkb" id="hereon">${esc(t('hereOn'))}</button></div>`}${PH.homeCell()}</div>
    <button type="button" class="ios-sos" data-start="1"><span class="ios-sos-ic">${svg(RING_IC, 26)}</span><span><b>${esc(t('reportBtn'))}</b><small>${esc(t('reportCap'))}</small></span></button>
    <div class="group">
      <button type="button" class="cell" data-go="voice"><span class="ci" style="background:#0b6bcb">${svg(IC.wave, 18)}</span><span class="ct"><b>${esc(t('talkT'))}</b><small>${esc(V.listen ? t('listeningV') : t('tapSpeak'))}</small></span><span class="cchev">${svg(IC.chev, 16)}</span></button>
      <button type="button" class="cell" data-go="mine"><span class="ci" style="background:#5856D6">${svg(IC.list, 18)}</span><span class="ct"><b>${esc(t('navMine'))}</b><small dir="auto">${last ? `${esc(last.id)} · ${esc(t('st_' + last.status))}` : esc(t('none'))}</small></span>${R.mine.length ? `<span class="cv">${R.mine.length}</span>` : ''}<span class="cchev">${svg(IC.chev, 16)}</span></button>
    </div>
    <div class="sec-h">${esc(t('callsH'))}</div>
    <div class="group">
      <a class="cell" href="tel:911"><span class="ci" style="background:#FF3B30">${svg(IC.phone, 18)}</span><span class="ct"><b>911</b><small>${esc(sh('e911'))}</small></span><span class="cchev">${svg(IC.chev, 16)}</span></a>
      <a class="cell" href="tel:994"><span class="ci" style="background:#0b1f3a">${svg(IC.phone, 18)}</span><span class="ct"><b>994</b><small>${esc(sh('e994'))}</small></span><span class="cchev">${svg(IC.chev, 16)}</span></a>
    </div>
    <p class="footnote">${esc(t('live'))}</p>
  </div></div>${nav('home')}`;
}
/* first screen: ask for location before anything else */
function locask() {
  return `<div class="ios-ask"><div class="ios-ask-ic">${svg(PIN_IC, 44)}</div>
    <h1>${esc(t('locAskT'))}</h1><p>${esc(t('locAskS'))}</p>
    <p class="ios-ask-msg" id="askmsg">${esc(R.locMsg || '')}</p>
    <div class="ios-ask-act"><button type="button" class="pbtn" id="locallow" ${R.busy ? 'disabled' : ''}>${esc(R.busy ? t('locating') : t('locAllow'))}</button><button type="button" class="ios-text" id="loclater">${esc(t('locLater'))}</button></div></div>`;
}
async function getHere(fromAsk) {
  R.busy = true; if (fromAsk) render();
  try {
    const p = await T.locate();
    R.here = { lat: +p.lat.toFixed(5), lon: +p.lon.toFixed(5), acc: Math.round(p.acc || 0), t: Date.now() }; store('tawq.here', R.here); R.locMsg = '';
  } catch (err) { R.locMsg = err.code === 'denied' ? t('locDenied') : t('locBlocked'); }
  R.busy = false; store('tawq.locAsked', true);
  if (fromAsk) { if (R.here) R.screen = 'home'; render(); } else if (R.screen === 'home') render();
}
function where() {
  const back = R.whereFrom === 'voice' ? 'voice' : 'home';
  return head(t('whereT'), back, R.whereFrom === 'voice' ? 0 : 1) + `<div class="where">
    <div id="wmap" aria-label="${esc(t('whereT'))}"></div><div class="wpin" aria-hidden="true"></div>
    <div class="wsearch"><span class="sf-ic">${svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', 18)}</span><input id="wq" type="search" autocomplete="off" placeholder="${esc(t('searchPh'))}" aria-label="${esc(t('searchPh'))}"><div id="wres" class="wres"></div></div>
    <button type="button" class="myloc" id="myloc" aria-label="${esc(t('myLoc'))}">${svg('<path d="M12 2l7 19-7-4-7 4z" transform="rotate(45 12 12)" fill="currentColor" stroke="none"/>', 20)}<span>${esc(t('myLoc'))}</span></button>
  </div>
  <div class="sheet"><span class="grabber" aria-hidden="true"></span>
    <p class="hint" id="whint">${esc(R.locMsg || t('whereS'))}</p>
    <div class="sec-h">${esc(t('precise'))}</div>
    <div class="seg" id="wrad" role="group">${RADII.map((m) => `<button type="button" data-rad="${m}" aria-pressed="${R.f.radius === m}"><span dir="ltr">±${rLabel(m)}</span></button>`).join('')}</div>
    <div class="wcoord"><span class="mono" dir="ltr" id="wcoord">—</span></div>
    <button type="button" class="pbtn" id="wok">${esc(t('confirmLoc'))}</button>
  </div>`;
}
const EVC = { mob: '#E5484D', swimmer: '#2FA0C6', diver: '#1C4E75', boat: '#F5A524', jetski: '#7C66DC', other: '#8E8E93' };
function what() {
  return head(t('whatT'), 'where', 2) + `<div class="r-scroll"><div class="r-pad"><div class="group">${EVK.map((k) => `<button type="button" class="cell" data-ev="${k}" aria-pressed="${R.f.event === k}"><span class="ci" style="background:${EVC[k]}">${svg(IC[k], 20)}</span><span class="ct"><b>${esc(t('ev_' + k))}</b></span>${R.f.event === k ? `<span class="ccheck">${svg(IC.check, 20)}</span>` : `<span class="cchev">${svg(IC.chev, 16)}</span>`}</button>`).join('')}</div></div></div>`;
}
function details() {
  const f = R.f, mins = [0, 5, 15, 30, 60, 120];
  return head(t('detT'), 'what', 3) + `<div class="r-scroll"><div class="r-pad">
    <div class="sec-h">${esc(t('whenT'))}</div><div class="chips when-grid">${mins.map((m) => `<button type="button" data-min="${m}" aria-pressed="${f.minutes === m}">${m === 0 ? esc(t('justNow')) : m + (m === 120 ? '+' : '') + ' ' + esc(t('minAgo'))}</button>`).join('')}</div>
    <div class="group">
      <div class="cell static"><span class="ct"><b>${esc(t('people'))}</b></span><span class="stepper"><button type="button" data-ppl="-1" aria-label="−">−</button><i></i><button type="button" data-ppl="1" aria-label="+">+</button></span><span class="cv big">${f.people}</span></div>
      <div class="cell static col"><span class="ct"><b>${esc(t('flot'))}</b></span><div class="seg">${[['yes', true], ['no', false], ['unk', null]].map(([k, v]) => `<button type="button" data-fl="${k}" aria-pressed="${f.flTouched && f.flotation === v}">${esc(t(k))}</button>`).join('')}</div></div>
    </div>
    <div class="sec-h">${esc(t('describe'))} <small>${esc(t('optional'))}</small></div>
    <div class="group"><div class="cell static textmic"><textarea id="f-text" dir="auto" placeholder="${esc(t('describePh'))}">${esc(f.text)}</textarea>${R.dict ? `<button type="button" class="mic" id="fmic" aria-label="Microphone">${svg(IC.mic, 20)}</button>` : ''}</div></div>
    ${PH.cell(f.contact)}
  </div></div><div class="bottombar"><button type="button" class="pbtn" id="toreview">${esc(t('review'))}</button></div>`;
}
function review() {
  const f = R.f, fl = !f.flTouched ? (R.lang === 'ar' ? 'غير محدد' : 'Not set') : f.flotation === true ? t('yes') : f.flotation === false ? t('no') : t('unk');
  const line = (k, v, go) => `<div class="cell static"><span class="ct"><small>${esc(t(k))}</small><b dir="auto">${v}</b></span>${go ? `<button class="linkb" type="button" data-go="${go}">${esc(t('change'))}</button>` : ''}</div>`;
  return head(t('reviewT'), 'details', 4) + `<div class="r-scroll"><div class="r-pad"><div class="minimap" id="revmap"></div>
    <div class="group">
      ${line('f_loc', `<span class="mono" dir="ltr">${f.lat != null ? esc((f.locText ? f.locText + ' · ' : '') + f.lat.toFixed(4) + ', ' + f.lon.toFixed(4) + ' · ±' + rLabel(f.radius)) : '—'}</span>`, 'where')}
      ${line('f_event', f.event ? esc(t('ev_' + f.event)) : '—', 'what')}
      ${line('f_last', f.minutes == null ? esc((R.lang === 'ar' ? 'غير محدد' : 'Not set')) : f.minutes === 0 ? esc(t('justNow')) : f.minutes + ' ' + esc(t('minAgo')), 'details')}
      ${line('f_people', String(f.people), 'details')}${line('f_flot', esc(fl), 'details')}
      ${f.text ? line('f_desc', esc(f.text), 'details') : ''}
    </div>${PH.cell(f.contact)}<p class="footnote warnnote">${esc(t('safety'))}</p></div></div>
    <div class="bottombar"><button type="button" class="pbtn sosbtn" id="submit" ${R.busy || f.lat == null || !f.event ? 'disabled' : ''}>${esc(R.busy ? t('sending') : t('confirm'))}</button></div>`;
}
function voice() {
  const f = R.f, st = voiceStatus(), om = V.listen && V.mode === 'idle' ? 'listening' : V.mode;
  const item = (k, v) => `<div class="fi ${v ? 'ok' : ''}"><span class="fdot">${v ? svg(IC.check, 13) : ''}</span><span class="fk">${esc(t(k))}</span><b dir="auto">${esc(v || '—')}</b></div>`;
  const rep = V.reportId && T.store.get(V.reportId);
  const lastA = [...V.log].reverse().find((m) => m.role === 'assistant');
  return `<div class="siri-screen">
    <header class="navbar dark"><span class="nb-lead"><small>${esc(V.backend === 'eleven' ? t('voiceBy') : V.backend === 'claude' ? t('voiceByC') : '')}</small></span><h1 class="nb-title">${esc(t('talkT'))}</h1><span class="nb-trail"><button type="button" class="glassbtn ${V.listen ? '' : 'off'}" id="vend" aria-label="${esc(V.listen ? t('muteMic') : t('unmuteMic'))}">${svg(V.listen ? IC.mic : IC.micoff, 20)}</button></span></header>
    <div class="r-scroll"><div class="siri-stage">
      <button type="button" class="sorb xl ${om}" id="orb" aria-label="${esc(st)}"><i></i></button>
      <p class="siri-st" id="orbst">${esc(st)}</p>
      ${V.err && !IN_FRAME ? `<button type="button" class="rbtn yellow writeself" data-start="1">${esc(t('writeSelf'))}</button>` : ''}
      <p class="siri-live" id="vlive" dir="auto">${esc((V.buf + ' ' + V.live).trim() || (V.heard || ''))}</p>
      <div class="siri-reply" id="vreply" dir="auto" ${lastA ? '' : 'hidden'}>${esc(lastA ? lastA.text : '')}</div>
      ${IN_FRAME ? (!V.listen && V.err ? callCard() : '') : (!V.listen && V.mode === 'idle' ? talkCard() : '')}
      <div class="glass filled"><div class="gh">${esc(t('filled'))}</div>
        ${item('f_event', f.event ? t('ev_' + f.event) : '')}${item('f_loc', f.lat != null ? (f.locText || (f.lat.toFixed(3) + ', ' + f.lon.toFixed(3))) : '')}${item('f_last', f.minutes != null ? f.minutes + ' ' + t('minAgo') : '')}${item('f_people', f.people > 1 || f.minutes != null ? String(f.people) : '')}${item('f_flot', f.flTouched ? (f.flotation === true ? t('yes') : f.flotation === false ? t('no') : t('unk')) : '')}${item('f_desc', f.text)}
        ${rep ? `<button type="button" class="pbtn light" data-track="${esc(rep.id)}">${esc(t('track'))} · ${esc(rep.id)}</button>` : `<div class="btnrow2"><button type="button" class="gbtn" id="vpin">${svg(IC.loc, 18)}${esc(t('pickMap'))}</button><button type="button" class="pbtn light" id="vreview" ${f.event && f.lat != null ? '' : 'disabled'}>${esc(t('sendNow'))}</button></div>`}
      </div>
      <details class="vhist"><summary>${esc(t('chatLog'))} (${V.log.filter((m) => m.role !== 'sys').length})</summary><div class="vlog" id="vlog" aria-live="polite">${V.log.map((m) => `<div class="bub ${m.role === 'user' ? 'u' : m.role === 'sys' ? 'sys' : 'a'}" dir="auto">${esc(m.text)}</div>`).join('')}</div></details>
    </div></div>
    <form class="typeto" id="vtype"><input id="vin" dir="auto" placeholder="${esc(t('typeHere'))}" aria-label="${esc(t('typeHere'))}" autocomplete="off"><button class="sendb" type="submit" aria-label="${esc(t('send'))}">${svg(IC.send, 18)}</button></form>
  </div>${nav('voice')}`;
}
/* in the real app: one button, the browser asks for the microphone, and Tawq starts talking right here */
function talkCard() {
  return `<div class="card callcard talkcard"><div class="lbl">${esc(t('talkT'))}</div><p>${esc(t('talkS'))}</p>
    <button type="button" class="rbtn yellow" id="vstart">${svg(IC.mic || IC.phone, 18)} ${esc(t('talkGo'))}</button></div>`;
}
function callCard() {
  if (IN_FRAME) return `<div class="card callcard"><div class="lbl">${esc(t('hostT'))}</div><p>${esc(t('hostS'))}</p><a class="rbtn yellow" href="${HOSTED}" target="_blank" rel="noopener">${esc(t('hostGo'))}</a></div>`;
  const url = 'https://elevenlabs.io/app/talk-to?agent_id=' + EL_AGENT;
  return `<div class="card callcard"><div class="lbl">${esc(t('callT'))}</div><p>${esc(t('callS'))}</p>
    <a class="rbtn yellow" id="callgo" href="${url}" target="_blank" rel="noopener">${svg(IC.phone, 18)} ${esc(t('callGo'))}</a>
    <button type="button" class="rbtn dark" id="callfill">${esc(t('callFill'))}</button>
    <p class="muted" id="callmsg" aria-live="polite">${esc(V.callMsg || '')}</p></div>`;
}
/* read the finished ElevenLabs call and fill the report from what Tawq collected */
async function fillFromCall() {
  const msg = (m) => { V.callMsg = m; const el = $('callmsg'); if (el) el.textContent = m; };
  msg(t('callLoading'));
  const mcp = await T.useCap('mcp');
  if (!mcp) { msg(t('callNoConn')); return; }
  let convs = [];
  try {
    const res = await mcp.callTool('ElevenLabs', 'agents_list_conversations', { agent_id: EL_AGENT, page_size: 10, summary_mode: 'include', data_collection_ids: ['event', 'location_text', 'lat', 'lon', 'minutes_ago', 'people', 'life_jacket', 'vulnerable', 'description', 'reference_objects', 'contact', 'summary_en', 'caller_language'] }, { cache: false });
    const pay = res.payload || {}; convs = pay.conversations || pay.items || [];
  } catch (e) { msg(e && e.code === 'needs_reauth' ? t('callNoConn') : t('callFail')); return; }
  const since = (store('tawq.callAt') || 0) - 120000;
  const c = convs.find((x) => (x.start_time_unix_secs || 0) * 1000 >= since) || null;
  if (!c) { msg(t('callNone')); return; }
  if (c.status && !['done', 'failed'].includes(c.status)) { msg(t('callWait')); return; }
  const dc = c.data_collection_results || (c.analysis && c.analysis.data_collection_results) || {};
  const v = (k) => { const x = dc[k]; return x == null ? null : (typeof x === 'object' ? (x.value ?? x.json_value ?? null) : x); };
  const ev = String(v('event') || '').toLowerCase();
  if (EVK.includes(ev)) await ACT.set_incident({ event: ev });
  const la = T.num(v('lat'), null), lo = T.num(v('lon'), null);
  if (la != null && lo != null) await ACT.set_location({ lat: la, lon: lo, place_name: v('location_text') || '' });
  else if (v('location_text')) await ACT.set_location({ place_name: String(v('location_text')) });
  const lj = String(v('life_jacket') || '').toLowerCase();
  await ACT.set_details({ minutes_ago: T.num(v('minutes_ago'), undefined), people: T.num(v('people'), undefined), life_jacket: ['yes', 'no'].includes(lj) ? lj : undefined, vulnerable: v('vulnerable') === true || v('vulnerable') === 'true' || undefined, description: v('description') || c.transcript_summary || undefined, summary_en: v('summary_en') || undefined, reference_objects: v('reference_objects') || undefined, contact: v('contact') ? String(v('contact')) : undefined });
  R.f.elConv = c.conversation_id || c.id;
  msg('');
  vlog('sys', t('callDone'));
  if (R.f.event && R.f.lat != null) { R.whereFrom = 'flow'; go('review'); } else { R.whereFrom = 'voice'; go(R.f.lat == null ? 'where' : 'voice'); }
}
function mine() {
  const r = R.track && T.store.get(R.track);
  if (!r) {
    const mineR = R.mine.slice().reverse().map((x) => T.store.get(x)).filter(Boolean);
    return `<div class="r-scroll"><header class="lt"><h1>${esc(t('navMine'))}</h1></header><div class="r-pad">${mineR.length ? `<div class="group">${mineR.map((x) => `<button type="button" class="cell" data-track="${esc(x.id)}"><span class="ci" style="background:${EVC[x.event] || '#8E8E93'}">${svg(IC[x.event] || IC.other, 18)}</span><span class="ct"><b class="mono" dir="ltr">${esc(x.id)}</b><small>${esc(t('ev_' + x.event))} · ${T.fmtTime(x.createdAt)}</small></span><span class="stpill ${x.status === 'found' ? 'ok' : T.ACTIVE(x) ? 'hot' : ''}">${esc(t('st_' + x.status))}</span><span class="cchev">${svg(IC.chev, 16)}</span></button>`).join('')}</div>` : `<div class="empty"><span class="empty-ic">${svg(IC.list, 34)}</span><b>${esc(t('none'))}</b><button type="button" class="pbtn sosbtn" data-start="1">${esc(t('reportBtn'))}</button></div>`}</div></div>${nav('mine')}`;
  }
  const order = r.status === 'closed' ? ['new', 'confirmed', 'closed'] : ['new', 'confirmed', 'dispatched', 'searching', 'found'];
  const cur = order.indexOf(r.status), when = (s) => { const u = (r.updates || []).find((x) => x.s === s); return u ? T.fmtTime(u.t) : ''; };
  const live = liveCard(r);
  return `${head(r.id, 'mine', 0, t('navMine')).replace('data-go="mine"', 'data-untrack="1"')}
  <div class="r-scroll"><div class="r-pad">${M ? M.card(r, R.lang) : ''}<div class="minimap tall" id="trkmap"></div>${live}
    <div class="sec-h">${esc(R.lang === 'ar' ? 'حالة البلاغ' : 'Report status')}</div>
    <div class="group"><ol class="steps">${order.map((s, i) => `<li class="${i < cur || (s === r.status && ['found', 'closed'].includes(s)) ? 'done' : i === cur ? 'now' : ''}"><span class="d"></span><span>${esc(t('st_' + s))}</span><time>${when(s)}</time></li>`).join('')}</ol></div>
    ${T.ACTIVE(r) ? `<div class="sec-h">${esc(qi('h'))}</div><div class="quickinfo">${QI.map((k, i) => `<button type="button" class="qi ${k === 'loc' ? 'loc' : ''}" data-qi="${i}">${k === 'loc' ? svg(IC.loc, 18) : k === 'float' ? svg(IC.wave, 18) : k === 'wave' ? svg(IC.swimmer, 18) : svg(IC.other, 18)}<span>${esc(qi(k))}</span></button>`).join('')}</div>` : ''}
    ${PH.cell(r.contact, r.id)}
    <div class="sec-h">${esc(t('chatT'))}</div>
    <div class="group chatgroup"><div class="tchat" id="tchat">${(r.chat || []).map((m) => `<div class="cm ${m.by}" dir="auto">${esc(m.text)}<time>${T.fmtTime(m.t)} · ${esc(m.by === 'reporter' ? t('you') : t('team'))}</time></div>`).join('')}</div><form class="imsg" id="tchatf"><input id="tchatin" dir="auto" placeholder="${esc(t('chatPh2'))}" aria-label="${esc(t('chatPh2'))}" autocomplete="off"><button class="sendb" type="submit" aria-label="${esc(t('send'))}">${svg(IC.up, 18)}</button></form></div>
    <p class="footnote warnnote">${esc(t('safety'))}</p>
  </div></div>${nav('mine')}`;
}
/* Live Activity–style card for the drone search */
function liveCard(r) {
  if (!r.sim) return '';
  const mdl = T.simModel(r.sim), tt = T.simClock(r.sim);
  const air = mdl.drones.filter((d) => mdl.posAt(d, tt).mode !== 'landed').length;
  let flown = 0, total = 0; mdl.drones.forEach((d) => d.seg.forEach((s) => { if (s.mode !== 'search') return; total += s.len; if (tt > s.t0) flown += s.len * T.clamp((Math.min(tt, d.total) - s.t0) / (s.t1 - s.t0), 0, 1); }));
  const pct = Math.round((total ? flown / total : 0) * 100);
  const sighting = r.status === 'searching' && mdl.events.some((e) => e.t <= tt && e.cls === 'swimmer' && !e.fp && e.conf >= mdl.p.thr);
  return `<div class="livecard"><div class="la-top"><span class="la-ic">${svg(IC.wave, 18)}</span><b>${esc(t('liveT'))}</b><small class="mono" dir="ltr">T+${T.fmtDur(tt)}</small></div><div class="la-row"><div><b>${air}</b><small>${esc(t('dronesN'))}</small></div><div><b>${pct}%</b><small>${esc(t('covered'))}</small></div></div><div class="la-bar"><i style="width:${pct}%"></i></div>${r.status === 'found' ? `<div class="good">${esc(t('foundMsg'))}</div>` : sighting ? `<div class="warn">${esc(t('sighting'))}</div>` : ''}</div>`;
}

/* ---------- maps ---------- */
let maps = [], liveTimer = null;
function killMaps() { maps.forEach((m) => { try { m.remove(); } catch (e) { /* gone */ } }); maps = []; clearInterval(liveTimer); }
const pinEl = () => { const el = document.createElement('div'); el.className = 'pin-ico'; return el; };
function mountWhere() {
  const f = R.f;
  const map = T.makeMap('wmap', { real: true, theme: 'light', imagery: 'natural', rotate: false, navPos: 'top-left', center: f.lat != null ? [f.lon, f.lat] : [39.4, 22.6], zoom: f.lat != null ? (f.locSource === 'gps' ? 15 : 12.5) : 5.2 });
  maps.push(map); R.wmap = map;
  if (R.here) { const dot = document.createElement('div'); dot.className = 'ios-here'; new maplibregl.Marker({ element: dot }).setLngLat([R.here.lon, R.here.lat]).addTo(map); }
  const upd = () => {
    const c = map.getCenter(); f.lat = +c.lat.toFixed(5); f.lon = +c.lng.toFixed(5);
    if (map.getSource('wcirc')) map.getSource('wcirc').setData(T.geoCircle(f.lat, f.lon, f.radius));
    const el = $('wcoord'); if (el) el.textContent = f.lat.toFixed(4) + ', ' + f.lon.toFixed(4) + '  ·  ±' + rLabel(f.radius) + '  ·  z' + map.getZoom().toFixed(1);
  };
  map.on('load', () => { map.addSource('wcirc', { type: 'geojson', data: T.geoCircle(22.6, 39.4, f.radius) }); map.addLayer({ id: 'wcirc-f', type: 'fill', source: 'wcirc', paint: { 'fill-color': '#2563eb', 'fill-opacity': 0.18 } }); map.addLayer({ id: 'wcirc-l', type: 'line', source: 'wcirc', paint: { 'line-color': '#1d4ed8', 'line-width': 2 } }); upd(); });
  map.on('move', upd); upd();
  map.on('click', (e) => map.flyTo({ center: e.lngLat, zoom: Math.max(map.getZoom(), 12.5), duration: 700 }));
}
function mountMini(id, r, opts = {}) {
  if (!$(id)) return null;
  const lat = r ? r.lat : R.f.lat, lon = r ? r.lon : R.f.lon, rad = r ? r.locRadiusM : R.f.radius;
  const map = T.makeMap(id, { real: true, theme: 'light', imagery: 'natural', rotate: false, scale: false, center: lat != null ? [lon, lat] : [39.4, 22.6], zoom: lat != null ? (rad >= 5000 ? 10 : rad >= 1000 ? 12 : 13) : 5 });
  maps.push(map);
  map.on('load', () => {
    if (lat == null) return;
    map.addSource('lkp', { type: 'geojson', data: T.geoCircle(lat, lon, rad || 500) });
    map.addLayer({ id: 'lkp-f', type: 'fill', source: 'lkp', paint: { 'fill-color': '#2563eb', 'fill-opacity': 0.16 } });
    map.addLayer({ id: 'lkp-l', type: 'line', source: 'lkp', paint: { 'line-color': '#1d4ed8', 'line-width': 2 } });
    new maplibregl.Marker({ element: pinEl(), anchor: 'bottom' }).setLngLat([lon, lat]).addTo(map);
    if (opts.live && r && r.sim) liveLayer(map, r);
  });
  return map;
}
function liveLayer(map, r0) {
  const mdl = T.simModel(r0.sim);
  map.addSource('sarea', { type: 'geojson', data: T.FC([{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: mdl.areaCorners.map((xy) => mdl.toLL(xy).reverse()) } }]) });
  map.addLayer({ id: 'sarea', type: 'line', source: 'sarea', paint: { 'line-color': '#1C4E75', 'line-width': 2, 'line-dasharray': [3, 2] } });
  map.addSource('strail', { type: 'geojson', data: T.FC([]) });
  map.addLayer({ id: 'strail', type: 'line', source: 'strail', paint: { 'line-color': '#2FA0C6', 'line-width': 2 } });
  const mks = mdl.drones.map(() => { const el = document.createElement('div'); el.className = 'drone-mk'; el.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2l7 19-7-4-7 4z" fill="#2FA0C6" stroke="#061826" stroke-width="1.5"/></svg>'; return new maplibregl.Marker({ element: el, rotationAlignment: 'map' }).setLngLat([0, 0]).addTo(map); });
  let fitted = false;
  const step = () => {
    const r = T.store.get(r0.id); if (!r || !r.sim) return;
    const m2 = T.simModel(r.sim), tt = T.simClock(r.sim), tr = [];
    m2.drones.forEach((d, k) => { const ps = m2.posAt(d, tt), ll = m2.toLL(ps.xy); if (mks[k]) mks[k].setLngLat([ll[1], ll[0]]).setRotation(ps.hdg); const line = []; for (let x = 0; x <= Math.min(tt, d.full); x += Math.max(4, tt / 200)) line.push(m2.toLL(m2.posAt(d, x).xy).reverse()); line.push([ll[1], ll[0]]); if (line.length > 1) tr.push({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line } }); });
    if (map.getSource('strail')) map.getSource('strail').setData(T.FC(tr));
    if (!fitted) { fitted = true; const pts = m2.areaCorners.map((xy) => m2.toLL(xy)); const b = new maplibregl.LngLatBounds(); pts.forEach((p) => b.extend([p[1], p[0]])); b.extend([r.lon, r.lat]); map.fitBounds(b, { padding: 30, duration: 0, maxZoom: 14 }); }
  };
  step(); clearInterval(liveTimer); liveTimer = setInterval(step, 1000);
}

/* ---------- render ---------- */
function render() {
  if ($('app').hidden) return;
  const keepMsg = $('vin') ? $('vin').value : '', keepChat = $('tchatin') ? $('tchatin').value : '';
  const keepPh = {}; document.querySelectorAll('#r-screen .ph-input').forEach((i) => { if (i.dataset.dirty) keepPh[i.id] = i.value; }); const phFocus = document.activeElement && document.activeElement.classList.contains('ph-input') ? document.activeElement.id : null;
  killMaps();
  $('r-screen').innerHTML = sbar() + ({ home, locask, where, what, details, review, voice, mine })[R.screen]() + (R.phoneAsk ? PH.sheet() : '');
  if ($('vin')) $('vin').value = keepMsg; if ($('tchatin')) $('tchatin').value = keepChat;
  Object.entries(keepPh).forEach(([id, v]) => { const i = $(id); if (i) { i.value = v; i.dataset.dirty = '1'; } }); if (phFocus && $(phFocus)) $(phFocus).focus();
  ['vlog', 'tchat'].forEach((id) => { const el = $(id); if (el) el.scrollTop = el.scrollHeight; });
  if (R.screen === 'where') mountWhere();
  if (R.screen === 'review') mountMini('revmap', null);
  if (R.screen === 'mine' && R.track) mountMini('trkmap', T.store.get(R.track), { live: true });
  paintVoice();
}
function go(screen) { R.screen = screen; render(); tellAgent(); }
/* keep the voice agent aware of what the person does by hand (screen changes, pin, choices) */
function tellAgent() {
  if (!V.conv || !V.conv.sendContextualUpdate) return;
  const f = R.f, names = { home: 'home', where: 'location', what: 'incident', details: 'details', review: 'review', voice: 'talk', mine: 'my_reports' };
  try { V.conv.sendContextualUpdate(`App update (not spoken by the user): screen=${names[R.screen] || R.screen}; form=${JSON.stringify({ event: f.event, lat: f.lat, lon: f.lon, place: f.locText, radius_m: f.radius, minutes_ago: f.minutes, people: f.people, life_jacket: f.flTouched ? f.flotation : 'unknown', report_id: V.reportId })}; phone=${R.f.contact || PH.saved() || 'none'}${R.phoneAsk ? '; the phone keypad is open on screen' : ''}`); } catch (e) { /* ignore */ }
}
window.TAWQ_APP = { show: () => {
  if (!R.shown) {
    R.shown = true;
    if (!store('tawq.locAsked')) R.screen = 'locask';
    else if (navigator.permissions && navigator.permissions.query) navigator.permissions.query({ name: 'geolocation' }).then((s) => { if (s.state === 'granted') getHere(false); }).catch(() => {});
  }
  setLang(R.lang);
} };

/* ---------- report actions (shared by the form, the voice agent and the typed agent) ---------- */
const ACT = {
  async set_location({ place_name, lat, lon, radius_m } = {}) {
    let la = T.num(lat, null), lo = T.num(lon, null), name = place_name || '';
    if ((la == null || lo == null) && place_name) { const hit = (await T.searchPlaces(place_name))[0]; if (hit) { la = hit.la; lo = hit.lo; name = hit.alt && /[؀-ۿ]/.test(place_name) ? hit.alt : hit.name; } }
    if (la == null || lo == null) return { ok: false, error: 'place not found — ask for the nearest town, beach or port, or ask them to drop the pin on the map' };
    Object.assign(R.f, { lat: la, lon: lo, radius: T.num(radius_m, R.f.radius || 1000), locText: name, locSource: lat != null ? 'voice' : 'estimated' });
    if (R.screen === 'voice') render(); return { ok: true, lat: la, lon: lo, place: name };
  },
  async use_my_location({ radius_m } = {}) {
    try { const p = await T.locate(); Object.assign(R.f, { lat: +p.lat.toFixed(5), lon: +p.lon.toFixed(5), radius: T.num(radius_m, Math.max(100, Math.min(5000, Math.round(p.acc || 500)))), locSource: 'gps', locText: 'GPS' }); render(); return { ok: true, lat: R.f.lat, lon: R.f.lon, accuracy_m: Math.round(p.acc || 0) }; }
    catch (e) { return { ok: false, error: 'location ' + (e.code || 'unavailable') + ' — ask for the place name instead' }; }
  },
  async set_incident({ event }) { if (!EVK.includes(event)) return { ok: false, error: 'unknown event' }; R.f.event = event; if (R.screen === 'voice') render(); return { ok: true }; },
  async set_details(d = {}) {
    const f = R.f;
    if (d.minutes_ago != null) f.minutes = T.num(d.minutes_ago, f.minutes);
    if (d.people != null) f.people = Math.max(1, T.num(d.people, 1));
    if (d.life_jacket) { f.flotation = d.life_jacket === 'yes' ? true : d.life_jacket === 'no' ? false : null; f.flTouched = true; }
    if (d.vulnerable != null) f.vulnerable = !!d.vulnerable;
    if (d.description) f.text = String(d.description).slice(0, 400);
    if (d.summary_en) f.summary = String(d.summary_en).slice(0, 300);
    if (d.reference_objects) f.refs = d.reference_objects;
    if (d.contact) f.contact = String(d.contact).slice(0, 40);
    if (R.screen === 'voice') render(); return { ok: true };
  },
  async submit_report({ language } = {}) {
    const f = R.f;
    if (!f.event) return { ok: false, error: 'incident type missing — call set_incident first' };
    if (f.lat == null) {
      // no place yet: use the phone's position so the report goes out now (the place can be refined after)
      try { const p = await Promise.race([T.locate(), new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), 4000))]); Object.assign(f, { lat: +p.lat.toFixed(5), lon: +p.lon.toFixed(5), radius: Math.max(500, Math.min(5000, Math.round(p.acc || 500))), locSource: 'gps', locText: 'GPS' }); }
      catch (e) { return { ok: false, error: 'location missing — ask only: where exactly? (beach, town, port or landmark)' }; }
    }
    const rep = await createReport(language || R.lang, V.backend === 'eleven' ? 'voice' : 'agent');
    V.reportId = rep.id; R.phoneFor = rep.id; if (R.screen === 'voice') render();
    return { ok: true, report_id: rep.id, status: 'received — the rescue team sees it now' };
  },
  async add_info({ note }) {
    const r = T.store.get(V.reportId || R.mine[R.mine.length - 1]); if (!r) return { ok: false, error: 'no report filed yet' };
    await T.pushUpdate(r, { by: 'reporter', s: r.status, note: String(note).slice(0, 500) }); await T.pushChat(T.store.get(r.id), 'reporter', note); return { ok: true };
  },
  async get_report_status() {
    const r = T.store.get(V.reportId || R.mine[R.mine.length - 1]); if (!r) return { status: 'no report yet' };
    const last = (r.chat || []).filter((m) => m.by !== 'reporter').slice(-1)[0];
    let drones = 0; if (r.sim) { const m = T.simModel(r.sim), tt = T.simClock(r.sim); drones = m.drones.filter((d) => m.posAt(d, tt).mode !== 'landed').length; }
    return { report_id: r.id, status: r.status, drones_in_air: drones, last_team_message: last ? last.text : null };
  },
  async ask_phone_number() { PH.open(null, true); return { ok: true, shown: 'phone keypad is on screen — ask them to say or dial their mobile number' }; },
  async set_phone_number({ phone }) { const n = PH.norm(phone); if (!PH.valid(n)) return { ok: false, error: 'not a valid mobile number — ask them to repeat it slowly, digit by digit' }; await PH.save(n, R.phoneFor || null, 'agent'); return { ok: true, saved: n, read_back: n.split('').join(' ') }; },
  async go_to_screen({ screen }) { const map = { home: 'home', location: 'where', incident: 'what', details: 'details', review: 'review', my_reports: 'mine' }; const s = map[screen]; if (!s) return { ok: false }; if (s === 'where') R.whereFrom = 'voice'; if (s === 'mine') R.track = V.reportId || null; go(s); return { ok: true }; }
};
async function createReport(lang, channel) {
  const f = R.f;
  let parsed = { event: f.event };
  if (channel !== 'voice' && f.text.trim() && !f.summary) parsed = await T.parseReport(f.text, { event: f.event, people: f.people, flotation: f.flTouched ? f.flotation : undefined, minutes: f.minutes ?? undefined });
  const p = { ...parsed, event: f.event, people: f.people, flotation: f.flTouched ? f.flotation : (parsed.flotation ?? null), vulnerable: f.vulnerable || parsed.vulnerable, last_seen_minutes_ago: f.minutes ?? parsed.last_seen_minutes_ago ?? null, summary_en: f.summary || parsed.summary_en || (T.EVENTS[f.event] || T.EVENTS.other).label + ' reported via app', reference_objects: f.refs || parsed.reference_objects, location_text: f.locText || parsed.location_text, language: lang };
  const transcript = V.log.filter((m) => m.role === 'user').map((m) => m.text).join('\n');
  const rep = T.buildReport(p, { channel, lang, text: f.text || transcript, lat: f.lat, lon: f.lon, contact: f.contact, radius: f.radius, locSource: f.locSource || 'pin' });
  if (f.elConv) { rep.elConv = f.elConv; rep.channel = 'elevenlabs'; }
  await T.store.add(rep);
  R.mine.push(rep.id); store('tawq.mine', R.mine); R.track = rep.id;
  return rep;
}
async function submitFlow() {
  NOTI.ask();
  R.busy = true; render();
  try { const rep = await createReport(R.lang, 'app'); R.f = blankForm(); R.busy = false; if (!rep.contact) { R.phoneAsk = true; R.phoneFor = rep.id; } go('mine'); }
  catch (err) { R.busy = false; render(); T.toast('Could not send — check your connection and try again. Call 911 now.'); }
}

/* ---------- voice agent ---------- */
const AGENT_PROMPT = () => `You are طَوْق (Tawq), the calm voice assistant inside the Tawq maritime rescue app for Saudi Arabia's Red Sea and Gulf coasts. The person is usually frightened. Calm them, get the few facts rescuers need, and fill the app with your tools while they talk.
Tone: calm, warm, slow; short sentences; one question at a time (two at most); a grounding phrase when distressed («أنا معك»، «خلنا نمشي خطوة خطوة»); never promise times or outcomes.
Language: reply in the caller's language and dialect (default White Saudi Arabic; understand Najdi, Hijazi, Southern, Gulf, MSA, and Arabic–English mixing; switch fully to English, Urdu, Hindi, Filipino, Bengali or French if they use it). App language now: ${R.lang}.
Safety (once, early, if relevant): keep eyes on the person and point; don't enter the water; throw anything that floats; also call 911 (or Border Guard 994).
Collect in order and call tools as you learn things: what happened → set_incident; where last seen → set_location (place_name and radius 100/500/1000/5000) or use_my_location if they are at the spot; minutes ago, people, child/non-swimmer, life jacket, clothing colours, nearby boats/buoys, contact → set_details (include summary_en).
As soon as you know WHAT and roughly WHERE: one-sentence read-back, then submit_report immediately. Then read the report number slowly, say the team sees it now, keep collecting and use add_info. Once you have the key facts (and the report is sent), ALWAYS ask for their mobile number so the team can call them back: call ask_phone_number, ask «وش رقم جوالك عشان فريق الإنقاذ يتصل فيك؟» (they can say it or dial it on the keypad), then call set_phone_number and read the number back digit by digit to confirm. If it is already saved (phone in the form state), just confirm it. Use get_report_status if they ask what's happening.
Hands-free: the microphone stays open while the person uses the app, so you hear them on every screen. You may move them between screens with go_to_screen when it helps (e.g. location to check the pin, my_reports to follow the search). The current screen is "${R.screen}". If what you receive is clearly background talk, noise, or not meant for you, reply with nothing at all. Keep spoken replies to 1–2 short sentences.
Current form state: ${JSON.stringify({ event: R.f.event, location: R.f.lat != null ? [R.f.lat, R.f.lon, R.f.locText] : null, minutes: R.f.minutes, people: R.f.people, life_jacket: R.f.flTouched ? R.f.flotation : 'unknown', report_id: V.reportId, phone: R.f.contact || PH.saved() || null })}`;
const TOOL_DEFS = [
  ['set_location', 'Set the last-known position from a place name or coordinates.', { place_name: { type: 'string' }, lat: { type: 'number' }, lon: { type: 'number' }, radius_m: { type: 'integer' } }, []],
  ['use_my_location', "Use the phone's current GPS location.", { radius_m: { type: 'integer' } }, []],
  ['set_incident', 'Set what happened.', { event: { type: 'string', enum: EVK } }, ['event']],
  ['set_details', 'Fill details you know.', { minutes_ago: { type: 'integer' }, people: { type: 'integer' }, life_jacket: { type: 'string', enum: ['yes', 'no', 'unknown'] }, vulnerable: { type: 'boolean' }, description: { type: 'string' }, summary_en: { type: 'string' }, reference_objects: { type: 'string' }, contact: { type: 'string' } }, []],
  ['submit_report', 'Send the report to the rescue team now.', { language: { type: 'string' } }, []],
  ['add_info', 'Add new information to the sent report.', { note: { type: 'string' } }, ['note']],
  ['get_report_status', 'Live status of the report.', {}, []],
  ['ask_phone_number', "Show the phone-number keypad on screen. Call this when you start asking for the caller's mobile number.", {}, []],
  ['set_phone_number', "Save the caller's mobile number (shown in the app and sent to the rescue team). Digits only, e.g. 0551234567 or +966551234567.", { phone: { type: 'string' } }, ['phone']],
  ['go_to_screen', 'Show an app screen.', { screen: { type: 'string', enum: ['home', 'location', 'incident', 'details', 'review', 'my_reports'] } }, ['screen']]
];
const vlog = (role, text) => { V.log.push({ role, text }); if (R.screen === 'voice') { const el = $('vlog'); if (el) { const d = document.createElement('div'); d.className = 'bub ' + (role === 'user' ? 'u' : role === 'sys' ? 'sys' : 'a'); d.dir = 'auto'; d.textContent = text; el.appendChild(d); el.scrollTop = el.scrollHeight; } } };
const ELLANG = { ar: 'ar', en: 'en', ur: 'ur', hi: 'hi', tl: 'fil' };
async function startEleven(textOnly) {
  const C = window.ElevenLabsClient && window.ElevenLabsClient.Conversation;
  if (!C) throw new Error('no sdk');
  V.backend = 'eleven'; V.textOnly = !!textOnly; setMode('connecting');
  const clientTools = {}; Object.keys(ACT).forEach((k) => { clientTools[k] = async (p) => JSON.stringify(await ACT[k](p || {})); });
  const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 15000));
  V.conv = await Promise.race([C.startSession({
    agentId: EL_AGENT, connectionType: 'websocket', clientTools, textOnly: !!textOnly,
    overrides: { agent: { language: ELLANG[R.lang] || 'ar' }, conversation: { textOnly: !!textOnly } },
    onMessage: ({ message, source }) => { if (source === 'user') V.lastUserAt = Date.now(); vlog(source === 'user' ? 'user' : 'assistant', message); if (source === 'user') { V.heard = message; V.heardAt = Date.now(); } else V.said = message; paintVoice(); },
    onModeChange: ({ mode }) => setMode(mode === 'speaking' ? 'speaking' : 'idle'),
    onDisconnect: () => { V.conv = null; V.listen = false; setMode('idle'); },
    onError: (e) => { console.warn('TAWQ voice', e); }
  }), timeout]);
  V.listen = !textOnly; V.err = ''; setMode('idle');
  /* every connected minute costs ElevenLabs credits: hang up after 45 s with nobody speaking */
  V.lastUserAt = Date.now(); clearInterval(V.idleT);
  V.idleT = setInterval(() => {
    if (!V.conv) { clearInterval(V.idleT); return; }
    if (V.mode !== 'speaking' && Date.now() - (V.lastUserAt || 0) > 45000) {
      clearInterval(V.idleT);
      try { V.conv.endSession(); } catch (e) { /* ignore */ }
      V.conv = null; V.listen = false; V.err = 'tapResume'; setMode('idle');
    }
  }, 5000);
}
async function agentTurn(text) {
  vlog('user', text); V.heard = text; V.heardAt = Date.now(); setMode('thinking');
  const sample = await T.useCap('sample');
  if (!sample) { vlog('sys', t('noAgent')); setMode('idle'); return; }
  const convo = [{ role: 'user', content: AGENT_PROMPT() }, { role: 'assistant', content: I.s[R.lang] && R.lang === 'ar' ? 'أنا طَوْق، معك وأسمعك. خذ نفس هادي… وقل لي وش صار؟' : t('greet') }];
  V.log.filter((m) => m.role !== 'sys').forEach((m) => { const role = m.role === 'user' ? 'user' : 'assistant'; const last = convo[convo.length - 1]; if (last.role === role) last.content += '\n' + m.text; else convo.push({ role, content: m.text }); });
  if (convo[convo.length - 1].role !== 'user') convo.push({ role: 'user', content: text });
  const tools = TOOL_DEFS.map(([name, description, props, req]) => ({ name, description, inputSchema: { type: 'object', properties: props, required: req }, execute: async (inp) => ACT[name](inp || {}) }));
  try {
    const out = await sample(convo, { tools, cache: false });
    const reply = (out.text || '').trim();
    if (reply) { vlog('assistant', reply); V.said = reply; if (R.tts) { setMode('speaking'); try { await R.tts.speak(reply, { voice: 'airy', rate: 0.95 }); } catch (e) { /* shown on screen */ } V.quietUntil = Date.now() + 900; } }
  } catch (e) { vlog('sys', e && e.code === 'rate_limited' ? 'Busy — wait a moment and try again.' : 'The assistant could not answer. Use "' + t('reportBtn') + '" or call 911.'); }
  setMode('idle');
  if (V.buf.trim()) flushSoon(400);
}
/* ---------- hands-free voice engine ----------
   Tawq keeps the microphone open for the whole time the app is in use.
   Speech is collected; after ~1.4 s of silence it is sent to the agent, which can fill the report and move between screens.
   While Tawq is speaking (and just after) what the mic hears is ignored, so it doesn't answer its own voice. */
const setMode = (m) => { V.mode = m; paintVoice(); };
Object.assign(V, { listen: false, buf: '', live: '', heard: '', said: '', err: '', off: store('tawq.micOff') === true, quietUntil: 0, route: 'agent', noLang: false, timer: null });
const DLANG = { ar: 'ar', en: 'en' };
const ERRK = { not_granted: 'micBlocked', unavailable: 'micUnavail', no_dict: 'micBrowser', rate_limited: 'micBusy', upstream_error: 'chatFail', hidden: 'tapResume', time_limit: 'tapResume', viewer_stopped: 'micPaused', dismissed: 'tapResume' };
function voiceStatus() {
  if (V.mode === 'connecting') return t('connecting');
  if (V.mode === 'thinking') return t('thinking');
  if (V.mode === 'speaking') return t('speaking');
  if (V.route === 'field' && V.listen) return t('listeningV');
  if (V.listen) return t('alwaysOn');
  if (V.off) return t('micOff');
  if (V.err === 'no_dict') return '';   // voice not available in this browser: say nothing, the call card and typing still work
  return V.err ? t(ERRK[V.err] || 'micFail') : t('tapAny');
}
function paintVoice() {
  const sr = $('siri'); if (!sr) return;
  if ($('app').hidden || R.screen === 'locask') { sr.hidden = true; return; }
  sr.hidden = false;
  const live = (V.buf + ' ' + V.live).trim(), talking = V.mode === 'speaking' || V.mode === 'thinking';
  const onVoice = R.screen === 'voice', tab = !!document.querySelector('#r-screen .tabbar');
  sr.className = 'siri' + (V.listen || V.mode !== 'idle' ? ' on' : '') + ' ' + V.mode + (live ? ' hear' : '') + (onVoice ? ' onvoice' : '') + (tab ? ' tab' : ' corner');
  $('phone').classList.toggle('darkscr', onVoice);
  if (onVoice) {
    const o = $('orb'), st = $('orbst'), lv = $('vlive'), rp = $('vreply');
    if (o) o.className = 'sorb xl ' + (V.listen && V.mode === 'idle' ? 'listening' : V.mode);
    if (st) st.textContent = voiceStatus();
    if (lv) lv.textContent = live || V.heard || '';
    if (rp) { rp.hidden = !V.said; rp.textContent = V.said || ''; }
    const tc = document.querySelector('#r-screen .talkcard');
    if (tc) tc.hidden = V.listen || V.mode !== 'idle';
    return;
  }
  const recent = Date.now() - (V.heardAt || 0) < 5000;
  const line = talking ? (V.said || '') : (live || (recent ? V.heard : ''));
  const dock = $('siri-dock');
  const AG = R.lang === 'ar' ? { name: 'طَوْق · المساعد الذكي', idle: 'اضغط وتكلّم، أنا معك في كل الشاشات', listen: 'أسمعك…', think: 'أفكّر…', speak: 'طَوْق يتكلّم', off: 'المايك مقفل · اضغط للتشغيل', mic: 'تشغيل أو إيقاف المايك', open: 'افتح المحادثة' } : { name: 'Tawq · AI assistant', idle: 'Tap and talk, I am with you on every screen', listen: 'Listening…', think: 'Thinking…', speak: 'Tawq is speaking', off: 'Mic is off · tap to turn on', mic: 'Turn the mic on or off', open: 'Open the conversation' };
  const sub = line ? line : V.mode === 'thinking' ? AG.think : V.mode === 'speaking' ? AG.speak : V.listen ? AG.listen : V.err ? AG.off : AG.idle;
  const on = V.listen || V.mode !== 'idle';
  dock.innerHTML = `<div class="agbar ${on ? 'on' : ''} ${V.mode}" role="group" aria-label="${esc(AG.name)}"><button type="button" class="ag-main" id="ag-open" aria-label="${esc(AG.open)}"><span class="sorb ag-orb ${V.listen ? 'listening' : 'off'} ${V.mode}"><i></i></span><span class="ag-tx"><b>${esc(AG.name)}</b><small dir="auto">${esc(sub.length > 90 ? '…' + sub.slice(-90) : sub)}</small></span></button><button type="button" class="ag-mic ${V.listen ? 'live' : ''}" id="ag-mic" aria-label="${esc(AG.mic)}" aria-pressed="${V.listen ? 'true' : 'false'}">${svg(V.listen ? IC.mic || IC.micoff : IC.micoff, 20)}</button></div>`;
  requestAnimationFrame(placeAgent);
}
/* orb and edge glow follow the real voice level when ElevenLabs is connected */
(function levelLoop() {
  let last = 0;
  const step = (ts) => {
    if (ts - last > 50) {
      last = ts;
      let lvl = 0;
      if (V.conv && V.conv.getInputVolume) { try { lvl = Math.max(V.conv.getInputVolume() || 0, (V.conv.getOutputVolume && V.conv.getOutputVolume()) || 0); } catch (e) { lvl = 0; } }
      else if (V.live) lvl = 0.35 + 0.25 * Math.sin(ts / 140);
      else if (V.mode === 'speaking') lvl = 0.3 + 0.2 * Math.sin(ts / 180);
      V.lvl = (V.lvl || 0) * 0.6 + Math.min(1, lvl * 1.6) * 0.4;
      const ph = document.getElementById('phone'); if (ph) ph.style.setProperty('--lvl', V.lvl.toFixed(3));
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
})();
/* must run synchronously inside a click/key handler (platform rule for dictation) */
/* keeps the agent bar just above whatever sits at the bottom (tab bar or the main button) */
function placeAgent() {
  const ph = $('phone'), dk = $('siri-dock'); if (!ph || !dk) return;
  const pr = ph.getBoundingClientRect(); let lift = 14;
  document.querySelectorAll('#r-screen .tabbar, #r-screen .bottombar, #r-screen .sheet').forEach((el) => { const r = el.getBoundingClientRect(); if (r.height && pr.bottom - r.bottom < 40) lift = Math.max(lift, pr.bottom - r.top + 8); });
  const ml = document.querySelector('#r-screen .myloc'); dk.classList.toggle('compact', !!ml); if (ml) { const r = ml.getBoundingClientRect(); if (r.height) lift = pr.bottom - r.bottom; }
  dk.style.bottom = lift + 'px';
  const pad = lift + 78; document.querySelectorAll('#r-screen .r-scroll').forEach((sc) => { sc.style.paddingBottom = pad + 'px'; });
}
function armListen(force) {
  if (V.listen || V.mode === 'connecting' || $('app').hidden) return;
  if (V.off && !force) return;
  if (force) { V.off = false; store('tawq.micOff', false); }
  if (!IN_FRAME && window.ElevenLabsClient && V.backend !== 'claude') {
    if (V.conv && V.textOnly) { try { V.conv.endSession(); } catch (e) { /* ignore */ } V.conv = null; }   // switch a typed chat to voice
    startEleven(false).catch((e) => {
      console.warn('TAWQ voice start', e);
      V.conv = null; V.listen = false; V.backend = 'eleven';
      V.err = e && /NotAllowed|Permission|denied/i.test(String(e.name || e.message)) ? 'not_granted' : 'upstream_error';
      setMode('idle'); if (R.screen === 'voice') render();
    });
    return;
  }
  V.backend = 'claude';
  if (!R.dict) { V.err = 'no_dict'; paintVoice(); return; }
  const lang = !V.noLang && DLANG[R.lang];
  R.dict.start(lang ? { language: lang } : undefined).then(() => { V.listen = true; V.err = ''; paintVoice(); }).catch((e) => {
    const c = (e && e.code) || 'upstream_error';
    if (c === 'unavailable' && lang) V.noLang = true;
    if (c === 'stopped') return;
    V.listen = false; V.err = c; paintVoice();
    if (R.screen === 'voice' && c !== 'no_dict') vlog('sys', t(ERRK[c] || 'micFail'));
  });
}
async function muteListen() {
  V.off = true; store('tawq.micOff', true); clearTimeout(V.timer); V.buf = ''; V.live = '';
  if (V.conv) { try { await V.conv.endSession(); } catch (e) { /* ignore */ } V.conv = null; }
  if (R.dict && R.dict.active()) { try { await R.dict.stop(); } catch (e) { /* ignore */ } }
  V.listen = false; paintVoice(); if (R.screen === 'voice') render();
}
function flushSoon(ms) {
  clearTimeout(V.timer);
  V.timer = setTimeout(() => {
    if (V.mode === 'thinking' || V.mode === 'speaking') return; /* sent after the current answer */
    const txt = V.buf.trim(); V.buf = ''; V.live = '';
    if (txt.replace(/[\s.,،؟?!]/g, '').length < 2) { paintVoice(); return; }
    agentTurn(txt);
  }, ms);
}
let dictBase = '', dictTarget = null;
function wireDictation() {
  if (!R.dict) return;
  R.dict.onPartial(({ text }) => {
    if ($('app').hidden) return;
    if (V.route === 'field') { const el = $(dictTarget); if (el) el.value = dictBase + text; return; }
    if (V.mode === 'speaking' || Date.now() < V.quietUntil) return;
    V.live = text; if (text) flushSoon(1400); paintVoice();
  });
  R.dict.onFinal(({ text }) => {
    if ($('app').hidden) return;
    if (V.route === 'field') { dictBase = (dictBase + text).replace(/^\s+/, ''); const el = $(dictTarget); if (el) el.value = dictBase; if (dictTarget === 'f-text') R.f.text = dictBase.trim(); return; }
    if (V.mode === 'speaking' || Date.now() < V.quietUntil) { V.live = ''; return; } /* Tawq's own voice */
    V.buf = (V.buf + text); V.live = ''; flushSoon(1400); paintVoice();
  });
  R.dict.onState(({ state, reason }) => {
    const on = state === 'listening' || state === 'starting' || state === 'finishing';
    R.listening = on; const m = $('fmic'); if (m) m.classList.toggle('on', on && V.route === 'field');
    if (state === 'listening') { V.listen = true; V.err = ''; }
    if (state === 'idle') { V.listen = false; if (reason && reason !== 'stopped') V.err = reason; if (V.route === 'field') V.route = 'agent'; if (V.buf.trim()) flushSoon(10); }
    paintVoice(); if (R.screen === 'voice' && state === 'idle') render();
  });
}
/* the description mic: while on, speech goes into the text box instead of to Tawq */
function formMic() {
  if (!R.dict) return;
  if (V.route === 'field') { V.route = 'agent'; const m = $('fmic'); if (m) m.classList.remove('on'); syncDetails(); paintVoice(); return; }
  V.route = 'field'; dictTarget = 'f-text'; const el = $(dictTarget); dictBase = el && el.value ? el.value.trim() + ' ' : '';
  const m = $('fmic'); if (m) m.classList.add('on');
  if (!V.listen) armListen(true);
}
function orbClick() {
  if (V.mode === 'speaking') { try { R.tts && R.tts.stop(); } catch (e) { /* ignore */ } V.quietUntil = Date.now() + 500; setMode('idle'); return; }
  if (V.listen) { if (V.buf.trim() || V.live) { V.buf = (V.buf + ' ' + V.live); V.live = ''; flushSoon(10); } return; }
  armListen(true);
}
// stop listening when the reporter leaves the app for the rescue portal
setInterval(() => { if ($('app').hidden && V.listen && R.dict && V.backend === 'claude') { R.dict.stop().catch(() => {}); } }, 1000);

/* ---------- search on the where screen ---------- */
let sTimer = null;
async function doSearch(q) {
  const box = $('wres'); if (!box) return;
  if (!q || q.trim().length < 2) { box.innerHTML = ''; return; }
  const res = await T.searchPlaces(q); if (!$('wres')) return;
  R.sres = res;
  box.innerHTML = res.length ? res.map((p, i) => `<button type="button" data-place="${i}"><span dir="auto">${esc(p.alt && /[؀-ۿ]/.test(q) ? p.alt : p.name)}</span><small>${esc(p.kind)}</small></button>`).join('') : `<button type="button" disabled>${esc(t('noResults'))}</button>`;
}

/* ---------- events ---------- */
document.addEventListener('click', async (e) => {
  if (e.target.closest('#callgo')) { store('tawq.callAt', Date.now()); V.callMsg = t('callBack'); const m = $('callmsg'); if (m) m.textContent = V.callMsg; return; }
  if (!e.target.closest('#app')) return;
  { const id = (e.target.closest('button') || {}).id; if (!e.target.closest('#vtype') && !['vpmic', 'vend', 'orb', 'fmic', 'siri-orb', 'ag-mic', 'ag-open', 'vstart'].includes(id)) armListen(false); }
  const b = e.target.closest('button,[data-go]'); if (!b || b.disabled) return;
  if (b.dataset.start) { R.f = blankForm(); if (R.here) { R.f.lat = R.here.lat; R.f.lon = R.here.lon; R.f.locSource = 'gps'; R.f.radius = RADII.find((x) => x >= (R.here.acc || 0)) || 5000; } R.whereFrom = 'flow'; R.locMsg = R.here ? t('locOk') : ''; go('where'); return; }
  if (b.id === 'locallow') { getHere(true); return; }
  if (b.id === 'hereon') { R.locMsg = ''; go('locask'); return; }
  if (b.id === 'hererefresh') { getHere(false); return; }
  if (b.id === 'loclater') { store('tawq.locAsked', true); R.locMsg = ''; go('home'); return; }
  if (b.dataset.go) { syncDetails(); if (b.dataset.go === 'where' && R.screen === 'voice') R.whereFrom = 'voice'; if (b.dataset.go === 'mine' && R.screen !== 'mine') R.track = null; go(b.dataset.go); return; }
  if (b.dataset.qi != null) {
    const r = T.store.get(R.track); if (!r) return; const k = QI[+b.dataset.qi]; b.disabled = true;
    if (k !== 'loc') { await T.pushChat(r, 'reporter', qi(k)); T.toast(qi('sent')); return; }
    if (!navigator.geolocation) { b.disabled = false; T.toast(t('locBlocked')); return; }
    navigator.geolocation.getCurrentPosition(async (p) => {
      const la = +p.coords.latitude.toFixed(5), lo = +p.coords.longitude.toFixed(5);
      await T.store.patch(r.id, { observer: { lat: la, lon: lo, t: Date.now(), acc: Math.round(p.coords.accuracy) } });
      await T.pushChat(T.store.get(r.id), 'reporter', `${qi('locMsg')}: ${la}, ${lo}`); T.toast(qi('sent'));
    }, () => { b.disabled = false; T.toast(t('locDenied')); }, { enableHighAccuracy: true, timeout: 12000 });
    return;
  }
  if (b.dataset.track) { R.track = b.dataset.track; go('mine'); return; }
  if (b.dataset.untrack) { R.track = null; render(); return; }
  if (b.id === 'orb') { orbClick(); return; }
  if (b.id === 'themebtn') { toggleTheme(); return; }
  if (b.dataset.lang2) { setLang(b.dataset.lang2); return; }
  if (b.dataset.ph != null) { PH.open(b.dataset.ph || null); return; }
  if (b.dataset.phsave) { PH.saveTyped(b.dataset.phsave); return; }
  if (b.id === 'ph-save') { PH.saveTyped(); return; }
  if (b.id === 'ph-later') { PH.close(); return; }
  if (b.id === 'ag-open') { go('voice'); return; }
  if (b.id === 'vstart') { armListen(true); return; }
  if (b.id === 'ag-mic') { if (V.listen) muteListen(); else armListen(true); return; }
  if (b.id === 'siri-orb') { if (V.listen || V.mode !== 'idle') go('voice'); else armListen(true); return; }
  if (b.id === 'callfill') { fillFromCall(); return; }
  if (b.id === 'vend' || b.id === 'vpmic') { if (V.listen) muteListen(); else armListen(true); return; }
  if (b.id === 'vpin') { R.whereFrom = 'voice'; go('where'); return; }
  if (b.id === 'vreview') { R.whereFrom = 'flow'; go('review'); return; }
  if (b.id === 'fmic') { formMic(); return; }
  if (b.id === 'myloc') {
    const h = $('whint'); if (h) h.textContent = t('locating');
    try { const p = await T.locate(); R.here = { lat: +p.lat.toFixed(5), lon: +p.lon.toFixed(5), acc: Math.round(p.acc || 0), t: Date.now() }; store('tawq.here', R.here); store('tawq.locAsked', true); R.f.radius = Math.max(100, Math.min(5000, Math.round((p.acc || 300) / 100) * 100)); R.f.locSource = 'gps'; R.locMsg = t('locOk'); R.wmap.flyTo({ center: [p.lon, p.lat], zoom: 14, duration: 1200 }); if (h) h.textContent = t('locOk') + ' · ±' + Math.round(p.acc || 0) + ' m'; }
    catch (err) { R.locMsg = err.code === 'denied' ? t('locDenied') : t('locBlocked'); if (h) h.textContent = R.locMsg; }
    return;
  }
  if (b.dataset.rad) { R.f.radius = +b.dataset.rad; $('wrad').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); R.wmap && R.wmap.fire('move'); return; }
  if (b.dataset.place != null && R.sres) { const p = R.sres[+b.dataset.place]; $('wres').innerHTML = ''; $('wq').value = p.alt && /[؀-ۿ]/.test($('wq').value) ? p.alt : p.name; R.f.locText = p.name; R.f.locSource = 'pin'; $('wq').blur(); R.wmap.flyTo({ center: [p.lo, p.la], zoom: p.kind === 'town' ? 12 : 13.5, duration: 900 }); return; }
  if (b.id === 'wok') { if (!R.f.locSource) R.f.locSource = 'pin'; if (R.whereFrom === 'voice') { go('voice'); return; } go(R.f.event ? (R.f.minutes != null || R.f.flTouched ? 'review' : 'details') : 'what'); return; }
  if (b.dataset.ev) { R.f.event = b.dataset.ev; go('details'); return; }
  if (b.dataset.min != null) { syncDetails(); R.f.minutes = +b.dataset.min; render(); return; }
  if (b.dataset.ppl) { syncDetails(); R.f.people = T.clamp(R.f.people + +b.dataset.ppl, 1, 30); render(); return; }
  if (b.dataset.fl) { syncDetails(); R.f.flotation = { yes: true, no: false, unk: null }[b.dataset.fl]; R.f.flTouched = true; render(); return; }
  if (b.id === 'toreview') { syncDetails(); go('review'); return; }
  if (b.id === 'submit') { submitFlow(); }
});
function syncDetails() { if ($('f-text')) { R.f.text = $('f-text').value; } }
document.addEventListener('keydown', (e) => { if (e.target.closest && e.target.closest('#app') && e.target.id !== 'vin') armListen(false); }, true);
document.addEventListener('change', (e) => { if (e.target.id === 'langsel') setLang(e.target.value); });
document.addEventListener('input', (e) => { const i = e.target; if (!i.classList || !i.classList.contains('ph-input')) return; i.dataset.dirty = '1'; if (i.dataset.phrid === '') R.f.contact = PH.norm(i.value); const h = $(i.id + '-hint'); if (h && h.classList.contains('bad')) { h.textContent = ''; h.classList.remove('bad'); } const er = $('ph-err'); if (er) er.hidden = true; });
document.addEventListener('keydown', (e) => { const i = e.target; if (e.key !== 'Enter' || !i.classList || !i.classList.contains('ph-input')) return; e.preventDefault(); PH.saveTyped(i.id === 'ph-in-sheet' ? null : i.id); });
document.addEventListener('click', (e) => { if (e.target && e.target.id === 'ph-scrim') PH.close(); });
document.addEventListener('focusout', (e) => { const i = e.target; if (!i.classList || !i.classList.contains('ph-input')) return; const n = PH.norm(i.value); if (PH.valid(n)) i.value = PH.fmt(n); });
document.addEventListener('input', (e) => { if (e.target.id === 'wq') { clearTimeout(sTimer); sTimer = setTimeout(() => doSearch(e.target.value), 160); } });
document.addEventListener('keydown', (e) => { if (e.target.id === 'wq' && e.key === 'Enter') { e.preventDefault(); const first = document.querySelector('#wres [data-place]'); if (first) first.click(); } });
document.addEventListener('submit', async (e) => {
  if (e.target.id === 'vtype') { e.preventDefault(); const v = $('vin').value.trim(); if (!v) return; $('vin').value = ''; if (V.conv && V.conv.sendUserMessage) { V.conv.sendUserMessage(v); vlog('user', v); } else if (!IN_FRAME && window.ElevenLabsClient) { vlog('user', v); startEleven(true).then(() => { V.conv.sendUserMessage(v); }).catch((err) => { console.warn('TAWQ chat', err); V.err = 'upstream_error'; setMode('idle'); vlog('sys', t('chatFail')); if (R.screen === 'voice') render(); }); } else { V.backend = V.backend || 'claude'; agentTurn(v); } }
  if (e.target.id === 'tchatf') { e.preventDefault(); const v = $('tchatin').value.trim(); const r = T.store.get(R.track); if (!v || !r) return; $('tchatin').value = ''; await T.pushChat(r, 'reporter', v); }
});

window.addEventListener('DOMContentLoaded', () => {
  T.loadPlaces();
  T.useCap('dictation').then((d) => { R.dict = d; wireDictation(); if (d && ['details', 'voice'].includes(R.screen)) render(); });
  T.useCap('tts').then((x) => { R.tts = x; });
  let lastSig = '';
  T.store.on(() => NOTI.check());
  T.store.on(() => {
    if ($('app').hidden || R.screen !== 'mine' || !R.track) return;
    const r = T.store.get(R.track); const sig = r ? JSON.stringify([r.status, (r.chat || []).length, (r.updates || []).length, !!r.sim, r.sim && r.sim.anchorReal]) : '';
    if (sig === lastSig) return; lastSig = sig;
    if (document.activeElement && document.activeElement.id === 'tchatin') { const el = $('tchat'); if (el && r) { el.innerHTML = (r.chat || []).map((m) => `<div class="cm ${m.by}" dir="auto">${esc(m.text)}<time>${T.fmtTime(m.t)}</time></div>`).join(''); el.scrollTop = el.scrollHeight; } return; }
    render();
  });
  setInterval(() => { if ($('app').hidden || R.screen !== 'mine' || !R.track) return; const r = T.store.get(R.track); const tq = document.querySelector('.tq-card'); if (r && M && tq && tq.dataset.key !== M.poseFor(r)) { const d = document.createElement('div'); d.innerHTML = M.card(r, R.lang); tq.replaceWith(d.firstElementChild); } const old = document.querySelector('.livecard'); if (!r || !r.sim || !old) return; const tmp = document.createElement('div'); tmp.innerHTML = liveCard(r); if (tmp.firstElementChild) old.replaceWith(tmp.firstElementChild); }, 3000);
});
/* ---- phone number: iOS-style keypad, shown in the app, sent to the rescue team ---- */
const PH = (() => {
  const L = {
    ar: { t: 'رقم جوالك', s: 'عشان فريق الإنقاذ يقدر يتصل فيك', add: 'أضف رقم جوالك', addS: 'اضغط واطلب رقمك', save: 'حفظ الرقم', save2: 'حفظ', later: 'ليس الآن', change: 'تغيير', bad: 'اكتب رقم جوال صحيح', ok: 'تم حفظ رقمك وإرساله للفريق', agent: 'طَوْق يسأل عن رقمك — قوله أو اكتبه هنا', del: 'حذف' },
    en: { t: 'Your mobile number', s: 'So the rescue team can call you back', add: 'Add your mobile number', addS: 'Tap to dial your number', save: 'Save number', save2: 'Save', later: 'Not now', change: 'Change', bad: 'Enter a valid mobile number', ok: 'Number saved and sent to the team', agent: 'Tawq is asking for your number — say it or type it here', del: 'Delete' },
  };
  const l = () => L[R.lang] || L.en;
  const AR = '٠١٢٣٤٥٦٧٨٩', FA = '۰۱۲۳۴۵۶۷۸۹';
  const norm = (v) => { let x = String(v || '').replace(/[٠-٩]/g, (d) => AR.indexOf(d)).replace(/[۰-۹]/g, (d) => FA.indexOf(d)).replace(/[^\d+]/g, ''); if (x.startsWith('00')) x = '+' + x.slice(2); return x.replace(/(?!^)\+/g, '').slice(0, 16); };
  const valid = (n) => /^(\+9665\d{8}|05\d{8}|5\d{8}|\+\d{9,15})$/.test(n);
  const fmt = (n) => { n = norm(n); let m; if ((m = n.match(/^\+966(5\d)(\d{3})(\d{0,4})$/))) return `+966 ${m[1]} ${m[2]} ${m[3]}`.trim(); if ((m = n.match(/^(05\d)(\d{0,3})(\d{0,4})$/))) return [m[1], m[2], m[3]].filter(Boolean).join(' '); return n; };
  const saved = () => { try { return localStorage.getItem('tawq.phone') || ''; } catch (e) { return ''; } };
  const telBtn = (n) => `<a class="ph-call" href="tel:${esc(norm(n))}" aria-label="Call">${svg(IC.phone, 16)}</a>`;
  const PHI = '<path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4l2.7.7a2 2 0 0 1 1.7 2z"/>';
  function cell(n, rid) {
    const has = !!norm(n), id = 'ph-in-' + (rid || 'f');
    return `<div class="sec-h">${esc(l().t)}</div><div class="group ph-group"><div class="cell static ph-field"><span class="ci" style="background:${has ? '#34C759' : '#1d4ed8'}">${svg(PHI, 18)}</span><input class="ph-input" id="${id}" data-phrid="${esc(rid || '')}" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" placeholder="05X XXX XXXX" value="${esc(has ? fmt(n) : '')}" aria-label="${esc(l().t)}"><button type="button" class="linkb" data-phsave="${id}">${esc(l().save2)}</button></div></div><p class="ph-hint" id="${id}-hint">${esc(has ? '' : l().s)}</p>`;
  }
  function homeCell() {
    const n = saved();
    return `<button type="button" class="cell ph-cell ${n ? 'has' : 'ph-none'}" data-ph=""><span class="ci" style="background:${n ? '#34C759' : '#8E8E93'}">${svg(PHI, 18)}</span><span class="ct"><b>${esc(l().t)}</b><small dir="ltr" class="${n ? 'mono' : ''}">${n ? esc(fmt(n)) : esc(l().add)}</small></span><span class="cchev">${svg(IC.chev, 16)}</span></button>`;
  }
  function sheet() {
    const v = R.phoneTyped ?? '';
    return `<div class="ph-scrim" id="ph-scrim"></div><div class="ph-sheet" role="dialog" aria-modal="true" aria-label="${esc(l().t)}"><span class="grabber" aria-hidden="true"></span>
      <h2>${esc(l().t)}</h2><p class="ph-sub">${esc(R.phoneByAgent ? l().agent : l().s)}</p>
      <div class="group ph-group"><div class="cell static ph-field"><span class="ci" style="background:#34C759">${svg(PHI, 18)}</span><input class="ph-input" id="ph-in-sheet" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" placeholder="05X XXX XXXX" value="${esc(v ? fmt(v) : '')}" aria-label="${esc(l().t)}"></div></div>
      <p class="ph-err" id="ph-err" ${R.phoneErr ? '' : 'hidden'}>${esc(l().bad)}</p>
      <button type="button" class="pbtn" id="ph-save">${esc(l().save)}</button>
      <button type="button" class="ios-text" id="ph-later">${esc(l().later)}</button></div>`;
  }
  function open(rid, byAgent) {
    if (rid) R.phoneFor = rid;
    const cur = rid ? (T.store.get(rid) || {}).contact : (R.f.contact || saved());
    R.phoneTyped = norm(cur || ''); R.phoneErr = false; R.phoneByAgent = !!byAgent; R.phoneAsk = true; render(); if (!byAgent) setTimeout(() => { const i = $('ph-in-sheet'); if (i) i.focus(); }, 350);
  }
  function close() { R.phoneAsk = false; R.phoneTyped = null; R.phoneByAgent = false; render(); }
  async function save(n, rid, by) {
    n = norm(n); R.f.contact = n; try { localStorage.setItem('tawq.phone', n); } catch (e) {}
    const target = rid || R.phoneFor;
    const r = target && T.store.get(target);
    if (r && r.contact !== n) { try { await T.store.patch(r.id, { contact: n }); await T.pushUpdate(T.store.get(r.id), { by: 'reporter', s: r.status, note: 'Reporter phone: ' + n }); } catch (e) {} }
    R.phoneAsk = false; R.phoneTyped = null; R.phoneByAgent = false; render();
    T.toast(l().ok);
  }
  function saveTyped(inputId) {
    const el = $(inputId || 'ph-in-sheet'); const n = norm(el ? el.value : '');
    const rid = el && el.dataset.phrid != null && inputId ? (el.dataset.phrid || null) : R.phoneFor;
    if (!valid(n)) { if (inputId) { const h = $(inputId + '-hint'); if (h) { h.textContent = l().bad; h.classList.add('bad'); } el.focus(); } else { R.phoneErr = true; const er = $('ph-err'); if (er) er.hidden = false; } return; }
    save(n, rid, 'typed');
    if (V.listen || V.mode !== 'idle') { try { tellAgent(); } catch (e) {} }
  }
  return { cell, homeCell, sheet, open, close, save, saveTyped, norm, valid, fmt, saved };
})();

/* ---- report notifications: every status change / team message on MY reports ---- */
const NOTI = (() => {
  const L = {
    ar: { title: 'تحديث على بلاغك', team: 'رسالة من فريق الإنقاذ', now: 'الآن', st: 'الحالة' },
    en: { title: 'Update on your report', team: 'Message from the rescue team', now: 'now', st: 'Status' },
  };
  const l = () => L[R.lang] || L.en;
  const seen = (() => { try { return JSON.parse(localStorage.getItem('tawq.noti') || '{}'); } catch (e) { return {}; } })();
  const save = () => { try { localStorage.setItem('tawq.noti', JSON.stringify(seen)); } catch (e) {} };
  const sw = ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) ? navigator.serviceWorker.register('sw.js').catch(() => null) : Promise.resolve(null);
  function ask() { try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {} }
  async function system(title, body, id) {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      const reg = await sw;
      const opt = { body, tag: 'tawq-' + id, renotify: true, icon: 'assets/tawq-logo-192.png', badge: 'assets/tawq-logo-96.png', data: { id }, dir: R.lang === 'ar' ? 'rtl' : 'ltr', lang: R.lang };
      if (reg && reg.showNotification) reg.showNotification(title, opt); else { const n = new Notification(title, opt); n.onclick = () => { window.focus(); open(id); n.close(); }; }
    } catch (e) {}
  }
  function open(id) { R.track = id; if (location.hash !== '#app') location.hash = '#app'; go('mine'); }
  function banner(title, body, id) {
    const ph = document.getElementById('phone'); if (!ph) return;
    let b = document.getElementById('ios-noti');
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'ios-noti'; b.className = 'ios-noti'; ph.appendChild(b); }
    b.innerHTML = `<img src="assets/tawq-logo-64.png" alt=""><span class="nb"><span class="nh"><b>طَوْق TAWQ</b><time>${esc(l().now)}</time></span><strong dir="auto">${esc(title)}</strong><span class="nt" dir="auto">${esc(body)}</span></span>`;
    b.onclick = () => { b.classList.remove('show'); open(id); };
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('show'), 6000);
    try { navigator.vibrate && navigator.vibrate([120, 60, 120]); } catch (e) {}
  }
  function check() {
    let dirty = false;
    (R.mine || []).forEach((id) => {
      const r = T.store.get(id); if (!r) return;
      const team = (r.chat || []).filter((m) => m.by === 'team');
      const cur = { s: r.status, c: team.length };
      const old = seen[id];
      seen[id] = cur; if (!old || old.s !== cur.s || old.c !== cur.c) dirty = true;
      if (!old) return; // first time we see this report: no alert
      const notes = [];
      if (old.s !== cur.s) notes.push([l().title, `${id} · ${t('st_' + cur.s)}`]);
      if (cur.c > old.c) notes.push([l().team, String(team[team.length - 1].text || '').slice(0, 140)]);
      notes.forEach(([a, b]) => { banner(a, b, id); if (document.hidden || $('app').hidden) system(a, b, id); });
    });
    if (dirty) { save(); if (!$('app').hidden && R.screen === 'home') render(); }
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener && navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.open) open(e.data.open); });
  return { ask, check };
})();
}
