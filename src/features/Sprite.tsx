// Kunduz sprite sheets (procedural-film-v5 kit, Kimodo takes), drawn on a canvas. Every sheet is rendered at 60 fps
// (Ali, 8 Dec 2026: "Hepsi 60 fps") from the same specs as the module's 24 fps sheets (tools/sprites/); the takes' timing
// stays in 24 fps page frames (beats.ts) and a sheet shows the frame for a page frame at its own fps (sheetFrame).
// Frames are rendered at 2x the on-screen size: never drawn larger than half their pixel size.
// Sheets load when their moment comes and are released after (Ali, 8 Dec 2026, memory option A): holdSheets / useSheets.
// © 2026 Ali Unal, https://github.com/alivnal
import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "../lib/format";

export type SheetName = "kunduz-wave" | "kunduz-idle" | "kunduz-wait" | "kunduz-watch" | "kunduz-cheer" | "kunduz-cheer-small"
  | "kunduz-cheer-panel" | "kunduz-peek" | "kunduz-panel";

export type Sheet = {
  /**
   * The sheet's images. No image is above 16 MP (iOS Safari, mid-range phones), so a larger sheet is split into row
   * bands (`tools/split-sheet.mjs`, lossless): band k holds frames k * band .. k * band + band - 1.
   */
  srcs: string[];
  /** Frames per band, whole rows; the whole sheet when it is one image. */
  band: number;
  w: number; h: number; cols: number; n: number;
  /** The sheet's frames per second: frame i is the take's page frame i * 24 / fps. */
  fps: number;
  edgeY?: number;
  /** The take's page frame (24 fps, from its first) held under reduced motion. */
  still: number;
};

// Sheets are served from public/sprites under the app's base path ("/" on the dev server, "/<repo>/" on GitHub Pages).
const at = (p: string) => `${import.meta.env.BASE_URL}${p.replace(/^\//, "")}`;
const one = (src: string, s: Omit<Sheet, "srcs" | "band">): Sheet => ({ srcs: [at(src)], band: s.n, ...s });
const bands = (stem: string, count: number, band: number, s: Omit<Sheet, "srcs" | "band">): Sheet =>
  ({ srcs: Array.from({ length: count }, (_, k) => at(`${stem}-${k + 1}of${count}.webp`)), band, ...s });

/**
 * The 60 fps sheets (tools/sprites/sprites.json, pack.cjs, split-sheet.mjs), each covering the same time as the module's
 * 24 fps sheet it replaces (n = 2.5 x its frames; those files stay beside them in public/sprites). The welcome's wave and
 * idle are Kimodo takes (wave_hello, k_sal_breath; Ali, 8 Dec 2026), the rest the module's specs unchanged.
 */
export const SHEETS: Record<SheetName, Sheet> = {
  "kunduz-wave": bands("/sprites/kunduz-wave-60fps-520x400x180", 3, 63, { w: 520, h: 400, cols: 9, n: 180, fps: 60, edgeY: 305, still: 30 }),
  "kunduz-idle": bands("/sprites/kunduz-idle-60fps-520x400x130", 2, 72, { w: 520, h: 400, cols: 9, n: 130, fps: 60, edgeY: 305, still: 0 }),
  "kunduz-wait": bands("/sprites/kunduz-wait-60fps-425x400x250", 3, 90, { w: 425, h: 400, cols: 10, n: 250, fps: 60, edgeY: 305, still: 30 }),
  "kunduz-watch": bands("/sprites/kunduz-watch-60fps-425x400x200", 3, 70, { w: 425, h: 400, cols: 10, n: 200, fps: 60, edgeY: 305, still: 20 }),
  "kunduz-cheer": bands("/sprites/kunduz-cheer-60fps-560x680x178", 5, 36, { w: 560, h: 680, cols: 9, n: 178, fps: 60, still: 44 }),
  "kunduz-cheer-small": bands("/sprites/kunduz-cheer-small-60fps-280x340x178", 2, 90, { w: 280, h: 340, cols: 9, n: 178, fps: 60, still: 44 }),
  "kunduz-cheer-panel": one("/sprites/kunduz-cheer-panel-60fps-360x360x70.webp", { w: 360, h: 360, cols: 7, n: 70, fps: 60, still: 20 }),
  // The approved style frame's sheets (round 2 C3, İlkokul's Soru Sor): the peek take and its close-up (page frames
  // 20-47). Their still is the style frame's key moment, page frame 28 (the panel at its peak).
  "kunduz-peek": bands("/sprites/kunduz-peek-60fps-425x400x180", 2, 90, { w: 425, h: 400, cols: 9, n: 180, fps: 60, edgeY: 305, still: 28 }),
  "kunduz-panel": one("/sprites/kunduz-panel-60fps-360x360x70.webp", { w: 360, h: 360, cols: 7, n: 70, fps: 60, still: 8 }),
};

