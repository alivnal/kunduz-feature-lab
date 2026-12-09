// İlkokul 3, Bekleme (4-5. sınıf). The chat after the question was sent: the student's photo, KAI's two lines (the app's own
// pattern: "Sorunun konusunu belirledim", "Sorunu en uygun eğitmene ilettim"), and a status card with the app's own states
// "Uygun eğitmen aranıyor" -> "Eğitmen sorunu çözüyor" over a skeleton (#069 Skeleton screen; a pulse dot, #125 Pulse).
// Kunduz holds on the status card's edge and mostly holds: he looks up at the photo, blinks, reads the status, and gives
// one small nod with a short squint when the tutor is found, as a line avatar pops in (#123 Bounce). A hold, never
// constant motion. Sprite: kunduz-wait (tools/sprites.json "wait").
// © 2026 Ali Unal, https://github.com/alivnal
(function () {
  'use strict';
  const KZ = window.KZ, { C, mix, outCubic, inCubic, backOut } = KZ.E, K = KZ.K;
  const BEAT0 = 1.7, LOOP = 7.0, RISE = 0.45, OUT = 6.3;
  const FOUND = RISE + 84 / 24;   // the sprite's nod (frame 85) lands on the status change
  const EDGE = 520;               // the status card's top edge: the ledge
  const sheet = () => KZ.S('kunduz-wait');

  KZ.beat({
    id: 'ilk.3', cls: 'b43', level: 'ilk', n: 3, label: 'Bekleme', still: 5.9,
    today: 'assets/today/waiting-searching-carpma-light-390.jpg',
    today2: 'assets/today/waiting-solving-carpma-light-390.jpg',   // the same chat a minute later: "Eğitmen sorunu çözüyor"
    sprites: ['kunduz-wait'],
    copy: {
      eyebrow: 'İlkokul · Bekleme', title: 'Az kaldı.', blue: 'Kunduz seninle bekliyor.',
      body: ['<b>Bugün</b> bekleme net: durum yazıyor, eğitmen aranıyor.',
        '<b>Dokunuşla</b> aynı bekleme ilkokul için: soruya biri bakıyor, eğitmen bulununca başını sallıyor.'],
      note: 'Bugün: app.kunduz.com, test kullanıcısının aynı sorusu, 7 Ara 2026.<br>Kunduz: procedural-film-v5 kit, Kimodo take k_sal_lean, kafa ve göz katmanı.<br>Hareket: The Architect #069 Skeleton screen, #125 Pulse, #123 Bounce.',
    },
    get html() {
      const S = sheet(), w = S.w * K, h = S.h * K, left = 195 - (S.w / 2) * K, top = EDGE - S.edgeY * K;
      const bars = [[0, 0, 314, 64, 10], [0, 76, 220, 10, 5], [0, 96, 150, 10, 5]].map(([x, y, ww, hh, r]) => `<i style="left:${x}px;top:${y}px;width:${ww}px;height:${hh}px;border-radius:${r}px"></i>`).join('');
      return KZ.UI.header + `
      <div class="qthumb" id="qthumb">${KZ.UI.photo('qphoto')}</div>
      <div class="msg" id="msg">
        <p>Sorunun konusunu belirledim: <b>Matematik · Problemler</b>.</p>
        <p>Sorunu en uygun eğitmene ilettim. Çözüm gelince haber vereceğim.</p>
      </div>
      <div class="kwrap" style="position:absolute;left:0;top:0;width:390px;height:${EDGE + 150}px;overflow:hidden">
        <canvas class="kunduz" id="kun" width="${S.w}" height="${S.h}" style="left:${left.toFixed(2)}px;top:${top.toFixed(2)}px;width:${w.toFixed(2)}px;height:${h.toFixed(2)}px;transform-origin:50% ${(S.edgeY * K).toFixed(2)}px"></canvas>
      </div>
      <div class="status" id="status" style="top:${EDGE}px">
        <svg class="stline" viewBox="0 0 358 186" aria-hidden="true"><rect x="1" y="1" width="356" height="184" rx="18"/></svg>
        <div class="st-row">
          <svg class="st-dot" id="dot" viewBox="0 0 18 18" aria-hidden="true"><circle class="ring" id="ring" cx="9" cy="9" r="5"/><circle cx="9" cy="9" r="4.5"/></svg>
          <svg class="st-av" id="av" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="13"/><circle cx="14" cy="11.2" r="3.6" style="fill:none"/><path d="M7.8 21.4c1.3-3 3.6-4.4 6.2-4.4s4.9 1.4 6.2 4.4"/></svg>
          <div class="st-t" id="st1">Uygun eğitmen aranıyor</div>
          <div class="st-t" id="st2" style="opacity:0">Eğitmen sorunu çözüyor</div>
        </div>
        <div class="skel" aria-label="Eğitmen çözümü yükleniyor">${bars}<div class="shine" id="shine"></div></div>
      </div>
      <div class="composer" id="composer">
        <svg viewBox="0 0 358 98" aria-hidden="true"><rect x="1" y="1" width="356" height="96" rx="12" class="ln"/>
          <circle cx="30" cy="72" r="14" class="ln"/><path d="M30 66v12M24 72h12" class="ln"/>
          <circle cx="328" cy="72" r="14" class="ln"/><path d="M328 78v-12M323 71l5-5 5 5" class="ln"/></svg>
        <div class="cmp-t">Eğitmen yanıtı bekleniyor…</div>
      </div>`;
    },
    init(app) {
      const q = (s) => app.querySelector(s);
      return { hdr: q('.hdr'), thumb: q('#qthumb'), ps: [...app.querySelectorAll('#msg p')], status: q('#status'), composer: q('#composer'),
        kun: q('#kun'), dot: q('#dot'), ring: q('#ring'), av: q('#av'), st1: q('#st1'), st2: q('#st2'), shine: q('#shine') };
    },
    render(t, s) {
      const S = sheet();
      const rise = (el, d, dy) => { const e = outCubic((t - d) / .45); el.style.opacity = e; el.style.transform = (el._base || '') + ` translateY(${((1 - e) * dy).toFixed(1)}px)`; };
      s.hdr.style.opacity = C((t - .75) / .3);
      { const e = outCubic((t - .85) / .45); s.thumb.style.opacity = e; s.thumb.style.transform = `scale(${mix(.56, .62, e).toFixed(4)})`; }
      s.ps.forEach((p, i) => rise(p, .98 + i * .14, 10));
      rise(s.status, 1.1, 16); rise(s.composer, 1.2, 10);

      const on = t >= BEAT0, b = on ? (KZ.LOOPING ? (t - BEAT0) % LOOP : Math.min(t - BEAT0, LOOP - .01)) : -1;

      // Kunduz: rises from behind the status card, holds; sinks at the end of the loop
      let sf = 0, ky = 170, sx = 1, sy = 1;
      if (on) {
        if (b < RISE) ky = 170 * (1 - backOut(b / RISE));
        else if (b < OUT) { ky = 0; const qq = (b - RISE) / .14; if (qq < 1) { sy = mix(.95, 1, outCubic(qq)); sx = mix(1.03, 1, outCubic(qq)); } }
        else ky = 170 * inCubic((b - OUT) / .4);
        sf = Math.max(0, Math.min(S.n - 1, Math.floor((b - RISE) * 24 + 1e-6)));
      }
      s.kun.style.visibility = on && ky < 169 ? 'visible' : 'hidden';
      s.kun.style.transform = `translate(0px, ${ky.toFixed(2)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
      KZ.frame(s.kun, 'kunduz-wait', sf);

      // the status: searching (a pulse dot, #125) until FOUND, then "solving" with a line avatar that pops in (#123);
      // back to searching as the loop ends
      const found = on && b >= FOUND && b < OUT + .2 ? (b - FOUND) : -1;
      const sw = found < 0 ? 0 : C(found / .25);
      s.st1.style.opacity = (1 - sw).toFixed(3); s.st1.style.transform = `translateY(${(-6 * sw).toFixed(1)}px)`;
      s.st2.style.opacity = sw.toFixed(3); s.st2.style.transform = `translateY(${(6 * (1 - sw)).toFixed(1)}px)`;
      if (KZ.shot2) KZ.shot2.style.opacity = (C((t - .6) / .35) * sw).toFixed(3);   // Bugün changes state at the same moment
      const ph = (t % 1.2) / 1.2;   // the pulse: a ring grows and fades every 1.2 s
      s.ring.setAttribute('r', mix(4.5, 9.5, outCubic(ph)).toFixed(2)); s.ring.style.opacity = ((1 - ph) * .7).toFixed(3);
      s.dot.style.opacity = (1 - sw).toFixed(3);
      const pop = found < 0 ? 0 : backOut(C(found / .32), 2.4);
      s.av.style.opacity = C(found / .12).toFixed(3); s.av.style.transform = `scale(${pop.toFixed(4)})`;
      // the skeleton's light sweep (#069): calm, one pass every 1.8 s
      const sh = (t % 1.8) / 1.8; s.shine.style.transform = `translateX(${mix(-140, 334, E2(sh)).toFixed(1)}px)`;
    },
  });
  function E2(x) { return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
})();
