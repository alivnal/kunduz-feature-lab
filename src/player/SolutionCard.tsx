// "Eğitmen Çözümü": the tutor's code-drawn solution in a Remotion Player, with Kunspector's review interactions
// (scrub timeline, comment markers, a comment shown on its frame with its drawing, play a range) and the lab's
// features on top: step jump (F1) and the moment comment with drawing and the tutor's answer (F2).
// The student and the tutor views use the same card. © 2026 Ali Unal, https://github.com/alivnal
import { Player, type PlayerRef } from "@remotion/player";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { durationSec, FPS, HEIGHT, type SolutionMeta, type Step, stepAt, WIDTH } from "../../shared/solutions";
import type { Annotation, MomentComment, Stroke } from "../../shared/types";
import { beatStep, FRAME_MS, LAND_MS, landKeyframes, type Nod, WATCH } from "../features/beats";
import { api } from "../lib/api";
import { clock, reducedMotion } from "../lib/format";
import { COMPOSITIONS } from "../solutions";
import { AnnotationLayer } from "./AnnotationLayer";
import { CommentRow } from "./CommentRow";
import { runShare } from "./share";
import { StepIndicator } from "./StepIndicator";
import { Timeline } from "./Timeline";

export const STUDENT_PEN = "#2b81fc";
export const TUTOR_PEN = "#141413";
const PRESETS = ["Burayı anlamadım", "Bir daha anlatır mısın?", "Bu adım neden böyle?"];

type Role = "student" | "tutor";

