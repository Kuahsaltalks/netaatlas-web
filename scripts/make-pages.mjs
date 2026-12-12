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
// The same sentences and addresses as the app uses
import { ASSEMBLY_STATES, OLD_MAP, SPELLING, VOTING_2027, changeLines, changeOf, dateText, depositsLost, emptyLine, namedIn, nextLines, numbersIn, partyTrail, plainLines, seatHead, seatPath, seatQuestions, tidyPlace, voteOf } from "../src/lib/words27.js";
import { ROLL_LINKS, electionHead, electionLines, electionQuestions, electionTable, houseToday, phaseDistricts, rollHead, rollIndexHead, rollSections, todayNote } from "../src/lib/pages27.js";
import { BOX, bold, changeCounts, changeSentence, changesOf, checkedNote, newsLine as changeNews, seatBanner, seatWord, shortDate, srcLabel } from "../src/lib/whosits.js";
import { CLOSE_FIGHT, closeFight, resultQuestions } from "../src/lib/questions.js";
import { MAX_TITLE, mlaListTitle, mpListTitle, netaTitle, pageTitle, panchayatTitle, resultTitle, stateTitle, villageTitle } from "../src/lib/titles.js";
import { aboutDocs } from "../src/data/aboutDocs.js";

const DIST = process.env.DIST_DIR || "dist";
const SITE = (process.env.SITE_URL || "https://chunavplus.com").replace(/\/$/, "");
const CARD = `${SITE}/og/chunav-plus-card.jpg`;
const BRAND = "Chunav Plus";

const read = (p) => JSON.parse(fs.readFileSync(path.join(DIST, p), "utf8"));
const template = fs.readFileSync(path.join(DIST, "index.html"), "utf8");
const meta = read("data/meta.json");
const seats = read("data/seats_index.json");
const { mps, vacantSeats } = read("data/sansad.json");
const states = Object.values(read("data/states_summary.json"));
const HOUSE_SIZE = { meghalaya: 60 }; // official size where one result is still missing (same as src/data/assemblies.ts)
const HOME = read("data/home.json");
const homeStates = Object.fromEntries(HOME.states.map((s) => [s.slug, s])); // latest result per seat, by party
const CM_CREDITS = read("data/cm_credits.json");
const SITS = read("data/who_sits_today.json"); // empty seats, party changes and by-elections since each election
const F27 = { ...read("data/elections-2027.json"), sits: SITS }; // the 2027 elections, the end of every assembly's term
// The result files know who won. Who sits there today: the same rule as asToday() in src/services/dataLoader.ts.
const winners = read("data/mlas.json").mlas.map((m) => {
  const change = changeOf(F27, m.seatSlug, m.year, m.isByElection);
  return change.moved ? { ...m, change, party: change.moved.to, wonFor: m.party } : { ...m, change };
});
const mlas = winners.filter((m) => !m.change.empty);
const vacantMlas = winners.filter((m) => m.change.empty);
const TODAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
const MAIL = fs.readFileSync("src/data/siteOwner.ts", "utf8").match(/email: '([^']+)'/)[1];
const ANALYTICS = JSON.parse(fs.readFileSync("src/data/analytics.json", "utf8"));
const UPDATED = meta.generatedAt; // ISO time of the last data refresh
const CHECKED = meta.checkedLabel || ""; // e.g. "Verified 03 Dec 2026"
const n = (x) => Number(x).toLocaleString("en-IN");
const cnt = (x, one, many) => `${n(x)} ${Number(x) === 1 ? one : many}`; // "1 MP", "80 MPs"
const seatsOf = (s) => [s.lsSeats ? (LANG === "hi" ? `${n(MPS_IN[s.stateSlug].length)} सांसद` : cnt(MPS_IN[s.stateSlug].length, "MP", "MPs")) : "", s.vsSeats ? (LANG === "hi" ? `${n(MLAS_IN[s.stateSlug].length)} विधायक` : cnt(MLAS_IN[s.stateSlug].length, "MLA", "MLAs")) : ""].filter(Boolean).join(", ");

// ---------- small helpers ----------
const esc = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const cut = (s, max) => {
  if (s.length <= max) return s;
  return s.slice(0, max - 1).replace(/[\s,;:·|-]+[^\s]*$/, "").trimEnd() + "…";
};

// ---------- two languages, one page list (handoff Part E) ----------
// Hindi names: data/names_hi.json (kept in the repo). A missing name falls back to the English one.
const NAMES_HI = JSON.parse(fs.readFileSync("data/names_hi.json", "utf8"));
// Every entry must point to a real seat and have its sources (rule of P4-1: the official list, News on AIR or two news reports)
for (const i of SITS.items) {
  const at = i.at || i.st;
  if (!i.src?.length) throw new Error(`who_sits_today.json: ${at} has no source`);
  if (i.ok && i.src.length < 2 && !/sansad\.in|newsonair\.gov\.in|eci\.gov\.in/.test(i.src[0][1])) throw new Error(`who_sits_today.json: ${at} needs a second news report, or ok:false`);
  if (i.type === "split") continue;
  const seat = i.h === "LS" ? seats.find((x) => x.slug === at) : winners.find((x) => x.seatSlug && seatPath(x.seatSlug) === `/seat/${at}`);
  if (!seat || (seat.no ?? seat.constituencyNo) !== i.no || seat.stateSlug !== i.st) throw new Error(`who_sits_today.json: "${at}" (no. ${i.no}) is not the address of a seat`);
  for (const [a, b] of [[i.who, i.whoHi], [i.who2, i.who2Hi]]) if (a && !b) throw new Error(`who_sits_today.json: ${at} has no Hindi name for ${a}`);
  if (i.seatHi !== tidyPlace(NAMES_HI.seats[seat.seatSlug || seat.slug])) console.warn(`who_sits_today.json: ${at} is "${i.seatHi}" here and "${NAMES_HI.seats[seat.seatSlug || seat.slug]}" in data/names_hi.json`);
  if (i.h === "AS" && i.ok && !seat.change.empty && !seat.change.moved && !seat.change.quit) console.warn(`who_sits_today.json: "${at}" is older than the result of ${seat.year}. It can go.`);
}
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
const OWN_WORDS = new Set(["NONE", "VAC", "ADWPD"]); // our own codes: no party, a vacant seat, a party too new for a code
const party = (code) => (hi() ? PARTY_HI[ALIAS[code] || code] || code : OWN_WORDS.has(code) ? PARTY_FULL[code] : ALIAS[code] || code);
// As partyShort() and partyFullName() in src/data/party/index.ts
const PARTY_FULL = { ...JSON.parse(fs.readFileSync("src/data/party/party_full_names.json", "utf8")).names, ...Object.fromEntries(JSON.parse(fs.readFileSync("src/data/party/party_symbols.json", "utf8")).parties.map((p) => [p.code, p.name])) };
const partyFull = (code) => PARTY_FULL[ALIAS[code] || code] || ALIAS[code] || code;
const partyWord = (code) => (code === "IND" ? tr("Independent", "निर्दलीय") : !hi() && /^(YGATLSIP|APNDLK)$/.test(code) ? partyFull(code) : party(code));
/** The party in a sentence, as partyInWords() in src/lib/seats.ts: "" for a code nobody understands. */
const partyInWords = (code) => {
  const c = ALIAS[code] || code;
  if (c === "IND") return partyWord(c);
  const [short, full] = [partyWord(c), partyFull(c)];
  if (hi() && short !== c) return short;
  return full !== c || /[a-z]/.test(c) ? full : "";
};
const MONTHS = { Jan: "जनवरी", Feb: "फ़रवरी", Mar: "मार्च", Apr: "अप्रैल", May: "मई", Jun: "जून", Jul: "जुलाई", Aug: "अगस्त", Sep: "सितंबर", Oct: "अक्टूबर", Nov: "नवंबर", Dec: "दिसंबर" };
const checked = () => (hi() ? CHECKED.replace(/^Verified\s*/i, "जाँचा गया: ").replace(/\b[A-Z][a-z]{2}\b/g, (m) => MONTHS[m] || m) : CHECKED);
const source = (name) => (!hi() || !name ? name : /State Election Commission/i.test(name) ? "राज्य चुनाव आयोग का आधिकारिक नतीजा" : /ECI|Election Commission/i.test(name) ? "भारत निर्वाचन आयोग का आधिकारिक नतीजा" : name);

