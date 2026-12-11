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
const { mps, vacantSeats } = read("data/sansad.json");
const mlas = read("data/mlas.json").mlas;
const states = Object.values(read("data/states_summary.json"));
const HOUSE_SIZE = { meghalaya: 60 }; // official size where one result is still missing (same as src/data/assemblies.ts)
const homeStates = Object.fromEntries(read("data/home.json").states.map((s) => [s.slug, s])); // latest result per seat, by party
const CM_CREDITS = read("data/cm_credits.json");
const UPDATED = meta.generatedAt; // ISO time of the last data refresh
const CHECKED = meta.checkedLabel || ""; // e.g. "Verified 03 Dec 2026"
const n = (x) => Number(x).toLocaleString("en-IN");
const cnt = (x, one, many) => `${n(x)} ${Number(x) === 1 ? one : many}`; // "1 MP", "80 MPs"
const seatsOf = (s) => [s.lsSeats ? (LANG === "hi" ? `${n(s.lsSeats)} सांसद` : cnt(s.lsSeats, "MP", "MPs")) : "", s.vsSeats ? (LANG === "hi" ? `${n(s.vsSeats)} विधायक` : cnt(s.vsSeats, "MLA", "MLAs")) : ""].filter(Boolean).join(", ");

// ---------- small helpers ----------
const esc = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const cut = (s, max) => {
  if (s.length <= max) return s;
  return s.slice(0, max - 1).replace(/[\s,;:·|-]+[^\s]*$/, "").trimEnd() + "…";
};
// first candidate that fits wins; otherwise the last one is cut to fit
const fit = (max, ...c) => c.find((x) => x && x.length <= max) || cut(c[c.length - 1], max);

// ---------- two languages, one page list (handoff Part E) ----------
// Hindi names: data/names_hi.json (kept in the repo). A missing name falls back to the English one.
const NAMES_HI = JSON.parse(fs.readFileSync("data/names_hi.json", "utf8"));
const PARTY_SYMBOLS = Object.fromEntries(JSON.parse(fs.readFileSync("src/data/party/party_symbols.json", "utf8")).parties.map((p) => [p.code, p.hi]));
const PARTY_HI = { ...JSON.parse(fs.readFileSync("src/data/party/party_names_hi.json", "utf8")).names, ...PARTY_SYMBOLS };
const ALIAS = { "ShivSena (Uddhav Balasaheb Thackeray)": "SS(UBT)", "Shiv Sena (Uddhav Balasaheb Thackeray)": "SS(UBT)", NPEP: "NPP" };
let LANG = "en"; // set by build()
const hi = () => LANG === "hi";
const tr = (en, h) => (hi() ? h : en);
const href = (url) => (hi() ? (url === "/" ? "/hi" : `/hi${url}`) : url);
// Same tidying as neatName() in src/data/party/index.ts, so page titles match the page ("DR. X" -> "Dr. X").
const neat = (name) =>
  String(name ?? "")
    .replace(/\b(Dr|Adv|Prof|Smt|Er)\.(?=[A-Za-z])/gi, "$1. ")
    .split(/(\s+)/)
    .map((w) => {
      if (/^([A-Z]\.)+[A-Z]?$/.test(w)) return w;
      const l = w.replace(/[^A-Za-z]/g, "");
      const x = l.length >= 2 && l === l.toUpperCase() ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w;
      return /^[A-Za-z]{4,}\.$/.test(x) && !/^(prof|smt|shri|capt|miss|late|engr|mohd|shrimati)\.$/i.test(x) ? x.slice(0, -1) : x;
    })
    .join("");
const person = (name) => (hi() && (NAMES_HI.people[name] || NAMES_HI.candidates[name])) || neat(name);
const seatName = (slug, title) => (hi() && slug && NAMES_HI.seats[slug]) || title;
// Kerala became Keralam on 25 August 2026; the address stays /state/kerala (same names as src/data/stateNamesHi.ts).
const RENAMED = { kerala: "Keralam (Kerala)" };
const stateNm = (slug, name) => (hi() && NAMES_HI.states[slug]) || RENAMED[slug] || name;
// no brackets inside brackets: "Wayanad (Keralam / Kerala)"
const flat = (t) => (t ? t.replace(/\((Keralam|केरलम) \((Kerala|केरल)\)\)/g, "($1 / $2)") : t);
const party = (code) => (hi() ? PARTY_HI[ALIAS[code] || code] || code : ALIAS[code] || code);
const MONTHS = { Jan: "जनवरी", Feb: "फ़रवरी", Mar: "मार्च", Apr: "अप्रैल", May: "मई", Jun: "जून", Jul: "जुलाई", Aug: "अगस्त", Sep: "सितंबर", Oct: "अक्टूबर", Nov: "नवंबर", Dec: "दिसंबर" };
const checked = () => (hi() ? CHECKED.replace(/^Verified\s*/i, "जाँचा गया: ").replace(/\b[A-Z][a-z]{2}\b/g, (m) => MONTHS[m] || m) : CHECKED);
const source = (name) => (!hi() || !name ? name : /State Election Commission/i.test(name) ? "राज्य चुनाव आयोग का आधिकारिक नतीजा" : /ECI|Election Commission/i.test(name) ? "भारत निर्वाचन आयोग का आधिकारिक नतीजा" : name);

// "+24,396 votes" -> "24,396 votes" / "24,396 वोट"; null when there is no number (unopposed or not published)
const votesOf = (m) => {
  const d = String(m || "").match(/[\d,]+/);
  return d ? tr(`${d[0]} ${d[0] === "1" ? "vote" : "votes"}`, `${d[0]} वोट`) : null;
};
const isFemale = (g) => /^f/i.test(String(g || ""));
// "won by 24,396 votes" / "24,396 वोट से जीते"; unopposed winners are never "won by 0 votes" (data rule 4)
const wonBy = (m, g) => {
  const v = votesOf(m);
  if (v) return tr(`won by ${v}`, `${v} से ${isFemale(g) ? "जीतीं" : "जीते"}`);
  if (/unopposed/i.test(String(m))) return tr("elected unopposed", isFemale(g) ? "निर्विरोध चुनी गईं" : "निर्विरोध चुने गए");
  return tr("won", isFemale(g) ? "जीतीं" : "जीते");
};
const marginCell = (m) => votesOf(m) || (/unopposed/i.test(String(m)) ? tr("Elected unopposed", "निर्विरोध") : "—");
const levelName = (l) => (l === "Lok Sabha" ? tr("Lok Sabha", "लोकसभा") : l === "Assembly" ? tr("Vidhan Sabha", "विधानसभा") : tr(l, l === "Panchayat" ? "ग्राम पंचायत" : l));
const stateBySlug = Object.fromEntries(states.map((s) => [s.stateSlug, s]));

// ---------- one page = head tags + readable body ----------
const pages = [];
// longTitle: the inner pages of phase 2 have agreed titles that may be longer than 60 characters (the important words come first).
function page({ url, title, desc, h1, body, crumbs = [], noindex = false, canonical, longTitle = false, checkedOn, about }) {
  pages.push({ lang: LANG, about, lastmod: (checkedOn ? new Date(`${checkedOn} UTC`).toISOString() : UPDATED).slice(0, 10), checked: checkedOn ? tr(`Verified ${checkedOn}`, `जाँचा गया: ${checkedOn.replace(/\b[A-Z][a-z]{2}\b/g, (m) => MONTHS[m] || m)}`) : checked(), url, longTitle, title: flat(longTitle ? title : fit(60, title)), desc: cut(flat(desc), 155), h1: flat(h1), body: flat(body), crumbs, noindex, canonical });
}

