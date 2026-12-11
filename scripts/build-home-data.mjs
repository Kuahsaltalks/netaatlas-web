// Builds public/data/home.json: every number on the new home page, made from the data files at build time
// (handoff Part B; data rules 1 and 2). Run before `vite build`.
//
//   node scripts/build-home-data.mjs
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { changeOf } from '../src/lib/words27.js';

const DATA = process.env.DATA_DIR || 'public/data';
const read = (p) => JSON.parse(fs.readFileSync(path.join(DATA, p), 'utf8'));

const meta = read('meta.json');
const sansad = read('sansad.json');
const seats = read('seats_index.json');
const statesSummary = read('states_summary.json');
const facts = { sits: read('who_sits_today.json') }; // empty assembly seats and MLAs who changed party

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

// HP15: the Chief Minister of each state, from data/chief-ministers.json (update that file the day a CM changes).
// The photo's address carries a fingerprint of the picture, so nobody sees an old photo kept by their browser.
const { chiefMinisters } = JSON.parse(fs.readFileSync('data/chief-ministers.json', 'utf8'));
const cmPhoto = (slug) => {
  const file = path.join('public', 'img', 'cm', `${slug}.webp`);
  if (!fs.existsSync(file)) {
    console.warn(`home.json: no photo for the Chief Minister of ${slug}, the card shows initials (run python3 scripts/cm_photos.py ${slug})`);
    return null;
  }
  return `/img/cm/${slug}.webp?v=${createHash('sha1').update(fs.readFileSync(file)).digest('hex').slice(0, 8)}`;
};
const chiefMinister = (slug) => {
  const c = chiefMinisters[slug];
  return c ? { n: c.name, p: c.party, since: c.since, img: cmPhoto(slug) } : null;
};

