/* Test for search-rank.js. Run:  node search-rank.test.js <seats_index.json> <rajasthan-sarpanch-2026.json>
   seats_index.json  = the live site's /data/seats_index.json (4,827 seats)
   rajasthan-sarpanch-2026.json = the 14,403 Rajasthan gram panchayat results (in the Phase 2 folder, 11 Chunav Plus inner pages/data)
   Prints PASS/FAIL for each case and the time per search. All must PASS. */
const fs = require('fs'), path = require('path');
const SR = require(path.join(__dirname, 'search-rank.js'));
const [, , seatsFile, gpFile] = process.argv;
if (!seatsFile || !gpFile) { console.log('Usage: node search-rank.test.js <seats_index.json> <rajasthan-sarpanch-2026.json>'); process.exit(1); }

const seats = JSON.parse(fs.readFileSync(seatsFile, 'utf8'));
const gps = JSON.parse(fs.readFileSync(gpFile, 'utf8'));
const items = [];
new Set(seats.map(s => s.state)).forEach(st => items.push({ type: 'state', name: st, state: st, slug: 'state:' + st }));
/* a seat that had a by-election: the first result is "old" (the by-election winner sits today) */
const hasBye = new Set(seats.filter(s => /-bye-/.test(s.slug)).map(s => `${s.level}|${s.state}|${s.no}`));
for (const s of seats) {
  const old = !/-bye-/.test(s.slug) && hasBye.has(`${s.level}|${s.state}|${s.no}`);
  const ty = s.level === 'Lok Sabha' ? 'ls' : s.level === 'Assembly' ? 'as' : null;
  if (!ty) continue;
  items.push({ type: ty, name: s.title, state: s.state, slug: s.slug, pop: +s.year || 0, old, sub: `${s.level} · ${s.state}` });
  if (s.leader) items.push({ type: 'leader', name: s.leader, state: s.state, slug: s.slug, pop: ty === 'ls' ? 2 : 1, old, sub: `${ty === 'ls' ? 'MP' : 'MLA'}, ${s.title}` });
}
for (const g of gps) items.push({ type: 'village', name: g.gramPanchayat, state: g.state, slug: g.slug, pop: g.electors || 0, sub: `Sarpanch · ${g.block}, ${g.district}` });
/* the live site also has Telangana villages; one is called Jaipur. Added so the "Jaipur" case tests the real problem */
items.push({ type: 'village', name: 'Jaipur', state: 'Telangana', slug: 'test-telangana-jaipur', pop: 5000, sub: 'Sarpanch · Telangana (test item)' });

const t0 = Date.now(); const idx = SR.build(items); const tb = Date.now() - t0;
const top = (q, o) => SR.search(idx, q, o);
const cases = [
  ['Kotputali (spelling slip)', 'Kotputali', r => r[0].type === 'as' && r[0].name === 'Kotputli'],
  ['Kotputli', 'kotputli', r => r[0].name === 'Kotputli'],
  ['Jaipur: Lok Sabha seat first, not a village', 'Jaipur', r => r[0].type === 'ls' && r[0].name === 'Jaipur' && r.findIndex(x => x.state === 'Telangana') > 0],
  ['Modi: Narendra Modi first', 'Modi', r => r[0].type === 'leader' && r[0].name === 'Narendra Modi'],
  ['Rajasthan: the state first', 'rajasthan', r => r[0].type === 'state'],
  ['Varansi (spelling slip)', 'Varansi', r => r[0].name === 'Varanasi' && r[0].type === 'ls'],
  ['Gangangar (spelling slip)', 'Gangangar', r => /^Ganganagar/.test(r[0].name)],
  ['Behror', 'Behror', r => r[0].type === 'as' && r[0].name === 'Behror'],
  ['Rahul Gandhi: his seat today (Rae Bareli) first', 'rahul gandhi', r => r[0].type === 'leader' && r[0].name === 'Rahul Gandhi' && r[0].state === 'Uttar Pradesh'],
  ['Wayanad: the by-election winner first', 'Wayanad', r => r[0].type === 'ls' && !r[0].old && /-bye-/.test(r[0].slug)],
  ['Bornari (village)', 'Bornari', r => r[0].type === 'village' && r[0].name === 'Bornari'],
  ['Rampura: at most 5 villages', 'Rampura', r => r.filter(x => x.type === 'village').length <= 5 && r.length > 0],
  ['Amethi: Lok Sabha before Assembly', 'Amethi', r => r[0].type === 'ls' && r[1] && r[1].type === 'as'],
  ['Hansraj: both MLAs called Hansraj on top', 'Hansraj', r => r.slice(0, 2).every(x => x.type === 'leader' && /^Hansraj /.test(x.name))],
  ['Patel: leaders before places', 'Patel', r => r[0].type === 'leader'],
  ['Kota: the Kota seat first', 'Kota', r => r[0].name === 'Kota' && r[0].type === 'ls'],
  ['State filter keeps only that state', 'Rampura', r => r.every(x => x.state === 'Rajasthan'), { state: 'rajasthan' }],
];
let pass = 0, ms = 0;
for (const [label, q, ok, o] of cases) {
  const a = Date.now(); const r = top(q, o); ms += Date.now() - a;
  const good = r.length > 0 && ok(r); if (good) pass++;
  console.log(`${good ? 'PASS' : 'FAIL'}  ${label.padEnd(44)} "${q}" -> ${r.slice(0, 3).map(x => `${x.name} [${x.type}${x.state && x.type !== 'state' ? ', ' + x.state : ''}]`).join(' | ')}`);
}
console.log(`\n${pass}/${cases.length} passed · ${items.length.toLocaleString()} items · index built in ${tb} ms · ${(ms / cases.length).toFixed(1)} ms per search`);
process.exit(pass === cases.length ? 0 : 1);
