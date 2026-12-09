// İlkokul 4, Çözüm geldi (4-5. sınıf). The tutor's solution lands as a card (#123 Bounce) with one light pass over it
// (Kunspector's search field light), and plays: a playhead runs along its timeline past three moment markers
// (Kunspector's comment markers), each one popping as the solution's step appears; Kunduz watches from the card's edge and
// nods at each step (sprite kunduz-watch). The student taps "Şimdi anladım!" (the app's press, #085 Ripple): the student's
// "Çözüldü". Its blue dot grows into the KAI film's blue circle and fills the screen; on blue, Kunduz cheers (Kimodo take
// k_big_cheer, sprite kunduz-cheer) with star eyes in KAI blue (Ali, 7 Dec 2026: on this beat only), and one close-up panel
// shows the stars at a size where they read (kunduz-cheer-panel).
// © 2026 Ali Unal, https://github.com/alivnal
(function () {
  'use strict';
  const KZ = window.KZ, { C, mix, outCubic, inCubic, inOut, backOut, strongOut } = KZ.E, K = KZ.K, INK = KZ.INK;
  const BEAT0 = 1.4, LOOP = 9.4;
  const RISE_AT = 0.5, RISE = 0.45, W0 = RISE_AT + RISE;          // the watch sprite's frame 0
  const PLAY0 = 1.1, PLAY1 = 3.5, MK = [.242, .538, .833];          // the playhead; the markers land on the sprite's nods
  const PRESS = W0 + 64 / 24;                                      // his wide eyes (f64) on the tap
  const CIRC0 = PRESS + .13, CIRC1 = CIRC0 + .7;                   // the KAI circle grows
  const CH0 = 4.30;                                                // the cheer sprite's frame 0 (stars from its f22)
  const OUT0 = 8.4, OUT1 = 8.9;                                    // the circle closes back into the dot
  const EDGE = 300;                                                // the card's top edge: the ledge
  const DOT = [40, 728];                                           // the button's blue dot, the circle's centre
  const S = (n) => KZ.S(n);

  // the tutor's solution in the card's frame (318 x 176): three steps, each popping in as its marker is passed
  function frameSvg() {
    let dots = ''; for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) dots += `<circle cx="${34 + c * 15}" cy="${34 + r * 20}" r="4.6"/>`;
    return `<svg class="vf" viewBox="0 0 318 176" aria-hidden="true">
      <rect x="1" y="1" width="316" height="174" rx="12" class="vf-bg"/>
      <g class="vf-dots">${dots}</g>
      <g id="st1" class="vf-step"><path d="M20 26 h-6 v116 h6" class="vf-ink"/><text x="10" y="162" class="vf-t" text-anchor="start">6 sıra</text></g>
      <g id="st2" class="vf-step"><rect x="25" y="25" width="122" height="18" rx="9" class="vf-hl"/><text x="156" y="39" class="vf-t">her sırada 8</text></g>
      <g id="st3" class="vf-step"><text x="166" y="112" class="vf-eq">6 × 8 =</text><text x="278" y="112" class="vf-eq" text-anchor="middle">48</text><ellipse cx="278" cy="104" rx="24" ry="18" class="vf-ink"/></g>
    </svg>`;
  }
  // a marker pops on twos when the playhead reaches it (0.6, 1.25, 1), then stays filled
  const markerPop = (k) => k < 0 ? 0 : k < 2 ? .6 : k < 4 ? 1.25 : 1;
  // the panel's overlay: pride (kit reaction.js): sparkles popping on twos
  function overlay(n) {
    const d = Math.floor(n / 2), pop = KZ.panelPop(n); if (pop <= 0) return '';
    return [[22, 28, 12, 0], [156, 34, 10, 12], [28, 136, 8, -8], [152, 118, 7, 20]]
      .map(([x, y, sz, a], i) => KZ.spark(x, y, (sz * pop * ((d + i) % 2 ? .86 : 1.08)).toFixed(2), a + (d % 2) * 8)).join('');
  }

  KZ.beat({
    id: 'ilk.4', cls: 'b44', level: 'ilk', n: 4, label: 'Çözüm geldi', still: 7.0,
    today: 'assets/today/solution-carpma-feedback-light-390.jpg',
    sprites: ['kunduz-watch', 'kunduz-cheer', 'kunduz-cheer-panel'],
    copy: {
      eyebrow: 'İlkokul · Çözüm geldi', title: 'Şimdi anladım!', blue: 'Kunduz da çok sevindi.',
      body: ['<b>Bugün</b> çözüm geliyor, app ne düşündüğünü soruyor.',
        '<b>Dokunuşla</b> aynı an ilkokul için: çözüm adım adım oynuyor, anladığını tek dokunuşla söylüyor, o an kutlanıyor.'],
      note: 'Bugün: app.kunduz.com, test kullanıcısının aynı sorusu ve eğitmenin çözümü, 7 Ara 2026.<br>Kunduz: procedural-film-v5 kit, Kimodo take k_big_cheer, KAI mavisi yıldız gözler.<br>Hareket: KAI filmindeki mavi daire; Kunspector timeline marker\'ları ve ışık geçişi; The Architect #123 Bounce, #085 Ripple.',
    },
    get html() {
      const W = S('kunduz-watch'), CH = S('kunduz-cheer');
      const wl = 195 - (W.w / 2) * K, wt = EDGE - W.edgeY * K;
      const cw = CH.w * K, chh = CH.h * K, cl = 195 - cw / 2, ct = 790 - CH.h * 0.96 * K;   // his feet at y 790
      const mk = MK.map((p, i) => `<g class="mk" id="mk${i}" transform="translate(${(20 + p * 318).toFixed(1)} 238)"><circle r="8.5"/><text y="3.6" text-anchor="middle">${i + 1}</text></g>`).join('');
      return KZ.UI.header + `
      <div class="note1" id="note1">Eğitmenin çözümü geldi.</div>
      <div class="kwrap" style="position:absolute;left:0;top:0;width:390px;height:${EDGE + 100}px;overflow:hidden">
        <canvas class="kunduz" id="kun" width="${W.w}" height="${W.h}" style="left:${wl.toFixed(2)}px;top:${wt.toFixed(2)}px;width:${(W.w * K).toFixed(2)}px;height:${(W.h * K).toFixed(2)}px;transform-origin:50% ${(W.edgeY * K).toFixed(2)}px"></canvas>
      </div>
      <div class="sol" id="sol" style="top:${EDGE}px">
        <svg class="solline" viewBox="0 0 358 320" aria-hidden="true"><rect x="1" y="1" width="356" height="318" rx="20"/></svg>
        <div class="sol-t">Eğitmen Çözümü</div><div class="sol-time" id="time">0:00 / 0:30</div>
        <div class="sol-frame">${frameSvg()}</div>
        <svg class="tl" viewBox="0 0 358 270" aria-hidden="true">
          <rect x="20" y="255" width="318" height="6" rx="3" class="tl-track"/><rect x="20" y="255" width="0" height="6" rx="3" class="tl-fill" id="fill"/>
          ${mk}<circle cx="20" cy="258" r="7.5" class="tl-head" id="head"/></svg>
        <div class="sol-tags"><span>Matematik</span><span>Problemler</span></div>
        <div class="shine-clip"><div class="shine" id="shine"></div></div>
      </div>
      <div class="got" id="got">
        <svg viewBox="0 0 358 56" aria-hidden="true"><rect x="1" y="1" width="356" height="54" rx="27" class="got-line"/><circle cx="24" cy="28" r="9" class="got-dot"/></svg>
        <span>Şimdi anladım!</span>
        <svg class="ripple" viewBox="0 0 358 56" aria-hidden="true"><defs><clipPath id="gotClip"><rect x="1" y="1" width="356" height="54" rx="27"/></clipPath></defs><circle id="rip" cx="230" cy="30" r="0" clip-path="url(#gotClip)"/></svg>
      </div>
      <div class="blue" id="blueLayer">
        <div class="bl-t" id="blT">Şimdi anladım!</div>
        <div class="bl-s" id="blS">6 × 8 = 48</div>
        <canvas class="cheer" id="cheer" width="${CH.w}" height="${CH.h}" style="left:${cl.toFixed(2)}px;top:${ct.toFixed(2)}px;width:${cw.toFixed(2)}px;height:${chh.toFixed(2)}px"></canvas>
      </div>`;
    },
    init(app) {
      const q = (s) => app.querySelector(s);
      return { hdr: q('.hdr'), note1: q('#note1'), kun: q('#kun'), sol: q('#sol'), time: q('#time'), fill: q('#fill'), head: q('#head'),
        mk: [0, 1, 2].map((i) => q('#mk' + i)), st: [1, 2, 3].map((i) => q('#st' + i)), shine: q('#shine'),
        got: q('#got'), rip: q('#rip'), blue: q('#blueLayer'), blT: q('#blT'), blS: q('#blS'), cheer: q('#cheer') };
    },
    render(t, s) {
      const WS = S('kunduz-watch'), CS = S('kunduz-cheer'), PS = S('kunduz-cheer-panel');
      s.hdr.style.opacity = C((t - .75) / .3);
      { const e = outCubic((t - .85) / .4); s.note1.style.opacity = e; s.note1.style.transform = `translateY(${((1 - e) * 8).toFixed(1)}px)`; }
      { const e = outCubic((t - 1.0) / .4); s.got.style.opacity = e; }

      const on = t >= BEAT0, b = on ? (KZ.LOOPING ? (t - BEAT0) % LOOP : Math.min(t - BEAT0, LOOP - .01)) : -1;

      // the card lands with a bounce (#123) and fades before the loop starts again; one light pass over it
      const land = on ? backOut(C(b / .5), 1.6) : 0, gone = on ? C((b - 9.0) / .3) : 0;
      s.sol.style.opacity = (on ? C(b / .2) : 0) * (1 - gone);
      s.sol.style.transform = `translateY(${((1 - land) * 46).toFixed(1)}px) scale(${mix(.94, 1, land).toFixed(4)})`;
      const sp = on ? (b - .55) / .6 : -1; s.shine.style.transform = `translateX(${mix(-160, 420, inOut(C(sp))).toFixed(1)}px) skewX(-18deg)`;
      s.shine.style.opacity = sp > 0 && sp < 1 ? 1 : 0;

      // the playhead, the markers, the steps
      const p = on ? C((b - PLAY0) / (PLAY1 - PLAY0)) : 0;
      s.fill.setAttribute('width', (318 * p).toFixed(1)); s.head.setAttribute('cx', (20 + 318 * p).toFixed(1));
      const sec = Math.round(p * 30); s.time.textContent = `0:${String(sec).padStart(2, '0')} / 0:30`;
      MK.forEach((m, i) => { const k = on ? Math.floor((b - (PLAY0 + m * (PLAY1 - PLAY0))) * 24) : -1, pop = markerPop(k);
        s.mk[i].classList.toggle('on', k >= 0); s.mk[i].setAttribute('transform', `translate(${(20 + m * 318).toFixed(1)} 238) scale(${(k < 0 ? 1 : pop).toFixed(3)})`);
        s.st[i].style.opacity = k < 0 ? 0 : k < 2 ? .5 : 1; s.st[i].style.transform = `scale(${(k < 0 ? .9 : pop).toFixed(3)})`; });

      // Kunduz behind the card: rises, watches and nods (sprite), wide eyes on the tap; under the blue layer after that
      let ky = 170, sx = 1, sy = 1, wf = 0;
      if (on && b >= RISE_AT) {
        const r = b - RISE_AT;
        if (r < RISE) ky = 170 * (1 - backOut(r / RISE));
        else { ky = 0; const qq = (r - RISE) / .14; if (qq < 1) { sy = mix(.95, 1, outCubic(qq)); sx = mix(1.03, 1, outCubic(qq)); } }
        if (b > 9.0) ky = 170 * inCubic((b - 9.0) / .3);
        wf = Math.max(0, Math.min(WS.n - 1, Math.floor((b - W0) * 24 + 1e-6)));
      }
      s.kun.style.visibility = on && b >= RISE_AT && ky < 169 ? 'visible' : 'hidden';
      s.kun.style.transform = `translate(0px, ${ky.toFixed(2)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
      KZ.frame(s.kun, 'kunduz-watch', wf);

      // the tap: the app's own press (.97, ease-strong-out) and a ripple (#085)
      let gs = 1, rr = 0, rop = 0;
      if (on && b >= PRESS && b < OUT1) { const u = b - PRESS;
        gs = u < .1 ? mix(1, .97, strongOut(u / .1)) : u < .18 ? .97 : mix(.97, 1, backOut((u - .18) / .3, 2));
        const v = C(u / .5); rr = mix(6, 190, outCubic(v)); rop = 1 - v; }
      s.got.style.transform = `scale(${gs.toFixed(4)})`;
      s.rip.setAttribute('r', rr.toFixed(1)); s.rip.style.opacity = rop.toFixed(3);

      // the KAI circle: from the button's dot to the whole screen, back into the dot at the end
      const grow = on ? (b < OUT0 ? inOut((b - CIRC0) / (CIRC1 - CIRC0)) : 1 - inOut((b - OUT0) / (OUT1 - OUT0))) : 0;
      const R = grow * 960;
      s.blue.style.visibility = R > .5 ? 'visible' : 'hidden';
      s.blue.style.clipPath = `circle(${R.toFixed(1)}px at ${DOT[0]}px ${DOT[1]}px)`;
      { const e = on ? outCubic((b - (CIRC1 - .1)) / .45) * (1 - C((b - OUT0) / .3)) : 0;
        s.blT.style.opacity = e; s.blT.style.transform = `translateY(${((1 - e) * 16).toFixed(1)}px)`;
        s.blS.style.opacity = (e * .72).toFixed(3); }
      const cf = on ? Math.max(0, Math.min(CS.n - 1, Math.floor((b - CH0) * 24 + 1e-6))) : 0;
      s.cheer.style.visibility = on && b >= CH0 - .05 ? 'visible' : 'hidden';
      KZ.frame(s.cheer, 'kunduz-cheer', cf);

      // the panel: the stars close up, cheer frames 22-38 (in 0.7, 1.06, 1; out 0.9, 0.55)
      const n = cf - 22, m = 38 - cf, show = on && b >= CH0 && b < OUT0 && n >= 0 && m >= 0;
      KZ.panel(show, n, m, 'kunduz-cheer-panel', Math.max(0, Math.min(PS.n - 1, cf - PS.first)), overlay);
    },
  });
})();
