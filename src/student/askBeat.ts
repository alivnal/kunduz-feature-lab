// Round 2 C3, İlkokul's Soru Sor with Kunduz on: the approved style frame's beat (module beats/ilk-2-photo.js) in the
// lab's dialog. Kunduz rises from behind the dialog's top edge and holds it; when a photo or a sample is picked, the
// photo is tossed in from below and lands in the drop box (#123, #011), burst lines round it (#003), his eyes go wide and
// the manga panel pops with "!" and sparkles, then he turns to the photo and leans in. Every value comes from the beat's
// own clock (beats.ts askAt, tickClock), so a stall while the dialog or the photo mounts skips no part of it. Under
// reduced motion it holds still states: Kunduz on the edge before the photo, the style frame's key moment after it.
// © 2026 Ali Unal, https://github.com/alivnal
import { ASK, askAt, type AskCycle, burstAt, f24, motionClock, PEEK, PEEK_HANDS, panelPop, tickClock } from "../features/beats";
import { SHEETS, sheetFrame, sheetLoaded } from "../features/Sprite";

/** Kunduz at half his frames' pixel size (the largest a sheet is drawn), the panel at the lab's close-up size. */
export const PEEK_SCALE = 0.5;
export const PANEL_SCALE = 0.4;
/** How much of him shows above the dialog's edge, px. */
export const PEEK_ABOVE = (SHEETS["kunduz-peek"].edgeY ?? 0) * PEEK_SCALE;

/** The module's ink for the panel's frame and marks (engine.js INK). */
const INK = "#1d1d1f";

/** The panel's focus lines behind the head (module engine.js): 26 wedges from (83, 76), in the panel's 180 units. */
export const PANEL_RAYS = Array.from({ length: 26 }, (_, i) => {
  const a = (i / 26) * Math.PI * 2, w = 0.045, R = 160, cx = 83, cy = 76;
  const p = (b: number) => `${(cx + R * Math.cos(b)).toFixed(1)} ${(cy + R * Math.sin(b)).toFixed(1)}`;
  return `M${cx} ${cy} L${p(a - w)} L${p(a + w)}Z`;
}).join("");

/** The panel's frame with its cut corner (module engine.js FRAME). */
const PANEL_FRAME = `<path d="M1.5 1.5 H178.5 V147.2 L161.1 178.5 H1.5 Z" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;

const spark = (x: number, y: number, s: number, rot: number) =>
  `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0 -1 Q.14 -.14 1 0 Q.14 .14 0 1 Q-.14 .14 -1 0 Q-.14 -.14 0 -1Z" fill="#fff" stroke="${INK}" stroke-width="${(1.5 / s).toFixed(3)}" stroke-linejoin="round"/>`;

/** The panel's "!" and three sparkles on its frame `n`, popping and wobbling on twos (module ilk-2-photo.js overlay). */
export function panelOverlay(n: number): string {
  const d = Math.floor(n / 2), pop = panelPop(n);
  if (pop <= 0) return PANEL_FRAME;
  const wob = d % 2 ? 1 : -1;
  let s = `<g transform="translate(${156 + wob} 66) rotate(${6 + wob * 4}) scale(${pop})"><text x="0" y="0" text-anchor="middle" font-family="Inter, sans-serif" font-weight="850" font-size="54" fill="${INK}" stroke="#fff" stroke-width="5" paint-order="stroke" style="font-variation-settings:'wght' 850">!</text></g>`;
  s += ([[24, 30, 11, 0], [26, 128, 7, 14], [150, 100, 6, -10]] as const)
    .map(([x, y, sz, a], i) => spark(x, y, +(sz * pop * ((d + i) % 2 ? 0.86 : 1.08)).toFixed(2), a + (d % 2) * 8)).join("");
  return s + PANEL_FRAME;
}

type State = ReturnType<typeof askAt>;

export class AskBeat {
  private clock = motionClock();
  private last = -1;
  private ready = false;
  /** The pass on screen, and the one before it while he sinks back. */
  private cycles: AskCycle[] = [{ rise: ASK.start, pick: null, out: null }];

  constructor(readonly still: boolean) {}

  private get cur() { return this.cycles[this.cycles.length - 1]; }

  /** The beat's time at the page time `now` of an animation frame: its clock ticks once per frame. */
  private tick(now: number) {
    if (now !== this.last) {
      this.last = now;
      this.clock = tickClock(this.clock, now);
      // He does not rise as an empty canvas: the rise waits for the peek sheet (it loads when the dialog opens).
      if (!this.ready) {
        if (sheetLoaded("kunduz-peek")) this.ready = true;
        else if (this.clock.t > this.cur.rise) this.cur.rise = this.clock.t;
      }
    }
    return this.clock.t;
  }

  /** A photo or a sample was picked: it is tossed in now. */
  pick() {
    this.cur.pick = this.clock.t;
  }

  /** The student went back to pick another: he sinks behind the edge (module OUT) and rises again for the next one. */
  back() {
    const c = this.cur;
    if (c.pick == null) return;
    c.out = this.clock.t;
    this.cycles = [c, { rise: c.out + ASK.sink, pick: null, out: null }];
  }

