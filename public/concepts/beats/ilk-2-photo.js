// İlkokul 2, Soru Sor, fotoğraf geldi (4-5. sınıf): the approved style frame (../style-frame/frame.js, 7 Dec 2026), unchanged in look
// and timing, moved into the module. Kunduz rises from behind the dialog's edge and holds on it (#121 Anticipation, #011
// Squash & stretch), the photo is tossed in and lands (#123 Bounce, #011, #003 Burst), his eyes go wide (kit face key
// 'wide' in the sprite) and one manga panel pops (kit reaction.js timing), then he turns to the photo.
// © 2026 Ali Unal, https://github.com/alivnal
(function () {
  'use strict';
  const KZ = window.KZ, { C, mix, outCubic, inCubic, backOut } = KZ.E, K = KZ.K, BLUE = KZ.BLUE, INK = KZ.INK;
  const BEAT0 = 1.7, LOOP = 6.0, RISE = 0.45, LAND = RISE + 24 / 24, OUT = 5.2;   // the photo lands on the sprite's frame 24

  // the panel's overlay: "!" and three sparkles, popping on twos
  function overlay(n) {
    const d = Math.floor(n / 2), pop = KZ.panelPop(n); let s = '';
    if (pop > 0) { const wob = d % 2 ? 1 : -1;
      s += `<g transform="translate(${156 + wob} ${66}) rotate(${6 + wob * 4}) scale(${pop})"><text x="0" y="0" text-anchor="middle" font-family="Inter, sans-serif" font-weight="850" font-size="54" fill="${INK}" stroke="#fff" stroke-width="5" paint-order="stroke" style="font-variation-settings:'wght' 850">!</text></g>`;
      s += [[24, 30, 11, 0], [26, 128, 7, 14], [150, 100, 6, -10]].map(([x, y, sz, a], i) => KZ.spark(x, y, (sz * pop * ((d + i) % 2 ? .86 : 1.08)).toFixed(2), a + (d % 2) * 8)).join(''); }
    return s;
  }
  // burst lines round the landed photo (drop box units 310 x 388; the photo's centre 155, 194)
  function burst(k) {
    if (k < 1 || k > 5) return '';
    const len = [0, .5, 1, 1, .6, .35][k] * 16, out = [0, 0, 0, 6, 11, 14][k], op = k >= 5 ? .45 : 1; let s = '';
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8, cx = Math.cos(a), cy = Math.sin(a);
      const x0 = 155 + cx * (136 + out), y0 = 194 + cy * (106 + out);
      s += `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} l${(cx * len).toFixed(1)} ${(cy * len).toFixed(1)}" opacity="${op}"/>`; }
    return s;
  }

  KZ.beat({
    id: 'ilk.2', cls: 'b42', level: 'ilk', n: 2, label: 'Soru Sor, fotoğraf geldi', still: 3.35,
    today: 'assets/today/ask-photo-light-390.jpg',
    sprites: ['peek', 'panel'],
    copy: {
      eyebrow: 'İlkokul · Soru Sor', title: 'Fotoğraf geldi.', blue: 'Kunduz da merak etti.',
      body: ['<b>Bugün</b> akış çalışıyor: fotoğraf yükleniyor, soru yola çıkıyor.', '<b>Dokunuşla</b> aynı an ilkokul için: soruyu biri karşılıyor.'],
      note: 'Bugün: app.kunduz.com ekranı, 7 Ara 2026.<br>Kunduz: procedural-film-v5 kit, Kimodo take k_sal_lean.<br>Hareket: The Architect #121 Anticipation, #123 Bounce, #011 Squash &amp; stretch, #003 Burst.',
    },
    html: KZ.UI.header + `
      <canvas class="kunduz" id="kun" width="425" height="400"></canvas>
      <div class="sheet" id="sheet">
        <svg class="sheetline" viewBox="0 0 358 580" aria-hidden="true"><rect x="1" y="1" width="356" height="578" rx="22"/></svg>
        <div class="sh-title">Soru Sor</div>
        <svg class="sh-close" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg>
        <div class="sh-sub">Soru fotoğrafını paylaş, sana çözümü hazırlayalım.</div>
        <div class="drop">
          <svg class="dropline" viewBox="0 0 310 388" aria-hidden="true"><rect id="dropRect" x="1" y="1" width="308" height="386" rx="16"/></svg>
          <div class="drop-in" id="dropIn">
            <svg class="ic-img" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="9" cy="9" r="2"/><path d="M3.5 16.5l4.6-4.6a2 2 0 0 1 2.8 0L19.5 20.5M14 15.5l1.4-1.4a2 2 0 0 1 2.8 0l2.3 2.3"/></svg>
            <div class="d1"><b>Fotoğraf yükle</b> veya sürükle bırak</div>
            <div class="d2">Panodan yapıştır: Cmd/Ctrl + V</div>
            <div class="d3">Fotoğraf Seç</div>
          </div>
          <svg class="burst" id="burst" viewBox="0 0 310 388" aria-hidden="true"></svg>
        </div>
        <div class="arrived" id="arrived"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8"/></svg>Fotoğraf geldi</div>
      </div>` + KZ.UI.photo('photo'),
    init(app) {
      const q = (s) => app.querySelector(s);
      return { hdr: q('.hdr'), sheet: q('#sheet'), dropIn: q('#dropIn'), dropRect: q('#dropRect'), arrived: q('#arrived'),
        kun: q('#kun'), photo: q('#photo'), burstEl: q('#burst'), lastBurst: -1 };
    },
    render(t, s) {
      const SP = KZ.S('peek');
      s.hdr.style.opacity = C((t - .75) / .3);
      { const e = outCubic((t - .85) / .4); s.sheet.style.opacity = e; s.sheet.style.transform = `translateY(${((1 - e) * 30).toFixed(1)}px) scale(${mix(.96, 1, e).toFixed(4)})`; }

      const on = t >= BEAT0, b = on ? (KZ.LOOPING ? (t - BEAT0) % LOOP : Math.min(t - BEAT0, LOOP - .01)) : -1;
      const intro = C((t - 1.15) / .3);
      const gone = on ? (b < OUT ? C((b - (LAND - .42)) / .18) : 1 - C((b - OUT - .1) / .3)) : 0;
      s.dropIn.style.opacity = (intro * (1 - gone)).toFixed(3);
      const solid = on ? (b < OUT ? outCubic((b - LAND) / .2) : 1 - C((b - OUT) / .3)) : 0;
      s.dropRect.style.strokeDasharray = `7 ${(6 * (1 - solid)).toFixed(2)}`;
      s.dropRect.style.stroke = solid > .5 ? BLUE : '';
      s.dropRect.style.fill = solid > .5 ? '#eaf3ff' : '';
      s.arrived.style.opacity = on ? (b < OUT ? outCubic((b - LAND - .17) / .28) : 1 - C((b - OUT) / .25)) : 0;
      s.arrived.style.transform = `translateY(${on && b < OUT ? ((1 - outCubic((b - LAND - .17) / .28)) * 6).toFixed(2) : 0}px)`;

      // Kunduz: rises from behind the edge (overshoot), a squash as he lands on his paws, sinks back at the end
      let sf = 0, ky = 170, sx = 1, sy = 1;
      if (on) {
        if (b < RISE) ky = 170 * (1 - backOut(b / RISE));
        else if (b < OUT) { ky = 0; const qq = (b - RISE) / .14; if (qq < 1) { sy = mix(.95, 1, outCubic(qq)); sx = mix(1.03, 1, outCubic(qq)); } }
        else ky = 170 * inCubic((b - OUT) / .4);
        sf = Math.max(0, Math.min(SP.n - 1, Math.floor((b - RISE) * 24 + 1e-6)));
      }
      s.kun.style.visibility = on && ky < 169 ? 'visible' : 'hidden';
      const off = SP.handsOff[sf] || [0, 0];
      s.kun.style.transform = `translate(${(-off[0] * K).toFixed(2)}px, ${(ky - off[1] * K).toFixed(2)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
      KZ.frame(s.kun, 'peek', sf);

      // the photo: tossed in from below, lands in the drop zone (squash, bounce), leaves at the end of the beat
      if (on && b >= LAND - .45 && b < OUT + .35) {
        s.photo.style.visibility = 'visible';
        let x = 0, y = 0, r = -4, sc = 1, qx = 1, qy = 1, op = 1;
        if (b < LAND) { const u = (b - (LAND - .45)) / .45;
          x = mix(-60, 0, outCubic(u)); y = (1 - u) * (1 - u) * 420 + 2 * u * (1 - u) * (-200);
          r = mix(16, -4, outCubic(u)); sc = mix(.9, 1, u); }
        else { const k = Math.floor((b - LAND) * 24 + 1e-6);
          const SQ = [[1.07, .9, 4], [1.03, .96, 2], [.98, 1.03, -3], [1, 1.01, -1]];
          if (k < SQ.length) { qx = SQ[k][0]; qy = SQ[k][1]; y = SQ[k][2]; }
          if (b > OUT) { const u = C((b - OUT) / .3); op = 1 - u; y = -14 * u; } }
        s.photo.style.opacity = op;
        s.photo.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${r.toFixed(2)}deg) scale(${(sc * qx).toFixed(4)}, ${(sc * qy).toFixed(4)})`;
      } else s.photo.style.visibility = 'hidden';
      const bk = on && b >= LAND ? Math.floor((b - LAND) * 24 + 1e-6) : -1;
      if (bk !== s.lastBurst) { s.burstEl.innerHTML = burst(bk); s.lastBurst = bk; }

      // the panel: sprite frames 25-41 of the peek clock (in 0.7, 1.06, 1; out 0.9, 0.55)
      const n = sf - 25, m = 41 - sf, show = on && b >= RISE && n >= 0 && m >= 0 && b < OUT;
      const PS = KZ.S('panel');
      KZ.panel(show, n, m, 'panel', Math.max(0, Math.min(PS.n - 1, sf - PS.first)), overlay);
    },
  });
})();
