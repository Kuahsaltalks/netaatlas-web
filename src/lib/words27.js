// Addresses and sentences used twice: by the app (what people see) and by scripts/make-pages.mjs (the page files that
// Google, Bing and AI read). One source, so both always say the same. Plain JavaScript on purpose: the page maker runs it too.
// Types: words27.d.ts. Facts about the 2027 elections: public/data/elections-2027.json; who sits today: who_sits_today.json.

/* ---------------- one permanent address for every assembly seat ---------------- */

/** The 31 states and territories with a Vidhan Sabha, as written in addresses. */
export const ASSEMBLY_STATES = [
  'andhra-pradesh', 'arunachal-pradesh', 'assam', 'bihar', 'chhattisgarh', 'delhi', 'goa', 'gujarat', 'haryana', 'himachal-pradesh',
  'jammu-and-kashmir', 'jharkhand', 'karnataka', 'kerala', 'madhya-pradesh', 'maharashtra', 'manipur', 'meghalaya', 'mizoram', 'nagaland',
  'odisha', 'puducherry', 'punjab', 'rajasthan', 'sikkim', 'tamil-nadu', 'telangana', 'tripura', 'uttar-pradesh', 'uttarakhand', 'west-bengal',
];

/** By-election reports that spell the seat differently from the general election. */
export const SPELLING = {
  'ae-2022-bye-bihar-bochaha': 'bochahan',
  'ae-2024-bye-gujarat-vaghodia': 'vaghodiya',
  'ae-2022-bye-rajasthan-sardar-shahar': 'sardarshahar',
  'ae-2024-bye-uttar-pradesh-sisamau': 'sishamau',
  'ae-2024-bye-uttar-pradesh-dudhi': 'duddhi',
  'ae-2023-bye-uttar-pradesh-suar-tanda': 'suar',
  'ae-2024-bye-uttarakhand-manglore': 'manglaur',
  'ae-2024-bye-west-bengal-bhagabangola': 'bhagawangola',
  'ae-2024-bye-west-bengal-bagdah': 'bagda',
};

/** Assam redrew its seats in 2023. By-elections held under the old map belong to no seat of today, so each keeps its own page. */
export const OLD_MAP = new Set([
  'ae-2024-bye-assam-dholai', 'ae-2024-bye-assam-sidli', 'ae-2024-bye-assam-bongaigaon',
  'ae-2024-bye-assam-bihali', 'ae-2024-bye-assam-samaguri', 'ae-2022-bye-assam-majuli',
]);

const RESULT = new RegExp(`^ae-\\d{4}-(?:bye-)?(${ASSEMBLY_STATES.join('|')})-(.+)$`);

/** "ae-2022-bye-uttar-pradesh-khatauli" -> "/seat/uttar-pradesh/khatauli". Lok Sabha and sarpanch results keep their address. */
export function seatPath(slug) {
  const m = OLD_MAP.has(slug) ? null : RESULT.exec(slug || '');
  return m ? `/seat/${m[1]}/${SPELLING[slug] || m[2]}` : `/seat/${slug}`;
}

/** The five states that vote in early 2027, biggest first. */
export const VOTING_2027 = ['uttar-pradesh', 'punjab', 'uttarakhand', 'manipur', 'goa'];

/* ---------------- small helpers ---------------- */

const MONTHS = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
};
/** "2027-01-04" -> "4 January 2027" */
export function dateText(iso, lang, withYear = true) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return `${d ? `${d} ` : ''}${MONTHS[lang][m - 1]}${withYear ? ` ${y}` : ''}`;
}
export const num = (n) => Number(n).toLocaleString('en-IN');
const p1 = (v) => Number(v).toFixed(1);
export const one = (n, a, b) => (Number(n) === 1 ? a : b);
/** "Lucknow Cantt." -> "Lucknow Cantt"; "(SC)" is shown separately. */
export const tidyPlace = (t) => String(t || '').replace(/\s*\((SC|ST|BL|GEN|एससी|एसटी|बीएल)\)\s*$/, '').replace(/\.$/, '').trim();

