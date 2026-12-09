// "Şimdi anladım" and what it counts: the questions understood this week and, on Lise · YKS, the net.
// Pure functions (progress.test.ts) plus the device's list in localStorage. © 2026 Ali Unal, https://github.com/alivnal
import type { Level } from "../../shared/types";
import { readLocal, useLocal, writeLocal } from "./local";

export type Understood = { qid: string; at: number; level: Level };

const KEY = "kfl.understood.v1";
/** The week's goal on the counter card. */
export const WEEK_GOAL = 5;
/** The sample practice exam the net starts from (YKS: 4 wrong answers take one correct one away). */
export const SAMPLE_EXAM = { correct: 30, wrong: 23 };

/** Adds a question once; a second tap on the same question changes nothing. */
export function markUnderstood(list: Understood[], qid: string, level: Level, now: number): Understood[] {
  if (list.some((u) => u.qid === qid)) return list;
  return [...list, { qid, at: now, level }];
}

/** Monday 00:00 of the local week that holds `now`. */
export function weekStart(now: number): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - day);
  return d.getTime();
}

export function countThisWeek(list: Understood[], now: number): number {
  const from = weekStart(now);
  return list.filter((u) => u.at >= from && u.at <= now).length;
}

export const net = (correct: number, wrong: number) => correct - wrong / 4;

/**
 * The net after the questions understood on Lise · YKS: each one was a wrong answer in the exam and now counts as a
 * correct one (+1,25 each), until no wrong answer is left.
 */
export function liseNet(list: Understood[], exam = SAMPLE_EXAM) {
  const converted = Math.min(exam.wrong, list.filter((u) => u.level === "lise").length);
  return {
    base: net(exam.correct, exam.wrong),
    value: net(exam.correct + converted, exam.wrong - converted),
    converted,
    correct: exam.correct + converted,
    wrong: exam.wrong - converted,
  };
}

/** Turkish number: decimal comma, `digits` places. */
export const trNumber = (n: number, digits = 2) => n.toLocaleString("tr-TR", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const useUnderstood = () => useLocal<Understood[]>(KEY, []);

export function understand(qid: string, level: Level) {
  const list = readLocal<Understood[]>(KEY, []);
  const next = markUnderstood(list, qid, level, Date.now());
  if (next !== list) writeLocal(KEY, next);
  return next !== list;
}

export const clearUnderstood = () => writeLocal(KEY, null);

const RESET_SEEN_KEY = "kfl.resetSeen.v1";

/**
 * Round 1 fix 12: the store's reset id against the one this device last saw. A different id means "Her şeyi sıfırla"
 * was pressed on some device since (maybe while this one was closed): clear this device's list. A store that was never
 * reset (null) clears nothing and keeps what was seen.
 */
export function afterReset(seen: string | null, resetId: string | null): { clear: boolean; seen: string | null } {
  if (resetId == null) return { clear: false, seen };
  return { clear: resetId !== seen, seen: resetId };
}

/** Runs the rule on this device's storage for every state the store pushes; true when the list was cleared. */
export function syncReset(resetId: string | null | undefined): boolean {
  const seen = readLocal<string | null>(RESET_SEEN_KEY, null);
  const r = afterReset(seen, resetId ?? null);
  if (r.clear) clearUnderstood();
  if (r.seen !== seen) writeLocal(RESET_SEEN_KEY, r.seen);
  return r.clear;
}
