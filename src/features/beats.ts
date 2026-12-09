// Kunduz's sprite takes and the card motions on the lab's real events, with the approved module's own timing
// (share/kunduz-app-concepts/module/beats/ilk-1-new-chat.js, ilk-3-waiting.js, ilk-4-solution.js and engine.js on the
// inspector repo's claude/kunduz-grade-beats-dfca1c, read only), as pure functions of time (beats.test.ts). Times in ms.
// © 2026 Ali Unal, https://github.com/alivnal

/*
 * The module's timing is in 24 fps page frames, and stays so (Ali, 8 Dec 2026: "Hepsi 60 fps": every Kunduz sheet is
 * rendered at 60 fps from the same keys). A take's frame is a page frame, fractional, and the Sprite shows the sheet frame
 * for it at the sheet's own fps (Sprite.tsx sheetFrame). The overlays the module draws on twos (marker pops, burst lines,
 * the photo's squash, the panel's pop) still step on whole 24 fps frames: `f24`.
 */
/** The whole 24 fps frame `ms` into a take. */
export const f24 = (ms: number) => Math.floor((ms / 1000) * 24 + 1e-6);
/** The page frame `ms` into a take, fractional (a sprite's frame: the sheet steps at its own fps). */
export const p24 = (ms: number) => (ms / 1000) * 24;

/** One 24 fps page frame in ms. */
export const FRAME_MS = 1000 / 24;

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const outCubic = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
export const mix = (a: number, b: number, u: number) => a + (b - a) * u;

/**
 * ilk.3, the wait take (sprites.json "wait"): he looks up at the question photo, blinks and reads the status (frames
 * 0-81), then gives one small nod with a short squint (the squint from f84, the head key peaks at f85) and holds (to
 * f99). The module puts frame 84 on the status change (FOUND = RISE + 84 / 24): here frame 84 shows when "Eğitmen sorunu
 * çözüyor" comes. Before that he plays to frame 81 and holds it. `foundAt` is null while the tutor is still being
 * looked for, and -Infinity when the page opened on a question already being solved (he holds f99).
 */
export const WAIT = { hold: 81, nod: 84, last: 99 };
export function waitFrame(now: number, mountAt: number, foundAt: number | null): number {
  if (foundAt == null) return clamp(p24(now - mountAt), 0, WAIT.hold);
  if (foundAt === -Infinity) return WAIT.last;
  return clamp(WAIT.nod + p24(now - foundAt), WAIT.nod, WAIT.last);
}

/**
 * ilk.4, the watch take (sprites.json "watch"): he looks down at the tutor's video (frames 0-15, then holds f15) and
 * nods at each of its three moments: the take's head keys peak at f17, f34 and f51 (the module lands its markers on
 * them). Nod k starts two frames before its peak, so the peak shows when the playhead reaches marker k (`at`), plays
 * three frames past it and holds there (f20, f37, f54: looking down again).
 */
export const WATCH = { look: 15, nods: [17, 34, 51] as const, lead: 2, tail: 3 };
export type Nod = { k: number; at: number };
export function watchFrame(now: number, mountAt: number, nods: readonly Nod[]): number {
  let cur: Nod | null = null;
  for (const n of nods) if (now >= n.at - WATCH.lead * FRAME_MS && (!cur || n.at >= cur.at)) cur = n;
  if (!cur) return clamp(p24(now - mountAt), 0, WATCH.look);
  const peak = WATCH.nods[clamp(cur.k, 0, WATCH.nods.length - 1)];
  return clamp(peak - WATCH.lead + p24(now - (cur.at - WATCH.lead * FRAME_MS)), peak - WATCH.lead, peak + WATCH.tail);
}

/**
 * When to cue a marker's nod: how far ahead (s of video) the card predicts the playhead's arrival at a marker, so the
 * nod can start its two lead frames before the playhead gets there.
 */
export const CUE_S = 0.2;

