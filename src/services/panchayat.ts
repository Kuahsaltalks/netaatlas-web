// Sarpanch results (phase 2, SP-G1 to SP-G10). Files are made by scripts/build-panchayat.mjs.
import { districtName } from '../data/localNamesHi';
import { hasHindi, hindiKey } from '../lib/match';

export type LocalState = 'rajasthan' | 'telangana';
export const LOCAL_STATES: LocalState[] = ['rajasthan', 'telangana'];
export type Group = 'gen' | 'obc' | 'sc' | 'st';
export const GROUPS: Group[] = ['gen', 'obc', 'sc', 'st'];
/** 50 votes or fewer counts as a close win. */
export const CLOSE = 50;

export interface LocalSummary {
  state: string;
  slug: LocalState;
  year: number;
  checked: string;
  prefix: string;
  n: number;
  /** [panchayat, block, district] listed by the SEC without a result */
  waiting: [string, string, string][];
  districts: { name: string; slug: string; n: number; blocks: [string, number][] }[];
  cat: Record<Group, [number, number]>;
  women: number;
  votes: boolean;
  unopposed: number | null;
  close: number | null;
  ties: number | null;
  blocks: [number, string][];
  first: ShortRow[];
}
type ShortRow = [string, string, number, number, 0 | 1, string, string, number | null, 0 | 1 | 2 | 3, string];

/** One result as shown in a list. */
export interface LocalRow {
  slug: string;
  gp: string;
  block: string;
  district: string;
  group: Group;
  women: boolean;
  winner: string;
  runnerUp: string;
  margin: number | null;
  /** 1 unopposed, 2 SEC's numbers don't fit, 3 no votes in our data */
  flag: 0 | 1 | 2 | 3;
  /** the spelling at the earlier election, when it was different */
  oldName: string;
}

export interface LocalResult extends LocalRow {
  votes: number | null;
  ruVotes: number | null;
  electors: number | null;
  polled: number | null;
  valid: number | null;
  rejected: number | null;
  candidates: number | null;
  nota: number | null;
  bad: string[];
  pdf: string;
  previous: {
    year: number;
    when: string;
    district: string;
    block: string;
    gp: string;
    group: Group;
    women: boolean;
    winner: string;
    votes: number | null;
    margin: number | null;
    unopposed: boolean;
    pdf: string;
  } | null;
}

const cache: Record<string, Promise<unknown>> = {};
function get<T>(file: string): Promise<T> {
  if (!cache[file]) {
    cache[file] = fetch(`/data/panchayat/${file}.json`).then((r) => {
      if (!r.ok) throw new Error(`${file}: ${r.status}`);
      return r.json();
    });
    cache[file].catch(() => delete cache[file]);
  }
  return cache[file] as Promise<T>;
}

export const loadLocalSummary = (state: LocalState) => get<LocalSummary>(state);

export const fromShort = (s: Pick<LocalSummary, 'prefix' | 'districts' | 'blocks'>, rows: ShortRow[]): LocalRow[] =>
  rows.map(([tail, gp, b, c, w, winner, runnerUp, margin, flag, oldName]) => ({
    slug: s.prefix + tail,
    gp,
    block: s.blocks[b][1],
    district: s.districts[s.blocks[b][0]].name,
    group: GROUPS[c],
    women: w === 1,
    winner,
    runnerUp,
    margin,
    flag,
    oldName,
  }));

const indexRows: Partial<Record<LocalState, Promise<LocalRow[]>>> = {};
/** Every result of a state in short form (about 0.4 MB compressed): only for search, filters and sorting. */
export function loadLocalIndex(state: LocalState): Promise<LocalRow[]> {
  if (!indexRows[state]) {
    const p = Promise.all([loadLocalSummary(state), get<{ blocks: [number, string][]; r: ShortRow[] }>(`${state}-index`)]).then(([s, i]) => fromShort({ ...s, blocks: i.blocks }, i.r));
    p.catch(() => delete indexRows[state]);
    indexRows[state] = p;
  }
  return indexRows[state]!;
}

interface DistrictFile {
  district: string;
  checked: string;
  f: string[];
  r: unknown[][];
  pf: string[];
  p: Record<string, unknown[]>;
}
const toObj = (f: string[], r: unknown[]) => Object.fromEntries(f.map((k, i) => [k, r[i]])) as Record<string, never>;

