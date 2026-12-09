// The module's timing for Kunduz's takes and the card motions (beats.ts). © 2026 Ali Unal, https://github.com/alivnal
import { describe, expect, it } from "vitest";
import { ASK, askAt, backOut, beatStep, burstAt, f24, FRAME_MS, hash01, IDLE, idleEvent, idleFrame, inOut, p24, WAVE_MS, waving, welcomeFrame, welcomeStart, welcomeWave, landAt, landFor, landKeyframes, markerPop, markerPopKeyframes, mixBox, motionClock, PEEK_HANDS, panelAt, panelPop, peekFrame, peekPose, rippleAt, SETTLE_MS, SHARE_FADE_MS, SHARE_MS, shareAt, tickClock, tossAt, waitFrame, WATCH, watchFrame } from "./beats";

describe("wait take (ilk.3)", () => {
  it("plays to frame 81 and holds it while the tutor is being looked for", () => {
    expect(waitFrame(1000, 1000, null)).toBe(0);
    expect(waitFrame(1000 + 40 * FRAME_MS, 1000, null)).toBeCloseTo(40);
    expect(waitFrame(1000 + 40.4 * FRAME_MS, 1000, null)).toBeCloseTo(40.4);
    expect(waitFrame(1000 + 81 * FRAME_MS, 1000, null)).toBeCloseTo(81);
    expect(waitFrame(1000 + 30_000, 1000, null)).toBe(81);
  });

  it("shows frame 84 the moment the tutor is found, the nod's peak (85) a frame later, then holds 99", () => {
    // found early, mid look-up, and late, after the hold
    for (const found of [1600, 9000]) {
      expect(waitFrame(found, 1000, found)).toBe(84);
      expect(waitFrame(found + FRAME_MS, 1000, found)).toBeCloseTo(85);
      expect(waitFrame(found + 15 * FRAME_MS, 1000, found)).toBe(99);
      expect(waitFrame(found + 10_000, 1000, found)).toBe(99);
    }
  });

  it("holds the last frame on a page that opened on a question already being solved", () => {
    expect(waitFrame(1000, 1000, -Infinity)).toBe(99);
  });
});

describe("watch take (ilk.4)", () => {
  it("looks down and holds frame 15 until a nod is cued", () => {
    expect(watchFrame(0, 0, [])).toBe(0);
    expect(watchFrame(15 * FRAME_MS, 0, [])).toBeCloseTo(15);
    expect(watchFrame(60_000, 0, [])).toBe(15);
  });

  it("puts each nod's peak (17, 34, 51) on its marker's moment, two frames of lead, three of tail, then holds", () => {
    WATCH.nods.forEach((peak, k) => {
      const at = 10_000 + k * 8000;
      const nods = [{ k, at }];
      expect(watchFrame(at - 3 * FRAME_MS, 0, nods)).toBe(15);
      expect(watchFrame(at - 2 * FRAME_MS, 0, nods)).toBeCloseTo(peak - 2);
      expect(watchFrame(at - FRAME_MS, 0, nods)).toBeCloseTo(peak - 1);
      expect(watchFrame(at, 0, nods)).toBeCloseTo(peak);
      expect(watchFrame(at + 3 * FRAME_MS, 0, nods)).toBeCloseTo(peak + 3);
      expect(watchFrame(at + 5000, 0, nods)).toBe(peak + 3);
    });
  });

  it("follows the latest cued nod and ignores one not started yet", () => {
    const nods = [{ k: 0, at: 3000 }, { k: 1, at: 11_000 }];
    expect(watchFrame(8000, 0, nods)).toBe(20);
    expect(watchFrame(11_000, 0, nods)).toBeCloseTo(34);
  });
});

