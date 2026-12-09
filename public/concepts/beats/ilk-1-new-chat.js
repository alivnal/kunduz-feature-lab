// İlkokul 1, Yeni Sohbet (4-5. sınıf). "Bugün ne çalışmak istersin?" with one big "Soru Çözüm" card. Kunduz rises from behind the
// card's top edge and holds on it (the style frame's edge peek; #011 Squash & stretch on the landing), lifts his paw with a
// dip first (#121 Anticipation), waves twice with happy squint eyes (kit face table: joy, the wave), puts the paw back and
// looks down at the card; the card takes the app's own press (scale .97, ease-strong-out) with a ripple (#085), and turns
// selected. Sprite: kunduz-wave (tools/sprites.json "wave").
// © 2026 Ali Unal, https://github.com/alivnal
(function () {
  'use strict';
  const KZ = window.KZ, { C, mix, outCubic, inCubic, backOut, strongOut } = KZ.E, K = KZ.K;
  const BEAT0 = 1.5, LOOP = 6.0, RISE = 0.45, PRESS = 2.75, OUT = 5.2;
  // the card's top edge (app units) is the ledge: the sprite's edge row sits on it, his body centred on the card
  const EDGE = 470;
  const sheet = () => KZ.S('kunduz-wave');

  KZ.beat({
    id: 'ilk.1', cls: 'b41', level: 'ilk', n: 1, label: 'Yeni Sohbet', still: 3.2,
    today: 'assets/today/new-chat-light-390.jpg',
    sprites: ['kunduz-wave'],
    copy: {
      eyebrow: 'İlkokul · Yeni Sohbet', title: 'Yeni sohbet.', blue: 'Kunduz el salladı.',
      body: ['<b>Bugün</b> ekran sade ve hazır: tek seçim, tek yazma alanı.',
        '<b>Dokunuşla</b> aynı an ilkokul için: sohbeti bir arkadaş açıyor, seçim büyük ve dokunması kolay.'],
      note: 'Bugün: app.kunduz.com ekranı, 7 Ara 2026.<br>Kunduz: procedural-film-v5 kit, Kimodo take k_sal_lean, kol katmanı N.arm.<br>Hareket: The Architect #121 Anticipation, #011 Squash &amp; stretch, #085 Ripple.',
    },
    get html() {
      const S = sheet(), w = S.w * K, h = S.h * K, left = 195 - (S.w / 2) * K, top = EDGE - S.edgeY * K;
      return KZ.UI.header + `
      <div class="greet" id="greet">Bugün ne çalışmak istersin?</div>
      <div class="kwrap" style="position:absolute;left:0;top:0;width:390px;height:${EDGE + 140}px;overflow:hidden">
        <canvas class="kunduz" id="kun" width="${S.w}" height="${S.h}" style="left:${left.toFixed(2)}px;top:${top.toFixed(2)}px;width:${w.toFixed(2)}px;height:${h.toFixed(2)}px;transform-origin:50% ${(S.edgeY * K).toFixed(2)}px"></canvas>
      </div>
      <div class="card" id="card" style="top:${EDGE}px">
        <svg class="cardline" viewBox="0 0 310 152" aria-hidden="true"><rect x="1" y="1" width="308" height="150" rx="18"/></svg>
        <svg class="c-ic" viewBox="0 0 46 46" aria-hidden="true"><rect x="2" y="2" width="42" height="42" rx="12"/><path d="M13 18.5h4.2l2.3-3.2h7l2.3 3.2H33a2 2 0 0 1 2 2V30a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2v-9.5a2 2 0 0 1 2-2z"/><circle cx="23" cy="25" r="4.2"/></svg>
        <div class="c-t">Soru Çözüm</div>
        <div class="c-s">Soru fotoğrafını paylaş, sana çözümü hazırlayalım.</div>
        <svg class="c-go" viewBox="0 0 34 34" aria-hidden="true" style="top:28px;bottom:auto"><circle cx="17" cy="17" r="15.5"/><path d="M13.5 17h8M18 12.8l4.2 4.2-4.2 4.2"/></svg>
        <svg class="ripple" viewBox="0 0 310 152" aria-hidden="true"><defs><clipPath id="cardClip"><rect x="1" y="1" width="308" height="150" rx="18"/></clipPath></defs><circle id="rip" cx="210" cy="96" r="0" clip-path="url(#cardClip)"/></svg>
      </div>
      <div class="composer" id="composer">
        <svg viewBox="0 0 358 98" aria-hidden="true"><rect x="1" y="1" width="356" height="96" rx="12" class="ln"/>
          <circle cx="30" cy="72" r="14" class="ln"/><path d="M30 66v12M24 72h12" class="ln"/>
          <circle cx="328" cy="72" r="14" class="ln dot"/><path d="M328 78v-12M323 71l5-5 5 5" class="ln"/></svg>
        <div class="cmp-t">KAI'ye sor…</div>
      </div>`;
    },
    init(app) {
      const q = (s) => app.querySelector(s);
      return { hdr: q('.hdr'), greet: q('#greet'), card: q('#card'), composer: q('#composer'), kun: q('#kun'), rip: q('#rip') };
    },
    render(t, s) {
      const S = sheet();
      s.hdr.style.opacity = C((t - .75) / .3);
      { const e = outCubic((t - .85) / .45); s.greet.style.opacity = e; s.greet.style.transform = `translateY(${((1 - e) * 14).toFixed(1)}px)`; }
      const cardIn = outCubic((t - .95) / .45);
      { const e = outCubic((t - 1.05) / .4); s.composer.style.opacity = e; s.composer.style.transform = `translateY(${((1 - e) * 10).toFixed(1)}px)`; }

      const on = t >= BEAT0, b = on ? (KZ.LOOPING ? (t - BEAT0) % LOOP : Math.min(t - BEAT0, LOOP - .01)) : -1;

      // Kunduz: rises from behind the card's edge with an overshoot, a squash as his paws land, holds; sinks at the end
      let sf = 0, ky = 170, sx = 1, sy = 1;
      if (on) {
        if (b < RISE) ky = 170 * (1 - backOut(b / RISE));
        else if (b < OUT) { ky = 0; const qq = (b - RISE) / .14; if (qq < 1) { sy = mix(.95, 1, outCubic(qq)); sx = mix(1.03, 1, outCubic(qq)); } }
        else ky = 170 * inCubic((b - OUT) / .4);
        sf = Math.max(0, Math.min(S.n - 1, Math.floor((b - RISE) * 24 + 1e-6)));
      }
      s.kun.style.visibility = on && ky < 169 ? 'visible' : 'hidden';
      const off = S.handsOff[sf] || [0, 0];
      s.kun.style.transform = `translate(${(-off[0] * K).toFixed(2)}px, ${(ky - off[1] * K).toFixed(2)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
      KZ.frame(s.kun, 'kunduz-wave', sf);

      // the card: the app's press (down to .97 in 0.1 s, ease-strong-out), a short hold, release with a bounce (#011);
      // a ripple from the touch point (#085); then it stays selected until the beat ends
      let sc = mix(.96, 1, cardIn), sel = false, rr = 0, rop = 0;
      if (on && b >= PRESS && b < OUT + .2) {
        const p = b - PRESS;
        if (p < .1) sc = mix(1, .97, strongOut(p / .1));
        else if (p < .18) sc = .97;
        else sc = mix(.97, 1, backOut((p - .18) / .32, 2.2));
        sel = p >= .18;
        const u = C(p / .55); rr = mix(6, 150, outCubic(u)); rop = 1 - u;
      }
      s.card.style.opacity = cardIn;
      s.card.style.transform = `translateY(${((1 - cardIn) * 16).toFixed(1)}px) scale(${sc.toFixed(4)})`;
      s.card.classList.toggle('sel', sel);
      s.rip.setAttribute('r', rr.toFixed(1));
      s.rip.style.opacity = rop.toFixed(3);
      s.rip.style.strokeWidth = mix(2.4, .8, 1 - rop).toFixed(2);
    },
  });
})();
