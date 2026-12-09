// İlkokul's "Şimdi anladım!": the tap grows into the KAI blue (#085 Ripple), Kunduz cheers with star eyes and the
// manga close-up pops in (the module's ilk.4). Closes by itself after the cheer, or on a tap.
// © 2026 Ali Unal, https://github.com/alivnal
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { reducedMotion } from "../lib/format";
import { Sprite } from "./Sprite";

/**
 * How long the overlay stays after the cheer ends. Under reduced motion the cheer is a still frame that "ends" at once,
 * so the overlay holds it about 2.5 s (it closed after 1.1 s: round 1 live check, problem 9). A tap still closes early.
 */
const holdAfterCheer =(reduced: boolean) => (reduced ? 2500 : 1100);

export function Celebration({ from, answer, onClose }: { from: { x: number; y: number }; answer: string; onClose: () => void }) {
  const [closing, setClosing] = useState(false);
  // The close-up's 28 frames start when its pop does (about 0.9 s in), not when the overlay mounts: they used to run
  // while it was still scale(0) (round 1 live check, problem 5).
  const [popped, setPopped] = useState(false);
  const hold = useRef(0);
  useEffect(() => () => clearTimeout(hold.current), []);
  const close = () => {
    if (closing) return;
    setClosing(true);
    window.setTimeout(onClose, reducedMotion() ? 0 : 260);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return createPortal(
    <div className={`celebrate${closing ? " closing" : ""}`} role="dialog" aria-label="Şimdi anladım" onClick={close}
      style={{ "--cx": `${from.x}px`, "--cy": `${from.y}px` } as React.CSSProperties}>
      <div className="cel-in">
        <p className="cel-t">Şimdi anladım!</p>
        <p className="cel-s">{answer}</p>
        <div className="cel-panel" onAnimationStart={(e) => e.animationName === "panel-pop" && setPopped(true)}>
          <Sprite name="kunduz-cheer-panel" scale={0.4} paused={!popped} />
        </div>
        <div className="cel-kun">
          <Sprite name="kunduz-cheer" scale={0.5}
            onEnd={() => { hold.current = window.setTimeout(close, holdAfterCheer(reducedMotion())); }} />
        </div>
        <p className="cel-hint">Kapatmak için dokun</p>
      </div>
    </div>,
    document.body,
  );
}
