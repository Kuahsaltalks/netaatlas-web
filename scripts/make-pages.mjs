// Chunav Plus page maker (fix pack, 4 Dec 2026)
// Runs AFTER `vite build`. Gives every page its own real HTML file, so Google,
// Bing and WhatsApp see a title, a description, a share card and readable text
// instead of one empty page. The React app still loads and takes over as before.
//
//   package.json  ->  "build": "vite build && node scripts/make-pages.mjs"
//
// Settings (optional, as environment variables on the computer that runs the build):
//   SITE_URL  default https://chunavplus.com
//   DIST_DIR  default dist
import fs from "node:fs";
import path from "node:path";

const DIST = process.env.DIST_DIR || "dist";
const SITE = (process.env.SITE_URL || "https://chunavplus.com").replace(/\/$/, "");
const CARD = `${SITE}/og/chunav-plus-card.jpg`;
const BRAND = "Chunav Plus";

const read = (p) => JSON.parse(fs.readFileSync(path.join(DIST, p), "utf8"));
const template = fs.readFileSync(path.join(DIST, "index.html"), "utf8");
const meta = read("data/meta.json");
const seats = read("data/seats_index.json");
const mps = read("data/sansad.json").mps;
const mlas = read("data/mlas.json").mlas;
const states = Object.values(read("data/states_summary.json"));
const UPDATED = meta.generatedAt; // ISO time of the last data refresh
const CHECKED = meta.checkedLabel || ""; // e.g. "Verified 03 Dec 2026"
const n = (x) => Number(x).toLocaleString("en-IN");
const cnt = (x, one, many) => `${n(x)} ${Number(x) === 1 ? one : many}`; // "1 MP", "80 MPs"
const seatsOf = (s) => [s.lsSeats ? cnt(s.lsSeats, "MP", "MPs") : "", s.vsSeats ? cnt(s.vsSeats, "MLA", "MLAs") : ""].filter(Boolean).join(", ");

// ---------- small helpers ----------
const esc = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const cut = (s, max) => {
  if (s.length <= max) return s;
  return s.slice(0, max - 1).replace(/[\s,;:·|-]+[^\s]*$/, "").trimEnd() + "…";
};
// first candidate that fits wins; otherwise the last one is cut to fit
const fit = (max, ...c) => c.find((x) => x && x.length <= max) || cut(c[c.length - 1], max);
const won = (m) => String(m || "").replace(/^\+/, "").trim(); // "+24,396 votes" -> "24,396 votes"
const levelName = (l) => (l === "Lok Sabha" ? "Lok Sabha" : l === "Assembly" ? "Vidhan Sabha" : l);
const stateBySlug = Object.fromEntries(states.map((s) => [s.stateSlug, s]));

// ---------- one page = head tags + readable body ----------
const pages = [];
function page({ url, title, desc, h1, body, crumbs = [], noindex = false, canonical }) {
  pages.push({ url, title: fit(60, title), desc: cut(desc, 155), h1, body, crumbs, noindex, canonical });
}

function headTags(p) {
  const abs = SITE + (p.url === "/" ? "/" : p.url);
  const canon = p.canonical ? SITE + p.canonical : abs;
  const graph = [
    {
      "@type": "WebPage",
      name: p.title,
      description: p.desc,
      url: canon,
      inLanguage: "en-IN",
      dateModified: UPDATED,
      isPartOf: { "@type": "WebSite", name: BRAND, url: SITE + "/" },
    },
  ];
  if (p.crumbs.length) {
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [{ name: "Home", url: "/" }, ...p.crumbs].map((c, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: c.name,
        item: SITE + (c.url === "/" ? "/" : c.url),
      })),
    });
  }
  const ld = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
  return [
    `<title>${esc(p.title)}</title>`,
    `<meta name="description" content="${esc(p.desc)}" />`,
    `<link rel="canonical" href="${esc(canon)}" />`,
    `<meta name="robots" content="${p.noindex ? "noindex,follow" : "index,follow,max-image-preview:large"}" />`,
    `<meta name="theme-color" content="#13233A" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${BRAND}" />`,
    `<meta property="og:locale" content="en_IN" />`,
    `<meta property="og:title" content="${esc(p.title)}" />`,
    `<meta property="og:description" content="${esc(p.desc)}" />`,
    `<meta property="og:url" content="${esc(canon)}" />`,
    `<meta property="og:image" content="${CARD}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${BRAND}: every MP, MLA and sarpanch result" />`,
    `<meta property="article:modified_time" content="${UPDATED}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<script type="application/ld+json">${ld}</script>`,
  ].join("\n    ");
}