describe("markers and nod cues while playing (beatStep)", () => {
  const B = [3, 11, 19];
  it("cues a nod up to CUE_S ahead, once, and pops the marker at the crossing", () => {
    const cued: boolean[] = [];
    expect(beatStep(B, 2.6, 2.7, true, cued)).toEqual({ pop: [], cue: [] });
    const a = beatStep(B, 2.7, 2.8333, true, cued);
    expect(a.pop).toEqual([]);
    expect(a.cue).toHaveLength(1);
    expect(a.cue[0].k).toBe(0);
    expect(a.cue[0].ahead).toBeCloseTo(0.1667, 3);
    expect(beatStep(B, 2.8333, 2.9667, true, cued).cue).toEqual([]);
    expect(beatStep(B, 2.9667, 3.0, true, cued)).toEqual({ pop: [0], cue: [] });
    expect(beatStep(B, 3.0, 3.0333, true, cued)).toEqual({ pop: [], cue: [] });
  });

  it("cues at the crossing when no frame came inside the window", () => {
    const cued: boolean[] = [];
    expect(beatStep(B, 10.5, 11.1, true, cued)).toEqual({ pop: [1], cue: [{ k: 1, ahead: 0 }] });
  });

  it("does nothing on a seek, a scrub or while paused, and cues again after going back", () => {
    const cued: boolean[] = [];
    expect(beatStep(B, 0, 12, false, cued)).toEqual({ pop: [], cue: [] });
    expect(beatStep(B, 12, 12.0333, true, cued)).toEqual({ pop: [], cue: [] });
    beatStep(B, 2.8, 2.9, true, cued);
    expect(cued[0]).toBe(true);
    beatStep(B, 2.9, 0, false, cued);
    expect(cued[0]).toBe(false);
    expect(beatStep(B, 2.79, 2.81, true, cued).cue.map((c) => c.k)).toEqual([0]);
  });
});

describe("marker pop", () => {
  it("pops on twos at 24 fps: .6, 1.25, 1", () => {
    expect([0, 1, 2, 3, 4, 5].map((k) => markerPop(k * FRAME_MS + 1))).toEqual([0.6, 0.6, 1.25, 1.25, 1, 1]);
    expect(markerPop(-5)).toBe(1);
  });

  it("as keyframes: the same values, each held to the next", () => {
    const k = markerPopKeyframes();
    expect(k.map((x) => x.transform)).toEqual(["scale(0.6)", "scale(0.6)", "scale(1.25)", "scale(1.25)", "scale(1)"]);
    expect(k.every((x) => x.easing === "step-end")).toBe(true);
    expect(k[k.length - 1].offset).toBe(1);
  });
});

describe("#123 Bounce", () => {
  it("lands from 46 px and .94, overshoots up past its place, ends still; fades in over 0.2 s", () => {
    expect(landAt(0)).toEqual({ y: 46, scale: 0.94, opacity: 0 });
    expect(landAt(100).opacity).toBeCloseTo(0.5);
    const ys = Array.from({ length: 51 }, (_, i) => landAt(i * 10).y);
    expect(Math.min(...ys)).toBeLessThan(-2);
    expect(Math.max(...Array.from({ length: 51 }, (_, i) => landAt(i * 10).scale))).toBeGreaterThan(1);
    expect(landAt(500)).toEqual({ y: 0, scale: 1, opacity: 1 });
  });

  it("as keyframes: from the start pose to rest, offsets rising to 1", () => {
    const k = landKeyframes();
    expect(k[0]).toMatchObject({ offset: 0, opacity: 0, transform: "translateY(46.00px) scale(0.9400)" });
    expect(k[k.length - 1]).toMatchObject({ offset: 1, opacity: 1, transform: "translateY(0.00px) scale(1.0000)" });
    k.forEach((x, i) => i && expect(x.offset!).toBeGreaterThan(k[i - 1].offset!));
  });
});

describe("#085 Ripple", () => {
  it("grows from 6 to 150 px, fades and thins over 0.55 s, then is gone", () => {
    expect(rippleAt(0)).toEqual({ r: 6, opacity: 1, stroke: 2.4 });
    const mid = rippleAt(275)!;
    expect(mid.r).toBeGreaterThan(120);
    expect(mid.opacity).toBeCloseTo(0.5);
    expect(rippleAt(549)!.r).toBeCloseTo(150, 0);
    expect(rippleAt(550)).toBeNull();
    expect(rippleAt(-1)).toBeNull();
  });

  it("frames are whole 24 fps steps", () => {
    expect(f24(0)).toBe(0);
    expect(f24(FRAME_MS)).toBe(1);
    expect(f24(FRAME_MS - 0.5)).toBe(0);
  });

  it("a sprite's page frame is fractional (its 60 fps sheet steps between whole frames)", () => {
    expect(p24(0)).toBe(0);
    expect(p24(FRAME_MS)).toBeCloseTo(1);
    expect(p24(1000 / 60)).toBeCloseTo(0.4);
    expect(p24(1000)).toBeCloseTo(24);
  });
});

