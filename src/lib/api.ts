// The shared store as the app sees it: one Server-Sent Events stream per page, the whole state on every change.
// © 2026 Ali Unal, https://github.com/alivnal
import { useSyncExternalStore } from "react";
import type { Annotation, LabState, Level } from "../../shared/types";
import { EMPTY_STATE } from "../../shared/types";
import { localPost, onLocalChange, onOwnChange, readLocal } from "./localStore";
import { syncReset } from "./progress";

/**
 * The static build for GitHub Pages (`npm run build:pages`): no server, the store lives in this browser (localStore.ts),
 * so the student and tutor views are live between tabs of one browser, not between devices.
 */
export const STATIC = import.meta.env.VITE_LAB_STATIC === "1";

type Snapshot = { state: LabState; online: boolean; loaded: boolean };
let snap: Snapshot = { state: EMPTY_STATE, online: false, loaded: false };
const listeners = new Set<() => void>();
let source: EventSource | null = null;
let local = false;

function set(next: Partial<Snapshot>) {
  snap = { ...snap, ...next };
  for (const l of listeners) l();
}

function connect() {
  if (STATIC) {
    if (local) return;
    local = true;
    const take = (state: LabState) => {
      syncReset(state.resetId);
      set({ state, loaded: true, online: true });
    };
    onOwnChange(take);
    onLocalChange(take);
    take(readLocal());
    return;
  }
  if (source) return;
  source = new EventSource("/api/events");
  source.onopen = () => set({ online: true });
  source.onmessage = (e) => {
    const state = JSON.parse(e.data) as LabState;
    // An older state can arrive after a newer POST reply on a slow phone: keep the newest.
    if (!snap.loaded || state.rev >= snap.state.rev || state.rev === 0) {
      // A reset pressed on any device, now or while this page was closed, clears this device's counter before the
      // new state is drawn (round 1 fix 12).
      syncReset(state.resetId);
      set({ state, loaded: true, online: true });
    }
  };
  // EventSource reconnects by itself (retry: 1500 from the server).
  source.onerror = () => set({ online: false });
}

export function useLab(): Snapshot {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      connect();
      return () => listeners.delete(cb);
    },
    () => snap,
    () => snap,
  );
}

/** What every POST says when it cannot reach the server at all (the browser's own text is "Failed to fetch"). */
export const NETWORK_ERROR = "Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.";

async function post<T = unknown>(path: string, body: unknown = {}): Promise<T> {
  if (STATIC) return localPost(path, body as Record<string, unknown>) as T;
  let res: Response;
  try {
    res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new Error(NETWORK_ERROR);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Hata ${res.status}`);
  return data as T;
}

export const api = {
  askSample: (level: Level, sampleId: string) => post("/api/questions", { level, sampleId }),
  askPhoto: (level: Level, photo: string) => post("/api/questions", { level, photo }),
  claim: (id: string) => post(`/api/questions/${id}/claim`),
  solve: (id: string, solutionId: string) => post(`/api/questions/${id}/solve`, { solutionId }),
  comment: (questionId: string, t: number, text: string, annotation: Annotation | null) => post("/api/comments", { questionId, t, text, annotation }),
  answer: (id: string, text: string, annotation: Annotation | null) => post(`/api/comments/${id}/answer`, { text, annotation }),
  reply: (id: string, by: "student" | "tutor", text: string) => post(`/api/comments/${id}/reply`, { by, text }),
  resolve: (id: string) => post(`/api/comments/${id}/resolve`),
  reset: () => post("/api/reset"),
  info: () => (STATIC ? Promise.resolve({ lan: [] as string[] }) : fetch("/api/info").then((r) => r.json() as Promise<{ lan: string[] }>)),
};

/** A camera or gallery photo, made upright and at most 1600 px on its long side, as a JPEG data URL. */
export async function photoToDataUrl(file: File, max = 1600): Promise<string> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c.toDataURL("image/jpeg", 0.85);
}
