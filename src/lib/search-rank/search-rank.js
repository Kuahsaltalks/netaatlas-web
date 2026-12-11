/* Chunav Plus — search ranking (Phase 4, task P4-4). Reference code: plain JavaScript, no libraries.
   Works in the browser and in Node (the live /api/search can use the same file).

   What it fixes:
   1. Spelling slips find the right place: "Kotputali" -> Kotputli, "Varansi" -> Varanasi, "Gangangar" -> Ganganagar.
   2. For the same name, the order is: State > Lok Sabha seat > Assembly seat > Leader > Village.
      So "Jaipur" shows the Jaipur Lok Sabha seat first, not a village called Jaipur in another state.
   3. Leaders by surname: "Modi" -> Narendra Modi (Varanasi) first, even though Rajasthan has villages called Modi.

   How to use:
     const idx = SearchRank.build(items);          // once, when the data loads
     const hits = SearchRank.search(idx, 'kotputali', {limit: 12, state: 'rajasthan'});
   An item is {type, name, state, slug, sub, pop}:
     type: 'state' | 'ls' | 'as' | 'leader' | 'village'
     name: what people type (seat name, leader name, gram panchayat name)
     pop:  a tie-breaker, bigger first (for example voters; for seats the year)
     old:  true when a later by-election replaced this result (Wayanad 2024: Rahul Gandhi -> Priyanka Gandhi Vadra).
           Old results still show, just below the current ones.
*/
(function (root) {
  'use strict';

  /* lower case, no accents, no "(SC)/(ST)", only letters/numbers and single spaces */
  function norm(s) {
    return String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
      .replace(/\((sc|st)\)/g, ' ').replace(/[^a-z0-9ऀ-ॿ]+/g, ' ').trim().replace(/\s+/g, ' ');
  }

  /* "sound skeleton": the consonants only, with common Indian spelling variants made equal.
     Kotputali and Kotputli -> "ktptl"; Varanasi and Varansi -> "vrns"; Ganganagar and Gangangar -> "gngngr". */
  function skel(s) {
    let x = norm(s).replace(/ /g, '');
    x = x.replace(/ph/g, 'f').replace(/([kgcjtdb])h/g, '$1').replace(/sh/g, 's').replace(/w/g, 'v')
         .replace(/z/g, 'j').replace(/q/g, 'k').replace(/x/g, 'ks').replace(/ck/g, 'k');
    const first = x.charAt(0);
    x = first + x.slice(1).replace(/[aeiouy]/g, '');
    return x.replace(/(.)\1+/g, '$1');
  }

  /* edit distance, stops early once it is over max */
  function dist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i]; let best = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }

  /* same-name order: state first, then Lok Sabha, Assembly, leader, village */
  const TYPE = { state: 6, ls: 5, as: 4, leader: 3, village: 0 };

  function build(items) {
    return items.map(it => {
      const n = norm(it.name);
      return Object.assign({}, it, { _n: n, _w: n.split(' '), _s: skel(it.name), _t: TYPE[it.type] || 0 });
    });
  }

  /* how well one item matches: 0 = no match. Higher is better. */
  function match(it, q, qs) {
    if (it._n === q) return 100;                                  // exact
    if (it.type === 'leader' && it._w.length > 1 && it._w[it._w.length - 1] === q) return 95;   // surname: "modi" -> "narendra modi"
    if (it._n.startsWith(q)) return 90;                           // "jaipur" -> "jaipur rural"
    if (q.length >= 2 && it._w.some(w => w.startsWith(q))) return 80;      // "modi" -> "narendra modi"
    if (q.length >= 3 && it._n.includes(q)) return 70;
    if (qs.length >= 3) {
      if (it._s === qs) return 85;                                // "kotputali" -> "kotputli"
      if (qs.length >= 4 && it._s.startsWith(qs)) return 60;
    }
    if (q.length >= 4) {                                          // one slip (two for long names)
      const max = q.length >= 8 ? 2 : 1;
      if (dist(q, it._n, max) <= max) return 55;
      if (it._w.length > 1 && it._w.some(w => w.length >= 4 && dist(q, w, max) <= max)) return 50;
    }
    return 0;
  }

  function search(idx, query, opt) {
    opt = opt || {};
    const q = norm(query), qs = skel(query), limit = opt.limit || 12, perVillage = opt.villages || 5;
    if (!q) return [];
    const hits = [];
    for (const it of idx) {
      if (opt.state && it.state && norm(it.state) !== norm(opt.state).replace(/-/g, ' ')) continue;
      const m = match(it, q, qs);
      /* a village never jumps above a seat or leader that also matches well ("Modi" village vs Narendra Modi) */
      if (m) hits.push({ it, score: m * 10 + it._t - (it.type === 'village' ? 60 : 0) - (it.old ? 20 : 0) });
    }
    hits.sort((a, b) => b.score - a.score || (b.it.pop || 0) - (a.it.pop || 0) || a.it._n.localeCompare(b.it._n));
    /* many villages share a name (23 called Rampura in Rajasthan): keep only a few so seats are not pushed out */
    const out = []; let v = 0;
    for (const h of hits) {
      if (h.it.type === 'village' && ++v > perVillage) continue;
      out.push(Object.assign({ score: h.score }, strip(h.it)));
      if (out.length >= limit) break;
    }
    return out;
  }

  function strip(it) { const o = {}; for (const k in it) if (k[0] !== '_') o[k] = it[k]; return o; }

  const api = { norm, skel, dist, build, search, TYPE };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.SearchRank = api;
})(typeof self !== 'undefined' ? self : this);
