// Builds public/data/home.json: every number on the new home page, made from the data files at build time
// (handoff Part B; data rules 1 and 2). Run before `vite build`.
//
//   node scripts/build-home-data.mjs
import fs from 'node:fs';
import path from 'node:path';

const DATA = process.env.DATA_DIR || 'public/data';
const read = (p) => JSON.parse(fs.readFileSync(path.join(DATA, p), 'utf8'));

const meta = read('meta.json');
const sansad = read('sansad.json');
const seats = read('seats_index.json');
const statesSummary = read('states_summary.json');

const SS_ALIASES = { 'ShivSena (Uddhav Balasaheb Thackeray)': 'SS(UBT)', 'Shiv Sena (Uddhav Balasaheb Thackeray)': 'SS(UBT)', NPEP: 'NPP' };
const partyOf = (p) => SS_ALIASES[p] || p;
const marginNum = (m) => {
  const n = Number(String(m ?? '').replace(/[^0-9]/g, ''));
  return Number.isFinite(n) && /\d/.test(String(m ?? '')) ? n : null;
};
const isBye = (s) => s.slug.includes('-bye-') || s.isByElection === true;

// Rule 1: latest result per seat. Key = state + house + seat number; newest year; on a tie the by-election row.
const EARLY_BYES = new Set(['ae-2024-bye-haryana-karnal', 'ae-2024-bye-jharkhand-gandey']);
const latest = new Map();
for (const s of seats) {
  if (s.level !== 'Lok Sabha' && s.level !== 'Assembly') continue;
  const key = `${s.stateSlug}|${s.level}|${s.no}`;
  const prev = latest.get(key);
  const y = Number(s.year) || 0;
  if (!prev) {
    latest.set(key, s);
    continue;
  }
  const py = Number(prev.year) || 0;
  // Two by-elections came before the general election of the same year (the general result is the later one).
  const newerBye = (a, b) => isBye(a) && !EARLY_BYES.has(a.slug) && !isBye(b);
  if (y > py || (y === py && (newerBye(s, prev) || EARLY_BYES.has(prev.slug)))) latest.set(key, s);
}
const latestRows = [...latest.values()];

// Closest fights (smallest margin first) and how many were won by under 500 / 1,000 votes.
const withMargin = latestRows
  .map((s) => ({ s, m: marginNum(s.margin) }))
  .filter((x) => x.m !== null && x.m > 0);
withMargin.sort((a, b) => a.m - b.m || Number(b.s.year) - Number(a.s.year));
// HP14: each fight with the person who came 2nd, read from the seat's own candidate list (never NOTA).
// A fight is shown only when winner's votes minus 2nd votes is exactly the published margin.
const CLOSE_FIGHTS = 8;
const bundles = {};
const record = (s) => (bundles[s.stateSlug] ??= new Map(read(`states/${s.stateSlug}.json`).seats.map((r) => [r.slug, r]))).get(s.slug);
const isNota = (c) => Boolean(c.isNota) || c.party === 'NOTA' || c.party === 'OTH / NOTA';
const close = [];
for (const { s, m } of withMargin) {
  if (close.length === CLOSE_FIGHTS) break;
  const [w, r] = (record(s)?.candidates || []).filter((c) => !isNota(c) && c.votesNum > 0).sort((a, b) => b.votesNum - a.votesNum);
  if (!w?.isWinner || !r || w.votesNum - r.votesNum !== m) {
    console.warn(`home.json: ${s.slug} is not shown under "Won by a whisker": its votes do not add up to the margin of ${m}`);
    continue;
  }
  close.push({
    seat: s.title,
    state: s.state,
    level: s.level === 'Lok Sabha' ? 'L' : 'A',
    year: Number(s.year),
    leader: s.leader,
    party: partyOf(s.party),
    votes: w.votesNum,
    margin: m,
    slug: s.slug,
    second: { name: r.name, party: partyOf(r.party), votes: r.votesNum },
  });
}
const under500 = withMargin.filter((x) => x.m < 500).length;
const under1000 = withMargin.filter((x) => x.m < 1000).length;

