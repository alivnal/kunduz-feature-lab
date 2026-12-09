// Sample questions the student can send without a camera; each matches one tutor solution.
// © 2026 Ali Unal, https://github.com/alivnal
import type { Level } from "../../shared/types";

export type Sample = { id: string; level: Level; label: string; solutionId: string };

export const SAMPLES: Sample[] = [
  { id: "carpma", level: "ilk", label: "6 × 8 = ?", solutionId: "carpma" },
  { id: "kesir", level: "orta", label: "Kesir problemi", solutionId: "kesir" },
  { id: "isaret", level: "lise", label: "İşaret kuralları", solutionId: "isaret" },
];

export const sampleById = (id: string | null | undefined) => SAMPLES.find((s) => s.id === id) ?? null;

/** The level's own sample first. */
export const samplesFor = (l: Level) => [...SAMPLES.filter((s) => s.level === l), ...SAMPLES.filter((s) => s.level !== l)];
