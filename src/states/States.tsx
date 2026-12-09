// The Kunduz app's states (9 Dec 2026): loaders, errors, empty screens, in the campaign line world. One left edge (the
// 30 Gün frames: numeral, headline, line, pills on one x); the drawing first, then the title (22/600), one line
// (16/400 muted), the action (a pill). Drawings are thin Kunduz-blue lines that draw themselves once; Kunduz (the line
// beaver) holds a card's edge or waits inside the circle, and never loops. Under reduced motion everything is still.
// The idea comes from Kunspector's "Hata sayfaları" and "Küçük detaylar" slides; nothing of its code or look is used.
// Ali OK'd the look on the style frame (open loader, no connection, empty week), 9 Dec 2026: "Bakış OK, devam".
// © 2026 Ali Unal, https://github.com/alivnal
import { Component, type ReactNode } from "react";
import { KunduzEyes } from "../brand/KunduzMark";
import { Ledge, SHEETS, Sprite, useSheets } from "../features/Sprite";
import { NETWORK_ERROR } from "../lib/api";
import { useStateLook } from "../lib/settings";
import { SamplePaper } from "../student/QuestionPaper";

/**
 * Who is in a state: the line beaver (İlkokul), Kunduz's eyes from the logo inside the drawing (Ortaokul and Lise · YKS,
 * the "Gözler" version, Ali 9 Dec 2026), or nobody (the "Sade" version, and inside Soru Sor where İlkokul has its own Kunduz).
 */
export type Kun = "beaver" | "mark" | "none";

/** The beaver where he is (İlkokul with Kunduz on), else Kunduz's eyes or nobody, from the Durumlar page's Gözler / Sade. */
export function useKun(beaver: boolean): Kun {
  const look = useStateLook();
  return beaver ? "beaver" : look === "logo" ? "mark" : "none";
}

const PEEK = ["kunduz-peek"] as const;
const WAIT = ["kunduz-wait"] as const;
const WATCH = ["kunduz-watch"] as const;

/** A take driven to page frame `to` (24 fps) and held there: it plays once and waits (Kunduz never loops). */
export const upTo = (to: number) => (now: number, t0: number) => Math.min(to, ((now - t0) / 1000) * 24);

/** The common frame of a state: drawing, title, one line, actions; all on one left edge. */
export function StateBlock({ art, title, line, children, kind, busy }: {
  art: ReactNode; title: string; line: ReactNode; children?: ReactNode; kind: string; busy?: boolean;
}) {
  return (
    <section className={`stx stx-${kind}`} aria-live="polite" aria-busy={busy || undefined}>
      <div className="stx-art">{art}</div>
      <h2 className="stx-t">{title}</h2>
      <p className="stx-l">{line}</p>
      {children && <div className="stx-act">{children}</div>}
    </section>
  );
}

/**
 * Kunduz on the drawing card's top edge (the module's grammar): the beaver rises once his sheet has loaded and plays
 * his take up to a frame. Without him (Ortaokul, Lise · YKS) Kunduz's eyes are inside the drawing itself (KunduzEyes).
 */
function KunEdge({ kun, name, to }: { kun: Kun; name: "kunduz-peek" | "kunduz-wait" | "kunduz-watch"; to: number }) {
  const beaver = kun === "beaver";
  const ready = useSheets(name === "kunduz-peek" ? PEEK : name === "kunduz-wait" ? WAIT : WATCH, beaver);
  return beaver ? <Ledge name={name} align="right" scale={0.34} ready={ready} drive={upTo(to)} /> : null;
}



/** The tutor, as the status card draws him; dashed while he cannot be reached. */
function TutorMark({ absent }: { absent?: boolean }) {
  return (
    <svg className={`tmark${absent ? " absent" : ""}`} viewBox="0 0 44 44" aria-hidden>
      <circle cx="22" cy="22" r="20" />
      <circle cx="22" cy="17.5" r="5.6" />
      <path d="M12.4 33.6c2-4.6 5.6-6.8 9.6-6.8s7.6 2.2 9.6 6.8" />
    </svg>
  );
}