describe("#161 View transition (Lise · YKS, C1)", () => {
  it("moves on a cubic in-out over 0.6 s", () => {
    expect(SHARE_MS).toBe(600);
    expect(inOut(0)).toBe(0);
    expect(inOut(0.5)).toBeCloseTo(0.5);
    expect(inOut(1)).toBe(1);
    expect(inOut(0.25)).toBeCloseTo(0.0625);
    expect(shareAt(0).e).toBe(0);
    expect(shareAt(300).e).toBeCloseTo(0.5);
    expect(shareAt(600).e).toBe(1);
    expect(shareAt(5000).e).toBe(1);
  });

  it("fades the skeleton over the first 62 % and brings the content in over the last 40 %", () => {
    expect(shareAt(0)).toMatchObject({ skel: 1, body: 0, frame: 0, fly: 1, radius: 8 });
    expect(shareAt(0.31 * SHARE_MS).skel).toBeCloseTo(0.5);
    expect(shareAt(0.62 * SHARE_MS).skel).toBeCloseTo(0);
    expect(shareAt(0.6 * SHARE_MS).body).toBeCloseTo(0);
    expect(shareAt(0.8 * SHARE_MS).body).toBeCloseTo(0.5);
    expect(shareAt(SHARE_MS)).toMatchObject({ skel: 0, body: 1, frame: 1, fly: 1, radius: 12 });
  });

  it("shows the frame from the landing; the copy fades off it over 0.12 s", () => {
    expect(shareAt(SHARE_MS - 1).frame).toBe(0);
    expect(shareAt(SHARE_MS + SHARE_FADE_MS / 2).fly).toBeCloseTo(0.5);
    expect(shareAt(SHARE_MS + SHARE_FADE_MS).fly).toBe(0);
  });

  it("the copy's box goes from the photo to the frame", () => {
    const a = { x: 226, y: 80, w: 148, h: 103 }, b = { x: 32, y: 120, w: 326, h: 183.4 };
    expect(mixBox(a, b, 0)).toEqual(a);
    expect(mixBox(a, b, 1)).toEqual(b);
    expect(mixBox(a, b, 0.5)).toEqual({ x: 129, y: 100, w: 237, h: 143.2 });
  });
});

describe("the transition's clock", () => {
  const run = (times: number[]) => { let c = motionClock(); return times.map((n) => (c = tickClock(c, n))).map((c) => (c.on ? c.t : null)); };
  it("starts on the first frame that follows the one before within 50 ms", () => {
    expect(run([1000, 1016.7, 1033.3, 1050])).toEqual([null, 0, 16.6, 33.3].map((x) => (x == null ? null : expect.closeTo(x, 1))));
  });
  it("waits out a mount stall instead of skipping the motion", () => {
    // a frame, then the Player's mount holds the thread 100 ms, then smooth frames again
    expect(run([1000, 1100, 1116.7, 1133.3])).toEqual([null, null, 0, expect.closeTo(16.6, 1)]);
  });
  it("a later stall adds at most 50 ms", () => {
    expect(run([0, 16, 32, 532, 548])).toEqual([null, 0, 16, 16 + SETTLE_MS, 16 + SETTLE_MS + 16]);
  });
  it("runs on a phone that is slow throughout (20 fps from the fourth frame)", () => {
    expect(run([0, 50, 100, 150, 200, 250])).toEqual([null, null, null, 0, 50, 100]);
  });
});

