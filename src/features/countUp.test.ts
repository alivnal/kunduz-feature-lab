// © 2026 Ali Unal, https://github.com/alivnal
import { describe, expect, it } from "vitest";
import { countUpAt } from "./Progress";

describe("count-up (round 1 fix 11)", () => {
  it("never shows less than its start, even when the first frame's time is before the start", () => {
    expect(countUpAt(24.25, 25.5, -8, 900)).toEqual({ value: 24.25, done: false });
    expect(countUpAt(24.25, 25.5, 0, 900).value).toBe(24.25);
    for (let t = -50; t <= 950; t += 5) {
      const v = countUpAt(24.25, 25.5, t, 900).value;
      expect(v).toBeGreaterThanOrEqual(24.25);
      expect(v).toBeLessThanOrEqual(25.5);
    }
  });

  it("rises without going back and ends on the value", () => {
    let last = -Infinity;
    for (let t = 0; t <= 900; t += 16) {
      const v = countUpAt(0, 1, t, 700).value;
      expect(v).toBeGreaterThanOrEqual(last);
      last = v;
    }
    expect(countUpAt(24.25, 25.5, 900, 900)).toEqual({ value: 25.5, done: true });
    expect(countUpAt(24.25, 25.5, 2000, 900)).toEqual({ value: 25.5, done: true });
  });
});