// "+24,396 votes" -> "24,396 votes" / "24,396 वोट"; null when there is no number (unopposed or not published)
const votesOf = (m) => {
  const d = String(m || "").match(/[\d,]+/);
  return d ? tr(`${d[0]} ${d[0] === "1" ? "vote" : "votes"}`, `${d[0]} वोट`) : null;
};
const numberOf = (m) => (/\d/.test(String(m || "")) ? Number(String(m).match(/\d[\d,]*/)[0].replace(/,/g, "")) : null);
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
// Titles come from src/lib/titles.js: 60 characters or fewer, the same in the app.
function page({ url, title, desc, h1, body, crumbs = [], noindex = false, canonical, checkedOn, about, changed, faq }) {
  // changed: the day the page itself last got new facts, when that is later than the last data refresh
  const mod = (checkedOn ? new Date(`${checkedOn} UTC`).toISOString() : UPDATED).slice(0, 10);
  pages.push({ lang: LANG, about, lastmod: changed && changed > mod ? changed : mod, checked: checkedOn ? tr(`Verified ${checkedOn}`, `जाँचा गया: ${checkedOn.replace(/\b[A-Z][a-z]{2}\b/g, (m) => MONTHS[m] || m)}`) : checked(), url, title: flat(title), desc: cut(flat(desc), 155), h1: flat(h1), body: flat(body), crumbs, noindex, canonical, faq });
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
      dateModified: p.lastmod,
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
  // the questions printed on the page (P4-5)
  if (p.faq?.length) graph.push({ "@type": "FAQPage", mainEntity: p.faq.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) });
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
    `<meta property="article:modified_time" content="${p.lastmod}" />`,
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
  ["/elections/uttar-pradesh-2027", "UP election 2027", "यूपी चुनाव 2027"],
  ["/voter-list", "Voter list 2027", "वोटर लिस्ट 2027"],
  ["/netas", "Find your MP or MLA", "सांसद और विधायक खोजें"],
  ["/villages", "Village & panchayat search", "गाँव और पंचायत खोज"],
  ["/about", "About us", "हमारे बारे में"],
  ["/contact", "Contact", "संपर्क"],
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
    `<p class="cp-upd">${esc(p.checked)} · ${h ? "अपडेट" : "updated"} <time datetime="${p.lastmod}">${p.lastmod}</time></p>` +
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
const T = { mps: meta.totalSittingMps, mlas: mlas.length, sarpanch: LOCAL.reduce((a, L) => a + L.s.n, 0), assemblies: meta.assemblyStatesCovered };

// Who won a seat last: address of the seat result -> profile page. Older results of the same seat are not in here.
const NETA_OF = Object.fromEntries([...mps, ...winners].filter((m) => m.seatSlug).map((m) => [m.seatSlug, m.id]));
const netaLink = (seatSlug, name) => (NETA_OF[seatSlug] ? `<a href="${href(`/neta/${NETA_OF[seatSlug]}`)}">${esc(name)}</a>` : esc(name));
const byState = (list) => list.reduce((o, m) => ((o[m.stateSlug] ||= []).push(m), o), {});
const MPS_IN = byState(mps);
const MLAS_IN = byState(mlas);
const VACANT_IN = byState(vacantMlas);
const YEAR = CHECKED.match(/\d{4}/)[0]; // "Bihar MLA list 2026": the year the lists were last checked
const shortParty = (c) => (c === "IND" && !hi() ? "Independent" : party(c)); // as partyShort() in the app
/** "BJP 88, JD(U) 85, RJD 25". MLAs are counted where the House counts them today (moved.counted), as on the state page and in the app. */
const heldBy = (m) => { const c = m.change?.moved ? m.change.moved.counted : m.wonFor || m.party; return ALIAS[c] || c; };
const topParties = (list, k) => Object.entries(list.reduce((o, m) => ((o[heldBy(m)] = (o[heldBy(m)] || 0) + 1), o), {})).sort((a, b) => b[1] - a[1]).slice(0, k).map(([c, x]) => `${shortParty(c)} ${x}`).join(", ");

// full seat records from data/states/<state>.json: all candidates, turnout, source
const stateCache = {};
function stateRecords(stateSlug) {
  if (!(stateSlug in stateCache)) {
    const f = path.join(DIST, "data", "states", `${stateSlug}.json`);
    stateCache[stateSlug] = fs.existsSync(f)
      ? Object.fromEntries((JSON.parse(fs.readFileSync(f, "utf8")).seats || []).map((r) => [r.slug, r]))
      : {};
  }
  return stateCache[stateSlug];
}
const fullSeat = (stateSlug, slug) => stateRecords(stateSlug)[slug];
const stateSeats = (stateSlug) => Object.values(stateRecords(stateSlug));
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

// ---------- assembly seats: one permanent page each (words: src/lib/words27.js, the same as in the app) ----------
const toNum = (v) => { const d = String(v ?? "").replace(/[^\d.]/g, ""); return d ? Number(d) : null; };
const BYE_BEFORE_GENERAL = new Set(["ae-2024-bye-haryana-karnal", "ae-2024-bye-jharkhand-gandey"]); // as in src/lib/seats.ts
const isBye = (r) => Boolean(r.isByElection) || r.slug.includes("-bye-");
const when = (r) => Number(r.year) * 4 + (isBye(r) ? (BYE_BEFORE_GENERAL.has(r.slug) ? 0 : 2) : 1);
const houseOf = (st, year) => HOUSE_SIZE[st] || stateSeats(st).filter((r) => r.level === "Assembly" && !isBye(r) && r.year === year).length;
const turnoutOf = {};
/** All votes / all voters of a general election, as stateTurnout() in src/lib/seatContext.ts */
function stateTurnout(st, year) {
  const k = `${st}-${year}`;
  if (!(k in turnoutOf)) {
    const full = stateSeats(st).filter((r) => r.level === "Assembly" && r.year === year && !isBye(r)).map((r) => [toNum(r.totalVotes), toNum(r.electors)]).filter(([a, b]) => a && b);
    turnoutOf[k] = full.length > 3 ? (full.reduce((a, x) => a + x[0], 0) / full.reduce((a, x) => a + x[1], 0)) * 100 : null;
  }
  return turnoutOf[k];
}
const groups = {};
/** Every seat of a state: its results, oldest first. Stops the build when a by-election belongs to no seat. */
function seatsOf27(st) {
  if (!groups[st]) {
    const by = new Map();
    for (const r of stateSeats(st)) {
      if (r.level !== "Assembly" || OLD_MAP.has(r.slug)) continue;
      const to = seatPath(r.slug);
      if (!/^\/seat\/[a-z-]+\/[a-z0-9-]+$/.test(to)) throw new Error(`${r.slug} has no permanent address (src/lib/words27.js)`);
      if (!by.has(to)) by.set(to, []);
      by.get(to).push(r);
    }
    for (const [to, rs] of by) {
      rs.sort((a, b) => when(a) - when(b));
      if (rs.every(isBye)) throw new Error(`${rs[0].slug}: a by-election without its seat. Add its spelling to SPELLING in src/lib/words27.js (it would open ${to}).`);
    }
    groups[st] = [...by.values()].sort((a, b) => a[0].constituencyNo - b[0].constituencyNo);
  }
  return groups[st];
}
/** Entries of seats_index.json for the latest result of every assembly seat of a state. */
const latestSeats = (st) => (ASSEMBLY_STATES.includes(st) ? seatsOf27(st).map((rs) => INDEX_OF[rs[rs.length - 1].slug]) : []);
const INDEX_OF = Object.fromEntries(seats.map((x) => [x.slug, x]));

const ranked = (r) => {
  const all = r.candidates || [];
  return { real: all.filter((k) => !isNota(k)).sort((a, b) => Number(b.isWinner) - Number(a.isWinner) || (b.votesNum ?? -1) - (a.votesNum ?? -1)), nota: all.filter(isNota) };
};
const isF = (k) => /^f/i.test(String(k?.sex || ""));

