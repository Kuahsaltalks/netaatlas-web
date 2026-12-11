import { applyPartyRules, partyColour } from '../data/party';
import { STATE_NAMES_HI, stateName } from '../data/stateNamesHi';
import { IS_HINDI, loadHindiNames, localizeData, namesFileFor } from './hindiNames';
import { resultsOfSeat } from '../lib/seats';
import { changeOf, seatPath, type Facts27, type SeatChange } from '../lib/words27';
import type { SitItem, Sits } from '../lib/whosits';
export interface MetaSnapshot {
  generatedAt: string;
  checkedLabel: string;
  totalLokSabhaSeats: number;
  totalSittingMps: number;
  totalMlas: number;
  assemblyStatesCovered: number;
  vacantSeats: number;
  totalIndexedSeats: number;
  localSarpanchRecords?: number;
  validationDiscrepanciesHeld: number;
  sources: string[];
}

export interface SansadParty {
  code: string;
  seats: number;
  color: string;
}

export interface AffidavitCase {
  status: string;
  acts: string;
  court: string;
  fir: string;
  chargesFramed: boolean;
}

export interface RealMP {
  /** English originals, only on Hindi pages (for search). */
  searchEn?: string;
  id: string;
  mpsno: number;
  constituencyNo: number;
  name: string;
  seat: string;
  state: string;
  stateSlug: string;
  party: string;
  partyFull: string;
  color: string;
  margin: string;
  votes: string | null;
  voteShare: string;
  turnout: string;
  qualification: string;
  profession: string;
  noOfTerms: number;
  gender: string;
  age?: number | null;
  /** null = we do not have this MP's own affidavit (by-election winners); never shown as "no cases". */
  declaredCases?: number | null;
  hasSeriousDeclared?: boolean;
  convictionsDeclared?: number | null;
  affidavitUrl?: string;
  cases?: AffidavitCase[];
  seatSlug: string | null;
  status: string;
}

export interface RealMLA {
  /** English originals, only on Hindi pages (for search). */
  searchEn?: string;
  id: string;
  constituencyNo: number;
  name: string;
  seat: string;
  state: string;
  stateSlug: string;
  party: string;
  color: string;
  margin: string;
  votes: string | null;
  voteShare: string;
  turnout: string;
  education: string;
  gender: string;
  year: string;
  isByElection?: boolean;
  seatSlug: string | null;
  status: string;
  /** What happened since the result: the seat is vacant, or the MLA changed party ("party" is then the new one, "wonFor" the old one). */
  change?: SeatChange;
  wonFor?: string;
}

export interface MlasSnapshot {
  generatedAt: string;
  totalMlas: number;
  statesCovered: number;
  /** Who sits in the Vidhan Sabhas today. */
  mlas: RealMLA[];
  /** Winners whose seat is vacant today. */
  vacant: RealMLA[];
}

export interface LocalSampleRecord {
  state: string;
  district: string;
  block: string;
  panchayat: string;
  category: string;
  winner: string;
  votes?: string | null;
  runnerUp?: string | null;
  margin?: number | null;
  turnout?: string | null;
  sourceUrl?: string;
  party?: string;
}

export interface LocalStateHighlights {
  totalSarpanchRecords: number;
  districtsCount: number;
  unopposedCount?: number;
  topDistricts: { district: string; count: number }[];
  allDistricts?: string[];
  categories: { category: string; count: number }[];
  samples: LocalSampleRecord[];
}

export interface LocalHighlightsSnapshot {
  generatedAt: string;
  rajasthan: LocalStateHighlights;
  telangana: LocalStateHighlights;
}

export interface VacantSeat {
  /** English originals, only on Hindi pages (for search). */
  searchEn?: string;
  constituencyNo: number;
  seat: string;
  state: string;
  stateSlug: string;
  formerMember: string;
  formerParty: string;
  seatSlug: string;
}

export interface SansadSnapshot {
  generatedAt: string;
  source: string;
  totalSitting: number;
  vacantCount: number;
  vacantSeats: VacantSeat[];
  parties: SansadParty[];
  mps: RealMP[];
}

