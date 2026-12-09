// The tutor solutions' facts: ids, titles, tags and the known step times. The drawings that follow these times live in
// src/solutions/*.tsx (Remotion compositions). Shared by the store, the app and remotion/Root.tsx.
// © 2026 Ali Unal, https://github.com/alivnal
import type { Level } from "./types.ts";

export const FPS = 30;
export const WIDTH = 1280;
export const HEIGHT = 720;

export type Step = {
  n: number;
  /** Short name under the step indicator. */
  title: string;
  /** One line under the name. */
  sub: string;
  /** Seconds into the solution. */
  start: number;
  end: number;
};

export type SolutionMeta = {
  id: string;
  title: string;
  level: Level;
  /** "Sorunun konusunu belirledim: ..." */
  topic: string;
  tags: string[];
  /** The answer, on the "Şimdi anladım" moment. */
  answer: string;
  durationInFrames: number;
  steps: Step[];
};

export const SOLUTIONS: SolutionMeta[] = [
  {
    id: "carpma",
    title: "Çarpma · 6 × 8",
    level: "ilk",
    topic: "Matematik · Çarpma",
    tags: ["Matematik", "Çarpma"],
    answer: "6 × 8 = 48",
    durationInFrames: 30 * FPS,
    steps: [
      { n: 1, title: "6 sıra", sub: "sıraları say", start: 3, end: 11 },
      { n: 2, title: "Her sırada 8", sub: "bir sırayı say", start: 11, end: 19 },
      { n: 3, title: "6 × 8 = 48", sub: "8'er say", start: 19, end: 30 },
    ],
  },
  {
    id: "kesir",
    title: "Kesir problemi",
    level: "orta",
    topic: "Matematik · Çokgenler ve Dörtgenler",
    tags: ["Matematik", "Kesirler", "Kare"],
    answer: "2/8 = 1/4",
    durationInFrames: 30 * FPS,
    steps: [
      { n: 1, title: "Toplam parça", sub: "8 eş üçgen", start: 3, end: 11 },
      { n: 2, title: "Boyalı parça", sub: "2 üçgen", start: 11, end: 20 },
      { n: 3, title: "Oran", sub: "2/8 = 1/4", start: 20, end: 30 },
    ],
  },
  {
    id: "isaret",
    title: "İşaret kuralları",
    level: "lise",
    topic: "Lise Matematik · Sayı Kümeleri",
    tags: ["TYT Matematik", "Tam Sayılar"],
    answer: "Cevap: D) 10",
    durationInFrames: 30 * FPS,
    steps: [
      { n: 1, title: "İki eksi", sub: "(−2)·(−2) = +4", start: 3, end: 11 },
      { n: 2, title: "Farklı işaret", sub: "(−2)·(+3) = −6", start: 11, end: 18 },
      { n: 3, title: "Çıkarma", sub: "4 − (−6) = 10", start: 18, end: 25 },
      { n: 4, title: "Cevap", sub: "D) 10", start: 25, end: 30 },
    ],
  },
];

export const solutionById = (id: string | null | undefined) => SOLUTIONS.find((s) => s.id === id) ?? null;

export const durationSec = (s: SolutionMeta) => s.durationInFrames / FPS;

/** The step playing at a second, or null before the first step starts. */
export function stepAt(s: SolutionMeta, sec: number): Step | null {
  let cur: Step | null = null;
  for (const st of s.steps) if (sec >= st.start - 1e-6) cur = st;
  return cur;
}
