// Parts shared by the MP list (/sansad) and the MLA list (/vidhayak): the view kept in the address,
// the "who are they" boxes, the three dropdowns, the chips, and cards that open in place.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { IconCheck, IconChevronDown, IconSearch, IconX } from '@tabler/icons-react';
import { PartySymbol } from './PartyBadge';
import { partyColour, partyFullName, partyShort } from '../data/party';
import { stateName } from '../data/stateNamesHi';
import { PAGE_LANG } from '../lib/lang';
import { hasHindi, matchesText } from '../lib/match';
import { initials, num } from '../lib/seats';

const hi = PAGE_LANG === 'hi';
export const PAGE_SIZE = 20;

/** "/vidhayak" + { state: "bihar", party: "BJP" } -> "/vidhayak/bihar?party=BJP": every state has its own page. */
function addressOf(page: string, view: URLSearchParams): string {
  const rest = new URLSearchParams(view);
  rest.delete('state');
  const st = view.get('state');
  return `${page}${st ? `/${st}` : ''}${String(rest) ? `?${rest}` : ''}`;
}

/**
 * The view (filters, sort, search) lives in the address, so a filtered list can be sent to someone.
 * Unknown values are dropped; until the data is there (ready) no value is trusted.
 * page ("/sansad", "/vidhayak"): a list with one page per state, so the state is part of the path.
 */
export function useListView(allowed: Record<string, (v: string) => boolean>, ready: boolean, page = '') {
  const [params, setParams] = useSearchParams();
  const { state: path = '' } = useParams();
  const navigate = useNavigate();
  const ok = useRef(allowed);
  ok.current = allowed;
  const raw = (k: string, from: URLSearchParams) => (page && k === 'state' && path) || from.get(k) || '';
  const now = useRef({ raw, params });
  now.current = { raw, params };
  const get = (k: string) => {
    const v = raw(k, params);
    return ready && v && ok.current[k]?.(v) ? v : '';
  };
  const set = useCallback(
    (changes: Record<string, string>) => {
      const build = (old: URLSearchParams) => {
        const next = new URLSearchParams();
        for (const k of Object.keys(ok.current)) {
          const v = k in changes ? changes[k] : now.current.raw(k, old);
          if (v && ok.current[k](v)) next.set(k, v);
        }
        return next;
      };
      // keep: the reader stays at the same place on the page (see ScrollToTop in App.tsx)
      if (page) navigate(addressOf(page, build(now.current.params)), { replace: true, state: { keep: true } });
      else setParams(build, { replace: true, preventScrollReset: true });
    },
    [setParams, navigate, page]
  );
  // Links sent earlier had the state behind a question mark: /vidhayak?state=bihar
  const earlier = Boolean(page && ready && params.get('state'));
  useEffect(() => {
    if (earlier) set({});
  }, [earlier, set]);
  const key = Object.keys(allowed)
    .map((k) => get(k))
    .join('|');
  const view = new URLSearchParams();
  for (const k of Object.keys(allowed)) if (get(k)) view.set(k, get(k));
  // "Show 20 more" starts again when the view changes.
  const [more, setMore] = useState({ key, n: PAGE_SIZE });
  const shown = more.key === key ? more.n : PAGE_SIZE;
  return { get, set, key, shown, showMore: () => setMore({ key, n: shown + PAGE_SIZE }), address: addressOf(page, view) };
}

/** Finds by name, seat or state in English or Hindi; a party code ("sp") finds that party. */
export function findPerson(q: string, r: { name: string; seat: string; state: string; party: string; searchEn?: string; stateEn?: string }): boolean {
  const code = q.trim().toLowerCase();
  if (r.party.toLowerCase() === code || partyShort(r.party, PAGE_LANG).toLowerCase() === code) return true;
  return matchesText(q, [r.name, r.seat, r.state, hasHindi(q) ? stateName(r.stateEn || r.state, 'hi') : ''], r.searchEn);
}