const PRE_CSS =
  "<style>.cp-pre{max-width:760px;margin:0 auto;padding:24px 16px;font:16px/1.55 system-ui,sans-serif;color:#13233A}" +
  ".cp-pre h1{font-size:26px;line-height:1.25;margin:8px 0 12px}.cp-pre a{color:#C8501F}" +
  ".cp-pre table{border-collapse:collapse;width:100%;margin:12px 0}.cp-pre td,.cp-pre th{border-bottom:1px solid #E5DFD3;padding:6px 8px;text-align:left}" +
  ".cp-pre nav,.cp-pre .cp-upd{font-size:14px;color:#5b6676}.cp-pre ul{padding-left:18px}</style>";

function bodyHtml(p) {
  const crumbs = [{ name: "Home", url: "/" }, ...p.crumbs]
    .map((c) => `<a href="${esc(c.url)}">${esc(c.name)}</a>`)
    .join(" › ");
  return (
    PRE_CSS +
    `<main class="cp-pre"><nav>${crumbs}</nav><h1>${esc(p.h1 || p.title)}</h1>${p.body}` +
    `<p class="cp-upd">${esc(CHECKED)} · updated <time datetime="${UPDATED}">${UPDATED.slice(0, 10)}</time></p></main>`
  );
}

const strip = (html) =>
  html
    .replace(/<title>[\s\S]*?<\/title>\s*/i, "")
    .replace(/<meta\s+name="(?:description|robots|theme-color)"[\s\S]*?>\s*/gi, "")
    .replace(/<meta\s+(?:property|name)="(?:og:|twitter:|article:)[^"]*"[^>]*>\s*/gi, "")
    .replace(/<link\s+rel="canonical"[^>]*>\s*/gi, "")
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/gi, "");
const BASE = strip(template);
if (!BASE.includes('<div id="root"></div>')) throw new Error('make-pages needs a fresh dist/index.html: run it straight after vite build ("vite build && node scripts/make-pages.mjs").');

function render(p) {
  return BASE.replace("</head>", `    ${headTags(p)}\n  </head>`).replace(
    '<div id="root"></div>',
    `<div id="root">${bodyHtml(p)}</div>`
  );
}

// ---------- the pages ----------
const T = { mps: meta.totalSittingMps, mlas: meta.totalMlas, sarpanch: meta.localSarpanchRecords, assemblies: meta.assemblyStatesCovered };
const stateLinks = states
  .slice()
  .sort((a, b) => a.state.localeCompare(b.state))
  .map((s) => `<li><a href="/state/${s.stateSlug}">${esc(s.state)}</a> (${seatsOf(s)})</li>`)
  .join("");

page({
  url: "/",
  title: `${BRAND} — who is your Sarpanch, MLA and MP?`,
  desc: `Who won your seat? ${n(T.mps)} MPs, ${n(T.mlas)} MLAs and ${n(T.sarpanch)} sarpanch results with winner, party, margin and the official ECI or SEC source.`,
  h1: `${BRAND}: every MP, MLA and sarpanch result`,
  body: `<p>${n(T.mps)} sitting MPs, ${n(T.mlas)} MLAs from ${T.assemblies} assemblies and ${n(T.sarpanch)} sarpanch results, each linked to its official source.</p><h2>Find your state</h2><ul>${stateLinks}</ul>`,
});

