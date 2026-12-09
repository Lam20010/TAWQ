/* TAWQ vision: real drone-image analysis for the selected case.
   YOLO26 marine model + COCO person model (detection), Gemini (witness-report parsing and recommendations), Open-Meteo wind.
   Everything goes through server.py (/api/vision/...), which adds the backend key on the server side. */
{
const T = window.TAWQ, $ = (id) => document.getElementById(id), esc = T.esc;
const V = { byCase: {}, health: null, healthAt: 0 };
const CLS_AR = { swimmer: 'سبّاح', boat: 'قارب', jetski: 'دراجة مائية', buoy: 'عوّامة', lifesaving_appliances: 'معدات إنقاذ', person: 'شخص' };
const st = (id) => (V.byCase[id] = V.byCase[id] || { rid: null, result: null, decisions: {}, busy: '', msg: '', err: '', imgUrl: null, opts: { useReport: true, ctx: true, same: true, recs: true, partial: true }, reportFor: null });

async function api(path, opts = {}) {
  let res;
  if (opts.body instanceof FormData) {
    for (const v of opts.body.values()) if (v instanceof Blob && v.size > 15 * 1024 * 1024) throw new Error(`This image is ${(v.size / 1048576).toFixed(0)} MB. Please use an image under 15 MB.`);
  }
  try { res = await fetch('api/vision/' + path, opts); }
  catch (e) {
    try { res = await fetch('api/vision/' + path, opts); }   // one retry: a restarted portal or a dropped tunnel often answers the second time
    catch (e2) { throw new Error('The portal server is not answering. Check that the START_PORTAL window is still open, then try again.'); }
  }
  let d = null; try { d = await res.json(); } catch (e) { /* not json */ }
  if (!res.ok) {
    const det = d && (typeof d.detail === 'string' ? d.detail : d.detail ? JSON.stringify(d.detail) : d.error);
    throw new Error(det || 'HTTP ' + res.status);
  }
  return d;
}
function checkHealth(force) {
  if (V.healthP) return V.healthP;                                   // one check at a time
  if (!force && V.health !== null && Date.now() - V.healthAt < 60000) return Promise.resolve(V.health);
  V.healthAt = Date.now();
  V.healthP = api('health').then((h) => (V.health = h.status === 'ok' ? 'ok' : 'degraded'))
    .catch((e) => (V.health = /not_configured|TAWQ_VISION_URL/.test(e.message) ? 'off' : 'down'))
    .finally(() => { V.healthP = null; });
  return V.healthP;
}
async function loadImage(s, url) {
  try {
    const r = await fetch(url + '?t=' + Date.now());
    if (!r.ok) return;
    const b = await r.blob();
    if (s.imgUrl) URL.revokeObjectURL(s.imgUrl);
    s.imgUrl = URL.createObjectURL(b);
  } catch (e) { /* image optional */ }
}
/* Witness report for Gemini, built from the fields the voice agent / app already filled, plus the caller's words.
   Structured lines first so the model is not confused by the agent's own questions in the transcript. */
function witnessReport(r) {
  const ev = T.EVENTS[r.event] || T.EVENTS.other;
  const mins = Math.round((Date.now() - (r.lastSeenAt || r.createdAt || Date.now())) / 60000);
  const yn = (v) => (v === true ? 'نعم' : v === false ? 'لا' : 'غير معروف');
  const L = [
    'بلاغ منظَّم (من حقول البلاغ):',
    `- نوع الحادث: ${ev.ar || ev.label}`,
    `- عدد المفقودين: ${r.people || 1}`,
    r.target ? `- المفقود: ${r.target}` : '',
    `- يرتدي سترة نجاة: ${yn(r.flotation)}`,
    r.vulnerable ? '- من فئة ضعيفة (طفل أو كبير سن أو غير قادر على السباحة)' : '',
    r.description ? `- الوصف واللون: ${r.description}` : '',
    `- آخر مشاهدة: قبل ${mins} دقيقة`,
    r.locText ? `- المكان: ${r.locText}` : '',
    r.refs ? `- معالم مرجعية قريبة: ${Array.isArray(r.refs) ? r.refs.join('، ') : r.refs}` : '',
    r.summary ? `- ملخص: ${r.summary}` : ''
  ].filter(Boolean);
  const said = (r.text || '').trim();
  if (said && said !== r.summary) L.push('', (r.channel === 'voice' || r.channel === 'elevenlabs') ? 'نص المكالمة (يتضمن أسئلة المساعد الصوتي؛ اعتمد على كلام المبلّغ فقط):' : 'نص المبلّغ:', said.slice(0, 2500));
  return L.join('\n').slice(0, 3900);
}

async function blobUrl(url, old) {
  try { const r = await fetch(url + '?t=' + Date.now()); if (!r.ok) return old; if (old) URL.revokeObjectURL(old); return URL.createObjectURL(await r.blob()); } catch (e) { return old; }
}
const counts = (res) => Object.entries(res.detection_summary || {}).filter(([, n]) => n > 0);
const countText = (res) => counts(res).map(([k, n]) => `${n} ${k}`).join(', ') || 'no objects';

/* Save a compact copy on the case so every operator, the ops assistant and the voice agent can see it. */
async function saveToCase(r, s, note, extra) {
  const res = s.result, hr = res.hybrid_review || {};
  const vision = { ...((r.vision && r.vision.rid === s.rid) ? { pins: r.vision.pins, drone: r.vision.drone } : {}), ...(extra || {}),
    rid: s.rid, at: Date.now(), counts: res.detection_summary || {},
    pending: (hr.pending_ids || []).length, personDetector: hr.raw ? hr.raw.person_status : null,
    swimmers: (res.detections || []).filter((d) => d.class === 'swimmer').map((d) => ({ id: d.id, conf: +(d.confidence || 0).toFixed(2) })),
    recommendations: (res.recommendations || []).map((x) => x.text).slice(0, 6),
    recommendationStatus: res.recommendation_status || null,
    warnings: (res.warnings || []).slice(0, 4)
  };
  if (note) await T.pushUpdate(r, { by: 'system', s: r.status, note }, { vision });
  else await T.store.patch(r.id, { vision });
}

/* Pixel -> ground: the box centre is placed inside the drone camera's footprint (fw metres wide, image aspect),
   turned by the drone heading, around the drone's position when the frame was taken. */
function pinsFor(res, ctx) {
  if (!ctx || !res || !res.image) return null;
  const W = res.image.width, H = res.image.height, fw = ctx.fw, fh = fw * H / W, h = ctx.hdg * Math.PI / 180;
  return (res.detections || []).map((d) => {
    const b = d.bbox || [0, 0, 0, 0], cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
    const right = (cx / W - 0.5) * fw, fwd = (0.5 - cy / H) * fh;
    const east = right * Math.cos(h) + fwd * Math.sin(h), north = -right * Math.sin(h) + fwd * Math.cos(h);
    return { id: d.id, cls: d.class, conf: +(d.confidence || 0).toFixed(2), bbox: d.bbox || null, lat: +(ctx.lat + north / 111320).toFixed(6), lon: +(ctx.lon + east / (111320 * Math.cos(ctx.lat * Math.PI / 180))).toFixed(6) };
  });
}
/* the searching drone's pose right now, so an uploaded frame lands where that drone is looking */
function missionCtx(r, droneIdx) {
  if (!r || !r.sim) return null;
  const m = T.simModel(r.sim), t = T.simClock(r.sim);
  const all = m.drones.map((d) => ({ d, ps: m.posAt(d, t) }));
  /* only a drone that is out over the search area can have taken the frame; a landed / returning drone is at its base on land */
  const sel = droneIdx != null && all[droneIdx];
  const pick = (sel && ['search', 'transit'].includes(sel.ps.mode) && sel) || all.find((x) => x.ps.mode === 'search') || all.find((x) => x.ps.mode === 'transit');
  if (!pick) { const [la, lo] = m.p.datum; return { drone: 'search area centre', lat: la, lon: lo, hdg: 0, fw: m.p.fw || 80 }; }
  const [lat, lon] = m.toLL(pick.ps.xy);
  return { drone: pick.d.id, lat, lon, hdg: pick.ps.hdg, fw: m.p.fw || 80 };
}
async function analyze(r, file, ctx, more) {
  const f = file || ($('vis-file') && $('vis-file').files[0]);
  const s = st(r.id);
  if (!f) { s.err = 'Choose a drone image (JPG or PNG) first.'; render(r); return { ok: false, error: s.err }; }
  if (f.size > 15 * 1024 * 1024) { s.err = 'Image is larger than 15 MB.'; render(r); return { ok: false, error: s.err }; }
  s.busy = 'Running YOLO on the image… (the first image takes longer while the models load)'; s.err = ''; s.msg = ''; render(r);
  try {
    const fd = new FormData(); fd.append('file', f);
    const d = await api('detect', { method: 'POST', body: fd });
    Object.assign(s, { rid: d.review_id, result: d.result, decisions: {}, reportFor: null });
    await loadImage(s, d.review_image_url);
    const hr = d.result.hybrid_review || {};
    s.msg = `Detected: ${countText(d.result)}${hr.pending_ids && hr.pending_ids.length ? ` · ${hr.pending_ids.length} need review` : ''}.`;
    const pins = pinsFor(d.result, ctx);
    await saveToCase(T.store.get(r.id) || r, s, `Drone image analysed (YOLO)${ctx ? ' from ' + ctx.drone : ''}: ${countText(d.result)}${hr.pending_ids && hr.pending_ids.length ? `, ${hr.pending_ids.length} pending review` : ''}`, pins ? { pins, drone: ctx.drone, frame: (more && more.frame) || null } : null);
    s.busy = ''; render(T.store.get(r.id) || r);
    return { ok: true, pins, result: d.result, rid: d.review_id, img: s.imgUrl, size: d.result.image ? [d.result.image.width, d.result.image.height] : null };
  } catch (e) { s.err = 'Detection failed: ' + e.message; }
  s.busy = ''; render(T.store.get(r.id) || r);
  return { ok: false, error: s.err };
}

async function review(r) {
  const s = st(r.id); if (!s.rid) return;
  const o = s.opts;
  s.err = ''; s.msg = '';
  try {
    const text = witnessReport(r);
    if (o.useReport && text && s.reportFor !== text) {
      s.busy = 'Reading the witness report with Gemini…'; render(r);
      const p = await api('report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ review_id: s.rid, report: text.slice(0, 4000) }) });
      s.reportFor = text; s.parsed = p.prepared;
      if (p.prepared.report_parser_status !== 'parsed') { s.reportFor = null; s.err = 'Gemini could not read the report (' + p.prepared.report_parser_status + '); continuing with the image only. Check GEMINI_API_KEY on the model PC.'; }
    }
    s.busy = o.recs ? 'Applying review and asking Gemini for recommendations…' : 'Applying review…'; render(r);
    const body = { review_id: s.rid, decisions: s.decisions, context_approved: o.useReport && text ? (o.ctx ? true : null) : null,
      same_image_confirmed: !!o.same, generate_recommendations: !!o.recs, allow_partial_recommendations: !!o.partial };
    const d = await api('review', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    s.result = d.result;
    await loadImage(s, d.review_image_url);
    const n = (d.result.recommendations || []).length;
    s.msg = n ? `${n} recommendation${n > 1 ? 's' : ''} ready.` : d.result.recommendation_status === 'pending_visual_review' ? 'Resolve the pending items (or allow partial) to get recommendations.' : 'Review applied.';
    await saveToCase(r, s, n ? `Model recommendations generated (${n}) for the drone image` : null);
  } catch (e) { s.err = 'Review failed: ' + e.message; }
  s.busy = ''; render(T.store.get(r.id) || r);
}

function itemsTable(s) {
  const items = ((s.result || {}).hybrid_review || {}).review_items || [];
  if (!items.length) return '<p class="muted">No objects detected. That does not prove nobody is there.</p>';
  return `<table class="vis-tbl"><thead><tr><th>ID</th><th>Class</th><th>Status</th><th>Decision</th></tr></thead><tbody>${items.map((it) => {
    const cur = s.decisions[it.id] || '';
    return `<tr class="${it.review_required ? 'pend' : ''}"><td class="mono">${esc(it.id)}</td><td>${esc(it.class)}</td>
      <td>${esc(String(it.status || '').replace(/_/g, ' '))}${it.review_required ? ' · <b>needs review</b>' : ''}</td>
      <td><select data-vdec="${esc(it.id)}"><option value="">default</option>${(it.allowed_actions || []).map((a) => `<option ${cur === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></td></tr>`;
  }).join('')}</tbody></table>`;
}

function render(r) {
  const el = $('vision-card');
  if (!el) return;
  const ae = document.activeElement;
  if (ae && el.contains(ae) && ['SELECT', 'TEXTAREA'].includes(ae.tagName)) return;
  if (ae && ae.id === 'vis-file') return;
  const hp = V.health === 'ok' ? '<span class="vis-pill ok">model online</span>' : V.health === 'degraded' ? '<span class="vis-pill warn">model degraded</span>'
    : V.health === 'down' ? '<span class="vis-pill bad">model offline</span>' : V.health === 'off' ? '<span class="vis-pill bad">not configured</span>' : '<span class="vis-pill">checking…</span>';
  if (!r) { el.innerHTML = `<div class="card-h"><h2>Drone image analysis</h2>${hp}</div><p class="muted">Select a case to analyse a drone image with the YOLO model.</p>`; return; }
  const s = st(r.id);
  if (!s.rid && r.vision && r.vision.rid && !s.loadedFromCase) {   // analysis done earlier or by another operator
    s.loadedFromCase = true; s.rid = r.vision.rid;
    loadImage(s, 'api/vision/review-image/' + r.vision.rid).then(() => render(T.store.get(r.id)));
  }
  const res = s.result, saved = r.vision, o = s.opts;
  const sum = res ? counts(res) : saved ? Object.entries(saved.counts || {}).filter(([, n]) => n > 0) : [];
  const recs = res ? (res.recommendations || []).map((x) => x.text) : saved ? saved.recommendations || [] : [];
  const warns = res ? res.warnings || [] : saved ? saved.warnings || [] : [];
  const pending = res ? ((res.hybrid_review || {}).pending_ids || []).length : saved ? saved.pending : 0;
  el.innerHTML = `<div class="card-h"><h2>Drone image analysis · ${esc(r.id)}</h2>${hp}<span class="sub">YOLO26 + Gemini</span></div>
  <div class="vis-grid">
    <div>
      <form class="vis-up" id="vis-form"><input type="file" id="vis-file" accept="image/jpeg,image/png" aria-label="Drone image"><button class="btn ${res ? '' : 'primary'}" type="submit" ${s.busy ? 'disabled' : ''}>Analyse image</button></form>
      ${s.imgUrl ? `<a href="${s.imgUrl}" target="_blank" rel="noopener"><img class="vis-img" src="${s.imgUrl}" alt="Drone image with model detections"></a>` : '<div class="vis-ph">Upload a drone image of the search area. The real model marks swimmers, boats, jet skis, buoys and life-saving gear.</div>'}
      ${sum.length || saved ? `<div class="chips" style="margin-top:8px">${sum.map(([k, n]) => `<span class="chip"><b>${n}</b> ${esc(k)}</span>`).join('')}${pending ? `<span class="chip vis-pend"><b>${pending}</b> need review</span>` : ''}${saved && !res ? `<span class="chip">saved ${T.ago(saved.at)} ago</span>` : ''}</div>` : ''}
    </div>
    <div>
      ${s.busy ? `<p class="vis-busy">${esc(s.busy)}</p>` : ''}${s.err ? `<p class="warnline">${esc(s.err)}</p>` : ''}${s.msg ? `<p class="fine" style="color:var(--teal)">${esc(s.msg)}</p>` : ''}
      ${res ? `${itemsTable(s)}
      <details class="vis-opts-d" ${s.optsOpen ? 'open' : ''}><summary>Review options</summary><div class="vis-opts">
        <label><input type="checkbox" data-vopt="useReport" ${o.useReport ? 'checked' : ''}> Use this case's report</label>
        <label><input type="checkbox" data-vopt="ctx" ${o.ctx ? 'checked' : ''}> Approve report context</label>
        <label><input type="checkbox" data-vopt="same" ${o.same ? 'checked' : ''}> Image is from this incident</label>
        <label><input type="checkbox" data-vopt="partial" ${o.partial ? 'checked' : ''}> Skip items still pending review</label>
      </div></details>
      <div class="btnrow"><button class="btn primary" type="button" id="vis-review" ${s.busy ? 'disabled' : ''}>Apply review</button></div>` : saved ? '<p class="fine">Upload a new image to review detections again.</p>' : ''}
      ${recs.length ? '<p class="fine">Recommendations are in the case\'s <b>AI brief</b>.</p>' : ''}
      ${warns.length ? `<details class="vis-opts-d"><summary>Model notes (${Math.min(4, warns.length)})</summary><ul class="vis-warn">${warns.slice(0, 4).map((w) => `<li dir="auto">${esc(w)}</li>`).join('')}</ul></details>` : ''}
      <p class="fine">Model detections support the operator; they don't prove presence or absence.</p>
    </div>
  </div>
  ${scanPanel(r)}`;
  $('vis-form').onsubmit = (e) => { e.preventDefault(); analyze(r, null, missionCtx(T.store.get(r.id) || r)); };
  el.querySelectorAll('[data-vdec]').forEach((sel) => (sel.onchange = () => { if (sel.value) s.decisions[sel.dataset.vdec] = sel.value; else delete s.decisions[sel.dataset.vdec]; sel.blur(); }));
  el.querySelectorAll('[data-vopt]').forEach((c) => (c.onchange = () => { s.opts[c.dataset.vopt] = c.checked; }));
  el.querySelectorAll('.vis-opts-d').forEach((d) => (d.ontoggle = () => { if (d.querySelector('[data-vopt]')) s.optsOpen = d.open; }));
  if ($('vis-review')) $('vis-review').onclick = () => review(T.store.get(r.id) || r);
  if ($('scan-start')) $('scan-start').onclick = (e) => { e.target.disabled = true; startScan(T.store.get(r.id) || r); };
  if ($('scan-stop')) $('scan-stop').onclick = () => stopScan(r.id);
  if (V.health === null && !V.healthP) checkHealth().then(() => render(T.store.get(r.id) || r));
}

/* Live wind from the backend (Open-Meteo forecast) into the case's observed conditions. */
async function liveWind(r, cond) {
  if (!r || r.lat == null) return;
  try {
    const d = await api(`wind?lat=${r.lat}&lon=${r.lon}`);
    const c = d.current || {};
    const windKt = Math.round((c.speed_ms || 0) * 1.94384 * 10) / 10, windFrom = Math.round((c.direction_deg || 0) / 5) * 5 % 360;
    await T.pushUpdate(r, { by: 'system', s: r.status, note: `Live wind applied: ${windKt} kt from ${windFrom}° (forecast ${c.time} UTC)` }, { cond: { ...cond, windKt, windFrom }, windAt: Date.now() });
    T.toast(`Live wind: ${windKt} kt from ${windFrom}°`);
  } catch (e) { T.toast('Live wind unavailable: ' + e.message); }
}

/* ---------- real-model drone scan ----------
   The drones' flight is still simulated (no real drones), but what their cameras "see" is real: frames from the
   frames folder on the model PC are sent one by one to the YOLO backend, tagged with the drone that is searching
   and its position at that moment. Swimmer detections raise the normal alert, and Gemini writes recommendations. */
const SCAN = {};   // caseId -> { on, idx, busy, timer, recsLeft }
const SCAN_GAP_MS = 2500, HIT_CONF = 0.5;
async function scanStep(id) {
  const sc = SCAN[id]; if (!sc || !sc.on) return;
  const r = T.store.get(id);
  if (!r || !r.sim || r.status !== 'searching') { stopScan(id, 'Real scan stopped (mission not running).'); return; }
  const m = T.simModel(r.sim), t = T.simClock(r.sim);
  if (t >= m.end) { stopScan(id, null, true); return; }
  const flying = m.drones.map((d) => ({ d, ps: m.posAt(d, t) })).filter((x) => x.ps.mode === 'search');
  if (!flying.length || r.sim.paused) { sc.timer = setTimeout(() => scanStep(id), 3000); return; }
  const pick = flying[sc.idx % flying.length];
  sc.busy = true; render(T.store.get(id));
  try {
    const d = await api('frame-detect', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ i: sc.idx }) });
    sc.idx++;
    const res = d.result, cur = T.store.get(id) || r;
    const sw = (res.detections || []).filter((x) => x.class === 'swimmer').sort((a, b) => b.confidence - a.confidence);
    const scan = { ...(cur.scan || { frames: 0, hits: [] }) };
    scan.frames = (scan.frames || 0) + 1;
    scan.last = { frame: d.frame, drone: pick.d.id, counts: res.detection_summary, rid: d.review_id, at: Date.now() };
    const st0 = st(id); st0.scanImg = await blobUrl(d.review_image_url, st0.scanImg);
    if (sw.length && sw[0].confidence >= HIT_CONF) {
      const k = 'R' + Date.now();
      const hit = { k, t: Math.round(t), at: Date.now(), drone: pick.d.id, conf: +sw[0].confidence.toFixed(2), n: sw.length, frame: d.frame, rid: d.review_id, xy: pick.ps.xy.map((v) => Math.round(v)) };
      scan.hits = [...(scan.hits || []), hit].slice(-20);
      const ll = m.toLL(pick.ps.xy);
      await T.pushUpdate(cur, { by: 'system', s: cur.status, note: `Real model: ${sw.length} swimmer${sw.length > 1 ? 's' : ''} (best ${hit.conf}) in ${pick.d.id}'s camera, frame ${d.frame}, near ${ll[0].toFixed(5)}, ${ll[1].toFixed(5)} — confirm` }, { scan });
      if (sc.recsLeft > 0) { sc.recsLeft--; hitRecommendations(id, k, d.review_id); }
    } else {
      await T.store.patch(id, { scan });
    }
  } catch (e) {
    sc.err = e.message;
    if (/no_frames|frames folder/.test(e.message)) { stopScan(id, 'Real scan needs drone images in the frames folder on the portal PC.'); return; }
  }
  sc.busy = false; render(T.store.get(id));
  if (sc.on) sc.timer = setTimeout(() => scanStep(id), SCAN_GAP_MS);
}
async function hitRecommendations(id, k, rid) {
  try {
    const r = T.store.get(id);
    await api('report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ review_id: rid, report: witnessReport(r) }) });
    const d = await api('review', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ review_id: rid, decisions: {}, context_approved: true, same_image_confirmed: true, generate_recommendations: true, allow_partial_recommendations: true }) });
    const recs = (d.result.recommendations || []).map((x) => x.text).slice(0, 4);
    const cur = T.store.get(id); if (!cur || !cur.scan) return;
    const scan = { ...cur.scan, hits: cur.scan.hits.map((h) => (h.k === k ? { ...h, recs } : h)) };
    await T.store.patch(id, { scan });
  } catch (e) { /* recommendations are optional; the detection alert already went out */ }
}
async function startScan(r) {
  let fr; try { fr = await api('frames'); } catch (e) { T.toast('Real scan unavailable: ' + e.message); return; }
  if (!fr.count) { T.toast('Put drone images (jpg/png) in the portal\'s "frames" folder first'); return; }
  SCAN[r.id] = { on: true, idx: (r.scan && r.scan.frames) || 0, busy: false, recsLeft: 3, err: '' };
  await T.pushUpdate(r, { by: 'system', s: r.status, note: `Real-model scan started: drone cameras analysed by YOLO (${fr.count} frames available)` }, { sim: { ...r.sim, real: true }, scan: r.scan || { frames: 0, hits: [] } });
  scanStep(r.id);
}
async function stopScan(id, note, finished) {
  const sc = SCAN[id]; if (!sc) return;
  sc.on = false; clearTimeout(sc.timer);
  const r = T.store.get(id);
  if (r) {
    const n = (r.scan && r.scan.frames) || 0, h = ((r.scan && r.scan.hits) || []).length;
    await T.pushUpdate(r, { by: 'system', s: r.status, note: note || (finished ? `Real-model scan finished: ${n} frames, ${h} swimmer detection${h === 1 ? '' : 's'}` : `Real-model scan paused after ${n} frames`) });
  }
  render(T.store.get(id));
}
function scanPanel(r) {
  if (!r.sim) return '<div class="vis-scan"><b>Real drone camera</b><p class="fine">Launch a drone search in the planner, then use the real model on the drones\' camera frames here.</p></div>';
  const sc = SCAN[r.id], on = sc && sc.on, sd = r.scan || {}, hits = sd.hits || [], s0 = st(r.id);
  return `<div class="vis-scan"><div class="row-h"><b>Real drone camera · YOLO on each frame</b>${on ? '<span class="vis-pill ok">scanning</span>' : r.sim.real ? '<span class="vis-pill">real mode</span>' : ''}</div>
    <p class="fine">Flight is simulated; each camera frame is a real image from the <span class="mono">frames</span> folder, analysed by your model.</p>
    <div class="btnrow">${on ? '<button class="btn" type="button" id="scan-stop">Stop real scan</button>' : `<button class="btn" type="button" id="scan-start" ${r.status !== 'searching' ? 'disabled title="Case must be searching"' : ''}>${r.sim.real ? 'Resume real scan' : 'Start real scan'}</button>`}</div>
    <div class="chips" style="margin-top:8px"><span class="chip"><b>${sd.frames || 0}</b> frames</span><span class="chip ${hits.length ? 'vis-pend' : ''}"><b>${hits.length}</b> swimmer hits</span>${sd.last ? `<span class="chip">last: ${esc(sd.last.drone)} · ${esc(sd.last.frame)}</span>` : ''}</div>
    ${sc && sc.busy ? '<p class="vis-busy">Analysing next frame…</p>' : ''}${sc && sc.err ? `<p class="warnline">${esc(sc.err)}</p>` : ''}
    ${s0.scanImg ? `<img class="vis-img" src="${s0.scanImg}" alt="Latest drone frame with model detections" style="margin-top:8px">` : ''}
    ${hits.length ? `<ul class="vis-hits">${hits.slice().reverse().slice(0, 5).map((h) => `<li><b>swimmer ${h.conf}</b> · ${esc(h.drone)} · ${esc(h.frame)} · ${T.ago(h.at)} ago${(r.sim.acks || []).includes(h.k) ? ' · reviewed' : ''}</li>`).join('')}</ul>` : ''}
  </div>`;
}

window.TAWQ_VISION = { render, liveWind, checkHealth, witnessReport, blobUrl, analyze: (r, f, ctx, more) => analyze(r, f, ctx, more), missionCtx, busy: (id) => !!(V.byCase[id] && V.byCase[id].busy), startScan: (r) => startScan(r), stopScan: (id) => stopScan(id), scanning: (id) => !!(SCAN[id] && SCAN[id].on) };
setInterval(() => { if (!document.hidden) checkHealth(true).then(() => { const id = T.portal && T.portal.sel; if (id) render(T.store.get(id)); }); }, 60000);
}
