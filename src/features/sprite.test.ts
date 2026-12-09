// The sprite sheets' facts against the files in public/sprites, the 24 -> 60 fps frame mapping, which sheets each moment
// loads, and that no Kunduz sprite loops. © 2026 Ali Unal, https://github.com/alivnal
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { upTo } from "../states/States";
import { alphaMask, frameAt, maskHit, MOMENTS, onceFrame, sheetFrame, SHEETS, type SheetName } from "./Sprite";

/** Width and height from a WebP file's header (VP8L or VP8X). */
function webpSize(src: string) {
  const b = readFileSync(new URL(`../../public${src}`, import.meta.url));
  const chunk = b.toString("latin1", 12, 16);
  if (chunk === "VP8L") {
    const v = b.readUInt32LE(21);
    return { chunk, w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 };
  }
  return { chunk, w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1 };
}

/** The module's 24 fps sheets each 60 fps sheet replaces: their frame counts. */
const FRAMES_24: Record<SheetName, number> = {
  "kunduz-wave": 72, "kunduz-idle": 52, "kunduz-wait": 100, "kunduz-watch": 80, "kunduz-cheer": 71, "kunduz-cheer-small": 71,
  "kunduz-cheer-panel": 28, "kunduz-peek": 72, "kunduz-panel": 28,
};

describe("sprite sheets", () => {
  for (const [name, S] of Object.entries(SHEETS)) {
    it(`${name}: every image is lossless, at most 16 MP and holds its frames`, () => {
      expect(S.band % S.cols === 0 || S.srcs.length === 1).toBe(true);
      expect(S.srcs).toHaveLength(Math.ceil(S.n / S.band));
      S.srcs.forEach((src, k) => {
        const frames = Math.min(S.band, S.n - k * S.band);
        const { chunk, w, h } = webpSize(src);
        expect(chunk).toBe("VP8L");
        expect(w * h).toBeLessThanOrEqual(16_000_000);
        expect(w).toBe(S.cols * S.w);
        expect(h).toBe(Math.ceil(frames / S.cols) * S.h);
      });
    });

    it(`${name}: each frame lies inside its image`, () => {
      for (let i = 0; i < S.n; i++) {
        const f = frameAt(S, i);
        const { w, h } = webpSize(f.src);
        expect(f.x + S.w).toBeLessThanOrEqual(w);
        expect(f.y + S.h).toBeLessThanOrEqual(h);
      }
    });

    it(`${name}: 60 fps over the same time as its 24 fps sheet (Ali: "Hepsi 60 fps")`, () => {
      expect(S.fps).toBe(60);
      expect(S.n).toBe(Math.ceil(FRAMES_24[name as SheetName] * 2.5));
      expect(S.srcs.every((s) => s.includes("-60fps-"))).toBe(true);
    });
  }

  it("a split sheet goes on in its next band", () => {
    const C = SHEETS["kunduz-cheer"];
    expect(frameAt(C, 35)).toEqual({ src: "/sprites/kunduz-cheer-60fps-560x680x178-1of5.webp", x: 8 * 560, y: 3 * 680 });
    expect(frameAt(C, 36)).toEqual({ src: "/sprites/kunduz-cheer-60fps-560x680x178-2of5.webp", x: 0, y: 0 });
    expect(frameAt(C, 177)).toEqual({ src: "/sprites/kunduz-cheer-60fps-560x680x178-5of5.webp", x: 6 * 560, y: 3 * 680 });
    const W = SHEETS["kunduz-wait"];
    expect(frameAt(W, 89)).toEqual({ src: "/sprites/kunduz-wait-60fps-425x400x250-1of3.webp", x: 9 * 425, y: 8 * 400 });
    expect(frameAt(W, 90)).toEqual({ src: "/sprites/kunduz-wait-60fps-425x400x250-2of3.webp", x: 0, y: 0 });
  });

  it("the module's 24 fps sheets stay beside the new ones (new versions beside the originals)", () => {
    const files = readdirSync(new URL("../../public/sprites", import.meta.url));
    for (const f of ["kunduz-wave-520x400x72.webp", "kunduz-peek-425x400x72.webp", "kunduz-cheer-560x680x71-1of2.webp", "kunduz-wait-425x400x100-1of2.webp"])
      expect(files).toContain(f);
  });
});

