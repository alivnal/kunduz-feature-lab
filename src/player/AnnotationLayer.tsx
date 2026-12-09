// Drawing on the frame, ported from Kunspector (src/components/review/AnnotationLayer.tsx, read only): an SVG over the
// picture, coordinates stored as fractions (0..1) of the frame so a drawing survives any player size; one pointer
// draws at a time, coalesced samples keep quick curves smooth, a cancelled pointer drops its stroke.
// Here the layer fills a box that already has the frame's 16:9 shape, so no letterbox measuring is needed.
// © 2026 Ali Unal, https://github.com/alivnal
import { useRef, useState } from "react";
import type { Annotation, Stroke } from "../../shared/types";

const MAX_POINTS = 2000;

export function AnnotationLayer({ shown, draft, drawing, color, onStroke }: {
  /** Saved drawing to display (read only). */
  shown: Annotation | null;
  /** Strokes being drawn for a new comment or answer. */
  draft: Stroke[];
  drawing: boolean;
  color: string;
  onStroke: (s: Stroke) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const liveRef = useRef<Stroke | null>(null);
  const pointerRef = useRef<number | null>(null);
  const [live, setLive] = useState<Stroke | null>(null);

  const [wasDrawing, setWasDrawing] = useState(drawing);
  if (wasDrawing !== drawing) {
    setWasDrawing(drawing);
    if (!drawing) {
      setLive(null);
      liveRef.current = null;
      pointerRef.current = null;
    }
  }

  if (!drawing && !shown && draft.length === 0) return null;

  const toPoint = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = svgRef.current!.getBoundingClientRect();
    const clamp = (n: number) => Math.min(1, Math.max(0, n));
    return [clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height)];
  };

  function finish(keep: boolean) {
    if (keep && liveRef.current) onStroke(liveRef.current);
    liveRef.current = null;
    pointerRef.current = null;
    setLive(null);
  }

  function onPointerDown(e: React.PointerEvent<SVGSVGElement>) {
    if (pointerRef.current != null && e.currentTarget.hasPointerCapture(pointerRef.current)) return;
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerRef.current = e.pointerId;
    liveRef.current = { color, width: 4, points: [toPoint(e)] };
    setLive(liveRef.current);
  }

  function onPointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (e.pointerId !== pointerRef.current) return;
    const cur = liveRef.current;
    if (!cur || (e.buttons & 1) === 0) return;
    const rect = svgRef.current!.getBoundingClientRect();
    const samples = e.nativeEvent.getCoalescedEvents?.() ?? [];
    const points = [...cur.points];
    for (const s of samples.length ? samples : [e.nativeEvent]) {
      if (points.length >= MAX_POINTS) break;
      const p = toPoint(s);
      const last = points[points.length - 1];
      if (Math.hypot((p[0] - last[0]) * rect.width, (p[1] - last[1]) * rect.height) < 1) continue;
      points.push(p);
    }
    if (points.length === cur.points.length) return;
    liveRef.current = { ...cur, points };
    setLive(liveRef.current);
  }

  const strokes = [...(shown?.strokes ?? []), ...draft, ...(live ? [live] : [])];

  return (
    <svg
      ref={svgRef}
      className={`annot${drawing ? " drawing" : ""}`}
      viewBox="0 0 1 1"
      preserveAspectRatio="none"
      aria-hidden={!drawing}
      aria-label={drawing ? "Kareye çizim alanı" : undefined}
      onPointerDown={drawing ? onPointerDown : undefined}
      onPointerMove={drawing ? onPointerMove : undefined}
      onPointerUp={drawing ? (e) => e.pointerId === pointerRef.current && finish(true) : undefined}
      onPointerCancel={drawing ? (e) => e.pointerId === pointerRef.current && finish(false) : undefined}
      onLostPointerCapture={drawing ? (e) => e.pointerId === pointerRef.current && finish(true) : undefined}
    >
      {strokes.map((s, i) =>
        s.points.length === 1 ? (
          <circle key={i} cx={s.points[0][0]} cy={s.points[0][1]} r={0.006} fill={s.color} />
        ) : (
          <polyline key={i} points={s.points.map((p) => p.join(",")).join(" ")} fill="none" stroke={s.color} strokeWidth={s.width}
            strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        ),
      )}
    </svg>
  );
}
