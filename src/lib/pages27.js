// Sentences of the 2027 election pages and the voter list pages. Used by the app and by scripts/make-pages.mjs, so both say
// the same. Seat pages: words27.js. Types: pages27.d.ts. Facts: public/data/elections-2027.json.
import { pick } from './titles.js';
import { changeOf, dateText, num, numbersIn, one } from './words27.js';

/* ---------------- the 2027 election page of a state ---------------- */
// h = { lang, st, short, house, majority, sc, stSeats, s (facts of the state), file, now: [{ p, n }], then: [{ p, n }], byes, cm, empty, moved }

/**
 * The house as it is today, from the latest result of every seat: rows = [{ slug, year, bye, party }].
 * Empty seats are left out, and an MLA who changed party counts in the new one once the House has accepted it.
 */
export function houseToday(rows, file) {
  const n = new Map();
  const empty = [];
  let moved = 0;
  for (const r of rows) {
    const ch = changeOf(file, r.slug, r.year, r.bye);
    if (ch.empty) {
      empty.push(r.slug);
      continue;
    }
    if (ch.moved) moved++;
    const p = ch.moved ? ch.moved.counted : r.party;
    n.set(p, (n.get(p) || 0) + 1);
  }
  return { now: [...n].map(([p, k]) => ({ p, n: k })).sort((a, b) => b.n - a.n), empty, moved };
}

/** What the numbers of today include. */
export function todayNote({ lang, genYear, byes, empty, moved }) {
  const k = empty.length;
  if (lang === 'hi') {
    return [
      byes ? `${genYear} का चुनाव और उसके बाद के ${byes} उपचुनाव।` : `${genYear} के चुनाव से।`,
      k ? `${k} ${one(k, 'सीट खाली है', 'सीटें खाली हैं')}।` : '',
      moved ? 'पार्टी बदलने वाले विधायक नई पार्टी में तभी गिने जाते हैं, जब सदन इसे मान ले।' : '',
    ].filter(Boolean).join(' ');
  }
  return [
    byes ? `The ${genYear} election plus ${byes} ${one(byes, 'by-election', 'by-elections')} since.` : `From the ${genYear} election.`,
    k ? `${k} ${one(k, 'seat is', 'seats are')} vacant.` : '',
    moved ? 'An MLA who changed party is counted in the new one only after the House accepts it.' : '',
  ].filter(Boolean).join(' ');
}

const KAB = new Set(['uttar-pradesh', 'uttarakhand', 'punjab']); // where people type "kab hai"

export function electionHead({ lang, slug, st, short, house }) {
  const kab = KAB.has(slug) ? 'Kab Hai, ' : '';
  const en = `${short} Election 2027 Date: ${kab}`;
  const hi = `${short} चुनाव 2027 कब है (${slug === 'uttar-pradesh' ? 'UP' : enName(slug)} Election 2027)`;
  return lang === 'hi'
    ? {
        title: pick(`${hi}: तारीख, ${house} सीटें, उम्मीदवार`, `${hi}: तारीख, उम्मीदवार`, `${hi}: ${house} सीटें`, `${hi}: तारीख`, hi),
        desc: `${st} विधानसभा चुनाव 2027: तारीख कहाँ तक पहुँची, ${house} सीटें, आज किसके पास कितनी सीटें, 2022 का नतीजा, अब तक घोषित उम्मीदवार और वोटर लिस्ट।`,
        h1: `${short} चुनाव 2027`,
      }
    : {
        title: pick(`${en}${house} Seats, Candidates, MLAs`, `${en}${house} Seats, Candidates`, `${en}Candidates, MLAs`, `${en}Candidates`),
        desc: `${st} Vidhan Sabha election 2027: where the dates stand, all ${house} seats, who holds them today, the 2022 result, candidates named so far and the voter list.`,
        h1: `${short} Election 2027`,
      };
}
const enName = (slug) => slug.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