describe("ilk.2, Soru Sor, fotoğraf geldi (C3)", () => {
  const K = 0.5 / 0.7795;
  it("rises from behind the dialog's edge with an overshoot, then a squash on his paws", () => {
    expect(ASK.hide * K).toBeCloseTo(170);
    expect(peekPose(-1)).toMatchObject({ y: ASK.hide, shown: false });
    expect(peekPose(0)).toMatchObject({ y: ASK.hide, shown: false });
    expect(peekPose(ASK.rise / 2).y).toBeCloseTo(ASK.hide * (1 - backOut(0.5)));
    // the back-out takes him above the edge before he settles on it
    expect(Math.min(...Array.from({ length: 45 }, (_, i) => peekPose(i * 10).y))).toBeLessThan(0);
    expect(peekPose(ASK.rise)).toEqual({ y: 0, sx: 1.03, sy: 0.95, shown: true });
    expect(peekPose(ASK.rise + ASK.squash)).toEqual({ y: 0, sx: 1, sy: 1, shown: true });
    expect(peekPose(9000)).toEqual({ y: 0, sx: 1, sy: 1, shown: true });
  });

  it("sinks back behind the edge over 0.4 s and hides", () => {
    expect(peekPose(9000, 0).y).toBe(0);
    expect(peekPose(9000, ASK.sink / 2).y).toBeCloseTo(ASK.hide / 8);
    expect(peekPose(9000, ASK.sink)).toMatchObject({ y: ASK.hide, shown: false });
  });

  it("holds frames 0-23 on the edge; the photo lands on frame 24, then 25 (wide eyes) and on to 71", () => {
    expect(peekFrame(0, null)).toBe(0);
    expect(peekFrame(11 * FRAME_MS, null)).toBeCloseTo(11);
    expect(peekFrame(30_000, null)).toBe(23);
    for (const land of [500, 5000]) {
      expect(peekFrame(land - 1, land)).toBeCloseTo(Math.min(23, p24(land - 1)));
      expect(peekFrame(land, land)).toBe(24);
      expect(peekFrame(land + FRAME_MS, land)).toBeCloseTo(25);
      expect(peekFrame(land + 4 * FRAME_MS, land)).toBeCloseTo(28);
      expect(peekFrame(land + 60_000, land)).toBe(71);
    }
  });

  it("tosses the photo in from below over 0.45 s; it lands at -4 degrees and squashes for four frames", () => {
    expect(tossAt(-ASK.toss - 1)).toBeNull();
    expect(tossAt(-ASK.toss)).toEqual({ x: -60, y: 420, r: 16, sx: 0.9, sy: 0.9 });
    const top = Math.min(...Array.from({ length: 46 }, (_, i) => tossAt(-ASK.toss + i * 10)!.y));
    expect(top).toBeLessThan(-40); // the arc goes over its rest before it lands
    expect(tossAt(0)).toEqual({ x: 0, y: 4, r: -4, sx: 1.07, sy: 0.9 });
    expect(tossAt(2 * FRAME_MS + 1)).toEqual({ x: 0, y: -3, r: -4, sx: 0.98, sy: 1.03 });
    expect(tossAt(4 * FRAME_MS + 1)).toEqual({ x: 0, y: 0, r: -4, sx: 1, sy: 1 });
  });

  it("burst lines show on frames 1-5 after landing, on an ellipse just outside the photo", () => {
    expect(burstAt(-1, 236, 164)).toEqual([]);
    expect(burstAt(0, 236, 164)).toEqual([]);
    expect(burstAt(6 * FRAME_MS + 1, 236, 164)).toEqual([]);
    const k2 = burstAt(2 * FRAME_MS + 1, 236, 178);
    expect(k2).toHaveLength(8);
    // module: 136 x 106 round its 236 x 178 photo's centre
    const a = Math.PI / 8;
    expect(k2[0].x0).toBeCloseTo(118 + Math.cos(a) * 136);
    expect(k2[0].y0).toBeCloseTo(89 + Math.sin(a) * 106);
    expect(Math.hypot(k2[0].dx, k2[0].dy)).toBeCloseTo(16);
    expect(burstAt(5 * FRAME_MS + 1, 236, 178)[0].opacity).toBe(0.45);
  });

  it("the panel shows on frames 25-41: in .7, 1.06, 1; out .9, .55 and faint; its marks pop from its third frame", () => {
    expect(panelAt(24)).toBeNull();
    expect(panelAt(42)).toBeNull();
    expect(panelAt(25)).toEqual({ n: 0, scale: 0.7, opacity: 1, frame: 5, pop: 0 });
    expect(panelAt(26)!.scale).toBeCloseTo(1.06);
    expect(panelAt(28)).toEqual({ n: 3, scale: 1, opacity: 1, frame: 8, pop: 1.15 });
    expect(panelAt(40)!.scale).toBeCloseTo(0.9);
    expect(panelAt(41)).toEqual({ n: 16, scale: 0.55, opacity: 0.35, frame: 21, pop: 1 });
    expect([0, 1, 2, 3, 4, 9].map(panelPop)).toEqual([0, 0, 0.55, 1.15, 1, 1]);
  });

  it("the panel's pop steps on whole 24 fps frames while its take runs at 60 fps", () => {
    expect(panelAt(24.8)).toBeNull();
    const a = panelAt(25.4)!;
    expect(a).toMatchObject({ n: 0, scale: 0.7, pop: 0 });
    expect(a.frame).toBeCloseTo(5.4);
    expect(panelAt(26.8)!.scale).toBeCloseTo(1.06);
    expect(panelAt(41.6)).toMatchObject({ n: 16, scale: 0.55, opacity: 0.35 });
    expect(panelAt(42)).toBeNull();
  });

  it("the photo lands a toss after the pick, never before he is up on the edge", () => {
    expect(landFor({ rise: 770, pick: null, out: null })).toBeNull();
    expect(landFor({ rise: 770, pick: 3000, out: null })).toBe(3450);
    expect(landFor({ rise: 770, pick: 100, out: null })).toBe(770 + ASK.rise);
  });

  it("puts it together: frame 24 and the landed photo at the landing, the panel's peak four frames later", () => {
    const c = { rise: ASK.start, pick: 3000, out: null };
    const before = askAt(2999, c);
    expect(before.kun).toMatchObject({ y: 0, frame: 23, shown: true });
    expect(before.photo).toBeNull();
    expect(askAt(3000 + ASK.toss / 2, c).photo).toMatchObject({ flying: true });
    const land = askAt(3450, c);
    expect(land.kun.frame).toBeCloseTo(24);
    expect(land.photo).toMatchObject({ flying: false, r: -4, sx: 1.07 });
    expect(land.panel).toBeNull();
    const peak = askAt(3450 + 4 * FRAME_MS + 1, c);
    expect(peak.kun.frame).toBeCloseTo(28, 1);
    expect(peak.panel).toMatchObject({ n: 3, scale: 1 });
    expect(peak.panel!.frame).toBeCloseTo(8, 1);
    expect(askAt(3450 + 2 * FRAME_MS + 1, c).burstMs).toBeCloseTo(2 * FRAME_MS + 1);
    expect(askAt(3450 + ASK.solid, c).solid).toBe(1);
    expect(askAt(3450 + 170, c).arrived.opacity).toBe(0);
    expect(askAt(3450 + 450, c).arrived).toEqual({ opacity: 1, y: 0 });
  });

  it("the paws' offsets cover the 60 fps take's 180 frames, equal to the module's on every even page frame", () => {
    // the module's sprites-data.js handsOff for its 72-frame 24 fps peek sheet
    const M24 = [
      ...Array.from({ length: 38 }, () => [0, 0]),
      [-0.1, 0.1], [-0.1, 0.1], [-0.2, 0.2], [-0.4, 0.4], [-0.6, 0.7], [-0.9, 1.1], [-1.3, 1.7], [-1.8, 2.5],
      [-2.4, 3.5], [-3, 4.7], [-3.7, 6], [-4.3, 7.4], [-4.9, 8.8], [-5.4, 10.1], [-5.9, 11.1], [-6.1, 11.8],
      ...Array.from({ length: 18 }, () => [-6.2, 12]),
    ];
    expect(PEEK_HANDS).toHaveLength(180);
    for (let k = 0; k < 36; k++) expect(PEEK_HANDS[5 * k]).toEqual(M24[2 * k]);
    expect(PEEK_HANDS[94]).toEqual([0, 0]);
    expect(PEEK_HANDS[95]).toEqual([-0.1, 0.1]);
    expect(PEEK_HANDS[179]).toEqual([-6.2, 12]);
  });
});

