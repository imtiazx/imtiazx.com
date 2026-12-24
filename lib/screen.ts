// Only one film moves at a time, anywhere on the page.
//
// A film somebody started with sound wins over everything, and keeps playing
// when it scrolls out of view. Otherwise the silent film that shows the most
// of itself plays, and the rest wait their turn.

interface Seat {
  video: HTMLVideoElement;
  /** How much of it is on screen, from 0 to 1. */
  shown: number;
  /** Started by the visitor, with sound. */
  loud: boolean;
  /** Never starts by itself, but still makes room for others. */
  shy: boolean;
}

const seats = new Set<Seat>();

function settle() {
  const loud = [...seats].find((s) => s.loud && !s.video.paused && !s.video.ended);
  let best: Seat | null = null;
  for (const s of seats) if (!s.loud && !s.shy && s.shown > 0.35 && (!best || s.shown > best.shown + 0.02)) best = s;
  for (const s of seats) {
    if (s === loud || (s === best && !loud)) continue;
    if (!s.video.paused) s.video.pause();
  }
  if (!loud && best?.video.paused) void best.video.play().catch(() => {});
}

// A film with sound gets the same goodbye as the music: silent before the tab goes.
if (typeof window !== "undefined")
  addEventListener("pagehide", () => seats.forEach((s) => s.video.pause()));

const calm = () =>
  Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) ||
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Gives a video a seat. Returns how to make it loud, and how to leave. */
export function sit(video: HTMLVideoElement, loud = false) {
  const seat: Seat = { video, shown: 0, loud, shy: calm() };
  seats.add(seat);
  const io = new IntersectionObserver(
    ([e]) => {
      seat.shown = e.intersectionRatio;
      settle();
    },
    { threshold: [0, 0.2, 0.36, 0.5, 0.65, 0.8, 0.95] },
  );
  io.observe(video);
  // The visitor pressed play on one that already had sound: the others stop.
  const play = () => {
    if (!seat.loud) return;
    for (const s of seats) if (s !== seat && !s.video.paused) s.video.pause();
  };
  // Turning the site music on stops a loud film, never the other way round by surprise.
  const music = () => seat.loud && video.pause();
  video.addEventListener("play", play);
  addEventListener("music", music);
  return {
    loud() {
      seat.loud = true;
      play();
    },
    leave() {
      io.disconnect();
      video.removeEventListener("play", play);
      removeEventListener("music", music);
      seats.delete(seat);
    },
  };
}