/** The answer at the top, then the facts behind it. */
export function electionLines({ lang, st, s, file }) {
  const d = (iso, y) => dateText(iso, lang, y);
  const n = s.next.phases.length;
  const first = n ? s.next.phases[0].date : null;
  const end = n ? s.next.phases[n - 1].date : null;
  const l = s.last.phases;
  if (lang === 'hi') {
    return [
      n
        ? `${st} में ${n > 1 ? `${d(first)} से ${d(end)} तक ${n} चरणों में` : `${d(first)} को`} वोट पड़ेंगे।${s.next.counting ? ` गिनती ${d(s.next.counting)} को होगी।` : ''}`
        : `${st} चुनाव 2027 की तारीखें अभी घोषित नहीं हुई हैं (जाँचा गया ${d(file.checked)})। ख़बरों के मुताबिक चुनाव आयोग ${d(file.expected.announce)} में तारीखें बता सकता है और वोटिंग ${d(file.expected.from, false)}-${d(file.expected.to, false)} में हो सकती है।`,
      `मौजूदा विधानसभा का कार्यकाल ${d(s.termEnds)} को पूरा होगा, इसलिए नई विधानसभा उससे पहले चुनी जानी है।`,
      `पिछली बार तारीखों की घोषणा ${d(s.last.announced)} को हुई थी, वोटिंग ${l.length > 1 ? `${d(l[0].date, false)} से ${d(l[l.length - 1].date)} तक ${l.length} चरणों में` : `${d(l[0].date)} को एक ही दिन`} हुई और गिनती ${d(s.last.counting)} को।`,
    ];
  }
  return [
    n
      ? `${st} votes ${n > 1 ? `in ${n} phases, from ${d(first)} to ${d(end)}` : `on ${d(first)}`}.${s.next.counting ? ` Votes are counted on ${d(s.next.counting)}.` : ''}`
      : `The dates of the ${st} election 2027 are not announced yet (checked on ${d(file.checked)}). News reports expect the Election Commission to announce them in ${d(file.expected.announce)}, with voting in ${d(file.expected.from, false)} and ${d(file.expected.to, false)}.`,
    `The present Vidhan Sabha’s term ends on ${d(s.termEnds)}, so a new one has to be elected before then.`,
    `Last time, the dates were announced on ${d(s.last.announced)}. Voting was ${l.length > 1 ? `in ${l.length} phases, from ${d(l[0].date, false)} to ${d(l[l.length - 1].date)}` : `on one day, ${d(l[0].date)}`}, and votes were counted on ${d(s.last.counting)}.`,
  ];
}

