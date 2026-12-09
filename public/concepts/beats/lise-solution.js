// Lise · YKS, Çözüm geldi (10-12. sınıf): calm and fast, no mascot. The chat after the question was sent: the student's
// photo and a skeleton card (#069 Skeleton screen, a shine every 0.9 s). The solution arrives as a view transition (#161,
// shared element): the photo grows from its chat slot into the card's video frame in 0.6 s (cubic in-out), the skeleton
// fades over the first 62 %, the card's content in over the last 40 %. The tutor's video plays (the question, then the
// tutor writes the sign rules); at 0:12 the student taps the frame (#085 Ripple): the video pauses, a moment marker
// drops on the timeline, a circle is drawn round the line on the frame, and the comment "Burayı anlamadım" is tied to
// 0:12 (Kunspector's moment comment and drawing). A one-line answer comes on the same moment; then the net counts up
// 24,25 -> 25,50 (#007 Count-up): one wrong turned right is +1,25 net in YKS (4 wrongs cancel 1 right).
// © 2026 Ali Unal, https://github.com/alivnal
(function () {
  'use strict';
  const KZ = window.KZ, { C, mix, outCubic, inOut, backOut, strongOut } = KZ.E;
  const BEAT0 = 1.2, LOOP = 9.2;
  const CARD = 244;                                   // the card's top (app units)
  const F = { x: 36, y: CARD + 48, w: 318, h: 180 };  // the video frame, where the photo lands
  const T = { x: 286, y: 78, s: 88 };                 // the photo in the chat: a square crop of the frame's left part
  const S0 = T.s / F.h, CROP = F.w - F.h;             // its scale and the cropped width (element units)
  const VT0 = 1.2, VT1 = 1.8, SCROLL = 104;           // the solution arrives: the shared element moves (0.6 s), the chat scrolls to it
  const PLAY0 = 2.0, RATE = .12, MOMENT = 12;         // the video plays; the student's moment 0:12
  const TAP = PLAY0 + MOMENT * RATE;                  // 3.44
  const ROWS = [2.5, 6, 9.5];                         // the tutor writes a line (video s)
  const CIRC0 = TAP + .12, CIRC1 = CIRC0 + .45, COM0 = CIRC1 - .05, REP0 = COM0 + .8;
  const NET0 = REP0 + .55, CNT0 = NET0 + .3, CNT1 = CNT0 + 1.2;
  const OUT0 = 8.6, OUT1 = 8.9;
  const TAPXY = [172, 136];                           // where the finger lands on the frame (frame units)
  const fmt = (x) => x.toFixed(2).replace('.', ',');

  // the frame's content (318 x 180): the question as photographed, then the tutor's page
  const rows = ['(+2) · (+2) = +4', '(−2) · (+2) = −4', '(−2) · (−2) = +4'];
  const frame = `<div class="paper"></div>
    <div class="q" id="q"><div class="q-no">4.</div><div class="q-bars"><i style="width:250px"></i><i style="width:212px"></i><i style="width:120px"></i></div>
      <svg class="q-tab" viewBox="0 0 270 92" aria-hidden="true"><path d="M0 .75H270M0 23.5H270M0 46H270M0 68.5H270M0 91.25H270M54 0V92M108 0V92" /><text x="27" y="17">a</text><text x="81" y="17">b</text><text x="190" y="17">a · b</text>
      <text x="27" y="40">+</text><text x="81" y="40">+</text><text x="27" y="62">−</text><text x="81" y="62">+</text><text x="27" y="85">−</text><text x="81" y="85">−</text></svg></div>
    <div class="hw" id="hw">${rows.map((r, i) => `<div class="hw-r" id="r${i}" style="top:${28 + i * 46}px"><span>${r}</span></div>`).join('')}</div>
    <svg class="draw" viewBox="0 0 318 180" aria-hidden="true"><path id="circ" d="M34 122 C70 106 180 104 212 116 C236 125 231 152 186 157 C130 164 50 162 28 150 C12 140 22 122 60 114"/>
      <circle id="rip" cx="${TAPXY[0]}" cy="${TAPXY[1]}" r="0"/></svg>`;

  KZ.beat({
    id: 'lise', cls: 'bl', level: 'lise', label: 'Lise · YKS · Çözüm geldi', still: 8.8,
    today: 'assets/today/solution-sayi-kumeleri-light-390.jpg',
    sprites: [],
    copy: {
      eyebrow: 'Lise · YKS · Çözüm geldi', title: 'Tam burası.', blue: 'Anlamadığın saniyeyi işaretle.',
      body: ['<b>Bugün</b> takıldığın yeri sohbete yazarak soruyorsun.',
        '<b>Dokunuşla</b> aynı çözüm lise için hızlı ve sakin: takıldığın saniyeye dokunup çiziyorsun, cevap o ana bağlı.'],
      note: 'Bugün: app.kunduz.com, test kullanıcısının çözülmüş sorusu, Lise Matematik · Sayı Kümeleri, 7 Ara 2026.<br>Net: YKS\'de 4 yanlış 1 doğruyu götürür; bir yanlışın doğruya dönmesi +1,25 net. Sayılar örnek.<br>Hareket: Kunspector moment yorumu ve kareye çizim; The Architect #069 Skeleton screen, #161 View transition, #007 Count-up, #085 Ripple.',
    },
    get html() {
      const sk = [[20, 48, 318, 180, 12], [20, 258, 318, 6, 3], [20, 290, 230, 12, 6], [20, 312, 170, 12, 6], [20, 350, 300, 40, 10]]
        .map(([x, y, w, h, r]) => `<i style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-radius:${r}px"></i>`).join('');
      return KZ.UI.header + `
      <div class="scroll" id="scroll">
      <div class="msg" id="msg"><p>Sorunun konusunu belirledim: <b>Lise Matematik · Sayı Kümeleri</b>.</p></div>
      <div class="sol" id="sol" style="top:${CARD}px">
        <svg class="solline" viewBox="0 0 358 420" aria-hidden="true"><rect x="1" y="1" width="356" height="418" rx="20"/></svg>
        <div class="sol-t">Eğitmen Çözümü</div>
        <div class="skel" id="skel">${sk}<div class="shine" id="shine"></div></div>
        <div class="content" id="content">
          <div class="sol-time" id="time">0:00 / 0:30</div>
          <svg class="tl" viewBox="0 0 358 420" aria-hidden="true">
            <rect x="20" y="258" width="318" height="6" rx="3" class="tl-track"/><rect x="20" y="258" width="0" height="6" rx="3" class="tl-fill" id="fill"/>
            <g class="mk" id="mk" transform="translate(${(20 + MOMENT / 30 * 318).toFixed(1)} 244)"><path d="M-7 -9h14v10l-7 6-7-6z"/></g>
            <circle cx="20" cy="261" r="7.5" class="tl-head" id="head"/></svg>
          <div class="com" id="com"><span class="pill">0:12</span><b>Burayı anlamadım</b><span class="pen">+ çizim</span></div>
          <div class="rep" id="rep"><span class="who">KAI · 0:12</span><p>Eksi çarpı eksi artı: işaret iki kez döner.</p></div>
        </div>
      </div>
      <div class="net" id="net">
        <svg class="nline" viewBox="0 0 358 112" aria-hidden="true"><rect x="1" y="1" width="356" height="110" rx="18"/></svg>
        <div class="n-l">Matematik neti</div>
        <div class="n-v" id="nv">24,25</div>
        <div class="n-chip" id="chip">+1,25</div>
        <div class="n-s">Bir yanlış doğruya döndü.</div>
      </div>
      </div>
      <div class="vt" id="vt" style="left:${F.x}px;top:${F.y}px">${frame}</div>
      <div class="composer" id="composer">
        <svg viewBox="0 0 358 98" aria-hidden="true"><rect x="1" y="1" width="356" height="96" rx="12" class="ln"/>
          <circle cx="30" cy="72" r="14" class="ln"/><path d="M30 66v12M24 72h12" class="ln"/>
          <circle cx="328" cy="72" r="14" class="ln"/><path d="M328 78v-12M323 71l5-5 5 5" class="ln"/></svg>
        <div class="cmp-t">KAI'ye sor…</div>
      </div>`;
    },
    init(app) {
      const q = (s) => app.querySelector(s);
      return { hdr: q('.hdr'), scroll: q('#scroll'), composer: q('#composer'), msg: q('#msg p'), sol: q('#sol'), skel: q('#skel'), shine: q('#shine'), content: q('#content'), time: q('#time'),
        fill: q('#fill'), head: q('#head'), mk: q('#mk'), com: q('#com'), rep: q('#rep'), vt: q('#vt'), qq: q('#q'), r: [0, 1, 2].map((i) => q('#r' + i)),
        circ: q('#circ'), rip: q('#rip'), net: q('#net'), nv: q('#nv'), chip: q('#chip'), L: 0 };
    },
    render(t, s) {
      if (!s.L) { s.L = s.circ.getTotalLength(); s.circ.style.strokeDasharray = `${s.L} ${s.L}`; }
      const rise = (el, e, dy) => { el.style.opacity = e.toFixed(3); el.style.transform = `translateY(${((1 - e) * dy).toFixed(1)}px)`; };
      s.hdr.style.opacity = C((t - .75) / .3);
      const on = t >= BEAT0, b = on ? (KZ.LOOPING ? (t - BEAT0) % LOOP : Math.min(t - BEAT0, LOOP - .01)) : -1;
      const gone = on ? C((b - OUT0) / (OUT1 - OUT0)) : 0;
      // the chat: the KAI line (in again each loop), the composer stays
      rise(s.msg, on ? C(b / .35) * (1 - gone) : outCubic((t - .95) / .4), 8);
      s.composer.style.opacity = C((t - 1.05) / .4).toFixed(3);

      // the card: the skeleton first (#069, a shine every 0.9 s), then the content; both fade with the loop
      s.sol.style.opacity = ((on ? outCubic(b / .35) : C((t - 1.0) / .3)) * (1 - gone)).toFixed(3);
      const e = on ? inOut((b - VT0) / (VT1 - VT0)) : 0, u = on ? C((b - VT0) / (VT1 - VT0)) : 0;
      s.skel.style.opacity = (1 - C(u / .62)).toFixed(3);
      s.content.style.opacity = C((u - .6) / .4).toFixed(3);
      const sh = ((t % .9) / .9); s.shine.style.transform = `translateX(${mix(-140, 360, sh).toFixed(1)}px)`;

      // #161: the photo moves and grows from its chat slot into the frame; the crop opens to the frame's width
      s.scroll.style.transform = `translateY(${(-SCROLL * e).toFixed(2)}px)`;
      const sc = mix(S0, 1, e), x = mix(T.x, F.x, e), y = mix(T.y, F.y - SCROLL, e), r = mix(10, 12, e) / sc;
      s.vt.style.transform = `translate(${(x - F.x).toFixed(2)}px, ${(y - F.y).toFixed(2)}px) scale(${sc.toFixed(4)})`;
      s.vt.style.clipPath = `inset(0px ${(CROP * (1 - e)).toFixed(2)}px 0px 0px round ${r.toFixed(2)}px)`;
      s.vt.style.opacity = ((on ? C(b / .3) : C((t - .85) / .35)) * (1 - gone)).toFixed(3);

      // the video: playhead to 0:12, where it pauses; the question gives way to the tutor's page, lines written in
      const v = on ? Math.min(MOMENT, Math.max(0, (b - PLAY0) / RATE)) : 0;
      s.fill.setAttribute('width', (318 * v / 30).toFixed(1)); s.head.setAttribute('cx', (20 + 318 * v / 30).toFixed(1));
      s.time.textContent = `0:${String(Math.floor(v)).padStart(2, '0')} / 0:30`;
      s.qq.style.opacity = (1 - C((v - 1) / 1)).toFixed(3);
      s.r.forEach((el, i) => { const w = C((v - ROWS[i]) / 2); el.style.clipPath = `inset(0 ${(100 * (1 - w)).toFixed(1)}% 0 0)`; });

      // the tap at 0:12 (#085), the marker drops, the circle is drawn, the comment is tied to the moment
      const k = on ? Math.floor((b - TAP) * 24) : -1, pop = k < 0 ? 0 : k < 2 ? .6 : k < 4 ? 1.25 : 1;
      s.mk.style.opacity = k < 0 ? 0 : 1;
      s.mk.setAttribute('transform', `translate(${(20 + MOMENT / 30 * 318).toFixed(1)} ${(244 - (k < 0 ? 8 : 8 * (1 - outCubic((b - TAP) / .25)))).toFixed(1)}) scale(${pop.toFixed(3)})`);
      { const w = on ? C((b - TAP) / .5) : 0; s.rip.setAttribute('r', (w > 0 && w < 1 ? mix(4, 40, outCubic(w)) : 0).toFixed(1)); s.rip.style.opacity = (1 - w).toFixed(3); }
      { const d = on ? inOut((b - CIRC0) / (CIRC1 - CIRC0)) : 0; s.circ.style.strokeDashoffset = (s.L * (1 - d)).toFixed(1); s.circ.style.opacity = d > 0 ? 1 : 0; }
      rise(s.com, on ? outCubic((b - COM0) / .35) : 0, 10);
      rise(s.rep, on ? outCubic((b - REP0) / .35) : 0, 10);

      // the net (#007): quartic out, tabular figures, the accent and a damped kick on landing, a spring chip
      rise(s.net, (on ? outCubic((b - NET0) / .35) : 0) * (1 - gone), 14);
      const cu = on ? 1 - Math.pow(1 - C((b - CNT0) / (CNT1 - CNT0)), 4) : 0, after = on ? b - CNT1 : -1;
      s.nv.textContent = fmt(24.25 + 1.25 * cu);
      s.nv.classList.toggle('land', after >= 0);
      s.nv.style.transform = `scale(${(after > 0 ? 1 + .07 * Math.exp(-7 * after) * Math.cos(15 * after) : 1).toFixed(4)})`;
      { const w = on ? b - (CNT1 - .1) : -1, sp = w < 0 ? 0 : 1 - Math.exp(-7 * w) * Math.cos(14 * w);
        s.chip.style.opacity = C(w / .12).toFixed(3); s.chip.style.transform = `translateY(${((1 - sp) * 10).toFixed(2)}px) scale(${mix(.6, 1, sp).toFixed(4)})`; }
    },
  });
})();
