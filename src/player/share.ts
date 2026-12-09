// Round 2 C1, Lise · YKS: the module's #161 view transition by hand (not document.startViewTransition: the browser on
// Ali's phone is not known). A copy of the question photo flies from its chat slot into the solution card's video frame,
// in a layer over the chat and clipped to it, while the chat scrolls to the card on the same curve; a skeleton of the
// card fades and the card's content comes in (beats.ts shareAt). The photo itself stays in the student's message.
// © 2026 Ali Unal, https://github.com/alivnal
import { type Box, mix, mixBox, motionClock, SHARE_FADE_MS, SHARE_MS, shareAt, tickClock } from "../features/beats";
import { reducedMotion } from "../lib/format";

export type ShareParts = {
  /** The solution card and its video frame, where the photo lands. */
  card: HTMLElement;
  frame: HTMLElement;
  /** What comes in over the last 40 %: the card's content under the frame, and the time in its header. */
  fades: HTMLElement[];
  /** The question photo in the student's message. */
  photo: HTMLElement | null;
  /** This arrival scrolls the chat to the card (the last solution that came in). */
  scroll: boolean;
  onDone: () => void;
};

const rel = (r: DOMRect, o: DOMRect): Box => ({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height });

/** The skeleton of what the card will show (#069, the lab's skeleton look): a block where each part will be. */
function skeleton(card: HTMLElement, frame: HTMLElement) {
  const sk = document.createElement("div");
  sk.className = "vt-skel";
  sk.setAttribute("aria-hidden", "true");
  const c = card.getBoundingClientRect();
  const bl = card.clientLeft, bt = card.clientTop;
  const add = (el: Element | null, radius: number) => {
    if (!el) return;
    const b = rel(el.getBoundingClientRect(), c);
    if (!b.w || !b.h) return;
    const i = document.createElement("i");
    Object.assign(i.style, { left: `${b.x - bl}px`, top: `${b.y - bt}px`, width: `${b.w}px`, height: `${b.h}px`, borderRadius: `${radius}px` });
    sk.appendChild(i);
  };
  add(frame, 12);
  add(card.querySelector(".tl-rail"), 3);
  add(card.querySelector(".si"), 10);
  card.querySelectorAll(".tags span").forEach((t) => add(t, 12));
  add(card.querySelector(".got"), 18);
  const shine = document.createElement("span");
  shine.className = "shine";
  sk.appendChild(shine);
  card.appendChild(sk);
  return sk;
}

/**
 * Starts the transition; returns its stop. The card is set to its first frame at once (call it before the browser
 * paints); the motion's clock (beats.ts tickClock) waits out the Player's mount stall, so no part of it is skipped.
 */
export function runShare({ card, frame, fades, photo, scroll, onDone }: ShareParts): () => void {
  const chat = card.closest<HTMLElement>(".chat");
  const phone = chat?.parentElement;
  const reset = () => {
    [...fades, frame].forEach((el) => (el.style.opacity = ""));
  };

  // Where the chat scrolls to: the card's lead line at the top, as round 1 fix 8 scrolls it.
  let target = chat ? chat.scrollTop : 0;
  if (chat && scroll) {
    const lead = (card.previousElementSibling as HTMLElement | null) ?? card;
    const pad = parseFloat(getComputedStyle(chat).scrollPaddingTop) || 0;
    const want = chat.scrollTop + lead.getBoundingClientRect().top - chat.getBoundingClientRect().top - pad;
    target = Math.min(chat.scrollHeight - chat.clientHeight, Math.max(0, want));
  }

  if (!chat || !phone || !photo || reducedMotion()) {
    if (chat && scroll) chat.scrollTop = target;
    onDone();
    return () => {};
  }

  // The layer over the chat, in the phone's padding box; the copy flies inside it.
  const layer = document.createElement("div");
  layer.className = "vt-layer";
  layer.setAttribute("aria-hidden", "true");
  const pr = phone.getBoundingClientRect(), cr = chat.getBoundingClientRect();
  Object.assign(layer.style, { left: `${cr.left - pr.left - phone.clientLeft}px`, top: `${cr.top - pr.top - phone.clientTop}px`, width: `${cr.width}px`, height: `${cr.height}px` });
  const fly = photo.cloneNode(true) as HTMLElement;
  fly.className = "photo vt-fly";
  fly.removeAttribute("role");
  fly.removeAttribute("aria-label");
  layer.appendChild(fly);
  phone.appendChild(layer);
  const sk = skeleton(card, frame);

  const s0 = chat.scrollTop;
  const from = rel(photo.getBoundingClientRect(), cr);
  // The reader takes over: the chat stops being scrolled and the copy aims at the frame where it is now.
  let driving = scroll;
  const take = () => {
    if (!driving) return;
    driving = false;
    target = chat.scrollTop;
  };
  const opts = { passive: true } as const;
  chat.addEventListener("wheel", take, opts);
  chat.addEventListener("touchstart", take, opts);
  chat.addEventListener("pointerdown", take, opts);

  let raf = 0;
  let clock = motionClock();
  const paint = (ms: number) => {
    const k = shareAt(ms);
    if (driving) chat.scrollTop = mix(s0, target, k.e);
    const c = chat.getBoundingClientRect();
    const f = rel(frame.getBoundingClientRect(), c);
    // The frame where it will be once the chat has scrolled to the card (the module's path: a straight mix).
    const to = { ...f, y: f.y + (driving ? chat.scrollTop - target : 0) };
    const b = mixBox(from, to, k.e);
    Object.assign(fly.style, { transform: `translate(${b.x.toFixed(2)}px, ${b.y.toFixed(2)}px)`, width: `${b.w.toFixed(2)}px`, height: `${b.h.toFixed(2)}px`, opacity: k.fly.toFixed(3) });
    fly.style.setProperty("--vt-r", `${k.radius.toFixed(2)}px`);
    fly.dataset.ms = String(Math.round(ms)); // the motion time, for the QA scripts
    sk.style.opacity = k.skel.toFixed(3);
    fades.forEach((el) => (el.style.opacity = k.body.toFixed(3)));
    frame.style.opacity = String(k.frame);
    return ms >= SHARE_MS + SHARE_FADE_MS;
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    chat.removeEventListener("wheel", take);
    chat.removeEventListener("touchstart", take);
    chat.removeEventListener("pointerdown", take);
    layer.remove();
    sk.remove();
    reset();
  };
  const tick = (now: number) => {
    clock = tickClock(clock, now);
    if (paint(clock.t)) {
      stop();
      onDone();
    } else raf = requestAnimationFrame(tick);
  };
  paint(0);
  raf = requestAnimationFrame(tick);
  return stop;
}