export function electionQuestions(h) {
  const { lang, st, short, house, majority, sc, stSeats, s, file, now, then, genYear, byes, cm, partyOf, today } = h;
  const d = (iso, y) => dateText(iso, lang, y);
  const top = (list, k) => list.slice(0, k).map((x) => `${partyOf(x.p)} ${x.n}`).join(', ');
  const named = s.named.reduce((a, b) => a + Object.keys(b.names).length, 0);
  const parties = [...new Set(s.named.map((b) => partyOf(b.party)))];
  const l = s.last.phases.length;
  const done = s.roll.final <= today;
  if (lang === 'hi') {
    return [
      { q: `${short} चुनाव 2027 कब है?`, a: electionLines(h)[0] },
      { q: `${st} में कितनी सीटें हैं और बहुमत के लिए कितनी चाहिए?`, a: `कुल ${house} सीटें हैं और बहुमत के लिए ${majority} चाहिए।${sc || stSeats ? ` ${[sc ? `${sc} सीटें अनुसूचित जाति` : '', stSeats ? `${stSeats} अनुसूचित जनजाति` : ''].filter(Boolean).join(' और ')} के लिए आरक्षित हैं।` : ''}` },
      { q: 'आज विधानसभा में किसकी कितनी सीटें हैं?', a: `${top(now, 4)}। ${todayNote(h)}${cm ? ` मुख्यमंत्री: ${cm.name} (${partyOf(cm.party)})।` : ''}` },
      { q: `${genYear} का चुनाव किसने जीता था?`, a: `${partyOf(then[0].p)} ने ${house} में से ${then[0].n} सीटें जीती थीं। उसके बाद: ${top(then.slice(1), 3)}।` },
      { q: '2027 के लिए किन पार्टियों ने उम्मीदवार बताए हैं?', a: named ? `हमारे रिकॉर्ड में अब तक ${named} नाम हैं: ${parties.join(', ')}। सूची नीचे है, हर नाम ख़बर या पार्टी की सूची से लिया गया है।` : 'अभी किसी पार्टी की पक्की सूची हमारे रिकॉर्ड में नहीं है। सूची आते ही नाम यहाँ जुड़ेंगे।' },
      { q: `${short} की नई वोटर लिस्ट कब आएगी?`, a: `फ़ाइनल लिस्ट ${d(s.roll.final)} को ${done ? 'आई' : 'आएगी'}।`, list: true },
      { q: 'पिछली बार कितने चरणों में चुनाव हुआ था?', a: l > 1 ? `${l} चरणों में, ${d(s.last.phases[0].date, false)} से ${d(s.last.phases[l - 1].date)} तक।` : `एक ही दिन में, ${d(s.last.phases[0].date)} को।` },
    ];
  }
  return [
    { q: `When is the ${short} election 2027?`, a: electionLines(h)[0] },
    { q: `How many seats does ${st} have, and how many make a majority?`, a: `${house} seats, and ${majority} make a majority.${sc || stSeats ? ` ${[sc ? `${sc} ${one(sc, 'seat is', 'seats are')} reserved for Scheduled Castes` : '', stSeats ? `${stSeats} ${sc ? '' : one(stSeats, 'seat is reserved ', 'seats are reserved ')}for Scheduled Tribes` : ''].filter(Boolean).join(' and ')}.` : ''}` },
    { q: 'Who holds the seats today?', a: `${top(now, 4)}. ${todayNote(h)}${cm ? ` The Chief Minister is ${cm.name} (${partyOf(cm.party)}).` : ''}` },
    { q: `Who won in ${genYear}?`, a: `${partyOf(then[0].p)} won ${then[0].n} of ${house} seats. Next came ${top(then.slice(1), 3)}.` },
    { q: 'Which parties have named candidates for 2027?', a: named ? `We have ${named} ${one(named, 'name', 'names')} so far, from ${parties.join(', ')}. The list is on this page. Each name comes from a party list or a news report.` : 'No party’s confirmed list is in our record yet. Names are added when a list is published.' },
    { q: `When does the new ${short} voter list come out?`, a: `The final list ${done ? 'came' : 'comes'} out on ${d(s.roll.final)}.`, list: true },
    { q: 'In how many phases was the last election?', a: l > 1 ? `${l} phases, from ${d(s.last.phases[0].date, false)} to ${d(s.last.phases[l - 1].date)}.` : `One. Everyone voted on ${d(s.last.phases[0].date)}.` },
  ];
}

/* ---------------- the voter list page of a state ---------------- */

export const ROLL_LINKS = {
  search: 'https://electoralsearch.eci.gov.in/',
  pdf: 'https://voters.eci.gov.in/download-eroll',
  forms: 'https://voters.eci.gov.in/',
  lateRule: 'https://ceodelhi.gov.in/PDFFolders/2024/Press_Release_forms_received_for_New_Voter_30_12_2024_English.pdf',
};

export function rollHead({ lang, slug, st, short, s }) {
  const hi = `${short} वोटर लिस्ट 2027 (${slug === 'uttar-pradesh' ? 'UP' : enName(slug)} Voter List)`;
  const d = (iso, y) => dateText(iso, lang, y);
  return lang === 'hi'
    ? {
        title: pick(`${hi}: नाम देखें, PDF, फ़ाइनल लिस्ट ${d(s.roll.final, false)}`, `${hi}: नाम देखें, PDF डाउनलोड`, `${hi}: नाम देखें, PDF`, `${hi}: नाम देखें`, hi),
        desc: `${st} की वोटर लिस्ट 2027 में अपना नाम कैसे देखें, बूथ की PDF कैसे डाउनलोड करें, नाम न हो तो कौन-सा फ़ॉर्म भरें। फ़ाइनल लिस्ट: ${d(s.roll.final)}।`,
        h1: `${short} वोटर लिस्ट 2027`,
      }
    : {
        title: pick(`${short} Voter List 2027: Check Your Name, PDF Download, Final List ${d(s.roll.final, false)}`, `${short} Voter List 2027: Check Your Name, PDF Download`, `${short} Voter List 2027: Check Your Name, PDF`),
        desc: `How to check your name in the ${st} voter list 2027, download the PDF of your booth, and what to do if your name is missing. Final list: ${d(s.roll.final)}.`,
        h1: `${short} Voter List 2027`,
      };
}

