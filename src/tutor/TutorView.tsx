// The tutor's side (the PC): questions come in live, the tutor starts one, sends a code-drawn solution, and answers the
// student's moment comments on the same second, with a drawing if needed. © 2026 Ali Unal, https://github.com/alivnal
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { SOLUTIONS, solutionById } from "../../shared/solutions";
import { type Question, waitsForTutor } from "../../shared/types";
import { api, useLab } from "../lib/api";
import { hhmm } from "../lib/format";
import { levelLabel } from "../lib/levels";
import { sampleById } from "../lib/samples";
import { SolutionCard } from "../player/SolutionCard";
import { Credit } from "../student/Lab";
import { QuestionPhoto } from "../student/QuestionPaper";
import { NoQuestion, useKun } from "../states/States";
import { autoOpen, type Seen } from "./autoOpen";

/** Wide screens show the list and the open question side by side; phones show one at a time. */
function useWide() {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia("(min-width: 900px)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => matchMedia("(min-width: 900px)").matches,
  );
}

const STATUS: Record<Question["status"], string> = { waiting: "Bekliyor", solving: "Çözülüyor", solved: "Çözüldü" };

export function TutorView() {
  const { state, online, loaded } = useLab();
  const noqKun = useKun(false);
  const [sel, setSel] = useState<string | null>(null);
  // The tutor is writing an answer to a moment comment or drawing on the frame (SolutionCard): nothing opens by itself.
  const [busy, setBusy] = useState(false);
  const seen = useRef<Seen | null>(null);
  const wide = useWide();
  const questions = useMemo(() => [...state.questions].reverse(), [state.questions]);
  const open = (id: string) => {
    const q = state.questions.find((x) => x.id === id);
    setSel(id);
    if (q?.status === "waiting") api.claim(id).catch(() => {});
  };

  // Wide screens open a question by itself and claim it, so the phone shows "Eğitmen sorunu çözüyor"; when the open one
  // is solved, the newest waiting one follows (autoOpen.ts has the rule). Phones start on the list; a tap opens and claims.
  useEffect(() => {
    if (!wide || !loaded) return;
    const r = autoOpen(state.questions, sel, seen.current, busy);
    seen.current = r.seen;
    if (r.open === sel) return;
    if (r.open) open(r.open);
    else setSel(null);
  }, [state.questions, sel, wide, loaded, busy]);

  const q = state.questions.find((x) => x.id === sel) ?? null;

  return (
    <div className="tutor">
      <header className="tutor-h">
        <div>
          <p className="eyebrow">Kunduz feature lab</p>
          <h1>Eğitmen görünümü</h1>
        </div>
        <span className={`conn${online ? " on" : ""}`}>{online ? "Canlı" : "Bağlantı yok"}</span>
        <a className="link" href="#/">Öğrenci ekranı</a>
      </header>
      <div className={`tutor-b${q ? " has-sel" : ""}`}>
        <nav className="qlist" aria-label="Sorular">
          {loaded && questions.length === 0 && <NoQuestion who="tutor" kun={noqKun} />}
          <ul>
            {questions.map((x) => {
              const open_ = state.comments.filter((c) => c.questionId === x.id && waitsForTutor(c)).length;
              return (
                <li key={x.id}>
                  <button type="button" className={`qitem${x.id === sel ? " on" : ""}`} onClick={() => open(x.id)}>
                    <QuestionPhoto q={x} />
                    <span className="qitem-t">
                      <b>{sampleById(x.sampleId)?.label ?? "Fotoğraflı soru"}</b>
                      <span>{levelLabel(x.level)} · {hhmm(x.createdAt)}</span>
                    </span>
                    <span className={`badge ${x.status}`}>{STATUS[x.status]}</span>
                    {open_ > 0 && <span className="badge com" title="Cevap bekleyen yorum">{open_} yorum</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        <section className="qdetail">
          {q ? <Detail key={q.id} q={q} wide={wide} onBack={() => setSel(null)} onBusy={setBusy} /> : loaded && <p className="empty">Bir soru seç.</p>}
        </section>
      </div>
      <Credit />
    </div>
  );
}

function Detail({ q, wide, onBack, onBusy }: { q: Question; wide: boolean; onBack: () => void; onBusy: (busy: boolean) => void }) {
  const { state } = useLab();
  const suggested = sampleById(q.sampleId)?.solutionId ?? SOLUTIONS.find((s) => s.level === q.level)?.id ?? SOLUTIONS[0].id;
  const [pick, setPick] = useState(suggested);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const solution = solutionById(q.solutionId);
  const comments = state.comments.filter((c) => c.questionId === q.id);

  async function send() {
    setBusy(true);
    setErr("");
    try {
      await api.solve(q.id, pick);
    } catch (e) {
      setErr((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <div className="detail">
      <button type="button" className="link back" onClick={onBack}>← Sorular</button>
      <div className="detail-top">
        <QuestionPhoto q={q} size="lg" />
        <div className="detail-meta">
          <b>{sampleById(q.sampleId)?.label ?? "Fotoğraflı soru"}</b>
          <span>{levelLabel(q.level)} · {hhmm(q.createdAt)} · <span className={`badge ${q.status}`}>{STATUS[q.status]}</span></span>
        </div>
      </div>

      {q.status !== "solved" || !solution ? (
        <div className="pick">
          <p className="sheet-l">Çözümü seç</p>
          <ul className="sols">
            {SOLUTIONS.map((s) => (
              <li key={s.id}>
                <label className={`sol-opt${pick === s.id ? " on" : ""}`}>
                  <input type="radio" name={`sol-${q.id}`} value={s.id} checked={pick === s.id} onChange={() => setPick(s.id)} />
                  <b>{s.title}</b>
                  <span>{levelLabel(s.level)} · {s.steps.length} adım · 0:30</span>
                </label>
              </li>
            ))}
          </ul>
          {err && <p className="err">{err}</p>}
          <button type="button" className="btn primary" disabled={busy} onClick={send}>Çözümü gönder</button>
        </div>
      ) : (
        <>
          <p className="tutor-note">
            {comments.length === 0
              ? "Öğrenci bir saniyeye yorum yazınca burada, o anın karesiyle belirir."
              : `${comments.filter(waitsForTutor).length} yorum cevap bekliyor. Yoruma dokununca o saniyeye gider ve çizimi gösterir.`}
          </p>
          <SolutionCard questionId={q.id} solution={solution} comments={comments} role="tutor" stepJump momentComment={false} onBusy={onBusy}
            answerUnderFrame={wide} />
        </>
      )}
    </div>
  );
}
