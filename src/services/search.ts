// One search for the whole site (phase 4, P4-4): the search window, the home page and the village page.
// The order of the results comes from search-rank.js, our partner's file, used as it is. This file feeds it with every state,
// seat, winner and gram panchayat, in English and in Hindi, and turns its hits into rows that are ready to show.
import { useEffect, useState } from 'react';
import '../lib/search-rank/search-rank.js';
import { districtName } from '../data/localNamesHi';
import { marginLine } from '../data/localWords';
import { partyShort } from '../data/party';
import { STATE_NAMES_HI, stateName, stateNameOf } from '../data/stateNamesHi';
import { hasHindi, hindiKey } from '../lib/match';
import { PAGE_LANG } from '../lib/lang';
import { changeOf, seatPath, tidyPlace, type SeatChange } from '../lib/words27';
import { loadMpIds, loadSeatsIndex, loadSits, loadStatesSummary, type SeatIndexEntry, type StateSummaryMeta } from './dataLoader';
import { loadHindiNames, type HindiNames } from './hindiNames';
import { bestLocal, loadAllLocal, soundsLike, type LocalRow } from './panchayat';

type Kind = 'state' | 'ls' | 'as' | 'leader' | 'village';
interface Item {
  type: Kind;
  name: string;
  /** for the state filter: "jammu and kashmir" */
  state: string;
  slug: string;
  pop: number;
  old: boolean;
  seat?: SeatIndexEntry;
  row?: LocalRow;
  hub?: StateSummaryMeta;
}
interface Ranker {
  norm(s: string): string;
  skel(s: string): string;
  dist(a: string, b: string, max: number): number;
  build(items: Item[]): object[];
  search(idx: object[], q: string, o: { limit: number; villages?: number; state?: string }): (Item & { score: number })[];
}
const SR = (globalThis as unknown as { SearchRank: Ranker }).SearchRank;

/** One row of results. */
export interface SiteHit {
  key: string;
  type: Kind;
  /** Address inside the app. */
  to: string;
  name: string;
  /** Under the name: "Assembly · Rajasthan · 2023" */
  line: string;
  /** On the right: who won the seat, or the party of a leader. */
  side: string;
  sideLine: string;
  /** Party code, for the symbol. */
  party: string;
  seat?: SeatIndexEntry;
  row?: LocalRow;
  hub?: StateSummaryMeta;
}

const hi = PAGE_LANG === 'hi';
const W = hi
  ? { state: 'राज्य', ls: 'लोकसभा', as: 'विधानसभा', bye: 'उपचुनाव', mp: 'सांसद', mla: 'विधायक', was: 'पूर्व', won: 'जीते', sarpanch: 'सरपंच', empty: 'सीट अभी खाली', later: 'पुराना नतीजा', by: 'जीत का अंतर', vote: 'वोट', votes: 'वोट', now: 'अब', none: 'बिना पार्टी' }
  : { state: 'State', ls: 'Lok Sabha', as: 'Assembly', bye: 'by-election', mp: 'MP', mla: 'MLA', was: 'Former', won: 'Won in', sarpanch: 'Sarpanch', empty: 'Seat empty now', later: 'Earlier result', by: 'won by', vote: 'vote', votes: 'votes', now: 'now', none: 'without a party' };

/** Other names people type (handoff C1), and the short names of states. */
const ALIASES: Record<string, string> = {
  banaras: 'varanasi',
  benares: 'varanasi',
  kashi: 'varanasi',
  allahabad: 'prayagraj',
  gurgaon: 'gurugram',
  bombay: 'mumbai',
  bangalore: 'bengaluru',
  calcutta: 'kolkata',
  madras: 'chennai',
  poona: 'pune',
  up: 'uttar pradesh',
  mp: 'madhya pradesh',
  ap: 'andhra pradesh',
  hp: 'himachal pradesh',
  wb: 'west bengal',
  tn: 'tamil nadu',
  'j k': 'jammu and kashmir',
  jk: 'jammu and kashmir',
  orissa: 'odisha',
  pondicherry: 'puducherry',
  keralam: 'kerala',
};
/** "kotputli mla", "वाराणसी सांसद": words people add that are not part of the name. */
const EXTRA = new Set(
  'mla mlas mp mps vidhayak sansad sarpanch pradhan seat seats result results election elections constituency vidhan lok sabha assembly gram panchayat village kaun hai ka ke ki who is of the विधायक सांसद सरपंच सीट नतीजा नतीजे चुनाव विधानसभा लोकसभा विधान लोक सभा ग्राम पंचायत गाँव गांव कौन है का के की'
    .split(' ')
    .map(hindiKey)
);