function seatCtx(rs) {
  const r = rs[rs.length - 1];
  const general = [...rs].reverse().find((x) => !isBye(x)) || r;
  const st = r.stateSlug;
  const { real } = ranked(r);
  const [w, second] = real;
  const unopposed = r.status === "unopposed";
  const cast = toNum(r.totalVotes);
  const voters = toNum(r.electors);
  const margin = unopposed ? null : r.marginNum ?? (w.votesNum != null && second?.votesNum != null ? w.votesNum - second.votesNum : null);
  const gw = ranked(general).real[0];
  return {
    lang: LANG,
    today: TODAY,
    place: tidyPlace(seatName(general.slug, general.title)),
    placeEn: tidyPlace(general.title),
    st: stateNm(st, r.state),
    house: houseOf(st, general.year),
    no: general.constituencyNo,
    type: r.seatType,
    genYear: general.year,
    termEnds: F27.termEnds[st],
    vote: voteOf(F27, st, general.constituencyNo, LANG),
    res: {
      year: r.year,
      bye: isBye(r),
      unopposed,
      name: person(w.name),
      f: isF(w),
      party: partyWord(w.party),
      partyFull: hi() ? partyWord(w.party) : partyFull(w.party),
      partyName: partyInWords(w.party),
      votes: w.votesNum,
      margin,
      share: margin !== null && cast ? (margin / cast) * 100 : null,
      voteShare: w.share ?? (cast && w.votesNum ? (w.votesNum / cast) * 100 : null),
      cast,
      voters,
      turnout: cast && voters && cast <= voters ? (cast / voters) * 100 : null,
      avg: isBye(r) ? null : stateTurnout(st, r.year),
      people: unopposed ? null : real.length,
      lost: depositsLost((r.candidates || []).map((k) => ({ votes: k.votesNum, won: k.isWinner, nota: isNota(k) }))),
      ru: !unopposed && second && second.votesNum != null ? { name: person(second.name), f: isF(second), party: partyWord(second.party), partyName: partyInWords(second.party), votes: second.votesNum } : null,
    },
    change: changeOf(F27, r.slug, r.year, isBye(r)),
    gen: isBye(r) && general !== r ? { year: general.year, name: person(gw.name), f: isF(gw), party: partyWord(gw.party) } : null,
  };
}

const ps = (list) => list.map((t) => `<p>${esc(t)}</p>`).join("");
const rich = (text) => bold(text).map((x, i) => (i % 2 ? `<strong>${esc(x)}</strong>` : esc(x))).join("");
/** "What changed since the election" (P4-1), the same words as the box in src/components/WhoSits.tsx. */
function changesHtml(h, st) {
  const t = BOX[LANG];
  const list = changesOf(SITS, h, st);
  const S = (slug) => stateNm(slug, stateBySlug[slug].state);
  const note = `<p>${esc(checkedNote(SITS, h, st, LANG, S))}</p>`;
  if (!list.length) return `<h2>${t.title}</h2>${note}`;
  return `<h2>${t.title}</h2><p>${changeCounts(list).map(([k, x]) => esc(t.n[k](x))).join(" · ")}</p><ul>${list
    .map((i) => {
      const place = [seatWord(i, LANG), !st || !i.seat ? S(i.st) : ""].filter(Boolean).join(" · ");
      return `<li>${i.at ? `<a href="${href(i.h === "AS" ? `/seat/${i.at}` : seatPath(i.at))}">${esc(place)}</a>` : esc(place)}: ${rich(changeSentence(i, LANG, partyWord))} ${t.src}: ${i.src.map((x) => `<a href="${esc(x[1])}" rel="noopener">${esc(srcLabel(x, LANG))}</a>`).join(" · ")}</li>`;
    })
    .join("")}</ul>${note}`;
}
/** The banner of a seat page, for a seat that is empty or whose member changed party. */
const bannerHtml = (change) => {
  const b = seatBanner(change, LANG, (code) => (hi() || code === "IND" ? partyWord(code) : partyFull(code)));
  return b ? `<p>${rich(b.text)}</p>` : "";
};
const faq = (title, list, rollTo) => `<h2>${title}</h2>${list.map((x) => `<h3>${esc(x.q)}</h3><p>${esc(x.a)}${x.list && rollTo ? ` <a href="${href(rollTo)}">${tr("Step by step", "पूरा तरीका")}</a>` : ""}</p>`).join("")}`;
const QA = () => tr("Questions people ask", "लोग ये भी पूछते हैं");
/** "Close fight": won by less than 2 of every 100 votes (P4-5). */
const closeNote = (x) => (closeFight(x) ? ` ${CLOSE_FIGHT[LANG].tag}: ${tr(CLOSE_FIGHT.en.tip[0].toLowerCase() + CLOSE_FIGHT.en.tip.slice(1), CLOSE_FIGHT.hi.tip)}${tr(".", "।")}` : "");
const resultName = (r) => tr(`${r.year} ${isBye(r) ? "by-election" : "general election"}`, `${r.year} ${isBye(r) ? "उपचुनाव" : "आम चुनाव"}`);

function seatPage(rs) {
  const r = rs[rs.length - 1];
  const c = seatCtx(rs);
  const h = seatHead(c, partyWord);
  const st = r.stateSlug;
  const url = seatPath(r.slug);
  const all = seatsOf27(st);
  const i = all.indexOf(rs);
  const near = [all[i - 1], all[i + 1], ...(c.vote ? all.filter((x) => x !== rs && x !== all[i - 1] && x !== all[i + 1] && voteOf(F27, st, x[0].constituencyNo, LANG)?.districtEn === c.vote.districtEn) : [])].filter(Boolean).slice(0, 9);
  const name = (x) => tidyPlace(seatName(x[0].slug, x[0].title));
  const nextT = c.vote ? tr("Next election: 2027", "अगला चुनाव: 2027") : tr("Next election", "अगला चुनाव");
  const short = c.vote?.short;
  const qa = seatQuestions(c, partyWord);
  return {
    url,
    title: h.title,
    desc: h.desc,
    h1: h.h1,
    changed: F27.checked,
    faq: qa,
    crumbs: [{ name: c.st, url: `/state/${st}` }, { name: c.place, url }],
    body:
      bannerHtml(c.change) +
      `<p><strong>${c.change.empty ? tr("Last result", "पिछला नतीजा") : tr("MLA today", "मौजूदा विधायक")}: ${netaLink(r.slug, c.res.name)} (${esc(partyTrail(c.res.party, c.change.moved, LANG, partyWord))})</strong>, ${esc(wonBy(r.margin, c.res.f ? "F" : "M"))}, ${esc(resultName(r))}.${closeNote(c.res)}</p>` +
      `<h2>${nextT}</h2>${ps(nextLines(c, partyWord))}` +
      (c.vote ? `<p><a href="${href(`/elections/${st}-2027`)}">${esc(tr(`All about the ${short} election 2027`, `${short} चुनाव 2027 की पूरी जानकारी`))}</a> · <a href="${href(`/voter-list/${st}`)}">${esc(tr(`${short} voter list 2027`, `${short} वोटर लिस्ट 2027`))}</a></p>` : "") +
      `<h2>${tr("This seat in plain words", "यह सीट, आसान शब्दों में")}</h2><p>${esc(plainLines(c, partyWord).join(" "))}</p>` +
      [...rs].reverse().map((x) => resultTable(x)).join("") +
      faq(QA(), qa, `/voter-list/${st}`) +
      `<h2>${tr("Seats nearby", "पास की सीटें")}</h2><ul>${near.map((x) => `<li><a href="${href(seatPath(x[0].slug))}">${esc(name(x))}</a></li>`).join("")}</ul>` +
      `<p><a href="${href(`/vidhayak/${st}`)}">${esc(tr(`All MLAs of ${c.st}`, `${c.st} के सभी विधायक`))}</a> · <a href="${href(`/state/${st}`)}">${esc(tr(`All results of ${c.st}`, `${c.st} के सभी नतीजे`))}</a></p>`,
  };
}
/** One election at a seat: the key numbers, then every candidate. */
function resultTable(r) {
  const ex = seatExtra(r);
  return `<h2>${esc(tr(`${resultName(r)}: full result`, `${resultName(r)}: पूरा नतीजा`))}</h2><table>${row(tr("Margin", "जीत का अंतर"), marginCell(r.margin))}${ex.rows}</table>${ex.more.replace(/^<h2>.*?<\/h2>/, "")}`;
}