/** "13.58 crore" style numbers are kept exact when we have the exact number. */
const people = (r, lang) => (r.about ? (lang === 'hi' ? `करीब ${num(r.voters)}` : `about ${num(r.voters)}`) : num(r.voters));

/** Sections of the voter list page: { id, h, p?: [], steps?: [], rows?: [[left, right]], links?: [[label, url]] } */
export function rollSections({ lang, st, short, s, today, partyless }) {
  const r = s.roll;
  const d = (iso, y) => dateText(iso, lang, y);
  const open = today <= r.claimsUntil;
  const out = today >= r.final;
  if (lang === 'hi') {
    return [
      {
        id: 'dates',
        h: 'ज़रूरी तारीखें',
        p: [
          out
            ? `फ़ाइनल लिस्ट ${d(r.final)} को आ चुकी है। अभी अपना नाम देख लें।`
            : `फ़ाइनल लिस्ट ${d(r.final)} को आएगी। अभी जो लिस्ट दिख रही है वह ड्राफ़्ट है, यानी उसमें बदलाव हो सकते हैं।`,
        ],
        rows: [
          ['ड्राफ़्ट लिस्ट', d(r.draft)],
          ['दावे और आपत्ति की आख़िरी तारीख', `${d(r.claimsUntil)}${open ? '' : ' (बीत चुकी है)'}`],
          ['फ़ाइनल लिस्ट', d(r.final)],
          [r.votersIn === 'draft' ? `ड्राफ़्ट में मतदाता (${d(r.votersOn)})` : 'विशेष जाँच (SIR) के बाद मतदाता', people(r, lang)],
        ],
      },
      {
        id: 'check',
        h: 'लिस्ट में अपना नाम कैसे देखें',
        steps: [
          'चुनाव आयोग की साइट electoralsearch.eci.gov.in खोलें।',
          'तीन में से एक तरीका चुनें: वोटर कार्ड पर लिखा EPIC नंबर, आपकी जानकारी (नाम, उम्र, राज्य, ज़िला, विधानसभा), या मोबाइल नंबर।',
          `राज्य में ${st} चुनें, तस्वीर वाले अक्षर लिखें और खोजें।`,
          'नाम मिल जाए तो अपना मतदान केंद्र और भाग संख्या नोट कर लें।',
        ],
        links: [['अपना नाम खोजें', ROLL_LINKS.search]],
      },
      {
        id: 'pdf',
        h: 'पूरे बूथ की लिस्ट PDF में कैसे डाउनलोड करें',
        steps: [
          'voters.eci.gov.in/download-eroll खोलें।',
          `राज्य में ${st} और साल में 2027 चुनें।`,
          'लिस्ट का प्रकार, अपना ज़िला, विधानसभा सीट और भाषा चुनें।',
          'तस्वीर वाले अक्षर लिखें, अपना भाग (बूथ) चुनें और PDF डाउनलोड करें।',
        ],
        links: [['PDF वाला पेज', ROLL_LINKS.pdf], [`${st} के मुख्य निर्वाचन अधिकारी`, r.ceo]],
      },
      {
        id: 'forms',
        h: 'नाम नहीं है या गलत है तो क्या करें',
        rows: [
          ['फ़ॉर्म 6', 'नया नाम जुड़वाने के लिए, अगर आपकी उम्र 18 या ज़्यादा है'],
          ['फ़ॉर्म 8', 'गलती सुधारने, पता बदलने या नया वोटर कार्ड लेने के लिए'],
          ['फ़ॉर्म 7', 'किसी का नाम हटवाने के लिए, जैसे मृत्यु होने पर'],
        ],
        p: [
          'फ़ॉर्म voters.eci.gov.in पर या ECINET ऐप में भरें, या अपने बूथ के BLO को दें।',
          open
            ? `इस बार की लिस्ट के लिए आख़िरी तारीख ${d(r.claimsUntil)} है।`
            : 'दावों की तारीख निकल चुकी है, पर फ़ॉर्म अब भी भर सकते हैं। जल्दी करें: नामांकन बंद होने से 10 दिन के भीतर आए फ़ॉर्म इस चुनाव के लिए शायद न जुड़ें।',
        ],
        links: [['फ़ॉर्म भरें', ROLL_LINKS.forms]],
      },
      {
        id: 'two',
        h: 'पंचायत वाली लिस्ट अलग है',
        p: [`यह लिस्ट विधानसभा और लोकसभा चुनाव के लिए है और इसे भारत निर्वाचन आयोग बनाता है। पंचायत और नगर चुनाव की लिस्ट अलग होती है, उसे राज्य निर्वाचन आयोग बनाता है। एक में नाम होने का मतलब यह नहीं कि दूसरी में भी है।`],
      },
      {
        id: 'help',
        h: 'मदद चाहिए?',
        p: ['मुफ़्त हेल्पलाइन 1950 पर फ़ोन करें। चुनाव प्लस के पास किसी मतदाता का नाम या पता नहीं है। लिस्ट सिर्फ़ चुनाव आयोग की साइट पर है, और वहाँ देखना मुफ़्त है।'],
      },
    ];
  }
  return [
    {
      id: 'dates',
      h: 'The dates that matter',
      p: [
        out
          ? `The final list came out on ${d(r.final)}. Check your name now.`
          : `The final list comes out on ${d(r.final)}. What you see before that is the draft, so it can still change.`,
      ],
      rows: [
        ['Draft list', d(r.draft)],
        ['Last date for claims and objections', `${d(r.claimsUntil)}${open ? '' : ' (over)'}`],
        ['Final list', d(r.final)],
        [r.votersIn === 'draft' ? `Voters in the draft (${d(r.votersOn)})` : 'Voters after the special check (SIR)', people(r, lang).replace(/^a/, 'A')],
      ],
    },
    {
      id: 'check',
      h: 'How to check your name',
      steps: [
        'Open the Election Commission’s site, electoralsearch.eci.gov.in.',
        'Pick one of three ways: the EPIC number on your voter card, your details (name, age, state, district, assembly seat), or your mobile number.',
        `Choose ${st} as the state, type the letters in the picture, and search.`,
        'When your name shows up, note your polling station and part number.',
      ],
      links: [['Search your name', ROLL_LINKS.search]],
    },
    {
      id: 'pdf',
      h: 'How to download the PDF of your booth',
      steps: [
        'Open voters.eci.gov.in/download-eroll.',
        `Choose ${st} as the state and 2027 as the year.`,
        'Choose the type of list, your district, your assembly seat and the language.',
        'Type the letters in the picture, pick your part (booth), and download the PDF.',
      ],
      links: [['Open the PDF page', ROLL_LINKS.pdf], [`Chief Electoral Officer, ${st}`, r.ceo]],
    },
    {
      id: 'forms',
      h: 'Name missing or wrong?',
      rows: [
        ['Form 6', 'to add your name, if you are 18 or older'],
        ['Form 8', 'to correct a mistake, change your address or get a new voter card'],
        ['Form 7', 'to remove a name, for example after a death'],
      ],
      p: [
        'Fill the form at voters.eci.gov.in or in the ECINET app, or give it to the booth officer (BLO) of your area.',
        open
          ? `For this list, the last date is ${d(r.claimsUntil)}.`
          : 'The date for claims is over, but you can still send a form. Be quick: forms that arrive less than 10 days before nominations close may not count for this election.',
      ],
      links: [['Fill a form', ROLL_LINKS.forms]],
    },
    {
      id: 'two',
      h: 'The panchayat list is a different one',
      p: ['This list is for Vidhan Sabha and Lok Sabha elections, and the Election Commission of India keeps it. Panchayat and city elections use another list, kept by the State Election Commission. Being on one does not mean you are on the other.'],
    },
    {
      id: 'help',
      h: 'Need help?',
      p: ['Call the free helpline, 1950. Chunav Plus does not hold any voter’s name or address. The list is only on the Election Commission’s site, and checking it is free.'],
    },
  ];
}