/* ---------------- the lists, loaded and prepared once ---------------- */

const isBye = (slug: string) => slug.includes('-bye-');
let mpIds: Record<string, string> = {};
/** seat -> what happened since its result */
const changes = new Map<string, SeatChange>();
let mainItems: Item[] | null = null;
let main: object[] | null = null;
let mainHi: object[] | null = null;
let villages: object[] | null = null;
let villageRows: LocalRow[] = [];
let hiNames: HindiNames | null = null;

const once = (f: () => Promise<void>) => {
  let p: Promise<void> | null = null;
  return () => (p ||= f().catch((e) => { p = null; throw e; }));
};
/** Long lists are prepared in pieces, so typing never stops on a slow phone. */
async function build(items: Item[]): Promise<object[]> {
  const out: object[] = [];
  for (let i = 0; i < items.length; i += 2500) {
    out.push(...SR.build(items.slice(i, i + 2500)));
    await new Promise((r) => setTimeout(r));
  }
  return out;
}

const loadMain = once(async () => {
  const [seats, hubs, sits, ids] = await Promise.all([loadSeatsIndex(), loadStatesSummary(), loadSits().catch(() => null), loadMpIds().catch(() => ({}))]);
  mpIds = ids;
  // The newest result of every seat; the others are "old" and come after it
  const age = (s: SeatIndexEntry) => Number(s.year) * 2 + (isBye(s.slug) ? 1 : 0);
  const seatOf = (s: SeatIndexEntry) => `${s.level}|${s.stateSlug}|${s.no}`;
  const newest = new Map<string, number>();
  for (const s of seats) newest.set(seatOf(s), Math.max(age(s), newest.get(seatOf(s)) ?? 0));
  const items: Item[] = Object.values(hubs).map((hub) => ({ type: 'state', name: hub.stateSlug.replace(/-/g, ' '), state: hub.stateSlug.replace(/-/g, ' '), slug: hub.stateSlug, pop: 0, old: false, hub }));
  for (const seat of seats) {
    if (seat.level === 'Panchayat') continue; // the full list of sarpanch results is searched instead
    const ls = seat.level === 'Lok Sabha';
    const old = age(seat) < newest.get(seatOf(seat))!;
    const change = changeOf({ sits }, seat.slug, seat.year, isBye(seat.slug));
    if (!old && (change.empty || change.moved)) changes.set(seat.slug, change);
    const base = { state: seat.stateSlug.replace(/-/g, ' '), slug: seat.slug, seat };
    items.push({ ...base, type: ls ? 'ls' : 'as', name: seat.titleEn || seat.title, pop: Number(seat.year) || 0, old });
    items.push({ ...base, type: 'leader', name: seat.leaderEn || seat.leader, pop: ls ? 2 : 1, old: old || Boolean(change.empty) });
  }
  main = await build(items);
  mainItems = items;
});
const loadHindi = once(async () => {
  await loadMain();
  hiNames = await loadHindiNames('names');
  const N = hiNames;
  const name = (i: Item) => (i.type === 'state' ? STATE_NAMES_HI[stateNameOf(i.slug, 'en')] || stateNameOf(i.slug, 'hi') : i.type === 'leader' ? N.people[i.name] || i.name : tidyPlace(N.seats[i.slug] || i.name));
  mainHi = await build(mainItems!.map((i) => ({ ...i, name: hindiKey(name(i)) })));
});
const loadVillages = once(async () => {
  const rows = await loadAllLocal();
  const items: Item[] = [];
  for (const row of rows) {
    const base = { type: 'village' as const, state: row.slug.split('-')[2], slug: row.slug, pop: 0, old: false, row };
    items.push({ ...base, name: row.gp });
    if (row.oldName) items.push({ ...base, name: row.oldName });
  }
  villages = await build(items);
  villageRows = rows;
});
/** Loads the seats (about 0.15 MB) before the first letter is typed. */
export const preloadSearch = () => void loadMain().catch(() => undefined);