/** A solution's 16:9 frame in line; `gap` leaves the top edge open (the video did not come). */
function FrameLine({ gap, children }: { gap?: boolean; children?: ReactNode }) {
  return (
    <svg className="fl" viewBox="0 0 288 162" aria-hidden>
      {gap ? (
        <>
          <path className="draw" pathLength={1} d="M152 1H275a12 12 0 0 1 12 12v136a12 12 0 0 1-12 12H13a12 12 0 0 1-12-12V13A12 12 0 0 1 13 1h117" />
          <path className="fl-x" d="M135 -5l5 12M144 -5l5 12" />
        </>
      ) : (
        <rect className="draw" pathLength={1} x="1" y="1" width="286" height="160" rx="12" />
      )}
      {children}
    </svg>
  );
}

// ---------- loaders ----------

/**
 * First open: the campaign's end-card circle draws itself, Kunduz rises inside it and waits (the wait take up to its
 * look at the status, page frame 80), one dot runs on the circle until the app is ready.
 */
export function OpenLoader(props: { kun?: Kun; done?: boolean }) {
  return props.kun === "mark" ? <EyesLoader done={props.done} /> : <RingLoader {...props} />;
}

/**
 * First open on Ortaokul and Lise · YKS: Kunspector's page loader in Kunduz's eyes (loader A): alone in the middle of
 * the page the glasses draw themselves, then the pupils run round the lens rims until the app is ready; `done`: they
 * come to the centres and blink.
 */
function EyesLoader({ done }: { done?: boolean }) {
  return (
    <div className="mark-load" role="status" aria-label="Kunduz açılıyor" aria-busy={!done}>
      <KunduzEyes width={120} look="spin" done={done} />
    </div>
  );
}

function RingLoader({ kun = "beaver" }: { kun?: Kun }) {
  const ready = useSheets(WAIT, kun === "beaver");
  const S = SHEETS["kunduz-wait"];
  const k = 0.4;
  return (
    <StateBlock kind="open" busy title="Kunduz açılıyor" line="Soruların ve çözümlerin geliyor."
      art={
        <div className="ring" role="progressbar" aria-label="Yükleniyor">
          <svg className="ring-svg" viewBox="0 0 176 176" aria-hidden>
            <circle className="ring-line" cx="88" cy="88" r="80" pathLength={1} />
            <g className="ring-dots">
              <circle cx="146" cy="19" r="5" className="d1" />
              <circle cx="175" cy="111" r="3.5" className="d2" />
              <circle cx="6" cy="126" r="4" className="d3" />
            </g>
            <g className="ring-run"><circle cx="88" cy="8" r="5" /></g>
          </svg>
          {kun === "beaver" && ready && (
            <div className="ring-kun">
              <div className="ring-kun-in" style={{ width: S.w * k, height: S.h * k }}>
                <Sprite name="kunduz-wait" scale={k} drive={upTo(80)} still={30} />
              </div>
            </div>
          )}
        </div>
      }
    />
  );
}

/** A question going out: the line from the photo to the tutor draws itself, a dot runs along it until the POST answers. */
export function SendingLoader({ kun = "beaver" }: { kun?: Kun }) {
  return (
    <StateBlock kind="sending" busy title="Sorun gidiyor" line="Fotoğraf eğitmene ulaşınca haber vereceğiz."
      art={
        <>
          <KunEdge kun={kun} name="kunduz-wait" to={80} />
          <div className="card link-card" role="progressbar" aria-label="Gönderiliyor">
            <SamplePaper id="carpma" size="xs" />
            <svg className="link-line" viewBox="0 0 120 40" aria-hidden>
              <path className="draw" pathLength={1} d="M2 20h116" />
              {kun === "mark"
                ? <g className="link-run eyes"><KunduzEyes x={-15} y={13.7} width={30} look="right" /></g>
                : <g className="link-run"><circle cx="2" cy="20" r="4.5" /></g>}
            </svg>
            <TutorMark />
          </div>
        </>
      }
    />
  );
}

/**
 * The solution opening: its frame draws itself, one light passes over the skeleton, the step markers fill one after
 * another until the player is ready; Kunduz on İlkokul looks down at the frame (the watch take up to page frame 12).
 */