/** Search box in the dark band: writes to the address a moment after typing stops. */
export const BandSearch: React.FC<{ value: string; label: string; onChange: (v: string) => void }> = ({ value, label, onChange }) => {
  const [text, setText] = useState(value);
  const timer = useRef(0);
  useEffect(() => setText(value), [value]);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <label className="sfb">
      <IconSearch size={22} aria-hidden="true" />
      <input
        type="search"
        value={text}
        placeholder={label}
        aria-label={label}
        autoComplete="off"
        onChange={(e) => {
          const v = e.target.value;
          setText(v);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => onChange(v.trim()), 180);
        }}
      />
    </label>
  );
};

const PersonIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="7" r="4.2" />
    <path d="M3.5 21.5c0-4.9 3.8-8.3 8.5-8.3s8.5 3.4 8.5 8.3z" />
  </svg>
);

/** One box: a number, its share, and 10 people filled up to the share. Tapping it filters the list. */
export const Tile: React.FC<{
  icon: React.ElementType;
  label: string;
  colour: string;
  n: number;
  of: number;
  on: boolean;
  onClick: () => void;
  note?: string;
  /** Shown in place of the number when a count would mislead. */
  noCount?: string;
}> = ({ icon: Ic, label, colour, n, of, on, onClick, note, noCount }) => {
  const fill = of ? (n / of) * 10 : 0;
  return (
    <button className="tile" type="button" aria-pressed={on} style={{ ['--c' as string]: colour }} disabled={Boolean(noCount) && !on} onClick={onClick}>
      <span className="lab">
        <Ic size={19} aria-hidden="true" />
        {label}
      </span>
      {noCount ? (
        <span className="nr">{noCount}</span>
      ) : (
        <>
          <span className="num">
            <b>{num(n)}</b>
            <span>
              {hi ? `${num(of)} में से` : `of ${num(of)}`} · {of ? Math.round((n / of) * 100) : 0}%
            </span>
          </span>
          <span className="pp10" aria-hidden="true">
            {[...Array(10).keys()].map((i) => (
              <span
                className="pp"
                key={i}
                style={{ ['--r' as string]: `${((1 - Math.min(1, Math.max(0, fill - i))) * 100).toFixed(1)}%`, ['--d' as string]: `${200 + i * 70}ms` }}
              >
                <PersonIcon />
                <span className="fl">
                  <PersonIcon />
                </span>
              </span>
            ))}
          </span>
          {note && <span className="nr">{note}</span>}
        </>
      )}
      {on && (
        <span className="tick" aria-hidden="true">
          <IconCheck size={13} stroke={3} /> {hi ? 'दिखा रहे' : 'Showing'}
        </span>
      )}
    </button>
  );
};

