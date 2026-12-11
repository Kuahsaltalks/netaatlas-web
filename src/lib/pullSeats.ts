// HP16 "Pull the seats", just for fun: grab any seat of the Lok Sabha chart and pull it. Its party comes along as if
// tied by rubber bands (the nearest seats stretch most, far ones only wobble). Let go and every seat springs back to
// its exact place. Nothing is saved and no number changes.
//
//   Mouse: press on a seat and move. Phone: press and hold about 0.3 s, then pull; a normal swipe still scrolls the page.
//   A plain tap is left alone, so it still lights up the party.
//
// The seats are moved by writing x and y on the SVG elements inside one animation loop, never through React state:
// 240 seats × 60 frames a second would re-render the chart non-stop. The loop stops as soon as every seat is home.
// Positions are in chart units (the radius of the chart is 1).

const HOLD = 300; // ms a finger rests on a seat before the pull starts
const SWIPE = 10; // px: a finger that moves this far before HOLD is scrolling the page
const DRAG = 4; // px a pressed mouse moves before it counts as a pull
const BAND = 0.2; // how quickly the rubber bands get weaker with distance
const QUIET = 150; // ms after a pull in which the click that follows it is ignored
const REACH = 1.15; // a touch this many seat widths from a seat's middle still means that seat

const toChart = (svg: SVGSVGElement, x: number, y: number) => {
  const m = svg.getScreenCTM()?.inverse();
  return m ? { x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f } : null;
};

/**
 * The seat under the hand, or else the nearest one. On a phone a seat is about 6 px wide, and about half of all
 * touches land in a gap between two seats: without this every second tap or pull would do nothing.
 */
export function seatAt(svg: SVGSVGElement, e: { target: EventTarget | null; clientX: number; clientY: number }): SVGUseElement | null {
  const direct = e.target instanceof Element ? e.target.closest<SVGUseElement>('use') : null;
  if (direct) return direct;
  const p = toChart(svg, e.clientX, e.clientY);
  if (!p) return null;
  let best: SVGUseElement | null = null;
  let d = Infinity;
  for (const u of svg.querySelectorAll<SVGUseElement>('use')) {
    const size = Number(u.getAttribute('width'));
    const away = Math.hypot(Number(u.getAttribute('x')) + size / 2 - p.x, Number(u.getAttribute('y')) + size / 2 - p.y);
    if (away < size * REACH && away < d) {
      d = away;
      best = u;
    }
  }
  return best;
}

interface Seat {
  hx: number; // home
  hy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number; // how strongly it follows the grabbed seat, 0 to 1
}

interface Options {
  svg: SVGSVGElement;
  fig: HTMLElement;
  /** The dark label above the hand. It is placed here; its words come from onGrab. */
  label: HTMLElement;
  /** A pull starts: light up the party and write the label. React does it a moment later, and the label is measured again then. */
  onGrab: (party: string, seats: number) => void;
  /** The hand lets go. */
  onRelease: () => void;
}

