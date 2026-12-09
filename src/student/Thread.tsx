// One question in the student's chat: the photo, KAI's lines, the waiting card (#069 skeleton, #125 pulse) and then the
// tutor's solution with "Şimdi anladım". Kunduz holds the latest card's edge on İlkokul: on the real events he plays
// the module's ilk.3 and ilk.4 takes (round 2 C2): a nod when the tutor is found, a nod at each of the solution's
// markers. On Lise · YKS the solution arrives through the module's #161 view transition (round 2 C1).
// © 2026 Ali Unal, https://github.com/alivnal
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { solutionById } from "../../shared/solutions";
import type { MomentComment, Question } from "../../shared/types";
import { type Nod, waitFrame, watchFrame } from "../features/beats";
import { Ledge, useSheets } from "../features/Sprite";
import { hhmm } from "../lib/format";
import type { Feature } from "../lib/levels";
import { sampleById } from "../lib/samples";
import { SolutionCard } from "../player/SolutionCard";
import { SentTick, SolutionFailed, useKun } from "../states/States";
import { QuestionPhoto } from "./QuestionPaper";

export function Thread({ q, comments, flags, ilk, lise, bigKunduz, latest, arrived, shareScroll, understood, onUnderstood }: {
  q: Question;
  comments: MomentComment[];
  flags: Record<Feature, boolean>;
  /** İlkokul: the solution's steps show as passive markers and the card lands with #123 Bounce (round 2 C2). */
  ilk: boolean;
  /** Lise · YKS: the question photo grows into the solution's frame when it arrives (round 2 C1). */
  lise: boolean;
  /** İlkokul with Kunduz on: he waits and watches on the latest card. */
  bigKunduz: boolean;
  latest: boolean;
  arrived: boolean;
  /** C1: this arrival scrolls the chat to the card. */
  shareScroll: boolean;
  understood: boolean;
  onUnderstood: (at: { x: number; y: number }) => void;
}) {
  const sample = sampleById(q.sampleId);
  const solution = solutionById(q.solutionId);
  const topic = solutionById(sample?.solutionId)?.topic ?? solution?.topic;
  const kun = bigKunduz && latest;
  const solved = q.status === "solved" && !!solution;
  const failKun = useKun(kun);

  // Sheets per moment (Ali, 8 Dec 2026, memory option A): a question sent loads the wait take and, ahead of the solution,
  // the watch take; a solution arrived keeps watch and loads the cheer and its close-up ahead of "Şimdi anladım". Each is
  // released when its moment is over. A Ledge rises once its sheet has loaded.
  const waitReady = useSheets(["kunduz-wait"], kun && !solved);
  const watchReady = useSheets(["kunduz-watch"], kun);
  useSheets(["kunduz-cheer", "kunduz-cheer-panel"], bigKunduz && solved && !understood);

  // When "Eğitmen sorunu çözüyor" came on this page (the wait take's nod lands on it); -Infinity when the page opened
  // on it. Set as the new status is put on the screen.
  const foundAt = useRef<number | null>(q.status === "waiting" ? null : -Infinity);
  useLayoutEffect(() => {
    if (q.status !== "waiting" && foundAt.current == null) foundAt.current = performance.now();
  }, [q.status]);
  const nods = useRef<Nod[]>([]);
  const meRef = useRef<HTMLDivElement>(null);
  // The sent tick draws itself only for a question that has just gone out from this page (state() runs once on mount).
  const [fresh] = useState(() => Date.now() - q.createdAt < 4000);
  const beats = useMemo(() => (ilk && solution ? solution.steps.map((s) => s.start) : undefined), [ilk, solution]);

  return (
    <article className="thread" aria-label="Soru">
      <div className="me" ref={meRef}>
        <QuestionPhoto q={q} />
        <span className="me-time">{hhmm(q.createdAt)}<SentTick fresh={fresh} /></span>
      </div>
      <div className="kai">
        {topic ? <p>Sorunun konusunu belirledim: <b>{topic}</b>.</p> : <p>Sorunun fotoğrafını aldım.</p>}
        <p>Sorunu en uygun eğitmene ilettim. Çözüm gelince haber vereceğim.</p>
      </div>

      {q.status === "solved" && !solution ? (
        // A solved question whose solution this app cannot play (an unknown id): the state, not an endless wait.
        <SolutionFailed kun={failKun} onRetry={() => location.reload()} />
      ) : !solved || !solution ? (
        <>
          {kun && <Ledge name="kunduz-wait" ready={waitReady} drive={(now, t0) => waitFrame(now, t0, foundAt.current)} />}
          <StatusCard solving={q.status === "solving"} />
        </>
      ) : (
        <>
          {kun ? (
            <Ledge name="kunduz-watch" align="right" ready={watchReady} drive={(now, t0) => watchFrame(now, t0, nods.current)}>
              <p className="note1">Eğitmenin çözümü geldi · {solution.steps.length} adım</p>
            </Ledge>
          ) : (
            <p className="note1 flat">Eğitmenin çözümü geldi · {solution.steps.length} adım</p>
          )}
          <SolutionCard questionId={q.id} solution={solution} comments={comments} role="student" stepJump={flags.stepJump}
            momentComment={flags.momentComment} arrived={arrived} arrival={ilk ? "bounce" : lise ? "share" : "slide"}
            shareFrom={meRef} shareScroll={shareScroll} beats={beats} nodRef={kun ? nods : undefined}
            footer={
              <button type="button" className={`got${understood ? " done" : ""}`} disabled={understood}
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  onUnderstood({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
                }}>
                {understood ? (
                  <>
                    <svg viewBox="0 0 16 16" aria-hidden><path d="M4 8.4l2.6 2.6L12 5.6" /></svg>
                    Anladın, sayıldı
                  </>
                ) : (
                  <>
                    <i aria-hidden />
                    Şimdi anladım
                  </>
                )}
              </button>
            } />
        </>
      )}
    </article>
  );
}

function StatusCard({ solving }: { solving: boolean }) {
  return (
    <section className="card status" aria-live="polite">
      <div className="st-row">
        {solving ? (
          <svg className="st-av" viewBox="0 0 28 28" aria-hidden>
            <circle cx="14" cy="14" r="13" />
            <circle cx="14" cy="11.2" r="3.6" fill="none" />
            <path d="M7.8 21.4c1.3-3 3.6-4.4 6.2-4.4s4.9 1.4 6.2 4.4" />
          </svg>
        ) : (
          <span className="st-dot" aria-hidden><i /></span>
        )}
        <b key={String(solving)}>{solving ? "Eğitmen sorunu çözüyor" : "Uygun eğitmen aranıyor"}</b>
      </div>
      <div className="skel" aria-hidden>
        <i style={{ width: "100%", height: 64, borderRadius: 10 }} />
        <i style={{ width: "70%", height: 10 }} />
        <i style={{ width: "48%", height: 10 }} />
        <span className="shine" />
      </div>
    </section>
  );
}