/** Every full result of one district. */
export async function loadLocalDistrict(state: LocalState, slug: string): Promise<LocalResult[]> {
  const d = await get<DistrictFile>(`${state}/${slug}`);
  return d.r.map((row) => {
    const x = toObj(d.f, row) as Record<string, never> & { slug: string };
    const bad = String(x.bad || '').split(' ').filter(Boolean);
    const v = (x.v ?? null) as number | null;
    const rv = (x.rv ?? null) as number | null;
    const uo = Boolean(x.uo);
    const p = d.p[x.slug] ? (toObj(d.pf, d.p[x.slug]) as Record<string, never>) : null;
    return {
      slug: x.slug,
      gp: x.gp,
      block: x.bl,
      district: d.district,
      group: x.c,
      women: Boolean(x.w),
      winner: x.win,
      runnerUp: x.ru || '',
      margin: !uo && !bad.includes('rv') && v !== null && rv !== null ? v - rv : null,
      flag: uo ? 1 : bad.includes('rv') ? 2 : v === null ? 3 : 0,
      oldName: p && p.gp !== x.gp ? p.gp : '',
      votes: v,
      ruVotes: rv,
      electors: x.el ?? null,
      polled: x.pol ?? null,
      valid: x.val ?? null,
      rejected: x.rej ?? null,
      candidates: x.nc ?? null,
      nota: x.nota ?? null,
      bad,
      pdf: x.u || '',
      previous: p
        ? {
            year: p.y,
            when: p.when,
            district: p.d,
            block: p.bl,
            gp: p.gp,
            group: p.c,
            women: Boolean(p.w),
            winner: p.win,
            votes: p.v ?? null,
            margin: p.mg ?? null,
            unopposed: Boolean(p.uo),
            pdf: p.u || '',
          }
        : null,
    } as LocalResult;
  });
}

/** Addresses that were live before the 2026 results: they open the new page of the same panchayat. */
export const LOCAL_ALIASES: Record<string, string> = {
  'local-2020-rajasthan-bornadi': 'local-2026-rajasthan-pali-bornari',
  'local-2026-rajasthan-bornari': 'local-2026-rajasthan-pali-bornari',
  'local-2026-rajasthan-bornadi': 'local-2026-rajasthan-pali-bornari',
  bornadi: 'local-2026-rajasthan-pali-bornari',
  bornari: 'local-2026-rajasthan-pali-bornari',
};

/** One result by its address: local-<year>-<state>-<district>-<panchayat>. */
export async function findLocalResult(slug: string): Promise<{ summary: LocalSummary; result: LocalResult; district: LocalResult[]; districtSlug: string } | null> {
  const state = (slug.match(/^local-\d{4}-(rajasthan|telangana)-/) || [])[1] as LocalState | undefined;
  if (!state) return null;
  const summary = await loadLocalSummary(state);
  if (!slug.startsWith(summary.prefix)) return null;
  const tail = slug.slice(summary.prefix.length);
  const d = summary.districts.filter((x) => tail.startsWith(`${x.slug}-`)).sort((a, b) => b.slug.length - a.slug.length)[0];
  if (!d) return null;
  const district = await loadLocalDistrict(state, d.slug);
  const result = district.find((x) => x.slug === slug);
  return result ? { summary, result, district, districtSlug: d.slug } : null;
}

const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9ऀ-ॿ]+/g, ' ').trim();
/** Villages are spelled many ways: Bornadi = Bornari, Lalavandi = Lalawandi, Mazavada = Majawada. */
export function spellKey(s: string): string {
  let k = s.toLowerCase().replace(/[^a-z]/g, '');
  for (const [a, b] of [['w', 'v'], ['z', 'j'], ['ee', 'i'], ['oo', 'u'], ['aa', 'a'], ['ou', 'au'], ['kh', 'k'], ['h', ''], ['d', 'r']]) k = k.split(a).join(b);
  return k.replace(/(.)\1/g, '$1');
}