function headTags(p) {
  const at = (url, l) => SITE + (l === "hi" ? (url === "/" ? "/hi" : `/hi${url}`) : url);
  const canon = at(p.canonical || p.url, p.lang);
  // Both versions of a page list each other, so Google shows the right one
  const pair = p.noindex || p.canonical ? [] : [["en-IN", "en"], ["hi-IN", "hi"], ["x-default", "en"]].map(([code, l]) => `<link rel="alternate" hreflang="${code}" href="${esc(at(p.url, l))}" />`);
  const graph = [
    {
      "@type": "WebPage",
      name: p.title,
      description: p.desc,
      url: canon,
      inLanguage: p.lang === "hi" ? "hi-IN" : "en-IN",
      dateModified: UPDATED,
      isPartOf: { "@type": "WebSite", name: BRAND, url: SITE + "/" },
      ...(p.about ? { mainEntity: p.about } : {}),
    },
  ];
  // Google takes the name and logo of the whole site from the home page
  if (p.url === "/" && p.lang === "en") {
    graph.push(
      { "@type": "WebSite", name: BRAND, alternateName: ["चुनाव प्लस", "ChunavPlus"], url: SITE + "/", inLanguage: ["en-IN", "hi-IN"] },
      { "@type": "Organization", name: BRAND, url: SITE + "/", logo: SITE + "/icon-512.png" }
    );
  }
  if (p.crumbs.length) {
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [{ name: p.lang === "hi" ? "होम" : "Home", url: "/" }, ...p.crumbs].map((c, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: c.name,
        item: at(c.url, p.lang),
      })),
    });
  }
  const ld = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
  return [
    `<title>${esc(p.title)}</title>`,
    `<meta name="description" content="${esc(p.desc)}" />`,
    `<link rel="canonical" href="${esc(canon)}" />`,
    ...pair,
    `<meta name="robots" content="${p.noindex ? "noindex,follow" : "index,follow,max-image-preview:large"}" />`,
    `<meta name="theme-color" content="#13233A" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${BRAND}" />`,
    `<meta property="og:locale" content="${p.lang === "hi" ? "hi_IN" : "en_IN"}" />`,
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
  ".cp-pre nav,.cp-pre .cp-upd{font-size:14px;color:#5b6676}.cp-pre .cp-menu{line-height:2.2;margin-top:24px}.cp-pre ul{padding-left:18px}</style>";

// The links of the app's footer (src/components/Footer.tsx). Crawlers that do not run the app need them to find their way.
const MENU = [
  ["/", "Home", "होम"],
  ["/panchayat", "Sarpanch results", "सरपंच नतीजे"],
  ["/sansad", "Sitting Lok Sabha MPs", "लोकसभा के मौजूदा सांसद"],
  ["/vidhayak", "All MLAs", "सभी विधायक"],
  ["/elections", "Lok Sabha & assembly results", "लोकसभा और विधानसभा नतीजे"],
  ["/netas", "Find your MP or MLA", "सांसद और विधायक खोजें"],
  ["/villages", "Village & panchayat search", "गाँव और पंचायत खोज"],
  ["/methodology", "Methodology", "तरीका"],
  ["/corrections", "Corrections", "सुधार"],
  ["/disclaimer", "Disclaimer", "अस्वीकरण"],
  ["/privacy", "Privacy", "गोपनीयता"],
  ["/terms", "Terms", "शर्तें"],
];

function bodyHtml(p) {
  const h = p.lang === "hi";
  const to = (url) => (h ? (url === "/" ? "/hi" : `/hi${url}`) : url);
  const crumbs = [{ name: h ? "होम" : "Home", url: "/" }, ...p.crumbs]
    .map((c) => `<a href="${esc(to(c.url))}">${esc(c.name)}</a>`)
    .join(" › ");
  return (
    PRE_CSS +
    `<main class="cp-pre"><nav>${crumbs}</nav><h1>${esc(p.h1 || p.title)}</h1>${p.body}` +
    (p.noindex || p.canonical ? "" : h ? `<p><a href="${esc(p.url)}" hreflang="en-IN" lang="en">Read this page in English</a></p>` : `<p><a href="${esc(p.url === "/" ? "/hi" : `/hi${p.url}`)}" hreflang="hi-IN" lang="hi">यह पेज हिंदी में देखें</a></p>`) +
    `<p class="cp-upd">${esc(p.checked)} · ${h ? "अपडेट" : "updated"} <time datetime="${UPDATED}">${UPDATED.slice(0, 10)}</time></p>` +
    `<nav class="cp-menu">${MENU.map(([url, en, hin]) => `<a href="${to(url)}">${esc(h ? hin : en)}</a>`).join(" · ")}</nav></main>`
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
  return BASE.replace(/<html lang="[^"]*"/, `<html lang="${p.lang === "hi" ? "hi" : "en"}"`).replace("</head>", `    ${headTags(p)}\n  </head>`).replace(
    '<div id="root"></div>',
    `<div id="root">${bodyHtml(p)}</div>`
  );
}

// ---------- the pages ----------
// Sarpanch results (made by scripts/build-panchayat.mjs)
const LOCAL = ["rajasthan", "telangana"].map((st) => {
  const s = read(`data/panchayat/${st}.json`);
  const rows = s.districts.flatMap((d) => {
    const f = read(`data/panchayat/${st}/${d.slug}.json`);
    return f.r.map((r) => ({ ...Object.fromEntries(f.f.map((k, i) => [k, r[i]])), d, prev: f.p[r[0]] ? Object.fromEntries(f.pf.map((k, i) => [k, f.p[r[0]][i]])) : null }));
  });
  return { s, rows };
});
// Hindi district names live in the app; read them from the source so there is only one list.
const DISTRICTS_HI = Object.fromEntries(
  [...fs.readFileSync("src/data/localNamesHi.ts", "utf8").split("const GROUPS")[0].matchAll(/(?:'([^']+)'|\b([A-Z][a-z]+)): '([^']+)'/g)].map((m) => [m[1] || m[2], m[3]])
);
const distNm = (d) => (hi() && DISTRICTS_HI[d]) || d;
const GROUP_NM = { gen: ["Open to all", "सामान्य"], obc: ["OBC", "ओबीसी"], sc: ["SC", "एससी"], st: ["ST", "एसटी"] };
const seatKind = (c, w) => (c === "gen" ? (w ? tr("Reserved for women", "महिलाओं के लिए आरक्षित") : tr("Open to all", "सबके लिए खुली")) : `${tr("Reserved for", "आरक्षित:")} ${GROUP_NM[c][hi() ? 1 : 0]}${w ? tr(" women", " महिला") : ""}`);
/** Same words as the page title in src/pages/LocalSeatPage.tsx; never "won by 0 votes". */
const localMargin = (r) => (r.uo ? null : String(r.bad || "").split(" ").includes("rv") || r.v == null || r.rv == null ? undefined : r.v - r.rv);
const localWon = (r) => {
  const m = localMargin(r);
  if (m === null) return tr("won unopposed", "की निर्विरोध जीत");
  if (m === undefined) return tr("won", "की जीत");
  if (m === 0) return tr("won after a tie", "की जीत, टाई के बाद");
  return tr(`won by ${n(m)} ${m === 1 ? "vote" : "votes"}`, `की जीत, ${n(m)} वोट से`);
};
const T = { mps: meta.totalSittingMps, mlas: meta.totalMlas, sarpanch: LOCAL.reduce((a, L) => a + L.s.n, 0), assemblies: meta.assemblyStatesCovered };

// Who sits for a seat today: address of the seat result -> profile page. Older results of the same seat are not in here.
const NETA_OF = Object.fromEntries([...mps, ...mlas].filter((m) => m.seatSlug).map((m) => [m.seatSlug, m.id]));
const netaLink = (seatSlug, name) => (NETA_OF[seatSlug] ? `<a href="${href(`/neta/${NETA_OF[seatSlug]}`)}">${esc(name)}</a>` : esc(name));
const byState = (list) => list.reduce((o, m) => ((o[m.stateSlug] ||= []).push(m), o), {});
const MPS_IN = byState(mps);
const MLAS_IN = byState(mlas);
const YEAR = CHECKED.match(/\d{4}/)[0]; // "Bihar MLA list 2026": the year the lists were last checked
const shortParty = (c) => (c === "IND" && !hi() ? "Independent" : party(c)); // as partyShort() in the app
/** "BJP 88, JD(U) 85, RJD 25" */
const topParties = (list, k) => Object.entries(list.reduce((o, m) => ((o[m.party] = (o[m.party] || 0) + 1), o), {})).sort((a, b) => b[1] - a[1]).slice(0, k).map(([c, x]) => `${shortParty(c)} ${x}`).join(", ");

// full seat records from data/states/<state>.json: all candidates, turnout, source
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
const isNota = (k) => Boolean(k.isNota) || k.party === "NOTA" || k.party === "OTH / NOTA";
const row = (k, v) => (v === undefined || v === null || v === "" || v === "—" ? "" : `<tr><th>${k}</th><td>${esc(v)}</td></tr>`);

function seatExtra(full) {
  if (!full) return { rows: "", more: "", desc: "", sex: "" };
  const rows =
    row(tr("Total votes", "कुल वोट"), full.totalVotes) + row(tr("Electors", "कुल मतदाता"), full.electors) + row(tr("Turnout", "मतदान प्रतिशत"), full.turnout) +
    row(tr("Margin %", "जीत का अंतर %"), full.marginPct) + row(tr("Candidates", "उम्मीदवार"), full.totalCandidates) + row(tr("Source", "स्रोत"), source(full.sourceName));
  const all = full.candidates || [];
  // Candidates are numbered 1..n by votes; NOTA comes last with no number (data rule 6)
  const c = [...all.filter((k) => !isNota(k)).sort((a, b) => (b.votesNum ?? -1) - (a.votesNum ?? -1)).map((k, i) => ({ ...k, no: i + 1 })), ...all.filter(isNota).map((k) => ({ ...k, no: "", name: tr("NOTA (None of the Above)", "नोटा (इनमें से कोई नहीं)") }))];
  const more = c.length
    ? `<h2>${tr("Votes by candidate", "किस उम्मीदवार को कितने वोट")}</h2><table><tr><th>#</th><th>${tr("Candidate", "उम्मीदवार")}</th><th>${tr("Party", "दल")}</th><th>${tr("Votes", "वोट")}</th><th>${tr("Share", "प्रतिशत")}</th></tr>` +
      c.map((k) => `<tr><td>${k.no}</td><td>${esc(isNota(k) ? k.name : person(k.name))}</td><td>${esc(isNota(k) ? "—" : party(k.party))}</td><td>${esc(k.votes)}</td><td>${k.share == null ? "" : esc(k.share + "%")}</td></tr>`).join("") +
      `</table>`
    : "";
  const desc = [full.turnout && full.turnout !== "—" ? tr(`Turnout ${full.turnout}.`, `मतदान ${full.turnout}।`) : "", full.totalCandidates ? tr(`${full.totalCandidates} candidates.`, `${full.totalCandidates} उम्मीदवार।`) : ""].filter(Boolean).join(" ");
  return { rows, more, desc, sex: all.find((k) => k.isWinner)?.sex || "" };
}

function build(lang) {
  LANG = lang;
  const stateLinks = states
    .slice()
    .sort((a, b) => a.state.localeCompare(b.state))
    .map((s) => `<li><a href="${href(`/state/${s.stateSlug}`)}">${esc(stateNm(s.stateSlug, s.state))}</a> (${seatsOf(s)})</li>`)
    .join("");

  // The home page list also names the Chief Minister (HP15); CM names stay in English on Hindi pages.
  const homeLinks = Object.values(homeStates)
    .sort((a, b) => b.ls - a.ls || a.slug.localeCompare(b.slug))
    .map((s) => `<li><a href="${href(`/state/${s.slug}`)}">${esc(stateNm(s.slug, s.name))}</a> (${seatsOf({ lsSeats: s.ls, vsSeats: s.vs })})${s.cm ? `, ${tr("Chief Minister", "मुख्यमंत्री")}: ${esc(s.cm.n)} (${esc(party(s.cm.p))})` : ""}</li>`)
    .join("");

  page({
    url: "/",
    title: tr(`${BRAND} — who is your Sarpanch, MLA and MP?`, "चुनाव प्लस — आपका सरपंच, विधायक और सांसद कौन है?"),
    desc: tr(
      `Who won your seat? ${n(T.mps)} MPs, ${n(T.mlas)} MLAs and ${n(T.sarpanch)} sarpanch results with winner, party, margin and the official ECI or SEC source.`,
      `आपकी सीट से कौन जीता? ${n(T.mps)} सांसद, ${n(T.mlas)} विधायक और ${n(T.sarpanch)} सरपंच नतीजे — विजेता, दल, जीत का अंतर और सरकारी स्रोत।`
    ),
    h1: tr(`${BRAND}: every MP, MLA and sarpanch result`, "चुनाव प्लस: हर सांसद, विधायक और सरपंच का नतीजा"),
    body: tr(
      `<p>${n(T.mps)} sitting MPs, ${n(T.mlas)} MLAs from ${T.assemblies} assemblies and ${n(T.sarpanch)} sarpanch results, each linked to its official source.</p><h2>Find your state</h2>`,
      `<p>${n(T.mps)} मौजूदा सांसद, ${T.assemblies} विधानसभाओं के ${n(T.mlas)} विधायक और ${n(T.sarpanch)} सरपंच नतीजे, हर नतीजा सरकारी स्रोत के साथ।</p><h2>अपना राज्य चुनें</h2>`
    ) + `<ul>${homeLinks}</ul>`,
  });

  // Every MP by name; MLAs by state (4,122 names would make one very heavy page, each has its own page).
  const mpList = `<h2>${tr("Sitting MPs", "मौजूदा सांसद")}</h2><ul>${[...mps]
    .sort((a, b) => a.state.localeCompare(b.state) || a.constituencyNo - b.constituencyNo)
    .map((m) => `<li><a href="${href(`/neta/${m.id}`)}">${esc(person(m.name))}</a> (${esc(party(m.party))}): ${esc(seatName(m.seatSlug, m.seat))}, ${esc(stateNm(m.stateSlug, m.state))}</li>`)
    .join("")}</ul>`;
  const mlaList = `<h2>${tr("MLAs by state", "राज्य के हिसाब से विधायक")}</h2><ul>${states
    .filter((s) => s.vsSeats)
    .map((s) => `<li><a href="${href(`/vidhayak/${s.stateSlug}`)}">${esc(stateNm(s.stateSlug, s.state))}</a>: ${cnt(MLAS_IN[s.stateSlug].length, tr("MLA", "विधायक"), tr("MLAs", "विधायक"))}</li>`)
    .join("")}</ul>`;
  const mpStates = `<h2>${tr("MPs by state", "राज्य के हिसाब से सांसद")}</h2><ul>${states
    .map((s) => `<li><a href="${href(`/sansad/${s.stateSlug}`)}">${esc(stateNm(s.stateSlug, s.state))}</a>: ${cnt(MPS_IN[s.stateSlug].length, tr("MP", "सांसद"), tr("MPs", "सांसद"))}</li>`)
    .join("")}</ul>`;
  const hubList = LOCAL.map((L) => `<h2><a href="${href(`/panchayat/${L.s.slug}`)}">${esc(stateNm(L.s.slug, L.s.state))} ${L.s.year}</a></h2><ul>${L.s.districts.map((d) => `<li><a href="${href(`/panchayat/${L.s.slug}/${d.slug}`)}">${esc(distNm(d.name))}</a> (${n(d.n)})</li>`).join("")}</ul>`).join("");
  const creditList = `<h2>${tr("Chief Minister photos", "मुख्यमंत्रियों की फ़ोटो")}</h2><ul>${CM_CREDITS.credits
    .map((c) => `<li>${esc(c.n)}, ${esc(stateNm(c.slug, c.place))}: ${esc(c.by)}, ${esc(c.lic)} · <a href="${esc(c.src)}" rel="noopener">Commons</a></li>`)
    .join("")}</ul>`;
  const simple = [
    ["/sansad", tr(`All ${T.mps} Lok Sabha MPs: seat, party, age and declared cases | ${BRAND}`, `लोकसभा के सभी ${T.mps} सांसद: सीट, पार्टी, उम्र और बताए गए केस | ${BRAND}`), tr(`All ${T.mps} sitting Lok Sabha MPs: seat, state, party, age, terms, education, winning margin and court cases as declared by the MP.`, `लोकसभा के सभी ${T.mps} मौजूदा सांसद: सीट, राज्य, दल, उम्र, पढ़ाई, जीत का अंतर और सांसद के अपने हलफ़नामे में बताए केस।`), tr("Lok Sabha MPs", "लोकसभा सांसद"), mpStates + mpList],
    ["/vidhayak", tr(`All ${n(T.mlas)} MLAs: seat, party and how much they won by | ${BRAND}`, `सभी ${n(T.mlas)} विधायक: सीट, पार्टी और जीत का अंतर | ${BRAND}`), tr(`All ${n(T.mlas)} MLAs of ${T.assemblies} Vidhan Sabhas: seat, party, votes, vote share and winning margin. See who holds each assembly and the closest wins.`, `${T.assemblies} विधानसभाओं के सभी ${n(T.mlas)} विधायक: सीट, दल, वोट, वोट हिस्सा और जीत का अंतर। किस विधानसभा में किसका बहुमत है और सबसे करीबी जीत।`), tr("MLAs", "विधायक"), mlaList],
    ["/netas", tr(`Find your neta: ${n(T.mps)} MPs and ${n(T.mlas)} MLAs`, `अपना नेता खोजें: ${n(T.mps)} सांसद, ${n(T.mlas)} विधायक`), tr(`Search ${n(T.mps)} MPs and ${n(T.mlas)} MLAs by name, seat, state or party. Each profile shows the winning margin, votes and the official source.`, `${n(T.mps)} सांसदों और ${n(T.mlas)} विधायकों को नाम, सीट, राज्य या दल से खोजें। हर प्रोफ़ाइल में वोट, जीत का अंतर और सरकारी स्रोत।`), tr("Netas", "नेता")],
    ["/elections", tr(`Election results: Lok Sabha 2024 and ${T.assemblies} assemblies`, `चुनाव नतीजे: लोकसभा 2024 और ${T.assemblies} विधानसभाएँ`), tr(`Lok Sabha 2024 and ${T.assemblies} Vidhan Sabha results seat by seat: winner, party and margin, checked against ECI records.`, `लोकसभा 2024 और ${T.assemblies} विधानसभाओं के सीटवार नतीजे: विजेता, दल और जीत का अंतर, चुनाव आयोग के रिकॉर्ड से मिलाए हुए।`), tr("Elections", "चुनाव")],
    ["/panchayat", tr(`Sarpanch election results: Rajasthan and Telangana | ${BRAND}`, `सरपंच चुनाव के नतीजे: राजस्थान और तेलंगाना | ${BRAND}`), tr(`${n(T.sarpanch)} sarpanch results: every gram panchayat of Rajasthan (Oct-Nov 2026) and Telangana (2019), with the winner, the margin and who could stand.`, `${n(T.sarpanch)} सरपंच नतीजे: राजस्थान (अक्टूबर-नवंबर 2026) और तेलंगाना (2019) की हर ग्राम पंचायत, विजेता, जीत का अंतर और आरक्षण के साथ।`), tr("Sarpanch", "सरपंच"), hubList],
    ["/villages", tr("Village search: find your sarpanch result", "गाँव खोजें: अपने सरपंच का नतीजा देखें"), tr(`Search your village or gram panchayat to see the sarpanch result, margin and source. ${n(T.sarpanch)} results so far.`, `अपना गाँव या ग्राम पंचायत खोजें और सरपंच का नतीजा, जीत का अंतर और स्रोत देखें। अब तक ${n(T.sarpanch)} नतीजे।`), tr("Villages", "गाँव")],
    ["/methodology", tr(`How ${BRAND} checks every result`, "चुनाव प्लस हर नतीजे की जाँच कैसे करता है"), tr("Where our data comes from (ECI, SEC, Sansad, LGD), how vote totals are checked before publishing, and how to report a correction.", "हमारा डेटा कहाँ से आता है (चुनाव आयोग, राज्य चुनाव आयोग, संसद, LGD), वोटों का जोड़ कैसे जाँचा जाता है और गलती कैसे बताएँ।"), tr("Methodology", "तरीका"), creditList],
    ["/disclaimer", tr(`Disclaimer | ${BRAND}`, "अस्वीकरण | चुनाव प्लस"), tr(`${BRAND} is an independent website, not run by any election commission, government or party. Every result links to its official source.`, "चुनाव प्लस एक स्वतंत्र वेबसाइट है; इसे कोई चुनाव आयोग, सरकार या दल नहीं चलाता। हर नतीजे के साथ सरकारी स्रोत का लिंक है।"), tr("Disclaimer", "अस्वीकरण")],
    ["/privacy", tr(`Privacy Policy | ${BRAND}`, "गोपनीयता नीति | चुनाव प्लस"), tr("No accounts and no personal details needed. What is saved on your device, what the server logs, and your rights under the DPDP Act, 2023.", "न खाता चाहिए, न निजी जानकारी। आपके फ़ोन पर क्या सेव होता है, सर्वर क्या देखता है और 2023 के डेटा कानून में आपके अधिकार।"), tr("Privacy", "गोपनीयता")],
    ["/terms", tr(`Terms of Use | ${BRAND}`, "उपयोग की शर्तें | चुनाव प्लस"), tr(`The rules for using ${BRAND}: sharing and quoting figures, no official status, and how to reach the Grievance Officer.`, "चुनाव प्लस के उपयोग के नियम: आंकड़े शेयर और उद्धृत करना, सरकारी दर्जा नहीं, और शिकायत अधिकारी से संपर्क।"), tr("Terms", "शर्तें")],
    ["/corrections", tr(`Corrections log | ${BRAND}`, "सुधार का रिकॉर्ड | चुनाव प्लस"), tr(`Mistakes we found on ${BRAND}, when we fixed them and how to report an error with the official document.`, "चुनाव प्लस पर मिली गलतियाँ, उन्हें कब ठीक किया गया और सरकारी दस्तावेज़ के साथ गलती कैसे बताएँ।"), tr("Corrections", "सुधार")],
  ];
  for (const [url, title, desc, name, extra = ""] of simple) {
    page({ url, title, longTitle: Boolean(extra), desc, crumbs: [{ name, url }], body: `<p>${esc(desc)}</p>${extra}<h2>${tr("Browse by state", "राज्य के हिसाब से देखें")}</h2><ul>${stateLinks}</ul>` });
  }
  if (lang === "en") {
    // app aliases: real pages, but Google is told the main address
    page({ url: "/en", canonical: "/", title: `${BRAND}: every MP, MLA and sarpanch result`, desc: pages[0].desc, body: `<ul>${stateLinks}</ul>` });
    page({ url: "/en/india/sansad-list", canonical: "/sansad", title: simple[0][1], desc: simple[0][2], crumbs: [{ name: "Sansad", url: "/sansad" }], body: `<p>${esc(simple[0][2])}</p>` });
  }

  // One page per state: all its MLAs (/vidhayak/bihar) and all its MPs (/sansad/bihar).
  // Titles and headlines: the same words as in src/pages/VidhayakPage.tsx and SansadPage.tsx.
  const tableOf = (heads, rows) => `<table><tr>${heads.map((h) => `<th>${h}</th>`).join("")}</tr>${rows.sort((a, b) => a.no - b.no).map((r) => `<tr><td>${r.no}</td><td>${r.seat}</td><td>${r.who}</td><td>${esc(r.party)}</td><td>${esc(r.won)}</td></tr>`).join("")}</table>`;
  const seatLink = (slug, name) => `<a href="${href(`/seat/${slug}`)}">${esc(seatName(slug, name))}</a>`;
  const lineOf = (m) => ({ no: m.constituencyNo, seat: seatLink(m.seatSlug, m.seat), who: netaLink(m.seatSlug, person(m.name)), party: shortParty(m.party), won: marginCell(m.margin) });
  for (const s of states) {
    const st = stateNm(s.stateSlug, s.state);
    const slug = s.stateSlug;
    const elsewhere = (kind, title) => `<h2>${title}</h2><ul>${states.filter((x) => x.stateSlug !== slug && (kind === "sansad" || x.vsSeats)).map((x) => `<li><a href="${href(`/${kind}/${x.stateSlug}`)}">${esc(stateNm(x.stateSlug, x.state))}</a></li>`).join("")}</ul>`;
    const results = `<a href="${href(`/state/${slug}`)}">${esc(tr(`All results of ${st}`, `${st} के सभी नतीजे`))}</a>`;
    const own = MLAS_IN[slug];
    if (own) {
      const k = own.length;
      const of = HOUSE_SIZE[slug] || k;
      const desc = tr(
        `${st} MLA list: ${k < of ? `${n(k)} of ${n(of)}` : `all ${n(k)}`} MLAs with seat, party and winning margin. ${topParties(own, 3)} seats. Elected in ${homeStates[slug].yr}, from Election Commission results.`,
        `${st} के ${k < of ? `${n(of)} में से ${n(k)}` : `सभी ${n(k)}`} विधायकों की लिस्ट: सीट, पार्टी और जीत का अंतर। ${topParties(own, 3)} सीटें। चुनाव ${homeStates[slug].yr}, चुनाव आयोग के नतीजों से।`
      );
      page({
        url: `/vidhayak/${slug}`,
        title: tr(`${st} MLA list ${YEAR}: ${k < of ? `${n(k)} of ${n(of)}` : `all ${n(k)}`} MLAs, party and winning margin | Chunav Plus`, `${st} विधायक लिस्ट ${YEAR}: ${k < of ? `${n(of)} में से ${n(k)}` : `सभी ${n(k)}`} विधायक, पार्टी और जीत का अंतर | Chunav Plus`),
        longTitle: true,
        desc,
        h1: tr(`MLAs of ${st}`, `${st} के विधायक`),
        crumbs: [{ name: tr("MLAs", "विधायक"), url: "/vidhayak" }, { name: st, url: `/vidhayak/${slug}` }],
        body:
          `<p>${esc(desc)}</p><h2>${tr("Seats by party", "पार्टी के हिसाब से सीटें")}</h2><p>${esc(topParties(own, 99))}</p>` +
          `<h2>${esc(tr(`${st} MLA list, seat by seat`, `${st} के विधायक, सीट के हिसाब से`))}</h2>${tableOf([tr("No.", "नंबर"), tr("Seat", "सीट"), tr("MLA", "विधायक"), tr("Party", "पार्टी"), tr("Won by", "जीत का अंतर")], own.map(lineOf))}` +
          `<p><a href="${href(`/sansad/${slug}`)}">${esc(tr(`MPs from ${st}`, `${st} के सांसद`))}</a> · ${results}</p>${elsewhere("vidhayak", tr("MLA lists of other states", "दूसरे राज्यों के विधायकों की लिस्ट"))}`,
      });
    }
    const sitting = MPS_IN[slug];
    const empty = vacantSeats.filter((v) => v.stateSlug === slug);
    const [k, v] = [sitting.length, empty.length];
    const only = k === 1 && !v ? sitting[0] : null;
    const desc = only
      ? tr(
          `${person(only.name)} (${shortParty(only.party)}) is the only Lok Sabha MP from ${st}, ${wonBy(only.margin, only.gender)} in 2024. Seat, party, age, education, declared cases and the official source.`,
          `${person(only.name)} (${shortParty(only.party)}) ${st} से लोकसभा के इकलौते सांसद हैं, 2024 में ${wonBy(only.margin, only.gender)}। पार्टी, उम्र, पढ़ाई, बताए गए केस और सरकारी स्रोत।`
        )
      : tr(
          `${st} MP list: ${k} sitting Lok Sabha ${k === 1 ? "MP" : "MPs"}${v ? `, ${cnt(v, "seat", "seats")} vacant` : ""}. ${k > 1 ? `${topParties(sitting, 3)}. ` : ""}Seat, party, age, declared cases and winning margin of each MP.`,
          `${st} के सांसदों की लिस्ट: लोकसभा में ${k} मौजूदा सांसद${v ? `, ${v} ${v === 1 ? "सीट" : "सीटें"} खाली` : ""}। ${k > 1 ? `${topParties(sitting, 3)}। ` : ""}हर सांसद की सीट, पार्टी, उम्र, बताए गए केस और जीत का अंतर।`
        );
    const t1 = only ? `${person(only.name)} (${shortParty(only.party)})` : "";
    page({
      url: `/sansad/${slug}`,
      title: tr(
        `${only ? `${st} MP ${YEAR}: ${t1}` : `${st} MP list ${YEAR}: ${v ? `${k} Lok Sabha ${k === 1 ? "MP" : "MPs"}, ${v} ${v === 1 ? "seat" : "seats"} vacant` : `${k === 2 ? "both" : `all ${k}`} Lok Sabha MPs, party and winning margin`}`} | Chunav Plus`,
        `${only ? `${st} के सांसद ${YEAR}: ${t1}` : `${st} सांसद लिस्ट ${YEAR}: ${v ? `लोकसभा में ${k} सांसद, ${v} ${v === 1 ? "सीट" : "सीटें"} खाली` : `लोकसभा के ${k === 2 ? "दोनों" : `सभी ${k}`} सांसद, पार्टी और जीत का अंतर`}`} | Chunav Plus`
      ),
      longTitle: true,
      desc,
      h1: tr(`MPs from ${st}`, `${st} के सांसद`),
      crumbs: [{ name: tr("Lok Sabha MPs", "लोकसभा सांसद"), url: "/sansad" }, { name: st, url: `/sansad/${slug}` }],
      body:
        `<p>${esc(desc)}</p><h2>${esc(tr(`${st} MP list, seat by seat`, `${st} के सांसद, सीट के हिसाब से`))}</h2>` +
        tableOf([tr("No.", "नंबर"), tr("Seat", "सीट"), tr("MP", "सांसद"), tr("Party", "पार्टी"), tr("Won by", "जीत का अंतर")], [...sitting.map(lineOf), ...empty.map((x) => ({ no: x.constituencyNo, seat: seatLink(x.seatSlug, x.seat), who: tr("Vacant", "खाली"), party: "—", won: "—" }))]) +
        `<p>${own ? `<a href="${href(`/vidhayak/${slug}`)}">${esc(tr(`MLAs of ${st}`, `${st} के विधायक`))}</a> · ` : ""}${results}</p>${elsewhere("sansad", tr("MP lists of other states", "दूसरे राज्यों के सांसदों की लिस्ट"))}`,
    });
  }

  // states
  for (const s of states) {
    const st = stateNm(s.stateSlug, s.state);
    const own = seats.filter((x) => x.stateSlug === s.stateSlug);
    const hs = homeStates[s.stateSlug] || {};
    const tally = (hs.vs ? hs.tally : hs.lsTally) || [];
    const total = (hs.vs && HOUSE_SIZE[s.stateSlug]) || hs.vs || hs.ls || 0;
    const ls = own.filter((x) => x.level === "Lok Sabha");
    const vs = own.filter((x) => x.level === "Assembly");
    const li = (x) => `<li><a href="${href(`/seat/${x.slug}`)}">${esc(seatName(x.slug, x.title))}</a>: ${netaLink(x.slug, person(x.leader))} (${esc(party(x.party))}), ${esc(wonBy(x.margin, fullSeat(x.stateSlug, x.slug)?.candidates?.find((k) => k.isWinner)?.sex))}</li>`;
    page({
      url: `/state/${s.stateSlug}`,
      // P8: "Uttar Pradesh election results: BJP holds 258 of 403 assembly seats | Chunav Plus"
      title: tally.length
        ? tr(
            `${st} election results: ${tally[0][0] === "IND" ? "Independent" : party(tally[0][0])} holds ${tally[0][1]} of ${total} ${hs.vs ? "assembly" : "Lok Sabha"} seat${total > 1 ? "s" : ""} | Chunav Plus`,
            `${st} चुनाव नतीजे: ${total} ${hs.vs ? "विधानसभा" : "लोकसभा"} ${total > 1 ? "सीटों" : "सीट"} में से ${tally[0][1]} ${party(tally[0][0])} के पास | Chunav Plus`
          )
        : tr(`${st} election results | Chunav Plus`, `${st} चुनाव नतीजे | Chunav Plus`),
      longTitle: true,
      desc: tr(
        `${st}: ${cnt(s.lsSeats, "Lok Sabha seat", "Lok Sabha seats")}${s.vsSeats ? ` and ${cnt(s.vsSeats, "Vidhan Sabha seat", "Vidhan Sabha seats")}` : ""} with winner, party, margin and the official source.${s.latestAssemblyYear ? ` Latest assembly election: ${s.latestAssemblyYear}.` : ""}`,
        `${st} की ${n(s.lsSeats)} लोकसभा${s.vsSeats ? ` और ${n(s.vsSeats)} विधानसभा` : ""} सीटों के नतीजे: विजेता, दल, जीत का अंतर और सरकारी स्रोत।${s.latestAssemblyYear ? ` पिछला विधानसभा चुनाव: ${s.latestAssemblyYear}।` : ""}`
      ),
      crumbs: [{ name: st, url: `/state/${s.stateSlug}` }],
      body:
        `<p>${vs.length ? `<a href="${href(`/vidhayak/${s.stateSlug}`)}">${esc(tr(`${st} MLA list`, `${st} विधायक लिस्ट`))}</a> · ` : ""}<a href="${href(`/sansad/${s.stateSlug}`)}">${esc(tr(`${st} MP list`, `${st} सांसद लिस्ट`))}</a></p>` +
        (tally.length ? `<h2>${hs.vs ? tr("Who holds the Vidhan Sabha today", "आज विधानसभा में किसकी कितनी सीटें") : tr("Lok Sabha seats by party", "लोकसभा सीटें, दल के हिसाब से")}</h2><ul>${tally.map(([c, k]) => `<li>${esc(party(c))}: ${k}</li>`).join("")}</ul>` : "") +
        (ls.length ? `<h2>${tr("Lok Sabha seats", "लोकसभा सीटें")}</h2><ul>${ls.map(li).join("")}</ul>` : "") +
        (vs.length ? `<h2>${tr("Vidhan Sabha seats", "विधानसभा सीटें")}</h2><ul>${vs.map(li).join("")}</ul>` : ""),
    });
  }

  // seats
  for (const x of seats) {
    if (x.level === "Panchayat") continue; // sarpanch results have their own pages below
    const ex = seatExtra(fullSeat(x.stateSlug, x.slug));
    const st = stateNm(x.stateSlug, stateBySlug[x.stateSlug]?.state || x.state);
    const lv = levelName(x.level);
    const place = seatName(x.slug, x.title).replace(/\s*[–—-]\s*Sarpanch$/i, "");
    const who = person(x.leader);
    const pt = party(x.party);
    const w = wonBy(x.margin, ex.sex);
    const bye = x.slug.includes("-bye-");
    const bare = place.replace(/\s*\((SC|ST|BL|एससी|एसटी|बीएल)\)$/, "");
    page({
      url: `/seat/${x.slug}`,
      // S12: "Varanasi Lok Sabha result 2024: Narendra Modi (BJP) won by 1,52,513 votes | Chunav Plus"
      title: tr(`${bare} ${x.level}${bye ? " by-election" : ""} result ${x.year}: ${who} (${pt}) ${w} | Chunav Plus`, `${bare} ${lv}${bye ? " उपचुनाव" : ""} नतीजा ${x.year}: ${who} (${pt}) ${w} | Chunav Plus`),
      longTitle: true,
      desc: tr(
        `${place} (${st}) ${lv} ${x.year} result: ${who} of ${pt} ${w}. ${ex.desc || `Seat no. ${x.no}.`} Official source linked.`,
        `${place} (${st}) ${lv} ${x.year} का नतीजा: ${who} (${pt}) ${w}। ${ex.desc || `सीट नंबर ${x.no}।`} सरकारी स्रोत का लिंक साथ में।`
      ),
      h1: tr(`${place} ${lv} ${x.year} result`, `${place} ${lv} ${x.year} का नतीजा`),
      crumbs: [
        { name: st, url: `/state/${x.stateSlug}` },
        { name: place, url: `/seat/${x.slug}` },
      ],
      body:
        tr(
          `<p>${esc(place)}, ${esc(x.year)}: <strong>${esc(who)}</strong> (${esc(pt)}) <strong>${esc(w)}</strong>.</p>`,
          `<p>${esc(place)} सीट पर ${esc(x.year)} में <strong>${esc(who)}</strong> (${esc(pt)}) <strong>${esc(w)}</strong>।</p>`
        ) +
        `<table><tr><th>${tr("Seat", "सीट")}</th><td>${esc(place)} (${tr("no.", "नंबर")} ${esc(x.no)})</td></tr><tr><th>${tr("State", "राज्य")}</th><td><a href="${href(`/state/${x.stateSlug}`)}">${esc(st)}</a></td></tr>` +
        `<tr><th>${tr("House", "सदन")}</th><td>${esc(lv)}</td></tr><tr><th>${tr("Year", "साल")}</th><td>${esc(x.year)}</td></tr><tr><th>${tr("Winner", "विजेता")}</th><td>${netaLink(x.slug, who)}</td></tr>` +
        `<tr><th>${tr("Party", "दल")}</th><td>${esc(pt)}</td></tr><tr><th>${tr("Margin", "जीत का अंतर")}</th><td>${esc(marginCell(x.margin))}</td></tr>${ex.rows}</table>${ex.more}`,
    });
  }

  page({
    url: "/sarpanch-result",
    noindex: true,
    title: tr(`Sarpanch election result | ${BRAND}`, `सरपंच चुनाव का नतीजा | ${BRAND}`),
    desc: tr("Winner of one gram panchayat's sarpanch election and who could stand.", "एक ग्राम पंचायत के सरपंच चुनाव का विजेता और आरक्षण।"),
    body: `<p><a href="${href("/panchayat")}">${tr("All sarpanch results", "सभी सरपंच नतीजे")}</a></p>`,
  });
  // sarpanch results: every state and district, and every 2026 result of Rajasthan.
  // Telangana's 12,018 results have no votes yet, so they share one page that search engines skip (see public/.htaccess).
  for (const { s, rows } of LOCAL) {
    const st = stateNm(s.slug, s.state);
    const top = { name: tr("Sarpanch", "सरपंच"), url: "/panchayat" };
    page({
      url: `/panchayat/${s.slug}`,
      checkedOn: s.checked,
      title: tr(`Sarpanch election results ${s.year}, ${st}: ${n(s.n)} gram panchayats | ${BRAND}`, `सरपंच चुनाव नतीजे ${s.year}, ${st}: ${n(s.n)} ग्राम पंचायतें | ${BRAND}`),
      longTitle: true,
      desc: tr(
        `Who won the ${s.year} sarpanch election in your gram panchayat: ${n(s.n)} results from ${s.districts.length} districts of ${st}.`,
        `आपकी ग्राम पंचायत में ${s.year} का सरपंच चुनाव कौन जीता: ${st} के ${s.districts.length} ज़िलों के ${n(s.n)} नतीजे।`
      ),
      crumbs: [top, { name: st, url: `/panchayat/${s.slug}` }],
      body: `<h2>${tr("Districts", "ज़िले")}</h2><ul>${s.districts.map((d) => `<li><a href="${href(`/panchayat/${s.slug}/${d.slug}`)}">${esc(distNm(d.name))}</a> (${n(d.n)})</li>`).join("")}</ul>`,
    });
    const byBlock = new Map();
    for (const r of rows) {
      const k = `${r.d.slug}|${r.bl}`;
      if (!byBlock.has(k)) byBlock.set(k, []);
      byBlock.get(k).push(r);
    }
    const linked = s.votes; // only results with votes have their own page
    const li = (r) => `<li>${linked ? `<a href="${href(`/seat/${r.slug}`)}">${esc(r.gp)}</a>` : esc(r.gp)}: ${esc(r.win)}${localMargin(r) === undefined ? "" : ` (${esc(localWon(r).replace(/^की /, ""))})`}</li>`;
    for (const d of s.districts) {
      const dn = distNm(d.name);
      page({
        url: `/panchayat/${s.slug}/${d.slug}`,
        checkedOn: s.checked,
        title: tr(`Sarpanch election results ${s.year}, ${dn}, ${st}: ${n(d.n)} gram panchayats | ${BRAND}`, `सरपंच चुनाव नतीजे ${s.year}, ${dn}, ${st}: ${n(d.n)} ग्राम पंचायतें | ${BRAND}`),
        longTitle: true,
        desc: tr(`Sarpanch winners of all ${n(d.n)} gram panchayats in ${dn} district, ${st}, by block. ${s.year} election, from State Election Commission records.`, `${dn} ज़िले (${st}) की सभी ${n(d.n)} ग्राम पंचायतों के सरपंच चुनाव ${s.year} के विजेता, ब्लॉक के हिसाब से। राज्य निर्वाचन आयोग के रिकॉर्ड से।`),
        crumbs: [top, { name: st, url: `/panchayat/${s.slug}` }, { name: dn, url: `/panchayat/${s.slug}/${d.slug}` }],
        body: d.blocks.map(([b]) => `<h2>${esc(tr(`${b} block`, `${b} ब्लॉक`))}</h2><ul>${byBlock.get(`${d.slug}|${b}`).map(li).join("")}</ul>`).join(""),
      });
    }
    if (!linked) continue;
    for (const r of rows) {
      const dn = distNm(r.d.name);
      const bad = String(r.bad || "").split(" ");
      const turnout = !r.uo && r.el && r.pol != null && !bad.includes("pe") ? `${((r.pol / r.el) * 100).toFixed(2)}%` : "";
      const won = localWon(r);
      const near = byBlock.get(`${r.d.slug}|${r.bl}`);
      const i = near.indexOf(r);
      const next = [...near.slice(i + 1), ...near.slice(0, i)].slice(0, 6);
      const p = r.prev;
      page({
        url: `/seat/${r.slug}`,
        checkedOn: s.checked,
        title: tr(`${r.gp} gram panchayat ${s.year}: ${r.win} ${won} | ${BRAND}`, `${r.gp} ग्राम पंचायत ${s.year}: ${r.win} ${won} | ${BRAND}`),
        longTitle: true,
        desc: tr(
          `${r.gp} gram panchayat (${r.bl} block, ${dn}, ${st}): ${r.win} ${won} in the ${s.year} sarpanch election.${turnout ? ` Turnout ${turnout}.` : ""}`,
          `${r.gp} ग्राम पंचायत (${r.bl} ब्लॉक, ${dn}, ${st}): ${s.year} के सरपंच चुनाव में ${r.win} ${won}।${turnout ? ` मतदान ${turnout}।` : ""}`
        ),
        h1: tr(`${r.gp} sarpanch result ${s.year}`, `${r.gp} सरपंच चुनाव ${s.year} का नतीजा`),
        crumbs: [top, { name: st, url: `/panchayat/${s.slug}` }, { name: dn, url: `/panchayat/${s.slug}/${r.d.slug}` }, { name: r.gp, url: `/seat/${r.slug}` }],
        body:
          `<p><strong>${esc(r.win)}</strong> ${esc(won)}.</p><table>` +
          row(tr("Winner", "विजेता"), r.win) +
          (r.v != null ? row(tr("Winner's votes", "विजेता के वोट"), n(r.v)) : "") +
          row(tr("Runner-up", "दूसरे स्थान पर"), r.ru) +
          (r.rv != null ? row(tr("Runner-up's votes", "दूसरे स्थान के वोट"), n(r.rv)) : "") +
          row(tr("Turnout", "मतदान"), turnout) +
          (r.el != null ? row(tr("Voters on the list", "सूची में मतदाता"), n(r.el)) : "") +
          (r.nc != null ? row(tr("Candidates", "उम्मीदवार"), r.nc) : "") +
          row(tr("Who could stand", "कौन खड़ा हो सकता था"), seatKind(r.c, r.w)) +
          row(tr("Source", "स्रोत"), tr("State Election Commission, Rajasthan", "राज्य निर्वाचन आयोग, राजस्थान")) +
          `</table>` +
          (p ? `<p>${tr("Previous result", "पिछला नतीजा")} (${p.y}): ${esc(p.win)}${p.mg ? tr(`, won by ${n(p.mg)} votes`, `, ${n(p.mg)} वोट से जीत`) : ""}</p>` : "") +
          (next.length ? `<h2>${esc(tr(`Other gram panchayats in ${r.bl} block`, `${r.bl} ब्लॉक की दूसरी ग्राम पंचायतें`))}</h2><ul>${next.map(li).join("")}</ul>` : ""),
      });
    }
  }

  // netas (MPs + MLAs)
  const neta = (m, isMp) => {
    const who = person(m.name);
    const seat = seatName(m.seatSlug, m.seat);
    const st = stateNm(m.stateSlug, m.state);
    const pt = party(m.party);
    const w = wonBy(m.margin, m.gender);
    const year = isMp ? "2024" : m.year;
    const role = isMp ? tr("MP", "सांसद") : tr("MLA", "विधायक");
    const full = tr(m.partyFull || pt, NAMES_HI.partyFull?.[m.party] || pt);
    const extra = NAMES_HI.mps?.[m.id] || [];
    // The person who came 2nd, only when the votes of both add up to the margin (same rule as the home page)
    const [first, second] = (fullSeat(m.stateSlug, m.seatSlug)?.candidates || []).filter((k) => !isNota(k)).sort((a, b) => (b.votesNum ?? -1) - (a.votesNum ?? -1));
    const ru = second && first.votesNum != null && second.votesNum != null && n(first.votesNum - second.votesNum) === String(m.margin).match(/[\d,]+/)?.[0] ? second : null;
    const near = (isMp ? MPS_IN : MLAS_IN)[m.stateSlug].filter((x) => x.id !== m.id).sort((a, b) => Math.abs(a.constituencyNo - m.constituencyNo) - Math.abs(b.constituencyNo - m.constituencyNo)).slice(0, 4);
    const share = [m.votes && m.votes !== "—" ? tr(`${m.votes} votes`, `${m.votes} वोट`) : "", m.voteShare && m.voteShare !== "—" ? `(${m.voteShare})` : ""].filter(Boolean).join(" ");
    const desc = tr(
      `${who} (${full}) is the ${role} for ${seat}, ${st}. ${w.replace(/^./, (c) => c.toUpperCase())} in ${year}${share ? ` with ${share}` : ""}.${isMp && m.declaredCases != null ? ` Cases declared: ${m.declaredCases}.` : ""}`,
      `${who} (${full}) ${seat}, ${st} से ${role} हैं। ${year} में ${w}${share ? `, मिले ${share}` : ""}।${isMp && m.declaredCases != null ? ` घोषित मामले: ${m.declaredCases}।` : ""}`
    );
    page({
      url: `/neta/${m.id}`,
      title: fit(60, tr(`${who}, ${pt} ${role}, ${seat}: ${w}`, `${who} (${pt}), ${seat} ${role}: ${w}`), tr(`${who}, ${pt} ${role} for ${seat}`, `${who} (${pt}), ${seat} से ${role}`), tr(`${who}, ${role} for ${seat}`, `${who}, ${seat} से ${role}`)),
      desc,
      about: { "@type": "Person", name: who, jobTitle: tr(isMp ? "Member of Parliament, Lok Sabha" : "Member of the Legislative Assembly", role), ...(/^(IND|Independent)$/i.test(m.party) ? {} : { affiliation: { "@type": "PoliticalParty", name: full } }) },
      h1: tr(`${who}, ${role} for ${seat}`, `${who}, ${seat} से ${role}`),
      crumbs: [
        { name: st, url: `/state/${m.stateSlug}` },
        { name: who, url: `/neta/${m.id}` },
      ],
      body:
        `<p>${esc(desc)}</p><table>${row(tr("Seat", "सीट"), `${seat}, ${st}`)}${row(tr("Party", "दल"), full)}${row(tr(`Margin (${year})`, `जीत का अंतर (${year})`), marginCell(m.margin))}` +
        `${row(tr("Votes", "वोट"), m.votes)}${row(tr("Vote share", "वोट प्रतिशत"), m.voteShare)}${row(tr("Turnout", "मतदान प्रतिशत"), m.turnout)}${ru ? row(tr("Runner-up", "दूसरे स्थान पर"), `${person(ru.name)} (${party(ru.party)}), ${votesOf(ru.votes)}`) : ""}` +
        (isMp
          ? `${row(tr("Terms", "कितनी बार सांसद"), m.noOfTerms)}${row(tr("Education", "शिक्षा"), tr(m.qualification, extra[1] || m.qualification))}${row(tr("Profession", "पेशा"), tr(m.profession, extra[0] || m.profession))}${row(tr("Cases declared", "घोषित मामले"), m.declaredCases)}`
          : "") +
        `</table>` +
        (m.affidavitUrl ? `<p><a href="${esc(m.affidavitUrl)}" rel="nofollow">${tr("Affidavit summary (source)", "शपथपत्र का सारांश (स्रोत)")}</a></p>` : "") +
        (m.seatSlug ? `<p><a href="${href(`/seat/${esc(m.seatSlug)}`)}">${tr("Full seat result", "सीट का पूरा नतीजा")}</a></p>` : "") +
        (near.length
          ? `<h2>${esc(tr(`More ${role}s from ${st}`, `${st} के दूसरे ${role}`))}</h2><ul>${near.map((x) => `<li>${netaLink(x.seatSlug, person(x.name))} (${esc(party(x.party))}): ${esc(seatName(x.seatSlug, x.seat))}</li>`).join("")}</ul><p><a href="${href(`/${isMp ? "sansad" : "vidhayak"}/${m.stateSlug}`)}">${esc(tr(`${st} ${role} list`, `${st} ${role} लिस्ट`))}</a> · <a href="${href(`/state/${m.stateSlug}`)}">${esc(tr(`All seats of ${st}`, `${st} की सभी सीटें`))}</a></p>`
          : ""),
    });
  };
  for (const m of mps) neta(m, true);
  for (const m of mlas) neta(m, false);
}
build("en");
build("hi");

// ---------- write ----------
const outFile = (url) => (url === "/" ? path.join(DIST, "index.html") : path.join(DIST, url.replace(/^\//, "") + ".html"));
const seen = new Set();
const written = [];
const addressOf = (p) => SITE + (p.lang === "hi" ? (p.url === "/" ? "/hi" : `/hi${p.url}`) : p.url);
for (const p of pages) {
  const url = p.lang === "hi" ? (p.url === "/" ? "/hi" : `/hi${p.url}`) : p.url;
  if (seen.has(url)) continue; // first one wins if an id repeats
  seen.add(url);
  written.push(p);
  const f = outFile(url);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, render(p));
}

// real "not found" page (.htaccess "ErrorDocument 404 /404.html" serves it with status 404)
fs.writeFileSync(
  path.join(DIST, "404.html"),
  render({ lang: "en", checked: CHECKED, url: "/404", title: `Page not found | ${BRAND}`, desc: "This page does not exist. Search for your MP, MLA or sarpanch instead.", h1: "Page not found", body: `<p><a href="/">Go to the home page</a> or <a href="/netas">search for your neta</a>.</p>`, crumbs: [], noindex: true })
);

// Sitemaps, one per kind of page and language: Search Console then shows which kind Google has picked up.
// Pages that search engines should skip, or that only repeat another page, are left out.
const kindOf = (url) =>
  url.startsWith("/seat/local-") ? "sarpanch" : /^\/(seat\/ls-|neta\/mp-)/.test(url) ? "mps" : url.startsWith("/neta/") ? "mlas" : url.startsWith("/seat/") ? "assembly-seats" : "main";
const maps = {};
for (const p of written) if (!p.noindex && !p.canonical) (maps[`sitemap-${kindOf(p.url)}-${p.lang}.xml`] ||= []).push(p);
const XML = `<?xml version="1.0" encoding="UTF-8"?>\n`;
const NS = `xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"`;
const newest = (list) => list.reduce((a, p) => (p.lastmod > a ? p.lastmod : a), "");
for (const [file, list] of Object.entries(maps)) {
  if (list.length > 50000) throw new Error(`${file} has ${list.length} addresses; a sitemap may hold 50,000`);
  fs.writeFileSync(path.join(DIST, file), `${XML}<urlset ${NS}>\n${list.map((p) => `<url><loc>${esc(addressOf(p))}</loc><lastmod>${p.lastmod}</lastmod></url>`).join("\n")}\n</urlset>\n`);
}
fs.writeFileSync(path.join(DIST, "sitemap.xml"), `${XML}<sitemapindex ${NS}>\n${Object.entries(maps).map(([file, list]) => `<sitemap><loc>${SITE}/${file}</loc><lastmod>${newest(list)}</lastmod></sitemap>`).join("\n")}\n</sitemapindex>\n`);

// robots.txt: everyone may read the site (Google, Bing, ChatGPT search ...), not the API
fs.writeFileSync(
  path.join(DIST, "robots.txt"),
  `# ${BRAND}: search engines and AI answer bots are welcome\nUser-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`
);

const long = pages.filter((p) => (!p.longTitle && p.title.length > 60) || p.desc.length > 155).length;
console.log(`make-pages: ${seen.size} pages (${pages.filter((p) => p.lang === "hi").length} Hindi), ${Object.values(maps).reduce((a, l) => a + l.length, 0)} in ${Object.keys(maps).length} sitemaps, ${long} over length limits, site ${SITE}`);
