// The solution's scrub bar, ported from Kunspector's Timeline (src/components/review/Timeline.tsx, read only): pointer
// capture scrubs (touch-none keeps a finger drag a scrub, not a pan), arrow keys step, comment markers sit above the
// track (a diamond when the comment has a drawing). Added for the lab: numbered step markers (the module's grammar).
// © 2026 Ali Unal, https://github.com/alivnal
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Step } from "../../shared/solutions";
import { type MomentComment, waitsForTutor } from "../../shared/types";
import { MARKER_POP_MS, markerPopKeyframes } from "../features/beats";
import { clock, reducedMotion } from "../lib/format";
import { nudgePins, pinAim } from "./pinNudge";

export function Timeline({ duration, current, steps, activeStep, beats = [], beatPops = [], comments, activeComment, onSeek, onScrubStart, onStep, onComment }: {
  duration: number;
  current: number;
  /** Step markers to show (empty: none). */
  steps: Step[];
  activeStep: number | null;
  /**
   * Round 2 C2 (İlkokul): passive markers at these seconds, in the step markers' look but not buttons; filled once the
   * playhead has passed one. A rise in a marker's count in `beatPops` pops it: .6, 1.25, 1 on twos (beats.ts).
   */
  beats?: number[];
  beatPops?: number[];
  comments: MomentComment[];
  activeComment: string | null;
  onSeek: (sec: number) => void;
  onScrubStart?: () => void;
  onStep: (s: Step) => void;
  onComment: (c: MomentComment) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const pct = (sec: number) => `${duration > 0 ? Math.min(100, Math.max(0, (sec / duration) * 100)) : 0}%`;

  // Round 1 fix 10c: pins next to a step marker move sideways off it; round 2 A1: pins close to each other move apart
  // (pinNudge.ts). Both need the track's width in px.
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const nudges = useMemo(() => {
    const x = (sec: number) => (duration > 0 ? Math.min(1, Math.max(0, sec / duration)) : 0) * width;
    return width ? nudgePins(comments.map((c) => x(c.t)), [...steps.map((s) => x(s.start)), ...beats.map(x)], width) : comments.map(() => 0);
  }, [comments, steps, beats, duration, width]);

  // Round 2 C2: a marker the playhead has just passed pops (Web Animations, from beats.ts markerPop).
  const beatEls = useRef<(HTMLSpanElement | null)[]>([]);
  const popsSeen = useRef<number[]>([]);
  useLayoutEffect(() => {
    beatPops.forEach((n, k) => {
      if (n > (popsSeen.current[k] ?? 0) && !reducedMotion()) beatEls.current[k]?.animate(markerPopKeyframes(), { duration: MARKER_POP_MS });
    });
    popsSeen.current = [...beatPops];
  }, [beatPops]);

  function timeAt(clientX: number) {
    const r = trackRef.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - r.left) / r.width)) * duration;
  }

  function onPointerDown(e: React.PointerEvent) {
    if (!duration || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    onScrubStart?.();
    onSeek(timeAt(e.clientX));
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const to =
      e.key === "ArrowLeft" || e.key === "ArrowDown" ? current - (e.shiftKey ? 1 / 30 : 2)
      : e.key === "ArrowRight" || e.key === "ArrowUp" ? current + (e.shiftKey ? 1 / 30 : 2)
      : e.key === "Home" ? 0
      : e.key === "End" ? duration
      : null;
    if (to == null) return;
    e.preventDefault();
    onSeek(Math.min(duration, Math.max(0, to)));
  }

  return (
    <div className="tl">
      {(steps.length > 0 || beats.length > 0 || comments.length > 0) && (
        <div className="tl-marks">
          {beats.map((m, k) => (
            <span key={`b${k}`} ref={(el) => { beatEls.current[k] = el; }} className={`tl-beat${current >= m - 1e-6 ? " on" : ""}`}
              style={{ left: pct(m) }} aria-hidden>
              {k + 1}
            </span>
          ))}
          {steps.map((s) => (
            <button key={`s${s.n}`} type="button" className={`tl-step${activeStep === s.n ? " on" : ""}${activeStep != null && s.n < activeStep ? " done" : ""}`}
              style={{ left: pct(s.start) }} aria-label={`${s.n}. adım, ${s.title}, ${clock(s.start)}`} onClick={() => onStep(s)}>
              {s.n}
            </button>
          ))}
          {comments.map((c, i) => {
            // A moved pin tilts back towards its second, and a thin line from its tip reaches the track there.
            const dx = nudges[i] ?? 0;
            const { tilt, leader } = pinAim(dx);
            return (
              <button key={c.id} type="button"
                className={`tl-com${c.annotation ? " drawn" : ""}${activeComment === c.id ? " on" : ""}${c.answer && !waitsForTutor(c) ? " answered" : ""}${c.resolvedAt != null ? " resolved" : ""}${leader ? " nudged" : ""}`}
                style={{ left: leader ? `calc(${pct(c.t)} + ${dx.toFixed(1)}px)` : pct(c.t), "--tilt": `${tilt}deg`, "--lead": `${leader}px` } as React.CSSProperties}
                aria-label={`${clock(c.t)}: ${c.text || "çizim"}`} title={`${clock(c.t)} · ${c.text}`} onClick={() => onComment(c)} />
            );
          })}
        </div>
      )}
      <div
        ref={trackRef}
        className="tl-track"
        role="slider"
        tabIndex={0}
        aria-label="Çözümde ilerle"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(current)}
        aria-valuetext={clock(current)}
        onPointerDown={onPointerDown}
        onPointerMove={(e) => e.buttons === 1 && e.currentTarget.hasPointerCapture(e.pointerId) && onSeek(timeAt(e.clientX))}
        onKeyDown={onKeyDown}
      >
        <div className="tl-rail" />
        <div className="tl-fill" style={{ width: pct(current) }} />
        <div className="tl-head" style={{ left: pct(current) }} />
      </div>
    </div>
  );
}