/**
 * What the solution card does for its markers (seconds `beats`) when the playhead moves from `prev` to `t`: which
 * markers pop (crossed while playing) and which nods to cue (`ahead`: seconds of video until the playhead gets there;
 * 0 at the crossing). `cued` (one flag per marker, updated in place) keeps a marker from being cued twice in one pass;
 * it clears once the playhead is back more than CUE_S before the marker. A marker crossed by a seek or a scrub, or
 * passed while paused, neither pops nor nods.
 */
export function beatStep(beats: readonly number[], prev: number, t: number, playing: boolean, cued: boolean[]): { pop: number[]; cue: { k: number; ahead: number }[] } {
  const pop: number[] = [];
  const cue: { k: number; ahead: number }[] = [];
  beats.forEach((m, k) => {
    if (t < m - CUE_S) cued[k] = false;
    const crossed = prev < m && t >= m;
    if (!playing) return;
    if (crossed) pop.push(k);
    if (!cued[k] && ((t < m && m - t <= CUE_S) || crossed)) {
      cued[k] = true;
      cue.push({ k, ahead: Math.max(0, m - t) });
    }
  });
  return { pop, cue };
}

/** A timeline marker passed by the playhead pops on twos: .6, 1.25, then 1 (module ilk-4 markerPop). */
export function markerPop(ms: number): number {
  const k = f24(ms);
  return k < 0 ? 1 : k < 2 ? 0.6 : k < 4 ? 1.25 : 1;
}

/** markerPop as Web Animations keyframes: each value held for its frames (step-end), 4 frames in all. */
export const MARKER_POP_MS = 4 * FRAME_MS;
export function markerPopKeyframes(): Keyframe[] {
  return [0, 1, 2, 3, 4].map((k) => ({ offset: k / 4, transform: `scale(${markerPop(k * FRAME_MS + 0.01)})`, easing: "step-end" }));
}

/**
 * #123 Bounce, the solution card landing (module ilk-4): back-out with overshoot 1.6 over 0.5 s, from 46 px below and
 * .94; it fades in over the first 0.2 s.
 */
export const LAND_MS = 500;
export function landAt(ms: number): { y: number; scale: number; opacity: number } {
  const x = clamp(ms / LAND_MS, 0, 1) - 1, s = 1.6;
  const land = 1 + (s + 1) * x * x * x + s * x * x;
  return { y: (1 - land) * 46, scale: mix(0.94, 1, land), opacity: clamp(ms / 200, 0, 1) };
}

/** landAt sampled every `step` ms as Web Animations keyframes (linear between samples). */
export function landKeyframes(step = 1000 / 60): Keyframe[] {
  const n = Math.ceil(LAND_MS / step);
  return Array.from({ length: n + 1 }, (_, i) => {
    const ms = Math.min(LAND_MS, i * step);
    const l = landAt(ms);
    return { offset: ms / LAND_MS, transform: `translateY(${l.y.toFixed(2)}px) scale(${l.scale.toFixed(4)})`, opacity: +l.opacity.toFixed(3) };
  });
}

/** Cubic in-out (module engine.js inOut). */
export const inOut = (x: number) => {
  const u = clamp(x, 0, 1);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
};

/**
 * #161 View transition, Lise · YKS's solution arriving (module lise-solution.js, round 2 C1): the question photo moves
 * and grows from its chat slot into the card's video frame in 0.6 s (cubic in-out, `e`) while the chat scrolls to the
 * card; the skeleton fades over the first 62 % and the card's content comes in over the last 40 % (both on the linear
 * `u`); the corners round from 8 to 12 px. The lab keeps the photo in the student's message, so a copy flies; it lands on
 * the frame, which shows from then on, and fades off it over 0.12 s (in the module the photo is the frame).
 */
