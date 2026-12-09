// Levels (school stages) and the lab's feature switches. © 2026 Ali Unal, https://github.com/alivnal
import type { Level } from "../../shared/types";

export type Feature = "stepJump" | "momentComment" | "progress" | "kunduz";

export const FEATURES: { key: Feature; label: string; note: string }[] = [
  { key: "stepJump", label: "Adıma dön", note: "Adıma dokun: video o adıma gider, adımı tekrar oynatır." },
  { key: "momentComment", label: "Saniyeye yorum", note: "Kareye dokun: durur, çizersin, \"Burayı anlamadım\" o saniyeye bağlanır." },
  { key: "progress", label: "Sayaç ve net", note: "Anladığın sorular sayılır; Lise · YKS'de net hesaplanır." },
  { key: "kunduz", label: "Kunduz", note: "Soru, çözüm ve \"Şimdi anladım\" anında tepki verir." },
];

export const LEVELS: { id: Level; label: string; grades: string }[] = [
  { id: "ilk", label: "İlkokul", grades: "4-5. sınıf" },
  { id: "orta", label: "Ortaokul", grades: "6-7-8. sınıf" },
  { id: "lise", label: "Lise · YKS", grades: "10-12. sınıf" },
];

export const levelLabel = (l: Level) => LEVELS.find((x) => x.id === l)!.label;

/** What each level turns on (the approved module's beats, 7 Dec 2026). */
export const DEFAULTS: Record<Level, Record<Feature, boolean>> = {
  ilk: { stepJump: false, momentComment: false, progress: false, kunduz: true },
  orta: { stepJump: true, momentComment: false, progress: true, kunduz: true },
  lise: { stepJump: false, momentComment: true, progress: true, kunduz: false },
};

/**
 * How Kunduz shows up: İlkokul waits, watches and cheers with star eyes; Ortaokul cheers once at half size with open
 * eyes; Lise · YKS has no mascot (switched on there in the Lab panel, it behaves as on Ortaokul).
 */
export type Mascot = "big" | "small";
export const mascotFor = (l: Level): Mascot => (l === "ilk" ? "big" : "small");