export const Select: React.FC<{ id: string; label: string; value: string; options: [string, string][]; onChange: (v: string) => void; disabled?: boolean }> = ({ id, label, value, options, onChange, disabled }) => (
  <div className="sel">
    <label htmlFor={id}>{label}</label>
    <select id={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
      {options.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
    <IconChevronDown size={18} aria-hidden="true" />
  </div>
);

/** State and party choices with counts; each list only offers what exists with the other choice. */
export function useChoices<R extends { state: string; stateSlug: string; party: string }>(rows: R[], state: string, party: string) {
  return useMemo(() => {
    const st = new Map<string, [string, number]>();
    const pt = new Map<string, number>();
    for (const r of rows) {
      if (!party || r.party === party) st.set(r.stateSlug, [r.state, (st.get(r.stateSlug)?.[1] || 0) + 1]);
      if (!state || r.stateSlug === state) pt.set(r.party, (pt.get(r.party) || 0) + 1);
    }
    if (state && !st.has(state)) st.set(state, [rows.find((r) => r.stateSlug === state)?.state || state, 0]);
    if (party && !pt.has(party)) pt.set(party, 0);
    const states: [string, string][] = [...st]
      .sort((a, b) => a[1][0].localeCompare(b[1][0], PAGE_LANG))
      .map(([slug, [name, n]]) => [slug, `${name} (${n})`]);
    const parties: [string, string][] = [...pt]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([c, n]) => {
        const s = partyShort(c, PAGE_LANG);
        const f = partyFullName(c);
        return [c, `${s}${!hi && f !== s && f !== c ? ` — ${f}` : ''} (${n})`];
      });
    return { states, parties };
  }, [rows, state, party]);
}

export const RemoveChip: React.FC<{ label: string; onClick: () => void }> = ({ label, onClick }) => (
  <button className="chip" type="button" onClick={onClick} aria-label={`${hi ? 'हटाएँ' : 'Remove'}: ${label}`}>
    <span style={{ paddingLeft: 6 }}>{label}</span>
    <span className="x" aria-hidden="true">
      <IconX size={16} />
    </span>
  </button>
);

/** A card that opens in place. What is inside is only drawn once the card has been opened. open: the only card of the list. */
export const PersonCard: React.FC<{ name: string; party: string; line: string; tags: React.ReactNode; open?: boolean; children: () => React.ReactNode }> = ({ name, party, line, tags, open = false, children }) => {
  const [seen, setSeen] = useState(open);
  return (
    <li>
      <details className="mp" open={open || undefined} onToggle={(e) => (e.currentTarget as HTMLDetailsElement).open && setSeen(true)}>
        <summary>
          <span className="av sm" style={{ ['--c' as string]: partyColour(party) }} aria-hidden="true">
            {initials(name)}
            <PartySymbol code={party} size={24} />
          </span>
          <span className="pn1">
            <b>{name}</b>
            <small>{line}</small>
            <span className="fts">
              <span className="f" title={partyFullName(party)}>
                {partyShort(party, PAGE_LANG)}
              </span>
              {tags}
            </span>
          </span>
          <IconChevronDown className="arw" size={20} aria-hidden="true" />
        </summary>
        {seen && <div className="body">{children()}</div>}
      </details>
    </li>
  );
};

export const MoreButton: React.FC<{ left: number; onClick: () => void }> = ({ left, onClick }) =>
  left > 0 ? (
    <div className="morew">
      <button className="btn" type="button" onClick={onClick}>
        <IconChevronDown size={20} aria-hidden="true" />
        {hi ? `${Math.min(PAGE_SIZE, left)} और दिखाएँ (${num(left)} बाकी)` : `Show ${Math.min(PAGE_SIZE, left)} more (${num(left)} left)`}
      </button>
    </div>
  ) : null;

export interface TableLine {
  no: number;
  seat: string;
  seatTo?: string;
  name: string;
  to?: string;
  party?: string;
  won: string;
}
/** Everybody of one state in seat order, one line each. Closed until tapped; search engines read it from the page. */
export const FullTable: React.FC<{ title: string; heads: string[]; lines: TableLine[] }> = ({ title, heads, lines }) => (
  <details>
    <summary>
      {title}
      <IconChevronDown size={20} aria-hidden="true" />
    </summary>
    <table className="ftb">
      <thead>
        <tr>
          {heads.map((h) => (
            <th key={h} scope="col">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {lines.map((r) => (
          <tr key={r.no}>
            <td>{r.no}</td>
            <td>{r.seatTo ? <Link to={r.seatTo}>{r.seat}</Link> : r.seat}</td>
            <td>
              {r.to ? (
                <Link to={r.to}>
                  <b>{r.name}</b>
                  <small>{r.party}</small>
                </Link>
              ) : (
                r.name
              )}
            </td>
            <td>{r.won}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </details>
);

/** The list pages of all states: [slug, name, how many]. */
export const StateLinks: React.FC<{ title: string; page: string; states: [string, string, number][] }> = ({ title, page, states }) => (
  <details>
    <summary>
      {title}
      <IconChevronDown size={20} aria-hidden="true" />
    </summary>
    <ul className="stl">
      {states.map(([slug, name, n]) => (
        <li key={slug}>
          <Link to={`${page}/${slug}`}>
            {name} <span>{num(n)}</span>
          </Link>
        </li>
      ))}
    </ul>
  </details>
);