/** "1-3,7" -> [1, 2, 3, 7] */
export function numbersIn(ranges) {
  const out = [];
  for (const part of String(ranges || '').split(',').filter(Boolean)) {
    const [a, b] = part.split('-').map(Number);
    for (let i = a; i <= (b || a); i++) out.push(i);
  }
  return out;
}
const inside = (ranges, no) =>
  String(ranges || '').split(',').some((part) => {
    const [a, b] = part.split('-').map(Number);
    return no >= a && no <= (b || a);
  });

/** Which phase a seat is in: { date, phase, phases }, or null. */
const phaseOf = (phases, no) => {
  const i = (phases || []).findIndex((p) => inside(p.seats, no));
  return i < 0 ? null : { date: phases[i].date, phase: i + 1, phases: phases.length };
};

/** who_sits_today.json by seat: "goa/ponda" -> its items. Only items that may be shown (ok). */
const SEATS = new WeakMap();
function itemsAt(sits, at) {
  if (!sits) return [];
  let m = SEATS.get(sits);
  if (!m) {
    m = new Map();
    for (const i of sits.items) if (i.ok && i.at) m.set(i.at, [...(m.get(i.at) || []), i]);
    SEATS.set(sits, m);
  }
  return m.get(at) || [];
}

/**
 * What happened in a seat since the result we show: { empty, moved, quit }, or null each. Facts: public/data/who_sits_today.json,
 * which loadFacts27() and the build scripts add to the 2027 facts as "sits".
 *   empty { on, why } the seat has no member · moved { to, on, counted } counted = the party the House lists the MLA under,
 *   the one the totals use: a party change counts only once the House has accepted it · quit { on } a resignation not known to be accepted
 */
export function changeOf(file, slug, year, bye) {
  const out = { empty: null, moved: null, quit: null };
  if (!slug) return out;
  for (const i of itemsAt(file?.sits, seatPath(slug).slice(6))) {
    const since = Number((i.d || file.sits.checked).slice(0, 4));
    if (Number(year) > since || (bye && Number(year) === since)) continue; // a newer result ends it
    if (i.type === 'switched') {
      out.moved = { to: i.p2, on: i.d, counted: i.house || i.p, item: i };
      if (i.quit) out.quit = { on: i.quit, item: i };
    } else if (i.type === 'quit') out.quit = { on: i.d, item: i };
    else if (i.type !== 'bye') out.empty = { on: i.d, why: i.type, item: i };
  }
  return out;
}

const LEFT = {
  en: { died: (n) => `${n} died`, resigned: (n) => `${n} resigned`, disqualified: (n) => `${n} was disqualified` },
  hi: { died: (n) => `${n} के निधन`, resigned: (n) => `${n} के इस्तीफ़े`, disqualified: (n) => `${n} की सदस्यता रद्द होने` },
};
/** "INC, now BJP": the party of the result, and the one of today when it changed. */
export function partyTrail(party, moved, lang, partyOf) {
  if (!moved) return party;
  if (moved.to === 'NONE') return lang === 'hi' ? `${party}, अब बिना पार्टी` : `${party}, now without a party`;
  return lang === 'hi' ? `${party}, अब ${partyOf(moved.to)}` : `${party}, now ${partyOf(moved.to)}`;
}

/** One sentence about an empty seat. */
export const emptyLine = (name, e, lang) =>
  lang === 'hi' ? `${dateText(e.on, lang)} को ${LEFT.hi[e.why](name)} के बाद से यह सीट खाली है।` : `This seat has been vacant since ${dateText(e.on, lang)}, when ${LEFT.en[e.why](name)}.`;

/** Sentences about what changed since the result. soon: the state votes in 2027. */
export function changeLines({ lang, name, f, change, soon }, partyOf) {
  const d = (iso) => dateText(iso, lang);
  const hi = lang === 'hi';
  const { empty: e, moved: m, quit: q } = change;
  const out = [];
  if (e) out.push(emptyLine(name, e, lang), soon ? (hi ? 'नया विधायक 2027 के चुनाव में चुना जाएगा।' : 'The 2027 election will fill it.') : hi ? 'यहाँ उपचुनाव होना बाकी है।' : 'It waits for a by-election.');
  if (m && m.to === 'NONE') out.push(hi ? `${m.on ? `${d(m.on)} से ` : ''}${name} विधानसभा में किसी पार्टी में नहीं हैं।` : `${m.on ? `Since ${d(m.on)}, ` : ''}${name} has had no party in the House.`);
  else if (m) out.push(hi ? `${name} ${m.on ? `${d(m.on)} को ` : ''}${partyOf(m.to)} में शामिल ${f ? 'हुईं' : 'हुए'}।` : `${name} joined the ${partyOf(m.to)}${m.on ? ` on ${d(m.on)}` : ''}.`);
  if (q) out.push(hi ? `${name} ने ${d(q.on)} को विधायक पद से इस्तीफ़ा सौंपा। इस्तीफ़ा मंज़ूर होने की ख़बर हमें अभी नहीं मिली है।` : `${name} handed in a resignation as MLA on ${d(q.on)}. We have not seen a report that it was accepted.`);
  return out;
}