export const SHARE_MS = 600;
export const SHARE_FADE_MS = 120;
export function shareAt(ms: number): { u: number; e: number; skel: number; body: number; frame: number; fly: number; radius: number } {
  const u = clamp(ms / SHARE_MS, 0, 1), e = inOut(u);
  return {
    u, e,
    skel: 1 - clamp(u / 0.62, 0, 1),
    body: clamp((u - 0.6) / 0.4, 0, 1),
    frame: ms >= SHARE_MS ? 1 : 0,
    fly: 1 - clamp((ms - SHARE_MS) / SHARE_FADE_MS, 0, 1),
    radius: mix(8, 12, e),
  };
}

/**
 * The transition's own clock, ticked on every animation frame. The solution card's mount (the Player) can hold the
 * main thread for 70-770 ms right after the card shows (measured on main and on the branch, dev server), and a clock on
 * the page time would skip that part of the motion. So it starts on the first frame that follows its previous one
 * within SETTLE_MS (or on the fourth frame, for a phone that is slow throughout), and a later stall adds at most
 * SETTLE_MS: every part of the motion is shown, frame by frame.
 */
export const SETTLE_MS = 50;
export type MotionClock = { last: number | null; ticks: number; on: boolean; t: number };
export const motionClock = (): MotionClock => ({ last: null, ticks: 0, on: false, t: 0 });
export function tickClock(c: MotionClock, now: number): MotionClock {
  const dt = c.last == null ? Infinity : now - c.last;
  const ticks = c.ticks + 1;
  if (!c.on) return { last: now, ticks, on: dt < SETTLE_MS || ticks >= 4, t: 0 };
  return { last: now, ticks, on: true, t: c.t + Math.min(dt, SETTLE_MS) };
}

export type Box = { x: number; y: number; w: number; h: number };
/** The box between `a` and `b` at `e`. */
export const mixBox = (a: Box, b: Box, e: number): Box => ({ x: mix(a.x, b.x, e), y: mix(a.y, b.y, e), w: mix(a.w, b.w, e), h: mix(a.h, b.h, e) });

/**
 * #085 Ripple, the welcome card's press (module ilk-1): from the finger, radius 6 -> 150 px over 0.55 s (out-cubic),
 * fading, the line thinning from 2.4 to .8 px. Null once it is over.
 */
export const RIPPLE_MS = 550;
export function rippleAt(ms: number): { r: number; opacity: number; stroke: number } | null {
  const u = ms / RIPPLE_MS;
  if (u < 0 || u >= 1) return null;
  return { r: mix(6, 150, outCubic(u)), opacity: 1 - u, stroke: mix(2.4, 0.8, u) };
}

/** Back-out (module engine.js backOut, overshoot 1 by default). */
export const backOut = (x: number, s = 1) => {
  const u = clamp(x, 0, 1) - 1;
  return 1 + (s + 1) * u * u * u + s * u * u;
};
const inCubic = (x: number) => Math.pow(clamp(x, 0, 1), 3);

/**
 * ilk.2, "Soru Sor, fotoğraf geldi", the approved style frame (module beats/ilk-2-photo.js, round 2 C3). Times in ms on
 * the beat's own clock (tickClock) from Soru Sor opening; distances in the peek sheet's frame pixels.
 * - Kunduz starts to rise 0.45 s after the dialog is in: the module's dialog is in at 1.25 s and its beat starts at 1.7 s;
 *   the lab's dialog comes in over 0.32 s.
 * - The rise from behind the dialog's edge (back-out over 0.45 s), then a squash on his paws over 0.14 s.
 * - The photo is tossed in over 0.45 s before it lands; he sinks back over 0.4 s (module OUT, in-cubic).
 * - He hides 170 module units below the edge and shows from 169 up (app units = frame px x K, K = 0.5 / 0.7795).
 */
const K = 0.5 / 0.7795;
export const ASK = { start: 320 + 450, rise: 450, squash: 140, toss: 450, sink: 400, hide: 170 / K, shown: 169 / K, solid: 200, arrived: [170, 280] as const };

/**
 * Kunduz on the dialog's edge `ms` after his rise started (`out`: ms since he began to sink, null while he stays): how
 * far below the edge he is (frame px; negative while the back-out overshoots), his squash, and whether he shows.
 */
