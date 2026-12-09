// The welcome Kunduz on İlkokul's "Yeni Sohbet" (Ali, 8 Dec 2026: "zoltar gibi interactive olmalı"; the plan read back
// and approved, "Doğru"). He waves once when the welcome opens, then idles (beats.ts welcomeFrame: holds, a breath or a
// blink at random gaps). The triggers wave once more and are ignored while he waves:
// - a mouse: the cursor onto him or onto the "Soru Çözüm" card, and a click on him;
// - a finger (or a pen): a tap on him (a tap on the card only opens Soru Sor).
// "On him" is his own drawn pixels above the card's edge (frame 0's ink, with a cell of margin), not his frame's box.
// Every time is on the welcome's motion clock (tickClock, round 2 C1), so a stall while it mounts skips no frame.
// Under reduced motion the Sprite holds its still frame and nothing reacts.
// © 2026 Ali Unal, https://github.com/alivnal
import { type MotionClock, motionClock, tickClock, welcomeFrame, welcomeStart, welcomeWave, type WelcomeState } from "../features/beats";
import { type Mask, maskHit, SHEETS, sheetMask, type SheetName } from "../features/Sprite";

export class WelcomeKun {
  private clock: MotionClock = motionClock();
  private last = -1;
  private w: WelcomeState | null = null;
  private mask: Mask | null = null;
  private over = false;
  /** A trigger since the last frame: the wave starts on the next frame's time, so its first frame shows. */
  private pend = false;
  /** Waves started so far (the one on opening included). */
  waves = 0;

  constructor(readonly still: boolean, readonly seed = Math.floor(Math.random() * 2 ** 31)) {}

  /** The welcome's time at the page time `now` of an animation frame: its clock ticks once per frame. */
  private tick(now: number) {
    if (now !== this.last) {
      this.last = now;
      this.clock = tickClock(this.clock, now);
    }
    return this.clock.t;
  }

  /** The take and its page frame for the Sprite (its `drive`): the wave starts on his first frame. */
  drive = (now: number): { sheet: SheetName; frame: number } => {
    const t = this.tick(now);
    if (!this.w) {
      this.w = welcomeStart(t, this.seed);
      this.waves = 1;
    }
    if (this.pend) {
      this.pend = false;
      const next = welcomeWave(this.w, t);
      if (next !== this.w) {
        this.w = next;
        this.waves++;
      }
    }
    const r = welcomeFrame(this.w, t);
    return { sheet: r.take === "wave" ? "kunduz-wave" : "kunduz-idle", frame: r.frame };
  };

  /** A trigger: one more wave from the next frame, unless one is playing then (welcomeWave). */
  wave() {
    if (!this.still && this.w) this.pend = true;
  }

  /** Whether the point (client px) is on him: inside the part above the card's edge, on his ink. */
  onHim(root: HTMLElement, x: number, y: number): boolean {
    const ledge = root.querySelector<HTMLElement>(".ledge");
    const cv = ledge?.querySelector("canvas");
    if (!ledge || !cv) return false;
    const lr = ledge.getBoundingClientRect();
    if (x < lr.left || x > lr.right || y < lr.top || y > lr.bottom) return false;
    this.mask ??= sheetMask("kunduz-wave", 0);
    if (!this.mask) return false;
    const cr = cv.getBoundingClientRect(), S = SHEETS["kunduz-wave"];
    return maskHit(this.mask, ((x - cr.left) / cr.width) * S.w, ((y - cr.top) / cr.height) * S.h);
  }

  /** The welcome section's pointermove: a mouse coming onto him waves. */
  move(root: HTMLElement, e: PointerEvent) {
    if (e.pointerType !== "mouse") return;
    const on = this.onHim(root, e.clientX, e.clientY);
    if (on && !this.over) this.wave();
    this.over = on;
  }

  leave() {
    this.over = false;
  }

  /** The welcome section's pointerup: a click or a tap on him waves (not one on the card, which opens Soru Sor). */
  up(root: HTMLElement, e: PointerEvent) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as Element | null)?.closest?.(".start")) return;
    if (this.onHim(root, e.clientX, e.clientY)) this.wave();
  }

  /** The "Soru Çözüm" card's pointerenter: a mouse onto the card waves. */
  cardEnter(e: PointerEvent) {
    if (e.pointerType === "mouse") this.wave();
  }
}