export function SolutionLoader({ kun = "beaver" }: { kun?: Kun }) {
  return (
    <StateBlock kind="solution" busy title="Çözüm açılıyor" line="Eğitmenin adım adım çözümü yükleniyor."
      art={
        <>
          <KunEdge kun={kun} name="kunduz-watch" to={12} />
          <div className="card fl-card" role="progressbar" aria-label="Çözüm yükleniyor">
            <div className="fl-box">
              <div className={`fl-skel${kun === "mark" ? " with-eyes" : ""}`} aria-hidden>
                {kun === "mark" && <span className="fl-eyes"><KunduzEyes width={64} look="spin" /></span>}
                <i /><i /><i /><span className="shine-once" />
              </div>
              <FrameLine />
            </div>
            <div className="fl-steps" aria-hidden><span /><span /><span /></div>
          </div>
        </>
      }
    />
  );
}

// ---------- errors ----------

/**
 * No connection (a POST that cannot reach the server, `NETWORK_ERROR`): the question photo and the tutor, the line
 * between them cut in two; Kunduz on the card's edge, wide-eyed at the cut (the peek take up to page frame 28).
 */
export function OfflineError({ kun = "beaver", onRetry, children }: { kun?: Kun; onRetry?: () => void; children?: ReactNode }) {
  return (
    <StateBlock kind="offline" title="Bağlantı yok" line={NETWORK_ERROR}
      art={
        <>
          <KunEdge kun={kun} name="kunduz-peek" to={28} />
          <div className="card cut-card">
            <SamplePaper id="carpma" size="xs" />
            <svg className="cut" viewBox="0 0 120 40" aria-hidden>
              <path className="cut-a" pathLength={1} d={kun === "mark" ? "M2 20h32l4-6" : "M2 20h40l4-6"} />
              <path className="cut-b" pathLength={1} d={kun === "mark" ? "M118 20H86l-4 6" : "M118 20H78l-4 6"} />
              {kun === "mark" ? <KunduzEyes x={42} y={12.4} width={36} look="scan" /> : <path className="cut-x" d="M55 13l4 14M63 13l4 14" />}
            </svg>
            <TutorMark absent />
          </div>
        </>
      }>
      <button type="button" className="btn primary" onClick={onRetry}>Tekrar dene</button>
      {children}
    </StateBlock>
  );
}

/** The question could not be sent (the server answered with an error): the line goes out and turns back to the photo. */
export function SendFailed({ kun = "beaver", message, onRetry, onBack }: { kun?: Kun; message?: string; onRetry?: () => void; onBack?: () => void }) {
  return (
    <StateBlock kind="sendfail" title="Sorun gönderilemedi" line={message || "Sorun kaydedilemedi. Fotoğraf sende duruyor; biraz sonra tekrar gönder."}
      art={
        <>
          <KunEdge kun={kun} name="kunduz-peek" to={28} />
          <div className="card link-card">
            <SamplePaper id="carpma" size="xs" />
            <svg className="link-line ret" viewBox="0 0 120 40" aria-hidden>
              <path className="draw" pathLength={1} d="M2 16h64c14 0 18 8 18 12s-4 10-14 10H14" />
              <path className="draw tip" pathLength={1} d="M20 32l-6 6 6 6" />
              {kun === "mark" && <KunduzEyes x={34} y={21} width={30} look="backLeft" />}
            </svg>
            <TutorMark absent />
          </div>
        </>
      }>
      <button type="button" className="btn primary" onClick={onRetry}>Tekrar gönder</button>
      {onBack && <button type="button" className="btn ghost" onClick={onBack}>Değiştir</button>}
    </StateBlock>
  );
}