export function peekPose(ms: number, out: number | null = null): { y: number; sx: number; sy: number; shown: boolean } {
  let y = ASK.hide, sx = 1, sy = 1;
  if (out != null && out >= 0) y = ASK.hide * inCubic(out / ASK.sink);
  else if (ms >= 0 && ms < ASK.rise) y = ASK.hide * (1 - backOut(ms / ASK.rise));
  else if (ms >= ASK.rise) {
    y = 0;
    const q = (ms - ASK.rise) / ASK.squash;
    if (q < 1) {
      sy = mix(0.95, 1, outCubic(q));
      sx = mix(1.03, 1, outCubic(q));
    }
  }
  return { y, sx, sy, shown: y < ASK.shown };
}

/**
 * The peek take's frame, `ms` after his rise ended (`land`: when the photo lands, on the same clock, or null): he holds
 * the edge (frames 0-23, a blink at f11) and holds f23 until the photo lands; it lands on frame 24 (module LAND = RISE
 * + 24 / 24), his eyes go wide (f25), he turns to the photo and leans in (f36-54) and holds the last frame (71).
 */
export const PEEK = { wait: 23, land: 24, last: 71 };
export function peekFrame(ms: number, land: number | null): number {
  if (land == null || ms < land) return clamp(p24(ms), 0, PEEK.wait);
  return clamp(PEEK.land + p24(ms - land), PEEK.land, PEEK.last);
}

/**
 * The photo's toss and landing (module ilk-2-photo.js), `ms` from landing (negative in flight), in px from its rest:
 * from 420 px below on a curve over its rest (control point 200 px above), from 60 px left, turning from 16 to -4
 * degrees and growing from .9; it rests at -4 degrees, with a squash on its first four frames (#011, #123). Null before
 * the toss.
 */
export function tossAt(ms: number): { x: number; y: number; r: number; sx: number; sy: number } | null {
  if (ms < -ASK.toss) return null;
  if (ms < 0) {
    const u = 1 + ms / ASK.toss, e = outCubic(u), sc = mix(0.9, 1, u);
    return { x: mix(-60, 0, e), y: (1 - u) * (1 - u) * 420 + 2 * u * (1 - u) * -200, r: mix(16, -4, e), sx: sc, sy: sc };
  }
  const SQ = [[1.07, 0.9, 4], [1.03, 0.96, 2], [0.98, 1.03, -3], [1, 1.01, -1]];
  const q = SQ[f24(ms)] ?? [1, 1, 0];
  return { x: 0, y: q[2], r: -4, sx: q[0], sy: q[1] };
}

/**
 * #003 Burst lines round the landed photo (`w` x `h` px), frames 1-5 after landing: eight lines on an ellipse just
 * outside it (half its size plus 18 x 17 px: the module's 136 x 106 round its 236 x 178 photo), growing out, then
 * thinning. Each line from (x0, y0) by (dx, dy), in the photo's box.
 */
export function burstAt(ms: number, w: number, h: number): { x0: number; y0: number; dx: number; dy: number; opacity: number }[] {
  const k = f24(ms);
  if (ms < 0 || k < 1 || k > 5) return [];
  const len = [0, 0.5, 1, 1, 0.6, 0.35][k] * 16, out = [0, 0, 0, 6, 11, 14][k], op = k >= 5 ? 0.45 : 1;
  return Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8, cx = Math.cos(a), cy = Math.sin(a);
    return { x0: w / 2 + cx * (w / 2 + 18 + out), y0: h / 2 + cy * (h / 2 + 17 + out), dx: cx * len, dy: cy * len, opacity: op };
  });
}

/** The panel's "!" and sparkles pop on twos from its third frame: 0, .55, 1.15, then 1 (module engine.js panelPop). */
export const panelPop = (n: number) => (n < 2 ? 0 : n < 3 ? 0.55 : n < 4 ? 1.15 : 1);