export function pullSeats({ svg, fig, label, onGrab, onRelease }: Options) {
  const live = new Map<SVGUseElement, Seat>(); // only the seats that are away from home
  let drag: { el: SVGUseElement; seat: Seat; id: number; touch: boolean; ox: number; oy: number; tx: number; ty: number; k: number } | null = null;
  let press: { el: SVGUseElement; id: number; touch: boolean; x: number; y: number; lx: number; ly: number; timer: number } | null = null;
  let half = 0; // half the label's width
  let hand: [number, number] = [0, 0]; // where the hand is now
  let frame = 0;
  let last = 0;
  let quietUntil = 0;

  // 22 px above a mouse, 64 px above a finger, always inside the chart
  const placeLabel = (x: number, y: number) => {
    hand = [x, y];
    const r = fig.getBoundingClientRect();
    const top = y - r.top - (drag?.touch ? 64 : 22);
    label.style.left = `${Math.max(half, Math.min(r.width - half, x - r.left))}px`;
    label.style.top = `${Math.max(label.offsetHeight, Math.min(r.height, top))}px`;
  };

  // The new words are there: measure the label now, and move it if it would stick out of the chart. No forced redraw (HP16-C).
  const measure = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
    half = label.offsetWidth / 2 + 4;
    if (drag) placeLabel(...hand);
  });
  measure?.observe(label);

  const grab = (el: SVGUseElement, x: number, y: number, id: number, touch: boolean) => {
    const party = el.dataset.p ?? '';
    const mine = [...svg.querySelectorAll<SVGUseElement>('use')].filter((u) => u.dataset.p === party);
    live.forEach((s) => (s.w = 0)); // seats still bouncing from an earlier pull go home by themselves
    for (const u of mine) {
      if (live.has(u)) continue;
      const hx = Number(u.getAttribute('x'));
      const hy = Number(u.getAttribute('y'));
      live.set(u, { hx, hy, x: hx, y: hy, vx: 0, vy: 0, w: 0 });
    }
    const seat = live.get(el)!;
    for (const u of mine) {
      const s = live.get(u)!;
      s.w = u === el ? 1 : Math.exp(-Math.hypot(s.hx - seat.hx, s.hy - seat.hy) / BAND);
    }
    const p = toChart(svg, x, y) ?? { x: seat.x, y: seat.y };
    // The spring to the hand is softer for a big party, so a big party feels heavy.
    drag = { el, seat, id, touch, ox: seat.x - p.x, oy: seat.y - p.y, tx: seat.x, ty: seat.y, k: 700 / (1 + 0.5 * Math.log(mine.length)) };
    try {
      fig.setPointerCapture(id); // the pull goes on outside the chart
    } catch {
      /* the pointer is already gone */
    }
    el.style.setProperty('--d', '0ms');
    // Data attributes, not classes: React owns the class names of these elements.
    el.dataset.gr = '';
    fig.dataset.pull = '';
    fig.dataset.live = '';
    onGrab(party, mine.length);
    half = label.offsetWidth / 2 + 4;
    placeLabel(x, y);
    run();
  };

  const release = () => {
    if (!drag) return;
    delete drag.el.dataset.gr;
    delete fig.dataset.pull;
    drag = null;
    live.forEach((s) => (s.w = 0));
    quietUntil = performance.now() + QUIET;
    onRelease();
    run();
  };

  const step = (dt: number) => {
    const n = Math.max(1, Math.ceil(dt * 120)); // 120 small steps a second
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      live.forEach((s) => {
        let tx = s.hx;
        let ty = s.hy;
        let k = 220; // going home, with a small bounce
        let z = 0.42;
        if (drag && s === drag.seat) {
          tx = drag.tx;
          ty = drag.ty;
          k = drag.k;
          z = 1;
        } else if (drag && s.w > 0) {
          tx = s.hx + s.w * (drag.seat.x - drag.seat.hx);
          ty = s.hy + s.w * (drag.seat.y - drag.seat.hy);
          k = 120 + 380 * s.w;
          z = 0.55;
        }
        const c = 2 * z * Math.sqrt(k);
        s.vx += (k * (tx - s.x) - c * s.vx) * h;
        s.vy += (k * (ty - s.y) - c * s.vy) * h;
        s.x += s.vx * h;
        s.y += s.vy * h;
      });
    }
    live.forEach((s, el) => {
      const held = drag !== null && s.w > 0;
      if (!held && Math.abs(s.x - s.hx) + Math.abs(s.y - s.hy) < 0.0015 && Math.abs(s.vx) + Math.abs(s.vy) < 0.02) {
        s.x = s.hx;
        s.y = s.hy;
        live.delete(el);
      }
      const x = s.x.toFixed(4);
      const y = s.y.toFixed(4);
      if (el.getAttribute('x') !== x) el.setAttribute('x', x);
      if (el.getAttribute('y') !== y) el.setAttribute('y', y);
    });
  };

  const tick = (now: number) => {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    step(dt);
    if (live.size || drag) frame = requestAnimationFrame(tick);
    else {
      frame = 0;
      delete fig.dataset.live;
    }
  };
  const run = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const onDown = (e: PointerEvent) => {
    if (drag || press || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if ((e.target as Element).closest('button')) return; // the party symbols round the edge
    const el = seatAt(svg, e);
    if (!el) return;
    const touch = e.pointerType !== 'mouse';
    press = { el, id: e.pointerId, touch, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, timer: 0 };
    if (!touch) {
      e.preventDefault(); // no text selection while pulling
      return;
    }
    press.timer = window.setTimeout(() => {
      if (!press) return;
      const p = press;
      press = null;
      grab(p.el, p.lx, p.ly, p.id, true);
      if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(12); // a small buzz on Android
    }, HOLD);
  };
  const onMove = (e: PointerEvent) => {
    if (press && e.pointerId === press.id) {
      press.lx = e.clientX;
      press.ly = e.clientY;
      const moved = Math.hypot(e.clientX - press.x, e.clientY - press.y);
      if (press.touch && moved > SWIPE) {
        window.clearTimeout(press.timer); // a swipe: the page scrolls as always
        press = null;
      } else if (!press.touch && moved > DRAG) {
        const p = press;
        press = null;
        grab(p.el, p.x, p.y, p.id, false);
      }
    }
    if (drag && e.pointerId === drag.id) {
      const p = toChart(svg, e.clientX, e.clientY);
      if (p) {
        drag.tx = p.x + drag.ox;
        drag.ty = p.y + drag.oy;
      }
      placeLabel(e.clientX, e.clientY);
    }
  };
  const onUp = (e: PointerEvent) => {
    if (press && e.pointerId === press.id) {
      window.clearTimeout(press.timer);
      press = null;
    }
    if (drag && e.pointerId === drag.id) release();
  };
  const onTouchMove = (e: TouchEvent) => {
    if (drag && e.cancelable) e.preventDefault(); // the page stands still only while a pull is on
  };
  const onMenu = (e: Event) => {
    if (drag || press) e.preventDefault();
  };
  const onClick = (e: Event) => {
    if (!drag && performance.now() > quietUntil) return;
    e.stopPropagation(); // a pull never lights up or pins a party
    e.preventDefault();
  };

  fig.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  fig.addEventListener('touchmove', onTouchMove, { passive: false });
  fig.addEventListener('contextmenu', onMenu);
  fig.addEventListener('click', onClick, true);

  return {
    /** True while a seat is held or still bouncing home. */
    moving: () => drag !== null || live.size > 0,
    stop: () => {
      cancelAnimationFrame(frame);
      measure?.disconnect();
      if (press) window.clearTimeout(press.timer);
      live.forEach((s, el) => {
        el.setAttribute('x', s.hx.toFixed(4));
        el.setAttribute('y', s.hy.toFixed(4));
      });
      live.clear();
      fig.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      fig.removeEventListener('touchmove', onTouchMove);
      fig.removeEventListener('contextmenu', onMenu);
      fig.removeEventListener('click', onClick, true);
    },
  };
}