/** Everything the facts file knows about one seat. Null when the state does not vote in 2027. */
export function voteOf(file, stateSlug, no, lang) {
  const s = file?.states?.[stateSlug];
  if (!s) return null;
  const last = phaseOf(s.last.phases, no);
  const next = phaseOf(s.next.phases, no);
  const d = s.districts.find((x) => inside(x.seats, no));
  return {
    short: lang === 'hi' ? s.shortHi : s.short,
    district: d ? (lang === 'hi' ? d.hi : d.name) : null,
    districtEn: d ? d.name : null,
    termEnds: s.termEnds,
    announced: s.next.announced,
    next,
    nextCounting: s.next.counting,
    last,
    lastCounting: s.last.counting,
    roll: s.roll,
    expected: file.expected,
    checked: file.checked,
    named: namedIn(file, stateSlug, lang).filter((x) => x.no === no),
  };
}

/** Candidates named for 2027, one row each, the newest list first. */
export function namedIn(file, stateSlug, lang) {
  const s = file?.states?.[stateSlug];
  if (!s) return [];
  return s.named
    .flatMap((b) => Object.entries(b.names).map(([no, name]) => ({ no: Number(no), name: (lang === 'hi' && file.namesHi?.[name]) || name, party: b.party, on: b.on, source: b.source })))
    .sort((a, b) => b.on.localeCompare(a.on) || a.no - b.no);
}

/* ---------------- one assembly seat ---------------- */
// c = { lang, today, place, placeEn, st, house, type, no, vote, termEnds, res, gen }
//   res = { year, bye, unopposed, name, f, party, partyFull, votes, margin, share, cast, voters, turnout, avg, people, lost, ru }
//   ru = { name, f, party, votes } · gen = the general election before a by-election: { year, name, f, party }
//   change = changeOf(...): the seat is empty, or the MLA changed party, since that result

const ONLY = {
  en: { SC: 'only Scheduled Caste candidates can stand', ST: 'only Scheduled Tribe candidates can stand', BL: 'only Bhutia and Lepcha candidates can stand' },
  hi: { SC: 'सिर्फ़ अनुसूचित जाति के उम्मीदवार लड़ सकते हैं', ST: 'सिर्फ़ अनुसूचित जनजाति के उम्मीदवार लड़ सकते हैं', BL: 'सिर्फ़ भूटिया और लेप्चा उम्मीदवार लड़ सकते हैं' },
};

/** "in phase 4 of 7", or nothing when the whole state votes on one day. */
const phaseEn = (p) => (p && p.phases > 1 ? `, in phase ${p.phase} of ${p.phases}` : '');
const phaseHi = (p) => (p && p.phases > 1 ? ` (चरण ${p.phase}, कुल ${p.phases} चरण)` : '');

const namedText = (named, lang, partyOf) => named.map((x) => `${x.name} (${partyOf(x.party)})`).join(', ');

