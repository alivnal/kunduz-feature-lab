// The lab's shared store: questions, solutions sent, moment comments and answers, as pure state changes (tested in
// store.test.ts). The dev server keeps them in a JSON file (persist.ts); the static build for GitHub Pages runs them in
// the page (src/lib/localStore.ts). © 2026 Ali Unal, https://github.com/alivnal
import type { Annotation, LabState, Level, MomentComment, Question, Reply } from "../shared/types.ts";
import { EMPTY_STATE, studentCanReply, waitsForTutor } from "../shared/types.ts";

// Ids come from the Web Crypto API, which Node and the browser both have.
const randomUUID = (): string => globalThis.crypto.randomUUID();

export class StoreError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

const LEVELS: Level[] = ["ilk", "orta", "lise"];
const HEX = /^#[0-9a-fA-F]{6}$/;

/** Checks a drawing the way Kunspector's annotationSchema does: at most 50 strokes of at most 2000 points in 0..1. */
export function checkAnnotation(a: unknown): Annotation | null {
  if (a == null) return null;
  const strokes = (a as Annotation).strokes;
  if (!Array.isArray(strokes) || strokes.length === 0) return null;
  if (strokes.length > 50) throw new StoreError("Çizim çok uzun");
  for (const s of strokes) {
    if (!s || typeof s.color !== "string" || !HEX.test(s.color)) throw new StoreError("Çizim rengi geçersiz");
    if (typeof s.width !== "number" || s.width < 1 || s.width > 20) throw new StoreError("Çizim kalınlığı geçersiz");
    if (!Array.isArray(s.points) || s.points.length < 1 || s.points.length > 2000) throw new StoreError("Çizim noktaları geçersiz");
    for (const p of s.points) {
      if (!Array.isArray(p) || p.length !== 2 || p.some((n) => typeof n !== "number" || !(n >= 0 && n <= 1))) throw new StoreError("Çizim noktası geçersiz");
    }
  }
  return { strokes: strokes.map((s) => ({ color: s.color, width: s.width, points: s.points.map((p) => [p[0], p[1]] as [number, number]) })) };
}

const findQuestion = (s: LabState, id: string) => {
  const q = s.questions.find((x) => x.id === id);
  if (!q) throw new StoreError("Soru bulunamadı", 404);
  return q;
};

const bump = (s: LabState, patch: Partial<LabState>): LabState => ({ ...s, ...patch, rev: s.rev + 1 });

export function addQuestion(s: LabState, input: { level: unknown; sampleId?: unknown; photo?: string | null }, now = Date.now(), id: string = randomUUID()): { state: LabState; question: Question } {
  if (!LEVELS.includes(input.level as Level)) throw new StoreError("Seviye geçersiz");
  const sampleId = typeof input.sampleId === "string" && input.sampleId ? input.sampleId : null;
  const photo = input.photo ?? null;
  if (!sampleId && !photo) throw new StoreError("Soru boş");
  const question: Question = { id, createdAt: now, level: input.level as Level, sampleId, photo, status: "waiting", claimedAt: null, solvedAt: null, solutionId: null };
  return { state: bump(s, { questions: [...s.questions, question] }), question };
}

/** The tutor starts on a question: "Uygun eğitmen aranıyor" becomes "Eğitmen sorunu çözüyor". */
export function claimQuestion(s: LabState, id: string, now = Date.now()): LabState {
  const q = findQuestion(s, id);
  if (q.status !== "waiting") return s;
  return bump(s, { questions: s.questions.map((x) => (x.id === id ? { ...x, status: "solving", claimedAt: now } : x)) });
}

export function solveQuestion(s: LabState, id: string, solutionId: unknown, known: (id: string) => boolean, now = Date.now()): LabState {
  const q = findQuestion(s, id);
  if (typeof solutionId !== "string" || !known(solutionId)) throw new StoreError("Çözüm bulunamadı");
  if (q.status === "solved" && q.solutionId === solutionId) return s;
  return bump(s, {
    questions: s.questions.map((x) => (x.id === id ? { ...x, status: "solved", solutionId, claimedAt: x.claimedAt ?? now, solvedAt: now } : x)),
  });
}

