// "Soru Sor": a photo from the phone's camera or gallery, or one of the sample questions. The pick lands in the dialog
// first and goes out on "Gönder" (round 2 C3); on İlkokul with Kunduz on, the approved style frame's beat plays there
// (askBeat.ts). © 2026 Ali Unal, https://github.com/alivnal
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Level } from "../../shared/types";
import { MOMENTS, Sprite, useSheets } from "../features/Sprite";
import { api, NETWORK_ERROR, photoToDataUrl } from "../lib/api";
import { reducedMotion } from "../lib/format";
import { levelLabel } from "../lib/levels";
import { samplesFor } from "../lib/samples";
import { AskBeat, PANEL_RAYS, PANEL_SCALE, PEEK_ABOVE, PEEK_SCALE } from "./askBeat";
import { OfflineError, SendFailed, SendingLoader, useKun } from "../states/States";
import { SamplePaper } from "./QuestionPaper";

type Pick = { kind: "sample"; id: string } | { kind: "photo"; src: string };

function PickPhoto({ pick }: { pick: Pick }) {
  if (pick.kind === "sample") return <SamplePaper id={pick.id} size="lg" />;
  return (
    <div className="photo lg">
      <img src={pick.src} alt="Sorunun fotoğrafı" />
    </div>
  );
}