/** Sentences about the next election, in the order they are shown. */
export function nextLines(c, partyOf) {
  const { lang, place, st, vote: v } = c;
  const d = (iso, y) => dateText(iso, lang, y);
  if (!v) {
    return lang === 'hi'
      ? [`मौजूदा विधानसभा का कार्यकाल ${d(c.termEnds)} को पूरा होगा। अगला चुनाव उससे पहले होना है।`]
      : [`The present Vidhan Sabha’s term ends on ${d(c.termEnds)}. The next election is due before that.`];
  }
  const out = [];
  if (lang === 'hi') {
    if (v.next) {
      out.push(`${place} में ${d(v.next.date)} को वोट पड़ेंगे${phaseHi(v.next)}।${v.nextCounting ? ` गिनती ${d(v.nextCounting)} को होगी।` : ''}`);
    } else {
      out.push(`तारीखें अभी घोषित नहीं हुई हैं। ख़बरों के मुताबिक घोषणा ${d(v.expected.announce)} में हो सकती है और वोटिंग ${d(v.expected.from, false)}-${d(v.expected.to, false)} में। मौजूदा विधानसभा का कार्यकाल ${d(v.termEnds)} को पूरा होगा।`);
    }
    if (v.last) out.push(`पिछली बार यहाँ ${d(v.last.date)} को वोट पड़े थे${v.last.phases > 1 ? phaseHi(v.last) : `, पूरे ${st} के साथ`}। गिनती ${d(v.lastCounting)} को हुई थी।`);
    out.push(v.named.length ? `2027 के लिए अब तक घोषित नाम: ${namedText(v.named, lang, partyOf)}। बाकी नाम पार्टियों की सूची आते ही जुड़ेंगे।` : 'इस सीट के किसी उम्मीदवार का नाम अभी हमारे रिकॉर्ड में नहीं है। पार्टियों की सूची आते ही नाम यहाँ जुड़ेंगे।');
  } else {
    if (v.next) {
      out.push(`${place} votes on ${d(v.next.date)}${phaseEn(v.next)}.${v.nextCounting ? ` Votes are counted on ${d(v.nextCounting)}.` : ''}`);
    } else {
      out.push(`The dates are not announced yet. News reports expect them in ${d(v.expected.announce)}, with voting in ${d(v.expected.from, false)} and ${d(v.expected.to, false)}. The present Vidhan Sabha’s term ends on ${d(v.termEnds)}.`);
    }
    if (v.last) out.push(`Last time, this seat voted on ${d(v.last.date)}${v.last.phases > 1 ? phaseEn(v.last) : `, with all of ${st}`}. Votes were counted on ${d(v.lastCounting)}.`);
    out.push(v.named.length ? `Named for 2027 so far: ${namedText(v.named, lang, partyOf)}. Others are added when the parties publish their lists.` : 'No candidate for this seat is in our record yet. Names are added when the parties publish their lists.');
  }
  return out;
}

