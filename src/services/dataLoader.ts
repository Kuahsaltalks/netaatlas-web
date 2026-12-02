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
  votes: string;
  voteShare: string;
  turnout: string;
  qualification: string;
  profession: string;
  noOfTerms: number;
  gender: string;
  age?: number | null;
  declaredCases?: number;
  hasSeriousDeclared?: boolean;
  convictionsDeclared?: number;
  affidavitUrl?: string;
  cases?: AffidavitCase[];
  seatSlug: string | null;
  status: string;
}

export interface RealMLA {
  id: string;
  constituencyNo: number;
  name: string;
  seat: string;
  state: string;
  stateSlug: string;
  party: string;
  color: string;
  margin: string;
  votes: string;
  voteShare: string;
  turnout: string;
  education: string;
  gender: string;
  year: string;
  isByElection?: boolean;
  seatSlug: string | null;
  status: string;
}

export interface MlasSnapshot {
  generatedAt: string;
  totalMlas: number;
  statesCovered: number;
  mlas: RealMLA[];
}

export interface LocalStateHighlights {
  totalSarpanchRecords: number;
  districtsCount: number;
  unopposedCount?: number;
  topDistricts: { district: string; count: number }[];
  categories: { category: string; count: number }[];
  samples: {
    state: string;
    district: string;
    block: string;
    panchayat: string;
    category: string;
    winner: string;
    votes?: string | null;
    runnerUp?: string;
    margin?: number;
    turnout?: string;
    sourceUrl?: string;
    party?: string;
  }[];
}

export interface LocalHighlightsSnapshot {
  generatedAt: string;
  rajasthan: LocalStateHighlights;
  telangana: LocalStateHighlights;
}

export interface VacantSeat {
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
}

export interface RealSeatRecord {
  slug: string;
  permalink: string;
  title: string;
  level: 'Lok Sabha' | 'Assembly' | 'Panchayat';
  year: string;
  constituencyNo: number;
  state: string;
  stateSlug: string;
  seatType: string;
  status: 'declared' | 'leading';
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
  totalCandidates: number;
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

const cache: Record<string, unknown> = {};

async function fetchJson<T>(path: string): Promise<T> {
  if (cache[path]) return cache[path] as T;
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to fetch ${path}: ${res.status}`);
  const data = (await res.json()) as T;
  cache[path] = data;
  return data;
}

export const loadMeta = () => fetchJson<MetaSnapshot>('/data/meta.json');
export const loadSansad = () => fetchJson<SansadSnapshot>('/data/sansad.json');
export const loadMlas = () => fetchJson<MlasSnapshot>('/data/mlas.json');
export const loadLocalHighlights = () => fetchJson<LocalHighlightsSnapshot>('/data/local_elections_highlights.json');
export const loadSeatsIndex = () => fetchJson<SeatIndexEntry[]>('/data/seats_index.json');
export const loadAssemblyLatest = () => fetchJson<AssemblyStateSummary[]>('/data/assembly_latest.json');
export const loadStatesSummary = () => fetchJson<Record<string, StateSummaryMeta>>('/data/states_summary.json');

export const loadStateBundle = (stateSlug: string) =>
  fetchJson<{ stateSlug: string; seats: RealSeatRecord[] }>(`/data/states/${stateSlug}.json`);

const FRIENDLY_ALIASES: Record<string, string> = {
  bornari: 'local-2026-rajasthan-bornari',
  bornadi: 'local-2026-rajasthan-bornari',
  'sanganer-jaipur': 'ae-2023-rajasthan-sanganer',
  sanganer: 'ae-2023-rajasthan-sanganer',
  kotputli: 'ae-2023-rajasthan-kotputli',
  'kotputli-counting': 'ae-2023-rajasthan-kotputli',
  kathumar: 'ae-2023-rajasthan-kathumar',
  udaipurwati: 'ae-2023-rajasthan-udaipurwati',
  varanasi: 'ls-2024-uttar-pradesh-varanasi',
  agra: 'ls-2024-uttar-pradesh-agra',
  gandhinagar: 'ls-2024-gujarat-gandhinagar',
  'gandhinagar-south': 'ls-2024-gujarat-gandhinagar',
  haldwani: 'ls-2024-uttarakhand-nainital-udhamsingh-nagar',
};

export async function findSeatBySlug(rawSlug: string): Promise<RealSeatRecord | null> {
  const slug = FRIENDLY_ALIASES[rawSlug] || rawSlug;
  let stateSlug: string | null = null;
  const idx = await loadSeatsIndex();
  const match = idx.find((item) => item.slug === slug);
  if (match) {
    stateSlug = match.stateSlug;
  } else {
    const first = idx.find((item) => item.slug.includes(rawSlug));
    if (first) stateSlug = first.stateSlug;
  }
  if (!stateSlug) return null;
  const bundle = await loadStateBundle(stateSlug);
  return bundle.seats.find((s) => s.slug === slug) || bundle.seats.find((s) => s.slug.includes(rawSlug)) || null;
}