const isNumber = (q: string) => /^\d+$/.test(q);
const wantsVillages = (q: string) => q.length > 2 && !isNumber(q);
/** What this search still has to load, or null when everything is there. */
function missing(q: string): Promise<unknown> | null {
  const wait: Promise<void>[] = [];
  if (!main) wait.push(loadMain());
  if (hasHindi(q) && !mainHi) wait.push(loadHindi());
  if (wantsVillages(q) && !villages) wait.push(loadVillages());
  return wait.length ? Promise.allSettled(wait) : null;
}

/* ---------------- one search ---------------- */

export interface SearchOptions {
  limit: number;
  /** Gram panchayats shown at most. */
  villages?: number;
  /** Only this state ("rajasthan"). */
  state?: string;
}

const byScore = (a: { score: number; pop: number }, b: { score: number; pop: number }) => b.score - a.score || b.pop - a.pop;

/** Searches what is loaded now. */
function find(query: string, o: SearchOptions): (Item & { score: number })[] {
  const hindi = hasHindi(query);
  const places = hindi ? mainHi : main;
  const max = o.villages ?? 5;
  const ask = (q: string) => {
    const text = hindi ? hindiKey(q) : ALIASES[SR.norm(q)] || q;
    const hits = places ? SR.search(places, text, { limit: 400, state: o.state }) : [];
    const near = !hindi && villages && wantsVillages(q) ? SR.search(villages, text, { limit: max * 2, villages: max * 2, state: o.state }) : [];
    return [...hits, ...near].sort(byScore);
  };
  let hits = ask(query);
  // "kotputli mla": without the extra word, when that fits better
  const words = SR.norm(query).split(' ');
  const kept = words.filter((w) => !EXTRA.has(hindiKey(w)) && !/^20\d\d$/.test(w));
  if (kept.length && kept.length < words.length) {
    const again = ask(kept.join(' '));
    if ((again[0]?.score ?? 0) > (hits[0]?.score ?? 0)) hits = again;
  }
  const seen = new Set<string>();
  const out: typeof hits = [];
  let v = 0;
  const add = (h: (typeof hits)[number]) => {
    const key = h.type === 'as' ? seatPath(h.slug) : `${h.type}|${h.slug}`; // an assembly seat has one page for all its elections
    if (seen.has(key) || (h.type === 'village' && v >= max)) return;
    seen.add(key);
    if (h.type === 'village') v++;
    out.push(h);
  };
  hits.forEach(add);
  // Little or nothing by name: every word in the seat, its winner, its state or its party ("modi varanasi", "bjp goa") …
  if (out.length < 4 && !hindi && mainItems) {
    const q = SR.norm(query);
    const need = (ALIASES[q] || q).split(' ').filter(Boolean);
    for (const i of mainItems) {
      if (!i.seat || i.type === 'leader' || i.old || (o.state && i.seat.stateSlug !== o.state)) continue;
      const text = ` ${SR.norm([i.name, i.seat.leaderEn || i.seat.leader, i.state, i.seat.party, partyShort(i.seat.party, 'en')].join(' '))}`;
      if (need.every((w) => text.includes(` ${w}`))) add({ ...i, score: 0 });
      if (out.length >= 60) break;
    }
  }
  // … and gram panchayats by sarpanch, block or district. Their own names are in English letters: a name typed in Hindi is matched by its sounds.
  if (villages && wantsVillages(query) && (hindi || out.length < 4)) {
    const rows = o.state ? villageRows.filter((r) => r.slug.split('-')[2] === o.state) : villageRows;
    const few = out.length < 4;
    const found = bestLocal(rows, query, hindi ? 400 : max);
    for (const row of hindi ? [...found.filter((r) => soundsLike(r, query)), ...(few ? found : [])] : found) add({ type: 'village', name: row.gp, state: '', slug: row.slug, pop: 0, old: false, row, score: 0 });
  }
  return out;
}

