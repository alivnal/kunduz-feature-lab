// The level switch and the per-level feature switches, kept on this device. © 2026 Ali Unal, https://github.com/alivnal
import type { Level } from "../../shared/types";
import { DEFAULTS, type Feature } from "./levels";
import { readLocal, useLocal, writeLocal } from "./local";

const LEVEL_KEY = "kfl.level";
/** One device on its own plays the tutor too (Lab panel). */
export const AUTO_TUTOR_KEY = "kfl.autoTutor";
const flagsKey = (l: Level) => `kfl.flags.${l}`;
type Overrides = Partial<Record<Feature, boolean>>;

export function useLevel(): Level {
  const l = useLocal<Level>(LEVEL_KEY, "ilk");
  return l === "ilk" || l === "orta" || l === "lise" ? l : "ilk";
}

export const setLevel = (l: Level) => writeLocal(LEVEL_KEY, l);

/** The level's defaults with this device's switches on top. */
export function useFlags(level: Level): Record<Feature, boolean> {
  const over = useLocal<Overrides>(flagsKey(level), {});
  return { ...DEFAULTS[level], ...over };
}

export function setFlag(level: Level, key: Feature, on: boolean) {
  const over = { ...readLocal<Overrides>(flagsKey(level), {}) };
  if (DEFAULTS[level][key] === on) delete over[key];
  else over[key] = on;
  writeLocal(flagsKey(level), Object.keys(over).length ? over : null);
}

export const resetFlags = (level: Level) => writeLocal(flagsKey(level), null);

export const hasOverrides = (level: Level) => Object.keys(readLocal<Overrides>(flagsKey(level), {})).length > 0;

/**
 * The states' look where the line beaver is not (Ortaokul, Lise · YKS): "logo", Kunduz's eyes from the logo inside the drawings (Ali,
 * 9 Dec 2026: "kunduz logosuyla ve kimlikle ... öyle bir versiyon deneyelim"), or "plain", the drawings alone (the first
 * version, kept beside it). Switched on the Durumlar page; this device only.
 */
export type StateLook = "logo" | "plain";
const STATE_LOOK_KEY = "kfl.stateLook";
export function useStateLook(): StateLook {
  return useLocal<StateLook>(STATE_LOOK_KEY, "logo") === "plain" ? "plain" : "logo";
}
export const setStateLook = (l: StateLook) => writeLocal(STATE_LOOK_KEY, l === "logo" ? null : l);