/** The sheet frame that shows the take's page frame `p` (24 fps, fractional): sampled and held, as on a 24 fps sheet. */
export const sheetFrame = (S: Sheet, p: number) => Math.min(S.n - 1, Math.max(0, Math.floor((p * S.fps) / 24 + 1e-6)));

/** A take without a drive, `ms` after its first frame: it plays once and holds its last frame (never a loop). */
export const onceFrame = (S: Sheet, ms: number) => Math.min(S.n - 1, Math.max(0, Math.floor((ms / 1000) * S.fps)));

/** Where frame `i` lies: the image it is in and the frame's top-left corner in that image. */
export function frameAt(S: Sheet, i: number): { src: string; x: number; y: number } {
  const b = Math.floor(i / S.band);
  const j = i - b * S.band;
  return { src: S.srcs[b], x: (j % S.cols) * S.w, y: Math.floor(j / S.cols) * S.h };
}

/**
 * The moments that load sheets (Ali, 8 Dec 2026, option A: "each sheet loads when its moment comes and is released
 * after"): the welcome (İlkokul), a question sent (wait, and watch ahead of the solution), a solution arrived (the cheer
 * and its close-up ahead of "Şimdi anladım"; the small cheer on the other levels), Soru Sor's beat (round 2 C3).
 */
export const MOMENTS = {
  welcome: ["kunduz-wave", "kunduz-idle"],
  asked: ["kunduz-wait", "kunduz-watch"],
  solved: ["kunduz-watch", "kunduz-cheer", "kunduz-cheer-panel"],
  solvedSmall: ["kunduz-cheer-small"],
  ask: ["kunduz-peek", "kunduz-panel"],
} as const satisfies Record<string, readonly SheetName[]>;

/** How long a sheet nobody holds stays loaded: one moment hands over to the next within a commit or a re-render. */
export const RELEASE_MS = 1500;

const images = new Map<string, HTMLImageElement>();
const holds = new Map<SheetName, number>();
const drops = new Map<SheetName, number>();

function drop(n: SheetName) {
  drops.delete(n);
  if (holds.has(n)) return;
  for (const src of SHEETS[n].srcs) {
    const im = images.get(src);
    images.delete(src);
    im?.removeAttribute("src");
  }
}

/** Loads the sheets (if they are not) and holds them until the returned function is called. */
export function holdSheets(names: readonly SheetName[]): () => void {
  for (const n of names) {
    holds.set(n, (holds.get(n) ?? 0) + 1);
    clearTimeout(drops.get(n));
    drops.delete(n);
    for (const src of SHEETS[n].srcs) {
      if (images.has(src)) continue;
      const im = new Image();
      im.decoding = "async";
      im.src = src;
      images.set(src, im);
    }
  }
  let done = false;
  return () => {
    if (done) return;
    done = true;
    for (const n of names) {
      const k = (holds.get(n) ?? 1) - 1;
      if (k > 0) holds.set(n, k);
      else {
        holds.delete(n);
        if (!drops.has(n)) drops.set(n, window.setTimeout(() => drop(n), RELEASE_MS));
      }
    }
  };
}

/** Whether every image of a sheet has loaded (a sheet nobody holds is not loaded). */
export const sheetLoaded = (n: SheetName) => SHEETS[n].srcs.every((src) => {
  const im = images.get(src);
  return !!im && im.complete && im.naturalWidth > 0;
});

const whenLoaded = (n: SheetName) => Promise.all(SHEETS[n].srcs.map((src) => {
  const im = images.get(src);
  return im ? im.decode().catch(() => {}) : undefined;
}));

