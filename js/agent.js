/* TAWQ ops assistant: reads the whole dashboard (reports, statuses, drone missions) for the rescuers,
   posts updates by itself when something changes, reads them aloud, and answers questions.
   Answers come from Claude through the server (/api/agent, needs ANTHROPIC_API_KEY), or from Claude inside the
   Claude app (window.claude 'sample'), or from built-in rules when neither is available. */
{
const T = window.TAWQ, $ = (id) => document.getElementById(id), esc = T.esc;
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
const A = { list: [], open: false, unread: 0, voice: store('tawq.agent.voice') === '1', log: [], prev: null, simSeen: {}, busy: false, rec: null };
const isAr = () => ((window.TAWQ_PORTAL_UI && window.TAWQ_PORTAL_UI.lang) || document.documentElement.lang || 'en').startsWith('ar');
const L = (en, ar) => (isAr() ? ar : en);
const EV = (r) => (T.EVENTS[r.event] || T.EVENTS.other);
const evName = (r) => (isAr() ? EV(r).ar : EV(r).label);
const ST_AR = { new: 'جديد', confirmed: 'مؤكد', dispatched: 'تم الإرسال', searching: 'جارٍ البحث', found: 'تم العثور', closed: 'مغلق' };
const MODE = { search: ['searching its lane', 'يمسح مساره'], transit: ['flying to the search area', 'في الطريق لمنطقة البحث'], rtb: ['returning to base', 'عائد للقاعدة'], landed: ['landed', 'هبط'] };
const stName = (s) => (isAr() ? ST_AR[s] || s : s);
const mins = (ms) => Math.max(0, Math.round((Date.now() - ms) / 60000));

/* ---------- read the dashboard ---------- */
function mission(r) {
  if (!r.sim) return null;
  let m; try { m = T.simModel(r.sim); } catch (e) { return null; }
  const t = T.simClock(r.sim), p = m.p, A2 = 4 * p.R * p.R;
  const drones = m.drones.map((d) => {
    const ps = m.posAt(d, t), [la, lo] = m.toLL(ps.xy), home = d.seg[0].a, pb = m.posAt(d, Math.max(0, t - 3));
    const dx = ps.xy[0] - pb.xy[0], dy = ps.xy[1] - pb.xy[1], mv = Math.hypot(dx, dy), dt = Math.min(3, t) || 1;
    const CP = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], hdg = mv > 0.5 ? Math.round((Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360) : null;
    return { id: d.id, mode: ps.mode, heading: hdg == null ? 'hovering/landed' : hdg + '° ' + CP[Math.round(hdg / 45) % 8], speedKmh: Math.round(mv / dt * 3.6), altM: ps.mode === 'landed' ? 0 : p.alt, lat: +la.toFixed(5), lon: +lo.toFixed(5), km: +(Math.hypot(ps.xy[0] - home[0], ps.xy[1] - home[1]) / 1000).toFixed(2),
      battery: Math.round(Math.max(5, 100 - (Math.min(t, d.full) / (p.endurance * 60)) * 82)), homeIn: Math.max(0, Math.round(d.full - t)) };
  });
  const cov = Math.min(1, m.drones.reduce((a, d) => a + d.seg.reduce((b, s) => b + (s.mode === 'search' ? Math.max(0, Math.min(t, s.t1) - s.t0) * p.v : 0), 0), 0) * p.fw / A2);
  const hit = m.firstHit && t >= m.firstHit.t ? m.firstHit : null;
  let hitLL = null; if (hit) { const ob = m.objs.find((o) => o.id === hit.obj); if (ob) hitLL = m.toLL(m.objAt(ob, t)).map((x) => +x.toFixed(5)); }
  const alerts = m.events.filter((e) => e.t <= t);
  const c = { ...T.defaultConditions(r.lat ?? 21.5, r.lon ?? 39), ...(r.cond || {}) };
  const wx = { windKt: c.windKt, windFrom: c.windFrom + '°', currentKn: c.curKn, currentTo: c.curTo + '°', waterC: c.waterC, visibilityKm: c.visKm };
  return { weather: wx, t: Math.round(t), end: Math.round(m.end), paused: !!r.sim.paused, speed: r.sim.speed, base: p.baseName, alt: p.alt, areaKm: +(2 * p.R / 1000).toFixed(1),
    coverage: Math.round(cov * 100), POD: p.POD, drones, hit: hit ? { drone: hit.drone, t: Math.round(hit.t), conf: hit.conf, at: hitLL } : null,
    alerts: alerts.length, falseAlerts: alerts.filter((e) => e.fp).length, done: t >= m.end };
}
function caseInfo(r) {
  const last = (r.updates || []).slice(-1)[0];
  return { id: r.id, status: r.status, priority: r.level, score: r.score, event: EV(r).label, people: r.people, vulnerable: !!r.vulnerable,
    lifejacket: r.flotation, lastSeenMin: mins(r.lastSeenAt || r.createdAt), reportedMin: mins(r.createdAt), place: r.locText || '', lat: r.lat, lon: r.lon,
    locSource: r.locSource, description: r.description || r.summary || '', channel: r.channel, contact: r.contact ? 'yes' : 'no',
    lastUpdate: last ? `${last.s} · ${last.note || ''} · ${mins(last.t)} min ago` : '', mission: mission(r) };
}
function snapshot() {
  const list = A.list, act = list.filter(T.ACTIVE).sort((a, b) => b.score - a.score), done = list.filter((r) => !T.ACTIVE(r)).sort((a, b) => b.createdAt - a.createdAt).slice(0, 6);
  const counts = {}; T.STATUSES.forEach((s) => (counts[s] = list.filter((r) => r.status === s).length));
  return JSON.stringify({ now: new Date().toISOString(), portalPage: location.hash || '#ops', counts, active: act.slice(0, 20).map(caseInfo), recentClosed: done.map(caseInfo) });
}

/* ---------- built-in answers (no AI key) ---------- */
function brief() {
  const act = A.list.filter(T.ACTIVE).sort((a, b) => b.score - a.score);
  if (!act.length) return L('No active reports right now. All cases are found or closed.', 'لا توجد بلاغات نشطة الآن. كل الحالات تم العثور عليها أو أُغلقت.');
  const crit = act.filter((r) => r.level === 'critical').length, flying = act.filter((r) => r.sim && mission(r) && !mission(r).done).length;
  let s = L(`${act.length} active report${act.length > 1 ? 's' : ''}` + (crit ? `, ${crit} critical` : '') + (flying ? `, ${flying} with drones flying` : '') + '. ',
    `${act.length} بلاغ نشط` + (crit ? `، منها ${crit} حرجة` : '') + (flying ? `، و${flying} فيها درونات تطير` : '') + '. ');
  act.slice(0, 3).forEach((r) => { s += caseLine(r) + ' '; });
  return s.trim();
}
function caseLine(r) {
  const m = mission(r), ls = mins(r.lastSeenAt || r.createdAt);
  let s = L(`${r.id}: ${evName(r)}, ${r.people} ${r.people > 1 ? 'people' : 'person'}${r.vulnerable ? ' (vulnerable)' : ''}${r.flotation === false ? ', no life jacket' : ''}, at ${r.locText || 'unknown place'}, last seen ${ls} min ago, status ${r.status}, priority ${r.level}.`,
    `${r.id}: ${evName(r)}، ${r.people} ${r.people > 1 ? 'أشخاص' : 'شخص'}${r.vulnerable ? ' (فئة ضعيفة)' : ''}${r.flotation === false ? '، بدون سترة نجاة' : ''}، في ${r.locText || 'موقع غير معروف'}، آخر مشاهدة قبل ${ls} دقيقة، الحالة ${stName(r.status)}، الأولوية ${r.level}.`);
  if (m) s += ' ' + (m.hit ? L(`Person detected by ${m.hit.drone} at T+${T.fmtDur(m.hit.t)} (confidence ${m.hit.conf}) near ${m.hit.at}.`, `تم رصد الشخص بواسطة ${m.hit.drone} عند T+${T.fmtDur(m.hit.t)} (ثقة ${m.hit.conf}) قرب ${m.hit.at}.`)
    : m.done ? L(`Drone search finished with ${m.coverage}% of the area covered and no detection.`, `انتهى بحث الدرونات بتغطية ${m.coverage}% دون رصد.`)
    : L(`${m.drones.length} drones from ${m.base}, ${m.coverage}% of the area searched.`, `${m.drones.length} درونات من ${m.base}، تم مسح ${m.coverage}% من المنطقة.`));
  return s;
}
function dronesText() {
  const fl = A.list.filter((r) => r.sim && T.ACTIVE(r)); if (!fl.length) return L('No drones are flying. Launch a drone search from a case on the Dashboard.', 'لا توجد درونات تطير. أطلق بحث الدرونات من بلاغ في لوحة القيادة.');
  return fl.map((r) => { const m = mission(r); if (!m) return '';
    return `${r.id}: ` + m.drones.map((d) => L(`${d.id} is ${MODE[d.mode][0]}, battery ${d.battery}%, ${d.km} km from ${m.base}`, `${d.id} ${MODE[d.mode][1]}، البطارية ${d.battery}%، على بعد ${d.km} كم من ${m.base}`)).join('; ') + '.'; }).join(' ');
}
function localAnswer(q) {
  const t = q.toLowerCase(), id = (q.match(/TQ-\d{4}-\d{4}/i) || [])[0], has = (...w) => w.some((x) => t.includes(x));
  if (id) { const r = A.list.find((x) => x.id.toLowerCase() === id.toLowerCase()); return r ? caseLine(r) + (r.description ? ' ' + r.description : '') : L(`I can't find ${id} on the dashboard.`, `لا أجد ${id} في لوحة القيادة.`); }
  if (has('drone', 'درون', 'طائر', 'battery', 'بطار')) return dronesText();
  if (has('found', 'detect', 'عثر', 'رصد', 'وجد')) { const hits = A.list.map((r) => [r, mission(r)]).filter(([, m]) => m && m.hit);
    return hits.length ? hits.map(([r]) => caseLine(r)).join(' ') : L('No person has been detected by the drones yet.', 'لم يتم رصد أي شخص بالدرونات حتى الآن.'); }
  if (has('critical', 'priority', 'urgent', 'حرج', 'أولوي', 'عاجل', 'إلحاح', 'الحاح')) { const c = A.list.filter(T.ACTIVE).sort((a, b) => b.score - a.score).slice(0, 3); return c.length ? c.map(caseLine).join(' ') : brief(); }
  if (has('new', 'جديد')) { const n = A.list.filter((r) => r.status === 'new'); return n.length ? n.map(caseLine).join(' ') : L('No new unconfirmed reports.', 'لا توجد بلاغات جديدة غير مؤكدة.'); }
  return brief() + ' ' + L('(Built-in answers only. Add an ANTHROPIC_API_KEY on the server for full questions.)', '(إجابات مدمجة فقط. أضف ANTHROPIC_API_KEY في الخادم للأسئلة الكاملة.)');
}

/* ---------- ask ---------- */
async function ask(q, voiced) {
  q = q.trim(); if (!q || A.busy) return;
  if (V.conv) { push('user', q); try { V.conv.sendUserMessage(q); } catch (e) { /* fall through */ } return; }
  if (!voiced) push('user', q); A.busy = true; setBusy(true);
  const history = A.log.filter((m) => m.role === 'user' || m.role === 'assistant').slice(-7, -1).map((m) => ({ role: m.role, text: m.text }));
  let ans = null, how = '';
  try {
    const r = await fetch('api/agent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: q, snapshot: snapshot(), history, lang: isAr() ? 'ar' : 'en' }) });
    if (r.ok) { ans = (await r.json()).answer; how = 'claude'; }
    else if (r.status === 429) { ans = (await r.json()).error; how = 'limit'; }
  } catch (e) { /* no server */ }
  if (!ans) {
    const sample = await T.useCap('sample');
    if (sample) { try { ans = await sample.text('You are Tawq Ops, assistant for maritime search-and-rescue rescuers in Saudi Arabia. Use only this live dashboard snapshot, be brief, give case IDs and numbers, never invent, reply in the language of the question.\nSNAPSHOT:\n' + snapshot() + '\nQUESTION: ' + q, { modelTier: 'quick' }); how = 'claude'; } catch (e) { ans = null; } }
  }
  if (!ans) { ans = localAnswer(q); how = 'rules'; }
  A.busy = false; setBusy(false);
  push('assistant', ans, how); if (V.free) dockLine(ans, 'agent');
  speak(ans);
}

/* ---------- updates it posts by itself ---------- */
function watch(list) {
  A.list = list;
  const cur = {}; list.forEach((r) => { cur[r.id] = { s: r.status, sim: r.sim ? r.sim.seed : null }; });
  if (A.prev) {
    list.forEach((r) => {
      const p = A.prev[r.id];
      if (!p) update(L(`New report ${r.id}: ${evName(r)} at ${r.locText || 'unknown place'}, ${r.people} ${r.people > 1 ? 'people' : 'person'}, priority ${r.level}.`, `بلاغ جديد ${r.id}: ${evName(r)} في ${r.locText || 'موقع غير معروف'}، ${r.people} ${r.people > 1 ? 'أشخاص' : 'شخص'}، الأولوية ${r.level}.`), r.level === 'critical');
      else if (p.s !== r.status) update(L(`${r.id} is now ${r.status}.`, `${r.id} أصبحت حالته: ${stName(r.status)}.`));
      if (p && !p.sim && r.sim) { const m = mission(r); update(L(`Drones launched for ${r.id}: ${m ? m.drones.map((d) => d.id).join(', ') + ' from ' + m.base : ''}.`, `تم إطلاق الدرونات لـ ${r.id}: ${m ? m.drones.map((d) => d.id).join('، ') + ' من ' + m.base : ''}.`)); }
    });
  }
  A.prev = cur;
}
function tickMissions() {
  A.list.filter((r) => r.sim && T.ACTIVE(r)).forEach((r) => {
    const m = mission(r); if (!m) return;
    const k = r.id + ':' + r.sim.seed, seen = A.simSeen[k] || (A.simSeen[k] = { modes: {}, hit: !!m.hit, done: m.done, low: {} });
    m.drones.forEach((d) => {
      const before = seen.modes[d.id];
      if (before && before !== d.mode) {
        if (d.mode === 'search') update(L(`${d.id} reached the search area for ${r.id} and started scanning.`, `${d.id} وصل منطقة البحث لـ ${r.id} وبدأ المسح.`), false, true);
        if (d.mode === 'rtb') update(L(`${d.id} is returning to ${m.base} (battery ${d.battery}%).`, `${d.id} عائد إلى ${m.base} (البطارية ${d.battery}%).`));
        if (d.mode === 'landed') update(L(`${d.id} landed at ${m.base}.`, `${d.id} هبط في ${m.base}.`));
      }
      seen.modes[d.id] = d.mode;
      if (d.battery <= 25 && !seen.low[d.id] && d.mode !== 'landed') { seen.low[d.id] = 1; update(L(`${d.id} battery is low (${d.battery}%).`, `بطارية ${d.id} منخفضة (${d.battery}%).`)); }
    });
    if (m.hit && !seen.hit) { seen.hit = true; update(L(`Person detected for ${r.id} by ${m.hit.drone}, confidence ${m.hit.conf}, at ${m.hit.at}. Confirm with the crew.`, `تم رصد شخص في ${r.id} بواسطة ${m.hit.drone}، الثقة ${m.hit.conf}، عند ${m.hit.at}. يرجى التأكيد مع الفريق.`), true); }
    if (m.done && !seen.done) { seen.done = true; update(L(`Drone search for ${r.id} is complete: ${m.coverage}% of the area covered${m.hit ? '' : ', no detection'}.`, `اكتمل بحث الدرونات لـ ${r.id}: تغطية ${m.coverage}%${m.hit ? '' : '، دون رصد'}.`)); }
  });
}
function update(text, urgent) { push('update', text, urgent ? 'urgent' : ''); if (!toVoice(text, true, urgent)) speak(text); if (!A.open) { A.unread++; badge(); } }

/* ---------- voice ---------- */
function speak(text) {
  if (V.free) { fsay(text); return; }
  if (!A.voice || !window.speechSynthesis || V.on) return;   // the ElevenLabs agent is the only voice while it is on
  const u = new SpeechSynthesisUtterance(text.replace(/TQ-(\d{4})-(\d{4})/g, 'case $2'));
  const ar = /[؀-ۿ]/.test(text); u.lang = ar ? 'ar-SA' : 'en-US'; u.rate = 1.02;
  const v = speechSynthesis.getVoices().find((x) => x.lang && x.lang.toLowerCase().startsWith(ar ? 'ar' : 'en')); if (v) u.voice = v;
  speechSynthesis.speak(u);
}
function listen() {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) { T.toast(L('Voice input needs Chrome or Edge', 'الإدخال الصوتي يحتاج كروم أو إيدج')); return; }
  if (A.rec) { A.rec.stop(); return; }
  const rec = A.rec = new R(); rec.lang = isAr() ? 'ar-SA' : 'en-US'; rec.interimResults = true;
  $('ag-mic').setAttribute('aria-pressed', 'true');
  rec.onresult = (e) => { const txt = Array.from(e.results).map((x) => x[0].transcript).join(' '); $('ag-in').value = txt; if (e.results[e.results.length - 1].isFinal) { rec.stop(); ask(txt); $('ag-in').value = ''; } };
  rec.onend = () => { A.rec = null; $('ag-mic').setAttribute('aria-pressed', 'false'); };
  rec.onerror = () => { T.toast(L('Microphone not available', 'الميكروفون غير متاح')); };
  rec.start();
}


/* ---------- hands-free voice (ElevenLabs "Tawq Ops" agent) ----------
   The microphone stays open on every portal page. The agent reads the dashboard through client tools,
   moves the portal (pages, cases, 3D cameras, mission controls), and announces live updates sent to it. */
const OPS_AGENT = 'agent_5501m96cq2tsf4vb6afd4hn7kzcp';
const findCase = (q) => { q = String(q || '').trim().toUpperCase(); if (!q) return null;
  return A.list.find((r) => r.id.toUpperCase() === q) || A.list.find((r) => r.id.endsWith(q.replace(/\D/g, '').slice(-4))) || null; };
const runningFor = (id) => (id ? findCase(id) : null) || A.list.find((r) => r.id === (T.portal && T.portal.sel) && r.sim) || A.list.find((r) => r.sim && T.ACTIVE(r));
const TOOLS = {
  get_dashboard: () => JSON.parse(snapshot()),
  get_case: ({ case_id }) => { const r = findCase(case_id); return r ? caseInfo(r) : { error: 'No case ' + case_id + ' on the dashboard' }; },
  get_drones: ({ case_id }) => { const list = case_id ? [findCase(case_id)].filter(Boolean) : A.list.filter((r) => r.sim && T.ACTIVE(r));
    return list.length ? list.map((r) => ({ case: r.id, mission: mission(r) })) : { info: 'No drones flying' }; },
  go_to_page: ({ page }) => { location.hash = '#' + page; return { ok: true, page }; },
  open_case: ({ case_id }) => { const r = findCase(case_id); if (!r) return { error: 'No case ' + case_id };
    if (location.hash !== '#ops') location.hash = '#ops'; setTimeout(() => T.portal && T.portal.select(r.id), 150); return { ok: true, case: r.id }; },
  set_camera: ({ view, drone_id, case_id }) => { const r = case_id ? findCase(case_id) : null;
    if (location.hash !== '#fly') location.hash = '#fly';
    setTimeout(() => window.TAWQ_FLY && window.TAWQ_FLY.control({ view, drone: drone_id, caseId: r ? r.id : null }), 300);
    return { ok: true, view, drone: drone_id || 'current' }; },
  flight_control: async ({ feature, on, drone_id, case_id }) => {
    const map = { thermal: 'thermal', thermal_scan: 'thermal', night: 'night', night_vision: 'night', detection: 'det', survivor_detection: 'det', det: 'det',
      paths: 'trails', flight_paths: 'trails', trails: 'trails', track: 'track', auto_track: 'track', drop: 'drop', life_ring: 'drop', drop_life_ring: 'drop',
      next: 'next', next_drone: 'next', snapshot: 'photo', photo: 'photo' };
    const name = map[String(feature || '').toLowerCase().replace(/[\s-]+/g, '_')]; if (!name) return { error: 'Unknown feature ' + feature };
    const fly = window.TAWQ_FLY; if (!fly) return { error: '3D view not available' };
    const r = case_id ? findCase(case_id) : null;
    if (location.hash !== '#fly' || r || drone_id) { if (location.hash !== '#fly') location.hash = '#fly'; await new Promise((res) => setTimeout(res, 300)); if (r || drone_id) fly.control({ caseId: r ? r.id : null, drone: drone_id }); }
    for (let i = 0; i < 60 && !fly.ready(); i++) await new Promise((res) => setTimeout(res, 250));
    await new Promise((res) => setTimeout(res, 200));
    return fly.feature(name, typeof on === 'boolean' ? on : on === 'true' ? true : on === 'false' ? false : undefined); },
  mission_control: ({ action, speed, case_id }) => { const r = runningFor(case_id); if (!r || !r.sim) return { error: 'No running drone mission' };
    if (action === 'speed') T.portal.simCtl(r, 'speed', [1, 10, 30, 60].includes(+speed) ? +speed : 10); else T.portal.simCtl(r, action === 'rtb' ? 'rtb' : action);
    return { ok: true, case: r.id, action, speed }; },
  launch_drone_search: async ({ case_id }) => { const r = findCase(case_id); if (!r) return { error: 'No case ' + case_id };
    if (r.sim && T.ACTIVE(r)) return { info: 'Drones are already flying for ' + r.id, mission: mission(r) };
    if (!T.ACTIVE(r)) return { error: r.id + ' is ' + r.status + ', reopen it first' };
    if (location.hash !== '#ops') location.hash = '#ops';
    await new Promise((res) => setTimeout(res, 200)); T.portal.select(r.id);
    for (let i = 0; i < 20; i++) { await new Promise((res) => setTimeout(res, 150)); const b = document.getElementById('launch'); if (b) { if (b.disabled) return { error: 'Launch is blocked: wind or visibility beyond drone limits, or the case is not active' }; b.click(); break; } }
    await new Promise((res) => setTimeout(res, 900)); const x = findCase(r.id);
    return x && x.sim ? { ok: true, case: x.id, drones: x.sim.p.droneIds, base: x.sim.p.baseName } : { error: 'Could not launch (no free drones?)' }; },
  update_case_status: async ({ case_id, status, note }) => { const r = findCase(case_id); if (!r) return { error: 'No case ' + case_id };
    if (!T.STATUSES.includes(status)) return { error: 'Unknown status' };
    await T.pushUpdate(r, { by: 'Ops voice', s: status, note: note || 'Status set by voice' }, { status }); return { ok: true, case: r.id, status }; }
};
const V = { conv: null, on: false, mode: 'off', retry: 0 };
function vstate(mode) { V.mode = mode; const b = $('ag-live'); if (!b) return;
  b.setAttribute('aria-pressed', String(V.on)); b.dataset.mode = mode;
  b.querySelector('span').textContent = !V.on ? L('Voice off', 'الصوت مطفأ') : mode === 'connecting' ? L('Connecting…', 'جارٍ الاتصال…') : mode === 'speaking' ? L('Speaking', 'يتحدث') : L('Listening', 'يستمع');
  const f = $('ag-fab'); if (f) f.dataset.voice = V.on ? mode : '';
  const d = $('ag-dock'); if (d) { d.dataset.mode = V.on ? mode : 'off'; $('ag-dock-st').textContent = !V.on ? L('Tawq Ops is off · tap to talk', 'طوق متوقف · اضغط للتحدث') : mode === 'connecting' ? L('Connecting…', 'جارٍ الاتصال…') : mode === 'speaking' ? L('Tawq Ops is speaking', 'طوق يتحدث') + (V.free ? L(' · backup voice', ' · الصوت الاحتياطي') : '') : L('Listening · just talk', 'أسمعك · تحدّث') + (V.free ? L(' · backup voice', ' · الصوت الاحتياطي') : ''); } }
function dockLine(text, who) { const el = $('ag-dock-tx'); if (!el) return; el.textContent = text; el.dataset.who = who; el.dir = 'auto'; }
/* One voice only: a single session per page (generation counter drops stale connections),
   a single page per browser (other Tawq tabs hand over their microphone), and live updates are
   queued and spoken one batch at a time while the agent is listening, never over itself. */
const BC = window.BroadcastChannel ? new BroadcastChannel('tawq-ops-voice') : null;
const TAB = Math.random().toString(36).slice(2);
if (BC) BC.onmessage = (e) => { if (e.data && e.data.claim && e.data.claim !== TAB && V.on) { voiceStop(false); dockLine(L('Voice moved to another Tawq tab', 'انتقل الصوت إلى تبويب طوق آخر'), 'agent'); } };
V.gen = 0; V.q = []; V.qTimer = null; V.lastSend = 0; V.lastUser = 0; V.lastAgentEnd = 0; V.lastTool = 0;
/* while the ElevenLabs agent is connected (or connecting) the browser's own voice is never allowed to speak */
if (window.speechSynthesis) { const _speak = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { if (V.conv || V.starting) return; _speak(u); }; } V.quick = 0; V.t0 = 0; V.free = false; V.rec = null; V.speaking = false;
async function voiceStart(silent) {
  const Conv = window.ElevenLabsClient && window.ElevenLabsClient.Conversation;
  if (!Conv) { T.toast(L('Voice engine did not load. Check the internet connection.', 'لم يتم تحميل محرك الصوت. تحقق من الاتصال.')); voiceStop(); return; }
  if (V.conv || V.starting) return;                       // already live or already connecting
  const gen = ++V.gen; V.starting = true; V.on = true; vstate('connecting');
  if (window.speechSynthesis) speechSynthesis.cancel();   // no robot voice next to the agent
  if (BC) BC.postMessage({ claim: TAB });
  const clientTools = {}; Object.keys(TOOLS).forEach((k) => { clientTools[k] = async (p) => { V.lastTool = Date.now(); const out = JSON.stringify(await TOOLS[k](p || {})); V.lastTool = Date.now(); return out; }; });
  let conv = null;
  try {
    conv = await Conv.startSession({ agentId: OPS_AGENT, connectionType: 'websocket', clientTools,
      overrides: { agent: { language: isAr() ? 'ar' : 'en', firstMessage: silent ? '' : L('Tawq Ops here. I am listening and following the reports and drones.', 'معك طَوْق في غرفة العمليات. أسمعك، وأتابع البلاغات والدرونات.') } },
      onMessage: ({ message, source }) => { if (gen !== V.gen || !message || message.startsWith('[LIVE UPDATE]')) return; if (source === 'user') V.lastUser = Date.now(); push(source === 'user' ? 'user' : 'assistant', message, source === 'user' ? 'voice' : 'claude-voice'); dockLine(message, source === 'user' ? 'user' : 'agent'); },
      onModeChange: ({ mode }) => { if (gen !== V.gen) return; if (mode !== 'speaking' && V.mode === 'speaking') V.lastAgentEnd = Date.now(); else if (mode === 'speaking' && window.speechSynthesis) speechSynthesis.cancel(); vstate(mode === 'speaking' ? 'speaking' : 'listening'); if (mode !== 'speaking') flushQ(); },
      onVadScore: ({ vadScore }) => { if (vadScore > 0.6) V.lastUser = Date.now(); },
      onDisconnect: () => { if (gen !== V.gen) return; V.conv = null;
        if (V.on && Date.now() - V.t0 < 8000 && ++V.quick >= 2) { freeStart(L('ElevenLabs keeps closing the call (credits used up?)', 'ElevenLabs يغلق المكالمة (ربما نفد الرصيد)')); return; }
        if (V.on) { vstate('connecting'); setTimeout(() => V.on && !V.conv && gen === V.gen && voiceStart(true), Math.min(8000, 1500 * ++V.retry)); } },
      onError: (e) => console.warn('voice', e) });
    V.starting = false;
    if (gen !== V.gen || !V.on) { try { conv.endSession(); } catch (e) { /* closed */ } return; }   // stopped while connecting
    freeStop(); V.conv = conv; V.retry = 0; V.t0 = Date.now(); vstate('listening'); flushQ();
  } catch (e) {
    V.starting = false; if (gen !== V.gen) return;
    console.warn('ElevenLabs', e); V.conv = null;
    if (/permission|NotAllowed/i.test(String(e))) { T.toast(L('Allow the microphone for this page to talk to Tawq Ops.', 'اسمح باستخدام الميكروفون لهذه الصفحة للتحدث مع طوق.')); voiceStop(); return; }
    freeStart(L('ElevenLabs is unavailable (credits used up or no connection)', 'ElevenLabs غير متاح (نفد الرصيد أو لا يوجد اتصال)'));
  }
}
function voiceStop(byUser) { if (byUser) store('tawq.ops.voice', 'off'); freeStop(); V.gen++; V.starting = false; V.on = false; V.q = []; const c = V.conv; V.conv = null; if (c) { try { c.endSession(); } catch (e) { /* closed */ } } vstate('off'); }
function flushQ() {
  clearTimeout(V.qTimer); V.qTimer = null;
  if (!V.conv || !V.q.length) return;
  // never cut in: wait until the rescuer has been quiet, the agent has finished its answer and no tool is running
  const now = Date.now(), urgent = V.q.some((x) => x.u), quietUser = now - V.lastUser > (urgent ? 4000 : 9000);
  if (V.mode === 'speaking' || !quietUser || now - V.lastAgentEnd < 3000 || now - V.lastTool < 5000 || now - V.lastSend < 8000) { V.qTimer = setTimeout(flushQ, 1500); return; }
  const items = V.q.splice(0).map((x) => x.t); V.lastSend = Date.now();
  try { V.conv.sendUserMessage('[LIVE UPDATE] ' + (items.length === 1 ? items[0] : items.length + ' updates: ' + items.join(' | '))); } catch (e) { /* dropped */ }
}
function toVoice(text, important, urgent) {
  if (!V.on) return false;
  if (V.free) { if (important) fsay(text); return true; }                                // voice is off: caller may use the browser voice
  if (!important) { if (V.conv) { try { V.conv.sendContextualUpdate('[LIVE UPDATE] ' + text); } catch (e) { /* closed */ } } return true; }
  V.q.push({ t: text, u: !!urgent }); if (V.q.length > 6) V.q.splice(0, V.q.length - 6); flushQ(); return true;
}


/* ---------- free backup voice: Chrome speech recognition + browser voice + Claude/rules ----------
   Used automatically when ElevenLabs cannot start (no credits, offline). Same tools, same updates. */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function freeStart(reason) {
  if (V.conv) return;
  if (!SR) { T.toast(L('Voice is unavailable: ', 'الصوت غير متاح: ') + reason + L('. Open the portal in Chrome for the backup voice.', '. افتح البوابة في كروم لاستخدام الصوت الاحتياطي.')); voiceStop(); return; }
  V.gen++; V.starting = false; V.conv = null; V.on = true; V.free = true; V.q = [];
  vstate('listening'); dockLine(reason + L(' · using the backup voice', ' · أستخدم الصوت الاحتياطي'), 'agent');
  fsay(L('Backup voice is on. I am listening.', 'الصوت الاحتياطي يعمل. أسمعك.'));
}
function freeStop() { V.free = false; const r = V.rec; V.rec = null; if (r) { try { r.abort(); } catch (e) { /* stopped */ } } if (window.speechSynthesis) speechSynthesis.cancel(); V.speaking = false; }
function fsay(text) {
  if (!V.free || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(String(text).replace(/TQ-(\d{4})-(\d{4})/g, (m, a, b) => (/[؀-ۿ]/.test(text) ? 'البلاغ ' : 'case ') + b));
  const ar = /[؀-ۿ]/.test(text); u.lang = ar ? 'ar-SA' : 'en-US'; u.rate = 1.04;
  const v = speechSynthesis.getVoices().find((x) => x.lang && x.lang.toLowerCase().startsWith(ar ? 'ar' : 'en')); if (v) u.voice = v;
  u.onstart = () => { V.speaking = true; if (V.rec) { try { V.rec.abort(); } catch (e) { /* stopped */ } } vstate('speaking'); };
  u.onend = u.onerror = () => { if (speechSynthesis.pending || speechSynthesis.speaking) return; V.speaking = false; if (V.free) { vstate('listening'); setTimeout(recStart, 250); } };
  speechSynthesis.speak(u);
}
function recStart() {
  if (!V.free || V.rec || V.speaking) return;
  const r = new SR(); r.lang = isAr() ? 'ar-SA' : 'en-US'; r.continuous = true; r.interimResults = false;
  r.onresult = (e) => { const x = e.results[e.results.length - 1]; if (x && x.isFinal) { const t = x[0].transcript.trim(); if (t) heard(t); } };
  r.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { T.toast(L('Allow the microphone for this page to talk to Tawq Ops.', 'اسمح باستخدام الميكروفون لهذه الصفحة للتحدث مع طوق.')); voiceStop(); } };
  r.onend = () => { if (V.rec === r) V.rec = null; if (V.free && !V.speaking) setTimeout(recStart, 300); };
  try { r.start(); V.rec = r; } catch (e) { /* already started */ }
}
const AR_DIG = (t) => t.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
function parseCmd(raw) {
  const t = AR_DIG(raw.toLowerCase()), has = (re) => re.test(t);
  const off = has(/\b(off|stop|disable|hide)\b|طف|اقفل|سكر|أوقف|اوقف|الغ|أخف|اخف/);
  const caseId = (t.match(/(\d{4})(?!.*\d{4})/) || [])[1];
  const drone = (raw.toUpperCase().match(/\b([A-Z]{2,4})[- ]?(\d)\b/) || []); const droneId = drone[1] ? drone[1] + '-' + drone[2] : undefined;
  const fc = (feature, toggle) => ({ tool: 'flight_control', args: Object.assign({ feature }, toggle ? { on: !off } : {}) });
  if (has(/thermal|حرار/)) return fc('thermal', 1);
  if (has(/night|ليلي/)) return fc('night_vision', 1);
  if (has(/life ?(ring|buoy)|lifebuoy|طوق ال?نجاة|عوام/)) return fc('drop_life_ring');
  if (has(/detection box|survivor detection|bounding|مربعات|صناديق الرصد|كشف الناجين/)) return fc('survivor_detection', 1);
  if (has(/flight path|trail|مسارات|المسار/)) return fc('flight_paths', 1);
  if (has(/auto.?track|track (the )?person|تتبع|تابع الشخص/)) return fc('auto_track', 1);
  if (has(/next drone|other drone|switch drone|الدرون التالي|الدرون الثاني|درون ثاني|غير الدرون|بدل الدرون/)) return fc('next_drone');
  if (has(/snapshot|screenshot|take a (photo|picture)|لقطة|صور الشاشة|صوّر/)) return fc('snapshot');
  if (has(/\b(launch|send) (the )?drones?|أطلق|اطلق|ارسل الدرون|أرسل الدرون|طير الدرون|طيّر/)) return caseId || runningFor() ? { tool: 'launch_drone_search', args: { case_id: caseId || (T.portal && T.portal.sel) } } : null;
  if (has(/return|come back|recall|rtb|back to base|رجع|ارجع|إرجاع|ارجاع|عود|يرجعون/)) return { tool: 'mission_control', args: { action: 'rtb', case_id: caseId } };
  if (has(/\bpause\b|وقف مؤقت|إيقاف مؤقت/)) return { tool: 'mission_control', args: { action: 'pause', case_id: caseId } };
  if (has(/\bresume\b|continue|كمل|استأنف|استمر/)) return { tool: 'mission_control', args: { action: 'resume', case_id: caseId } };
  const sp = t.match(/(\d+)\s*(x|×|مرة|اضعاف|أضعاف)/); if (sp && has(/speed|سرع|x|×/)) return { tool: 'mission_control', args: { action: 'speed', speed: +sp[1], case_id: caseId } };
  const cam = has(/first.?person|drone camera|camera view|كاميرا الدرون|منظور الشخص الأول|الشخص الاول|الشخص الأول/) ? 'cam' : has(/third.?person|follow|تابع الدرون|خلف الدرون|الشخص الثالث/) ? 'follow'
    : has(/top.?down|from above|straight down|من فوق|عمودي|من الأعلى|من الاعلى/) ? 'top' : has(/overview|whole area|نظرة عامة|المنطقة كاملة|كل المنطقة/) ? 'overview' : has(/free fly|طيران حر/) ? 'free' : null;
  if (cam) return { tool: 'set_camera', args: { view: cam, drone_id: droneId, case_id: caseId } };
  const go = has(/\b(open|go|show|take me|switch)\b|افتح|روح|ودني|اعرض|وريني|انتقل|افتحي/);
  const page = has(/3d|three.?d|ثلاثي|خريطة الدرون/) ? 'fly' : has(/dashboard|لوحة|الرئيسية/) ? 'ops' : has(/feed|live video|البث|الفيديو/) ? 'feed' : has(/statistic|stats|إحصائ|احصائ/) ? 'stats' : has(/fleet|الأسطول|الاسطول/) ? 'fleet' : has(/all cases|cases page|صفحة البلاغات|كل البلاغات/) ? 'cases' : null;
  if (page && (go || t.split(/\s+/).length <= 4)) return { tool: 'go_to_page', args: { page } };
  if (go && caseId) return { tool: 'open_case', args: { case_id: caseId } };
  return null;
}
const FNAME = { thermal: ['Thermal scan', 'المسح الحراري'], night: ['Night vision', 'الرؤية الليلية'], det: ['Survivor detection', 'رصد الناجين'], trails: ['Flight paths', 'مسارات الطيران'], track: ['Auto-track', 'التتبع التلقائي'] };
const SAY = {
  flight_control: (r) => { const n = FNAME[r.feature] || [r.feature, r.feature];
    if (r.feature === 'next') return L(`Now showing ${r.drone}.`, `أعرض الآن ${r.drone}.`);
    if (r.feature === 'drop') return L(`${r.drone} dropped a life ring.`, `${r.drone} أسقط طوق النجاة.`);
    if (r.feature === 'photo') return L('Snapshot saved.', 'تم حفظ اللقطة.');
    return L(`${n[0]} ${r.on ? 'on' : 'off'}.`, `${n[1]} ${r.on ? 'شغّال' : 'مطفأ'}.`); },
  launch_drone_search: (r) => (r.info ? r.info : L(`Drones launched for ${r.case}: ${(r.drones || []).join(', ')} from ${r.base}.`, `تم إطلاق الدرونات لـ ${r.case}: ${(r.drones || []).join('، ')} من ${r.base}.`)),
  mission_control: (r) => L(`Done: ${r.action}${r.speed ? ' ' + r.speed + '×' : ''} for ${r.case}.`, `تم: ${r.action === 'rtb' ? 'إرجاع الدرونات' : r.action} لـ ${r.case}.`),
  set_camera: (r) => L(`Camera: ${r.view}, ${r.drone}.`, `الكاميرا: ${r.view}.`),
  go_to_page: (r) => { const n = { ops: ['the dashboard', 'لوحة القيادة'], fly: ['the 3D drone view', 'العرض ثلاثي الأبعاد'], feed: ['the drone feed', 'بث الدرونات'], cases: ['all cases', 'كل البلاغات'], stats: ['statistics', 'الإحصائيات'], fleet: ['the fleet', 'الأسطول'], voice: ['the voice agent page', 'صفحة المساعد الصوتي'] }[r.page] || [r.page, r.page]; return L(`Opened ${n[0]}.`, `فتحت ${n[1]}.`); },
  open_case: (r) => L(`Opened ${r.case}.`, `فتحت ${r.case}.`)
};
async function heard(text) {
  push('user', text, 'voice'); dockLine(text, 'user');
  const c = parseCmd(text);
  if (!c) { await ask(text, true); return; }
  let res; try { res = await TOOLS[c.tool](c.args); } catch (e) { res = { error: String(e) }; }
  const msg = res.error || (SAY[c.tool] ? SAY[c.tool](res) : L('Done.', 'تم.'));
  push('assistant', msg, 'rules'); dockLine(msg, 'agent'); fsay(msg);
}

/* ---------- panel ---------- */
function push(role, text, tag) {
  A.log.push({ role, text, tag, t: Date.now() }); if (A.log.length > 120) A.log.shift();
  const el = document.createElement('div'); el.className = 'ag-m ' + role + (tag ? ' ' + tag : '');
  const who = role === 'user' ? L('You', 'أنت') : role === 'update' ? L('Update', 'تحديث') : 'Tawq Ops';
  const src = tag === 'rules' ? L(' · built-in', ' · مدمج') : tag === 'claude' ? ' · Claude' : tag === 'voice' ? L(' · voice', ' · صوت') : tag === 'claude-voice' ? L(' · voice agent', ' · المساعد الصوتي') : '';
  el.innerHTML = `<small>${esc(who)} · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}${src}</small><p></p>`;
  el.querySelector('p').textContent = text; el.dir = 'auto';
  const box = $('ag-log'); box.appendChild(el); box.scrollTop = box.scrollHeight;
}
function setBusy(b) { $('ag-typing').hidden = !b; $('ag-send').disabled = b; if (b) { const box = $('ag-log'); box.scrollTop = box.scrollHeight; } }
function badge() { const b = $('ag-badge'); b.textContent = A.unread; b.hidden = !A.unread; }
function toggle(open) {
  A.open = open ?? !A.open; $('ag-panel').hidden = !A.open; $('ag-fab').setAttribute('aria-expanded', String(A.open));
  if (A.open) { A.unread = 0; badge(); setTimeout(() => $('ag-in').focus(), 50); if (!A.log.some((m) => m.role !== 'update')) push('assistant', L('Hi, I am Tawq Ops. I watch every report and drone for you and post updates here. Ask me anything about the cases, or press Brief me.', 'مرحباً، أنا مساعد طوق. أتابع كل البلاغات والدرونات وأنشر التحديثات هنا. اسألني عن أي حالة، أو اضغط «لخّص لي».')); }
}
function setVoice(on) { A.voice = on; store('tawq.agent.voice', on ? '1' : '0'); $('ag-voice').setAttribute('aria-pressed', String(on)); if (!on && window.speechSynthesis) speechSynthesis.cancel(); }

window.addEventListener('DOMContentLoaded', () => {
  if (!$('ag-fab')) return;
  $('ag-fab').onclick = () => toggle();
  $('ag-x').onclick = () => toggle(false);
  $('ag-voice').onclick = () => setVoice(!A.voice);
  setVoice(A.voice);
  const toggleVoice = () => { if (V.on) voiceStop(true); else { store('tawq.ops.voice', 'on'); voiceStart(false); } };
  $('ag-mic').onclick = toggleVoice; $('ag-live').onclick = toggleVoice;
  $('ag-dock-go').onclick = () => { if (!V.on) toggleVoice(); else toggle(true); };
  $('ag-dock-x').onclick = (e) => { e.stopPropagation(); toggleVoice(); };
  /* like the reporter app: the voice agent starts with the rescuer's first click anywhere (browsers need one click for the microphone) */
  const auto = (e) => { if (e.target.closest('#ag-live,#ag-dock,#ag-mic,#app')) return; document.removeEventListener('pointerdown', auto, true);
    if (store('tawq.ops.voice') !== 'off' && !V.on && !$('portal').hidden) voiceStart(false); };
  document.addEventListener('pointerdown', auto, true);
  vstate('off');
  $('ag-form').onsubmit = (e) => { e.preventDefault(); const v = $('ag-in').value; $('ag-in').value = ''; ask(v); };
  $('ag-chips').addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (!b) return;
    const q = { brief: L('Brief me on everything happening now.', 'لخّص لي كل ما يحدث الآن.'), drones: L('What are the drones doing?', 'ماذا تفعل الدرونات الآن؟'), crit: L('Which reports are most urgent and why?', 'ما أكثر البلاغات إلحاحاً ولماذا؟'), found: L('Has anyone been found or detected?', 'هل تم العثور على أحد أو رصده؟') }[b.dataset.q];
    ask(q); });
  T.store.on(watch);
  setInterval(tickMissions, 2000);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && A.open) toggle(false); });
});
}