export function addComment(s: LabState, input: { questionId: unknown; t: unknown; text: unknown; annotation?: unknown }, now = Date.now(), id: string = randomUUID()): { state: LabState; comment: MomentComment } {
  const q = findQuestion(s, String(input.questionId));
  if (q.status !== "solved") throw new StoreError("Çözüm henüz gelmedi");
  const t = Number(input.t);
  if (!Number.isFinite(t) || t < 0 || t > 3600) throw new StoreError("Saniye geçersiz");
  const text = typeof input.text === "string" ? input.text.trim().slice(0, 500) : "";
  const annotation = checkAnnotation(input.annotation);
  if (!text && !annotation) throw new StoreError("Yorum boş");
  const comment: MomentComment = { id, questionId: q.id, t: Math.round(t * 100) / 100, text, annotation, createdAt: now, answer: null, replies: [], resolvedAt: null };
  return { state: bump(s, { comments: [...s.comments, comment] }), comment };
}

export function answerComment(s: LabState, id: string, input: { text: unknown; annotation?: unknown }, now = Date.now()): LabState {
  findComment(s, id);
  const text = typeof input.text === "string" ? input.text.trim().slice(0, 1000) : "";
  const annotation = checkAnnotation(input.annotation);
  if (!text && !annotation) throw new StoreError("Cevap boş");
  return bump(s, { comments: s.comments.map((c) => (c.id === id ? { ...c, answer: { text, annotation, createdAt: now } } : c)) });
}

const findComment = (s: LabState, id: string) => {
  const c = s.comments.find((x) => x.id === id);
  if (!c) throw new StoreError("Yorum bulunamadı", 404);
  return c;
};

/**
 * Round 2 C6 (a): a line under the answer. The student's "Hâlâ anlamadım" when the tutor has the last word; the tutor's
 * next answer when the student has. A closed moment takes none.
 */
export function replyComment(s: LabState, id: string, input: { by: unknown; text: unknown }, now = Date.now(), replyId: string = randomUUID()): LabState {
  const c = findComment(s, id);
  if (input.by !== "student" && input.by !== "tutor") throw new StoreError("Yazan geçersiz");
  if (c.resolvedAt != null) throw new StoreError("Bu an kapandı");
  if (!c.answer) throw new StoreError("Eğitmen henüz cevap vermedi");
  if (input.by === "student" ? !studentCanReply(c) : !waitsForTutor(c)) throw new StoreError("Sıra karşı tarafta");
  const text = typeof input.text === "string" ? input.text.trim().slice(0, input.by === "student" ? 500 : 1000) : "";
  if (!text) throw new StoreError("Satır boş");
  const reply: Reply = { id: replyId, by: input.by, text, createdAt: now };
  return bump(s, { comments: s.comments.map((x) => (x.id === id ? { ...x, replies: [...x.replies, reply] } : x)) });
}

/** Round 2 C6 (a): the student's "Anladım" closes the moment; a second tap changes nothing. */
export function resolveComment(s: LabState, id: string, now = Date.now()): LabState {
  const c = findComment(s, id);
  if (!c.answer) throw new StoreError("Eğitmen henüz cevap vermedi");
  if (c.resolvedAt != null) return s;
  return bump(s, { comments: s.comments.map((x) => (x.id === id ? { ...x, resolvedAt: now } : x)) });
}

/** A comment saved before C6 has no thread and is open. */
const withThread = (c: MomentComment): MomentComment => ({ ...c, replies: Array.isArray(c.replies) ? c.replies : [], resolvedAt: typeof c.resolvedAt === "number" ? c.resolvedAt : null });

/** A saved state (file or browser storage) read back: throws on a wrong shape, fills in what older saves lack. */
export function parseState(raw: unknown): LabState {
  const s = raw as LabState;
  if (!s || !Array.isArray(s.questions) || !Array.isArray(s.comments)) throw new Error("shape");
  return { rev: Number(s.rev) || 0, resetId: typeof s.resetId === "string" ? s.resetId : null, questions: s.questions, comments: s.comments.map(withThread) };
}

/** Empties the store and gives it a new reset id, which tells every device to clear its own counter (round 1 fix 12). */
export function resetState(s: LabState, resetId: string = randomUUID()): LabState {
  return { ...EMPTY_STATE, rev: s.rev + 1, resetId };
}
