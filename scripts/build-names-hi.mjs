// Cuts data/names_hi.json into small files, so a Hindi page loads only the names it shows (handoff Part E).
//   public/data/hi/names.json          every seat and every winner (lists and search)
//   public/data/hi/states/<slug>.json  one state's seats, winners and candidates
//   public/data/hi/home.json           names on the home page
// Also cuts the MLA list into public/data/mlas/<slug>.json, so a profile page loads one state and not all 4,123 MLAs.
// Run before `vite build`, after scripts/build-home-data.mjs. The files are build output and are not committed.
import fs from 'node:fs';
import path from 'node:path';

const DATA = process.env.DATA_DIR || 'public/data';
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const names = read('data/names_hi.json');
const out = path.join(DATA, 'hi');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'states'), { recursive: true });
const write = (f, v) => fs.writeFileSync(path.join(out, f), JSON.stringify(v));

const all = { ...names.candidates, ...names.people };
const pick = (keys, from) => Object.fromEntries([...new Set(keys)].filter((k) => k && from[k]).map((k) => [k, from[k]]));

write('names.json', { seats: names.seats, people: names.people, mps: names.mps });

const mlaDir = path.join(DATA, 'mlas');
fs.rmSync(mlaDir, { recursive: true, force: true });
fs.mkdirSync(mlaDir, { recursive: true });
const mlas = {};
const allMlas = read(path.join(DATA, 'mlas.json'));
for (const m of allMlas.mlas) (mlas[m.stateSlug] ||= []).push(m);
for (const [slug, list] of Object.entries(mlas)) fs.writeFileSync(path.join(mlaDir, `${slug}.json`), JSON.stringify({ generatedAt: allMlas.generatedAt, totalMlas: list.length, statesCovered: 1, mlas: list }));

let total = 0;
let missing = 0;
const sansad = read(path.join(DATA, 'sansad.json'));
for (const f of fs.readdirSync(path.join(DATA, 'states'))) {
  const { seats } = read(path.join(DATA, 'states', f));
  const people = seats.flatMap((s) => [s.leaderName, ...s.candidates.map((c) => c.name)]);
  total += new Set(people).size;
  missing += [...new Set(people)].filter((p) => !all[p]).length;
  const own = (mlas[f.replace('.json', '')] || []).map((m) => m.name);
  write(`states/${f}`, { seats: pick(seats.map((s) => s.slug), names.seats), people: pick([...people, ...own], all) });
}

const home = read(path.join(DATA, 'home.json'));
const rows = [...home.close, ...home.states.flatMap((s) => s.close)];
write('home.json', {
  seats: pick(rows.map((r) => r.slug), names.seats),
  people: pick([...rows.map((r) => r.leader), ...home.close.map((r) => r.second.name), home.local.example?.winner], all),
});

const index = read(path.join(DATA, 'seats_index.json'));
const noSeat = index.filter((s) => !names.seats[s.slug]).length;
const noWinner = new Set([...index.map((s) => s.leader), ...sansad.mps.map((m) => m.name)].filter((p) => !names.people[p])).size;
console.log(`names-hi: ${index.length - noSeat}/${index.length} seats, ${noWinner} winners without a Hindi name (shown in English), candidates ${total - missing}/${total}`);
