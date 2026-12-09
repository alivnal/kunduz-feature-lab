// One moment comment in the solution card's list, with the thread under the tutor's answer (round 2 C6 a, from
// Kunspector's review: reply and "Çözüldü"). The student says "Anladım", which closes the moment, or "Hâlâ anlamadım"
// with a short line; the tutor answers that line. A closed moment folds to its own line; a tap shows the thread again.
// © 2026 Ali Unal, https://github.com/alivnal
import { useRef, useState } from "react";
import { type MomentComment, studentCanReply, waitsForTutor } from "../../shared/types";
import { api } from "../lib/api";
import { clock } from "../lib/format";

export function CommentRow({ c, role, active, onShow, waitSlot, replying, onReplying }: {
  c: MomentComment;
  role: "student" | "tutor";
  active: boolean;
  onShow: () => void;
  /** Before the first answer: the tutor's "Bu ana cevap yaz" (or its box), the student's "Eğitmen bu ana bakacak." */
  waitSlot: React.ReactNode;
  /** This row's line is being written ("Hâlâ anlamadım" or the tutor's next answer). */
  replying: boolean;
  onReplying: (on: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  // The row folds under the finger: a quick second tap on "Anladım" would land on the folded line and open it again.
  const doneAt = useRef(0);
  const done = c.resolvedAt != null;
  const open = !done || active;

  async function resolve() {
    if (busy) return;
    // From the tap on: the store's update can fold the row before this request's own reply comes back.
    doneAt.current = performance.now();
    setBusy(true);
    setErr("");
    try {
      await api.resolve(c.id);
      doneAt.current = performance.now();
      onReplying(false);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  let actions: React.ReactNode = null;
  if (c.answer && !done) {
    if (role === "student") {
      actions = (
        <>
          {waitsForTutor(c) && <p className="rep-wait">Eğitmen bu ana tekrar bakacak.</p>}
          {replying ? (
            <ReplyBox placeholder="Neyi hâlâ anlamadın?" max={500} send="Gönder" onCancel={() => onReplying(false)}
              onSend={async (text) => { await api.reply(c.id, "student", text); onReplying(false); }} />
          ) : (
            <div className="com-act">
              {studentCanReply(c) && <button type="button" className="btn ghost sm" disabled={busy} onClick={() => onReplying(true)}>Hâlâ anlamadım</button>}
              <button type="button" className="btn primary sm" disabled={busy} onClick={resolve}>Anladım</button>
            </div>
          )}
        </>
      );
    } else if (waitsForTutor(c)) {
      actions = replying ? (
        <ReplyBox placeholder="Bu ana cevabın" max={1000} send="Cevapla" onCancel={() => onReplying(false)}
          onSend={async (text) => { await api.reply(c.id, "tutor", text); onReplying(false); }} />
      ) : (
        <button type="button" className="btn ghost sm" onClick={() => onReplying(true)}>Cevap yaz</button>
      );
    }
  }

  return (
    <li className={`com${active ? " on" : ""}${done ? " done" : ""}`}>
      <button type="button" className="com-q" onClick={() => { if (performance.now() - doneAt.current > 500) onShow(); }} aria-expanded={done ? open : undefined}>
        <span className="pill">{clock(c.t)}</span>
        <b>{c.text || "Çizim"}</b>
        {c.annotation && <span className="com-pen">çizim</span>}
        {done && <span className="com-ok">✓ {role === "student" ? "Anladım" : "Anladı"}</span>}
      </button>
      {open && c.answer && (
        <div className="rep">
          <span className="who">Eğitmen · {clock(c.t)}</span>
          {c.answer.text && <p>{c.answer.text}</p>}
          {c.answer.annotation && <span className="com-pen">çizim</span>}
        </div>
      )}
      {open && c.replies.map((r) => (
        <div key={r.id} className={`rep${r.by === "student" ? " stu" : ""}`}>
          <span className="who">{r.by === "tutor" ? "Eğitmen" : role === "student" ? "Sen" : "Öğrenci"}</span>
          <p>{r.text}</p>
        </div>
      ))}
      {!c.answer && waitSlot}
      {actions}
      {err && <p className="err">{err}</p>}
    </li>
  );
}

function ReplyBox({ placeholder, max, send, onCancel, onSend }: {
  placeholder: string; max: number; send: string; onCancel: () => void; onSend: (text: string) => Promise<void>;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setErr("");
    try {
      await onSend(text);
    } catch (x) {
      setErr((x as Error).message);
      setBusy(false);
    }
  }
  return (
    <form className="answer" onSubmit={submit}>
      <textarea className="input" rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} maxLength={max} autoFocus
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} />
      {err && <p className="err">{err}</p>}
      <div className="compose-f">
        <button type="button" className="link" onClick={onCancel}>Vazgeç</button>
        <button type="submit" className="btn primary sm" disabled={busy || !text.trim()}>{send}</button>
      </div>
    </form>
  );
}
