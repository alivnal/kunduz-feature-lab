// The Architect #068 Step indicator, as the module drew it under the Ortaokul solution: upcoming white with a grey rim,
// current blue with its number, watched blue with a check; a tap takes the solution to that step.
// © 2026 Ali Unal, https://github.com/alivnal
import type { Step } from "../../shared/solutions";

export function StepIndicator({ steps, active, onStep }: { steps: Step[]; active: number | null; onStep: (s: Step) => void }) {
  return (
    <ol className="si" style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }}>
      {steps.map((s, i) => {
        const state = active == null || s.n > active ? "next" : s.n === active ? "cur" : "done";
        return (
          <li key={s.n} className={`si-item ${state}`}>
            {i > 0 && <span className={`si-link${active != null && s.n <= active ? " on" : ""}`} aria-hidden />}
            <button type="button" className="si-btn" onClick={() => onStep(s)} aria-current={state === "cur" ? "step" : undefined}
              aria-label={`${s.n}. adıma git: ${s.title}`}>
              <span className="si-dot">
                {state === "done" ? (
                  <svg viewBox="0 0 16 16" aria-hidden><path d="M4 8.4l2.6 2.6L12 5.6" /></svg>
                ) : (
                  s.n
                )}
              </span>
              <b>{s.title}</b>
              <span className="si-sub">{s.sub}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