/** A few plain sentences about the seat and its last result. */
export function plainLines(c, partyOf) {
  const { lang, place, st, no, house, type, res: r, gen, vote } = c;
  const gone = c.change.empty;
  const only = ONLY[lang][type];
  const dist = vote?.district;
  const s = [];
  if (lang === 'hi') {
    s.push(`${place}, ${st} विधानसभा की ${house} सीटों में सीट नंबर ${no} है${dist ? ` और ${dist} ज़िले में आती है` : ''}।`);
    s.push(only ? `यह सीट आरक्षित है: यहाँ से ${only}।` : 'यह सामान्य सीट है: यहाँ से कोई भी चुनाव लड़ सकता है।');
    const when = r.bye ? `${r.year} के उपचुनाव में` : `${r.year} में`;
    if (r.unopposed) s.push(`${r.name} (${r.party}) ${gone ? 'यहाँ' : r.f ? 'यहाँ की विधायक हैं और' : 'यहाँ के विधायक हैं और'} ${when} निर्विरोध ${r.f ? 'चुनी गईं' : 'चुने गए'}, इसलिए वोटिंग नहीं हुई।`);
    else {
      s.push(gone ? `${when} यहाँ ${r.name} (${r.party}) ${num(r.votes)} वोट पाकर ${r.f ? 'जीती थीं' : 'जीते थे'}।` : `${r.name} (${r.party}) यहाँ ${r.f ? 'की' : 'के'} विधायक हैं। ${when} उन्हें ${num(r.votes)} वोट मिले।`);
      if (r.ru) s.push(`${r.ru.name} (${r.ru.party}) ${num(r.ru.votes)} वोट के साथ दूसरे नंबर पर ${r.ru.f ? 'रहीं' : 'रहे'}।`);
      if (r.share != null) s.push(`जीत का फ़र्क हर 100 वोट में ${p1(r.share)} वोट का था।`);
      if (r.people) s.push(`कुल ${r.people} उम्मीदवार थे।${r.lost ? ` इनमें से ${r.lost} की ज़मानत ज़ब्त हुई, क्योंकि उन्हें वैध वोटों के छठे हिस्से से ज़्यादा नहीं मिले।` : ''}`);
      if (r.turnout != null) s.push(`${num(r.voters)} मतदाताओं में से ${p1(r.turnout)}% ने वोट डाला${r.avg != null ? `; पूरे ${st} में यह ${p1(r.avg)}% था` : ''}।`);
    }
    if (r.bye && gen) s.push(`${gen.year} के आम चुनाव में यहाँ ${gen.name} (${gen.party}) ${gen.f ? 'जीती थीं' : 'जीते थे'}।`);
  } else {
    s.push(`${place} is seat number ${no} of ${house} in the ${st} Vidhan Sabha${dist ? `, in ${dist} district` : ''}.`);
    s.push(only ? `It is a reserved seat: ${only} here.` : 'It is an open seat: anyone can stand here.');
    const when = r.bye ? `in the ${r.year} by-election` : `in ${r.year}`;
    if (r.unopposed) s.push(`${r.name} (${r.party}) ${gone ? 'was' : 'is the MLA,'} elected unopposed ${when}. No one else stood, so there was no voting.`);
    else {
      s.push(gone ? `${r.name} (${r.party}) won here ${when} with ${num(r.votes)} votes.` : `${r.name} (${r.party}) is the MLA, elected ${when} with ${num(r.votes)} votes.`);
      if (r.ru) s.push(`${r.ru.name} (${r.ru.party}) came second with ${num(r.ru.votes)}.`);
      if (r.share != null) s.push(`The gap was ${p1(r.share)} of every 100 votes cast.`);
      if (r.people) s.push(`${r.people} ${one(r.people, 'person', 'people')} stood.${r.lost ? ` ${r.lost} of them lost the deposit, because they got no more than one sixth of the valid votes.` : ''}`);
      if (r.turnout != null) s.push(`${p1(r.turnout)}% of the ${num(r.voters)} voters came to vote${r.avg != null ? `; across ${st} it was ${p1(r.avg)}%` : ''}.`);
    }
    if (r.bye && gen) s.push(`In the ${gen.year} general election, ${gen.name} (${gen.party}) had won here.`);
  }
  return [...s, ...changeLines({ lang, name: r.name, f: r.f, change: c.change, soon: Boolean(vote) }, partyOf)];
}

