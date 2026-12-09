// Ortaokul, Çözüm geldi (6-7-8. sınıf): the solution with its steps visible. The tutor's 30 s video plays in the card;
// three step markers sit on its timeline (Kunspector's moment markers) and a step indicator under it (#068 Step indicator:
// upcoming white, current blue with its number, watched blue with a check, the line grows one segment in 0.3 s). The frame
// is a function of the video time only, as a real video: scrubbing back un-draws what comes later. After the first pass
// the student taps "Boyalı parça" (the app's press, #085 Ripple) and the video glides back to that step's moment, 0:11
// (Kunspector's comment-to-frame jump), replays it and pauses at its end. Then "Bu hafta anladığın soru" counts 3 -> 4
// (#007 Count-up: quartic out, tabular figures, the accent and a damped kick on landing, the bar = value / target, a
// spring chip) and Kunduz, half of İlkokul's size, in the corner, cheers once with open eyes (Kimodo take k_big_cheer,
// sprite kunduz-cheer-small; no stars, no panel: Ali, 7 Dec 2026). Bugün: the same question's real tutor video.
// © 2026 Ali Unal, https://github.com/alivnal
(function () {
  'use strict';
  const KZ = window.KZ, { C, mix, outCubic, inOut, backOut, strongOut } = KZ.E, K = KZ.K;
  const BEAT0 = 1.3, LOOP = 10.4;
  const CARD = 112;                                   // the card's top
  const PLAY0 = .55, RATE = .12;                      // first pass: 30 video s in 3.6 s
  const M = [2, 11, 20], ENDS = [11, 20, 30];         // the steps' moments (video s) and their ends
  const END1 = PLAY0 + 30 * RATE;                     // 4.15: the first pass ends
  const TAP = 4.75, JUMP0 = 4.85, JUMP1 = 5.2;        // the tap on step 2, the glide back to 0:11
  const REP0 = 5.25, REP1 = REP0 + (ENDS[1] - M[1]) * RATE;   // the step replays and pauses at its end (0:20)
  const CIN = .5, IN0 = 6.4, CH0 = 6.9, LAND = CH0 + 14 / 24;   // count card + Kunduz in; the cheer; the number lands on his first hop
  const COUNT0 = LAND - .45;
  const OUT0 = 9.9, OUT1 = 10.2;
  const GROUND = 760, KX = 298;                       // his feet and the count card's bottom; his centre
  const XS = [62, 179, 296];                          // the step circles (card x)
  const SQ = { x: 26, y: 22, s: 146 };                // the question's square in the frame
  const S = () => KZ.S('kunduz-cheer-small');
  const ease = (x) => inOut(x);                       // #068: cubic-bezier(.65, 0, .35, 1), as easeInOutCubic

  // the square's eight triangles: centre + two neighbouring rim points; the shaded two are the real question's
  const P = (() => { const { x, y, s } = SQ, h = s / 2; return { TL: [x, y], TM: [x + h, y], TR: [x + s, y], MR: [x + s, y + h], BR: [x + s, y + s],
    BM: [x + h, y + s], BL: [x, y + s], ML: [x, y + h], C: [x + h, y + h] }; })();
  const RIM = ['TL', 'TM', 'TR', 'MR', 'BR', 'BM', 'BL', 'ML'];
  const TRI = RIM.map((a, i) => [P[a], P[RIM[(i + 1) % 8]], P.C]);
  const SHADED = [0, 4];
  const pts = (t) => t.map((p) => p.join(',')).join(' ');
  const cen = (t) => [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3];
  const frac = (x, y, n, d) => `<text x="${x}" y="${y - 5}" class="vf-fr" text-anchor="middle">${n}</text><path d="M${x - 9} ${y}h18" class="vf-bar"/><text x="${x}" y="${y + 19}" class="vf-fr" text-anchor="middle">${d}</text>`;
  function frameSvg() {
    const { x, y, s } = SQ;
    const shade = SHADED.map((i) => `<polygon points="${pts(TRI[i])}" class="vf-shade"/>`).join('');
    const nums = TRI.map((t, i) => { const [cx, cy] = cen(t); return `<text id="n${i}" x="${cx.toFixed(1)}" y="${(cy + 4).toFixed(1)}" class="vf-n" text-anchor="middle">${i + 1}</text>`; }).join('');
    const outl = SHADED.map((i) => `<polygon id="o${i}" points="${pts(TRI[i])}" class="vf-ink"/>`).join('');
    return `<svg class="vf" viewBox="0 0 318 190" aria-hidden="true">
      <rect x="1" y="1" width="316" height="188" rx="12" class="vf-bg"/>
      ${shade}<g class="vf-q"><rect x="${x}" y="${y}" width="${s}" height="${s}"/><path d="M${x + s / 2} ${y}V${y + s}M${x} ${y + s / 2}H${x + s}M${x} ${y}L${x + s} ${y + s}M${x + s} ${y}L${x} ${y + s}"/></g>
      <g id="s1">${nums}<text id="t1" x="194" y="52" class="vf-t">8 eş üçgen</text></g>
      <g id="s2">${outl}<text id="t2" x="194" y="84" class="vf-t">2'si boyalı</text></g>
      <g id="s3" class="vf-step">${frac(206, 128, 2, 8)}<text x="229" y="134" class="vf-eq">=</text>${frac(258, 128, 1, 4)}<ellipse id="o3" cx="258" cy="135" rx="20" ry="27" class="vf-ink"/></g>
    </svg>`;
  }
  // a marker pops on twos when it is reached (0.6, 1.25, 1)
  const pop = (k) => k < 0 ? 0 : k < 2 ? .6 : k < 4 ? 1.25 : 1;

  // the video time v at beat time b: the first pass, the hold at the end, the glide back, the replay, the pause
  function video(b) {
    if (b < PLAY0) return 0;
    if (b < END1) return (b - PLAY0) / RATE;
    if (b < JUMP0) return 30;
    if (b < JUMP1) return mix(30, M[1], strongOut((b - JUMP0) / (JUMP1 - JUMP0)));
    if (b < REP0) return M[1];
    return Math.min(ENDS[1], M[1] + (b - REP0) / RATE);
  }

  KZ.beat({
    id: 'orta', cls: 'bo', level: 'orta', label: 'Ortaokul · Çözüm geldi', still: 9.2,
    today: 'assets/today/solution-kesir-video-light-390.jpg',
    sprites: ['kunduz-cheer-small'],
    copy: {
      eyebrow: 'Ortaokul · Çözüm geldi', title: 'Adım adım.', blue: 'Takıldığın adıma dön.',
      body: ['<b>Bugün</b> eğitmenin çözümü 30 saniyelik tek bir video.',
        '<b>Dokunuşla</b> aynı çözüm ortaokul için üç adım: takıldığın adıma dokununca video o ana gidiyor.'],
      note: 'Bugün: app.kunduz.com, test kullanıcısının "Kesir Problemleri" sohbeti ve eğitmenin çözümü, 7 Ara 2026.<br>Kunduz: procedural-film-v5 kit, Kimodo take k_big_cheer, yarım boy, açık gözler.<br>Hareket: Kunspector yorumdan kareye atlama ve timeline marker\'ları; The Architect #068 Step indicator, #007 Count-up, #085 Ripple.',
    },
    get html() {
      const SS = S(), w = SS.w * K, h = SS.h * K, left = KX - (SS.w / 2) * K, top = GROUND - 322.37 * K;
      const mk = M.map((m, i) => `<g class="mk" id="mk${i}" transform="translate(${(20 + m / 30 * 318).toFixed(1)} 256)"><circle r="8.5"/><text y="3.6" text-anchor="middle">${i + 1}</text></g>`).join('');
      const steps = XS.map((x, i) => `<g class="si" id="si${i}" transform="translate(${x} 314)"><circle class="si-ring" id="sr${i}" r="13"/><circle class="si-c" r="13"/>
          <text class="si-n" y="4.6" text-anchor="middle">${i + 1}</text><path class="si-ok" d="M-5.2 .3l3.5 3.6 6.8-7.4"/></g>`).join('');
      const segs = [0, 1].map((i) => `<rect x="${XS[i] + 13}" y="312" width="${XS[i + 1] - XS[i] - 26}" height="4" rx="2" class="seg-track"/><rect id="sg${i}" x="${XS[i] + 13}" y="312" width="0" height="4" rx="2" class="seg-fill"/>`).join('');
      const labels = [['Toplam parça', '8 üçgen'], ['Boyalı parça', '2 üçgen'], ['Oran', '2/8 = 1/4']]
        .map(([a, v], i) => `<div class="si-l" id="sl${i}" style="left:${XS[i] - 60}px"><b>${a}</b><span>${v}</span></div>`).join('');
      return KZ.UI.header + `
      <div class="note1" id="note1">Eğitmenin çözümü geldi · 3 adım</div>
      <div class="sol" id="sol" style="top:${CARD}px">
        <svg class="solline" viewBox="0 0 358 420" aria-hidden="true"><rect x="1" y="1" width="356" height="418" rx="20"/></svg>
        <div class="sol-t">Eğitmen Çözümü</div><div class="sol-time" id="time">0:00 / 0:30</div>
        <div class="sol-frame">${frameSvg()}</div>
        <svg class="tl" viewBox="0 0 358 420" aria-hidden="true">
          <rect x="20" y="270" width="318" height="6" rx="3" class="tl-track"/><rect x="20" y="270" width="0" height="6" rx="3" class="tl-fill" id="fill"/>
          ${mk}<circle cx="20" cy="273" r="7.5" class="tl-head" id="head"/>
          ${segs}${steps}<circle id="rip" cx="${XS[1]}" cy="314" r="0" class="rip"/></svg>
        ${labels}
        <div class="sol-tags"><span>Matematik</span><span>Çokgenler ve Dörtgenler</span></div>
      </div>
      <div class="count" id="count">
        <svg class="cline" viewBox="0 0 206 164" aria-hidden="true"><rect x="1" y="1" width="204" height="162" rx="18"/></svg>
        <div class="c-l">Bu hafta anladığın soru</div>
        <div class="c-num"><div class="c-roll" id="roll"><span>3</span><span>4</span></div></div><div class="c-of">/ 5</div>
        <div class="c-chip" id="chip">+1</div>
        <svg class="c-bar" viewBox="0 0 166 8" aria-hidden="true"><rect width="166" height="8" rx="4" class="tl-track"/><rect id="cbar" width="0" height="8" rx="4" class="tl-fill"/></svg>
      </div>
      <canvas class="kunduz" id="kun" width="${SS.w}" height="${SS.h}" style="left:${left.toFixed(2)}px;top:${top.toFixed(2)}px;width:${w.toFixed(2)}px;height:${h.toFixed(2)}px;transform-origin:50% ${(322.37 * K).toFixed(2)}px"></canvas>`;
    },
    init(app) {
      const q = (s) => app.querySelector(s);
      return { hdr: q('.hdr'), note1: q('#note1'), sol: q('#sol'), time: q('#time'), fill: q('#fill'), head: q('#head'),
        mk: M.map((_, i) => q('#mk' + i)), si: XS.map((_, i) => q('#si' + i)), sr: XS.map((_, i) => q('#sr' + i)), sl: XS.map((_, i) => q('#sl' + i)),
        sg: [0, 1].map((i) => q('#sg' + i)), rip: q('#rip'),
        n: TRI.map((_, i) => q('#n' + i)), t1: q('#t1'), t2: q('#t2'), o: SHADED.map((i) => q('#o' + i)), s3: q('#s3'), o3: q('#o3'),
        count: q('#count'), roll: q('#roll'), chip: q('#chip'), cbar: q('#cbar'), kun: q('#kun'),
        L: null };
    },
    render(t, s) {
      if (!s.L) { s.L = { o: s.o.map((el) => el.getTotalLength()), o3: s.o3.getTotalLength() };
        s.o.forEach((el, i) => { el.style.strokeDasharray = `${s.L.o[i]} ${s.L.o[i]}`; }); s.o3.style.strokeDasharray = `${s.L.o3} ${s.L.o3}`; }
      s.hdr.style.opacity = C((t - .75) / .3);
      { const e = outCubic((t - .85) / .4); s.note1.style.opacity = e; s.note1.style.transform = `translateY(${((1 - e) * 8).toFixed(1)}px)`; }

      const on = t >= BEAT0, b = on ? (KZ.LOOPING ? (t - BEAT0) % LOOP : Math.min(t - BEAT0, LOOP - .01)) : -1;
      const gone = on ? C((b - OUT0) / (OUT1 - OUT0)) : 0;

      // the card lands, calm (no bounce on this level)
      const land = on ? outCubic(b / .45) : 0;
      s.sol.style.opacity = (land * (1 - gone)).toFixed(3);
      s.sol.style.transform = `translateY(${((1 - land) * 30).toFixed(1)}px)`;

      // the video: playhead, time, the frame as a function of v
      const v = on ? video(b) : 0, p = v / 30;
      s.fill.setAttribute('width', (318 * p).toFixed(1)); s.head.setAttribute('cx', (20 + 318 * p).toFixed(1));
      s.time.textContent = `0:${String(Math.round(v)).padStart(2, '0')} / 0:30`;
      s.time.classList.toggle('jump', on && b >= JUMP0 && b < REP0 + .5);
      // step 1: the tutor numbers the eight triangles, on twos
      s.n.forEach((el, i) => { const k = Math.floor((v - (M[0] + i * .8)) * RATE * 24); el.style.opacity = k < 0 ? 0 : 1;
        el.style.transform = `scale(${pop(k).toFixed(2)})`; });
      s.t1.style.opacity = C((v - (M[0] + 6.4)) / 1.2);
      // step 2: the two shaded triangles are drawn round
      s.o.forEach((el, i) => { const d = inOut((v - M[1] - i * 1.6) / 3); el.style.strokeDashoffset = (s.L.o[i] * (1 - d)).toFixed(1); el.style.opacity = d > 0 ? 1 : 0; });
      s.t2.style.opacity = C((v - (M[1] + 4.5)) / 1.2);
      // step 3: 2/8 = 1/4, the answer circled
      { const k = v > M[2] + 1e-6 ? Math.floor((v - M[2]) * RATE * 24) : -1; s.s3.style.opacity = k < 0 ? 0 : k < 2 ? .5 : 1; s.s3.style.transform = `scale(${(k < 0 ? .9 : pop(k)).toFixed(3)})`; }
      { const d = inOut((v - M[2] - 2.5) / 3.5); s.o3.style.strokeDashoffset = (s.L.o3 * (1 - d)).toFixed(1); s.o3.style.opacity = d > 0 ? 1 : 0; }

      // markers on the timeline: pop when first reached; step 2's again when the jump lands on it
      M.forEach((m, i) => { const first = on ? b - (PLAY0 + m * RATE) : -1, again = i === 1 && on && b >= JUMP1 ? b - JUMP1 : -1;
        const k = Math.floor((again >= 0 ? again : first) * 24);
        s.mk[i].classList.toggle('on', first >= 0); s.mk[i].setAttribute('transform', `translate(${(20 + m / 30 * 318).toFixed(1)} 256) scale(${(first < 0 ? 1 : pop(k)).toFixed(3)})`); });

      // the step indicator (#068): watched steps keep their check; the step the playhead is in is current
      const first = on ? Math.min(30, b >= PLAY0 ? (b - PLAY0) / RATE : 0) : 0;   // how far the first pass got
      const replay = on && b >= JUMP1 && b < REP1;
      XS.forEach((_, i) => {
        const reached = first >= M[i], watched = first >= ENDS[i] && !(replay && i === 1);
        const current = (first >= M[i] && first < ENDS[i]) || (replay && i === 1);
        s.si[i].setAttribute('class', 'si ' + (current ? 'cur' : watched ? 'done' : reached ? 'cur' : 'up'));
        s.sl[i].classList.toggle('on', reached);
        // the current step's soft ring breathes
        const ph = ((b < 0 ? 0 : b) % 1.4) / 1.4; s.sr[i].setAttribute('r', current ? mix(13, 19, outCubic(ph)).toFixed(2) : 13); s.sr[i].style.opacity = current ? ((1 - ph) * .5).toFixed(3) : 0;
      });
      [0, 1].forEach((i) => { const at = PLAY0 + M[i + 1] * RATE, e = on ? ease((b - at) / .3) : 0;
        s.sg[i].setAttribute('width', ((XS[i + 1] - XS[i] - 26) * e).toFixed(1)); });

      // the tap on step 2: the app's press (.97, strong out) and a ripple (#085)
      let ps = 1, rr = 0, rop = 0;
      if (on && b >= TAP && b < TAP + .7) { const u = b - TAP;
        ps = u < .1 ? mix(1, .9, strongOut(u / .1)) : u < .18 ? .9 : mix(.9, 1, backOut((u - .18) / .3, 2));
        const w = C(u / .55); rr = mix(13, 46, outCubic(w)); rop = 1 - w; }
      s.si[1].setAttribute('transform', `translate(${XS[1]} 314) scale(${ps.toFixed(4)})`);
      s.rip.setAttribute('r', rr.toFixed(1)); s.rip.style.opacity = rop.toFixed(3);

      // the week's count sits under the card from the start (3 / 5); Kunduz comes in beside it before it counts
      { const e = on ? outCubic((b - CIN) / .45) : 0; s.count.style.opacity = (e * (1 - gone)).toFixed(3); s.count.style.transform = `translateY(${((1 - e) * 16).toFixed(1)}px)`; }
      const cin = on ? outCubic((b - IN0) / .4) : 0;
      // #007: the digit rolls 3 -> 4 (quartic out), lands in the accent with a damped kick; the bar = value / target
      const cu = on ? 1 - Math.pow(1 - C((b - COUNT0) / (LAND - COUNT0)), 4) : 0, after = on ? b - LAND : -1;
      const kick = after > 0 ? 1 + .07 * Math.exp(-7 * after) * Math.cos(15 * after) : 1;
      s.roll.style.transform = `translateY(${(-64 * cu).toFixed(2)}px) scale(${kick.toFixed(4)})`;
      s.roll.classList.toggle('land', after >= 0);
      s.cbar.setAttribute('width', (166 * (3 + cu) / 5).toFixed(1));
      { const u = on ? b - (LAND - .1) : -1, sp = u < 0 ? 0 : 1 - Math.exp(-7 * u) * Math.cos(14 * u);
        s.chip.style.opacity = C(u / .12).toFixed(3); s.chip.style.transform = `translateY(${((1 - sp) * 10).toFixed(2)}px) scale(${mix(.6, 1, sp).toFixed(4)})`; }

      // Kunduz: in with the card, holds his first frame, cheers once, fades with the loop
      const SS = S(), f = on ? Math.max(0, Math.min(SS.n - 1, Math.floor((b - CH0) * 24 + 1e-6))) : 0;
      s.kun.style.visibility = on && cin > 0 && gone < 1 ? 'visible' : 'hidden';
      s.kun.style.opacity = (cin * (1 - gone)).toFixed(3);
      s.kun.style.transform = `translateY(${((1 - cin) * 16).toFixed(1)}px)`;
      KZ.frame(s.kun, 'kunduz-cheer-small', f);
    },
  });
})();
