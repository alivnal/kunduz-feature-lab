// The student's phone: the Kunduz chat in the module's line world, driven by real events from the shared store.
// © 2026 Ali Unal, https://github.com/alivnal
import { useEffect, useMemo, useRef, useState } from "react";
import { solutionById } from "../../shared/solutions";
import { rippleAt } from "../features/beats";
import { Celebration } from "../features/Celebration";
import { Progress } from "../features/Progress";
import { Ledge, MOMENTS, Sprite, useSheets } from "../features/Sprite";
import { api, useLab } from "../lib/api";
import { clock, reducedMotion } from "../lib/format";
import { useLocal } from "../lib/local";
import { understand, useUnderstood } from "../lib/progress";
import { sampleById } from "../lib/samples";
import { AUTO_TUTOR_KEY, setLevel, useFlags, useLevel } from "../lib/settings";
import { AskSheet } from "./AskSheet";
import { DesktopAside, LabBar, LabPanel } from "./Lab";
import { Thread } from "./Thread";
import { type Kun, OfflineError, OpenLoader, useKun } from "../states/States";
import { WelcomeKun } from "./welcomeKun";

export function StudentView({ openAsk = false }: { openAsk?: boolean }) {
  const { state, online, loaded } = useLab();
  const level = useLevel();
  const flags = useFlags(level);
  const understoodList = useUnderstood();
  const autoTutor = useLocal<boolean>(AUTO_TUTOR_KEY, false);
  const [askOpen, setAskOpen] = useState(openAsk);
  // Opened as "#/soru" (the Durumlar page): Soru Sor is open; the address goes back to "#/" without a new entry.
  useEffect(() => {
    if (openAsk) history.replaceState(null, "", "#/");
  }, [openAsk]);
  const [labOpen, setLabOpen] = useState(false);
  const [arrived, setArrived] = useState<Set<string>>(new Set());
  const [celebrate, setCelebrate] = useState<{ x: number; y: number; answer: string } | null>(null);
  const [smallCheer, setSmallCheer] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const seen = useRef<{ status: Map<string, string>; answers: Set<string>; ready: boolean }>({ status: new Map(), answers: new Set(), ready: false });

  const bigKunduz = flags.kunduz && level === "ilk";
  const stateKun = useKun(bigKunduz);
  // The chat shows once the store has come and the open loader, if it showed, has finished (OpenWait).
  const [opened, setOpened] = useState(false);
  const understoodIds = useMemo(() => new Set(understoodList.map((u) => u.qid)), [understoodList]);

  // Sheets load per moment and are released after (Ali, 8 Dec 2026, memory option A; round 1 live check problem 3 had
  // all six preloaded on every level). The small cheer (Ortaokul, Lise · YKS with Kunduz on): from a solution that
  // has arrived and is not understood yet, ahead of "Şimdi anladım". İlkokul's moments are in Welcome, Thread, AskSheet.
  const small = flags.kunduz && level !== "ilk";
  useSheets(MOMENTS.solvedSmall, small && state.questions.some((q) => q.status === "solved" && !understoodIds.has(q.id)));

  // The small cheer comes into view when it starts: beside the net card it sat 26 px under the composer at 390 x 844
  // (8 Dec 2026). "nearest" leaves the chat where it is when the cheer is already in view; its card ends at or above the
  // cheer's feet (the row aligns to the bottom), so the card comes with it.
  useEffect(() => {
    if (!smallCheer) return;
    const t = window.setTimeout(() => {
      document.querySelector(".cheer-small")?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "nearest" });
    }, 60);
    return () => clearTimeout(t);
  }, [smallCheer]);

  // Real events: a solution or an answer that arrives while the page is open.
  useEffect(() => {
    if (!loaded) return;
    const s = seen.current;
    const newlySolved: string[] = [];
    for (const q of state.questions) {
      const before = s.status.get(q.id);
      if (s.ready && q.status === "solved" && before !== "solved") newlySolved.push(q.id);
      s.status.set(q.id, q.status);
    }
    let answered: string | null = null;
    for (const c of state.comments) {
      if (c.answer && !s.answers.has(c.id)) {
        if (s.ready) answered = `Eğitmen ${clock(c.t)} anına cevap verdi`;
        s.answers.add(c.id);
      }
      // Round 2 C6 (a): the tutor's next answer under "Hâlâ anlamadım".
      for (const r of c.replies) {
        if (r.by === "tutor" && !s.answers.has(r.id)) {
          if (s.ready) answered = `Eğitmen ${clock(c.t)} anına tekrar yazdı`;
          s.answers.add(r.id);
        }
      }
    }
    s.ready = true;
    if (newlySolved.length) {
      setArrived((a) => new Set([...a, ...newlySolved]));
      setToast("Eğitmenin çözümü geldi");
      // Round 1 fix 8: to the solution card's top, not the question photo, so the player and "Şimdi anladım" come into
      // view. What is attached right above the card stays with it: the "Eğitmenin çözümü geldi" line and, on İlkokul,
      // Kunduz holding its edge. On Lise · YKS the card's #161 transition scrolls the chat with the photo (round 2 C1).
      const id = newlySolved[newlySolved.length - 1];
      if (level !== "lise") window.setTimeout(() => {
        const card = document.querySelector(`#q-${id} .sol`);
        (card?.previousElementSibling ?? card ?? document.getElementById(`q-${id}`))?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    } else if (answered) setToast(answered);
  }, [state, loaded, level]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  // One device on its own: the page plays the tutor (claims after 2 s, sends the matching solution after 6 s).
  useEffect(() => {
    if (!autoTutor) return;
    const timers: number[] = [];
    for (const q of state.questions) {
      const sol = sampleById(q.sampleId)?.solutionId ?? { ilk: "carpma", orta: "kesir", lise: "isaret" }[q.level];
      const age = Date.now() - q.createdAt;
      if (q.status === "waiting") timers.push(window.setTimeout(() => api.claim(q.id).catch(() => {}), Math.max(0, 2000 - age)));
      if (q.status !== "solved") timers.push(window.setTimeout(() => api.solve(q.id, sol).catch(() => {}), Math.max(0, 6000 - age)));
    }
    return () => timers.forEach(clearTimeout);
  }, [autoTutor, state.questions]);

  // Solutions that came in since the effect above last ran: they arrive on this very render, so a card is never painted
  // once before its arrival starts (round 2 C1 sets the card to its first frame before the paint). The last one scrolls.
  const s = seen.current;
  const fresh = loaded && s.ready ? state.questions.filter((q) => q.status === "solved" && s.status.get(q.id) !== "solved").map((q) => q.id) : [];

  const scrollToEnd = () => window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 80);
  const lastSolved = [...state.questions].reverse().find((q) => q.status === "solved");
  const showProgress = flags.progress && !!lastSolved;

  function onUnderstood(qid: string, at: { x: number; y: number }) {
    const q = state.questions.find((x) => x.id === qid);
    if (!q || !understand(qid, level)) return;
    if (flags.kunduz && level === "ilk") setCelebrate({ ...at, answer: solutionById(q.solutionId)?.answer ?? "" });
    else if (flags.kunduz) setSmallCheer((n) => n + 1);
  }

  return (
    // While Soru Sor's Kunduz is on its edge (round 2 C3), the chat's own Kunduz under the backdrop hides: one Kunduz on screen.
    <div className={`shell${askOpen && bigKunduz ? " kun-in-ask" : ""}`}>
      <LabBar level={level} onLevel={setLevel} onOpen={() => setLabOpen(true)} online={online} />
      <div className="stage">
        <main className="phone" aria-label="Kunduz öğrenci uygulaması">
          <AppHeader title={lastSolved ? solutionById(lastSolved.solutionId)?.title : undefined} />
          <div className="chat">
            {!opened && <OpenWait loaded={loaded} kun={stateKun} onOpen={() => setOpened(true)} />}
            {opened && state.questions.length === 0 && <Welcome kunduz={bigKunduz} ilk={level === "ilk"} onAsk={() => setAskOpen(true)} />}
            {opened && state.questions.map((q, i) => (
              <div key={q.id} id={`q-${q.id}`} className="thread-wrap">
                <Thread q={q} comments={state.comments.filter((c) => c.questionId === q.id)} flags={flags} ilk={level === "ilk"} lise={level === "lise"}
                  bigKunduz={bigKunduz} latest={i === state.questions.length - 1} arrived={arrived.has(q.id) || fresh.includes(q.id)}
                  shareScroll={fresh[fresh.length - 1] === q.id} understood={understoodIds.has(q.id)}
                  onUnderstood={(at) => onUnderstood(q.id, at)} />
              </div>
            ))}
            {opened && showProgress && (
              <Progress level={level}
                side={small && smallCheer > 0 ? <div className="cheer-small" key={smallCheer}><Sprite name="kunduz-cheer-small" scale={0.5} /></div> : undefined} />
            )}
            {opened && !showProgress && small && smallCheer > 0 && (
              <div className="cheer-small solo" key={smallCheer}><Sprite name="kunduz-cheer-small" scale={0.5} /></div>
            )}
            <div ref={endRef} />
          </div>
          <Composer onAsk={() => setAskOpen(true)} toast={toast} />
        </main>
        <DesktopAside />
      </div>
      {askOpen && <AskSheet level={level} kunduz={bigKunduz} onClose={() => setAskOpen(false)} onSent={scrollToEnd} />}
      {labOpen && <LabPanel level={level} onClose={() => setLabOpen(false)} />}
      {celebrate && <Celebration from={celebrate} answer={celebrate.answer} onClose={() => setCelebrate(null)} />}
    </div>
  );
}

export function AppHeader({ title }: { title?: string }) {
  return (
    <header className="app-h">
      <svg viewBox="0 0 64 64" aria-hidden>
        <rect x="16" y="18" width="28" height="28" rx="7" className="ln" />
        <path d="M24 26h4M24 31h4M33 18v28" className="ln thin" />
        <path d="M56 22v20" className="ln faint" />
      </svg>
      <span className="app-h-t">{title ?? "Yeni Sohbet"}</span>
    </header>
  );
}

/**
 * Before the store has come (the states set, 9 Dec 2026): nothing for 250 ms (a quick load never flashes it), then the
 * open loader; when it has not come in 6 s (the server is down at open), the no-connection state. When the store comes
 * after the eyes loader showed (Ortaokul, Lise · YKS), their pupils come to the centres and blink, then the chat opens.
 */
function OpenWait({ loaded, kun, onOpen }: { loaded: boolean; kun: Kun; onOpen: () => void }) {
  const [phase, setPhase] = useState<"none" | "load" | "down" | "done">("none");
  const open = useRef(onOpen);
  open.current = onOpen;
  useEffect(() => {
    if (loaded) return;
    const a = window.setTimeout(() => setPhase("load"), 250);
    const b = window.setTimeout(() => setPhase("down"), 6000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [loaded]);
  useEffect(() => {
    if (!loaded) return;
    if (phase === "load" && kun === "mark" && !reducedMotion()) {
      setPhase("done");
      const t = window.setTimeout(() => open.current(), 700);
      return () => clearTimeout(t);
    }
    if (phase !== "done") open.current();
  }, [loaded]); // eslint-disable-line react-hooks/exhaustive-deps
  if (phase === "none") return null;
  if (phase === "down") return <OfflineError kun={kun} onRetry={() => location.reload()} />;
  return <OpenLoader kun={kun} done={phase === "done"} />;
}

const IDLE_SHEET = ["kunduz-idle"] as const;

/**
 * İlkokul's "Yeni Sohbet": KAI's greeting, Kunduz on the "Soru Çözüm" card's edge (his wave and idle load with it and
 * are released when the first question goes out), the card. He waves once on opening, idles, and waves again on the
 * cursor or a tap (welcomeKun.ts); he never loops (Ali, 8 Dec 2026).
 */
function Welcome({ kunduz, ilk, onAsk }: { kunduz: boolean; ilk: boolean; onAsk: () => void }) {
  const ready = useSheets(MOMENTS.welcome, kunduz);
  // A new one each time Kunduz comes on (a level or Lab switch): he waves on opening again.
  const kun = useMemo(() => (kunduz ? new WelcomeKun(reducedMotion()) : null), [kunduz]);
  return (
    <section className="welcome" onPointerMove={kun ? (e) => kun.move(e.currentTarget, e.nativeEvent) : undefined}
      onPointerLeave={kun ? () => kun.leave() : undefined} onPointerUp={kun ? (e) => kun.up(e.currentTarget, e.nativeEvent) : undefined}>
      <p className="greet">Merhaba! Bugün hangi soruyu birlikte çözelim?</p>
      {kun && <Ledge name="kunduz-wave" also={IDLE_SHEET} ready={ready} drive={kun.drive} />}
      <button type="button" className="card start" onClick={onAsk} onPointerDown={ilk ? ripple : undefined}
        onPointerEnter={kun ? (e) => kun.cardEnter(e.nativeEvent) : undefined}>
        {ilk && <span className="ripple" aria-hidden><svg><circle r="0" /></svg></span>}
        <svg className="start-ic" viewBox="0 0 46 46" aria-hidden>
          <rect x="6" y="11" width="34" height="26" rx="6" />
          <circle cx="23" cy="24" r="7" />
          <path d="M17 11l2.5-4h7l2.5 4" />
        </svg>
        <span className="start-t">Soru Çözüm</span>
        <span className="start-s">Sorunun fotoğrafını gönder, eğitmen adım adım çözsün.</span>
        <span className="start-go" aria-hidden>
          <svg viewBox="0 0 34 34"><circle cx="17" cy="17" r="16" /><path d="M13 17h8M18 13l4 4-4 4" /></svg>
        </span>
      </button>
    </section>
  );
}

/**
 * #085 Ripple on the "Soru Çözüm" card's press (round 2 C2, the module's ilk.1): a ring from the finger, clipped to
 * the card, drawn per animation frame from beats.ts rippleAt. None under reduced motion.
 */
function ripple(e: React.PointerEvent<HTMLElement>) {
  const c = e.currentTarget.querySelector<SVGCircleElement>(".ripple circle");
  if (!c || reducedMotion()) return;
  const r = e.currentTarget.getBoundingClientRect();
  c.setAttribute("cx", (e.clientX - r.left).toFixed(1));
  c.setAttribute("cy", (e.clientY - r.top).toFixed(1));
  cancelAnimationFrame(Number(c.dataset.raf ?? 0));
  const t0 = performance.now();
  const tick = (now: number) => {
    const p = rippleAt(Math.max(0, now - t0));
    c.setAttribute("r", p ? p.r.toFixed(1) : "0");
    c.style.opacity = p ? p.opacity.toFixed(3) : "0";
    c.style.strokeWidth = p ? `${p.stroke.toFixed(2)}px` : "";
    if (p) c.dataset.raf = String(requestAnimationFrame(tick));
  };
  tick(t0);
}

/**
 * The bar at the bottom. A toast shows inside it for its 2.6 s, in place of "Sorunun fotoğrafını gönder…", so it covers
 * no card (round 2 A2; above the bar, round 1 fix 8, it covered the bottom of the card there).
 */
export function Composer({ onAsk, toast }: { onAsk: () => void; toast: string | null }) {
  return (
    <div className="composer">
      <button type="button" className="cmp" onClick={onAsk}>
        {/* One light passes once over the field when the chat opens (the states set, 9 Dec 2026); still under reduced motion. */}
        <span className="cmp-sheen" aria-hidden><i /></span>
        <span className="cmp-slot" aria-live="polite">
          {toast ? <span className="cmp-t toast" key={toast}>{toast}</span> : <span className="cmp-t">Sorunun fotoğrafını gönder…</span>}
        </span>
        <span className="cmp-plus" aria-hidden>
          <svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12" /></svg>
        </span>
        <span className="cmp-cam" aria-hidden>
          <svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="3" /><circle cx="12" cy="13.5" r="3.5" /><path d="M8.5 7l1.5-2.5h4L15.5 7" /></svg>
        </span>
      </button>
    </div>
  );
}