// State cards: MPs, MLAs, assembly year and who holds the assembly (latest result per seat).
const stateList = Object.values(statesSummary)
  .map((st) => {
    const rows = latestRows.filter((r) => r.stateSlug === st.stateSlug);
    const ls = rows.filter((r) => r.level === 'Lok Sabha').length;
    const asm = rows.filter((r) => r.level === 'Assembly');
    const counts = {};
    let vac = 0;
    for (const r of asm) {
      const { empty, moved } = changeOf(facts, r.slug, r.year, isBye(r));
      if (empty) {
        vac++;
        continue;
      }
      const p = moved ? moved.counted : partyOf(r.party);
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
      cm: chiefMinister(st.stateSlug),
      ls: ls || st.lsSeats || 0,
      lsVac: (sansad.vacantSeats || []).filter((v) => v.stateSlug === st.stateSlug).length,
      vs: asm.length,
      vac,
      yr,
      top,
      oth,
      tally: sorted,
      lsTally: Object.entries(lsCounts).sort((a, b) => b[1] - a[1]),
      close: closeHere,
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

// Checks: every Chief Minister belongs to a state we show, every assembly has one, every state is in one region.
for (const slug of Object.keys(chiefMinisters)) {
  const s = stateList.find((x) => x.slug === slug);
  if (!s?.vs) throw new Error(`data/chief-ministers.json: "${slug}" is not a state with an assembly`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(chiefMinisters[slug].since)) throw new Error(`data/chief-ministers.json: ${slug} needs "since" as YYYY-MM-DD`);
}
for (const s of stateList) if (s.vs && !s.cm) console.warn(`home.json: ${s.name} has an assembly but no Chief Minister in data/chief-ministers.json`);
const inRegions = [...fs.readFileSync('src/data/regions.ts', 'utf8').matchAll(/'([a-z-]+)'/g)].map((m) => m[1]).sort();
if (inRegions.join() !== stateList.map((s) => s.slug).sort().join()) throw new Error('src/data/regions.ts must list every state exactly once');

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

// The strip NOW (P4-7): coming dates from data/now.json, and the three newest changes of who sits today.
const { next } = JSON.parse(fs.readFileSync(new URL('../data/now.json', import.meta.url), 'utf8'));
for (const x of next) if (!/^\d{4}-\d\d-\d\d$/.test(x.d) || !x.en || !x.hi || !x.src?.length) throw new Error(`data/now.json: ${x.d} needs en, hi and src`);
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
const now = {
  next: next.filter((x) => x.d >= today).sort((a, b) => a.d.localeCompare(b.d)),
  news: facts.sits.items
    .filter((i) => i.ok && i.d)
    .sort((a, b) => b.d.localeCompare(a.d) || b.h.localeCompare(a.h))
    .slice(0, 3)
    .map(({ src, ok, ...i }) => i),
};

const out = {
  verified: String(meta.checkedLabel || '').replace(/^Verified\s+/i, ''),
  totals: {
    seats: meta.totalIndexedSeats,
    mps: meta.totalSittingMps,
    vacant: sansad.vacantCount ?? meta.vacantSeats,
    lokSabhaSeats: meta.totalLokSabhaSeats,
    mlas: stateList.reduce((a, s) => a + s.vs - s.vac, 0), // who sits in the assemblies today
    mlaSeats: meta.totalMlas,
    sarpanch: raj.n + tel.n,
  },
  now,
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
// Seat -> profile of its MP, so the search does not have to load the whole MP list
fs.writeFileSync(path.join(DATA, 'mp_ids.json'), JSON.stringify(Object.fromEntries(sansad.mps.map((m) => [m.seatSlug, m.id]))));
// The credit line of every Chief Minister photo, for the box under the cards and the Sources page.
// Only these may be used: free licences, and government websites that allow reuse with credit. Anything else stops the build.
const LICENCES = {
  'GODL-India': 'https://data.gov.in/sites/default/files/Gazette_Notification_OGDL.pdf',
  CC0: 'https://creativecommons.org/publicdomain/zero/1.0/',
  'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/',
  'CC BY 3.0': 'https://creativecommons.org/licenses/by/3.0/',
  'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
  'CC BY-SA 2.0': 'https://creativecommons.org/licenses/by-sa/2.0/',
  'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
  'Delhi Govt copyright policy': 'https://delhi.gov.in/page/copyright-policy',
  'Jharkhand CMO copyright policy': 'https://cm.jharkhand.gov.in/node/125',
  'Sikkim Govt copyright policy': 'https://sikkim.gov.in/legal-link/copyright',
};
const credits = stateList.filter((s) => s.cm).map((s) => {
  const c = chiefMinisters[s.slug];
  if (!LICENCES[c.licence]) throw new Error(`data/chief-ministers.json: ${s.slug} has a photo under "${c.licence}", which is not a licence we may use`);
  // the picture's page: Wikimedia Commons, or the website named in "site"
  const known = c.site ? c.photo.startsWith(`https://${c.site}/`) : /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/.test(c.photo);
  if (!c.credit || !known) throw new Error(`data/chief-ministers.json: ${s.slug} needs a credit and the photo's page on Wikimedia Commons (or on the website named in site)`);
  return { slug: s.slug, place: s.name, n: c.name, by: c.credit, lic: c.licence, src: c.photo, ...(c.site && { site: c.site }) };
});
const used = Object.fromEntries(Object.entries(LICENCES).filter(([l]) => credits.some((c) => c.lic === l)));
fs.writeFileSync(path.join(DATA, 'cm_credits.json'), JSON.stringify({ licences: used, credits }));
const up = stateList.find((s) => s.slug === 'uttar-pradesh');
console.log(
  `home.json: ${parties.length} parties, ${close.length} close fights (under 500: ${under500}, under 1,000: ${under1000}), ${stateList.length} states, ${credits.length} Chief Ministers (${stateList.filter((s) => s.cm?.img).length} photos); UP ${up?.top?.[0]?.join(' ')} of ${up?.vs}`
);