/** Holds the sheets while `on` (a moment); true once they have all loaded. */
export function useSheets(names: readonly SheetName[], on = true): boolean {
  const key = names.join(" ");
  const [ready, setReady] = useState(() => on && names.every(sheetLoaded));
  useEffect(() => {
    if (!on) {
      setReady(false);
      return;
    }
    const ns = key.split(" ") as SheetName[];
    const release = holdSheets(ns);
    let live = true;
    if (ns.every(sheetLoaded)) setReady(true);
    else {
      setReady(false);
      Promise.all(ns.map(whenLoaded)).then(() => live && setReady(ns.every(sheetLoaded)));
    }
    return () => {
      live = false;
      release();
    };
  }, [key, on]);
  return ready;
}

/** Where a frame has ink, on a grid of `cell` px cells: a cell is on when a pixel in it or in a neighbouring cell is. */
export type Mask = { cell: number; cols: number; rows: number; on: Uint8Array };
export function alphaMask(rgba: ArrayLike<number>, w: number, h: number, cell = 8, min = 24): Mask {
  const cols = Math.ceil(w / cell), rows = Math.ceil(h / cell), raw = new Uint8Array(cols * rows), on = new Uint8Array(cols * rows);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rgba[(y * w + x) * 4 + 3] > min) raw[Math.floor(y / cell) * cols + Math.floor(x / cell)] = 1;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    let v = 0;
    for (let dr = -1; dr <= 1 && !v; dr++) for (let dc = -1; dc <= 1 && !v; dc++) {
      const rr = r + dr, cc = c + dc;
      if (rr >= 0 && rr < rows && cc >= 0 && cc < cols && raw[rr * cols + cc]) v = 1;
    }
    on[r * cols + c] = v;
  }
  return { cell, cols, rows, on };
}
/** Whether frame pixel (x, y) is on the mask. */
export const maskHit = (m: Mask, x: number, y: number) => {
  const c = Math.floor(x / m.cell), r = Math.floor(y / m.cell);
  return c >= 0 && r >= 0 && c < m.cols && r < m.rows && m.on[r * m.cols + c] === 1;
};
/** The mask of a loaded sheet's frame for the take's page frame `p` (null while it is not loaded). */
export function sheetMask(name: SheetName, p = 0): Mask | null {
  const S = SHEETS[name], f = frameAt(S, sheetFrame(S, p)), im = images.get(f.src);
  if (!im || !im.complete || !im.naturalWidth) return null;
  const cv = document.createElement("canvas");
  cv.width = S.w;
  cv.height = S.h;
  const g = cv.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(im, f.x, f.y, S.w, S.h, 0, 0, S.w, S.h);
  return alphaMask(g.getImageData(0, 0, S.w, S.h).data, S.w, S.h);
}

/** For the QA scripts: which sheets are held and which images are loaded now. */
if (typeof window !== "undefined") {
  (window as unknown as { __kunduzSheets: () => unknown }).__kunduzSheets = () => ({
    held: Object.fromEntries(holds),
    images: [...images.keys()],
  });
}

/** What a sprite's `drive` returns: a page frame of its own sheet, or of another sheet of the same frame size. */
export type Drive = (now: number, mountAt: number) => number | { sheet: SheetName; frame: number };

/**
 * A sheet on a canvas. With `drive`, the frame on every animation frame comes from it (beats.ts: the takes on real
 * events); without it the take plays once and holds its last frame. Kunduz never loops (Ali, 8 Dec 2026, "zoltar gibi
 * interactive olmalı"; sprite.test.ts). The sprite holds its own sheets while it is on screen; a take that has played
 * once lets them go (the canvas keeps its last frame).
 */