/** Five questions people ask about a seat. `list: true` marks the one that links to the voter list page. */
export function seatQuestions(c, partyOf) {
  const { lang, place, st, res: r, vote: v, today } = c;
  const d = (iso, y) => dateText(iso, lang, y);
  const hi = lang === 'hi';
  const full = r.partyFull && r.partyFull !== r.party ? (hi ? r.partyFull : `${r.partyFull}, ${r.party}`) : r.party;
  const qa = [];
  const { empty: gone, moved } = c.change;
  const since = changeLines({ lang, name: r.name, f: r.f, change: c.change, soon: Boolean(v) }, partyOf).join(' ');
  const polls = hi ? `${r.year} के ${r.bye ? 'उपचुनाव' : 'चुनाव'} में` : `the ${r.year} ${r.bye ? 'by-election' : 'election'}`;
  const by = hi ? `${num(r.margin)} वोट से` : `by ${num(r.margin)} ${one(r.margin, 'vote', 'votes')}`;
  if (gone || moved) {
    const won = r.unopposed ? (hi ? `${polls} निर्विरोध ${r.f ? 'चुनी गई थीं' : 'चुने गए थे'}` : `was elected unopposed in ${r.year}`) : hi ? `${polls} ${by} ${r.f ? 'जीती थीं' : 'जीते थे'}` : `won ${polls} ${by}`;
    qa.push(
      hi
        ? { q: `${place} के विधायक कौन हैं?`, a: gone ? `अभी कोई नहीं। ${since} ${r.name} (${full}) ${won}।` : `${r.name}, जो ${full} से ${won}। ${since}` }
        : { q: `Who is the MLA of ${place}?`, a: gone ? `Nobody today. ${since} ${r.name} (${full}) ${won}.` : `${r.name}, who ${won} for the ${r.partyFull}. ${since}` }
    );
  } else qa.push(
    hi
      ? { q: `${place} के विधायक कौन हैं?`, a: `${r.name} (${full})। ${r.unopposed ? `${r.year} में निर्विरोध ${r.f ? 'चुनी गईं' : 'चुने गए'}` : `${r.year} के ${r.bye ? 'उपचुनाव' : 'चुनाव'} में ${num(r.margin)} वोट से ${r.f ? 'जीतीं' : 'जीते'}`}।${since ? ` ${since}` : ''}` }
      : { q: `Who is the MLA of ${place}?`, a: `${r.name} (${full}). ${r.unopposed ? `Elected unopposed in ${r.year}.` : `Won the ${r.year} ${r.bye ? 'by-election' : 'election'} by ${num(r.margin)} ${one(r.margin, 'vote', 'votes')}.`}${since ? ` ${since}` : ''}` }
  );
  if (v) {
    const last = v.last ? (hi ? ` पिछली बार यहाँ ${d(v.last.date)} को वोट पड़े थे${phaseHi(v.last)}।` : ` Last time this seat voted on ${d(v.last.date)}${phaseEn(v.last)}.`) : '';
    qa.push(
      hi
        ? { q: `${place} में 2027 का चुनाव कब है?`, a: v.next ? `${d(v.next.date)} को${phaseHi(v.next)}।${v.nextCounting ? ` गिनती ${d(v.nextCounting)} को।` : ''}` : `तारीख अभी घोषित नहीं हुई है (जाँचा गया ${d(v.checked)})।${last}` }
        : { q: `When is the ${place} election in 2027?`, a: v.next ? `On ${d(v.next.date)}${phaseEn(v.next)}.${v.nextCounting ? ` Counting is on ${d(v.nextCounting)}.` : ''}` : `The date is not announced yet (checked on ${d(v.checked)}).${last}` }
    );
    qa.push(
      hi
        ? { q: `2027 में ${place} से कौन-कौन उम्मीदवार हैं?`, a: v.named.length ? `अब तक: ${namedText(v.named, lang, partyOf)}। बाकी पार्टियों के नाम आते ही जोड़े जाएँगे।` : `अभी किसी पार्टी का नाम हमारे रिकॉर्ड में नहीं है।${r.people ? ` ${r.year} में यहाँ ${r.people} उम्मीदवार थे।` : ''}` }
        : { q: `Who are the candidates in ${place} for 2027?`, a: v.named.length ? `So far: ${namedText(v.named, lang, partyOf)}. Names from other parties are added when they are published.` : `No party’s candidate is in our record yet.${r.people ? ` In ${r.year}, ${r.people} ${one(r.people, 'person', 'people')} stood here.` : ''}` }
    );
  } else if (!r.unopposed && r.ru) {
    qa.push(
      hi
        ? { q: `${place} में जीत का अंतर कितना था?`, a: `${num(r.margin)} वोट: ${r.name} को ${num(r.votes)} और ${r.ru.name} (${r.ru.party}) को ${num(r.ru.votes)}।` }
        : { q: `By how many votes did ${r.name} win?`, a: `By ${num(r.margin)}: ${num(r.votes)} votes against ${num(r.ru.votes)} for ${r.ru.name} (${r.ru.party}).` }
    );
  }
  if (r.voters) {
    const then = v ? (v.roll.final > today ? (hi ? ` नई फ़ाइनल सूची ${d(v.roll.final)} को आएगी।` : ` The new final list comes out on ${d(v.roll.final)}.`) : hi ? ` नई फ़ाइनल सूची ${d(v.roll.final)} को आई।` : ` The new final list came out on ${d(v.roll.final)}.`) : '';
    qa.push(
      hi
        ? { q: `${place} में कितने मतदाता हैं?`, a: `${r.year} के ${r.bye ? 'उपचुनाव' : 'चुनाव'} की सूची में ${num(r.voters)} नाम थे।${then}` }
        : { q: `How many voters does ${place} have?`, a: `${num(r.voters)} were on the list for the ${r.year} ${r.bye ? 'by-election' : 'election'}.${then}` }
    );
  }
  if (v) {
    qa.push(
      hi
        ? { q: 'वोटर लिस्ट में अपना नाम कैसे देखें?', a: 'electoralsearch.eci.gov.in खोलें और वोटर कार्ड नंबर (EPIC), अपनी जानकारी या मोबाइल नंबर से खोजें। मुफ़्त हेल्पलाइन: 1950।', list: true }
        : { q: 'How do I check my name in the voter list?', a: 'Open electoralsearch.eci.gov.in and search by voter card (EPIC) number, by your details or by mobile number. Free helpline: 1950.', list: true }
    );
  } else {
    qa.push(
      hi
        ? { q: `${place} में अगला चुनाव कब होगा?`, a: `${st} की मौजूदा विधानसभा का कार्यकाल ${d(c.termEnds)} को पूरा होगा। अगला चुनाव उससे पहले होना है।` }
        : { q: `When is the next election in ${place}?`, a: `The term of the present ${st} Vidhan Sabha ends on ${d(c.termEnds)}. The next election is due before that.` }
    );
  }
  return qa;
}

