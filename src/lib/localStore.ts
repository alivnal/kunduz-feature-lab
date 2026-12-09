// The static build's store (GitHub Pages has no server): the same pure state changes as the dev server
// (server/store.ts), kept in this browser's localStorage. Every tab of this browser sees each change at once through
// the storage event, so the student and the tutor view stay live side by side in two tabs. Two devices do not share
// it. © 2026 Ali Unal, https://github.com/alivnal
import { solutionById } from "../../shared/solutions";
import type { LabState } from "../../shared/types";
import { EMPTY_STATE } from "../../shared/types";
import { addComment, addQuestion, answerComment, claimQuestion, parseState, replyComment, resetState, resolveComment, solveQuestion, StoreError } from "../../server/store";

const KEY = "kfl.store.v1";
const PHOTO = /^data:image\/(jpeg|png|webp);base64,/;

export function readLocal(): LabState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? parseState(JSON.parse(raw)) : EMPTY_STATE;
  } catch {
    return EMPTY_STATE;
  }
}

/** Calls `cb` with the new state whenever another tab of this browser changes the store. */
export function onLocalChange(cb: (s: LabState) => void): () => void {
  const f = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) cb(readLocal());
  };
  addEventListener("storage", f);
  return () => removeEventListener("storage", f);
}

let mine: ((s: LabState) => void) | null = null;
/** This tab's own listener (the storage event fires in the other tabs only). */
export function onOwnChange(cb: (s: LabState) => void) {
  mine = cb;
}

function commit(prev: LabState, next: LabState) {
  if (next === prev) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    throw new StoreError("Tarayıcının hafızası doldu. Lab panelinden \"Her şeyi sıfırla\" ile boşalt.", 507);
  }
  mine?.(next);
}

/** The dev server's POST routes (server/plugin.ts), run against this browser's store. Returns what the route returns. */
export function localPost(path: string, body: Record<string, unknown>): unknown {
  const state = readLocal();
  let m: RegExpExecArray | null;
  if (path === "/api/questions") {
    const photo = body.photo != null ? (typeof body.photo === "string" && PHOTO.test(body.photo) ? body.photo : null) : null;
    if (body.photo != null && !photo) throw new StoreError("Fotoğraf okunamadı");
    const { state: next, question } = addQuestion(state, { level: body.level, sampleId: body.sampleId, photo });
    commit(state, next);
    return question;
  }
  if ((m = /^\/api\/questions\/([\w-]+)\/claim$/.exec(path))) return commit(state, claimQuestion(state, m[1])), { ok: true };
  if ((m = /^\/api\/questions\/([\w-]+)\/solve$/.exec(path))) return commit(state, solveQuestion(state, m[1], body.solutionId, (id) => !!solutionById(id))), { ok: true };
  if (path === "/api/comments") {
    const { state: next, comment } = addComment(state, { questionId: body.questionId, t: body.t, text: body.text, annotation: body.annotation });
    commit(state, next);
    return comment;
  }
  if ((m = /^\/api\/comments\/([\w-]+)\/answer$/.exec(path))) return commit(state, answerComment(state, m[1], { text: body.text, annotation: body.annotation })), { ok: true };
  if ((m = /^\/api\/comments\/([\w-]+)\/reply$/.exec(path))) return commit(state, replyComment(state, m[1], { by: body.by, text: body.text })), { ok: true };
  if ((m = /^\/api\/comments\/([\w-]+)\/resolve$/.exec(path))) return commit(state, resolveComment(state, m[1])), { ok: true };
  if (path === "/api/reset") return commit(state, resetState(state)), { ok: true };
  throw new StoreError("Bulunamadı", 404);
}