const simple = [
  ["/sansad", `All ${T.mps} Lok Sabha MPs 2024: party, seat, margin`, `List of all ${T.mps} sitting Lok Sabha MPs elected in 2024 with seat, state, party, winning margin, vote share and declared cases.`, "Sansad"],
  ["/netas", `Find your neta: ${n(T.mps)} MPs and ${n(T.mlas)} MLAs`, `Search ${n(T.mps)} MPs and ${n(T.mlas)} MLAs by name, seat, state or party. Each profile shows the winning margin, votes and the official source.`, "Netas"],
  ["/elections", `Election results: Lok Sabha 2024 and ${T.assemblies} assemblies`, `Lok Sabha 2024 and ${T.assemblies} Vidhan Sabha results seat by seat: winner, party and margin, checked against ECI records.`, "Elections"],
  ["/panchayat", `Sarpanch results: ${n(T.sarpanch)} gram panchayats`, `${n(T.sarpanch)} sarpanch results from Rajasthan and Telangana with the winner and margin, from State Election Commission records.`, "Panchayat"],
  ["/villages", "Village search: find your sarpanch result", `Search your village or gram panchayat to see the sarpanch result, margin and source. ${n(T.sarpanch)} results so far.`, "Villages"],
  ["/methodology", `How ${BRAND} checks every result`, `Where our data comes from (ECI, SEC, Sansad, LGD), how vote totals are checked before publishing, and how to report a correction.`, "Methodology"],
  ["/disclaimer", `Disclaimer | ${BRAND}`, `${BRAND} is an independent website, not run by any election commission, government or party. Every result links to its official source.`, "Disclaimer"],
  ["/privacy", `Privacy Policy | ${BRAND}`, `No accounts and no personal details needed. What is saved on your device, what the server logs, and your rights under the DPDP Act, 2023.`, "Privacy"],
  ["/terms", `Terms of Use | ${BRAND}`, `The rules for using ${BRAND}: sharing and quoting figures, no official status, and how to reach the Grievance Officer.`, "Terms"],
  ["/corrections", `Corrections log | ${BRAND}`, `Mistakes we found on ${BRAND}, when we fixed them and how to report an error with the official document.`, "Corrections"],
];
for (const [url, title, desc, name] of simple) {
  page({ url, title, desc, crumbs: [{ name, url }], body: `<p>${esc(desc)}</p><h2>Browse by state</h2><ul>${stateLinks}</ul>` });
}
// app aliases: real pages, but Google is told the main address
page({ url: "/en", canonical: "/", title: `${BRAND}: every MP, MLA and sarpanch result`, desc: pages[0].desc, body: `<ul>${stateLinks}</ul>` });
page({ url: "/en/india/sansad-list", canonical: "/sansad", title: simple[0][1], desc: simple[0][2], crumbs: [{ name: "Sansad", url: "/sansad" }], body: `<p>${esc(simple[0][2])}</p>` });

// states
for (const s of states) {
  const own = seats.filter((x) => x.stateSlug === s.stateSlug);
  const ls = own.filter((x) => x.level === "Lok Sabha");
  const vs = own.filter((x) => x.level === "Assembly");
  const li = (x) => `<li><a href="/seat/${x.slug}">${esc(x.title)}</a>: ${esc(x.leader)} (${esc(x.party)}), won by ${esc(won(x.margin))}</li>`;
  page({
    url: `/state/${s.stateSlug}`,
    title: fit(60, `${s.state} election results: ${seatsOf(s)}`, `${s.state} election results`),
    desc: `${s.state}: ${cnt(s.lsSeats, "Lok Sabha seat", "Lok Sabha seats")}${s.vsSeats ? ` and ${cnt(s.vsSeats, "Vidhan Sabha seat", "Vidhan Sabha seats")}` : ""} with winner, party, margin and the official source.${s.latestAssemblyYear ? ` Latest assembly election: ${s.latestAssemblyYear}.` : ""}`,
    crumbs: [{ name: s.state, url: `/state/${s.stateSlug}` }],
    body:
      (ls.length ? `<h2>Lok Sabha seats</h2><ul>${ls.map(li).join("")}</ul>` : "") +
      (vs.length ? `<h2>Vidhan Sabha seats</h2><ul>${vs.map(li).join("")}</ul>` : ""),
  });
}