describe("the welcome Kunduz (Ali, 8 Dec 2026: zoltar gibi interactive; read back, \"Doğru\")", () => {
  const w0 = welcomeStart(1000, 7);

  it("waves once when the welcome opens: page frames 0-71 over 3 s, then idles from frame 0", () => {
    expect(WAVE_MS).toBeCloseTo(3000);
    expect(welcomeFrame(w0, 1000)).toEqual({ take: "wave", frame: 0 });
    expect(welcomeFrame(w0, 2500).frame).toBeCloseTo(36);
    expect(welcomeFrame(w0, 1000 + WAVE_MS - 1)).toMatchObject({ take: "wave" });
    expect(welcomeFrame(w0, 1000 + WAVE_MS - 1).frame).toBeGreaterThan(71.9);
    expect(welcomeFrame(w0, 1000 + WAVE_MS)).toEqual({ take: "idle", frame: 0 });
  });

  it("a trigger during a wave changes nothing (a wave never restarts in its middle); after it, a new wave from that time", () => {
    for (const t of [1000, 1001, 2000, 1000 + WAVE_MS - 1]) {
      expect(waving(w0, t)).toBe(true);
      expect(welcomeWave(w0, t)).toBe(w0);
    }
    const w1 = welcomeWave(w0, 9000);
    expect(w1).toEqual({ waveAt: 9000, seed: 7 });
    expect(welcomeFrame(w1, 9000)).toEqual({ take: "wave", frame: 0 });
    expect(welcomeFrame(w1, 9000 + 20 * FRAME_MS).frame).toBeCloseTo(20);
    // the idle starts over after each wave: frame 0 first
    expect(welcomeFrame(w1, 9000 + WAVE_MS)).toEqual({ take: "idle", frame: 0 });
  });

  it("the idle holds frame 0 for 1.4-3.6 s, then plays one breath (0-47) or one blink (48-51) and holds again", () => {
    for (const seed of [1, 2, 3, 99, 123456]) {
      let t = 0;
      for (let k = 0; k < 40; k++) {
        const e = idleEvent(seed, k, t);
        expect(e.hold).toBeGreaterThanOrEqual(IDLE.hold[0]);
        expect(e.hold).toBeLessThan(IDLE.hold[1]);
        expect(idleFrame(t + 1, seed)).toBe(0);
        expect(idleFrame(e.at - 1, seed)).toBe(0);
        const base = e.blink ? 48 : 0, len = e.blink ? 4 : 48;
        expect(idleFrame(e.at, seed)).toBeCloseTo(base);
        expect(idleFrame(e.at + (len / 2) * FRAME_MS, seed)).toBeCloseTo(base + len / 2);
        expect(idleFrame(e.at + e.ms - 0.01, seed)).toBeLessThan(base + len);
        expect(idleFrame(e.at + e.ms, seed)).toBe(0);
        t = e.at + e.ms;
      }
    }
  });

  it("never a loop: over 10 minutes the gaps vary, he holds still most of the time, breathes and blinks", () => {
    const seed = 42, starts: number[] = [], kinds: boolean[] = [];
    let t = 0;
    while (t < 600_000) { const e = idleEvent(seed, starts.length, t); starts.push(e.at); kinds.push(e.blink); t = e.at + e.ms; }
    const gaps = starts.slice(1).map((s, i) => Math.round(s - starts[i]));
    expect(new Set(gaps).size).toBeGreaterThan(gaps.length * 0.9);
    const blinks = kinds.filter(Boolean).length;
    expect(blinks / kinds.length).toBeGreaterThan(0.25);
    expect(blinks / kinds.length).toBeLessThan(0.55);
    let still = 0;
    for (let ms = 0; ms < 600_000; ms += 50) if (idleFrame(ms, seed) === 0) still++;
    expect(still / 12_000).toBeGreaterThan(0.5);
  });

  it("the idle's choices come from its seed: the same seed gives the same idle, another seed another", () => {
    expect(hash01(5, 3, 0)).toBe(hash01(5, 3, 0));
    expect(hash01(5, 3, 0)).not.toBe(hash01(6, 3, 0));
    for (let k = 0; k < 200; k++) { const v = hash01(9, k, k % 2); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); }
    expect(idleEvent(1, 0, 0).hold).not.toBe(idleEvent(2, 0, 0).hold);
  });
});