/** Seat names that exist in two of the 2027 states: their titles also name the state. */
const TWINS = new Set(['Jalalabad', 'Patti', 'Rudrapur']);

/** Title, description and headline of a seat page. */
export function seatHead(c, partyOf) {
  const { lang, place, placeEn, st, res: r, vote: v, genYear } = c;
  const hi = lang === 'hi';
  const won = r.unopposed ? (hi ? `${r.year} में निर्विरोध` : `unopposed in ${r.year}`) : hi ? `${r.year} में ${num(r.margin)} वोट से जीत` : `won by ${num(r.margin)} ${one(r.margin, 'vote', 'votes')} in ${r.year}`;
  const which = TWINS.has(placeEn) ? (hi ? `, ${st}` : ` (${st})`) : '';
  const { empty: gone, moved } = c.change;
  const now = partyTrail(r.party, moved, lang, partyOf);
  const mla = gone
    ? hi ? `सीट अभी खाली है। पिछला नतीजा: ${r.name} (${r.party}), ${won}।` : `The seat is vacant today. Last result: ${r.name} (${r.party}), ${won}.`
    : hi ? `${v ? 'मौजूदा विधायक: ' : 'विधायक '}${r.name} (${now}), ${won}।` : `${v ? 'MLA today: ' : 'MLA '}${r.name} (${now}), ${won}.`;
  if (v) {
    return hi
      ? {
          title: `${place} विधानसभा 2027${which} (${placeEn} Vidhan Sabha): विधायक, उम्मीदवार, ${genYear} का नतीजा`,
          desc: `${place} (${st}) में 2027 में वोट पड़ेंगे। ${mla} सभी उम्मीदवार, मतदान और वोटर लिस्ट।`,
          h1: `${place} विधानसभा`,
        }
      : {
          title: `${place} Vidhan Sabha 2027${which}: MLA, Candidates, ${genYear} Result`,
          desc: `${place} (${st}) votes in 2027. ${mla} All candidates, turnout and voter list help.`,
          h1: `${place} Vidhan Sabha`,
        };
  }
  return hi
    ? {
        title: `${place} विधानसभा, ${st} (${placeEn}): ${gone ? 'सीट खाली' : `विधायक ${r.name} (${r.party})`}, ${r.year} ${r.bye ? 'उपचुनाव' : 'का नतीजा'}`,
        desc: `${place}, ${st}: ${mla} हर उम्मीदवार के वोट, मतदान और सरकारी स्रोत।`,
        h1: `${place} विधानसभा`,
      }
    : {
        title: `${place} Vidhan Sabha, ${st}: ${gone ? 'Seat Vacant' : `MLA ${r.name} (${r.party})`}, ${r.year} ${r.bye ? 'By-election' : 'Result'}`,
        desc: `${place}, ${st}: ${mla} Every candidate’s votes, the turnout and the official source.`,
        h1: `${place} Vidhan Sabha`,
      };
}

/** How many candidates lost their deposit: not elected, and no more than one sixth of all valid votes (NOTA is not a valid vote). */
export function depositsLost(candidates) {
  const real = candidates.filter((k) => !k.nota);
  if (real.length < 2 || real.some((k) => k.votes == null)) return null;
  const valid = real.reduce((a, k) => a + k.votes, 0);
  return real.filter((k) => !k.won && k.votes * 6 <= valid).length;
}