// ---------- the 2027 election of a state, and its voter list ----------
const countBy = (list) => Object.entries(list.reduce((o, r) => ((o[ranked(r).real[0].party] = (o[ranked(r).real[0].party] || 0) + 1), o), {})).map(([p, k]) => ({ p, n: k })).sort((a, b) => b.n - a.n || a.p.localeCompare(b.p));
function electionCtx(st) {
  const s = F27.states[st];
  const all = seatsOf27(st);
  const latest = all.map((rs) => rs[rs.length - 1]);
  const general = all.map((rs) => [...rs].reverse().find((x) => !isBye(x)));
  const cm = homeStates[st]?.cm;
  const house = houseOf(st, general[0].year);
  return {
    c: {
      lang: LANG, slug: st, today: TODAY, st: stateNm(st, general[0].state), short: tr(s.short, s.shortHi), house, majority: Math.floor(house / 2) + 1,
      sc: general.filter((r) => r.seatType === "SC").length, stSeats: general.filter((r) => r.seatType === "ST").length,
      s, file: F27, genYear: general[0].year, byes: all.reduce((a, rs) => a + rs.filter(isBye).length, 0), ...houseToday(latest.map((r) => ({ slug: r.slug, year: r.year, bye: isBye(r), party: ranked(r).real[0].party })), F27), then: countBy(general),
      cm: cm ? { name: cm.n, party: cm.p } : null, partyOf: partyWord,
    },
    latest, general, byNo: new Map(latest.map((r) => [r.constituencyNo, r])),
  };
}
const placeOf = (r) => tidyPlace(seatName(r.slug, r.title));
const seatA = (r) => `<a href="${href(seatPath(r.slug))}">${esc(placeOf(r))}</a>`;
const outside = (url, label) => `<a href="${esc(url)}" rel="noopener">${esc(label)}</a>`;
const newsLine = (urls) => `<p>${tr("News", "ख़बरें")}: ${urls.map((u) => outside(u, new URL(u).hostname.replace(/^www\./, ""))).join(", ")}</p>`;

function electionPage(st) {
  const { c, latest, general, byNo } = electionCtx(st);
  const { s } = c;
  const h = electionHead(c);
  const lines = electionLines(c);
  const t = electionTable(c);
  const named = namedIn(F27, st, LANG);
  const close = general.filter((r) => r.marginNum > 0).sort((a, b) => a.marginNum - b.marginNum).slice(0, 9);
  const phases = s.last.phases.length > 1 ? phaseDistricts(s, s.last.phases, LANG, (n) => placeOf(byNo.get(n))) : [];
  return {
    url: `/elections/${st}-2027`,
    title: h.title,
    desc: h.desc,
    h1: h.h1,
    changed: F27.checked,
    crumbs: [{ name: tr("Elections", "चुनाव"), url: "/elections" }, { name: h.h1, url: `/elections/${st}-2027` }],
    body:
      `<p><strong>${esc(lines[0])}</strong></p><h2>${tr("When is the election?", "चुनाव कब है?")}</h2>` +
      `<table><tr>${t.head.map((x) => `<th>${esc(x)}</th>`).join("")}</tr>${t.rows.map((r) => `<tr>${r.map((x, i) => (i ? `<td>${esc(x)}</td>` : `<th>${esc(x)}</th>`)).join("")}</tr>`).join("")}</table>${ps(lines.slice(1))}` +
      `<h2>${tr("Who holds the seats today", "आज किसके पास कितनी सीटें हैं")}</h2><table><tr><th>${tr("Party", "पार्टी")}</th><th>${tr("Today", "आज")}</th><th>${c.genYear}</th></tr>${c.now.map((x) => `<tr><td>${esc(partyWord(x.p))}</td><td>${x.n}</td><td>${c.then.find((y) => y.p === x.p)?.n || 0}</td></tr>`).join("")}</table><p>${esc(todayNote(c))}</p>` +
      (c.empty.length ? `<p>${tr("Vacant today", "आज खाली सीटें")} (${c.empty.length}): ${c.empty.map((slug) => seatA(latest.find((r) => r.slug === slug))).join(", ")}</p>` : "") +
      `<h2>${tr("The closest seats last time", "पिछली बार की सबसे करीबी सीटें")}</h2><ul>${close.map((r) => `<li>${seatA(r)}: ${esc(person(ranked(r).real[0].name))} (${esc(partyWord(ranked(r).real[0].party))}), ${esc(wonBy(r.margin, ranked(r).real[0].sex))}</li>`).join("")}</ul>` +
      `<h2>${tr("Candidates named so far", "अब तक घोषित उम्मीदवार")}</h2>` +
      (named.length
        ? [...s.named].sort((a, b) => b.on.localeCompare(a.on)).map((b) => `<h3>${esc(partyWord(b.party))}, ${dateText(b.on, LANG)}</h3><ul>${named.filter((x) => x.party === b.party && x.on === b.on).map((x) => `<li>${seatA(byNo.get(x.no))}: ${esc(x.name)}</li>`).join("")}</ul><p>${outside(b.source, tr("Source", "स्रोत"))}</p>`).join("")
        : `<p>${tr("No party’s confirmed list for this state is in our record yet. Names are added when a list is published.", "इस राज्य के लिए अभी किसी पार्टी की पक्की सूची हमारे रिकॉर्ड में नहीं है। सूची आते ही नाम यहाँ जुड़ेंगे।")}</p>`) +
      (s.note ? `<p>${esc(s.note[LANG])} ${outside(s.note.source, tr("Source", "स्रोत"))}</p>` : "") +
      (phases.length ? `<h2>${tr("Which day did your district vote last time?", "पिछली बार आपके ज़िले में किस दिन वोट पड़े थे?")}</h2><table>${phases.map((p) => `<tr><th>${dateText(p.date, LANG)}</th><td>${esc(p.districts.join(", "))}</td></tr>`).join("")}</table>` : "") +
      `<h2>${esc(tr(`All ${c.house} seats, district by district`, `सभी ${c.house} सीटें, ज़िले के हिसाब से`))}</h2>` +
      s.districts.map((d) => `<h3>${esc(tr(d.name, d.hi))}</h3><ul>${numbersIn(d.seats).map((n) => byNo.get(n)).filter(Boolean).map((r) => { const ch = changeOf(F27, r.slug, r.year, isBye(r)); return `<li>${r.constituencyNo}. ${seatA(r)}: ${esc(person(ranked(r).real[0].name))} (${esc(partyTrail(partyWord(ranked(r).real[0].party), ch.moved, LANG, partyWord))})${ch.empty ? tr(", seat vacant", ", सीट खाली") : ""}</li>`; }).join("")}</ul>`).join("") +
      faq(QA(), electionQuestions(c), `/voter-list/${st}`) +
      `<h2>${tr("Also voting in early 2027", "2027 की शुरुआत में यहाँ भी चुनाव हैं")}</h2><ul>${VOTING_2027.filter((x) => x !== st).map((x) => `<li><a href="${href(`/elections/${x}-2027`)}">${esc(tr(`${F27.states[x].short} election 2027`, `${F27.states[x].shortHi} चुनाव 2027`))}</a></li>`).join("")}</ul>` +
      `<p><a href="${href(`/state/${st}`)}">${esc(tr(`All results of ${c.st}`, `${c.st} के सभी नतीजे`))}</a> · <a href="${href(`/vidhayak/${st}`)}">${esc(tr(`${c.st} MLA list`, `${c.st} विधायक लिस्ट`))}</a> · ${outside(F27.termsSource, tr("Election Commission: terms of the houses", "चुनाव आयोग: सदनों का कार्यकाल"))}</p>` +
      newsLine([F27.expected.source, ...s.news]),
  };
}

function rollPage(st) {
  const s = F27.states[st];
  const name = stateNm(st, stateBySlug[st].state);
  const short = tr(s.short, s.shortHi);
  const h = rollHead({ lang: LANG, slug: st, st: name, short, s });
  return {
    url: `/voter-list/${st}`,
    title: h.title,
    desc: h.desc,
    h1: h.h1,
    changed: F27.checked,
    crumbs: [{ name: tr("Voter list 2027", "वोटर लिस्ट 2027"), url: "/voter-list" }, { name, url: `/voter-list/${st}` }],
    body:
      `<p><strong>${tr("Final list", "फ़ाइनल लिस्ट")}: ${dateText(s.roll.final, LANG)}.</strong> ${outside(ROLL_LINKS.search, tr("Search your name now", "अभी अपना नाम खोजें"))}</p>` +
      rollSections({ lang: LANG, st: name, short, s, today: TODAY })
        .map((x) => {
          const text = ps(x.p || []);
          const rest = (x.steps ? `<ol>${x.steps.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>` : "") + (x.rows ? `<table>${x.rows.map(([a, b]) => `<tr><th>${esc(a)}</th><td>${esc(b)}</td></tr>`).join("")}</table>` : "");
          return `<h2 id="${x.id}">${esc(x.h)}</h2>${x.id === "forms" ? rest + text : text + rest}${x.links ? `<p>${x.links.map(([l, u]) => outside(u, l)).join(" · ")}</p>` : ""}`;
        })
        .join("") +
      `<h2>${tr("Voter lists of the other states", "दूसरे राज्यों की वोटर लिस्ट")}</h2><ul><li><a href="${href(`/elections/${st}-2027`)}">${esc(tr(`${short} election 2027`, `${short} चुनाव 2027`))}</a></li>${VOTING_2027.filter((x) => x !== st).map((x) => `<li><a href="${href(`/voter-list/${x}`)}">${esc(stateNm(x, stateBySlug[x].state))}</a></li>`).join("")}</ul>` +
      newsLine(s.news),
  };
}

