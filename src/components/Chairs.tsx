// The chairs chart (P3): one chair per seat, parties side by side, biggest first.
// Same drawing as the home page Lok Sabha chart; rows and chair size follow the number of seats.
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { PartySymbol } from './PartyBadge';
import { partyColour } from '../data/party';
import { seatAt } from '../lib/pullSeats';

export interface Chair {
  party: string;
  title: string;
}
interface Props {
  chairs: Chair[];
  /** Parties, biggest first. */
  tally: { code: string; n: number }[];
  /** Parties with their own chip; every other party belongs to the group "__o". */
  top: string[];
  focus: string | null;
  canHover: boolean;
  onHover: (group: string | null) => void;
  onToggle: (group: string) => void;
  name: (code: string) => string;
  label: string;
  on: boolean;
  centre: React.ReactNode;
}

export const Chairs: React.FC<Props> = ({ chairs, tally, top, focus, canHover, onHover, onToggle, name, label, on, centre }) => {
  const figRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [badges, setBadges] = useState<{ c: string; n: number; x: number; y: number; s: number }[]>([]);
  const [ticks, setTicks] = useState<{ c: string; p: [number, number, number, number] }[]>([]);
  const group = (c: string) => (top.includes(c) ? c : '__o');

  const { seats, blocks, size } = useMemo(() => {
    const N = chairs.length;
    const rows = Math.max(3, Math.round(Math.sqrt(N) * 0.52));
    const R0 = 0.46;
    const rs = [...Array(rows)].map((_, i) => R0 + ((1 - R0) * i) / (rows - 1));
    const sum = rs.reduce((a, b) => a + b, 0);
    const cnt = rs.map((r) => Math.round((N * r) / sum));
    cnt[rows - 1] += N - cnt.reduce((a, b) => a + b, 0);
    const size = Math.min((1 - R0) / (rows - 1), (Math.PI * R0) / Math.max(1, cnt[0] - 1)) * 0.94;
    const pts: { a: number; r: number }[] = [];
    rs.forEach((r, i) => {
      for (let j = 0; j < cnt[i]; j++) pts.push({ a: cnt[i] > 1 ? Math.PI * (1 - j / (cnt[i] - 1)) : Math.PI / 2, r });
    });
    pts.sort((p, q) => q.a - p.a || p.r - q.r);
    const blocks: { c: string; n: number; a: number }[] = [];
    let k = 0;
    tally.forEach((p) => {
      blocks.push({ c: p.code, n: p.n, a: pts.slice(k, k + p.n).reduce((x, q) => x + q.a, 0) / p.n });
      k += p.n;
    });
    const step = Math.min(4, 1200 / Math.max(1, N));
    const seats = pts.map((p, i) => ({
      x: p.r * Math.cos(p.a) - size / 2,
      y: -p.r * Math.sin(p.a) - size / 2,
      d: Math.round(i * step),
      ...chairs[i],
    }));
    return { seats, blocks, size };
  }, [chairs, tally]);

  // Party symbols round the outside, biggest first; one that would overlap or stick out is left out.
  const place = useCallback(() => {
    const fig = figRef.current;
    const m = svgRef.current?.getScreenCTM();
    if (!fig || !m) return;
    const fr = fig.getBoundingClientRect();
    if (!fr.width) return;
    const bs = fr.width < 460 ? 26 : 30;
    const RB = 1.03 + (bs / 2 + 8) / m.a;
    const used: number[] = [];
    const nb: typeof badges = [];
    const nt: typeof ticks = [];
    blocks
      .filter((b) => b.n >= Math.max(2, Math.round(chairs.length * 0.015)))
      .forEach((b) => {
        const cx = Math.cos(b.a);
        const cy = -Math.sin(b.a);
        const px = m.a * RB * cx + m.e - fr.left;
        const py = m.d * RB * cy + m.f - fr.top;
        if (px - bs / 2 < -6 || px + bs / 2 > fr.width + 6 || used.some((a) => Math.abs(a - b.a) * RB * m.a < bs + 6)) return;
        used.push(b.a);
        const r2 = RB - bs / 2 / m.a;
        nt.push({ c: b.c, p: [1.025 * cx, 1.025 * cy, r2 * cx, r2 * cy] });
        nb.push({ c: b.c, n: b.n, x: px, y: py, s: bs });
      });
    setBadges(nb);
    setTicks(nt);
  }, [blocks, chairs.length]);
  useLayoutEffect(place, [place]);
  useEffect(() => {
    let t = 0;
    const f = () => {
      window.clearTimeout(t);
      t = window.setTimeout(place, 150);
    };
    window.addEventListener('resize', f);
    return () => {
      window.removeEventListener('resize', f);
      window.clearTimeout(t);
    };
  }, [place]);

  const hit = (c: string) => focus !== null && group(c) === focus;
  // A tap on a seat, or in the small gap next to it, lights up its party. The symbols round the edge have their own click.
  const tap = (e: React.MouseEvent) => {
    const el = svgRef.current && !(e.target as Element).closest('button') ? seatAt(svgRef.current, e) : null;
    if (el?.dataset.p) onToggle(group(el.dataset.p));
  };
  return (
    <div className={`fig ${focus ? 'f' : ''} ${on ? 'in' : ''}`} ref={figRef} onClick={tap} onMouseLeave={() => canHover && onHover(null)}>
      <svg ref={svgRef} viewBox="-1.04 -1.04 2.08 1.1" role="img" aria-label={label}>
        <defs>
          <symbol id="chair" viewBox="-10 -10 20 20">
            <g fill="currentColor" fillOpacity=".36">
              <rect x="-7.6" y="-9.4" width="15.2" height="13.4" rx="3.2" />
              <rect x="-8.8" y="3" width="17.6" height="2.8" rx="1.3" />
              <rect x="-7.6" y="5.2" width="2.2" height="4.4" rx="1" />
              <rect x="5.4" y="5.2" width="2.2" height="4.4" rx="1" />
            </g>
            <circle cy="-4.4" r="3.2" />
            <path d="M-5.4 4.4v-1.5c0-2.9 2.4-4.6 5.4-4.6s5.4 1.7 5.4 4.6v1.5z" />
          </symbol>
        </defs>
        {seats.map((s, k) => {
          const c = partyColour(s.party);
          return (
            <use
              key={k}
              data-p={s.party}
              href="#chair"
              x={s.x.toFixed(4)}
              y={s.y.toFixed(4)}
              width={size}
              height={size}
              className={hit(s.party) ? 'hit' : undefined}
              style={{ color: c, fill: c, ['--d' as string]: `${s.d}ms` }}
            >
              <title>{s.title}</title>
            </use>
          );
        })}
        <g className="ticks">
          {ticks.map((t) => (
            <line key={t.c} className={`tk ${hit(t.c) ? 'hit' : ''}`} x1={t.p[0]} y1={t.p[1]} x2={t.p[2]} y2={t.p[3]} stroke={partyColour(t.c)} />
          ))}
        </g>
      </svg>
      {badges.map((b, i) => (
        <button
          key={b.c}
          type="button"
          className={`pb ${hit(b.c) ? 'hit' : ''}`}
          style={{ left: b.x, top: b.y, ['--c' as string]: partyColour(b.c), ['--d' as string]: `${900 + i * 70}ms` }}
          aria-label={`${name(b.c)} ${b.n}`}
          onMouseEnter={() => canHover && onHover(group(b.c))}
          onClick={() => onToggle(group(b.c))}
        >
          <PartySymbol code={b.c} size={b.s} />
        </button>
      ))}
      <div className="hc">{centre}</div>
    </div>
  );
};
