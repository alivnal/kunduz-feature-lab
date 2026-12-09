// Kunduz's eyes (the glasses and the two pupils) from the supplied logo, `kunduz-logo.svg` (the same file as ep01's and
// 30 Gün's public/brand/logo.svg, viewBox 139 x 32): the shapes are read from the file, never redrawn (cinetic's rule for
// the brand-supplied logo). Ortaokul and Lise · YKS's states use the eyes alone, worked into each drawing (Ali, 9 Dec
// 2026: "logoyu tam haliyle kullanmak iyi görünmüyor ... sadece gözleri kullanabiliriz daha yaratıcı olsun"; he took the
// recommended loader A and placements: "Önerilenler devam"). The idea is Kunspector's page loader, where the mark's own
// windows move; here the glasses draw themselves, then the pupils move: round the lens rims as the loader (spin), or to
// a look, or a scan that ends looking at the student. Still under reduced motion.
// © 2026 Ali Unal, https://github.com/alivnal
import logo from "./kunduz-logo.svg?raw";

const paths = [...logo.matchAll(/<path class="(st\d)" d="([^"]+)"/g)].map((m) => m[2]);
/** The logo's shapes: [0] the body and nose, [1] the glasses, [2] [3] the pupils; the rest is the KUNDUZ wordmark. */
export const MARK = { body: paths[0], glasses: paths[1], pupilR: paths[2], pupilL: paths[3], word: paths.slice(4) };

/**
 * What the pupils do. spin: round the lens rims together (a loader); front: at the lens centres, at the student;
 * left / right / up / down / backLeft: a look held after the glasses have drawn; scan: left, right, then front.
 */
export type Look = "spin" | "front" | "left" | "right" | "up" | "down" | "backLeft" | "scan";

/** The glasses' box in the logo's units (the lens holes are r 3.46 round (5.5, 4.82) and (17.36, 4.81)). */
const VB = { x: -0.4, y: -0.4, w: 24.6, h: 10.4 };
export const EYES_RATIO = VB.w / VB.h;

/**
 * The eyes as an <svg>: give `width` (px) on their own, or `x y width` in a parent SVG's units to place them inside a
 * drawing. `done` (a loader that has finished): the pupils come to the centres and blink once.
 */
export function KunduzEyes({ width, x, y, look = "front", done = false, label }: {
  width: number; x?: number; y?: number; look?: Look; done?: boolean; label?: string;
}) {
  const nested = x != null;
  return (
    <svg className={`ke ke-${look}${done ? " ke-done" : ""}`} viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} x={x} y={y} width={width} height={width / EYES_RATIO}
      overflow="visible" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      style={nested ? undefined : { width, height: width / EYES_RATIO }}>
      <path className="ke-glass" pathLength={1} fillRule="evenodd" d={MARK.glasses} />
      <g className="ke-eye" style={{ transformOrigin: "5.5px 4.82px" }}><g className="ke-pupil"><path d={MARK.pupilL} /></g></g>
      <g className="ke-eye" style={{ transformOrigin: "17.36px 4.81px" }}><g className="ke-pupil"><path d={MARK.pupilR} /></g></g>
    </svg>
  );
}