  state(t: number): State {
    if (this.still) {
      const picked = this.cur.pick != null;
      return {
        kun: { y: 0, sx: 1, sy: 1, shown: true, frame: picked ? SHEETS["kunduz-peek"].still : PEEK.wait },
        land: picked ? 0 : null,
        photo: picked ? { x: 0, y: 0, r: -4, sx: 1, sy: 1, flying: false } : null,
        burstMs: -1,
        panel: picked ? { n: 4, scale: 1, opacity: 1, frame: SHEETS["kunduz-panel"].still, pop: 1 } : null,
        solid: picked ? 1 : 0,
        arrived: { opacity: picked ? 1 : 0, y: 0 },
      };
    }
    const [prev, cur] = this.cycles.length > 1 ? this.cycles : [null, this.cycles[0]];
    if (prev && t < cur.rise) return { ...askAt(t, prev), photo: null, panel: null, burstMs: -1, solid: 0, arrived: { opacity: 0, y: 0 } };
    return askAt(t, cur);
  }

  /** The peek take's frame and the panel's, for the two sprites (Sprite's drive). */
  peekDrive = (now: number) => this.state(this.tick(now)).kun.frame;
  panelDrive = (now: number) => this.state(this.tick(now)).panel?.frame ?? 5;

  /**
   * Puts the state on the dialog's parts (found under `root`, the backdrop). `now` is an animation frame's time; without
   * it the state at the clock's current time is put back (after React renders the dialog's new step).
   */
  apply(root: HTMLElement, now?: number) {
    const t = now == null ? this.clock.t : this.tick(now);
    const s = this.state(t);
    const q = <T extends Element>(sel: string) => root.querySelector<T>(sel);

    const kun = q<HTMLElement>(".ask-kun-in");
    if (kun) {
      // For the QA scripts: the take's page frame, the 60 fps sheet's frame and the beat's time since the photo landed (as C1's data-ms).
      const sf = sheetFrame(SHEETS["kunduz-peek"], s.kun.frame);
      kun.dataset.f = String(+s.kun.frame.toFixed(2));
      kun.dataset.sf = String(sf);
      kun.dataset.ms = s.land == null ? "" : String(Math.round(t - s.land));
      const off = PEEK_HANDS[sf] ?? [0, 0], k = PEEK_SCALE;
      kun.style.visibility = s.kun.shown ? "visible" : "hidden";
      kun.style.transform = `translate(${(-off[0] * k).toFixed(2)}px, ${((s.kun.y - off[1]) * k).toFixed(2)}px) scale(${s.kun.sx.toFixed(4)}, ${s.kun.sy.toFixed(4)})`;
    }

    const slot = q<HTMLElement>(".ask-slot"), fly = q<HTMLElement>(".ask-fly"), photo = slot?.querySelector<HTMLElement>(".photo");
    const p = s.photo;
    const tf = (x: number, y: number) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${p!.r.toFixed(2)}deg) scale(${p!.sx.toFixed(4)}, ${p!.sy.toFixed(4)})`;
    if (fly) {
      if (p?.flying && slot) {
        const r = slot.getBoundingClientRect();
        Object.assign(fly.style, { visibility: "visible", width: `${r.width}px`, height: `${r.height}px`, transform: tf(r.left + p.x, r.top + p.y) });
      } else fly.style.visibility = "hidden";
    }
    if (photo) {
      photo.style.visibility = p && !p.flying ? "visible" : "hidden";
      if (p && !p.flying) photo.style.transform = tf(p.x, p.y);
    }

    const burst = q<SVGSVGElement>(".ask-burst");
    const bk = s.burstMs < 0 ? "" : String(f24(s.burstMs));
    if (burst && slot && burst.dataset.k !== bk) {
      burst.dataset.k = bk;
      burst.innerHTML = s.burstMs < 0 ? "" : burstAt(s.burstMs, slot.clientWidth, slot.clientHeight)
        .map((l) => `<path d="M${l.x0.toFixed(1)} ${l.y0.toFixed(1)} l${l.dx.toFixed(1)} ${l.dy.toFixed(1)}" opacity="${l.opacity}"/>`).join("");
    }

    const panel = q<HTMLElement>(".ask-panel"), over = panel?.querySelector<SVGSVGElement>(".over");
    if (panel) {
      const P = s.panel;
      panel.style.visibility = P ? "visible" : "hidden";
      if (P) {
        panel.style.transform = `scale(${P.scale.toFixed(3)})`;
        panel.style.opacity = String(P.opacity);
        if (over && over.dataset.n !== String(P.n)) {
          over.dataset.n = String(P.n);
          over.innerHTML = panelOverlay(P.n);
        }
      }
    }

    const rect = q<SVGRectElement>(".ask-drop .ask-line rect");
    if (rect) {
      rect.style.strokeDasharray = `7 ${(6 * (1 - s.solid)).toFixed(2)}`;
      rect.style.stroke = s.solid > 0.5 ? "var(--blue)" : "";
      rect.style.fill = s.solid > 0.5 ? "#eaf3ff" : "";
    }
    const arrived = q<HTMLElement>(".ask-arrived");
    if (arrived) {
      arrived.style.opacity = s.arrived.opacity.toFixed(3);
      arrived.style.transform = `translateY(${s.arrived.y.toFixed(2)}px)`;
    }
    return s;
  }
}