/**
 * The manga panel on the peek take's frame `sf` (module engine.js KZ.panel, kit reaction.js): shown on frames 25-41;
 * in .7, 1.06, 1; out .9, then .55 and faint on its last frame. `n`: whole frames since it opened (its pop steps on
 * whole 24 fps frames); `frame`: the panel take's frame, page frames from its first (20), fractional as `sf`. Null while
 * it is not shown.
 */
export const PANEL = { from: 25, to: 41, first: 20 };
export function panelAt(sf: number): { n: number; scale: number; opacity: number; frame: number; pop: number } | null {
  const w = Math.floor(sf + 1e-6), n = w - PANEL.from, m = PANEL.to - w;
  if (n < 0 || m < 0) return null;
  const sc = n <= 0 ? 0.7 : n === 1 ? 1.06 : 1, so = m <= 0 ? 0.55 : m === 1 ? 0.9 : 1;
  return { n, scale: sc * so, opacity: m <= 0 ? 0.35 : 1, frame: sf - PANEL.first, pop: panelPop(n) };
}

/**
 * One pass of the beat: `rise`, when he starts to rise; `pick`, when the photo was picked (null until then); `out`,
 * when he began to sink back (the student went back to pick another; null while he stays).
 */
export type AskCycle = { rise: number; pick: number | null; out: number | null };

/** When the photo lands: a toss after the pick, and never before he is up on the edge. */
export const landFor = (c: AskCycle) => (c.pick == null ? null : Math.max(c.pick + ASK.toss, c.rise + ASK.rise));

/**
 * Everything the beat shows at `t`: Kunduz (pose and frame), the photo (in flight or landed, from its rest), the burst's
 * time, the panel, how solid the drop box's line is and how far "Fotoğraf geldi" has come in.
 */
export function askAt(t: number, c: AskCycle) {
  const land = landFor(c);
  const up = c.rise + ASK.rise;
  const pose = peekPose(t - c.rise, c.out == null ? null : t - c.out);
  const frame = Math.max(0, peekFrame(t - up, land == null ? null : land - up));
  const photo = land == null ? null : tossAt(t - land);
  const a = land == null ? 0 : outCubic((t - land - ASK.arrived[0]) / ASK.arrived[1]);
  return {
    kun: { ...pose, frame },
    land,
    photo: photo && { ...photo, flying: t < land! },
    burstMs: land == null ? -1 : t - land,
    panel: land == null ? null : panelAt(frame),
    solid: land == null ? 0 : outCubic((t - land) / ASK.solid),
    arrived: { opacity: a, y: (1 - a) * 6 },
  };
}

/**
 * The peek sheet's paws per sheet frame of its 60 fps render (tools/sprites/pack.cjs handsOff, frame px from frame 0;
 * equal to the module's sprites-data.js on every even page frame): the canvas moves by minus this, so they stay on the
 * edge. Indexed by Sprite.tsx sheetFrame.
 */
export const PEEK_HANDS: readonly (readonly [number, number])[] = [
  ...Array.from({ length: 95 }, () => [0, 0] as const),
  [-0.1, 0.1], [-0.1, 0.1], [-0.1, 0.1], [-0.1, 0.1], [-0.2, 0.2], [-0.2, 0.2], [-0.3, 0.3], [-0.3, 0.4], [-0.4, 0.5],
  [-0.5, 0.6], [-0.6, 0.7], [-0.7, 0.8], [-0.8, 1], [-1, 1.2], [-1.1, 1.4], [-1.3, 1.7], [-1.5, 2], [-1.7, 2.3], [-1.9, 2.7],
  [-2.2, 3.1], [-2.4, 3.5], [-2.7, 4], [-2.9, 4.5], [-3.2, 5], [-3.4, 5.5], [-3.7, 6], [-3.9, 6.6], [-4.2, 7.2], [-4.4, 7.7],
  [-4.7, 8.3], [-4.9, 8.8], [-5.1, 9.4], [-5.3, 9.8], [-5.5, 10.3], [-5.7, 10.7], [-5.9, 11.1], [-6, 11.4], [-6.1, 11.7],
  [-6.2, 11.8],
  ...Array.from({ length: 46 }, () => [-6.2, 12] as const),
];

