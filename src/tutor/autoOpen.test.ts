// © 2026 Ali Unal, https://github.com/alivnal
import { describe, expect, it } from "vitest";
import type { Question, QuestionStatus } from "../../shared/types";
import { autoOpen, statuses } from "./autoOpen";

const q = (id: string, status: QuestionStatus, at: number): Question =>
  ({ id, createdAt: at, level: "ilk", sampleId: "carpma", photo: null, status, claimedAt: null, solvedAt: null, solutionId: status === "solved" ? "carpma" : null });

/** One look of the view, the way TutorView runs it: the result's `seen` goes into the next look. */
function look(qs: Question[], sel: string | null, seen: ReturnType<typeof statuses> | null, hold = false) {
  return autoOpen(qs, sel, seen, hold);
}

describe("wide tutor view: what opens by itself", () => {
  it("first load: the newest question that still needs the tutor, else the newest; nothing with no questions", () => {
    expect(look([], null, null).open).toBeNull();
    expect(look([q("a", "waiting", 1), q("b", "waiting", 2), q("c", "solved", 3)], null, null).open).toBe("b");
    expect(look([q("a", "solved", 1), q("b", "solved", 2)], null, null).open).toBe("b");
    // The open question is gone (reset): start again.
    expect(look([], "a", { a: "waiting" }).open).toBeNull();
  });

  it("an unsolved open question is never left, even when newer ones wait", () => {
    const qs = [q("a", "solving", 1), q("b", "waiting", 2), q("c", "waiting", 3)];
    expect(look(qs, "a", statuses([qs[0]])).open).toBe("a");
  });

  it("the open question becomes solved: the newest waiting one opens", () => {
    const before = [q("a", "solving", 1), q("b", "waiting", 2), q("c", "waiting", 3)];
    const seen = look(before, "a", null).seen;
    const after = [q("a", "solved", 1), q("b", "waiting", 2), q("c", "waiting", 3)];
    expect(look(after, "a", seen).open).toBe("c");
  });

  it("solved with nothing waiting: it stays; a question that comes in later opens", () => {
    const s1 = look([q("a", "solving", 1)], "a", null).seen;
    const solved = [q("a", "solved", 1)];
    const r = look(solved, "a", s1);
    expect(r.open).toBe("a");
    expect(look([...solved, q("b", "waiting", 2)], "a", r.seen).open).toBe("b");
    // A question that came in and was claimed elsewhere before the view saw it does not move the view.
    expect(look([...solved, q("b", "solving", 2)], "a", r.seen).open).toBe("a");
  });

  it("a solved question picked by hand while others wait stays open", () => {
    const qs = [q("a", "solved", 1), q("b", "solving", 2), q("c", "waiting", 3)];
    const seen = look(qs, "b", null).seen;
    expect(look(qs, "a", seen).open).toBe("a");
  });

  it("while the tutor writes an answer or draws, a new question waits; it opens once the answer is sent or cancelled", () => {
    const solved = [q("a", "solved", 1)];
    const s1 = look(solved, "a", { a: "solving" }).seen;
    const withNew = [...solved, q("b", "waiting", 2)];
    const held = look(withNew, "a", s1, true);
    expect(held.open).toBe("a");
    expect(held.seen).toBe(s1);
    // An answer posted meanwhile changes the store again; still held.
    expect(look(withNew, "a", held.seen, true).open).toBe("a");
    expect(look(withNew, "a", held.seen, false).open).toBe("b");
  });
});