function rollIndexPage() {
  const h = rollIndexHead(LANG);
  return {
    url: "/voter-list",
    title: h.title,
    desc: h.desc,
    h1: h.h1,
    changed: F27.checked,
    crumbs: [{ name: h.h1, url: "/voter-list" }],
    body: `<p>${esc(h.desc)}</p><ul>${VOTING_2027.map((x) => `<li><a href="${href(`/voter-list/${x}`)}">${esc(stateNm(x, stateBySlug[x].state))}</a>: ${tr("final list", "फ़ाइनल लिस्ट")} ${dateText(F27.states[x].roll.final, LANG)}</li>`).join("")}</ul><ul>${VOTING_2027.map((x) => `<li><a href="${href(`/elections/${x}-2027`)}">${esc(tr(`${F27.states[x].short} election 2027`, `${F27.states[x].shortHi} चुनाव 2027`))}</a></li>`).join("")}</ul>`,
  };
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
    .map((s) => `<li><a href="${href(`/state/${s.slug}`)}">${esc(stateNm(s.slug, s.name))}</a> (${seatsOf({ lsSeats: s.ls, vsSeats: s.vs, stateSlug: s.slug })})${s.cm ? `, ${tr("Chief Minister", "मुख्यमंत्री")}: ${esc(s.cm.n)} (${esc(party(s.cm.p))})` : ""}</li>`)
    .join("");

  // The strip NOW (P4-7), with full dates: this file does not count the days
  const nowHtml =
    (HOME.now.next.length ? `<h2>${tr("Coming dates", "आगे की तारीखें")}</h2><ul>${HOME.now.next.map((x) => `<li>${esc(shortDate(x.d, LANG))}: ${x.to ? `<a href="${href(x.to)}">${esc(x[LANG])}</a>` : esc(x[LANG])}</li>`).join("")}</ul>` : "") +
    (HOME.now.news.length ? `<h2>${tr("Latest changes", "ताज़ा बदलाव")}</h2><ul>${HOME.now.news.map((i) => `<li>${esc(shortDate(i.d, LANG))}: <a href="${href(i.at ? (i.h === "AS" ? `/seat/${i.at}` : seatPath(i.at)) : `/sansad/${i.st}`)}">${esc(changeNews(i, LANG, partyWord, (slug) => stateNm(slug, stateBySlug[slug].state)))}</a></li>`).join("")}</ul>` : "");
  page({
    url: "/",
    title: pageTitle("home", lang),
    desc: tr(
      `Who won your seat? ${n(T.mps)} MPs, ${n(T.mlas)} MLAs and ${n(T.sarpanch)} sarpanch results with winner, party, margin and the official source.`,
      `आपकी सीट से कौन जीता? ${n(T.mps)} सांसद, ${n(T.mlas)} विधायक और ${n(T.sarpanch)} सरपंच नतीजे — विजेता, दल, जीत का अंतर और सरकारी स्रोत।`
    ),
    h1: tr(`${BRAND}: every MP, MLA and sarpanch result`, "चुनाव प्लस: हर सांसद, विधायक और सरपंच का नतीजा"),
    body: tr(
      `<p>${n(T.mps)} sitting MPs, ${n(T.mlas)} MLAs from ${T.assemblies} assemblies and ${n(T.sarpanch)} sarpanch results, each linked to its official source.</p>`,
      `<p>${n(T.mps)} मौजूदा सांसद, ${T.assemblies} विधानसभाओं के ${n(T.mlas)} विधायक और ${n(T.sarpanch)} सरपंच नतीजे, हर नतीजा सरकारी स्रोत के साथ।</p>`
    ) + nowHtml + `<h2>${tr("Find your state", "अपना राज्य चुनें")}</h2><ul>${homeLinks}</ul>`,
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
  const creditList = `<h2>${tr("Photo credits", "फ़ोटो का श्रेय")}</h2><ul>${CM_CREDITS.credits
    .map((c) => `<li>${esc(c.n)}, ${esc(stateNm(c.slug, c.place))}: ${esc(c.by)}, ${esc(c.lic)} · <a href="${esc(c.src)}" rel="noopener">${esc(c.site || "Commons")}</a></li>`)
    .join("")}</ul>`;
  const simple = [
    ["/sansad", tr(`All ${T.mps} sitting Lok Sabha MPs: seat, state, party, age, terms, education, winning margin and court cases as declared by the MP.`, `लोकसभा के सभी ${T.mps} मौजूदा सांसद: सीट, राज्य, दल, उम्र, पढ़ाई, जीत का अंतर और सांसद के अपने हलफ़नामे में बताए केस।`), tr("Lok Sabha MPs", "लोकसभा सांसद"), mpStates + changesHtml("LS", "") + mpList],
    ["/vidhayak", tr(`All ${n(T.mlas)} MLAs of ${T.assemblies} Vidhan Sabhas: seat, party, votes, vote share and winning margin. See who holds each assembly and the closest wins.`, `${T.assemblies} विधानसभाओं के सभी ${n(T.mlas)} विधायक: सीट, दल, वोट, वोट हिस्सा और जीत का अंतर। किस विधानसभा में किसका बहुमत है और सबसे करीबी जीत।`), tr("MLAs", "विधायक"), mlaList + changesHtml("AS", "")],
    ["/netas", tr(`Search ${n(T.mps)} MPs and ${n(T.mlas)} MLAs by name, seat, state or party. Each profile shows the winning margin, votes and the official source.`, `${n(T.mps)} सांसदों और ${n(T.mlas)} विधायकों को नाम, सीट, राज्य या दल से खोजें। हर प्रोफ़ाइल में वोट, जीत का अंतर और सरकारी स्रोत।`), tr("Netas", "नेता")],
    ["/elections", tr(`Lok Sabha 2024 and ${T.assemblies} Vidhan Sabha results seat by seat: winner, party and margin, checked against ECI records.`, `लोकसभा 2024 और ${T.assemblies} विधानसभाओं के सीटवार नतीजे: विजेता, दल और जीत का अंतर, चुनाव आयोग के रिकॉर्ड से मिलाए हुए।`), tr("Elections", "चुनाव")],
    ["/panchayat", tr(`${n(T.sarpanch)} sarpanch results: every gram panchayat of Rajasthan (Oct-Nov 2026) and Telangana (2019), with the winner, the margin and who could stand.`, `${n(T.sarpanch)} सरपंच नतीजे: राजस्थान (अक्टूबर-नवंबर 2026) और तेलंगाना (2019) की हर ग्राम पंचायत, विजेता, जीत का अंतर और आरक्षण के साथ।`), tr("Sarpanch", "सरपंच"), hubList],
    ["/villages", tr(`Search your village or gram panchayat to see the sarpanch result, margin and source. ${n(T.sarpanch)} results so far.`, `अपना गाँव या ग्राम पंचायत खोजें और सरपंच का नतीजा, जीत का अंतर और स्रोत देखें। अब तक ${n(T.sarpanch)} नतीजे।`), tr("Villages", "गाँव")],
    ["/methodology", tr("Where our results come from: the official records of the Election Commission of India. What this site is not, and how to report a mistake.", "हमारे नतीजे कहाँ से आते हैं: भारत निर्वाचन आयोग के आधिकारिक रिकॉर्ड से। यह साइट क्या नहीं है, और गलती कैसे बताएँ।"), tr("Sources", "स्रोत")],
    ["/disclaimer", tr(`${BRAND} is an independent website, not run by any election commission, government or party. Every result links to its official source.`, "चुनाव प्लस एक स्वतंत्र वेबसाइट है; इसे कोई चुनाव आयोग, सरकार या दल नहीं चलाता। हर नतीजे के साथ सरकारी स्रोत का लिंक है।"), tr("Disclaimer", "अस्वीकरण"), creditList],
    ["/privacy", tr("No accounts and no personal details needed. What is saved on your device, what the server logs, and your rights under the DPDP Act, 2023.", "न खाता चाहिए, न निजी जानकारी। आपके फ़ोन पर क्या सेव होता है, सर्वर क्या देखता है और 2023 के डेटा कानून में आपके अधिकार।"), tr("Privacy", "गोपनीयता")],
    ["/terms", tr(`The rules for using ${BRAND}: sharing and quoting figures, no official status, and how to reach the Grievance Officer.`, "चुनाव प्लस के उपयोग के नियम: आंकड़े शेयर और उद्धृत करना, सरकारी दर्जा नहीं, और शिकायत अधिकारी से संपर्क।"), tr("Terms", "शर्तें")],
    ["/corrections", tr(`Mistakes we found on ${BRAND}, when we fixed them and how to report an error with the official document.`, "चुनाव प्लस पर मिली गलतियाँ, उन्हें कब ठीक किया गया और सरकारी दस्तावेज़ के साथ गलती कैसे बताएँ।"), tr("Corrections", "सुधार")],
  ];
  for (const [url, desc, name, extra = ""] of simple) {
    page({ url, title: pageTitle(url.slice(1), lang, T), desc, crumbs: [{ name, url }], body: `<p>${esc(desc)}</p>${extra}<h2>${tr("Browse by state", "राज्य के हिसाब से देखें")}</h2><ul>${stateLinks}</ul>` });
  }
  if (lang === "en") {
    // app aliases: real pages, but Google is told the main address
    page({ url: "/en", canonical: "/", title: pageTitle("home", lang), desc: pages[0].desc, body: `<ul>${stateLinks}</ul>` });
    page({ url: "/en/india/sansad-list", canonical: "/sansad", title: pageTitle("sansad", lang, T), desc: simple[0][1], crumbs: [{ name: "Sansad", url: "/sansad" }], body: `<p>${esc(simple[0][1])}</p>` });
  }

  // One page per state: all its MLAs (/vidhayak/bihar) and all its MPs (/sansad/bihar).
  // Titles and headlines: the same words as in src/pages/VidhayakPage.tsx and SansadPage.tsx.
  const tableOf = (heads, rows) => `<table><tr>${heads.map((h) => `<th>${h}</th>`).join("")}</tr>${rows.sort((a, b) => a.no - b.no).map((r) => `<tr><td>${r.no}</td><td>${r.seat}</td><td>${r.who}</td><td>${esc(r.party)}</td><td>${esc(r.won)}</td></tr>`).join("")}</table>`;
  const seatLink = (slug, name) => `<a href="${href(seatPath(slug))}">${esc(seatName(slug, name))}</a>`;
  const lineOf = (m) => ({ no: m.constituencyNo, seat: seatLink(m.seatSlug, m.seat), who: netaLink(m.seatSlug, person(m.name)), party: partyTrail(shortParty(m.wonFor || m.party), m.change?.moved, LANG, shortParty), won: marginCell(m.margin) });
  for (const s of states) {
    const st = stateNm(s.stateSlug, s.state);
    const slug = s.stateSlug;
    const elsewhere = (kind, title) => `<h2>${title}</h2><ul>${states.filter((x) => x.stateSlug !== slug && (kind === "sansad" || x.vsSeats)).map((x) => `<li><a href="${href(`/${kind}/${x.stateSlug}`)}">${esc(stateNm(x.stateSlug, x.state))}</a></li>`).join("")}</ul>`;
    const results = `<a href="${href(`/state/${slug}`)}">${esc(tr(`All results of ${st}`, `${st} के सभी नतीजे`))}</a>`;
    const own = MLAS_IN[slug];
    if (own) {
      const k = own.length;
      const gone = VACANT_IN[slug] || [];
      const of = HOUSE_SIZE[slug] || k + gone.length;
      const desc = tr(
        `${st} MLA list: ${k < of ? `${n(k)} of ${n(of)}` : `all ${n(k)}`} MLAs with seat, party and winning margin. ${topParties(own, 3)} seats. Elected in ${homeStates[slug].yr}, from Election Commission results.`,
        `${st} के ${k < of ? `${n(of)} में से ${n(k)}` : `सभी ${n(k)}`} विधायकों की लिस्ट: सीट, पार्टी और जीत का अंतर। ${topParties(own, 3)} सीटें। चुनाव ${homeStates[slug].yr}, चुनाव आयोग के नतीजों से।`
      );
      page({
        url: `/vidhayak/${slug}`,
        title: mlaListTitle({ lang, st, year: YEAR, n: k, of }),
        desc,
        h1: tr(`MLAs of ${st}`, `${st} के विधायक`),
        crumbs: [{ name: tr("MLAs", "विधायक"), url: "/vidhayak" }, { name: st, url: `/vidhayak/${slug}` }],
        body:
          `<p>${esc(desc)}</p><h2>${tr("Seats by party", "पार्टी के हिसाब से सीटें")}</h2><p>${esc(topParties(own, 99))}</p>` +
          `<h2>${esc(tr(`${st} MLA list, seat by seat`, `${st} के विधायक, सीट के हिसाब से`))}</h2>${tableOf([tr("No.", "नंबर"), tr("Seat", "सीट"), tr("MLA", "विधायक"), tr("Party", "पार्टी"), tr("Won by", "जीत का अंतर")], [...own.map(lineOf), ...gone.map((m) => ({ ...lineOf(m), who: tr("Vacant", "खाली"), party: "", won: "—" }))])}` +
          changesHtml("AS", slug) +
          `<p>${VOTING_2027.includes(slug) ? `<a href="${href(`/elections/${slug}-2027`)}">${esc(tr(`${st} election 2027`, `${st} चुनाव 2027`))}</a> · ` : ""}<a href="${href(`/sansad/${slug}`)}">${esc(tr(`MPs from ${st}`, `${st} के सांसद`))}</a> · ${results}</p>${elsewhere("vidhayak", tr("MLA lists of other states", "दूसरे राज्यों के विधायकों की लिस्ट"))}`,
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
      title: mpListTitle({ lang, st, year: YEAR, n: k, vacant: v, only: t1 }),
      desc,
      h1: tr(`MPs from ${st}`, `${st} के सांसद`),
      crumbs: [{ name: tr("Lok Sabha MPs", "लोकसभा सांसद"), url: "/sansad" }, { name: st, url: `/sansad/${slug}` }],
      body:
        `<p>${esc(desc)}</p><h2>${esc(tr(`${st} MP list, seat by seat`, `${st} के सांसद, सीट के हिसाब से`))}</h2>` +
        tableOf([tr("No.", "नंबर"), tr("Seat", "सीट"), tr("MP", "सांसद"), tr("Party", "पार्टी"), tr("Won by", "जीत का अंतर")], [...sitting.map(lineOf), ...empty.map((x) => ({ no: x.constituencyNo, seat: seatLink(x.seatSlug, x.seat), who: tr("Vacant", "खाली"), party: "—", won: "—" }))]) +
        changesHtml("LS", slug) +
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
    const vs = latestSeats(s.stateSlug); // every assembly seat once, with its latest result
    const li = (x) => `<li><a href="${href(seatPath(x.slug))}">${esc(seatName(x.slug, x.title))}</a>: ${netaLink(x.slug, person(x.leader))} (${esc(party(x.party))}), ${esc(wonBy(x.margin, fullSeat(x.stateSlug, x.slug)?.candidates?.find((k) => k.isWinner)?.sex))}</li>`;
    page({
      url: `/state/${s.stateSlug}`,
      title: tally.length ? stateTitle({ lang, st, house: hs.vs ? "AS" : "LS", party: partyWord(tally[0][0]), n: tally[0][1], of: total }) : tr(`${st} election results`, `${st} चुनाव नतीजे`),
      desc: tr(
        `${st}: ${cnt(s.lsSeats, "Lok Sabha seat", "Lok Sabha seats")}${s.vsSeats ? ` and ${cnt(s.vsSeats, "Vidhan Sabha seat", "Vidhan Sabha seats")}` : ""} with winner, party, margin and the official source.${s.latestAssemblyYear ? ` Latest assembly election: ${s.latestAssemblyYear}.` : ""}`,
        `${st} की ${n(s.lsSeats)} लोकसभा${s.vsSeats ? ` और ${n(s.vsSeats)} विधानसभा` : ""} सीटों के नतीजे: विजेता, दल, जीत का अंतर और सरकारी स्रोत।${s.latestAssemblyYear ? ` पिछला विधानसभा चुनाव: ${s.latestAssemblyYear}।` : ""}`
      ),
      crumbs: [{ name: st, url: `/state/${s.stateSlug}` }],
      body:
        (VOTING_2027.includes(s.stateSlug) ? `<p><a href="${href(`/elections/${s.stateSlug}-2027`)}">${esc(tr(`${st} election 2027: dates, candidates, voter list`, `${st} चुनाव 2027: तारीख, उम्मीदवार, वोटर लिस्ट`))}</a></p>` : "") +
        `<p>${vs.length ? `<a href="${href(`/vidhayak/${s.stateSlug}`)}">${esc(tr(`${st} MLA list`, `${st} विधायक लिस्ट`))}</a> · ` : ""}<a href="${href(`/sansad/${s.stateSlug}`)}">${esc(tr(`${st} MP list`, `${st} सांसद लिस्ट`))}</a></p>` +
        (tally.length ? `<h2>${hs.vs ? tr("Who holds the Vidhan Sabha today", "आज विधानसभा में किसकी कितनी सीटें") : tr("Lok Sabha seats by party", "लोकसभा सीटें, दल के हिसाब से")}</h2><ul>${tally.map(([c, k]) => `<li>${esc(party(c))}: ${k}</li>`).join("")}${hs.vs && hs.vac ? `<li>${party("VAC")}: ${hs.vac}</li>` : ""}</ul>` : "") +
        (ls.length ? `<h2>${tr("Lok Sabha seats", "लोकसभा सीटें")}</h2><ul>${ls.map(li).join("")}</ul>` : "") +
        (vs.length ? `<h2>${tr("Vidhan Sabha seats", "विधानसभा सीटें")}</h2><ul>${vs.map(li).join("")}</ul>` : ""),
    });
  }

  // assembly seats: one permanent page each, with the MLA of today, the next election and every result we hold
  for (const st of ASSEMBLY_STATES) for (const rs of seatsOf27(st)) page(seatPage(rs));

  // the 2027 elections and the voter lists
  for (const st of VOTING_2027) page(electionPage(st));
  for (const st of VOTING_2027) page(rollPage(st));
  page(rollIndexPage());

  // about and contact: the whole text, as in the app
  for (const [kind, doc] of Object.entries(aboutDocs(MAIL))) {
    const d = doc[lang];
    page({
      url: `/${kind}`,
      title: pageTitle(kind, lang),
      desc: d.brief.join(" "),
      h1: d.title,
      changed: F27.checked,
      crumbs: [{ name: d.title, url: `/${kind}` }],
      body:
        d.brief.map((t) => `<p>${esc(t)}</p>`).join("") +
        d.blocks.map((b) => `<h2>${esc(b.h)}</h2>${(b.p || []).map((t) => `<p>${esc(t)}</p>`).join("")}${b.list ? `<ul>${b.list.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}`).join(""),
    });
  }

  // seats
  for (const x of seats) {
    if (x.level === "Panchayat") continue; // sarpanch results have their own pages below
    if (x.level === "Assembly" && !OLD_MAP.has(x.slug)) continue; // assembly seats have one permanent page each, above
    const full = fullSeat(x.stateSlug, x.slug);
    const ex = seatExtra(full);
    const st = stateNm(x.stateSlug, stateBySlug[x.stateSlug]?.state || x.state);
    const lv = levelName(x.level);
    const place = seatName(x.slug, x.title).replace(/\s*[–—-]\s*Sarpanch$/i, "");
    const who = person(x.leader);
    const pt = party(x.party);
    const w = wonBy(x.margin, ex.sex);
    const bye = x.slug.includes("-bye-");
    const bare = place.replace(/\s*\((SC|ST|BL|एससी|एसटी|बीएल)\)$/, "");
    const [first, second] = ranked(full).real;
    const said = {
      lang, place: bare, year: x.year, bye, unopposed: full.status === "unopposed", who, f: isF(first), party: partyInWords(x.party), votes: first.votesNum,
      cast: toNum(full.totalVotes), voters: toNum(full.electors),
      share: first.share ?? null,
      margin: full.status === "unopposed" ? null : (full.marginNum ?? (first.votesNum != null && second?.votesNum != null ? first.votesNum - second.votesNum : null)),
      ru: full.status !== "unopposed" && second && second.votesNum != null ? { name: person(second.name), f: isF(second), party: partyInWords(second.party) } : null,
    };
    const qa = resultQuestions(said);
    page({
      url: `/seat/${x.slug}`,
      faq: qa,
      title: resultTitle({ lang, place: bare, house: x.level === "Lok Sabha" ? "LS" : "AS", year: x.year, bye, who, f: isFemale(ex.sex), party: partyWord(x.party), margin: numberOf(x.margin), unopposed: /unopposed/i.test(String(x.margin)) }),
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
        (x.level === "Lok Sabha" ? bannerHtml(changeOf(F27, x.slug, x.year, bye)) : "") +
        tr(
          `<p>${esc(place)}, ${esc(x.year)}: <strong>${esc(who)}</strong> (${esc(pt)}) <strong>${esc(w)}</strong>.${closeNote(said)}</p>`,
          `<p>${esc(place)} सीट पर ${esc(x.year)} में <strong>${esc(who)}</strong> (${esc(pt)}) <strong>${esc(w)}</strong>।${closeNote(said)}</p>`
        ) +
        `<table><tr><th>${tr("Seat", "सीट")}</th><td>${esc(place)} (${tr("no.", "नंबर")} ${esc(x.no)})</td></tr><tr><th>${tr("State", "राज्य")}</th><td><a href="${href(`/state/${x.stateSlug}`)}">${esc(st)}</a></td></tr>` +
        `<tr><th>${tr("House", "सदन")}</th><td>${esc(lv)}</td></tr><tr><th>${tr("Year", "साल")}</th><td>${esc(x.year)}</td></tr><tr><th>${tr("Winner", "विजेता")}</th><td>${netaLink(x.slug, who)}</td></tr>` +
        `<tr><th>${tr("Party", "दल")}</th><td>${esc(pt)}</td></tr><tr><th>${tr("Margin", "जीत का अंतर")}</th><td>${esc(marginCell(x.margin))}</td></tr>${ex.rows}</table>${ex.more}${faq(QA(), qa)}`,
    });
  }

  page({
    url: "/sarpanch-result",
    noindex: true,
    title: pageTitle("sarpanch", lang),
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
      title: panchayatTitle({ lang, st, dist: "", year: s.year, n: s.n }),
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
        title: panchayatTitle({ lang, st, dist: dn, year: s.year, n: d.n }),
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
      const said = {
        lang, place: r.gp, year: s.year, village: true, unopposed: Boolean(r.uo), who: r.win, party: "", votes: r.uo || r.v == null ? null : r.v,
        share: r.v != null && r.val ? (r.v / r.val) * 100 : null, margin: localMargin(r) ?? null, ru: !r.uo && r.ru && localMargin(r) !== undefined ? { name: r.ru, party: "" } : null,
        cast: bad.includes("pe") ? null : (r.pol ?? null), voters: r.el ?? null,
      };
      const qa = resultQuestions(said);
      page({
        url: `/seat/${r.slug}`,
        faq: qa,
        checkedOn: s.checked,
        title: villageTitle({ lang, gp: r.gp, year: s.year, who: r.win, margin: localMargin(r) ?? null, unopposed: localMargin(r) === null }),
        desc: tr(
          `${r.gp} gram panchayat (${r.bl} block, ${dn}, ${st}): ${r.win} ${won} in the ${s.year} sarpanch election.${turnout ? ` Turnout ${turnout}.` : ""}`,
          `${r.gp} ग्राम पंचायत (${r.bl} ब्लॉक, ${dn}, ${st}): ${s.year} के सरपंच चुनाव में ${r.win} ${won}।${turnout ? ` मतदान ${turnout}।` : ""}`
        ),
        h1: tr(`${r.gp} sarpanch result ${s.year}`, `${r.gp} सरपंच चुनाव ${s.year} का नतीजा`),
        crumbs: [top, { name: st, url: `/panchayat/${s.slug}` }, { name: dn, url: `/panchayat/${s.slug}/${r.d.slug}` }, { name: r.gp, url: `/seat/${r.slug}` }],
        body:
          `<p><strong>${esc(r.win)}</strong> ${esc(won)}.${closeNote(said)}</p><table>` +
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
          (next.length ? `<h2>${esc(tr(`Other gram panchayats in ${r.bl} block`, `${r.bl} ब्लॉक की दूसरी ग्राम पंचायतें`))}</h2><ul>${next.map(li).join("")}</ul>` : "") +
          faq(QA(), qa),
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
    const gone = m.change?.empty;
    const since = isMp ? "" : changeLines({ lang: LANG, name: who, f: /^f/i.test(m.gender || ""), change: m.change, soon: VOTING_2027.includes(m.stateSlug) }, partyWord).map((x) => ` ${x}`).join("");
    const wonFor = m.wonFor ? tr(` for ${party(m.wonFor)}`, ` (${party(m.wonFor)} से)`) : "";
    const full = tr(m.partyFull || pt, NAMES_HI.partyFull?.[m.party] || pt);
    const extra = NAMES_HI.mps?.[m.id] || [];
    // The person who came 2nd, only when the votes of both add up to the margin (same rule as the home page)
    const [first, second] = (fullSeat(m.stateSlug, m.seatSlug)?.candidates || []).filter((k) => !isNota(k)).sort((a, b) => (b.votesNum ?? -1) - (a.votesNum ?? -1));
    const ru = second && first.votesNum != null && second.votesNum != null && n(first.votesNum - second.votesNum) === String(m.margin).match(/[\d,]+/)?.[0] ? second : null;
    const near = (isMp ? MPS_IN : MLAS_IN)[m.stateSlug].filter((x) => x.id !== m.id).sort((a, b) => Math.abs(a.constituencyNo - m.constituencyNo) - Math.abs(b.constituencyNo - m.constituencyNo)).slice(0, 4);
    const share = [m.votes && m.votes !== "—" ? tr(`${m.votes} votes`, `${m.votes} वोट`) : "", m.voteShare && m.voteShare !== "—" ? `(${m.voteShare})` : ""].filter(Boolean).join(" ");
    const desc = tr(
      gone
        ? `${who} (${full}) was the MLA for ${seat}, ${st}, ${w} in ${year}${share ? ` with ${share}` : ""}.${since}`
        : `${who} (${full}) is the ${role} for ${seat}, ${st}. ${w.replace(/^./, (c) => c.toUpperCase())} in ${year}${wonFor}${share ? ` with ${share}` : ""}.${since}${isMp && m.declaredCases != null ? ` Cases declared: ${m.declaredCases}.` : ""}`,
      gone
        ? `${who} (${full}) ${seat}, ${st} से विधायक ${/^f/i.test(m.gender || "") ? "थीं" : "थे"}। ${year} में ${w}${share ? `, मिले ${share}` : ""}।${since}`
        : `${who} (${full}) ${seat}, ${st} से ${role} हैं। ${year} में ${w}${wonFor}${share ? `, मिले ${share}` : ""}।${since}${isMp && m.declaredCases != null ? ` घोषित मामले: ${m.declaredCases}।` : ""}`
    );
    page({
      url: `/neta/${m.id}`,
      title: netaTitle({ lang, who, party: partyWord(m.party), role: isMp ? "MP" : "MLA", seat, margin: m.margin, f: isFemale(m.gender), gone: Boolean(gone) }),
      desc,
      about: { "@type": "Person", name: who, jobTitle: gone ? tr("Former Member of the Legislative Assembly", "पूर्व विधायक") : tr(isMp ? "Member of Parliament, Lok Sabha" : "Member of the Legislative Assembly", role), ...(/^(IND|Independent|NONE)$/i.test(m.party) ? {} : { affiliation: { "@type": "PoliticalParty", name: full } }) },
      h1: gone ? tr(`${who}, former MLA for ${seat}`, `${who}, ${seat} के पूर्व विधायक`) : tr(`${who}, ${role} for ${seat}`, `${who}, ${seat} से ${role}`),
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
        (m.seatSlug ? `<p><a href="${href(seatPath(m.seatSlug))}">${isMp ? tr("Full seat result", "सीट का पूरा नतीजा") : esc(tr(`${tidyPlace(seat)} Vidhan Sabha: all results and the next election`, `${tidyPlace(seat)} विधानसभा: सभी नतीजे और अगला चुनाव`))}</a></p>` : "") +
        (near.length
          ? `<h2>${esc(tr(`More ${role}s from ${st}`, `${st} के दूसरे ${role}`))}</h2><ul>${near.map((x) => `<li>${netaLink(x.seatSlug, person(x.name))} (${esc(party(x.party))}): ${esc(seatName(x.seatSlug, x.seat))}</li>`).join("")}</ul><p><a href="${href(`/${isMp ? "sansad" : "vidhayak"}/${m.stateSlug}`)}">${esc(tr(`${st} ${role} list`, `${st} ${role} लिस्ट`))}</a> · <a href="${href(`/state/${m.stateSlug}`)}">${esc(tr(`All seats of ${st}`, `${st} की सभी सीटें`))}</a></p>`
          : ""),
    });
  };
  for (const m of mps) neta(m, true);
  for (const m of winners) neta(m, false);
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
  render({ lang: "en", checked: CHECKED, url: "/404", title: pageTitle("missing", "en"), desc: "This page does not exist. Search for your MP, MLA or sarpanch instead.", h1: "Page not found", body: `<p><a href="/">Go to the home page</a> or <a href="/netas">search for your neta</a>.</p>`, crumbs: [], noindex: true })
);

// Sitemaps, one per kind of page and language: Search Console then shows which kind Google has picked up.
// Pages that search engines should skip, or that only repeat another page, are left out.
// "2027" comes first: the five states that vote, every seat in them, their voter lists.
const NOW27 = new RegExp(`^/(?:elections/.+-2027|voter-list(?:/.+)?|seat/(?:${VOTING_2027.join("|")})/.+)$`);
const kindOf = (url) =>
  NOW27.test(url) ? "2027" : url.startsWith("/seat/local-") ? "sarpanch" : /^\/(seat\/ls-|neta\/mp-)/.test(url) ? "mps" : url.startsWith("/neta/") ? "mlas" : url.startsWith("/seat/") ? "assembly-seats" : "main";
const maps = {};
const ORDER = ["2027", "main", "assembly-seats", "mlas", "mps", "sarpanch"];
for (const kind of ORDER) for (const l of ["en", "hi"]) maps[`sitemap-${kind}-${l}.xml`] = [];
for (const p of written) if (!p.noindex && !p.canonical) maps[`sitemap-${kindOf(p.url)}-${p.lang}.xml`].push(p);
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

// .htaccess: the address of a single assembly election opens the seat's permanent page
const ht = path.join(DIST, ".htaccess");
const MARK = "# SEAT-ADDRESSES";
let rules = fs.readFileSync(ht, "utf8");
if (!rules.includes(MARK)) throw new Error(`public/.htaccess has lost its line "${MARK}"`);
rules = rules.replace(
  MARK,
  [
    ...Object.entries(SPELLING).map(([slug]) => `RewriteRule ^(hi/)?seat/${slug}$ /$1${seatPath(slug).slice(1)} [R=301,L]`),
    `RewriteCond %{REQUEST_URI} !^/(?:hi/)?seat/(?:${[...OLD_MAP].join("|")})$`,
    `RewriteRule ^(hi/)?seat/ae-\\d{4}-(?:bye-)?(${ASSEMBLY_STATES.join("|")})-([a-z0-9-]+)$ /$1seat/$2/$3 [R=301,L]`,
  ].join("\n")
);
// The visitor counter (src/data/analytics.json) needs two more hosts in the security rules; without it they stay closed
if (ANALYTICS.ga4) {
  const before = rules;
  rules = rules
    .replace("script-src 'self';", "script-src 'self' https://www.googletagmanager.com;")
    .replace("connect-src 'self';", "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com;")
    .replace("img-src 'self' data:;", "img-src 'self' data: https://*.google-analytics.com https://www.googletagmanager.com;");
  if (before === rules) throw new Error("the Content-Security-Policy in public/.htaccess has changed: the visitor counter would be blocked");
}
fs.writeFileSync(ht, rules);

const long = pages.filter((p) => p.title.length > MAX_TITLE || p.desc.length > 155).length;
console.log(`make-pages: ${seen.size} pages (${pages.filter((p) => p.lang === "hi").length} Hindi), ${Object.values(maps).reduce((a, l) => a + l.length, 0)} in ${Object.keys(maps).length} sitemaps, ${long} over length limits, site ${SITE}`);