// State tiles: MPs, MLAs, assembly year and who holds the assembly (latest result per seat).
const stateList = Object.values(statesSummary)
  .map((st) => {
    const rows = latestRows.filter((r) => r.stateSlug === st.stateSlug);
    const ls = rows.filter((r) => r.level === 'Lok Sabha').length;
    const asm = rows.filter((r) => r.level === 'Assembly');
    const counts = {};
    for (const r of asm) {
      const p = partyOf(r.party);
      counts[p] = (counts[p] || 0) + 1;
    }
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const top = sorted.slice(0, 4);
    const oth = sorted.slice(4).reduce((a, [, n]) => a + n, 0);
    const years = {};
    for (const r of asm) if (!isBye(r)) years[r.year] = (years[r.year] || 0) + 1;
    const yr = Object.entries(years).sort((a, b) => b[1] - a[1] || Number(b[0]) - Number(a[0]))[0]?.[0] || null;
    // Full tallies and the state's closest fights, for the state page (C8, C11).
    const lsCounts = {};
    for (const r of rows.filter((x) => x.level === 'Lok Sabha')) {
      const p = partyOf(r.party);
      lsCounts[p] = (lsCounts[p] || 0) + 1;
    }
    const closeHere = rows
      .map((r) => ({ r, m: marginNum(r.margin) }))
      .filter((x) => x.m !== null && x.m > 0)
      .sort((a, b) => a.m - b.m)
      .slice(0, 6)
      .map(({ r, m }) => ({ seat: r.title, level: r.level === 'Lok Sabha' ? 'L' : 'A', year: Number(r.year), leader: r.leader, party: partyOf(r.party), margin: m, slug: r.slug }));
    return {
      name: st.state,
      slug: st.stateSlug,
      ls: ls || st.lsSeats || 0,
      vs: asm.length,
      yr,
      top,
      oth,
      tally: sorted,
      lsTally: Object.entries(lsCounts).sort((a, b) => b[1] - a[1]),
      close: closeHere,
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

// Lok Sabha chart: parties by seats, plus vacant seats.
const parties = [...sansad.parties]
  .map((p) => ({ code: partyOf(p.code), n: p.seats }))
  .sort((a, b) => b.n - a.n);

// Sarpanch results: from the files made by scripts/build-panchayat.mjs (it runs first).
const panchayat = (state) => JSON.parse(fs.readFileSync(path.join(DATA, 'panchayat', `${state}.json`), 'utf8'));
const raj = panchayat('rajasthan');
const tel = panchayat('telangana');
const loc = (o) => ({
  n: o.n,
  year: o.year,
  districts: o.districts.length,
  unopposed: o.unopposed,
  top: [...o.districts].sort((a, b) => b.n - a.n).slice(0, 6).map((d) => [d.name, d.n]),
});
// The example on the home page: one real, very close result.
const EXAMPLE = 'local-2026-rajasthan-pali-bornari';
const pali = JSON.parse(fs.readFileSync(path.join(DATA, 'panchayat', 'rajasthan', 'pali.json'), 'utf8'));
const exRow = pali.r.find((r) => r[0] === EXAMPLE);
const ex = exRow && Object.fromEntries(pali.f.map((k, i) => [k, exRow[i]]));
const GROUP = { gen: 'General', obc: 'OBC', sc: 'SC', st: 'ST' };

const out = {
  verified: String(meta.checkedLabel || '').replace(/^Verified\s+/i, ''),
  totals: {
    seats: meta.totalIndexedSeats,
    mps: meta.totalSittingMps,
    vacant: sansad.vacantCount ?? meta.vacantSeats,
    lokSabhaSeats: meta.totalLokSabhaSeats,
    mlas: meta.totalMlas,
    sarpanch: raj.n + tel.n,
  },
  // Lok Sabha seats waiting for a by-election (shown as "vacant" on the state page).
  vacantSeats: (sansad.vacantSeats || []).map((v) => v.seatSlug),
  parties,
  close,
  under500,
  under1000,
  states: stateList,
  local: {
    rajasthan: loc(raj),
    telangana: loc(tel),
    example: ex
      ? {
          panchayat: ex.gp,
          district: pali.district,
          winner: ex.win,
          category: GROUP[ex.c] + (ex.w ? ' (Woman)' : ''),
          margin: ex.uo ? null : ex.v - ex.rv,
          unopposed: Boolean(ex.uo),
          slug: ex.slug,
        }
      : null,
  },
};

fs.writeFileSync(path.join(DATA, 'home.json'), JSON.stringify(out));
const up = stateList.find((s) => s.slug === 'uttar-pradesh');
console.log(
  `home.json: ${parties.length} parties, ${close.length} close fights (under 500: ${under500}, under 1,000: ${under1000}), ${stateList.length} states; UP ${up?.top?.[0]?.join(' ')} of ${up?.vs}`
);