/** The solution would not open (a solved question whose solution this app cannot play): the frame with its top edge open. */
export function SolutionFailed({ kun = "beaver", onRetry }: { kun?: Kun; onRetry?: () => void }) {
  return (
    <StateBlock kind="solfail" title="Çözüm açılmadı" line="Eğitmenin çözümü bu telefonda açılamadı. Tekrar dene; olmazsa eğitmen yeniden gönderir."
      art={
        <>
          <KunEdge kun={kun} name="kunduz-peek" to={28} />
          <div className="card fl-card">
            <div className="fl-box">
              <FrameLine gap>
                {kun === "mark" ? <KunduzEyes x={109} y={58} width={70} look="up" /> : <path className="fl-play" d="M130 60v42l34-21z" />}
              </FrameLine>
            </div>
          </div>
        </>
      }>
      <button type="button" className="btn primary" onClick={onRetry}>Tekrar dene</button>
    </StateBlock>
  );
}

/** 404 (`#/` and a route the app does not have): 30 Gün's blue numeral over a line browser whose page is not there. */
export function NotFound({ kun = "beaver" }: { kun?: Kun }) {
  return (
    <StateBlock kind="404" title="Bu sayfa yok" line="Aradığın sayfa taşınmış ya da hiç olmamış olabilir."
      art={
        <>
          <p className="big-num">404</p>
          <KunEdge kun={kun} name="kunduz-peek" to={28} />
          <div className="card win-card">
            <svg className="win" viewBox="0 0 288 150" aria-hidden>
              <rect className="draw" pathLength={1} x="1" y="1" width="286" height="148" rx="12" />
              <path className="draw" pathLength={1} d="M1 28h286" />
              <circle cx="16" cy="14.5" r="3.5" /><circle cx="28" cy="14.5" r="3.5" /><circle cx="40" cy="14.5" r="3.5" />
              <rect className="win-url" x="58" y="8" width="170" height="13" rx="6.5" />
              <rect className="win-page" x="18" y="44" width="252" height="90" rx="8" />
              {kun === "mark" && <KunduzEyes x={104} y={73} width={80} look="scan" />}
            </svg>
          </div>
        </>
      }>
      <a className="btn primary" href="#/">Ana sayfaya dön</a>
    </StateBlock>
  );
}

/** The app stopped on an error (the error boundary): the line phone with a crack across its screen. No Kunduz. */
export function AppError({ onReload = () => location.reload() }: { onReload?: () => void }) {
  return (
    <StateBlock kind="crash" title="Bir şey ters gitti" line="Uygulama beklenmedik bir hatayla durdu. Sayfayı yenilemek çoğu zaman yeter."
      art={
        <svg className="crash-ph" viewBox="0 0 120 200" aria-hidden>
          <rect className="draw" pathLength={1} x="2" y="2" width="116" height="196" rx="18" />
          <rect className="notch" x="46" y="11" width="28" height="6" rx="3" />
          <rect className="bar" x="16" y="34" width="88" height="40" rx="6" />
          <rect className="bar" x="16" y="128" width="64" height="8" rx="4" />
          <rect className="bar" x="16" y="144" width="44" height="8" rx="4" />
          <path className="crack" pathLength={1} d="M2 104l20-9 14 15 18-13 16 11 17-14 16 10 17-6" />
        </svg>
      }>
      <button type="button" className="btn primary" onClick={onReload}>Yenile</button>
    </StateBlock>
  );
}

/** Catches a render error anywhere below it and shows AppError in place of a white page. */
export class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(e: unknown) {
    console.error(e);
  }
  render() {
    return this.state.failed ? <div className="crash-page"><AppError /></div> : this.props.children;
  }
}

// ---------- empty screens ----------

