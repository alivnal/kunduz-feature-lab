// Which question the wide tutor view opens by itself (round 1 live check, fix 4, Ali, 7 Dec 2026). Pure, so the rule is
// tested in autoOpen.test.ts; TutorView calls it on every store change and claims what it opens if it is waiting.
// © 2026 Ali Unal, https://github.com/alivnal
import type { Question, QuestionStatus } from "../../shared/types";

/** Each question's status at the view's last look, by id. */
export type Seen = Record<string, QuestionStatus>;

export const statuses = (questions: Question[]): Seen => Object.fromEntries(questions.map((q) => [q.id, q.status]));

/**
 * Wide screens only (phones start on the list, a tap opens and claims). Returns the question the view should have open,
 * and what it has seen now.
 * - Nothing open (first load, or the open one is gone): the newest question that still needs the tutor, else the newest.
 * - The open question became solved, or a new question came in while a solved one is open: the newest waiting question,
 *   as the list shows it (newest first). With nothing waiting the view stays on the solved one, where moment comments
 *   arrive.
 * - A question picked by hand stays open; an unsolved open question is never left.
 * - `hold` (the tutor is writing an answer to a moment comment or drawing on the frame): nothing moves, and `seen` keeps
 *   its old value, so a question that came in meanwhile still counts as new once the answer is sent or cancelled.
 *
 * `questions` are in store order, oldest first.
 */
export function autoOpen(questions: Question[], sel: string | null, seen: Seen | null, hold: boolean): { open: string | null; seen: Seen | null } {
  const cur = sel ? questions.find((q) => q.id === sel) : undefined;
  if (cur && hold) return { open: sel, seen };
  const now = statuses(questions);
  const newest = [...questions].reverse();
  if (!cur) {
    const next = newest.find((q) => q.status !== "solved") ?? newest[0];
    return { open: next?.id ?? null, seen: now };
  }
  const waiting = newest.find((q) => q.status === "waiting");
  if (cur.status !== "solved" || !waiting || !seen) return { open: cur.id, seen: now };
  const becameSolved = seen[cur.id] !== undefined && seen[cur.id] !== "solved";
  const cameIn = newest.some((q) => q.status === "waiting" && seen[q.id] === undefined);
  return { open: becameSolved || cameIn ? waiting.id : cur.id, seen: now };
}
