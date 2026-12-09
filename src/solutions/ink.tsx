// Drawing helpers for the tutor solutions: the paper, printed question text, and the tutor's blue ink that writes
// itself on at known seconds. The look follows the approved module's solution frame (paper #fbfbf8, KAI-blue ink,
// Inter). Everything is a pure function of the frame, so the Player can seek anywhere and the CLI renders the same.
// © 2026 Ali Unal, https://github.com/alivnal
import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export const INK = "#2b81fc";
export const PRINT = "#2a2a28";
export const PAPER = "#fbfbf8";
export const SHADE = "#c9ccd2";
export const LINE = "#8a8f98";

/** 0..1 progress of [start, start + dur] seconds at the current frame. */
export function useProgress(start: number, dur: number, ease: (t: number) => number = Easing.inOut(Easing.quad)) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return interpolate(frame / fps, [start, start + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
}

export function Paper({ children }: { children: ReactNode }) {
  return <AbsoluteFill style={{ background: PAPER, fontFamily: "Inter, system-ui, sans-serif", color: PRINT }}>{children}</AbsoluteFill>;
}

/** Printed text (the question): on the paper from the first frame, so the paused poster shows the question. */
export function Print({ x, y, size = 38, weight = 600, color = PRINT, width, children, style }: {
  at?: number; x: number; y: number; size?: number; weight?: number; color?: string; width?: number; children: ReactNode; style?: CSSProperties;
}) {
  return (
    <div style={{ position: "absolute", left: x, top: y, width, fontSize: size, lineHeight: 1.28, fontWeight: weight, color, letterSpacing: "-0.01em", ...style }}>
      {children}
    </div>
  );
}

/** The tutor's handwriting: the line is uncovered left to right between `at` and `at + dur`, a pen tip leading. */
export function Write({ at, dur, x, y, size = 64, weight = 650, color = INK, children }: {
  at: number; dur: number; x: number; y: number; size?: number; weight?: number; color?: string; children: ReactNode;
}) {
  const p = useProgress(at, dur, Easing.linear);
  if (p <= 0) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, whiteSpace: "nowrap", fontSize: size, lineHeight: 1.15, fontWeight: weight, color, letterSpacing: "-0.015em" }}>
      <span style={{ display: "inline-block", clipPath: `inset(-20% ${((1 - p) * 100).toFixed(2)}% -20% -4%)` }}>{children}</span>
      {p < 1 && (
        <span style={{ position: "absolute", top: "18%", left: `${(p * 100).toFixed(2)}%`, width: size * 0.16, height: size * 0.16, borderRadius: "50%", background: color, opacity: 0.85 }} />
      )}
    </div>
  );
}

/** An ink stroke along an SVG path (viewBox = the 1280 x 720 frame), drawn on over [at, at + dur]. */
export function InkPath({ d, at, dur, width = 6, color = INK, fill = "none", fillOpacity = 0 }: {
  d: string; at: number; dur: number; width?: number; color?: string; fill?: string; fillOpacity?: number;
}) {
  const p = useProgress(at, dur);
  if (p <= 0) return null;
  return (
    <path d={d} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} fill={fill} fillOpacity={fillOpacity * p}
      stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
  );
}

/** A value that pops in with a small overshoot at `at` (numbers counted on the figure). */
export function Pop({ at, x, y, size = 40, color = INK, weight = 700, children }: {
  at: number; x: number; y: number; size?: number; color?: string; weight?: number; children: ReactNode;
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f = frame - at * fps;
  if (f < 0) return null;
  const s = spring({ frame: f, fps, config: { damping: 11, stiffness: 180, mass: 0.6 } });
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) scale(${s.toFixed(4)})`, fontSize: size, fontWeight: weight, color, lineHeight: 1, whiteSpace: "nowrap" }}>
      {children}
    </div>
  );
}

/** The frame-sized SVG layer the ink paths draw on. */
export function InkLayer({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 1280 720" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
      {children}
    </svg>
  );
}

/** An ellipse as a path that starts at its left and runs once round with a small overlap, as a hand circles. */
export function circlePath(cx: number, cy: number, rx: number, ry: number) {
  const pts: string[] = [];
  for (let i = 0; i <= 40; i++) {
    const a = Math.PI + (i / 40) * Math.PI * 2.12;
    const wob = 1 + 0.035 * Math.sin(i * 0.9);
    pts.push(`${(cx + rx * wob * Math.cos(a)).toFixed(1)} ${(cy + ry * wob * Math.sin(a) - (i / 40) * ry * 0.12).toFixed(1)}`);
  }
  return `M${pts.join(" L")}`;
}
