// © 2026 Ali Unal, https://github.com/alivnal
import { describe, expect, it } from "vitest";
import { nudgePins, PIN_AIM_DROP, pinAim, PIN_SPACING, PIN_STEP_GAP, spread } from "./pinNudge";

// The isaret solution's markers (3, 11, 18, 25 s) on a 262 px phone track (30 s): 8.73 px a second.
const W = 262;
const px = (sec: number) => (sec / 30) * W;
const STEPS = [3, 11, 18, 25].map(px);
const at = (pins: number[], steps = STEPS, w = W) => nudgePins(pins, steps, w).map((d, i) => pins[i] + d);

describe("a pin next to a step marker (round 1 fix 10c)", () => {
  it("moves a pin one second after a marker to the right, just enough", () => {
    const [dx] = nudgePins([px(19)], STEPS, W);
    expect(px(19) + dx - px(18)).toBeCloseTo(PIN_STEP_GAP, 5);
    expect(dx).toBeGreaterThan(0);
  });

  it("moves a pin just before a marker to the left", () => {
    const [dx] = nudgePins([px(17.6)], STEPS, W);
    expect(px(18) - (px(17.6) + dx)).toBeCloseTo(PIN_STEP_GAP, 5);
    expect(dx).toBeLessThan(0);
  });

  it("moves a pin exactly on a marker to the right, or to the left at the track's end", () => {
    expect(nudgePins([px(25)], STEPS, W)[0]).toBeCloseTo(PIN_STEP_GAP, 5);
    expect(nudgePins([W], [W], W)[0]).toBeCloseTo(-PIN_STEP_GAP, 5);
    expect(nudgePins([W - 2], [W - 5], W)[0]).toBeCloseTo(W - 5 - PIN_STEP_GAP - (W - 2), 5);
  });

  it("leaves pins away from every marker and from each other, and every lone pin when there are no markers", () => {
    expect(nudgePins([px(7), px(14.5), px(29.5)], STEPS, W)).toEqual([0, 0, 0]);
    expect(nudgePins([px(19), px(25)], [], W)).toEqual([0, 0]);
  });

  it("never leaves a pin overlapping a marker", () => {
    for (let t = 0; t <= 30; t += 0.1) {
      const [x] = at([px(t)]);
      for (const s of STEPS) expect(Math.abs(x - s)).toBeGreaterThanOrEqual(PIN_STEP_GAP - 0.05);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(W);
    }
  });

  it("tilts a moved pin so its tip line meets the track at its own second", () => {
    expect(pinAim(0)).toEqual({ tilt: 0, leader: 0 });
    for (const dx of [12.6, -8.4, 20, -31]) {
      const { tilt } = pinAim(dx);
      // From the pin's centre, tilted by `tilt` from straight down, the line drops PIN_AIM_DROP and comes back by dx.
      expect(Math.tan((tilt * Math.PI) / 180) * PIN_AIM_DROP).toBeCloseTo(dx, 0);
    }
    expect(pinAim(12.6).leader).toBeGreaterThan(0);
  });
});

describe("pins close to each other (round 2 A1)", () => {
  it("spreads two pins on the same second evenly around it", () => {
    const [a, b] = nudgePins([px(7), px(7)], STEPS, W);
    expect(a).toBeCloseTo(-PIN_SPACING / 2, 5);
    expect(b).toBeCloseTo(PIN_SPACING / 2, 5);
  });

  it("spreads pins half a second apart to a pin's width and a gap, around where they were", () => {
    const pins = [px(6.5), px(7)];
    const [x0, x1] = at(pins);
    expect(x1 - x0).toBeCloseTo(PIN_SPACING, 5);
    expect((x0 + x1) / 2).toBeCloseTo((pins[0] + pins[1]) / 2, 5);
  });

  it("keeps the pins in the order of their seconds, and ties in the order given", () => {
    const pins = [px(15), px(14.2), px(14.6), px(14.6)];
    const x = at(pins);
    expect(x[1]).toBeLessThan(x[2]);
    expect(x[2]).toBeLessThan(x[3]);
    expect(x[3]).toBeLessThan(x[0]);
  });

  it("the round 1 pin set: 0:03.5 and 0:04 next to marker 1 stay right of it and apart", () => {
    const pins = [3.5, 4, 17.6, 19, 25, 29.5].map(px);
    const x = at(pins);
    expect(x[0] - px(3)).toBeCloseTo(PIN_STEP_GAP, 5);
    expect(x[1] - x[0]).toBeCloseTo(PIN_SPACING, 5);
    for (let i = 0; i < x.length; i++) for (let j = i + 1; j < x.length; j++) expect(Math.abs(x[i] - x[j])).toBeGreaterThanOrEqual(PIN_SPACING - 1e-6);
  });

  it("random sets: never closer than the spacing, never on a marker, never off the track", () => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 400; k++) {
      const n = 1 + Math.floor(rnd() * 3);
      const base = rnd() * 30;
      const pins = Array.from({ length: n }, () => px(Math.min(30, Math.max(0, base + (rnd() - 0.5) * 2))));
      const x = at(pins);
      const order = pins.map((_, i) => i).sort((i, j) => pins[i] - pins[j] || i - j);
      for (let m = 1; m < order.length; m++) expect(x[order[m]] - x[order[m - 1]]).toBeGreaterThanOrEqual(PIN_SPACING - 1e-6);
      for (const v of x) {
        for (const s of STEPS) expect(Math.abs(v - s)).toBeGreaterThanOrEqual(PIN_STEP_GAP - 1e-6);
        expect(v).toBeGreaterThanOrEqual(-1e-9);
        expect(v).toBeLessThanOrEqual(W + 1e-9);
      }
    }
  });

  it("a stretch too short for its pins hands the outer ones to the stretches beyond its markers", () => {
    // Markers 45 px apart leave 5 px between their gaps: room for one pin.
    const x = at([100, 101, 102], [80, 125], 262);
    expect(x.filter((v) => v > 80 && v < 125)).toHaveLength(1);
    for (const v of x) for (const s of [80, 125]) expect(Math.abs(v - s)).toBeGreaterThanOrEqual(PIN_STEP_GAP);
    expect(x[1] - x[0]).toBeGreaterThanOrEqual(PIN_SPACING);
    expect(x[2] - x[1]).toBeGreaterThanOrEqual(PIN_SPACING);
  });

  it("with no room anywhere, the track is shared out evenly", () => {
    expect(at([25, 25, 25, 25, 25], [], 50)).toEqual([0, 12.5, 25, 37.5, 50]);
  });

  it("spread: least total move, at least the spacing apart", () => {
    expect(spread([10, 10, 10], 10)).toEqual([0, 10, 20]);
    expect(spread([0, 30, 31], 10)).toEqual([0, 25.5, 35.5]);
    expect(spread([0, 50], 10)).toEqual([0, 50]);
  });
});