// seats (full record from data/states/<state>.json when it is there: all candidates, turnout, source)
const stateCache = {};
function fullSeat(stateSlug, slug) {
  if (!(stateSlug in stateCache)) {
    const f = path.join(DIST, "data", "states", `${stateSlug}.json`);
    stateCache[stateSlug] = fs.existsSync(f)
      ? Object.fromEntries((JSON.parse(fs.readFileSync(f, "utf8")).seats || []).map((r) => [r.slug, r]))
      : {};
  }
  return stateCache[stateSlug][slug];
}
const row = (k, v) => (v === undefined || v === null || v === "" ? "" : `<tr><th>${k}</th><td>${esc(v)}</td></tr>`);
function seatExtra(full) {
  if (!full) return { rows: "", more: "", desc: "" };
  const rows =
    row("Total votes", full.totalVotes) + row("Electors", full.electors) + row("Turnout", full.turnout) +
    row("Margin %", full.marginPct) + row("Candidates", full.totalCandidates) + row("Source", full.sourceName);
  const c = full.candidates || [];
  const more = c.length
    ? `<h2>Votes by candidate</h2><table><tr><th>#</th><th>Candidate</th><th>Party</th><th>Votes</th><th>Share</th></tr>` +
      c.map((k) => `<tr><td>${esc(k.rank)}</td><td>${esc(k.name)}</td><td>${esc(k.party)}</td><td>${esc(k.votes)}</td><td>${k.share == null ? "" : esc(k.share + "%")}</td></tr>`).join("") +
      `</table>`
    : "";
  const desc = [full.turnout ? `Turnout ${full.turnout}.` : "", full.totalCandidates ? `${full.totalCandidates} candidates.` : ""].filter(Boolean).join(" ");
  return { rows, more, desc };
}
for (const x of seats) {
  const ex = seatExtra(fullSeat(x.stateSlug, x.slug));
  const st = stateBySlug[x.stateSlug]?.state || x.state;
  const lv = levelName(x.level);
  const place = x.title.replace(/\s*[–—-]\s*Sarpanch$/i, "");
  page({
    url: `/seat/${x.slug}`,
    title: fit(
      60,
      `${place} ${x.year}: ${x.leader} (${x.party}) won by ${won(x.margin)}`,
      `${place} ${x.year}: ${x.leader} won by ${won(x.margin)}`,
      `${place} ${x.year} result: ${x.leader}`
    ),
    desc: `${place} (${st}) ${lv} ${x.year} result: ${x.leader} of ${x.party} won by ${won(x.margin)}. ${ex.desc || `Seat no. ${x.no}.`} Official source linked.`,
    h1: `${place} ${lv} ${x.year} result`,
    crumbs: [
      { name: st, url: `/state/${x.stateSlug}` },
      { name: place, url: `/seat/${x.slug}` },
    ],
    body:
      `<p><strong>${esc(x.leader)}</strong> (${esc(x.party)}) won ${esc(place)} in ${esc(x.year)} by <strong>${esc(won(x.margin))}</strong>.</p>` +
      `<table><tr><th>Seat</th><td>${esc(place)} (no. ${esc(x.no)})</td></tr><tr><th>State</th><td><a href="/state/${x.stateSlug}">${esc(st)}</a></td></tr>` +
      `<tr><th>House</th><td>${esc(lv)}</td></tr><tr><th>Year</th><td>${esc(x.year)}</td></tr><tr><th>Winner</th><td>${esc(x.leader)}</td></tr>` +
      `<tr><th>Party</th><td>${esc(x.party)}</td></tr><tr><th>Margin</th><td>${esc(won(x.margin))}</td></tr>${ex.rows}</table>${ex.more}`,
  });
}