export function SolutionCard({ questionId, solution, comments, role, stepJump, momentComment, arrived, arrival = "slide", shareFrom, shareScroll, beats, nodRef, footer, onBusy, answerUnderFrame }: {
  questionId: string;
  solution: SolutionMeta;
  comments: MomentComment[];
  role: Role;
  stepJump: boolean;
  momentComment: boolean;
  /** The solution came in while this page was open: the card plays its arrival. */
  arrived?: boolean;
  /**
   * How it arrives: an 18 px slide, İlkokul's #123 Bounce (round 2 C2, the module's ilk.4), or Lise · YKS's #161 view
   * transition, the question photo growing into the frame (round 2 C1, the module's Lise beat; share.ts).
   */
  arrival?: "slide" | "bounce" | "share";
  /** C1: what holds the question photo in the student's message (the copy flies from there). */
  shareFrom?: React.RefObject<HTMLElement | null>;
  /** C1: this arrival scrolls the chat to the card (read when the transition starts). */
  shareScroll?: boolean;
  /**
   * Round 2 C2 (İlkokul, the module's ilk.4): passive markers on the timeline at these seconds, each popping as the
   * playhead passes it while playing.
   */
  beats?: number[];
  /**
   * Round 2 C2: the nods the watching Kunduz plays, one per marker the playhead reaches while playing, each cued with
   * the page time of that moment (predicted up to CUE_S ahead), so the nod's peak lands on it (beats.ts watchFrame).
   */
  nodRef?: React.MutableRefObject<Nod[]>;
  footer?: React.ReactNode;
  /** Tutor: true while an answer to a moment comment is being written or drawn, so the view does not switch question. */
  onBusy?: (busy: boolean) => void;
  /**
   * Tutor on a wide screen (round 1 fix 10b): the answer being written sits right under the frame and its timeline, above
   * the comment list, so drawing on the frame and pressing "Cevapla" need no scrolling.
   */
  answerUnderFrame?: boolean;
}) {
  const playerRef = useRef<PlayerRef>(null);
  const cardRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<HTMLSpanElement>(null);
  // C1: the transition plays once per card; a level switch afterwards does not play it again.
  const sharedRef = useRef(false);
  const shareScrollRef = useRef(shareScroll);
  shareScrollRef.current = shareScroll;
  // Round 2 C2: the markers' pops (a count per marker; a new count pops it) and the nods' cues.
  const [beatPops, setBeatPops] = useState<number[]>([]);
  const beatsRef = useRef(beats);
  beatsRef.current = beats;
  const nodsRef = useRef(nodRef);
  nodsRef.current = nodRef;
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const stopAtRef = useRef<number | null>(null);
  const glideRef = useRef(0);
  const [jump, setJump] = useState<string | null>(null);
  const jumpTimer = useRef(0);

  // Drawing and the comment shown on the frame (Kunspector's ReviewClient state).
  const [shown, setShown] = useState<Annotation | null>(null);
  const [activeComment, setActiveComment] = useState<string | null>(null);
  const [draft, setDraft] = useState<Stroke[]>([]);
  // Student: composing a comment at a second. Tutor: answering a comment, maybe drawing on its frame.
  const [composeAt, setComposeAt] = useState<number | null>(null);
  const [answering, setAnswering] = useState<string | null>(null);
  // Round 2 C6 (a): the comment whose next line is being written (the student's "Hâlâ anlamadım", the tutor's answer).
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(false);

  const dur = durationSec(solution);
  const Comp = COMPOSITIONS[solution.id];
  const showSteps = stepJump;
  const showComments = role === "tutor" || momentComment;
  const step = stepAt(solution, time);

  const p = () => playerRef.current;
  const now = () => (p() ? p()!.getCurrentFrame() / FPS : 0);
  // The time shown is the frame's time, as the player's own events report it. It used to be the unrounded glide time
  // (10.999 on frame 330), so the last frames of a step glide went back and forth between the two steps (round 1 live
  // check, problem 11).
  const seekSec = useCallback((sec: number) => {
    const f = Math.round(Math.min(dur - 1 / FPS, Math.max(0, sec)) * FPS);
    p()?.seekTo(f);
    setTime(f / FPS);
  }, [dur]);

  useEffect(() => {
    const pl = playerRef.current;
    if (!pl) return;
    let last = pl.getCurrentFrame() / FPS;
    const cued: boolean[] = [];
    const onFrame = (e: { detail: { frame: number } }) => {
      const t = e.detail.frame / FPS;
      setTime(t);
      // Round 2 C2: the markers pop as the playhead passes them; the watching Kunduz's nods are cued just before.
      const B = beatsRef.current;
      if (B?.length) {
        const { pop, cue } = beatStep(B, last, t, pl.isPlaying(), cued);
        if (pop.length) setBeatPops((p) => B.map((_, k) => (p[k] ?? 0) + (pop.includes(k) ? 1 : 0)));
        const nods = nodsRef.current;
        if (nods && cue.length) {
          const now = performance.now();
          nods.current = [...nods.current, ...cue.map((c) => ({ k: c.k, at: now + c.ahead * 1000 }))].slice(-6);
        }
      }
      last = t;
      const stop = stopAtRef.current;
      if (stop != null && t >= stop - 1.5 / FPS) {
        stopAtRef.current = null;
        pl.pause();
        pl.seekTo(Math.round(stop * FPS) - 1);
      }
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => {
      setPlaying(false);
      // A nod cued for a marker the playhead has not reached yet does not start: paused before it, no nod.
      const nods = nodsRef.current;
      if (nods) {
        const now = performance.now();
        const keep = nods.current.filter((n) => n.at - WATCH.lead * FRAME_MS <= now);
        nods.current.filter((n) => !keep.includes(n)).forEach((n) => (cued[n.k] = false));
        nods.current = keep;
      }
    };
    const onSeeked = (e: { detail: { frame: number } }) => {
      last = e.detail.frame / FPS;
      setTime(last);
    };
    pl.addEventListener("frameupdate", onFrame);
    pl.addEventListener("play", onPlay);
    pl.addEventListener("pause", onPause);
    pl.addEventListener("ended", onPause);
    pl.addEventListener("seeked", onSeeked);
    return () => {
      pl.removeEventListener("frameupdate", onFrame);
      pl.removeEventListener("play", onPlay);
      pl.removeEventListener("pause", onPause);
      pl.removeEventListener("ended", onPause);
      pl.removeEventListener("seeked", onSeeked);
    };
  }, []);

  useEffect(() => () => {
    cancelAnimationFrame(glideRef.current);
    clearTimeout(jumpTimer.current);
  }, []);

  // Round 2 C2: İlkokul's card lands with the module's #123 Bounce (beats.ts landAt), sampled at 60 fps.
  useLayoutEffect(() => {
    const el = cardRef.current;
    if (!el || !arrived || arrival !== "bounce" || reducedMotion()) return;
    const a = el.animate(landKeyframes(), { duration: LAND_MS, easing: "linear" });
    return () => a.cancel();
  }, [arrived, arrival]);

  // Round 2 C1: Lise · YKS's card arrives through the #161 view transition, set to its first frame before the paint.
  useLayoutEffect(() => {
    const card = cardRef.current, frame = frameRef.current;
    if (!card || !frame || !arrived || arrival !== "share" || sharedRef.current) return;
    return runShare({
      card, frame, fades: [bodyRef.current, timeRef.current].filter((x): x is HTMLDivElement | HTMLSpanElement => !!x),
      photo: shareFrom?.current?.querySelector<HTMLElement>(".photo") ?? null, scroll: !!shareScrollRef.current,
      onDone: () => (sharedRef.current = true),
    });
  }, [arrived, arrival, shareFrom]);

  // Round 1 fix 4: the tutor view holds the open question while its answer is being written or drawn.
  const busy = answering != null || replyingTo != null || drawing;
  useEffect(() => {
    if (!onBusy) return;
    onBusy(busy);
    return () => onBusy(false);
  }, [busy, onBusy]);

  // Round 1 fix 10b: "Bu ana cevap yaz" is pressed down in the list; the frame comes to the top with the answer box under it.
  useEffect(() => {
    if (answering && answerUnderFrame) frameRef.current?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
  }, [answering, answerUnderFrame]);

  const clearShown = () => {
    setShown(null);
    setActiveComment(null);
  };

  function play() {
    const pl = p();
    // Round 1 fix 7: the comment box holds the frame it is about; Gönder or Vazgeç frees it.
    if (!pl || composeAt != null) return;
    clearShown();
    if (now() >= dur - 2 / FPS) pl.seekTo(0);
    pl.play();
  }

  function pause() {
    stopAtRef.current = null;
    p()?.pause();
  }

  /** The playhead glides to `sec` (#161-like continuity, 320 ms), then `then` runs. */
  function glideTo(sec: number, then?: () => void) {
    cancelAnimationFrame(glideRef.current);
    pause();
    const from = now();
    const D = reducedMotion() ? 0 : 320;
    const t0 = performance.now();
    const tick = (n: number) => {
      const k = D ? Math.min(1, (n - t0) / D) : 1;
      seekSec(from + (sec - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) glideRef.current = requestAnimationFrame(tick);
      else then?.();
    };
    glideRef.current = requestAnimationFrame(tick);
  }

  /** F1: a tap on a step takes the solution to its start and plays that step, then stops at its end. */
  function goStep(s: Step) {
    if (composeAt != null) return;
    clearShown();
    setJump(`${s.n}. adım tekrar`);
    clearTimeout(jumpTimer.current);
    jumpTimer.current = window.setTimeout(() => setJump(null), 1800);
    glideTo(s.start, () => {
      stopAtRef.current = s.end;
      p()?.play();
    });
  }

  /** Kunspector's showComment: pause on the comment's second and show its drawing (and the answer's). */
  function showComment(c: MomentComment) {
    if (composeAt != null) return;
    cancelAnimationFrame(glideRef.current);
    pause();
    seekSec(c.t);
    setActiveComment(c.id);
    const strokes = [...(c.annotation?.strokes ?? []), ...(c.answer?.annotation?.strokes ?? [])];
    setShown(strokes.length ? { strokes } : null);
  }

  /** A tap on the frame: F2 pauses and opens a comment at this second; otherwise play / pause. */
  function onFrameTap() {
    if (drawing) return;
    if (role === "student" && momentComment) {
      if (composeAt != null) return;
      pause();
      clearShown();
      const t = now();
      setComposeAt(t);
      setDraft([]);
      setDrawing(true);
      return;
    }
    if (playing) pause();
    else play();
  }

  function closeCompose() {
    setComposeAt(null);
    setDraft([]);
    setDrawing(false);
  }

  function startAnswer(c: MomentComment) {
    showComment(c);
    setAnswering(c.id);
    setDraft([]);
  }

  function closeAnswer() {
    setAnswering(null);
    setDraft([]);
    setDrawing(false);
  }

  const answerBox = (c: MomentComment) => (
    <AnswerBox drawing={drawing} draftCount={draft.length} onDraw={() => setDrawing((d) => !d)} onUndo={() => setDraft((d) => d.slice(0, -1))}
      onCancel={closeAnswer}
      onSend={async (text) => {
        await api.answer(c.id, text, draft.length ? { strokes: draft } : null);
        // Round 1 fix 10a: the tutor's own drawing stays on the frame with the student's, as a tap on the pin shows them.
        const strokes = [...(c.annotation?.strokes ?? []), ...draft];
        closeAnswer();
        setActiveComment(c.id);
        setShown(strokes.length ? { strokes } : null);
      }} />
  );
  const answering_ = answering ? comments.find((c) => c.id === answering) : undefined;
  const answerTop = role === "tutor" && answerUnderFrame && answering_ && !answering_.answer ? answering_ : null;

  const markerComments = showComments ? comments : [];
  const penColor = role === "tutor" ? TUTOR_PEN : STUDENT_PEN;
  const stepsDone = useMemo(() => (step ? step.n : null), [step]);

  return (
    <section ref={cardRef} className={`card sol${arrived ? ` arrived ${arrival}` : ""}`} aria-label="Eğitmen çözümü">
      <header className="sol-h">
        <b>Eğitmen Çözümü</b>
        <span ref={timeRef} className={`sol-time${jump ? " jump" : ""}`} aria-live="polite">{jump ?? `${clock(time)} / ${clock(dur)}`}</span>
      </header>

      <div className="frame" ref={frameRef}>
        <Player
          ref={playerRef}
          component={Comp}
          durationInFrames={solution.durationInFrames}
          fps={FPS}
          compositionWidth={WIDTH}
          compositionHeight={HEIGHT}
          style={{ width: "100%", height: "100%" }}
          controls={false}
          clickToPlay={false}
          doubleClickToFullscreen={false}
          spaceKeyToPlayOrPause={false}
          moveToBeginningWhenEnded={false}
          acknowledgeRemotionLicense
        />
        <button type="button" className="frame-tap" onClick={onFrameTap}
          aria-label={role === "student" && momentComment ? "Bu ana yorum yaz" : playing ? "Durdur" : "Oynat"} />
        <AnnotationLayer shown={shown} draft={draft} drawing={drawing} color={penColor} onStroke={(s) => setDraft((d) => [...d, s])} />
        {!playing && composeAt == null && !drawing && (
          <button type="button" className="frame-play" onClick={play} aria-label="Oynat">
            <svg viewBox="0 0 24 24" aria-hidden><path d="M9 6.5v11l9-5.5z" /></svg>
          </button>
        )}
        {drawing && <span className="frame-draw" aria-hidden>✎ Kareye çiz</span>}
        {arrived && <div className="shine-clip" aria-hidden><i /></div>}
      </div>

      <div className="sol-body" ref={bodyRef}>
        <div className="sol-ctl">
          <button type="button" className="ctl-play" onClick={() => (playing ? pause() : play())} aria-label={playing ? "Durdur" : "Oynat"}
            disabled={composeAt != null} title={composeAt != null ? "Yorumu gönder ya da vazgeç" : undefined}>
            {playing ? (
              <svg viewBox="0 0 24 24" aria-hidden><path d="M8 6h3v12H8zM13 6h3v12h-3z" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden><path d="M9 6.5v11l9-5.5z" /></svg>
            )}
          </button>
          <Timeline duration={dur} current={time} steps={showSteps ? solution.steps : []} activeStep={showSteps ? stepsDone : null}
            beats={showSteps ? [] : beats ?? []} beatPops={beatPops}
            comments={markerComments} activeComment={activeComment}
            onSeek={(t) => { if (composeAt == null) { clearShown(); seekSec(t); } }}
            onScrubStart={() => { cancelAnimationFrame(glideRef.current); pause(); }}
            onStep={goStep} onComment={showComment} />
        </div>

        {answerTop && (
          <div className="answer-top" role="group" aria-label="Bu ana cevap">
            <div className="compose-h">
              <span className="pill">{clock(answerTop.t)}</span>
              <b>{answerTop.text || "Çizim"}</b>
            </div>
            {answerBox(answerTop)}
          </div>
        )}

        {showSteps && <StepIndicator steps={solution.steps} active={stepsDone} onStep={goStep} />}

        {role === "student" && composeAt != null && (
          <Compose t={composeAt} draft={draft} onUndo={() => setDraft((d) => d.slice(0, -1))} onCancel={closeCompose}
            onSend={async (text) => {
              await api.comment(questionId, composeAt, text, draft.length ? { strokes: draft } : null);
              const strokes = draft;
              closeCompose();
              setShown(strokes.length ? { strokes } : null);
            }} />
        )}

        {showComments && comments.length > 0 && (
          <ul className="coms">
            {[...comments].sort((a, b) => a.t - b.t).map((c) => (
              <CommentRow key={c.id} c={c} role={role} active={activeComment === c.id} onShow={() => showComment(c)}
                replying={replyingTo === c.id} onReplying={(on) => setReplyingTo(on ? c.id : null)}
                waitSlot={role === "tutor" ? (
                  answering === c.id ? (
                    answerTop ? <p className="rep-wait">Cevabın karenin altında yazılıyor.</p> : answerBox(c)
                  ) : (
                    <button type="button" className="btn ghost sm" onClick={() => startAnswer(c)}>Bu ana cevap yaz</button>
                  )
                ) : (
                  <p className="rep-wait">Eğitmen bu ana bakacak.</p>
                )} />
            ))}
          </ul>
        )}

        <div className="tags">{solution.tags.map((t) => <span key={t}>{t}</span>)}</div>
        {footer}
      </div>
    </section>
  );
}

function Compose({ t, draft, onUndo, onCancel, onSend }: {
  t: number; draft: Stroke[]; onUndo: () => void; onCancel: () => void; onSend: (text: string) => Promise<void>;
}) {
  const [preset, setPreset] = useState<string | null>(PRESETS[0]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const body = text.trim() || preset || "";
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!body || busy) return;
    setBusy(true);
    setErr("");
    try {
      await onSend(body);
    } catch (x) {
      setErr((x as Error).message);
      setBusy(false);
    }
  }
  return (
    <form className="compose" aria-label="Bu ana yorum" onSubmit={submit}>
      <div className="compose-h">
        <span className="pill">{clock(t)}</span>
        <b>Bu saniyeye yorum</b>
        <button type="button" className="link" onClick={onCancel}>Vazgeç</button>
      </div>
      <div className="chips">
        {PRESETS.map((p) => (
          <button key={p} type="button" className={`chip${preset === p && !text.trim() ? " on" : ""}`} onClick={() => { setPreset(p); setText(""); }}>{p}</button>
        ))}
      </div>
      <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ya da kendin yaz" maxLength={500} enterKeyHint="send" />
      <p className="compose-hint">✎ Anlamadığın yeri karenin üstüne çizebilirsin.{draft.length ? ` ${draft.length} çizgi.` : ""}</p>
      {err && <p className="err">{err}</p>}
      <div className="compose-f">
        <button type="button" className="btn ghost sm" disabled={!draft.length} onClick={onUndo}>Son çizgiyi sil</button>
        <button type="submit" className="btn primary" disabled={!body || busy}>Gönder</button>
      </div>
    </form>
  );
}

function AnswerBox({ drawing, draftCount, onDraw, onUndo, onCancel, onSend }: {
  drawing: boolean; draftCount: number; onDraw: () => void; onUndo: () => void; onCancel: () => void; onSend: (text: string) => Promise<void>;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <div className="answer">
      <textarea className="input" rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Bu ana cevabın" maxLength={1000} autoFocus />
      {err && <p className="err">{err}</p>}
      <div className="compose-f">
        <button type="button" className={`btn ghost sm${drawing ? " on" : ""}`} onClick={onDraw}>{drawing ? "Çizimi bitir" : "Kareye çiz"}</button>
        {draftCount > 0 && <button type="button" className="btn ghost sm" onClick={onUndo}>Son çizgiyi sil</button>}
        <button type="button" className="link" onClick={onCancel}>Vazgeç</button>
        <button type="button" className="btn primary sm" disabled={busy || (!text.trim() && !draftCount)}
          onClick={async () => {
            setBusy(true);
            setErr("");
            try {
              await onSend(text);
            } catch (e) {
              setErr((e as Error).message);
              setBusy(false);
            }
          }}>Cevapla</button>
      </div>
    </div>
  );
}