/* ---------------- shared by the election page and the page files ---------------- */

/** Which districts voted on which day last time (or vote this time). A district split between two days names its odd seats. */
export function phaseDistricts(s, phases, lang, seatName) {
  return phases.map((p, i) => {
    const here = new Set(numbersIn(p.seats));
    const districts = s.districts
      .map((d) => {
        const all = numbersIn(d.seats);
        const own = all.filter((n) => here.has(n));
        if (!own.length) return null;
        const name = lang === 'hi' ? d.hi : d.name;
        if (own.length === all.length) return name;
        return own.length * 2 < all.length
          ? `${name} (${lang === 'hi' ? 'सिर्फ़' : 'only'} ${own.map(seatName).join(', ')})`
          : `${name} (${lang === 'hi' ? '' : 'without '}${all.filter((n) => !here.has(n)).map(seatName).join(', ')}${lang === 'hi' ? ' छोड़कर' : ''})`;
      })
      .filter(Boolean);
    return { date: p.date, phase: i + 1, seats: here.size, districts };
  });
}

/** Last time and this time, side by side. */
export function electionTable({ lang, s, file }) {
  const d = (iso, y) => dateText(iso, lang, y);
  const span = (ph) => (ph.length > 1 ? `${d(ph[0].date, false)} – ${d(ph[ph.length - 1].date)}` : d(ph[0].date));
  const hi = lang === 'hi';
  const steps = (n) => (hi ? `${n} चरण` : `${n} phases`);
  const n = s.next.phases.length;
  return {
    head: hi ? ['', 'पिछली बार', 'इस बार'] : ['', 'Last time', 'This time'],
    rows: [
      [hi ? 'तारीखों की घोषणा' : 'Dates announced', d(s.last.announced), s.next.announced ? d(s.next.announced) : hi ? `${d(file.expected.announce)} में उम्मीद` : `expected in ${d(file.expected.announce)}`],
      [hi ? 'वोटिंग' : 'Voting', `${span(s.last.phases)}${s.last.phases.length > 1 ? ` (${steps(s.last.phases.length)})` : ''}`, n ? `${span(s.next.phases)}${n > 1 ? ` (${steps(n)})` : ''}` : hi ? `${d(file.expected.from, false)}-${d(file.expected.to)} में उम्मीद` : `expected in ${d(file.expected.from, false)} and ${d(file.expected.to)}`],
      [hi ? 'गिनती' : 'Counting', d(s.last.counting), s.next.counting ? d(s.next.counting) : hi ? 'अभी घोषित नहीं' : 'not announced yet'],
    ],
  };
}

/** The page that lists all five voter lists. */
export function rollIndexHead(lang) {
  return lang === 'hi'
    ? {
        title: 'वोटर लिस्ट 2027 (Voter List): यूपी, पंजाब, उत्तराखंड, गोवा',
        desc: 'जिन पाँच राज्यों में 2027 की शुरुआत में चुनाव हैं, वहाँ की वोटर लिस्ट में अपना नाम कैसे देखें, PDF कैसे डाउनलोड करें और फ़ाइनल लिस्ट कब आएगी।',
        h1: 'वोटर लिस्ट 2027',
      }
    : {
        title: 'Voter List 2027: UP, Punjab, Uttarakhand, Goa, Manipur',
        desc: 'How to check your name in the voter list of the five states that vote in early 2027, how to download the PDF, and when the final lists come out.',
        h1: 'Voter List 2027',
      };
}