export function Sprite({ name, also, scale = 0.5, paused = false, drive, still: stillAt, onEnd, className, style }: {
  name: SheetName;
  /** Other sheets `drive` may show on this canvas (the same frame size): the welcome's idle beside its wave. */
  also?: readonly SheetName[];
  /** CSS size as a share of the frame's pixel size; at most 0.5. */
  scale?: number;
  /** Holds the first frame; the frames run from the moment it turns false (round 1 fix 5: the close-up's pop). */
  paused?: boolean;
  /**
   * The take's page frame now (round 2 C2: the module's takes on real events, beats.ts): called on every animation
   * frame with the page time and the time the sprite first drew. Read through a ref, so a new function does not restart
   * the sprite.
   */
  drive?: Drive;
  /** The page frame held under reduced motion, in place of the sheet's own (round 2 C3: the peek take before and after the photo). */
  still?: number;
  onEnd?: () => void;
  className?: string;
  style?: React.CSSProperties;
}) {
  const S = SHEETS[name];
  const k = Math.min(0.5, scale);
  const ref = useRef<HTMLCanvasElement>(null);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  const driveRef = useRef(drive);
  driveRef.current = drive;
  const alsoKey = (also ?? []).join(" ");
  const release = useRef<(() => void) | null>(null);

  useEffect(() => {
    const r = holdSheets([name, ...(alsoKey ? (alsoKey.split(" ") as SheetName[]) : [])]);
    release.current = r;
    return r;
  }, [name, alsoKey]);

  useEffect(() => {
    const cv = ref.current!;
    const ctx = cv.getContext("2d")!;
    let raf = 0;
    let shown = "";
    let ended = false;
    // The take's clock starts when its first frame is drawn, on the page clock (performance.now): a sheet still loading
    // skips none of it, and neither does a mount stall (an animation frame's own time can be from before the stall: the
    // watch take jumped from frame 0 to 37 when the solution card's Player mounted, 8 Dec 2026).
    let t0: number | null = null;
    const still = reducedMotion();
    const held = sheetFrame(S, stillAt ?? S.still);
    const drive0 = !!driveRef.current;
    const draw = (sheet: SheetName, i: number) => {
      const key = `${sheet} ${i}`;
      if (key === shown) return true;
      const T = SHEETS[sheet];
      const f = frameAt(T, i);
      const im = images.get(f.src);
      if (!im || !im.complete || !im.naturalWidth) return false;
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(im, f.x, f.y, T.w, T.h, 0, 0, T.w, T.h);
      shown = key;
      return true;
    };
    const finish = () => {
      ended = true;
      endRef.current?.();
      release.current?.();
    };
    const tick = (now: number) => {
      if (still) {
        const ok = draw(name, held);
        if (ok && !drive0 && !ended) finish();
        if (!ok) raf = requestAnimationFrame(tick);
        return;
      }
      if (paused) {
        if (!draw(name, 0)) raf = requestAnimationFrame(tick);
        return;
      }
      const d = driveRef.current;
      if (d) {
        const r = d(now, t0 ?? now);
        const [sheet, p] = typeof r === "number" ? [name, r] : [r.sheet, r.frame];
        if (draw(sheet, sheetFrame(SHEETS[sheet], p)) && t0 == null) t0 = performance.now();
        raf = requestAnimationFrame(tick);
        return;
      }
      // The first animation frame's timestamp can be a little earlier than t0: never a frame before 0 (onceFrame).
      const i = t0 == null ? 0 : onceFrame(S, now - t0);
      if (draw(name, i) && t0 == null) t0 = performance.now();
      if (i === S.n - 1 && shown === `${name} ${S.n - 1}`) finish();
      if (!ended) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [S, name, paused, stillAt]);

  return (
    <canvas ref={ref} width={S.w} height={S.h} className={className} data-sheet={name} aria-hidden
      style={{ width: S.w * k, height: S.h * k, display: "block", ...style }} />
  );
}

/**
 * Kunduz holding the top edge of a card (the module's grammar): the box is as tall as the part above the ledge and
 * clips the rest, so the card hides his lower body. He rises in from behind the card when he appears: once his sheets
 * have loaded (`ready`), so he never rises as an empty canvas; the box keeps its height meanwhile.
 */
export function Ledge({ name, also, scale = 0.42, align = "center", drive, ready = true, children }: {
  name: "kunduz-wave" | "kunduz-wait" | "kunduz-watch" | "kunduz-peek"; also?: readonly SheetName[]; scale?: number; align?: "center" | "right";
  /** The take's frame on real events (Sprite's `drive`). */
  drive: Drive;
  ready?: boolean;
  children?: React.ReactNode;
}) {
  const S = SHEETS[name];
  const above = (S.edgeY ?? S.h) * scale;
  return (
    <div className={`ledge ledge-${align}`} style={{ height: above }}>
      {children}
      {ready && (
        <div className="ledge-kun" style={{ width: S.w * scale, height: S.h * scale }}>
          <Sprite name={name} also={also} scale={scale} drive={drive} />
        </div>
      )}
    </div>
  );
}