const votes = (m: string) => {
  const n = String(m || '').match(/\d[\d,]*/)?.[0];
  return n ? `${W.by} ${n} ${n === '1' ? W.vote : W.votes}` : '';
};
const join = (...x: (string | false | undefined)[]) => x.filter(Boolean).join(' · ');

function toHit(i: Item, typedHindi: boolean): SiteHit {
  if (i.type === 'state') {
    const h = i.hub!;
    return { key: `s-${i.slug}`, type: 'state', to: `/state/${i.slug}`, name: stateNameOf(i.slug, typedHindi ? 'hi' : PAGE_LANG), line: join(W.state, `${h.lsSeats} ${W.ls}`, h.vsSeats > 0 && `${h.vsSeats} ${W.as}`), side: '', sideLine: '', party: '', hub: h };
  }
  if (i.type === 'village') {
    const r = i.row!;
    const old = r.oldName && SR.norm(i.name) === SR.norm(r.oldName);
    return { key: r.slug, type: 'village', to: seatPath(r.slug), name: old ? `${r.gp} (${r.oldName})` : r.gp, line: join(W.sarpanch, districtName(r.district, PAGE_LANG), r.slug.split('-')[1]), side: r.winner, sideLine: marginLine(r, PAGE_LANG), party: '', row: r };
  }
  const s = i.seat!;
  const ls = s.level === 'Lok Sabha';
  const title = (typedHindi && hiNames?.seats[s.slug]) || s.title;
  const leader = (typedHindi && hiNames?.people[s.leaderEn || s.leader]) || s.leader;
  const change = changes.get(s.slug);
  const moved = change?.moved;
  const party = partyShort(s.party, PAGE_LANG) + (moved ? ` (${W.now} ${moved.to === 'NONE' ? W.none : partyShort(moved.to, PAGE_LANG)})` : '');
  const bye = isBye(s.slug);
  const replaced = i.old && !change?.empty;
  if (i.type === 'leader') {
    const id = ls ? mpIds[s.slug] : replaced ? '' : `mla-${s.stateSlug}-${s.no}`;
    const role = ls ? W.mp : W.mla;
    const what = replaced ? (hi ? `${s.year} में ${W.won}` : `${W.won} ${s.year}`) : change?.empty ? (hi ? `${W.was} ${role}` : `${W.was} ${role}`) : role;
    return { key: `l-${s.slug}`, type: 'leader', to: id ? `/neta/${id}` : seatPath(s.slug), name: leader, line: join(what, tidyPlace(title), stateName(s.state, PAGE_LANG)), side: party, sideLine: change?.empty ? W.empty : replaced ? W.later : votes(s.margin), party: s.party, seat: s };
  }
  return { key: s.slug, type: i.type, to: seatPath(s.slug), name: title, line: join(ls ? W.ls : W.as, stateName(s.state, PAGE_LANG), s.year, bye && W.bye), side: leader, sideLine: change?.empty ? W.empty : replaced ? W.later : join(party, votes(s.margin)), party: s.party, seat: s };
}

export interface SearchResult {
  q: string;
  hits: SiteHit[];
  /** All matches, also those not shown. */
  total: number;
  /** false while something for this search is still loading */
  ready: boolean;
}
const EMPTY: SearchResult = { q: '', hits: [], total: 0, ready: false };

function searchNow(q: string, o: SearchOptions, ready: boolean): SearchResult {
  const all = find(q, o);
  return { q, hits: all.slice(0, o.limit).map((i) => toHit(i, hasHindi(q))), total: all.length, ready };
}

