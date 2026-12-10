// Makes the sarpanch result files for the website from data/sarpanch/*.json.gz (phase 2, SP-G0 to SP-G10).
//   /data/panchayat/<state>.json             summary: totals, districts with their blocks, who could stand, the first 20 results
//   /data/panchayat/<state>-index.json       every result in short form, loaded only for search, filters and sorting
//   /data/panchayat/<state>/<district>.json  every full result of one district, with the earlier result where we have it
// Every number is counted here from the records. Nothing is typed by hand.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const OUT = 'public/data/panchayat';
const read = (f) => JSON.parse(zlib.gunzipSync(fs.readFileSync(`data/sarpanch/${f}.json.gz`)).toString('utf8'));
const write = (f, o) => {
  fs.mkdirSync(path.dirname(`${OUT}/${f}`), { recursive: true });
  fs.writeFileSync(`${OUT}/${f}.json`, JSON.stringify(o));
};
const objects = ({ f, r }) => r.map((row) => Object.fromEntries(f.map((k, i) => [k, row[i]])));
export const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
const co = new Intl.Collator('en').compare;
const byPlace = (a, b) => co(a.d, b.d) || co(a.bl, b.bl) || co(a.gp, b.gp);
const CLOSE = 50;

fs.rmSync(OUT, { recursive: true, force: true });
const CATS = ['gen', 'obc', 'sc', 'st'];
const log = [];

function build(state, name, src, previous) {
  const rows = objects(src).sort(byPlace);
  const prev = new Map(previous.map((p) => [p.slug, p]));
  const prefix = `local-${src.year}-${state}-`;
  const districts = [];
  const blocks = []; // [district number, block name, results]
  for (const r of rows) {
    if (districts.at(-1)?.name !== r.d) districts.push({ name: r.d, slug: slugify(r.d), n: 0, blocks: [] });
    const d = districts.at(-1);
    d.n++;
    if (d.blocks.at(-1)?.[0] !== r.bl) {
      d.blocks.push([r.bl, 0]);
      blocks.push([districts.length - 1, r.bl]);
    }
    d.blocks.at(-1)[1]++;
    r.b = blocks.length - 1;
    // flag: 1 unopposed, 2 SEC's numbers don't fit (runner-up above winner), 3 no votes in our data
    const badRu = String(r.bad || '').split(' ').includes('rv');
    r.mg = !r.uo && !badRu && r.v != null && r.rv != null ? r.v - r.rv : null;
    r.flag = r.uo ? 1 : badRu ? 2 : r.v == null ? 3 : 0;
  }
  const short = (r) => [
    r.slug.slice(prefix.length),
    r.gp,
    r.b,
    CATS.indexOf(r.c),
    r.w,
    r.win,
    r.ru || '',
    r.mg,
    r.flag,
    prev.get(r.slug) && prev.get(r.slug).gp !== r.gp ? prev.get(r.slug).gp : '',
  ];
  const votes = rows.some((r) => r.v != null);
  const cat = Object.fromEntries(CATS.map((c) => [c, [0, 1].map((w) => rows.filter((r) => r.c === c && r.w === w).length)]));
  write(state, {
    state: name,
    slug: state,
    year: src.year,
    checked: src.checked,
    prefix,
    n: rows.length,
    waiting: src.waiting || [],
    districts,
    cat,
    women: rows.filter((r) => r.w).length,
    votes,
    unopposed: votes ? rows.filter((r) => r.uo).length : null,
    close: votes ? rows.filter((r) => r.mg !== null && r.mg <= CLOSE).length : null,
    ties: votes ? rows.filter((r) => r.mg === 0).length : null,
    blocks,
    first: rows.slice(0, 20).map(short),
  });
  write(`${state}-index`, { blocks, r: rows.map(short) });

  const pf = ['y', 'when', 'd', 'bl', 'gp', 'c', 'w', 'win', 'v', 'ru', 'mg', 'uo', 'u'];
  const f = votes
    ? ['slug', 'bl', 'gp', 'c', 'w', 'win', 'v', 'ru', 'rv', 'el', 'pol', 'val', 'rej', 'nc', 'nota', 'uo', 'bad', 'u']
    : ['slug', 'bl', 'gp', 'c', 'w', 'win'];
  for (const d of districts) {
    const own = rows.filter((r) => r.d === d.name);
    write(`${state}/${d.slug}`, {
      district: d.name,
      checked: src.checked,
      f,
      r: own.map((r) => f.map((k) => r[k])),
      pf,
      p: Object.fromEntries(own.filter((r) => prev.has(r.slug)).map((r) => [r.slug, pf.map((k) => prev.get(r.slug)[k])])),
    });
  }
  log.push(`${name} ${rows.length} results in ${districts.length} districts, ${blocks.length} blocks, ${prev.size} with an earlier result`);
}

build('rajasthan', 'Rajasthan', read('rajasthan-2026'), objects(read('rajasthan-previous')));
build('telangana', 'Telangana', read('telangana-2019'), []);
console.log(`panchayat: ${log.join('; ')}`);