/*
 * The welcome Kunduz (Ali, 8 Dec 2026: "desktop versiyonda animasyon sürekli loop oluyor zoltar gibi interactive
 * olmalı"; the plan read back to him and approved, "Doğru"). One canvas shows two takes of the same rest pose on the
 * card's edge: the wave (Kimodo wave_hello, page frames 0-71, 3 s) and the idle (Kimodo k_sal_breath on spine, chest and
 * neck: a breath on page frames 0-47, a blink on 48-51). He waves once when the welcome opens; then he idles: he holds
 * frame 0 for a random 1.4-3.6 s, then breathes once or (about 4 times in 10) blinks, and holds again; the random gaps
 * keep it from ever reading as a loop. A trigger (the cursor onto him or onto "Soru Çözüm", a click or a tap on him)
 * waves once more; a trigger during a wave is ignored, so a wave never restarts in its middle. Times are on the welcome's
 * own motion clock (tickClock), so a stall while it mounts skips no frame. Under reduced motion the Sprite holds one
 * still frame and nothing reacts.
 */
/** The wave take's length: page frames 0-71. */
export const WAVE_MS = 72 * FRAME_MS;
/** The idle take: a breath on page frames 0-47, a blink on 48-51; the holds between them, ms; the share of blinks. */
export const IDLE = { breath: 48, blinkAt: 48, blink: 4, hold: [1400, 3600] as const, blinkShare: 0.4 };

/** A number in [0, 1) from a seed and an index: the idle's gaps and choices, the same for the same seed (tests). */
export function hash01(seed: number, k: number, salt: number): number {
  let x = (seed ^ Math.imul(k + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca77)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/** The idle's events from its start: each is a hold, then a breath or a blink; `k`-th event's start and kind. */
export function idleEvent(seed: number, k: number, from: number): { hold: number; at: number; blink: boolean; ms: number } {
  const hold = mix(IDLE.hold[0], IDLE.hold[1], hash01(seed, k, 0));
  const blink = hash01(seed, k, 1) < IDLE.blinkShare;
  return { hold, at: from + hold, blink, ms: (blink ? IDLE.blink : IDLE.breath) * FRAME_MS };
}

/** The idle take's page frame `ms` after the idle began: frame 0 on a hold, the breath or the blink as they play. */
export function idleFrame(ms: number, seed: number): number {
  let t = 0;
  for (let k = 0; ; k++) {
    const e = idleEvent(seed, k, t);
    if (ms < e.at) return 0;
    if (ms < e.at + e.ms) return (e.blink ? IDLE.blinkAt : 0) + p24(ms - e.at);
    t = e.at + e.ms;
  }
}

/** The welcome's state: when the last wave began (clock ms) and the idle's seed. */
export type WelcomeState = { waveAt: number; seed: number };
/** The welcome opens: he waves once, from `t`. */
export const welcomeStart = (t: number, seed: number): WelcomeState => ({ waveAt: t, seed });
/** Whether he is waving at `t`. */
export const waving = (w: WelcomeState, t: number) => t < w.waveAt + WAVE_MS;
/** A trigger at `t`: a new wave, unless one is playing (then nothing changes: a wave never restarts in its middle). */
export const welcomeWave = (w: WelcomeState, t: number): WelcomeState => (waving(w, t) ? w : { ...w, waveAt: t });
/** The take and its page frame at `t`: the wave while it plays, then the idle from its end. */
export function welcomeFrame(w: WelcomeState, t: number): { take: "wave" | "idle"; frame: number } {
  if (waving(w, t)) return { take: "wave", frame: Math.max(0, p24(t - w.waveAt)) };
  return { take: "idle", frame: idleFrame(t - (w.waveAt + WAVE_MS), w.seed) };
}