// Panchayat names are in English letters in the official records. A name typed in Hindi is matched by its sounds:
// बोरनाडी -> "bornri" = Bornari / Bornadi. Vowel "a" is left out on both sides, because Hindi does not always write it.
const DEV: Record<string, string> = {
  क: 'k', ख: 'k', ग: 'g', घ: 'g', ङ: 'n', च: 'c', छ: 'c', ज: 'j', झ: 'j', ञ: 'n', ट: 't', ठ: 't', ड: 'r', ढ: 'r', ण: 'n',
  त: 't', थ: 't', द: 'r', ध: 'r', न: 'n', प: 'p', फ: 'p', ब: 'b', भ: 'b', म: 'm', य: 'y', र: 'r', ल: 'l', ळ: 'l', व: 'v',
  श: 's', ष: 's', स: 's', ह: '', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ri', ए: 'e', ऐ: 'i', ओ: 'o', औ: 'u',
  'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'i', 'ो': 'o', 'ौ': 'u', 'ं': 'n', 'ँ': 'n',
};
const squeeze = (s: string) => s.replace(/m(?=[pb])/g, 'n').replace(/(.)\1/g, '$1');
const soundOfHindi = (s: string) => squeeze([...s.normalize('NFD').replace(/\u093c/g, '')].map((c) => DEV[c] ?? '').join(''));
const soundOfName = (s: string) => squeeze(spellKey(s).replace(/a/g, '').replace(/f/g, 'p'));

const hay = new WeakMap<LocalRow, { text: string; hi: string; keys: string[]; sounds?: string[] }>();
function hayOf(r: LocalRow) {
  let h = hay.get(r);
  if (!h) {
    h = {
      text: clean([r.gp, r.oldName, r.block, r.district, r.winner, r.runnerUp].join(' | ')),
      hi: hindiKey([r.winner, r.runnerUp, districtName(r.district, 'hi')].join(' ')),
      keys: [spellKey(r.gp), r.oldName ? spellKey(r.oldName) : ''],
    };
    hay.set(r, h);
  }
  return h;
}

/** A name typed in Hindi sounds like the name of this panchayat: बोरनाडी = Bornari. */
export const soundsLike = (r: LocalRow, q: string): boolean => {
  const sound = soundOfHindi(q.trim());
  return sound.length > 2 && [r.gp, r.oldName].some((n) => n && (soundOfName(n) === sound || (sound.length > 3 && soundOfName(n).startsWith(sound))));
};

/** Finds by panchayat, block, district, winner or runner-up; other spellings of the panchayat are tried when nothing matches. */
export function searchLocal(rows: LocalRow[], q: string): LocalRow[] {
  const query = q.trim();
  if (!query) return rows;
  if (hasHindi(query)) {
    const k = hindiKey(query);
    const sound = soundOfHindi(query);
    const soundsOf = (r: LocalRow) => {
      const h = hayOf(r);
      return (h.sounds ??= [soundOfName(r.gp), r.oldName ? soundOfName(r.oldName) : '']);
    };
    return rows.filter((r) => hayOf(r).hi.includes(k) || (sound.length > 2 && soundsOf(r).some((x) => x && (x === sound || (sound.length > 3 && x.startsWith(sound))))));
  }
  const c = clean(query);
  if (!c) return [];
  const exact = rows.filter((r) => hayOf(r).text.includes(c));
  if (exact.length || c.length < 4) return exact;
  const k = spellKey(c);
  return k.length < 3 ? [] : rows.filter((r) => hayOf(r).keys.some((x) => x.startsWith(k)));
}

const co = new Intl.Collator('en').compare;
export const LOCAL_SORTS: Record<string, (a: LocalRow, b: LocalRow) => number> = {
  place: (a, b) => co(a.district, b.district) || co(a.block, b.block) || co(a.gp, b.gp),
  close: (a, b) => (a.margin ?? 1e9) - (b.margin ?? 1e9) || co(a.gp, b.gp),
  big: (a, b) => (b.margin ?? -1) - (a.margin ?? -1) || co(a.gp, b.gp),
};

/** All results of both states, for the search boxes. Loaded only when someone searches. */
export const loadAllLocal = () => Promise.all(LOCAL_STATES.map(loadLocalIndex)).then((x) => x.flat());

/** Best matches for a search box: panchayats whose own name fits come before blocks, districts and people. */
export function bestLocal(rows: LocalRow[], q: string, max: number): LocalRow[] {
  const c = q.trim().toLowerCase();
  const rank = (r: LocalRow) => {
    const n = [r.gp.toLowerCase(), r.oldName.toLowerCase()].filter(Boolean);
    return n.includes(c) ? 0 : n.some((x) => x.startsWith(c)) ? 1 : n.some((x) => x.includes(c)) ? 2 : hasHindi(c) ? 2 : 3;
  };
  return searchLocal(rows, q)
    .map((r) => [rank(r), r] as const)
    .sort((a, b) => a[0] - b[0] || a[1].gp.length - b[1].gp.length || co(a[1].gp, b[1].gp))
    .slice(0, max)
    .map((x) => x[1]);
}