export interface SeatIndexEntry {
  titleEn?: string;
  leaderEn?: string;
  /** English originals, only on Hindi pages (for search). */
  searchEn?: string;
  slug: string;
  title: string;
  state: string;
  stateSlug: string;
  level: 'Lok Sabha' | 'Assembly' | 'Panchayat';
  year: string;
  no: number;
  leader: string;
  party: string;
  color: string;
  margin: string;
}

export interface RealCandidate {
  rank: number;
  name: string;
  party: string;
  partyColor: string;
  votes: string | null;
  votesNum: number | null;
  share: number | null;
  sex?: string | null;
  education?: string | null;
  isWinner: boolean;
  isNota?: boolean;
}

export interface RealSeatRecord {
  /** English originals, only on Hindi pages (for search). */
  searchEn?: string;
  slug: string;
  permalink: string;
  title: string;
  level: 'Lok Sabha' | 'Assembly' | 'Panchayat';
  year: string;
  constituencyNo: number;
  state: string;
  stateSlug: string;
  seatType: string;
  status: 'declared' | 'unopposed' | 'vacant' | 'leading';
  statusLabel: string;
  leaderName: string;
  leaderParty: string;
  leaderPartyColor: string;
  margin: string;
  marginNum: number | null;
  marginPct: string;
  totalVotes: string;
  electors: string;
  turnout: string;
  totalCandidates: number | null;
  sourceName: string;
  checkedAt: string;
  validationPassed: boolean;
  isByElection?: boolean;
  affidavit?: {
    declaredCases: number;
    hasSeriousDeclared: boolean;
    convictionsDeclared: number;
    affidavitUrl: string;
  };
  candidates: RealCandidate[];
}

export interface AssemblyStateSummary {
  state: string;
  slug: string;
  year: string;
  totalSeats: number;
  headline: string;
  summary: string;
  color: string;
  parties: { party: string; seats: number; color: string }[];
}

export interface StateSummaryMeta {
  state: string;
  stateSlug: string;
  lsSeats: number;
  vsSeats: number;
  latestAssemblyYear: string | null;
  totalRecords: number;
}

