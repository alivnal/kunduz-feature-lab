// The Architect #007 Count-up on real numbers: the questions understood this week (İlkokul, Ortaokul) and the net
// (Lise · YKS), both from the "Şimdi anladım" list on this device. © 2026 Ali Unal, https://github.com/alivnal
import { useEffect, useRef, useState } from "react";
import type { Level } from "../../shared/types";
import { reducedMotion } from "../lib/format";
import { countThisWeek, liseNet, trNumber, useUnderstood, WEEK_GOAL } from "../lib/progress";

/**
 * The count-up's value `elapsed` ms in (ease-out cubic). Progress is clamped to 0..1: the first animation frame's
 * timestamp can be earlier than the start, which showed 24,25 -> 24,24 for one frame (round 1 live check, problem 11).
 */
export function countUpAt(from: number, to: number, elapsed: number, ms: number) {
  const k = Math.min(1, Math.max(0, elapsed / ms));
  return { value: from + (to - from) * (1 - Math.pow(1 - k, 3)), done: k >= 1 };
}

/** Tweens from the last shown value to `value` when it changes; `land` is true for a moment after it arrives. */
function useCountUp(value: number, ms = 900) {
  const [shown, setShown] = useState(value);
  const [land, setLand] = useState(false);
  const fromRef = useRef(value);
  useEffect(() => {
    const from = fromRef.current;
    fromRef.current = value;
    if (from === value) return;
    if (reducedMotion()) {
      setShown(value);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const c = countUpAt(from, value, now - t0, ms);
      setShown(c.value);
      if (!c.done) raf = requestAnimationFrame(tick);
      else {
        setLand(true);
        window.setTimeout(() => setLand(false), 1400);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return { shown, land, changed: shown !== value || land };
}

/** The last change, shown as a chip ("+1", "+1,25") until the next reload. */
function useDelta(value: number) {
  const first = useRef(value);
  const [delta, setDelta] = useState<number | null>(null);
  const prev = useRef(value);
  useEffect(() => {
    if (value !== prev.current) setDelta(value - prev.current);
    prev.current = value;
  }, [value]);
  return value === first.current ? null : delta;
}

export function Progress({ level, side }: { level: Level; side?: React.ReactNode }) {
  const list = useUnderstood();
  // Both cards take the small cheer (Ortaokul, Lise · YKS with Kunduz on) beside them: the net card dropped `side`
  // until 8 Dec 2026, so at Lise · YKS the cheer was never mounted while the net showed.
  if (level === "lise") return <NetCard list={list} side={side} />;
  return <WeekCard count={countThisWeek(list, Date.now())} side={side} />;
}

function WeekCard({ count, side }: { count: number; side?: React.ReactNode }) {
  const { shown, land } = useCountUp(count, 700);
  const delta = useDelta(count);
  const n = Math.round(shown);
  return (
    <div className="prog-row">
      <section className="card prog" aria-live="polite">
        <p className="prog-l">Bu hafta anladığın soru</p>
        <div className="prog-v">
          <span className={`prog-num${land ? " land" : ""}`} key={n}>{n}</span>
          <span className="prog-of">/ {WEEK_GOAL}</span>
          {delta != null && delta > 0 && <span className="chip-delta">+{delta}</span>}
        </div>
        <div className="prog-bar" aria-hidden><i style={{ width: `${Math.min(100, (shown / WEEK_GOAL) * 100)}%` }} /></div>
      </section>
      {side}
    </div>
  );
}

function NetCard({ list, side }: { list: ReturnType<typeof useUnderstood>; side?: React.ReactNode }) {
  const n = liseNet(list);
  const { shown, land } = useCountUp(n.value, 900);
  const delta = useDelta(n.value);
  return (
    <div className={`prog-row${side ? " with-side" : ""}`}>
      <section className="card prog net" aria-live="polite">
        <p className="prog-l">Matematik neti</p>
        <div className="prog-v">
          <span className={`net-v${land ? " land" : ""}`}>{trNumber(shown)}</span>
          {delta != null && delta > 0 && <span className="chip-delta">+{trNumber(delta)}</span>}
        </div>
        <p className="prog-s">
          {delta != null && delta > 0 ? "Bir yanlış doğruya döndü. " : ""}
          {/* The formula stays on one line: at 360 beside the cheer it broke after "D −". */}
          Örnek deneme: {n.correct} D · {n.wrong} Y · <span className="nowrap">net = D − Y/4</span>
        </p>
      </section>
      {side}
    </div>
  );
}
