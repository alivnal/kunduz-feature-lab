// Kunduz app concepts module (7 Dec 2026): one stage, levels İlkokul (4-5) / Ortaokul (6-7-8) / Lise · YKS (10-12),
// İlkokul in four beats (Ali, 7 Dec 2026: levels are school stages, not single grades). From the approved style
// frame (share/kunduz-app-concepts/style-frame/): every visible value is a function of the time t since the beat started,
// so ?t= freezes any moment. Classic scripts only (opens from file://), no network, silent.
//   URL   ?beat=ilk.1|ilk.2|ilk.3|ilk.4|orta|lise (or ?level=ilk&beat=2)  ?t=<s> freeze  ?loop=0 play once  ?ui=0 hide the control
//   keys  Left / Right: previous / next beat   Space: pause   R: replay
//   prefers-reduced-motion: no playback, each beat shows its key moment (def.still), as Kunspector stops its animations
//   postMessage in  {type:'kz:go', beat:'ilk.3'} or {type:'kz:go', level:'orta'} {type:'kz:seek', t} {type:'kz:play'} {type:'kz:pause'} {type:'kz:ui', on}
//   postMessage out {type:'kz:ready', beats:[...]} {type:'kz:beat', beat, level}
// Beats register with KZ.beat({ id, cls, level, n, label, copy, today, sprites, html, init(app), render(t, app) }).
// © 2026 Ali Unal, https://github.com/alivnal
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const Q = new URLSearchParams(location.search);
  const FREEZE = Q.has('t') ? parseFloat(Q.get('t')) : null;
  // reduced motion (as Kunspector): no playback; each beat holds its key moment (def.still); ?t= still wins
  const REDUCED = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const C = (x) => Math.min(1, Math.max(0, x));
  const E = {
    C, mix: (a, b, u) => a + (b - a) * u,
    outCubic: (x) => 1 - Math.pow(1 - C(x), 3),
    inCubic: (x) => Math.pow(C(x), 3),
    inOut: (x) => { x = C(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
    backOut: (x, s = 1.0) => { x = C(x) - 1; return 1 + (s + 1) * x * x * x + s * x * x; },
    // the app's own press: --ease-strong-out cubic-bezier(.23,1,.32,1), approximated
    strongOut: (x) => 1 - Math.pow(1 - C(x), 4),
  };
  const KZ = window.KZ = {
    E, LOOPING: Q.get('loop') !== '0', FREEZE,
    K: 0.5 / 0.7795,                  // sprite frame px -> app units (2x frames shown at half size on the stage)
    INK: '#1d1d1f', BLUE: '#2b81fc', NS: 'http://www.w3.org/2000/svg',
    beats: [], byId: {},
    ORDER: ['ilk.1', 'ilk.2', 'ilk.3', 'ilk.4', 'orta', 'lise'],
  };
  KZ.beat = (def) => { KZ.beats.push(def); KZ.byId[def.id] = def; };

  // ---- stage fit
  const stage = $('stage');
  function fit() { const s = Math.min(innerWidth / 1600, innerHeight / 900);
    stage.style.transform = `translate(${(innerWidth - 1600 * s) / 2}px, ${(innerHeight - 900 * s) / 2}px) scale(${s})`; }
  addEventListener('resize', fit); fit();

  // ---- sprites (window.KZ_SPRITES from sprites-data.js): one Image per sheet, blitted frame by frame onto canvases
  const imgs = {};
  KZ.img = (name) => { if (!imgs[name]) { const i = new Image(); i.src = window.KZ_SPRITES[name].src; imgs[name] = i; } return imgs[name]; };
  KZ.S = (name) => window.KZ_SPRITES[name];
  KZ.blit = (ctx, name, i) => { const S = KZ.S(name), im = KZ.img(name), c = i % S.cols, r = Math.floor(i / S.cols);
    ctx.clearRect(0, 0, S.w, S.h); const ok = im.complete && im.naturalWidth > 0; if (ok) ctx.drawImage(im, c * S.w, r * S.h, S.w, S.h, 0, 0, S.w, S.h); return ok; };
  // draws frame i of a sheet on a canvas only when it changes (or until the sheet has loaded)
  KZ.frame = (cv, name, i) => { if (cv._f !== i || cv._n !== name || !cv._ok) { cv._ok = KZ.blit(cv.getContext('2d'), name, i); cv._f = i; cv._n = name; } };

  // ---- the manga panel (kit/face/reaction.js: in 0.7, 1.06, 1; elements pop 0, .55, 1.15, 1 from its third frame, on twos)
  const panel = $('panel'), panelCv = $('panelCv'), over = $('panelOver');
  { let s = ''; const cx = 83, cy = 76;   // focus lines behind the head
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, w = .045, R = 160;
      s += `<path d="M${cx} ${cy} L${(cx + R * Math.cos(a - w)).toFixed(1)} ${(cy + R * Math.sin(a - w)).toFixed(1)} L${(cx + R * Math.cos(a + w)).toFixed(1)} ${(cy + R * Math.sin(a + w)).toFixed(1)}Z" fill="#dce9ff"/>`; }
    $('rays').innerHTML = s; }
  const spark = (x, y, s, rot) => `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0 -1 Q.14 -.14 1 0 Q.14 .14 0 1 Q-.14 .14 -1 0 Q-.14 -.14 0 -1Z" fill="#fff" stroke="${KZ.INK}" stroke-width="${(1.5 / s).toFixed(3)}" stroke-linejoin="round"/>`;
  const FRAME = `<path d="M1.5 1.5 H178.5 V147.2 L161.1 178.5 H1.5 Z" fill="none" stroke="${KZ.INK}" stroke-width="3" stroke-linejoin="round"/>`;
  KZ.panelPop = (n) => n < 2 ? 0 : n < 3 ? .55 : n < 4 ? 1.15 : 1;
  KZ.spark = spark;
  // show the panel: n frames since it opened, m frames before it closes; sprite frame pi; overlay(n) -> svg string
  KZ.panel = (show, n, m, sheet, pi, overlay) => {
    panel.style.visibility = show ? 'visible' : 'hidden';
    if (!show) return;
    const sc = n <= 0 ? .7 : n === 1 ? 1.06 : 1, so = m <= 0 ? .55 : m === 1 ? .9 : 1;
    panel.style.transform = `scale(${(sc * so).toFixed(3)})`; panel.style.opacity = m <= 0 ? .35 : 1;
    KZ.frame(panelCv, sheet, pi);
    const key = sheet + ':' + n; if (over._k !== key) { over.innerHTML = (overlay ? overlay(n) : '') + FRAME; over._k = key; }
  };

  // ---- the control (#060 Segmented control): levels, and İlkokul's beats
  const ctl = $('ctl'), seg = $('seg'), thumb = $('thumb'), steps = $('steps');
  const levelOf = (id) => id.split('.')[0];
  function paintCtl(id) {
    const lv = levelOf(id);
    [...seg.querySelectorAll('button')].forEach((b) => { const on = b.dataset.level === lv; b.classList.toggle('on', on);
      b.disabled = !KZ.beats.some((d) => levelOf(d.id) === b.dataset.level);
      if (on) { thumb.style.width = b.offsetWidth + 'px'; thumb.style.transform = `translateX(${b.offsetLeft - 3}px)`; } });
    steps.classList.toggle('hide', lv !== 'ilk');
    [...steps.querySelectorAll('button')].forEach((b) => { b.classList.toggle('on', b.dataset.beat === id); b.disabled = !KZ.byId[b.dataset.beat]; });
  }
  seg.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return;
    const lv = b.dataset.level, id = levelOf(cur.id) === lv ? cur.id : KZ.ORDER.find((x) => levelOf(x) === lv && KZ.byId[x]); go(id); });
  steps.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.disabled) go(b.dataset.beat); });
  if (Q.get('ui') === '0') ctl.classList.add('off');

  // ---- phones and copy
  const draws = [...document.querySelectorAll('.outline .draw')].map((el) => { const L = el.getTotalLength(); el.style.strokeDasharray = `${L} ${L}`; return { el, L }; });
  const labels = [...document.querySelectorAll('.label')], shot = $('shot'), app = $('app'), copy = $('copy');
  let ins = [], cur = null, firstLoad = true;

  function build(def) {
    const c = def.copy;
    copy.innerHTML = `<p class="eyebrow" data-in="0.10">${c.eyebrow}</p><h1 class="title" data-in="0.20">${c.title}</h1>` +
      `<p class="blue" data-in="0.40">${c.blue}</p><div class="body" data-in="0.55">${c.body.map((p) => `<p>${p}</p>`).join('')}</div>` +
      `<p class="note" data-in="0.70">${c.note}</p>`;
    ins = [...copy.querySelectorAll('[data-in]')].map((el) => ({ el, d: parseFloat(el.dataset.in) }));
    shot.src = def.today; shot.alt = 'Bugün: ' + def.label;
    // a second real screen over the first (a later state of the same screen); the beat sets KZ.shot2's opacity
    if (def.today2) { if (!KZ.shot2) { KZ.shot2 = new Image(390, 844); KZ.shot2.className = 'shot shot2'; KZ.shot2.alt = ''; shot.parentNode.appendChild(KZ.shot2); }
      KZ.shot2.src = def.today2; KZ.shot2.style.display = ''; KZ.shot2.style.opacity = 0; }
    else if (KZ.shot2) KZ.shot2.style.display = 'none';
    app.className = 'app ' + (def.cls || '');
    app.innerHTML = def.html;
    panel.style.visibility = 'hidden'; over._k = null; panelCv._ok = false;
    def.state = def.init ? def.init(app) : {};
    document.title = `Kunduz · ${def.label} · app concepts`;
    paintCtl(def.id);
  }

  function render(t) {
    const t0 = firstLoad ? 0 : 99;   // the phone outlines draw on only on the first load
    draws.forEach(({ el, L }, i) => { const p = E.inOut((t + t0 - (i < 2 ? 0 : .1)) / .8); el.style.strokeDashoffset = (L * (1 - p)).toFixed(1); });
    labels.forEach((el) => { el.style.opacity = C((t + t0 - .5) / .3); });
    ctl.style.opacity = C((t + t0 - .3) / .4);
    ins.forEach(({ el, d }) => { const e = E.outCubic((t - d) / .5); el.style.opacity = e; el.style.transform = `translateY(${((1 - e) * 12).toFixed(2)}px)`; });
    shot.style.opacity = C((t - .6) / .35);
    if (cur && cur.render) cur.render(t, cur.state);
  }

  // ---- clock
  let tStart = performance.now(), paused = FREEZE !== null, pauseAt = FREEZE ?? 0;
  const now = () => paused ? pauseAt : (performance.now() - tStart) / 1000;
  function ready(def) { return Promise.all([document.fonts ? document.fonts.ready : 0, ...(def.sprites || []).map((n) => { const i = KZ.img(n); return i.decode ? i.decode().catch(() => {}) : 0; })]); }
  function post(msg) { try { if (parent !== window) parent.postMessage(msg, '*'); } catch (e) { /* no parent */ } }
  function go(id, keepTime) {
    const def = KZ.byId[id]; if (!def) return;
    if (cur && cur.id !== id) firstLoad = false;
    cur = def; build(def);
    if (!keepTime) { pauseAt = 0; tStart = performance.now(); if (FREEZE === null) paused = false; }
    if (REDUCED && FREEZE === null) { paused = true; pauseAt = def.still || 0; }
    render(now()); post({ type: 'kz:beat', beat: id, level: levelOf(id) });
    ready(def).then(() => { if (cur === def) { if (!paused && !keepTime) tStart = performance.now(); render(now()); } });
  }
  function step(d) { const list = KZ.ORDER.filter((x) => KZ.byId[x]), i = list.indexOf(cur.id); go(list[(i + d + list.length) % list.length]); }
  addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); if (REDUCED && FREEZE === null) return; if (paused) { tStart = performance.now() - pauseAt * 1000; paused = false; } else { pauseAt = now(); paused = true; } }
    else if ((e.key === 'r' || e.key === 'R') && !(REDUCED && FREEZE === null)) { tStart = performance.now(); paused = false; }
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
  });
  addEventListener('message', (e) => { const m = e.data; if (!m || typeof m !== 'object') return;
    if (m.type === 'kz:go') go(m.beat || (m.level === 'ilk' ? 'ilk.' + (m.n || 1) : m.level));
    else if (m.type === 'kz:seek') { pauseAt = +m.t || 0; paused = true; render(pauseAt); }
    else if (m.type === 'kz:play') { tStart = performance.now() - now() * 1000; paused = false; }
    else if (m.type === 'kz:pause') { pauseAt = now(); paused = true; }
    else if (m.type === 'kz:ui') ctl.classList.toggle('off', !m.on); });
  function tick() { render(now()); requestAnimationFrame(tick); }

  KZ.seek = (t) => { pauseAt = t; paused = true; render(t); };
  KZ.go = go;
  KZ.start = () => {
    const b = Q.get('beat'), lv = Q.get('level');
    let id = b && KZ.byId[b] ? b : lv ? (lv === 'ilk' ? 'ilk.' + (b || 1) : lv) : null;
    if (!KZ.byId[id]) id = KZ.ORDER.find((x) => KZ.byId[x]);
    (window.KZ_SPRITES ? Object.keys(window.KZ_SPRITES) : []).forEach(KZ.img);   // preload every sheet
    cur = KZ.byId[id]; if (REDUCED && FREEZE === null) { firstLoad = false; paused = true; pauseAt = cur.still || 0; } build(cur); render(now());
    ready(cur).then(() => { if (!paused) tStart = performance.now(); document.documentElement.dataset.ready = '1';
      post({ type: 'kz:ready', beats: KZ.ORDER.filter((x) => KZ.byId[x]) }); requestAnimationFrame(tick); });
  };
})();