/** No question yet (the tutor's list): the camera's corner marks around a paper that is not there yet. */
export function NoQuestion({ who = "tutor", kun = "none" }: { who?: "tutor" | "student"; kun?: Kun }) {
  return (
    <StateBlock kind="noq" title="Henüz soru yok"
      line={who === "tutor" ? "Öğrenci bir sorunun fotoğrafını gönderince burada belirir." : "Takıldığın sorunun fotoğrafını çek; eğitmen adım adım çözsün."}
      art={
        <div className="vf-wrap">
        <svg className="vf" viewBox="0 0 200 132" aria-hidden>
          <path className="draw" pathLength={1} d="M2 26V12A10 10 0 0 1 12 2h16" />
          <path className="draw" pathLength={1} d="M172 2h16a10 10 0 0 1 10 10v14" />
          <path className="draw" pathLength={1} d="M198 106v14a10 10 0 0 1-10 10h-16" />
          <path className="draw" pathLength={1} d="M28 130H12A10 10 0 0 1 2 120v-14" />
          {kun !== "mark" && (
            <>
              <rect className="vf-paper" x="44" y="26" width="112" height="80" rx="6" />
              <path className="vf-ln" d="M60 50h56M60 64h80M60 78h40" />
            </>
          )}
        </svg>
        {/* Gözler: the eyes in the camera's frame, looking up for the photo. */}
        {kun === "mark" && <span className="vf-mark"><KunduzEyes width={96} look="up" /></span>}
        </div>
      }
    />
  );
}

const DAYS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

/**
 * Nothing understood this week: the counter's week as seven dashed slots (30 Gün's dashed bar for what is not there
 * yet), today's slot in Kunduz blue. The slots rise once, one after another.
 */
export function EmptyWeek({ now = Date.now(), onAsk, kun = "none" }: { now?: number; onAsk?: () => void; kun?: Kun }) {
  const today = (new Date(now).getDay() + 6) % 7;
  return (
    <StateBlock kind="week" title="Bu hafta henüz anladığın soru yok" line={<>Bir soru sor, çözümü izle, “Şimdi anladım” de: burada sayılır.</>}
      art={
        <>
        <div className="card wk">
          <div className="wk-num"><b>0</b><span>/ 5</span></div>
          <ol className="wk-days">
            {DAYS.map((d, i) => (
              <li key={d} className={i === today ? "today" : ""} style={{ "--i": i } as React.CSSProperties}>
                <svg viewBox="0 0 28 72" preserveAspectRatio="none" aria-hidden><rect x="1" y="1" width="26" height="70" rx="7" /></svg>
                {kun === "mark" && i === today && <span className="wk-eyes"><KunduzEyes width={30} look="front" /></span>}
                <span>{d}</span>
              </li>
            ))}
          </ol>
        </div>
        </>
      }>
      <button type="button" className="btn ghost" onClick={onAsk}>Soru sor</button>
    </StateBlock>
  );
}

/** No comment on a solution yet (Lise · YKS): the timeline with a dashed pin over a second and one tap ring under it. */
export function NoComment({ kun = "none" }: { kun?: Kun }) {
  return (
    <StateBlock kind="nocom" title="Henüz yorum yok" line="Anlamadığın saniyede kareye dokun: video durur, üstüne çizip sorabilirsin."
      art={
        <>
        <div className="card nc-card">
          <svg className="nc" viewBox="0 0 288 64" aria-hidden>
            <rect className="nc-rail" x="0" y="44" width="288" height="6" rx="3" />
            <rect className="nc-fill" x="0" y="44" width="150" height="6" rx="3" />
            <circle className="nc-step" cx="40" cy="16" r="9" />
            <circle className="nc-step" cx="128" cy="16" r="9" />
            <circle className="nc-step" cx="226" cy="16" r="9" />
            {kun === "mark" ? (
              <>
                <path className="nc-pin big" d="M182 42l-12.5-15.4a16 16 0 1 1 25 0z" />
                <KunduzEyes x={170} y={11.5} width={24} look="down" />
              </>
            ) : <path className="nc-pin" d="M182 36l-7.8-9.6a10 10 0 1 1 15.6 0z" />}
            <circle className="nc-ring" cx="182" cy="47" r="10" />
            <circle className="nc-head" cx="150" cy="47" r="7" />
          </svg>
        </div>
        </>
      }
    />
  );
}

// ---------- small interactions ----------

/** The sent tick beside a question's time: it draws itself when the question has just gone out, and stands still after. */
export function SentTick({ fresh }: { fresh: boolean }) {
  return (
    <svg className={`tick${fresh ? " fresh" : ""}`} viewBox="0 0 16 16" aria-label="Gönderildi" role="img">
      <path pathLength={1} d="M3 8.5l3.2 3.2L13 4.8" />
    </svg>
  );
}