export function safeHttpUrl(url: string | null | undefined, requirePdf = false): string | null {
  const s = (url || '').trim();
  if (!s || s.length > 500) return null;
  try {
    const parsed = new URL(s);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (parsed.username || parsed.password) return null;
    if (requirePdf && (parsed.pathname.replace(/\/+$/, '').endsWith('/Nominations') || !parsed.pathname.toLowerCase().endsWith('.pdf'))) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/** English pages: puts the official new state name into loaded data ("Keralam (Kerala)"). Hindi pages get theirs in localizeData. */
function showNewStateNames(o: unknown): void {
  if (Array.isArray(o)) {
    o.forEach(showNewStateNames);
    return;
  }
  if (!o || typeof o !== 'object') return;
  const r = o as Record<string, unknown>;
  if (typeof r.state === 'string') {
    const shown = stateName(r.state, 'en');
    if (shown !== r.state) {
      if (typeof r.summary === 'string') r.summary = r.summary.replace(r.state, shown);
      r.state = shown;
    }
  }
  if (typeof r.name === 'string' && typeof r.slug === 'string' && Array.isArray(r.lsTally)) r.name = stateName(r.name, 'en'); // home.json states
  for (const v of Object.values(r)) if (v && typeof v === 'object') showNewStateNames(v);
}

const cache: Record<string, unknown> = {};

async function fetchJson<T>(path: string, opts: { rawNames?: boolean } = {}): Promise<T> {
  const key = opts.rawNames ? `${path}#raw` : path;
  if (cache[key]) return cache[key] as T;
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to fetch ${path}: ${res.status}`);
  let raw = (await res.json()) as T;
  if (!IS_HINDI) showNewStateNames(raw);
  const namesFile = IS_HINDI && !opts.rawNames ? namesFileFor(path) : null;
  if (namesFile !== null) raw = localizeData(raw, await loadHindiNames(namesFile));
  const data = applyPartyRules(raw);
  cache[key] = data;
  return data;
}

export const loadMeta = () => fetchJson<MetaSnapshot>('/data/meta.json');
export const loadSansad = () => fetchJson<SansadSnapshot>('/data/sansad.json');
export const loadMlas = () => asToday(fetchJson<ResultMlas>('/data/mlas.json'));

/** The result files know who won. This adds what happened since (who_sits_today.json): vacant seats and party changes. */
type ResultMlas = Omit<MlasSnapshot, 'vacant'>;
async function asToday(load: Promise<ResultMlas>): Promise<MlasSnapshot> {
  const [data, sits] = await Promise.all([load, loadSits().catch(() => null)]);
  const all = data.mlas.map((m) => {
    const change = changeOf({ sits }, m.seatSlug, m.year, m.isByElection);
    if (!change.empty && !change.moved && !change.quit) return m;
    const to = change.moved?.to;
    return { ...m, change, ...(to && { party: to, color: partyColour(to), wonFor: m.party }) };
  });
  return { ...data, mlas: all.filter((m) => !m.change?.empty), vacant: all.filter((m) => m.change?.empty) };
}
export const loadLocalHighlights = () => fetchJson<LocalHighlightsSnapshot>('/data/local_elections_highlights.json');
export const loadSeatsIndex = () => fetchJson<SeatIndexEntry[]>('/data/seats_index.json');
export const loadAssemblyLatest = () => fetchJson<AssemblyStateSummary[]>('/data/assembly_latest.json');
export const loadStatesSummary = () => fetchJson<Record<string, StateSummaryMeta>>('/data/states_summary.json');

/** Seat of an MP -> the number of the profile: { "ls-2024-uttar-pradesh-varanasi": "mp-4589" }. Made by scripts/build-home-data.mjs. */
export const loadMpIds = () => fetchJson<Record<string, string>>('/data/mp_ids.json');
/** Who sits today: empty seats, party changes and by-elections since each election, with their sources. */
export const loadSits = () => fetchJson<Sits>('/data/who_sits_today.json');
/** The 2027 elections and the end of every assembly's term (edited by hand, how: first lines of the file), together with who sits today. */
export const loadFacts27 = async (): Promise<Facts27> => {
  const [facts, sits] = await Promise.all([fetchJson<Facts27>('/data/elections-2027.json'), loadSits().catch(() => null)]);
  return { ...facts, sits };
};

export const loadStateBundle = (stateSlug: string) => {
  const safeSlug = encodeURIComponent((stateSlug || '').trim().toLowerCase());
  return fetchJson<{ stateSlug: string; seats: RealSeatRecord[] }>(`/data/states/${safeSlug}.json`);
};

const FRIENDLY_ALIASES: Record<string, string> = {
  'sanganer-jaipur': 'ae-2023-rajasthan-sanganer',
  sanganer: 'ae-2023-rajasthan-sanganer',
  kotputli: 'ae-2023-rajasthan-kotputli',
  'kotputli-counting': 'ae-2023-rajasthan-kotputli',
  kathumar: 'ae-2023-rajasthan-kathumar',
  udaipurwati: 'ae-2023-rajasthan-udaipurwati',
  varanasi: 'ls-2024-uttar-pradesh-varanasi',
  agra: 'ls-2024-uttar-pradesh-agra',
  gandhinagar: 'ls-2024-gujarat-gandhinagar',
  'gandhinagar-south': 'ae-2022-gujarat-gandhinagar-south',
  haldwani: 'ae-2022-uttarakhand-haldwani',
};

const STATE_SLUGS = Object.keys(STATE_NAMES_HI)
  .map((n) => n.toLowerCase().replace(/&/g, 'and').replace(/\s+/g, '-'))
  .sort((a, b) => b.length - a.length);

/** The MLAs of one state: a small file, not all 4,123. */
export const loadStateMlas = (stateSlug: string) => asToday(fetchJson<ResultMlas>(`/data/mlas/${encodeURIComponent(stateSlug)}.json`));

/** The MLAs of the state in an MLA's address (mla-andhra-pradesh-101), with the last winner of a vacant seat. */
export async function loadMlasNear(id: string): Promise<RealMLA[]> {
  const state = STATE_SLUGS.find((s) => id.startsWith(`mla-${s}-`));
  if (!state) return [];
  const d = await loadStateMlas(state);
  return [...d.mlas, ...d.vacant];
}

/** Short addresses that were shared early on: /seat/varanasi. */
export const friendlySlug = (slug: string) => (Object.hasOwn(FRIENDLY_ALIASES, slug) ? FRIENDLY_ALIASES[slug] : slug);

/** The newest result of an assembly seat, from its permanent address: /seat/uttar-pradesh/lucknow-cantt. */
export async function findSeatByPath(state: string, seat: string): Promise<RealSeatRecord | null> {
  if (!STATE_SLUGS.includes(state)) return null;
  const { seats } = await loadStateBundle(state);
  const own = seats.find((s) => s.level === 'Assembly' && seatPath(s.slug) === `/seat/${state}/${seat}`);
  return own ? (resultsOfSeat(seats, own).at(-1) ?? own) : null;
}

export async function findSeatBySlug(rawSlug: string): Promise<RealSeatRecord | null> {
  const slug = friendlySlug(rawSlug);
  // The state is part of the address (ls-2024-uttar-pradesh-varanasi), so only that state's file is loaded.
  const state = STATE_SLUGS.find((s) => slug.includes(`-${s}-`));
  if (!state) return null;
  const bundle = await loadStateBundle(state);
  return bundle.seats.find((s) => s.slug === slug) || null;
}

export interface HomeSnapshot {
  verified: string;
  /** The strip NOW: coming dates (data/now.json) and the newest changes (who_sits_today.json). */
  now: { next: { d: string; time?: string; en: string; hi: string; to?: string; src: [string, string, string?][] }[]; news: Omit<SitItem, 'src' | 'ok'>[] };
  totals: { seats: number; mps: number; vacant: number; lokSabhaSeats: number; /** MLAs today */ mlas: number; /** assembly seats */ mlaSeats: number; sarpanch: number };
  vacantSeats: string[];
  parties: { code: string; n: number }[];
  /** The closest fights, with the person who came 2nd (never NOTA). */
  close: {
    seat: string;
    state: string;
    level: 'L' | 'A';
    year: number;
    leader: string;
    party: string;
    votes: number;
    margin: number;
    slug: string;
    second: { name: string; party: string; votes: number };
  }[];
  under500: number;
  under1000: number;
  states: {
    name: string;
    slug: string;
    /** Chief Minister: name, party code, sworn-in date, photo. null for the 5 UTs without an assembly. */
    cm: { n: string; p: string; since: string; img: string | null } | null;
    /** Lok Sabha seats, and how many of them are vacant. */
    ls: number;
    lsVac: number;
    /** Assembly seats, and how many of them are vacant. */
    vs: number;
    vac: number;
    yr: string | null;
    top: [string, number][];
    oth: number;
    tally: [string, number][];
    lsTally: [string, number][];
    close: { seat: string; level: 'L' | 'A'; year: number; leader: string; party: string; margin: number; slug: string }[];
  }[];
  local: {
    rajasthan: { n: number; year: number; districts: number; unopposed: number | null; top: [string, number][] };
    telangana: { n: number; year: number; districts: number; unopposed: number | null; top: [string, number][] };
    example: {
      panchayat: string;
      district: string;
      winner: string;
      category: string;
      margin: number | null;
      unopposed: boolean;
      slug: string;
    } | null;
  };
}

/** Everything the home page shows, made at build time by scripts/build-home-data.mjs. */
export const loadHome = () => fetchJson<HomeSnapshot>('/data/home.json');

/** Credit line of a Chief Minister photo: name, state, photographer or source, licence, page of the picture. */
export interface CmCredit {
  slug: string;
  place: string;
  n: string;
  by: string;
  lic: string;
  src: string;
  /** The website the photo is from, when it is not Wikimedia Commons. */
  site?: string;
}
/** licences: name -> page with the licence text */
export const loadCmCredits = () => fetchJson<{ licences: Record<string, string>; credits: CmCredit[] }>('/data/cm_credits.json');