describe("24 fps page frames on 60 fps sheets", () => {
  const S = SHEETS["kunduz-peek"];
  it("page frame p shows sheet frame floor(2.5 p): every even page frame is a frame of the 24 fps render", () => {
    expect(sheetFrame(S, 0)).toBe(0);
    expect(sheetFrame(S, 0.4)).toBe(1);
    expect(sheetFrame(S, 0.39)).toBe(0);
    expect(sheetFrame(S, 1)).toBe(2);
    for (let k = 0; k < 36; k++) expect(sheetFrame(S, 2 * k)).toBe(5 * k);
    // a page frame from a time (ms / FRAME_MS) lands on its frame despite float error
    expect(sheetFrame(S, (28 * (1000 / 24)) / (1000 / 24))).toBe(70);
  });
  it("a sheet frame never shows before its page time, and at most one 60 fps frame after it", () => {
    for (let p = 0; p < 71.9; p += 0.037) {
      const i = sheetFrame(S, p);
      expect(i / 2.5).toBeLessThanOrEqual(p + 1e-6);
      expect(p - i / 2.5).toBeLessThan(0.4);
    }
  });
  it("holds the first and the last frame outside the take", () => {
    expect(sheetFrame(S, -3)).toBe(0);
    expect(sheetFrame(S, 71.6)).toBe(179);
    expect(sheetFrame(S, 500)).toBe(179);
  });
  it("a take without a drive plays once at 60 fps and holds its last frame", () => {
    const C = SHEETS["kunduz-cheer"];
    expect(onceFrame(C, 0)).toBe(0);
    expect(onceFrame(C, -5)).toBe(0);
    expect(onceFrame(C, 1000)).toBe(60);
    expect(onceFrame(C, (177 / 60) * 1000)).toBe(177);
    expect(onceFrame(C, 60_000)).toBe(177);
  });
});

describe("sheets per moment (memory option A)", () => {
  const mp = (ns: readonly SheetName[]) => ns.reduce((a, n) => a + SHEETS[n].srcs.reduce((b, s) => { const { w, h } = webpSize(s); return b + w * h; }, 0), 0) / 1e6;

  it("every sheet belongs to a moment, and the style frame's sheets only to Soru Sor's", () => {
    const all = new Set<SheetName>(Object.values(MOMENTS).flat());
    expect([...all].sort()).toEqual(Object.keys(SHEETS).sort());
    expect(MOMENTS.ask).toEqual(["kunduz-peek", "kunduz-panel"]);
    for (const [k, ns] of Object.entries(MOMENTS)) if (k !== "ask") for (const n of MOMENTS.ask) expect(ns).not.toContain(n);
  });

  it("the welcome's wave and idle share one canvas: same frame size and ledge row", () => {
    const [a, b] = MOMENTS.welcome.map((n) => SHEETS[n]);
    expect([b.w, b.h, b.edgeY]).toEqual([a.w, a.h, a.edgeY]);
  });

  it("what each moment decodes (MP), against the 217 MP of preloading İlkokul's level at 60 fps", () => {
    expect(mp(MOMENTS.welcome)).toBeCloseTo(65.5, 0);
    expect(mp(MOMENTS.asked)).toBeCloseTo(76.5, 0);
    expect(mp(MOMENTS.solved)).toBeCloseTo(111.6, 0);
    expect(mp(MOMENTS.solvedSmall)).toBeCloseTo(17.1, 0);
    expect(mp(MOMENTS.ask)).toBeCloseTo(39.7, 0);
  });
});

