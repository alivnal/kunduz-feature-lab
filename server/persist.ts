// The store's JSON file under data/, so the state survives a dev-server restart. Kept apart from store.ts, whose pure
// state changes also run in the browser (the static build for GitHub Pages). © 2026 Ali Unal, https://github.com/alivnal
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { LabState } from "../shared/types.ts";
import { EMPTY_STATE } from "../shared/types.ts";
import { parseState } from "./store.ts";

/** Reads the saved state; a missing or broken file starts empty (the broken file is kept beside it). */
export function loadState(file: string): LabState {
  if (!existsSync(file)) return EMPTY_STATE;
  try {
    return parseState(JSON.parse(readFileSync(file, "utf8")));
  } catch {
    renameSync(file, `${file}.broken-${Date.now()}`);
    return EMPTY_STATE;
  }
}

/** Writes through a temp file and a rename, so a crash mid-write never leaves half a file. */
export function saveState(file: string, s: LabState) {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, JSON.stringify(s, null, 2));
  renameSync(tmp, file);
}