/** Before anything is typed: a few states, seats and their MPs. */
const FIRST = { states: ['uttar-pradesh', 'maharashtra', 'tamil-nadu', 'gujarat'], seats: ['ls-2024-uttar-pradesh-varanasi', 'ls-2024-gujarat-gandhinagar', 'ls-2024-bye-kerala-wayanad', 'ls-2024-maharashtra-nagpur'] };
export function firstHits(): { states: SiteHit[]; seats: SiteHit[]; leaders: SiteHit[] } {
  const pick = (type: Kind, slugs: string[]) => slugs.map((x) => mainItems?.find((i) => i.type === type && i.slug === x)).filter((i): i is Item => Boolean(i)).map((i) => toHit(i, false));
  return { states: pick('state', FIRST.states), seats: pick('ls', FIRST.seats), leaders: pick('leader', FIRST.seats.slice(0, 3)) };
}
/** What can be found, for the line under the search window. */
export function searchCounts(): { seats: number; mps: number; mlas: number } | null {
  if (!mainItems) return null;
  const seats = mainItems.filter((i) => i.type === 'ls' || i.type === 'as');
  return { seats: seats.length, mps: Object.keys(mpIds).length, mlas: seats.filter((i) => i.type === 'as' && !i.old && !changes.get(i.slug)?.empty).length };
}
/** Closest seat names by spelling, so a search never ends at a bare "nothing found". */
export function closestSeats(query: string): string[] {
  const q = SR.norm(query);
  if (q.length < 3 || hasHindi(query) || !mainItems) return [];
  const max = Math.max(1, Math.floor(q.length / 3));
  const best = new Map<string, number>();
  for (const i of mainItems) {
    if (i.type !== 'ls' && i.type !== 'as') continue;
    const name = tidyPlace(i.name);
    const n = SR.norm(name);
    const d = SR.dist(q, n.slice(0, Math.max(q.length, Math.min(n.length, q.length + 2))), max);
    if (d <= max && d < (best.get(name) ?? 99)) best.set(name, d);
  }
  return [...best].sort((a, b) => a[1] - b[1]).slice(0, 5).map((x) => x[0]);
}
/** true once the seats and leaders are there. */
export function useSearchLoaded(on: boolean): boolean {
  const [ok, setOk] = useState(Boolean(main));
  useEffect(() => {
    if (on && !ok) loadMain().then(() => setOk(true), () => undefined);
  }, [on, ok]);
  return ok;
}

/** The whole answer at once, for a page of results. */
export async function searchSite(query: string, o: SearchOptions): Promise<SearchResult> {
  await missing(query.trim());
  return searchNow(query.trim(), o, true);
}

/** The answer while typing: seats and leaders at once, gram panchayats as soon as their list has arrived. */
export function useSiteSearch(query: string, on: boolean, o: SearchOptions): SearchResult {
  const q = query.trim();
  const { limit, villages: v, state } = o;
  const [res, setRes] = useState<SearchResult>(EMPTY);
  useEffect(() => {
    if (!on || q.length < 2) {
      setRes(EMPTY);
      return;
    }
    let live = true;
    const opt = { limit, villages: v, state };
    const t = window.setTimeout(() => {
      const wait = missing(q);
      setRes(main ? searchNow(q, opt, !wait) : { ...EMPTY, q });
      wait?.then(() => live && setRes(searchNow(q, opt, true)));
    }, 70);
    return () => {
      live = false;
      window.clearTimeout(t);
    };
  }, [q, on, limit, v, state]);
  return res;
}

/* ---------------- lists: a small spelling slip still finds the name ---------------- */

/** "Kotputali" -> Kotputli. For the search box of a list, asked only when the typed text itself finds nothing. */
export function nearly(query: string, names: (string | undefined)[]): boolean {
  const q = SR.norm(query);
  if (q.length < 4 || hasHindi(query)) return false;
  const qs = SR.skel(query);
  const max = q.length >= 8 ? 2 : 1;
  return names.some((name) => {
    if (!name) return false;
    const n = SR.norm(name);
    return (qs.length >= 3 && SR.skel(name) === qs) || SR.dist(q, n, max) <= max || n.split(' ').some((w) => w.length >= 4 && SR.dist(q, w, max) <= max);
  });
}
/** The rows of a list that fit the typed text; when none does, the rows that nearly fit. */
export function fitOrNearly<T extends { searchEn?: string }>(rows: T[], query: string, fits: (r: T) => boolean, names: (r: T) => (string | undefined)[]): T[] {
  const found = rows.filter(fits);
  return found.length ? found : rows.filter((r) => nearly(query, [...names(r), r.searchEn]));
}
