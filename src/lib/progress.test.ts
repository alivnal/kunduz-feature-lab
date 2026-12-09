// © 2026 Ali Unal, https://github.com/alivnal
import { describe, expect, it } from "vitest";
import { SOLUTIONS, stepAt } from "../../shared/solutions";
import { afterReset, countThisWeek, liseNet, markUnderstood, net, trNumber, weekStart } from "./progress";

describe("Şimdi anladım", () => {
  it("counts a question once", () => {
    const a = markUnderstood([], "q1", "orta", 10);
    const b = markUnderstood(a, "q1", "orta", 20);
    expect(b).toBe(a);
    expect(markUnderstood(b, "q2", "orta", 30)).toHaveLength(2);
  });

  it("counts this week from Monday 00:00", () => {
    const wed = new Date(2026, 11, 9, 15, 0).getTime(); // Wednesday 9 Dec 2026
    const mon = new Date(2026, 11, 7, 0, 0).getTime();
    expect(weekStart(wed)).toBe(mon);
    const list = [
      { qid: "a", at: new Date(2026, 11, 6, 23, 59).getTime(), level: "ilk" as const }, // last Sunday
      { qid: "b", at: mon, level: "ilk" as const },
      { qid: "c", at: new Date(2026, 11, 9, 9, 0).getTime(), level: "orta" as const },
    ];
    expect(countThisWeek(list, wed)).toBe(2);
  });

  it("YKS net: D − Y/4; each Lise question understood turns a wrong answer into a correct one (+1,25)", () => {
    expect(net(30, 23)).toBe(24.25);
    const one = liseNet([{ qid: "a", at: 1, level: "lise" }, { qid: "b", at: 2, level: "orta" }]);
    expect(one).toMatchObject({ base: 24.25, value: 25.5, converted: 1, correct: 31, wrong: 22 });
    expect(trNumber(one.value)).toBe("25,50");
    const many = liseNet(Array.from({ length: 40 }, (_, i) => ({ qid: `q${i}`, at: i, level: "lise" as const })));
    expect(many).toMatchObject({ converted: 23, wrong: 0, value: 53 });
  });
});

describe("a reset on any device (round 1 fix 12)", () => {
  it("clears this device's list when the store's reset id is new to it, once", () => {
    expect(afterReset("r1", "r2")).toEqual({ clear: true, seen: "r2" });
    expect(afterReset("r2", "r2")).toEqual({ clear: false, seen: "r2" });
  });

  it("a device that was closed during the reset, or never saw one, clears when it opens", () => {
    expect(afterReset(null, "r1")).toEqual({ clear: true, seen: "r1" });
  });

  it("a store that was never reset clears nothing", () => {
    expect(afterReset(null, null)).toEqual({ clear: false, seen: null });
    expect(afterReset("r1", null)).toEqual({ clear: false, seen: "r1" });
  });
});

describe("solution steps", () => {
  it("each solution's steps run in order, without gaps, to its end", () => {
    for (const s of SOLUTIONS) {
      const dur = s.durationInFrames / 30;
      s.steps.forEach((st, i) => {
        expect(st.n).toBe(i + 1);
        expect(st.end).toBeGreaterThan(st.start);
        if (i > 0) expect(st.start).toBe(s.steps[i - 1].end);
      });
      expect(s.steps[s.steps.length - 1].end).toBe(dur);
    }
  });

  it("finds the step playing at a second", () => {
    const kesir = SOLUTIONS.find((s) => s.id === "kesir")!;
    expect(stepAt(kesir, 1)).toBeNull();
    expect(stepAt(kesir, 11)?.n).toBe(2);
    expect(stepAt(kesir, 19.99)?.n).toBe(2);
    expect(stepAt(kesir, 29.9)?.n).toBe(3);
  });
});
