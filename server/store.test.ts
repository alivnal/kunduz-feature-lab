// © 2026 Ali Unal, https://github.com/alivnal
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { EMPTY_STATE, studentCanReply, waitsForTutor } from "../shared/types.ts";
import { loadState, saveState } from "./persist.ts";
import { addComment, addQuestion, answerComment, checkAnnotation, claimQuestion, replyComment, resetState, resolveComment, solveQuestion, StoreError } from "./store.ts";

const known = (id: string) => ["carpma", "kesir", "isaret"].includes(id);
const stroke = { color: "#2b81fc", width: 4, points: [[0.1, 0.2], [0.3, 0.4]] as [number, number][] };

function solved() {
  const { state, question } = addQuestion(EMPTY_STATE, { level: "lise", sampleId: "isaret" }, 1000, "q1");
  return { state: solveQuestion(claimQuestion(state, question.id, 2000), "q1", "isaret", known, 3000), id: question.id };
}

describe("store", () => {
  it("asks, claims and solves a question; each change raises rev", () => {
    const a = addQuestion(EMPTY_STATE, { level: "orta", sampleId: "kesir" }, 1, "q1");
    expect(a.state.rev).toBe(1);
    expect(a.question.status).toBe("waiting");
    const b = claimQuestion(a.state, "q1", 2);
    expect(b.questions[0]).toMatchObject({ status: "solving", claimedAt: 2 });
    const c = solveQuestion(b, "q1", "kesir", known, 3);
    expect(c.questions[0]).toMatchObject({ status: "solved", solutionId: "kesir", solvedAt: 3 });
    expect(c.rev).toBe(3);
  });

  it("a second claim (the wide tutor view and \"Otomatik eğitmen\" both claim) changes nothing, even after the solve", () => {
    const a = addQuestion(EMPTY_STATE, { level: "ilk", sampleId: "carpma" }, 1, "q1");
    const b = claimQuestion(a.state, "q1", 2);
    expect(claimQuestion(b, "q1", 5)).toBe(b);
    const c = solveQuestion(b, "q1", "carpma", known, 6);
    expect(claimQuestion(c, "q1", 7)).toBe(c);
    expect(c.questions[0]).toMatchObject({ status: "solved", claimedAt: 2 });
  });

  it("refuses a bad level, an empty question and an unknown solution", () => {
    expect(() => addQuestion(EMPTY_STATE, { level: "uni", sampleId: "kesir" })).toThrow(StoreError);
    expect(() => addQuestion(EMPTY_STATE, { level: "ilk" })).toThrow("Soru boş");
    const { state } = addQuestion(EMPTY_STATE, { level: "ilk", sampleId: "carpma" }, 1, "q1");
    expect(() => solveQuestion(state, "q1", "nope", known)).toThrow("Çözüm bulunamadı");
    expect(() => claimQuestion(state, "missing")).toThrow("Soru bulunamadı");
  });

  it("ties a comment to its second and keeps its drawing; the answer lands on the same comment", () => {
    const { state, id } = solved();
    const { state: s2, comment } = addComment(state, { questionId: id, t: 12.3456, text: " Burayı anlamadım ", annotation: { strokes: [stroke] } }, 4000, "c1");
    expect(comment).toMatchObject({ t: 12.35, text: "Burayı anlamadım", answer: null });
    expect(comment.annotation?.strokes).toHaveLength(1);
    const s3 = answerComment(s2, "c1", { text: "Eksi çarpı eksi artı.", annotation: null }, 5000);
    expect(s3.comments[0].answer).toEqual({ text: "Eksi çarpı eksi artı.", annotation: null, createdAt: 5000 });
  });

  it("refuses a comment before the solution, an empty one and a broken drawing", () => {
    const { state } = addQuestion(EMPTY_STATE, { level: "lise", sampleId: "isaret" }, 1, "q1");
    expect(() => addComment(state, { questionId: "q1", t: 3, text: "x" })).toThrow("Çözüm henüz gelmedi");
    const { state: s, id } = solved();
    expect(() => addComment(s, { questionId: id, t: 3, text: "  " })).toThrow("Yorum boş");
    expect(() => addComment(s, { questionId: id, t: -1, text: "x" })).toThrow("Saniye geçersiz");
    expect(() => checkAnnotation({ strokes: [{ ...stroke, color: "red" }] })).toThrow();
    expect(() => checkAnnotation({ strokes: [{ ...stroke, points: [[2, 0]] }] })).toThrow();
    expect(checkAnnotation({ strokes: [] })).toBeNull();
  });

  it("survives a restart: what is saved is loaded back; reset empties but keeps rev rising", () => {
    const dir = mkdtempSync(join(tmpdir(), "kfl-"));
    try {
      const file = join(dir, "store.json");
      const { state } = solved();
      saveState(file, state);
      expect(loadState(file)).toEqual(state);
      const r = resetState(state);
      expect(r.questions).toEqual([]);
      expect(r.rev).toBe(state.rev + 1);
      expect(loadState(join(dir, "missing.json"))).toEqual(EMPTY_STATE);
      // The reset id survives a restart too (round 1 fix 12).
      saveState(file, r);
      expect(loadState(file).resetId).toBe(r.resetId);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("every reset carries a new reset id; a store that was never reset, or saved before the id existed, has none", () => {
    expect(EMPTY_STATE.resetId).toBeNull();
    const a = resetState(solved().state, "r1");
    expect(a.resetId).toBe("r1");
    const b = resetState(a);
    expect(b.resetId).toEqual(expect.any(String));
    expect(b.resetId).not.toBe("r1");
    expect(resetState(b).resetId).not.toBe(b.resetId);
    // Questions and comments after a reset keep its id.
    expect(addQuestion(a, { level: "ilk", sampleId: "carpma" }, 1, "q9").state.resetId).toBe("r1");
    const dir = mkdtempSync(join(tmpdir(), "kfl-"));
    try {
      const file = join(dir, "store.json");
      writeFileSync(file, JSON.stringify({ rev: 7, questions: [], comments: [] }));
      expect(loadState(file)).toEqual({ rev: 7, resetId: null, questions: [], comments: [] });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("C6 (a): the thread under the answer takes turns, the student's line first, and waitsForTutor follows it", () => {
    const { state, id } = solved();
    const s1 = addComment(state, { questionId: id, t: 4, text: "Burayı anlamadım" }, 4000, "c1").state;
    expect(s1.comments[0]).toMatchObject({ replies: [], resolvedAt: null });
    expect(waitsForTutor(s1.comments[0])).toBe(true);
    expect(() => replyComment(s1, "c1", { by: "student", text: "x" })).toThrow("Eğitmen henüz cevap vermedi");
    const s2 = answerComment(s1, "c1", { text: "Eksi çarpı eksi artı." }, 5000);
    expect(waitsForTutor(s2.comments[0])).toBe(false);
    expect(studentCanReply(s2.comments[0])).toBe(true);
    // The tutor cannot write again before the student does; the student cannot write twice in a row.
    expect(() => replyComment(s2, "c1", { by: "tutor", text: "x" })).toThrow("Sıra karşı tarafta");
    expect(() => replyComment(s2, "c1", { by: "student", text: "   " })).toThrow("Satır boş");
    expect(() => replyComment(s2, "c1", { by: "kai", text: "x" })).toThrow("Yazan geçersiz");
    const s3 = replyComment(s2, "c1", { by: "student", text: " Hâlâ anlamadım, neden eksi? " }, 6000, "r1");
    expect(s3.rev).toBe(s2.rev + 1);
    expect(s3.comments[0].replies).toEqual([{ id: "r1", by: "student", text: "Hâlâ anlamadım, neden eksi?", createdAt: 6000 }]);
    expect(waitsForTutor(s3.comments[0])).toBe(true);
    expect(() => replyComment(s3, "c1", { by: "student", text: "x" })).toThrow("Sıra karşı tarafta");
    const s4 = replyComment(s3, "c1", { by: "tutor", text: "İki eksi bir artı yapar." }, 7000, "r2");
    expect(s4.comments[0].replies.map((r) => r.by)).toEqual(["student", "tutor"]);
    expect(studentCanReply(s4.comments[0])).toBe(true);
    expect(() => replyComment(s4, "missing", { by: "student", text: "x" })).toThrow("Yorum bulunamadı");
  });

  it("C6 (a): \"Anladım\" closes the moment once: no one waits on it and it takes no more lines", () => {
    const { state, id } = solved();
    const s1 = addComment(state, { questionId: id, t: 4, text: "Burayı anlamadım" }, 4000, "c1").state;
    expect(() => resolveComment(s1, "c1")).toThrow("Eğitmen henüz cevap vermedi");
    const s2 = replyComment(answerComment(s1, "c1", { text: "Eksi çarpı eksi artı." }, 5000), "c1", { by: "student", text: "Neden?" }, 6000, "r1");
    expect(waitsForTutor(s2.comments[0])).toBe(true);
    // Closed while the tutor's reply is still due: the tutor's count drops it.
    const s3 = resolveComment(s2, "c1", 8000);
    expect(s3.comments[0].resolvedAt).toBe(8000);
    expect(waitsForTutor(s3.comments[0])).toBe(false);
    expect(studentCanReply(s3.comments[0])).toBe(false);
    expect(resolveComment(s3, "c1", 9000)).toBe(s3);
    expect(() => replyComment(s3, "c1", { by: "tutor", text: "x" })).toThrow("Bu an kapandı");
  });

  it("C6 (a): a store saved before the thread existed loads with open moments and empty threads", () => {
    const dir = mkdtempSync(join(tmpdir(), "kfl-"));
    try {
      const file = join(dir, "store.json");
      const old = { id: "c1", questionId: "q1", t: 4, text: "x", annotation: null, createdAt: 1, answer: { text: "y", annotation: null, createdAt: 2 } };
      writeFileSync(file, JSON.stringify({ rev: 3, resetId: null, questions: [], comments: [old] }));
      const c = loadState(file).comments[0];
      expect(c).toEqual({ ...old, replies: [], resolvedAt: null });
      expect(studentCanReply(c)).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