export function AskSheet({ level, kunduz, onClose, onSent }: { level: Level; kunduz: boolean; onClose: () => void; onSent: () => void }) {
  const cam = useRef<HTMLInputElement>(null);
  const gal = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  // A send that takes longer than 300 ms shows the sending state (a quick one on the dev server never flashes it).
  const [slow, setSlow] = useState(false);
  // İlkokul's own Kunduz is on the dialog's edge already (round 2 C3): the states in it show nobody there; elsewhere Kunduz's eyes (Gözler) or nobody.
  const markOrNone = useKun(false);
  const stateKun = kunduz ? "none" : markOrNone;
  useEffect(() => {
    if (!busy) return setSlow(false);
    const t = window.setTimeout(() => setSlow(true), 300);
    return () => clearTimeout(t);
  }, [busy]);
  const [pick, setPick] = useState<Pick | null>(null);
  const [minH, setMinH] = useState<number | undefined>(undefined);
  const beat = useMemo(() => (kunduz && level === "ilk" ? new AskBeat(reducedMotion()) : null), [kunduz, level]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  // The style frame's sheets load when the dialog opens and are released when it closes (memory option A).
  useSheets(MOMENTS.ask, !!beat);

  // The beat, frame by frame; and right after each render, so a new step never shows for a frame without it.
  useEffect(() => {
    if (!beat) return;
    let raf = 0;
    const tick = (now: number) => {
      if (root.current) beat.apply(root.current, now);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [beat]);
  useLayoutEffect(() => {
    if (beat && root.current) beat.apply(root.current);
  });

  function choose(p: Pick) {
    // The dialog keeps its height, so its edge (and Kunduz on it) stays where it was; the new step starts at its top.
    if (sheet.current) {
      setMinH(sheet.current.getBoundingClientRect().height);
      sheet.current.scrollTop = 0;
    }
    setErr("");
    setPick(p);
    beat?.pick();
  }

  function back() {
    if (sheet.current) sheet.current.scrollTop = 0;
    setErr("");
    setPick(null);
    beat?.back();
  }

  async function send() {
    if (!pick) return;
    setBusy(true);
    setErr("");
    try {
      await (pick.kind === "sample" ? api.askSample(level, pick.id) : api.askPhoto(level, pick.src));
      onClose();
      onSent();
    } catch (e) {
      setErr((e as Error).message || "Gönderilemedi");
      setBusy(false);
    }
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      choose({ kind: "photo", src: await photoToDataUrl(f) });
    } catch {
      setErr("Fotoğraf açılamadı");
    }
  }

  return (
    <div ref={root} className={`sheet-bg${beat ? " beat" : ""}`} onClick={() => !busy && onClose()}>
      <div className={`ask${beat ? " has-kun" : ""}`} style={beat ? ({ "--above": `${PEEK_ABOVE}px` } as React.CSSProperties) : undefined}>
        {beat && (
          <>
            <div className="ask-panel" aria-hidden>
              <svg className="rays" viewBox="0 0 180 180"><path d={PANEL_RAYS} /></svg>
              <Sprite name="kunduz-panel" scale={PANEL_SCALE} drive={beat.panelDrive} />
              <svg className="over" viewBox="0 0 180 180" />
            </div>
            <div className="ask-kun" aria-hidden>
              <div className="ask-kun-in">
                <Sprite name="kunduz-peek" scale={PEEK_SCALE} drive={beat.peekDrive} still={pick ? undefined : 23} />
              </div>
            </div>
          </>
        )}
        <div ref={sheet} className="sheet" role="dialog" aria-modal="true" aria-label="Soru sor" onClick={(e) => e.stopPropagation()}
          style={minH ? { minHeight: minH } : undefined}>
          <div className="sheet-h">
            <b>Soru Sor</b>
            <button type="button" className="x" onClick={onClose} disabled={busy} aria-label="Kapat">
              <svg viewBox="0 0 16 16" aria-hidden><path d="M3 3l10 10M13 3L3 13" /></svg>
            </button>
          </div>
          {pick && err ? (
            // The POST failed (9 Dec 2026, the states set): no connection, or the server said no; the photo stays picked.
            err === NETWORK_ERROR ? (
              <OfflineError kun={stateKun} onRetry={send}>
                <button type="button" className="btn ghost" onClick={back}>Değiştir</button>
              </OfflineError>
            ) : (
              <SendFailed kun={stateKun} message={err} onRetry={send} onBack={back} />
            )
          ) : pick && slow ? (
            <SendingLoader kun={stateKun} />
          ) : pick ? (
            <>
              <p className="sheet-sub">Doğru soru mu? Gönder, eğitmen adım adım çözsün.</p>
              <div className={`ask-drop${beat ? "" : " on"}`}>
                <svg className="ask-line" aria-hidden><rect x="0" y="0" width="100%" height="100%" rx="16" /></svg>
                <div className="ask-slot">
                  <PickPhoto pick={pick} />
                  <svg className="ask-burst" aria-hidden />
                </div>
              </div>
              <p className="ask-arrived">
                <svg viewBox="0 0 16 16" aria-hidden><path d="M3 8.5l3.2 3.2L13 4.8" /></svg>
                Fotoğraf geldi
              </p>
              <div className="ask-row">
                <button type="button" className="btn primary" disabled={busy} onClick={send}>Gönder</button>
                <button type="button" className="btn ghost" disabled={busy} onClick={back}>Değiştir</button>
              </div>
              {busy && <p className="sheet-busy">Gönderiliyor…</p>}
            </>
          ) : (
            <>
              <p className="sheet-sub">Sorunun fotoğrafını çek ya da örnek bir soru gönder.</p>
              <div className="ask-row">
                <button type="button" className="btn primary" onClick={() => cam.current?.click()}>Fotoğraf çek</button>
                <button type="button" className="btn ghost" onClick={() => gal.current?.click()}>Galeriden seç</button>
              </div>
              <p className="sheet-l">Örnek sorular</p>
              <ul className="samples">
                {samplesFor(level).map((s) => (
                  <li key={s.id}>
                    <button type="button" className="sample" onClick={() => choose({ kind: "sample", id: s.id })}>
                      <SamplePaper id={s.id} size="xs" />
                      <span className="sample-t">
                        <b>{s.label}</b>
                        <span>{levelLabel(s.level)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
          <input ref={gal} type="file" accept="image/*" hidden onChange={onFile} />
          {err && !pick && <p className="err">{err}</p>}
        </div>
      </div>
      {beat && pick && (
        <div className="ask-fly" aria-hidden>
          <PickPhoto pick={pick} />
        </div>
      )}
    </div>
  );
}