// netas (MPs + MLAs)
const netaRow = (k, v) => (v === undefined || v === null || v === "" || v === "—" ? "" : `<tr><th>${k}</th><td>${esc(v)}</td></tr>`);
for (const m of mps) {
  page({
    url: `/neta/${m.id}`,
    title: fit(60, `${m.name}, ${m.party} MP, ${m.seat}: won by ${won(m.margin)}`, `${m.name}, ${m.party} MP for ${m.seat}`, `${m.name}, MP for ${m.seat}`),
    desc: `${m.name} (${m.partyFull || m.party}) is the MP for ${m.seat}, ${m.state}. Won in 2024 by ${won(m.margin)} with ${m.votes} votes (${m.voteShare}). Cases declared: ${m.declaredCases ?? "n/a"}.`,
    h1: `${m.name}, MP for ${m.seat}`,
    crumbs: [
      { name: m.state, url: `/state/${m.stateSlug}` },
      { name: m.name, url: `/neta/${m.id}` },
    ],
    body:
      `<table>${netaRow("Seat", `${m.seat}, ${m.state}`)}${netaRow("Party", m.partyFull || m.party)}${netaRow("Margin (2024)", won(m.margin))}` +
      `${netaRow("Votes", m.votes)}${netaRow("Vote share", m.voteShare)}${netaRow("Turnout", m.turnout)}${netaRow("Terms", m.noOfTerms)}` +
      `${netaRow("Education", m.qualification)}${netaRow("Profession", m.profession)}${netaRow("Cases declared", m.declaredCases)}</table>` +
      (m.affidavitUrl ? `<p><a href="${esc(m.affidavitUrl)}" rel="nofollow">Affidavit summary (source)</a></p>` : ""),
  });
}
for (const m of mlas) {
  page({
    url: `/neta/${m.id}`,
    title: fit(60, `${m.name}, ${m.party} MLA, ${m.seat}: won by ${won(m.margin)}`, `${m.name}, ${m.party} MLA for ${m.seat}`, `${m.name}, MLA for ${m.seat}`),
    desc: `${m.name} (${m.party}) is the ${m.status || "MLA"} for ${m.seat}, ${m.state}. Won in ${m.year} by ${won(m.margin)} with ${m.votes} votes (${m.voteShare}).`,
    h1: `${m.name}, MLA for ${m.seat}`,
    crumbs: [
      { name: m.state, url: `/state/${m.stateSlug}` },
      { name: m.name, url: `/neta/${m.id}` },
    ],
    body:
      `<table>${netaRow("Seat", `${m.seat}, ${m.state}`)}${netaRow("Party", m.party)}${netaRow(`Margin (${m.year})`, won(m.margin))}` +
      `${netaRow("Votes", m.votes)}${netaRow("Vote share", m.voteShare)}${netaRow("Turnout", m.turnout)}</table>` +
      (m.seatSlug ? `<p><a href="/seat/${esc(m.seatSlug)}">Full seat result</a></p>` : ""),
  });
}

// ---------- write ----------
const outFile = (url) => (url === "/" ? path.join(DIST, "index.html") : path.join(DIST, url.replace(/^\//, "") + ".html"));
const seen = new Set();
for (const p of pages) {
  if (seen.has(p.url)) continue; // first one wins if an id repeats
  seen.add(p.url);
  const f = outFile(p.url);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, render(p));
}

// real "not found" page (.htaccess "ErrorDocument 404 /404.html" serves it with status 404)
fs.writeFileSync(
  path.join(DIST, "404.html"),
  render({ url: "/404", title: `Page not found | ${BRAND}`, desc: "This page does not exist. Search for your MP, MLA or sarpanch instead.", h1: "Page not found", body: `<p><a href="/">Go to the home page</a> or <a href="/netas">search for your neta</a>.</p>`, crumbs: [], noindex: true })
);

// sitemap(s): max 45,000 addresses per file
const day = UPDATED.slice(0, 10);
const urls = [...seen].filter((u) => !["/en", "/en/india/sansad-list"].includes(u));
const chunks = [];
for (let i = 0; i < urls.length; i += 45000) chunks.push(urls.slice(i, i + 45000));
const urlset = (list) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  list.map((u) => `<url><loc>${esc(SITE + (u === "/" ? "/" : u))}</loc><lastmod>${day}</lastmod></url>`).join("\n") +
  `\n</urlset>\n`;
if (chunks.length === 1) {
  fs.writeFileSync(path.join(DIST, "sitemap.xml"), urlset(chunks[0]));
} else {
  chunks.forEach((c, i) => fs.writeFileSync(path.join(DIST, `sitemap-${i + 1}.xml`), urlset(c)));
  fs.writeFileSync(
    path.join(DIST, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      chunks.map((_, i) => `<sitemap><loc>${SITE}/sitemap-${i + 1}.xml</loc><lastmod>${day}</lastmod></sitemap>`).join("\n") +
      `\n</sitemapindex>\n`
  );
}

// robots.txt: everyone may read the site (Google, Bing, ChatGPT search ...), not the API
fs.writeFileSync(
  path.join(DIST, "robots.txt"),
  `# ${BRAND}: search engines and AI answer bots are welcome\nUser-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`
);

const long = pages.filter((p) => p.title.length > 60 || p.desc.length > 155).length;
console.log(`make-pages: ${seen.size} pages, ${urls.length} in sitemap, ${long} over length limits, site ${SITE}`);
