// Types shared by the dev-server store (server/) and the app (src/). © 2026 Ali Unal, https://github.com/alivnal

/** School stages (Ali, 7 Dec 2026): İlkokul 4-5, Ortaokul 6-7-8, Lise · YKS 10-12. */
export type Level = "ilk" | "orta" | "lise";

/** Freehand drawing on the frame, as Kunspector stores it: coordinates are fractions (0..1) of the frame. */
export type Stroke = { color: string; width: number; points: [number, number][] };
export type Annotation = { strokes: Stroke[] };

export type QuestionStatus = "waiting" | "solving" | "solved";

export type Question = {
  id: string;
  createdAt: number;
  /** The level the student was on when asking. */
  level: Level;
  /** A sample question (src/lib/samples.ts), or null for a photo. */
  sampleId: string | null;
  /** Served path of an uploaded photo (/uploads/<id>.jpg), or null for a sample. */
  photo: string | null;
  status: QuestionStatus;
  claimedAt: number | null;
  solvedAt: number | null;
  /** The tutor solution sent (src/solutions), once solved. */
  solutionId: string | null;
};

export type Answer = { text: string; annotation: Annotation | null; createdAt: number };

/** A line under the tutor's answer (round 2 C6 a): the student's "Hâlâ anlamadım", then the tutor's next answer. */
export type Reply = { id: string; by: "student" | "tutor"; text: string; createdAt: number };

/** A moment comment: tied to a second of the solution, with an optional drawing; the tutor answers on the same moment. */
export type MomentComment = {
  id: string;
  questionId: string;
  /** Seconds into the solution. */
  t: number;
  text: string;
  annotation: Annotation | null;
  createdAt: number;
  answer: Answer | null;
  /** Round 2 C6 (a): the thread under the answer, oldest first. */
  replies: Reply[];
  /** Round 2 C6 (a): when the student said "Anladım"; the moment is closed from then on. */
  resolvedAt: number | null;
};

/** The tutor has something to answer: no answer yet, or the student's line is the last word. A closed moment waits for no one. */
export function waitsForTutor(c: MomentComment): boolean {
  if (c.resolvedAt != null) return false;
  if (!c.answer) return true;
  return c.replies.length > 0 && c.replies[c.replies.length - 1].by === "student";
}

/** The student can say "Hâlâ anlamadım": the tutor's answer or reply is the last word and the moment is open. */
export function studentCanReply(c: MomentComment): boolean {
  return !!c.answer && c.resolvedAt == null && !waitsForTutor(c);
}

export type LabState = {
  rev: number;
  /**
   * A new id on every "Her şeyi sıfırla"; null until the first one. Each device compares it with the one it last saw and
   * clears its own "Şimdi anladım" list when it differs (round 1 fix 12), so a reset reaches every device's counter.
   */
  resetId: string | null;
  questions: Question[];
  comments: MomentComment[];
};

export const EMPTY_STATE: LabState = { rev: 0, resetId: null, questions: [], comments: [] };