describe("Kunduz never loops (Ali, 8 Dec 2026: \"zoltar gibi interactive olmalı\")", () => {
  /** Every .tsx file under src. */
  const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : p.endsWith(".tsx") ? [p] : [];
  });
  const src = files(fileURLToPath(new URL("..", import.meta.url))).map((p) => ({ p, s: readFileSync(p, "utf8") }));
  /** Each <Sprite ...> and <Ledge ...> element's opening tag, with the file it is in. */
  const inStates = (p: string) => /[\\/]states[\\/]/.test(p);
  const tags = (el: string) => src.flatMap(({ p, s }) => [...s.matchAll(new RegExp(`<${el}\\s[^>]*?/?>`, "gs"))].map((m) => ({ p, tag: m[0] })));

  it("the Sprite has no loop mode at all", () => {
    const sprite = src.find(({ p }) => /[\\/]Sprite\.tsx$/.test(p))!.s;
    expect(sprite).not.toMatch(/["']loop["']/);
    expect(sprite).not.toMatch(/%\s*S\.n\b/);
    for (const { s } of src) expect(s).not.toMatch(/\bmode=/);
  });

  it("every İlkokul Kunduz on a card's edge (wave and idle, wait, watch) is driven by real events", () => {
    // The states set (src/states, 9 Dec 2026) is checked on its own, below.
    const ledges = tags("Ledge").filter(({ p }) => !inStates(p));
    expect(ledges.map((l) => /name="([^"]+)"/.exec(l.tag)?.[1]).sort()).toEqual(["kunduz-wait", "kunduz-watch", "kunduz-wave"]);
    for (const l of ledges) expect(l.tag).toMatch(/\bdrive=\{/);
  });

  it("every other Kunduz sprite is driven (Soru Sor's peek and panel) or a take that plays once (the cheers)", () => {
    const sprites = tags("Sprite").filter(({ p }) => !/[\\/]Sprite\.tsx$/.test(p) && !inStates(p));
    expect(sprites.length).toBeGreaterThanOrEqual(5);
    for (const { tag } of sprites) {
      const name = /name="([^"]+)"/.exec(tag)?.[1];
      if (/\bdrive=\{/.test(tag)) expect(["kunduz-peek", "kunduz-panel"]).toContain(name);
      else expect(["kunduz-cheer", "kunduz-cheer-panel", "kunduz-cheer-small"]).toContain(name);
    }
  });
});

describe("the states set (9 Dec 2026): Kunduz plays a take once up to a frame and holds it", () => {
  const states = readFileSync(fileURLToPath(new URL("../states/States.tsx", import.meta.url)), "utf8");
  it("every Kunduz there is driven by upTo", () => {
    const els = [...states.matchAll(/<(Ledge|Sprite)\s[^>]*?\/?>/gs)].map((m) => m[0]);
    expect(els.length).toBeGreaterThanOrEqual(2);
    for (const t of els) expect(t).toMatch(/\bdrive=\{upTo\((\d+|to)\)\}/);
  });
  it("upTo runs forward to its frame and stays there (never a loop)", () => {
    const d = upTo(28);
    const frames = [0, 500, 1000, 1166, 2000, 10000, 60000].map((ms) => d(1000 + ms, 1000));
    expect(frames.slice(0, 3)).toEqual([0, 12, 24]);
    for (let i = 1; i < frames.length; i++) expect(frames[i]).toBeGreaterThanOrEqual(frames[i - 1]);
    expect(frames.slice(4)).toEqual([28, 28, 28]);
  });
});

describe("on him: the hit mask of his ink", () => {
  // a 32 x 24 frame with ink on x 10-13, y 6-9
  const rgba = new Uint8Array(32 * 24 * 4);
  for (let y = 6; y < 10; y++) for (let x = 10; x < 14; x++) rgba[(y * 32 + x) * 4 + 3] = 255;
  const m = alphaMask(rgba, 32, 24, 4);
  it("is on where there is ink and one cell round it, off elsewhere", () => {
    expect([m.cols, m.rows]).toEqual([8, 6]);
    expect(maskHit(m, 11, 7)).toBe(true);
    expect(maskHit(m, 6, 3)).toBe(true);
    expect(maskHit(m, 19, 13)).toBe(true);
    expect(maskHit(m, 21, 7)).toBe(false);
    expect(maskHit(m, 2, 2)).toBe(false);
    expect(maskHit(m, 11, 20)).toBe(false);
    expect(maskHit(m, -1, 7)).toBe(false);
    expect(maskHit(m, 40, 7)).toBe(false);
  });
  it("faint pixels (the matte's edge) are not ink", () => {
    const faint = new Uint8Array(16 * 16 * 4);
    faint[(8 * 16 + 8) * 4 + 3] = 10;
    expect(alphaMask(faint, 16, 16, 4).on.every((v) => v === 0)).toBe(true);
  });
});
