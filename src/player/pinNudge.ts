// Round 1 fix 10c: a moment-comment pin that lands on a step marker moves sideways just enough not to overlap it, and
// tilts so its tip still points at its own second on the track. Round 2 A1: pins close to each other move apart too,
// in the order of their seconds, each still pointing at its own second. Pure (pinNudge.test.ts); Timeline draws it.
// © 2026 Ali Unal, https://github.com/alivnal

/**
 * Centre distance (px) at which a pin (a 15 px head) and a step marker (a 20 px circle) on the same row stop touching,
 * with a 2.5 px gap: 7.5 + 10 + 2.5.
 */
export const PIN_STEP_GAP = 20;

/** A pin's head (px). */
export const PIN_W = 15;

/** Centre distance (px) between two pins side by side: a head and the same 2.5 px gap (round 2 A1). */
export const PIN_SPACING = PIN_W + 2.5;

/** Height (px) from a pin's centre down to the middle of the track's rail, where its second is. */
export const PIN_AIM_DROP = 26.5;

/** How far a pin's tip reaches below its centre (px): the rotated 15 px square's corner, 7.5 * √2. */
export const PIN_TIP = 10.6;

/**
 * Sideways shift (px) for each pin. `pins` and `steps` are x positions on the track, `width` its length.
 * 1. Each pin keeps the side of every step marker it is on (a pin exactly on a marker goes right, or left at the
 *    track's end), and stays `gap` from it: the markers cut the track into stretches, each pin in its own.
 * 2. In a stretch, pins closer than `spacing` move apart to exactly `spacing`, in the order of their seconds (ties in
 *    the order given), spread around where they were (the least total move), then pushed inside the stretch.
 * 3. A stretch too short for its pins hands the one nearest a marker over to the stretch beyond it, when that one has
 *    room; when none has, the stretch shares itself out evenly (the pins may then sit closer than `spacing`).
 * Pins far from every marker and every other pin keep 0.
 */
export function nudgePins(pins: number[], steps: number[], width: number, gap = PIN_STEP_GAP, spacing = PIN_SPACING): number[] {
  const marks = [...steps].sort((a, b) => a - b);
  // The stretch each pin is in: the number of markers it is right of. A pin on a marker goes right; a side that has no
  // room before the track's end is swapped for the other.
  const rightOf = (s: number, x: number) => (x >= s ? s + gap <= width : s - gap < 0);
  const stretch = pins.map((x) => marks.filter((s) => rightOf(s, x)).length);
  const lo = (k: number) => (k > 0 ? Math.min(width, marks[k - 1] + gap) : 0);
  const hi = (k: number) => (k < marks.length ? Math.max(0, marks[k] - gap) : width);
  const room = (k: number) => (hi(k) < lo(k) ? 1 : Math.floor((hi(k) - lo(k)) / spacing + 1e-9) + 1);
  const members = (k: number) => pins.map((_, i) => i).filter((i) => stretch[i] === k).sort((i, j) => pins[i] - pins[j] || i - j);
  // A stretch with more pins than it holds hands its pin nearest a marker to the stretch beyond it, if that one has room.
  for (let guard = 0; guard < pins.length * (marks.length + 1); guard++) {
    const k = [...Array(marks.length + 1).keys()].find((s) => members(s).length > room(s));
    if (k == null) break;
    const m = members(k);
    const opts: { i: number; to: number; d: number }[] = [];
    if (k > 0 && members(k - 1).length < room(k - 1)) opts.push({ i: m[0], to: k - 1, d: pins[m[0]] - hi(k - 1) });
    if (k < marks.length && members(k + 1).length < room(k + 1)) opts.push({ i: m[m.length - 1], to: k + 1, d: lo(k + 1) - pins[m[m.length - 1]] });
    if (!opts.length) break;
    const o = opts.sort((a, b) => a.d - b.d)[0];
    stretch[o.i] = o.to;
  }
  const out = pins.map(() => 0);
  for (let k = 0; k <= marks.length; k++) {
    const idx = members(k);
    if (!idx.length) continue;
    const at = spread(idx.map((i) => pins[i]), spacing);
    fit(at, Math.min(lo(k), hi(k)), Math.max(lo(k), hi(k)), spacing);
    idx.forEach((i, n) => (out[i] = at[n] - pins[i]));
  }
  return out;
}

/**
 * Sorted positions moved apart to at least `spacing`, with the least total squared move: pool adjacent violators on
 * x[n] - n * spacing, so a group spreads around its mean.
 */
export function spread(xs: number[], spacing: number): number[] {
  const blocks: { sum: number; n: number }[] = [];
  xs.forEach((x, n) => {
    blocks.push({ sum: x - n * spacing, n: 1 });
    while (blocks.length > 1) {
      const a = blocks[blocks.length - 2], b = blocks[blocks.length - 1];
      if (a.sum / a.n <= b.sum / b.n) break;
      blocks.splice(-2, 2, { sum: a.sum + b.sum, n: a.n + b.n });
    }
  });
  const out: number[] = [];
  for (const b of blocks) for (let j = 0; j < b.n; j++) out.push(b.sum / b.n + out.length * spacing);
  return out;
}

/** Pushes sorted, spaced positions inside [lo, hi]; when they do not fit, shares the stretch out evenly. */
function fit(at: number[], lo: number, hi: number, spacing: number) {
  const n = at.length;
  if ((n - 1) * spacing > hi - lo) {
    for (let j = 0; j < n; j++) at[j] = n === 1 ? (lo + hi) / 2 : lo + ((hi - lo) * j) / (n - 1);
    return;
  }
  for (let j = 0; j < n; j++) at[j] = Math.max(at[j], j ? at[j - 1] + spacing : lo);
  for (let j = n - 1; j >= 0; j--) at[j] = Math.min(at[j], j < n - 1 ? at[j + 1] - spacing : hi);
}

/** The tilt (degrees, clockwise) that turns a pin shifted by `dx` back towards its second, and the leader line's length. */
export function pinAim(dx: number, drop = PIN_AIM_DROP, tip = PIN_TIP): { tilt: number; leader: number } {
  if (Math.abs(dx) < 0.5) return { tilt: 0, leader: 0 };
  const tilt = (Math.atan2(dx, drop) * 180) / Math.PI;
  return { tilt: Math.round(tilt * 10) / 10, leader: Math.max(0, Math.round((Math.hypot(dx, drop) - tip) * 10) / 10) };
}
