// New home page (handoff Part B, tasks B1-B12). Rebuilt from the 8 Dec 2026 prototype as React components.
// Every number comes from /data/home.json, made at build time by scripts/build-home-data.mjs.
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
  IconArmchair,
  IconArrowDown,
  IconArrowRight,
  IconBolt,
  IconBuildingArch,
  IconBuildingBank,
  IconBuildingCommunity,
  IconBuildingCottage,
  IconChecklist,
  IconChevronLeft,
  IconChevronRight,
  IconCircleCheckFilled,
  IconDots,
  IconFilter,
  IconHandFinger,
  IconHandGrab,
  IconHomeCheck,
  IconMapPin,
  IconScale,
  IconSearch,
  IconShieldCheck,
  IconUsersGroup,
} from '@tabler/icons-react';
import { useApp } from '../context/AppContext';
import { categoryName, districtName } from '../data/localNamesHi';
import { hasHindi, hindiKey } from '../lib/match';
import { pullSeats, seatAt } from '../lib/pullSeats';
import { loadHindiNames, type HindiNames } from '../services/hindiNames';
import { CmCredits } from '../components/CmCredits';
import { PartySymbol } from '../components/PartyBadge';
import { partyColour, partyShort } from '../data/party';
import { REGIONS } from '../data/regions';
import { normHi, stateName } from '../data/stateNamesHi';
import { marginLine } from '../data/localWords';
import { bestLocal, loadAllLocal, type LocalRow } from '../services/panchayat';
import { HomeSnapshot, SeatIndexEntry, loadHome, loadSeatsIndex } from '../services/dataLoader';
import './home.css';
import { seatPath } from '../lib/words27';
import { Vote2027Strip } from '../components/Vote2027Strip';

type Lang = 'en' | 'hi';
const num = (n: number) => Number(n).toLocaleString('en-IN');
const prefersReducedMotion = () =>
  typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/* ---------- words ---------- */
const COPY = {
  en: {
    lv: ['Sarpanch', 'MLA', 'MP'],
    lvN: (d: HomeSnapshot) => [`${num(d.totals.sarpanch)} results`, `${num(d.totals.mlaSeats)} seats`, `${num(d.totals.lokSabhaSeats)} seats`],
    h1: (w: React.ReactNode) => (
      <>
        Who is your <br className="m" />
        {w}?
      </>
    ),
    sub: 'Who won, by how many votes, their assets and court cases. Every number comes from the official record. Free.',
    ph: ['Your village or panchayat, e.g. Bornadi', 'Your assembly seat or MLA, e.g. Jhunjhunu', 'Your Lok Sabha seat or MP, e.g. Varanasi'],
    phS: ['e.g. Bornadi', 'e.g. Jhunjhunu', 'e.g. Varanasi'],
    hint: [
      'Find your sarpanch: type the name of your village or gram panchayat',
      'Find your MLA: type your assembly seat or the MLA’s name',
      'Find your MP: type your Lok Sabha seat or the MP’s name',
    ],
    try: 'Try:',
    go: 'Search',
    trust: (v: string) => `Verified ${v} · Election Commission · Parliament · State Election Commissions`,
    credit: 'Photos: Unsplash',
    stats: [
      ['seats with results', 'Lok Sabha and assemblies'],
      ['MPs', 'in the Lok Sabha today'],
      ['MLAs', 'in state assemblies'],
      ['sarpanch results', 'Rajasthan and Telangana'],
    ],
    lsT: 'Lok Sabha today',
    lsE: '18th Lok Sabha · elected June 2024',
    lsS: 'Who sits in Parliament right now. Tap any party to light up its seats.',
    jdH: 'Jaadui aankda',
    jdE: '· the magic number',
    jdHas: (p: string) => `${p} has`,
    jdShort: (n: number, maj: number) => (n >= maj ? 'a majority on its own' : `${maj - n} short of ${maj}`),
    jdW: (p: string, n: number, maj: number) =>
      n >= maj ? `${p} has ${n}, a majority on its own.` : `${p} is ${maj - n} short, so parties team up to cross ${maj}.`,
    spk: 'Speaker',
    spkT: (mps: number) => `The Speaker’s chair. The Speaker is one of the ${mps} MPs.`,
    mjl: (maj: number) => `${maj} seats = majority`,
    hcL: (vac: number) => `MPs today · ${vac} ${vac === 1 ? 'seat' : 'seats'} vacant`,
    of: (all: number) => `of ${all}`,
    oth: 'Others',
    vac: 'Vacant',
    pullM: 'Just for fun: grab any seat and pull it!',
    pullT: 'Just for fun: hold any seat, then pull!',
    gMP: (n: number) => `${n} ${n === 1 ? 'MP' : 'MPs'}`,
    gVac: (n: number) => `${n} empty ${n === 1 ? 'seat' : 'seats'}`,
    cT: 'Won by a whisker',
    cS: 'Every vote counts! These candidates won by the fewest votes in India. The orange stamp shows how many more votes the winner got than the person who came 2nd.',
    cU: (d: HomeSnapshot) => [
      [`${num(d.under500)} seats`, 'won by fewer than 500 votes'],
      [`${num(d.under1000)} seats`, 'won by fewer than 1,000 votes'],
    ],
    won: 'Won',
    sec: '2nd',
    vs: 'vs',
    wonBy2: (m: number) => (
      <>
        Won by <b>{num(m)}</b> {m === 1 ? 'vote' : 'votes'}
      </>
    ),
    indC: 'the Independent candidate',
    tie: (m: number, p: string) => `Just ${num(m)} more ${m === 1 ? 'vote' : 'votes'} for ${p} and it was a tie!`,
    votes: (n: number) => (n === 1 ? 'vote' : 'votes'),
    wonBy: 'won by',
    see: 'See the count',
    lvS: { L: 'Lok Sabha', A: 'Assembly', P: 'Panchayat' } as Record<string, string>,
    bye: 'by-election',
    sT: 'Pick your state',
    sS: 'Every state and UT with its Chief Minister, its MPs and MLAs, and how the assembly seats are split.',
    sF: 'Type your state',
    regs: ['All', 'North', 'South', 'East', 'West', 'Central', 'North-East'],
    regL: 'Region',
    cmL: (y: string) => `Chief Minister since ${y}`,
    noCM: 'No Chief Minister',
    noCMs: 'Union Territory, run by the Centre',
    noCMnow: 'No Chief Minister right now',
    asmL: (y: string) => `Assembly seats · ${y} election`,
    mjK: (m: number) => `${m} for majority`,
    noA2: 'No assembly here: people elect only an MP.',
    sMore: (n: number) => `Show all ${n} states and UTs`,
    sNone: 'No state or UT by that name.',
    phC: 'Chief Minister photos: Wikimedia Commons, free licences. Credits',
    mps: 'MPs',
    mp1: 'MP',
    mlas: 'MLAs',
    stL: 'State',
    pT: 'Your village, your sarpanch',
    pS: 'Gram panchayat results straight from the State Election Commission — with the reserved seat type and the margin.',
    raj: 'Rajasthan',
    tel: 'Telangana',
    recs: 'sarpanch results',
    dist: 'districts',
    unop: 'won unopposed',
    top: 'Most results by district',
    ex: (e: NonNullable<HomeSnapshot['local']['example']>) => (
      <>
        <b>
          {e.panchayat}, {e.district}
        </b>{' '}
        — {e.winner} {e.unopposed || !e.margin ? 'was elected unopposed' : `won by ${num(e.margin)} votes`} ({e.category}).
      </>
    ),
    allR: 'See all results',
    exSeat: 'See the result',
    oT: 'Every number shows where it came from',
    oS: (v: string) => `Checked against the official record on ${v}. Each page links to its source.`,
    src: [
      ['Election Commission of India', 'Lok Sabha and Vidhan Sabha results, Form-20 booth data.', 'eci.gov.in', 'https://www.eci.gov.in'],
      ['Parliament of India', 'The sitting MPs, their terms and details.', 'sansad.in', 'https://sansad.in'],
      ['State Election Commissions', 'Sarpanch results for Rajasthan and Telangana.', 'sec.rajasthan.gov.in', 'https://sec.rajasthan.gov.in'],
    ],
    none: 'No seat or leader by that name yet. Try a seat name like Varanasi, or a leader name.',
    pin: (
      <>
        <b>Pincode search</b> comes with the full village list. For now, type a seat or leader name.
      </>
    ),
    more: (n: number) => `${num(n)} more — press Enter to open the first`,
    loading: 'Loading seats…',
    chips: [
      [
        ['Bornadi', 'q'],
        ['Rajasthan results', '#sarpanch'],
        ['Telangana results', '#sarpanch'],
      ],
      [
        ['Tiruppattur', 'q'],
        ['Jhunjhunu', 'q'],
        ['Kursi', 'q'],
      ],
      [
        ['Varanasi', 'q'],
        ['Rae Bareli', 'q'],
        ['Amethi', 'q'],
      ],
    ],
    searchLabel: 'Search for a seat, MP or MLA',
    prev: 'Previous',
    next: 'Next',
    loadFail: 'Could not load the data. Please reload the page.',
  },
  hi: {
    lv: ['सरपंच', 'विधायक', 'सांसद'],
    lvN: (d: HomeSnapshot) => [`${num(d.totals.sarpanch)} नतीजे`, `${num(d.totals.mlaSeats)} सीटें`, `${num(d.totals.lokSabhaSeats)} सीटें`],
    h1: (w: React.ReactNode) => (
      <>
        आपने किसे <br className="m" />
        {w} चुना?
      </>
    ),
    sub: 'किसने जीता, कितने वोट से, उनकी संपत्ति और केस। हर आंकड़ा सरकारी रिकॉर्ड से। मुफ़्त।',
    ph: ['गाँव या पंचायत, जैसे बोरनाडी', 'विधानसभा सीट या विधायक, जैसे झुंझुनू', 'लोकसभा सीट या सांसद, जैसे वाराणसी'],
    phS: ['जैसे बोरनाडी', 'जैसे झुंझुनू', 'जैसे वाराणसी'],
    hint: [
      'अपना सरपंच खोजें: अपने गाँव या ग्राम पंचायत का नाम लिखें',
      'अपना विधायक खोजें: विधानसभा सीट या विधायक का नाम लिखें',
      'अपना सांसद खोजें: लोकसभा सीट या सांसद का नाम लिखें',
    ],
    try: 'आज़माएँ:',
    go: 'खोजें',
    trust: (v: string) => `जाँचा गया ${v} · चुनाव आयोग · संसद · राज्य चुनाव आयोग`,
    credit: 'फ़ोटो: Unsplash',
    stats: [
      ['सीटों के नतीजे', 'लोकसभा और विधानसभाएँ'],
      ['सांसद', 'आज लोकसभा में'],
      ['विधायक', 'राज्य विधानसभाओं में'],
      ['सरपंच नतीजे', 'राजस्थान और तेलंगाना'],
    ],
    lsT: 'लोकसभा आज',
    lsE: '18वीं लोकसभा · जून 2024 में चुनी गई',
    lsS: 'अभी संसद में कौन बैठा है। किसी भी पार्टी पर टैप करें, उसकी सीटें चमक उठेंगी।',
    jdH: 'जादुई आंकड़ा',
    jdE: '· सरकार बनाने का नंबर',
    jdHas: (p: string) => `${p} के पास`,
    jdShort: (n: number, maj: number) => (n >= maj ? 'अपने दम पर बहुमत' : `${maj} से ${maj - n} कम`),
    jdW: (p: string, n: number, maj: number) =>
      n >= maj ? `${p} के पास ${n} सीटें, अपने दम पर बहुमत।` : `${p} को ${maj - n} सीटें कम हैं, इसलिए पार्टियाँ मिलकर ${maj} पार करती हैं।`,
    spk: 'अध्यक्ष',
    spkT: (mps: number) => `लोकसभा अध्यक्ष की कुर्सी। अध्यक्ष भी ${mps} सांसदों में से एक हैं।`,
    mjl: (maj: number) => `${maj} सीटें = बहुमत`,
    hcL: (vac: number) => `सांसद आज · ${vac} ${vac === 1 ? 'सीट' : 'सीटें'} खाली`,
    of: (all: number) => `${all} में से`,
    oth: 'अन्य',
    vac: 'खाली',
    pullM: 'मज़े के लिए: किसी भी सीट को पकड़कर खींचिए!',
    pullT: 'मज़े के लिए: किसी सीट को दबाकर रखिए, फिर खींचिए!',
    gMP: (n: number) => `${n} सांसद`,
    gVac: (n: number) => `${n} खाली ${n === 1 ? 'सीट' : 'सीटें'}`,
    cT: 'बाल-बाल जीत',
    cS: 'हर वोट की कीमत है! ये उम्मीदवार देश में सबसे कम वोटों से जीते। नारंगी ठप्पा बताता है कि जीतने वाले को दूसरे नंबर वाले से कितने वोट ज़्यादा मिले।',
    cU: (d: HomeSnapshot) => [
      [`${num(d.under500)} सीटें`, '500 से कम वोटों से जीती गईं'],
      [`${num(d.under1000)} सीटें`, '1,000 से कम वोटों से जीती गईं'],
    ],
    won: 'जीते',
    sec: 'दूसरे',
    vs: 'बनाम',
    wonBy2: (m: number) => (
      <>
        <b>{num(m)}</b> वोट से जीत
      </>
    ),
    indC: 'निर्दलीय उम्मीदवार',
    tie: (m: number, p: string) => `${p} को बस ${num(m)} वोट और मिलते तो बराबरी हो जाती!`,
    votes: (_n: number) => 'वोट',
    wonBy: 'जीत का अंतर',
    see: 'गिनती देखें',
    lvS: { L: 'लोकसभा', A: 'विधानसभा', P: 'पंचायत' } as Record<string, string>,
    bye: 'उपचुनाव',
    sT: 'अपना राज्य चुनें',
    sS: 'हर राज्य और केंद्र शासित प्रदेश: मुख्यमंत्री, सांसद और विधायक, और विधानसभा में किसकी कितनी सीटें।',
    sF: 'राज्य का नाम लिखें',
    regs: ['सभी', 'उत्तर', 'दक्षिण', 'पूर्व', 'पश्चिम', 'मध्य', 'पूर्वोत्तर'],
    regL: 'क्षेत्र',
    cmL: (y: string) => `${y} से मुख्यमंत्री`,
    noCM: 'मुख्यमंत्री नहीं',
    noCMs: 'केंद्र शासित प्रदेश, केंद्र सरकार चलाती है',
    noCMnow: 'अभी कोई मुख्यमंत्री नहीं',
    asmL: (y: string) => `विधानसभा सीटें · ${y} चुनाव`,
    mjK: (m: number) => `बहुमत ${m}`,
    noA2: 'यहाँ विधानसभा नहीं: लोग सिर्फ़ सांसद चुनते हैं।',
    sMore: (n: number) => `सभी ${n} राज्य और केंद्र शासित प्रदेश देखें`,
    sNone: 'इस नाम का कोई राज्य नहीं मिला।',
    phC: 'मुख्यमंत्री की फ़ोटो: Wikimedia Commons, मुफ़्त लाइसेंस। श्रेय',
    mps: 'सांसद',
    mp1: 'सांसद',
    mlas: 'विधायक',
    stL: 'राज्य',
    pT: 'आपका गाँव, आपका सरपंच',
    pS: 'ग्राम पंचायत के नतीजे सीधे राज्य चुनाव आयोग से — आरक्षण और जीत के अंतर के साथ।',
    raj: 'राजस्थान',
    tel: 'तेलंगाना',
    recs: 'सरपंच नतीजे',
    dist: 'ज़िले',
    unop: 'निर्विरोध जीते',
    top: 'ज़िलेवार सबसे ज़्यादा नतीजे',
    ex: (e: NonNullable<HomeSnapshot['local']['example']>) => (
      <>
        <b>
          {e.panchayat}, {districtName(e.district, 'hi')}
        </b>{' '}
        — {e.winner} {e.unopposed || !e.margin ? 'निर्विरोध चुने गए' : `${num(e.margin)} वोट से जीते`} ({categoryName(e.category, 'hi')})।
      </>
    ),
    allR: 'सभी नतीजे देखें',
    exSeat: 'नतीजा देखें',
    oT: 'हर आँकड़े के साथ उसका स्रोत',
    oS: (v: string) => `${v} को सरकारी रिकॉर्ड से मिलाया गया। हर पेज पर स्रोत का लिंक है।`,
    src: [
      ['भारत निर्वाचन आयोग', 'लोकसभा और विधानसभा के नतीजे, फ़ॉर्म-20 बूथ डेटा।', 'eci.gov.in', 'https://www.eci.gov.in'],
      ['भारत की संसद', 'मौजूदा सांसद और उनकी जानकारी।', 'sansad.in', 'https://sansad.in'],
      ['राज्य चुनाव आयोग', 'राजस्थान और तेलंगाना के सरपंच नतीजे।', 'sec.rajasthan.gov.in', 'https://sec.rajasthan.gov.in'],
    ],
    none: 'इस नाम की कोई सीट या नेता अभी नहीं मिला। सीट का नाम (जैसे वाराणसी) या नेता का नाम लिखें।',
    pin: (
      <>
        <b>पिनकोड से खोज</b> गाँवों की पूरी सूची के साथ आएगी। अभी सीट या नेता का नाम लिखें।
      </>
    ),
    more: (n: number) => `${num(n)} और — पहला खोलने के लिए Enter दबाएँ`,
    loading: 'सीटें लोड हो रही हैं…',
    chips: [
      [
        ['बोरनाडी', 'q'],
        ['राजस्थान के नतीजे', '#sarpanch'],
        ['तेलंगाना के नतीजे', '#sarpanch'],
      ],
      [
        ['तिरुपत्तूर', 'q'],
        ['झुंझुनू', 'q'],
        ['कुर्सी', 'q'],
      ],
      [
        ['वाराणसी', 'q'],
        ['रायबरेली', 'q'],
        ['अमेठी', 'q'],
      ],
    ],
    searchLabel: 'सीट, सांसद या विधायक खोजें',
    prev: 'पिछला',
    next: 'अगला',
    loadFail: 'डेटा लोड नहीं हो सका। पेज दोबारा खोलें।',
  },
};

const hiDate = (v: string) => v.replace('Dec', 'दिसंबर').replace('Nov', 'नवंबर').replace('Jan', 'जनवरी');

/* ---------- small helpers ---------- */
function useInView<T extends Element>(threshold = 0.15) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    if (typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [inView, threshold]);
  return [ref, inView] as const;
}

const Reveal: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = '', children }) => {
  const [ref, inView] = useInView<HTMLDivElement>();
  return (
    <div ref={ref} className={`rv ${inView ? 'in' : ''} ${className}`}>
      {children}
    </div>
  );
};

/** Counts up once when it comes into view. Never used for numbers people must read while moving. */
const CountUp: React.FC<{ n: number; run: boolean }> = ({ n, run }) => {
  const [v, setV] = useState(n);
  const done = useRef(false);
  useEffect(() => {
    if (!run || done.current || prefersReducedMotion()) return;
    done.current = true;
    const t0 = performance.now();
    let raf = 0;
    const f = (now: number) => {
      const p = Math.min(1, (now - t0) / 1300);
      setV(Math.round(n * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
    return () => cancelAnimationFrame(raf);
  }, [run, n]);
  return <>{num(v)}</>;
};

/* ---------- B1, B1b, B2, B3: hero ---------- */
type Photo = { f: string; pos: string };
const LEVELS: { Icon: typeof IconBuildingBank; colour: string; photos: Photo[] }[] = [
  {
    Icon: IconBuildingCottage,
    colour: '#16A34A',
    photos: [
      { f: 'sarpanch', pos: '72% 35%' },
      { f: 'village-water', pos: '40% 55%' },
      { f: 'village-women', pos: '50% 40%' },
    ],
  },
  {
    Icon: IconBuildingArch,
    colour: '#EA580C',
    photos: [
      { f: 'mla', pos: '60% 40%' },
      { f: 'farmers-field', pos: '55% 50%' },
      { f: 'elder-woman', pos: '45% 35%' },
    ],
  },
  {
    Icon: IconBuildingBank,
    colour: '#4F46E5',
    photos: [
      { f: 'mp', pos: '62% 50%' },
      { f: 'tricolour-crowd', pos: '35% 55%' },
    ],
  },
];

// Other common names people type (handoff C1).
const SEARCH_ALIASES: Record<string, string> = {
  banaras: 'varanasi',
  benares: 'varanasi',
  kashi: 'varanasi',
  allahabad: 'prayagraj',
  gurgaon: 'gurugram',
  bombay: 'mumbai',
  bangalore: 'bengaluru',
  calcutta: 'kolkata',
  madras: 'chennai',
  poona: 'pune',
};

const norm = (s: string) =>
  String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\((sc|st)\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const marginOf = (m: string) => {
  const s = String(m || '');
  return /\d/.test(s) ? Number(s.replace(/[^0-9]/g, '')) : null;
};

interface IndexRow {
  r: SeatIndexEntry;
  t: string;
  l: string;
  s: string;
}

/** Scoring from the prototype's find(): seat name first, then the leader's name, then "contains". */
function findSeats(ix: IndexRow[], q: string) {
  const out: [number, SeatIndexEntry][] = [];
  for (const e of ix) {
    let sc = 0;
    if (e.t === q) sc = 120;
    else if (e.t.startsWith(q)) sc = 100;
    else if ((' ' + e.t).includes(' ' + q)) sc = 85;
    else if (e.l.startsWith(q)) sc = 80;
    else if ((' ' + e.l).includes(' ' + q)) sc = 70;
    else if (q.length > 3 && (e.t.includes(q) || e.l.includes(q))) sc = 40;
    else if (e.s.startsWith(q)) sc = 12;
    if (sc) {
      const r = e.r;
      sc += (r.level === 'Lok Sabha' ? 6 : 0) + (r.slug.includes('-bye-') ? -3 : 0) + ((Number(r.year) || 2020) - 2020) * 0.4;
      out.push([sc, r]);
    }
  }
  out.sort((a, b) => b[0] - a[0]);
  return out.map((x) => x[1]);
}

/** Same scoring for Hindi typing, on the Hindi names. */
function findSeatsHindi(ix: IndexRow[], q: string, names: HindiNames) {
  const out: [number, SeatIndexEntry][] = [];
  for (const { r } of ix) {
    const t = hindiKey(names.seats[r.slug] || r.title);
    const l = hindiKey(names.people[r.leader] || r.leader);
    let sc = 0;
    if (t === q) sc = 120;
    else if (t.startsWith(q)) sc = 100;
    else if ((' ' + t).includes(' ' + q)) sc = 85;
    else if (l.startsWith(q)) sc = 80;
    else if ((' ' + l).includes(' ' + q)) sc = 70;
    else if (q.length > 3 && (t.includes(q) || l.includes(q))) sc = 40;
    if (sc) out.push([sc + (r.level === 'Lok Sabha' ? 6 : 0) + (r.slug.includes('-bye-') ? -3 : 0) + ((Number(r.year) || 2020) - 2020) * 0.4, r]);
  }
  return out.sort((a, b) => b[0] - a[0]).map((x) => x[1]);
}

const Mark: React.FC<{ text: string; q: string }> = ({ text, q }) => {
  const n = norm(text);
  const k = q ? n.indexOf(q) : -1;
  if (k < 0 || n.length !== text.length) return <>{text}</>;
  return (
    <>
      {text.slice(0, k)}
      <mark>{text.slice(k, k + q.length)}</mark>
      {text.slice(k + q.length)}
    </>
  );
};

interface HeroEngine {
  setLevel: (i: number, user?: boolean) => void;
  schedule: () => void;
  stopAuto: () => void;
}

const Hero: React.FC<{ data: HomeSnapshot; lang: Lang }> = ({ data, lang }) => {
  const T = COPY[lang];
  const navigate = useNavigate();
  const RM = useMemo(prefersReducedMotion, []);
  const W = useMemo(
    () => (typeof window !== 'undefined' && window.innerWidth * (window.devicePixelRatio || 1) > 1000 ? 1920 : 900),
    []
  );

  const [cur, setCur] = useState(0);
  const [auto, setAuto] = useState(!RM);
  const [pop, setPop] = useState(false);
  const [wordTick, setWordTick] = useState(0);

  const heroRef = useRef<HTMLElement | null>(null);
  const bgRef = useRef<HTMLDivElement | null>(null);
  const lvlRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const barRef = useRef<HTMLElement | null>(null);
  const h1Ref = useRef<HTMLHeadingElement | null>(null);
  const measureRef = useRef<HTMLDivElement | null>(null);

  const st = useRef({ cur: 0, auto: !RM, tok: 0, pi: [0, 0, 0], timer: 0, shown: '' });
  const ready = useRef<Record<string, Promise<void>>>({});
  const engine = useRef<HeroEngine | null>(null);

  // The photo engine lives in refs so its timers always see the latest level.
  if (!engine.current) {
    const slideOf = (f: string) => bgRef.current?.querySelector<HTMLDivElement>(`.slide[data-f="${f}"]`) || null;
    const pre = (ph: Photo) =>
      ready.current[ph.f] ||
      (ready.current[ph.f] = new Promise<void>((res) => {
        const u = `/hero/${ph.f}-${W}.webp`;
        const im = new Image();
        im.onload = im.onerror = () => {
          const s = slideOf(ph.f);
          if (s) s.style.backgroundImage = `url("${u}")`;
          res();
        };
        im.src = u;
      }));
    // Show a photo only after it has loaded (wait at most 2.5 s), so words and photo change together.
    const loaded = (ph: Photo) => Promise.race([pre(ph), new Promise<void>((r) => setTimeout(r, 2500))]);
    const nextPh = (i: number) => LEVELS[i].photos[st.current.pi[i] % LEVELS[i].photos.length];
    const showPhoto = (ph: Photo) => {
      if (st.current.shown === ph.f) return;
      st.current.shown = ph.f;
      bgRef.current?.querySelectorAll<HTMLDivElement>('.slide').forEach((s) => {
        if (s.dataset.f === ph.f) {
          s.classList.remove('on');
          void s.offsetWidth;
          s.classList.add('on');
        } else s.classList.remove('on');
      });
    };
    const applyLevel = (i: number, user: boolean) => {
      st.current.cur = i;
      setCur(i);
      setPop(user);
      setWordTick((n) => n + 1);
    };
    const stopAuto = () => {
      st.current.auto = false;
      setAuto(false);
      window.clearTimeout(st.current.timer);
    };
    const schedule = () => {
      window.clearTimeout(st.current.timer);
      if (RM) return;
      const c = st.current.cur;
      if (st.current.auto) st.current.timer = window.setTimeout(() => setLevel((st.current.cur + 1) % 3), 7000);
      else if (LEVELS[c].photos.length > 1)
        st.current.timer = window.setTimeout(() => {
          const t0 = ++st.current.tok;
          const ph = nextPh(st.current.cur);
          st.current.pi[st.current.cur]++;
          loaded(ph).then(() => {
            if (t0 === st.current.tok) {
              showPhoto(ph);
              schedule();
            }
          });
        }, 8000);
      void pre(st.current.auto ? nextPh((c + 1) % 3) : nextPh(c));
    };
    const setLevel = (i: number, user = false) => {
      const t0 = ++st.current.tok;
      const ph = nextPh(i);
      st.current.pi[i]++;
      if (user) {
        stopAuto();
        applyLevel(i, true);
        loaded(ph).then(() => {
          if (t0 === st.current.tok) {
            showPhoto(ph);
            schedule();
          }
        });
      } else
        loaded(ph).then(() => {
          if (t0 === st.current.tok) {
            applyLevel(i, false);
            showPhoto(ph);
            schedule();
          }
        });
    };
    engine.current = { setLevel, schedule, stopAuto };
  }

  useEffect(() => {
    const s = st.current;
    // Preload only the first photo.
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = `/hero/${LEVELS[0].photos[0].f}-${W}.webp`;
    document.head.appendChild(link);
    engine.current!.setLevel(0, false);
    return () => {
      s.tok++;
      window.clearTimeout(s.timer);
      link.remove();
    };
  }, [W]);

  // Move the white card behind the picked key, measured from the button (fits the Hindi labels too).
  const movePill = useCallback((anim: boolean) => {
    const b = lvlRef.current?.querySelector<HTMLButtonElement>(`button[data-i="${st.current.cur}"]`);
    const p = pillRef.current;
    if (!b || !p) return;
    if (!anim) p.style.transition = 'none';
    p.style.width = `${b.offsetWidth}px`;
    p.style.setProperty('--lc', LEVELS[st.current.cur].colour);
    p.style.transform = `translateX(${b.offsetLeft}px)`;
    if (!anim) {
      void p.offsetWidth;
      p.style.transition = '';
    }
    const bar = barRef.current;
    if (bar) {
      bar.classList.remove('run');
      void bar.offsetWidth;
      if (st.current.auto) bar.classList.add('run');
    }
  }, []);

  // Hold the headline at the height of its tallest version, so the page never jumps (B2).
  const fitH1 = useCallback(() => {
    const h = h1Ref.current;
    const m = measureRef.current;
    if (!h || !m) return;
    m.style.width = `${h.clientWidth}px`;
    let max = 0;
    m.querySelectorAll<HTMLElement>('.hh').forEach((el) => (max = Math.max(max, el.offsetHeight)));
    h.style.minHeight = `${max}px`;
  }, []);

  useLayoutEffect(() => {
    movePill(true);
  }, [cur, auto, movePill]);
  useLayoutEffect(() => {
    movePill(false);
    fitH1();
  }, [lang, movePill, fitH1]);
  useEffect(() => {
    const on = () => {
      movePill(false);
      fitH1();
    };
    window.addEventListener('resize', on);
    document.fonts?.ready.then(on).catch(() => {});
    return () => window.removeEventListener('resize', on);
  }, [movePill, fitH1]);

  // On a computer (mouse only) the photo drifts a little with the mouse, at most 18 px. Off with reduce motion.
  useEffect(() => {
    const hero = heroRef.current;
    const bg = bgRef.current;
    if (!hero || !bg || RM || !window.matchMedia('(pointer: fine)').matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        bg.style.transform = `translate3d(${(-x * 18).toFixed(1)}px,${(-y * 12).toFixed(1)}px,0)`;
      });
    };
    const leave = () => {
      bg.style.transform = '';
    };
    hero.addEventListener('pointermove', move);
    hero.addEventListener('pointerleave', leave);
    return () => {
      hero.removeEventListener('pointermove', move);
      hero.removeEventListener('pointerleave', leave);
      cancelAnimationFrame(raf);
    };
  }, [RM]);

  const onPick = (i: number) => {
    if (i !== st.current.cur) engine.current!.setLevel(i, true);
    else {
      // Tapping the key that is already picked only stops auto mode.
      engine.current!.stopAuto();
      engine.current!.schedule();
    }
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const i = (st.current.cur + (e.key === 'ArrowRight' ? 1 : 2)) % 3;
    engine.current!.setLevel(i, true);
    requestAnimationFrame(() => lvlRef.current?.querySelector<HTMLButtonElement>(`button[data-i="${i}"]`)?.focus());
  };

  /* search that answers while typing */
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 600px)').matches);
  useEffect(() => {
    const m = window.matchMedia('(max-width: 600px)');
    const on = () => setNarrow(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [kx, setKx] = useState(-1);
  const [index, setIndex] = useState<IndexRow[] | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const boxRef = useRef<HTMLFormElement | null>(null);
  const loadingIndex = useRef(false);

  // seats_index.json is 1.2 MB: load it only when someone first uses search (data rule 9).
  const ensureIndex = useCallback(() => {
    if (index || loadingIndex.current) return;
    loadingIndex.current = true;
    loadSeatsIndex()
      .then((rows) => setIndex(rows.map((r) => ({ r, t: norm(r.titleEn || r.title), l: norm(r.leaderEn || r.leader), s: norm(r.stateSlug) }))))
      .catch(() => setIndex([]));
  }, [index]);

  const raw = q.trim();
  const qn = useMemo(() => {
    const n = norm(raw);
    return SEARCH_ALIASES[n] || n;
  }, [raw]);
  const isPin = /^\d{3,6}$/.test(raw);
  const isHindi = hasHindi(raw);
  const [hiNames, setHiNames] = useState<HindiNames | null>(null);
  useEffect(() => {
    if (isHindi && !hiNames) loadHindiNames('names').then(setHiNames);
  }, [isHindi, hiNames]);
  const allHits = useMemo(
    () => {
      if (!index || raw.length < 2 || isPin) return [];
      const found = isHindi ? (hiNames ? findSeatsHindi(index, hindiKey(raw), hiNames) : []) : qn ? findSeats(index, qn) : [];
      return found.filter((r) => r.level !== 'Panchayat'); // sarpanch results have their own list below
    },
    [index, raw, qn, isPin, isHindi, hiNames]
  );
  // Sarpanch results: first when "Sarpanch" is picked; for the other two only when no seat fits.
  const [local, setLocal] = useState<LocalRow[] | null>(null);
  const wantLocal = raw.length > 2 && !isPin && (cur === 0 || (index !== null && (!isHindi || hiNames !== null) && allHits.length === 0));
  useEffect(() => {
    if (wantLocal && !local) loadAllLocal().then(setLocal).catch(() => setLocal([]));
  }, [wantLocal, local]);
  const localHits = useMemo(() => (wantLocal && local ? bestLocal(local, raw, cur === 0 ? 6 : 4) : []), [wantLocal, local, raw, cur]);
  const hits = allHits.slice(0, Math.max(2, 7 - localHits.length));
  const hiStates = useMemo(() => {
    if (!isHindi) return [];
    const h = normHi(raw);
    return data.states.filter((s) => normHi(stateName(s.name, 'hi')).includes(h)).slice(0, 5);
  }, [isHindi, raw, data.states]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (!boxRef.current?.contains(t) && !t.closest?.('.chips')) setOpen(false);
    };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  const results = [
    ...(isHindi ? hiStates.map((s) => `/state/${s.slug}`) : []),
    ...localHits.map((r) => seatPath(r.slug)),
    ...hits.map((r) => seatPath(r.slug)),
  ];
  const onSearchKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') setOpen(false);
    if (!results.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setKx((k) => (e.key === 'ArrowDown' ? (k + 1) % results.length : k <= 0 ? results.length - 1 : k - 1));
    }
  };
  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = results[Math.max(kx, 0)];
    if (target) navigate(target);
    else setOpen(true);
  };
  const typeChip = (name: string) => {
    setQ(name);
    setOpen(true);
    setKx(-1);
    ensureIndex();
    engine.current!.stopAuto();
    inputRef.current?.focus();
  };

  const word = (i: number, tick?: number) => (
    <span className={`w ${tick !== undefined ? 'go' : ''}`} key={tick ?? `m${i}`}>
      {T.lv[i]}
    </span>
  );
  const allPhotos = LEVELS.flatMap((l) => l.photos);
  const showSug = open && raw.length >= 2;

  return (
    <section className={`hero ${auto ? 'auto' : ''}`} ref={heroRef}>
      <div className="hero-bg" ref={bgRef} aria-hidden="true">
        {allPhotos.map((p) => (
          <div key={p.f} className="slide" data-f={p.f} style={{ ['--pos' as string]: p.pos }} />
        ))}
      </div>
      <div className="shade" aria-hidden="true" />
      <div className="wrap hin">
        <div>
          <div className="lvl" role="tablist" aria-label={T.lv.join(' / ')} ref={lvlRef} onKeyDown={onKey}>
            <span className="pill" aria-hidden="true" ref={pillRef}>
              <i ref={barRef} />
            </span>
            {T.lv.map((n, k) => {
              const Ic = LEVELS[k].Icon;
              return (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  data-i={k}
                  aria-selected={k === cur}
                  tabIndex={k === cur ? 0 : -1}
                  className={k === cur && pop ? 'pop' : ''}
                  style={{ ['--lc' as string]: LEVELS[k].colour }}
                  onClick={() => onPick(k)}
                >
                  <span className="lvl-ic" aria-hidden="true">
                    <Ic size={23} stroke={1.9} />
                  </span>
                  <span>
                    <b>{n}</b>
                    <small>{T.lvN(data)[k]}</small>
                  </span>
                  <span className="evm" aria-hidden="true">
                    <i className="lamp" />
                    <i className="key" />
                  </span>
                </button>
              );
            })}
          </div>

          <h1 className="hh" ref={h1Ref} aria-live="polite">
            {T.h1(word(cur, wordTick))}
          </h1>
          {/* hidden copies of the three headlines, measured to hold the tallest height */}
          <div
            ref={measureRef}
            aria-hidden="true"
            style={{ position: 'absolute', visibility: 'hidden', left: 0, top: 0, pointerEvents: 'none' }}
          >
            {T.lv.map((_, i) => (
              <div key={i} className="hh" style={{ margin: 0 }}>
                {T.h1(word(i))}
              </div>
            ))}
          </div>
          <p className="sub">{T.sub}</p>

          <label className="hint" htmlFor="home-q">
            <IconSearch size={20} aria-hidden="true" />
            <span>{T.hint[cur]}</span>
          </label>
          <form className="sbox" role="search" autoComplete="off" onSubmit={onSubmit} ref={boxRef}>
            <div className="sf">
              <IconSearch size={24} aria-hidden="true" />
              <input
                ref={inputRef}
                id="home-q"
                type="search"
                value={q}
                placeholder={(narrow ? T.phS : T.ph)[cur]}
                aria-label={T.searchLabel}
                aria-autocomplete="list"
                aria-controls="home-sug"
                aria-expanded={showSug}
                onChange={(e) => {
                  setQ(e.target.value);
                  setOpen(true);
                  setKx(-1);
                  ensureIndex();
                  engine.current!.stopAuto();
                }}
                onFocus={() => {
                  ensureIndex();
                  engine.current!.stopAuto();
                  if (raw.length >= 2) setOpen(true);
                }}
                onKeyDown={onSearchKey}
              />
              <button type="submit" aria-label={T.go}>
                <span>{T.go}</span>
                <IconArrowRight size={20} aria-hidden="true" />
              </button>
            </div>
            {showSug && (
              <div className="sug" id="home-sug" role="listbox">
                {isPin ? (
                  <div className="note">{T.pin}</div>
                ) : !index || (isHindi && !hiNames) || (wantLocal && !local) ? (
                  <div className="note">{T.loading}</div>
                ) : results.length ? (
                  <>
                    {hiStates.map((s, k) => (
                      <Link
                        key={s.slug}
                        to={`/state/${s.slug}`}
                        className={`sg ${k === kx ? 'k' : ''}`}
                        role="option"
                        aria-selected={k === kx}
                      >
                        <span className="sgi">
                          <IconMapPin size={22} aria-hidden="true" />
                        </span>
                        <span>
                          <b>{stateName(s.name, 'hi')}</b>
                          <small>
                            {T.stL} · {s.ls} {s.ls === 1 ? T.mp1 : T.mps}
                            {s.vs ? ` · ${s.vs - s.vac} ${T.mlas}` : ''}
                          </small>
                        </span>
                      </Link>
                    ))}
                    {localHits.map((r, j) => {
                      const k = j + hiStates.length;
                      return (
                        <Link key={r.slug} to={seatPath(r.slug)} className={`sg ${k === kx ? 'k' : ''}`} role="option" aria-selected={k === kx}>
                          <span className="sgi">
                            <IconHomeCheck size={22} aria-hidden="true" />
                          </span>
                          <span>
                            <b>
                              <Mark text={r.oldName && !norm(r.gp).includes(qn) ? `${r.gp} (${r.oldName})` : r.gp} q={qn} />
                            </b>
                            <small>
                              {T.lv[0]} · {districtName(r.district, lang)} · {r.slug.split('-')[1]}
                            </small>
                          </span>
                          <span className="sgw">
                            <b>{r.winner}</b>
                            <small>{marginLine(r, lang)}</small>
                          </span>
                        </Link>
                      );
                    })}
                    {hits.map((r, j) => {
                      const k = j + hiStates.length + localHits.length;
                      const title = (isHindi && hiNames?.seats[r.slug]) || r.title;
                      const leader = (isHindi && hiNames?.people[r.leader]) || r.leader;
                      const m = marginOf(r.margin);
                      const lv = r.level === 'Lok Sabha' ? 'L' : r.level === 'Assembly' ? 'A' : 'P';
                      return (
                        <Link
                          key={r.slug}
                          to={seatPath(r.slug)}
                          className={`sg ${k === kx ? 'k' : ''}`}
                          role="option"
                          aria-selected={k === kx}
                        >
                          <PartySymbol code={r.party} size={34} />
                          <span>
                            <b>
                              <Mark text={title} q={qn} />
                            </b>
                            <small>
                              {T.lvS[lv]} · {stateName(r.state, lang)} · {r.year}
                              {r.slug.includes('-bye-') ? ` · ${T.bye}` : ''}
                            </small>
                          </span>
                          <span className="sgw">
                            <b>
                              <Mark text={leader} q={qn} />
                            </b>
                            <small>
                              {partyShort(r.party, lang)}
                              {m !== null && m > 0 ? ` · ${T.wonBy} ${num(m)} ${T.votes(m)}` : ''}
                            </small>
                          </span>
                        </Link>
                      );
                    })}
                    {allHits.length > hits.length && <div className="note">{T.more(allHits.length - hits.length)}</div>}
                  </>
                ) : (
                  <div className="note">{T.none}</div>
                )}
              </div>
            )}
          </form>

          <div className="chips">
            <span className="try">{T.try}</span>
            {T.chips[cur].map(([n, a]) =>
              a === 'q' ? (
                <button key={n} type="button" className="chip" onClick={() => typeChip(n)}>
                  <span className="chip-ic" aria-hidden="true">
                    <IconSearch size={14} />
                  </span>
                  {n}
                </button>
              ) : (
                <a key={n} className="chip" href={a}>
                  <span className="chip-ic" aria-hidden="true">
                    <IconArrowDown size={14} />
                  </span>
                  {n}
                </a>
              )
            )}
          </div>
          <p className="trust">
            <IconCircleCheckFilled size={18} aria-hidden="true" />
            <span>{T.trust(lang === 'hi' ? hiDate(data.verified) : data.verified)}</span>
          </p>
        </div>
      </div>
      <div className="credit">{T.credit}</div>
    </section>
  );
};

/* ---------- B4: four counters ---------- */
const Stats: React.FC<{ data: HomeSnapshot; lang: Lang }> = ({ data, lang }) => {
  const T = COPY[lang];
  const [ref, inView] = useInView<HTMLDivElement>();
  const icons = [
    { Ic: IconChecklist, a: '#EA580C', b: '#FBBF24' },
    { Ic: IconBuildingBank, a: '#4F46E5', b: '#818CF8' },
    { Ic: IconBuildingArch, a: '#059669', b: '#34D399' },
    { Ic: IconBuildingCottage, a: '#0E7490', b: '#22D3EE' },
  ];
  const v = [data.totals.seats, data.totals.mps, data.totals.mlas, data.totals.sarpanch];
  return (
    <div className="wrap">
      <div className={`stats rv ${inView ? 'in' : ''}`} ref={ref}>
        {T.stats.map(([label, sub], k) => {
          const { Ic, a, b } = icons[k];
          return (
            <div className="st" key={label} style={{ ['--a' as string]: a, ['--b' as string]: b }}>
              <span className="st-ic" aria-hidden="true">
                <Ic size={24} stroke={1.9} />
              </span>
              <div>
                <b>
                  <CountUp n={v[k]} run={inView} />
                </b>
                <span className="l">{label}</span>
                <small>{sub}</small>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ---------- HP12: Jaadui aankda, the meter ---------- */
/** A half circle for all the seats: the biggest party's part in its colour, the majority zone in green. */
const JaaduiMeter: React.FC<{ code: string; n: number; all: number; maj: number; lang: Lang }> = ({ code, n, all, maj, lang }) => {
  const T = COPY[lang];
  const p = partyShort(code, lang);
  const at = (seat: number, r: number) => {
    const a = Math.PI * (1 - seat / all); // seat 0 is on the far left, the last seat on the far right
    return { x: r * Math.cos(a), y: -r * Math.sin(a) };
  };
  const arc = (from: number, to: number) => {
    const a = at(from, 1);
    const b = at(to, 1);
    return `M${a.x.toFixed(4)} ${a.y.toFixed(4)}A1 1 0 0 1 ${b.x.toFixed(4)} ${b.y.toFixed(4)}`;
  };
  const [m1, m2, label] = [at(maj, 0.84), at(maj, 1.17), at(maj, 1.32)];
  return (
    <div className="jd">
      <div className="jdt">
        {T.jdH} <em>{T.jdE}</em>
      </div>
      <div className="gau">
        <svg viewBox="-1.12 -1.42 2.24 1.46" role="img" aria-label={`${p} ${n} / ${all}, ${maj}`}>
          <path className="gt" d={arc(0, maj)} />
          <path className="gz" d={arc(maj, all)} />
          <path className="gf" d={arc(0, n)} style={{ stroke: partyColour(code) }} />
          <line className="gk" x1={m1.x} y1={m1.y} x2={m2.x} y2={m2.y} />
        </svg>
        <span className="gl" style={{ left: `${(((label.x + 1.12) / 2.24) * 100).toFixed(2)}%`, top: `${(((label.y + 1.42) / 1.46) * 100).toFixed(2)}%` }}>
          {maj} · {T.jdH}
        </span>
        <div className="gc">
          <small>
            <PartySymbol code={code} size={22} />
            {T.jdHas(p)}
          </small>
          <b>{n}</b>
          <span className={n >= maj ? 'ok' : undefined}>{T.jdShort(n, maj)}</span>
        </div>
      </div>
      <p className="jdw">
        <span className="jdw-ic" aria-hidden="true">
          <IconUsersGroup size={18} stroke={2} />
        </span>
        <span>{T.jdW(p, n, maj)}</span>
      </p>
    </div>
  );
};

/* ---------- B5: Lok Sabha, MPs on chairs ---------- */
const SEAT = 0.044;
const GAP = 0.032; // a small walkway between parties, in radians (HP10)
const TOP = 9;

/**
 * HP16 "Pull the seats": Abhhi asks for a test on a real Android phone and a real iPhone before visitors see it.
 * Until then it only runs at chunavplus.com/?pull=1. Set this to true once both phones are fine.
 */
const PULL_FOR_EVERYONE = false;
const pullIsOn = () => !prefersReducedMotion() && (PULL_FOR_EVERYONE || new URLSearchParams(window.location.search).has('pull'));
const media = (q: string) => Boolean(window.matchMedia?.(q).matches);
/** A phone or tablet: worked by finger, not by mouse. */
const byFinger = () => media('(pointer: coarse)') || (navigator.maxTouchPoints > 0 && !media('(hover: hover)'));

const LokSabhaChairs: React.FC<{ data: HomeSnapshot; lang: Lang }> = ({ data, lang }) => {
  const T = COPY[lang];
  const RM = useMemo(prefersReducedMotion, []);
  const [cardRef, inView] = useInView<HTMLDivElement>(0.2);
  const figRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [pin, setPin] = useState<string | null>(null);
  const [hover, setHoverNow] = useState<string | null>(null);
  // "Pull the seats": the party in the hand (kept after letting go, so the label fades out with its words)
  const [game] = useState(pullIsOn);
  const [pulled, setPulled] = useState<{ c: string; n: number; on: boolean } | null>(null);
  const [finger, setFinger] = useState(byFinger);
  const labelRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<ReturnType<typeof pullSeats> | null>(null);
  // Hover is for mice only: on a phone it would stay on after a tap, and the second tap could not switch the party off.
  const canHover = useMemo(() => media('(hover: hover)'), []);
  const setHover = (c: string | null) => {
    if (c === null || (canHover && !gameRef.current?.moving())) setHoverNow(c);
  };
  const [badges, setBadges] = useState<{ c: string; n: number; x: number; y: number; bs: number; i: number }[]>([]);
  const [ticks, setTicks] = useState<{ c: string; x1: number; y1: number; x2: number; y2: number }[]>([]);

  const parts = data.parties;
  const topP = useMemo(() => parts.slice(0, TOP).map((p) => p.code), [parts]);
  const vacant = data.totals.vacant;
  const all = data.totals.lokSabhaSeats;
  const maj = Math.floor(all / 2) + 1; // the Jaadui aankda: half, plus one

  const { seats, blocks, major } = useMemo(() => {
    const seq: string[] = [];
    parts.forEach((p) => {
      for (let k = 0; k < p.n; k++) seq.push(p.code);
    });
    for (let k = 0; k < vacant; k++) seq.push('VAC'); // vacant seats are empty chairs and come last
    const N = seq.length;
    const rows = 12;
    const R0 = 0.46;
    const R1 = 1;
    const rs = [...Array(rows)].map((_, i) => R0 + ((R1 - R0) * i) / (rows - 1));
    const sum = rs.reduce((a, b) => a + b, 0);
    const cnt = rs.map((r) => Math.round((N * r) / sum));
    cnt[rows - 1] += N - cnt.reduce((a, b) => a + b, 0);
    const pts: { a: number; r: number }[] = [];
    rs.forEach((r, i) => {
      const n = cnt[i];
      for (let j = 0; j < n; j++) pts.push({ a: Math.PI * (1 - j / Math.max(1, n - 1)), r });
    });
    pts.sort((p, q) => q.a - p.a || p.r - q.r);
    // Walkways: the 9 biggest parties each get their own block, then all others, then vacant seats.
    const group: Record<string, number> = { VAC: TOP + 1 };
    parts.forEach((p, k) => (group[p.code] = Math.min(k, TOP)));
    const gaps = GAP * (TOP + 1);
    pts.forEach((p, k) => {
      p.a = Math.PI - (((Math.PI - p.a) * (Math.PI - gaps)) / Math.PI + group[seq[k]] * GAP);
    });
    // The dashed line runs through the seat column where the majority seat sits.
    const am = (pts[maj - 1].a + pts[maj].a) / 2;
    const major = { x: Math.cos(am), y: -Math.sin(am) };
    const blocks: { c: string; n: number; a: number }[] = [];
    let k0 = 0;
    parts.forEach((p) => {
      const a = pts.slice(k0, k0 + p.n).reduce((x, q) => x + q.a, 0) / p.n;
      blocks.push({ c: p.code, n: p.n, a });
      k0 += p.n;
    });
    // The MPs "sit down" one after another: 543 × 1.6 ms + 0.5 s ≈ 1.4 s in all.
    const seats = pts.map((p, k) => ({
      c: seq[k],
      x: p.r * Math.cos(p.a) - SEAT / 2,
      y: -p.r * Math.sin(p.a) - SEAT / 2,
      d: RM ? 0 : Math.round(k * 1.6),
    }));
    return { seats, blocks, major };
  }, [parts, vacant, RM, maj]);

  // Party symbols round the outside edge: biggest party first, skipping any that would overlap or stick out.
  const placeBadges = useCallback(() => {
    const svg = svgRef.current;
    const fig = figRef.current;
    if (!svg || !fig) return;
    const m = svg.getScreenCTM();
    if (!m) return;
    const fr = fig.getBoundingClientRect();
    if (!fr.width) return;
    const unit = m.a; // the chart's radius in pixels
    fig.style.setProperty('--u', `${unit.toFixed(1)}px`); // the number in the middle grows with the chart
    const bs = fr.width < 460 ? 26 : 30;
    const RB = 1.03 + (bs / 2 + 8) / unit;
    const placed: number[] = [];
    const nb: { c: string; n: number; x: number; y: number; bs: number; i: number }[] = [];
    const nt: { c: string; x1: number; y1: number; x2: number; y2: number }[] = [];
    blocks
      .filter((b) => b.n >= 8)
      .forEach((b, i) => {
        const cx = Math.cos(b.a);
        const cy = -Math.sin(b.a);
        const px = m.a * RB * cx + m.e - fr.left;
        const py = m.d * RB * cy + m.f - fr.top;
        if (px - bs / 2 < -6 || px + bs / 2 > fr.width + 6 || placed.some((a) => Math.abs(a - b.a) * RB * unit < bs + 6)) return;
        placed.push(b.a);
        nt.push({ c: b.c, x1: 1.025 * cx, y1: 1.025 * cy, x2: (RB - bs / 2 / unit) * cx, y2: (RB - bs / 2 / unit) * cy });
        nb.push({ c: b.c, n: b.n, x: px, y: py, bs, i });
      });
    setBadges(nb);
    setTicks(nt);
  }, [blocks]);

  useLayoutEffect(() => {
    placeBadges();
  }, [placeBadges, lang]);
  useEffect(() => {
    let t = 0;
    const on = () => {
      window.clearTimeout(t);
      t = window.setTimeout(placeBadges, 150);
    };
    window.addEventListener('resize', on);
    document.fonts?.ready.then(placeBadges).catch(() => {});
    return () => {
      window.removeEventListener('resize', on);
      window.clearTimeout(t);
    };
  }, [placeBadges]);

  useEffect(() => {
    const svg = svgRef.current;
    const fig = figRef.current;
    const label = labelRef.current;
    if (!game || !svg || !fig || !label) return;
    const g = pullSeats({
      svg,
      fig,
      label,
      onGrab: (c, n) => flushSync(() => setPulled({ c, n, on: true })),
      onRelease: () => {
        setPulled((p) => p && { ...p, on: false });
        setHoverNow(null);
      },
    });
    gameRef.current = g;
    const m = window.matchMedia('(pointer: coarse)');
    const on = () => setFinger(byFinger());
    m.addEventListener('change', on);
    return () => {
      g.stop();
      gameRef.current = null;
      m.removeEventListener('change', on);
    };
  }, [game]);

  const focus = (pulled?.on ? pulled.c : null) ?? pin ?? hover;
  const groupOf = (c: string) => (topP.includes(c) || c === 'VAC' ? c : '__o');
  const isHit = (c: string) => (focus === '__o' ? !topP.includes(c) && c !== 'VAC' : c === focus);
  const hitCount = focus ? seats.filter((s) => isHit(s.c)).length : data.totals.mps;
  const label = (c: string) => (c === '__o' ? T.oth : c === 'VAC' ? T.vac : partyShort(c, lang));
  const oth = parts.slice(TOP).reduce((a, p) => a + p.n, 0);
  const toggle = (c: string) => setPin((p) => (p === c ? null : c));
  // A tap on a seat, or in the small gap next to it, lights up its party. The symbols round the edge have their own click.
  const tapSeat = (e: React.MouseEvent) => {
    const el = svgRef.current && !(e.target as Element).closest('button') ? seatAt(svgRef.current, e) : null;
    if (el?.dataset.p) toggle(groupOf(el.dataset.p));
  };
  const lead = parts[0];
  const at = (x: number, y: number) => ({ left: `${(((x + 1.04) / 2.08) * 100).toFixed(2)}%`, top: `${(((y + 1.04) / 1.14) * 100).toFixed(2)}%` });

  const chip = (key: string, colour: string, icon: React.ReactNode, text: string, n: number) => (
    <button
      key={key}
      type="button"
      className={`lg ${focus === key ? 'on' : ''}`}
      style={{ ['--c' as string]: colour, ['--w' as string]: `${((n / lead.n) * 100).toFixed(1)}%` }}
      onMouseEnter={() => setHover(key)}
      onFocus={() => setHover(key)}
      onClick={() => toggle(key)}
      aria-pressed={pin === key}
    >
      {icon}
      <span className="nm">{text}</span>
      <b>{n}</b>
      <i className="sb" />
    </button>
  );
  const plain = (colour: string, Icon: typeof IconDots) => (
    <span className="pbd" style={{ ['--c' as string]: colour, ['--s' as string]: '32px' }} aria-hidden="true">
      <Icon size={19} stroke={2} />
    </span>
  );

  return (
    <section className="band" id="ls" style={{ paddingTop: 32, paddingBottom: 0 }}>
      <div className="wrap">
        <div className={`card lsw rv ${inView ? 'in' : ''}`} ref={cardRef}>
          <div className="lsl">
            <div className="ey">
              <span className="ey-ic" aria-hidden="true">
                <IconBuildingBank size={18} stroke={2} />
              </span>
              <span>{T.lsE}</span>
            </div>
            <h2>{T.lsT}</h2>
            <p className="lss">
              <IconHandFinger size={21} aria-hidden="true" />
              <span>{T.lsS}</span>
            </p>
            <JaaduiMeter code={lead.code} n={lead.n} all={all} maj={maj} lang={lang} />
          </div>
          <div>
            <div className={`fig ${focus ? 'f' : ''} ${game ? 'pl' : ''}`} ref={figRef} onClick={tapSeat} onMouseLeave={() => setHover(null)}>
              <svg
                ref={svgRef}
                className="hemi"
                viewBox="-1.04 -1.04 2.08 1.14"
                role="img"
                aria-label={`${T.lsT}: ${data.totals.mps} ${T.mps}, ${vacant} ${T.vac}`}
              >
                <defs>
                  <radialGradient id="house-floor" cx="0" cy="0" r=".42" gradientUnits="userSpaceOnUse">
                    <stop offset=".15" stopColor="#D1FAE5" />
                    <stop offset="1" stopColor="#F0FDF4" />
                  </radialGradient>
                  <symbol id="mp" viewBox="-10 -10 20 20">
                    <g fill="currentColor" fillOpacity=".36">
                      <rect x="-7.6" y="-9.4" width="15.2" height="13.4" rx="3.2" />
                      <rect x="-8.8" y="3" width="17.6" height="2.8" rx="1.3" />
                      <rect x="-7.6" y="5.2" width="2.2" height="4.4" rx="1" />
                      <rect x="5.4" y="5.2" width="2.2" height="4.4" rx="1" />
                    </g>
                    <circle cy="-4.4" r="3.2" />
                    <path d="M-5.4 4.4v-1.5c0-2.9 2.4-4.6 5.4-4.6s5.4 1.7 5.4 4.6v1.5z" />
                  </symbol>
                  <symbol id="ch0" viewBox="-10 -10 20 20">
                    <g fill="#fff" stroke="#94A3B8" strokeWidth="1.4">
                      <rect x="-7.6" y="-9.4" width="15.2" height="13.4" rx="3.2" />
                      <rect x="-8.8" y="3" width="17.6" height="2.8" rx="1.3" />
                      <rect x="-7.6" y="5.2" width="2.2" height="4.4" rx="1" />
                      <rect x="5.4" y="5.2" width="2.2" height="4.4" rx="1" />
                    </g>
                  </symbol>
                </defs>
                {/* HP13: the empty middle is the floor of the House, in Lok Sabha green */}
                <path d="M-.42 0A.42 .42 0 0 1 .42 0Z" fill="url(#house-floor)" stroke="#BBF7D0" strokeWidth=".004" />
                {seats.map((s, k) => {
                  const v = s.c === 'VAC';
                  const colour = partyColour(s.c);
                  return (
                    <use
                      key={k}
                      data-p={s.c}
                      href={v ? '#ch0' : '#mp'}
                      x={s.x.toFixed(4)}
                      y={s.y.toFixed(4)}
                      width={SEAT}
                      height={SEAT}
                      className={focus && isHit(s.c) ? 'hit' : undefined}
                      style={{ ...(v ? {} : { color: colour, fill: colour }), ['--d' as string]: `${s.d}ms` }}
                      onMouseEnter={() => !pin && setHover(groupOf(s.c))}
                    />
                  );
                })}
                <line
                  className="mj"
                  x1={0.43 * major.x}
                  y1={0.43 * major.y}
                  x2={1.03 * major.x}
                  y2={1.03 * major.y}
                />
                <g className="spk">
                  <title>{T.spkT(data.totals.mps)}</title>
                  <rect x="-.2" y="-.032" width=".4" height=".042" rx=".012" fill="#E7E5E4" />
                  <rect x="-.2" y="-.032" width=".4" height=".007" rx=".003" fill="#D4A72C" />
                  <rect x="-.14" y="-.062" width=".28" height=".032" rx=".01" fill="#D6D3D1" />
                  <rect x="-.14" y="-.062" width=".28" height=".006" rx=".003" fill="#D4A72C" />
                  <path d="M-.062 -.066V-.2Q-.062 -.246 0 -.256Q.062 -.246 .062 -.2V-.066Z" fill="#7C4A21" />
                  <path d="M-.044 -.1V-.196Q-.044 -.228 0 -.236Q.044 -.228 .044 -.196V-.1Z" fill="#15803D" />
                  <path d="M-.03 -.2Q0 -.208 .03 -.2M-.03 -.16Q0 -.168 .03 -.16" stroke="#4ADE80" strokeWidth=".005" fill="none" opacity=".7" />
                  <circle cy="-.266" r=".013" fill="#D4A72C" />
                  <rect x="-.088" y="-.13" width=".026" height=".066" rx=".008" fill="#7C4A21" />
                  <rect x=".062" y="-.13" width=".026" height=".066" rx=".008" fill="#7C4A21" />
                  <rect x="-.076" y="-.098" width=".152" height=".03" rx=".01" fill="#15803D" />
                  <rect x="-.076" y="-.072" width=".152" height=".008" rx=".003" fill="#5B3416" />
                </g>
                <g className="ticks">
                  {ticks.map((t) => (
                    <line
                      key={t.c}
                      className={`tk ${focus === t.c ? 'hit' : ''}`}
                      x1={t.x1}
                      y1={t.y1}
                      x2={t.x2}
                      y2={t.y2}
                      stroke={partyColour(t.c)}
                    />
                  ))}
                </g>
              </svg>
              {badges.map((b) => (
                <button
                  key={b.c}
                  type="button"
                  className={`pb ${focus === b.c ? 'hit' : ''}`}
                  style={{ left: b.x, top: b.y, ['--c' as string]: partyColour(b.c), ['--d' as string]: `${RM ? 0 : 900 + b.i * 70}ms` }}
                  aria-label={`${partyShort(b.c, lang)} ${b.n}`}
                  onMouseEnter={() => !pin && setHover(b.c)}
                  onClick={() => toggle(b.c)}
                >
                  <PartySymbol code={b.c} size={b.bs} />
                </button>
              ))}
              <div className="hc" style={at(0, -0.345)}>
                <b>{hitCount}</b>
              </div>
              <span className="spl" style={at(0, 0.062)}>
                {T.spk}
              </span>
              {game && (
                <div className={`gb ${pulled?.on ? 'on' : ''} ${pulled?.c === 'VAC' ? 'nb' : ''}`} ref={labelRef} aria-hidden="true">
                  {pulled && pulled.c !== 'VAC' && (
                    <>
                      <PartySymbol code={pulled.c} size={22} />
                      <b>{label(pulled.c)}</b>
                    </>
                  )}
                  {pulled && <span className="n">{pulled.c === 'VAC' ? T.gVac(pulled.n) : T.gMP(pulled.n)}</span>}
                </div>
              )}
            </div>
            <p className="hcl">
              <span aria-live="polite">
                {focus ? `${label(focus)} · ${T.of(all)} · ${((hitCount / all) * 100).toFixed(1)}%` : T.hcL(vacant)}
              </span>
              <span className="mk">
                <i aria-hidden="true" />
                {T.mjl(maj)}
              </span>
            </p>
            {game && (
              <p className="pull">
                <IconHandGrab size={18} stroke={2} aria-hidden="true" />
                {finger ? T.pullT : T.pullM}
              </p>
            )}
          </div>
          <div className="lgd" onMouseLeave={() => setHover(null)}>
            {parts
              .slice(0, TOP)
              .map((p) => chip(p.code, partyColour(p.code), <PartySymbol code={p.code} size={32} />, partyShort(p.code, lang), p.n))}
            {chip('__o', '#64748B', plain('#64748B', IconDots), T.oth, oth)}
            {chip('VAC', '#94A3B8', plain('#94A3B8', IconArmchair), T.vac, vacant)}
          </div>
        </div>
      </div>
    </section>
  );
};

/* ---------- B6, HP14: won by a whisker, the winner against the person who came 2nd ---------- */
/** Initials stay on one line: "K. R." never splits into "K." and "R." */
const keepInitials = (name: string) => name.replace(/(^|\s)(\S{1,3}\.) (?=\S{1,3}\.(\s|$))/g, '$1$2\u00a0');

const CloseFights: React.FC<{ data: HomeSnapshot; lang: Lang }> = ({ data, lang }) => {
  const T = COPY[lang];
  const rowRef = useRef<HTMLDivElement | null>(null);
  const step = (d: number) => {
    const r = rowRef.current;
    const c = r?.querySelector<HTMLElement>('.fc');
    r?.scrollBy({ left: d * (c ? c.offsetWidth + 16 : 300), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };
  return (
    <section className="band" id="close">
      <div className="wrap">
        <Reveal className="hd">
          <div>
            <h2>{T.cT}</h2>
            <p>{T.cS}</p>
            <div className="cu">
              {T.cU(data).map(([n, rest], k) => (
                <span key={rest}>
                  <i aria-hidden="true">{k ? <IconScale size={17} stroke={2} /> : <IconBolt size={17} stroke={2} />}</i>
                  <span>
                    <b>{n}</b> {rest}
                  </span>
                </span>
              ))}
            </div>
          </div>
          <div className="arr">
            <button type="button" aria-label={T.prev} onClick={() => step(-1)}>
              <IconChevronLeft size={20} />
            </button>
            <button type="button" aria-label={T.next} onClick={() => step(1)}>
              <IconChevronRight size={20} />
            </button>
          </div>
        </Reveal>
        <Reveal>
          <div
            className="row"
            ref={rowRef}
            tabIndex={0}
            aria-label={T.cT}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') step(1);
              if (e.key === 'ArrowLeft') step(-1);
            }}
          >
            {data.close.map((r) => (
              <Link key={r.slug} className="fc" to={seatPath(r.slug)}>
                <div>
                  <div className="seat">{r.seat}</div>
                  <div className="meta">
                    {T.lvS[r.level]} · {stateName(r.state, lang)} · {r.year}
                  </div>
                </div>
                <div className="duel">
                  <div className="sd">
                    <PartySymbol code={r.party} size={40} />
                    <span className="won">{T.won}</span>
                    <b>{keepInitials(r.leader)}</b>
                    <small>{partyShort(r.party, lang)}</small>
                    <em>{num(r.votes)}</em>
                  </div>
                  <span className="vs">{T.vs}</span>
                  <div className="sd">
                    <PartySymbol code={r.second.party} size={40} />
                    <span className="sec">{T.sec}</span>
                    <b>{keepInitials(r.second.name)}</b>
                    <small>{partyShort(r.second.party, lang)}</small>
                    <em>{num(r.second.votes)}</em>
                  </div>
                </div>
                {/* the two shares of their votes: with a margin of 1 it is almost exactly half and half */}
                <div className="tug" role="img" aria-label={`${num(r.votes)} ${T.vs} ${num(r.second.votes)}`}>
                  <i style={{ width: `${((r.votes / (r.votes + r.second.votes)) * 100).toFixed(3)}%`, background: partyColour(r.party) }} />
                  <i style={{ flex: 1, background: partyColour(r.second.party) }} />
                  <s />
                </div>
                <div className="stamp">{T.wonBy2(r.margin)}</div>
                <p className="tie">{T.tie(r.margin, r.second.party === 'IND' ? T.indC : partyShort(r.second.party, lang))}</p>
                <span className="go">
                  {T.see} <IconArrowRight size={16} aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
};

/* ---------- B7, HP15: pick your state, one card per state with its Chief Minister ---------- */
type HomeState = HomeSnapshot['states'][number];
const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w.charAt(0))
    .join('')
    .slice(0, 3)
    .toUpperCase();

const StateCard: React.FC<{ s: HomeState; lang: Lang }> = ({ s, lang }) => {
  const T = COPY[lang];
  const [noPhoto, setNoPhoto] = useState(false);
  const cm = s.cm;
  const maj = Math.floor(s.vs / 2) + 1;
  return (
    <Link className="stc" to={`/state/${s.slug}`} style={{ ['--c' as string]: cm ? partyColour(cm.p) : '#94A3B8' }}>
      <div className="sth">
        {cm ? (
          <span className="cmp">
            {cm.img && !noPhoto ? (
              <img src={cm.img} alt={cm.n} width={64} height={64} loading="lazy" decoding="async" onError={() => setNoPhoto(true)} />
            ) : (
              <span className="ini" aria-hidden="true">
                {initials(cm.n)}
              </span>
            )}
            <PartySymbol code={cm.p} size={24} />
          </span>
        ) : (
          <span className="cmp ut">
            <IconBuildingCommunity size={32} stroke={1.7} aria-hidden="true" />
          </span>
        )}
        <div>
          <h3>{stateName(s.name, lang)}</h3>
          <div className="cmw">
            <b>{cm ? cm.n : s.vs ? T.noCMnow : T.noCM}</b>
            {cm ? <small>{T.cmL(cm.since.slice(0, 4))}</small> : s.vs ? null : <small>{T.noCMs}</small>}
          </div>
        </div>
      </div>
      <div className="sn">
        <span>
          <IconBuildingBank size={19} stroke={2} aria-hidden="true" />
          <b>{s.ls}</b>
          {s.ls === 1 ? T.mp1 : T.mps}
        </span>
        {s.vs > 0 && (
          <span>
            <IconBuildingArch size={19} stroke={2} aria-hidden="true" />
            <b>{s.vs - s.vac}</b>
            {T.mlas}
          </span>
        )}
      </div>
      {s.vs > 0 ? (
        <div>
          <div className="sal">
            <span>{T.asmL(s.yr ?? '')}</span>
            <span className="mjk">{T.mjK(maj)}</span>
          </div>
          {/* seats by party, with a black tick where the majority starts */}
          <div className="bar" aria-hidden="true" style={{ ['--mj' as string]: `${((maj / s.vs) * 100).toFixed(2)}%` }}>
            {s.top.map(([c, n]) => (
              <i key={c} style={{ width: `${(n / s.vs) * 100}%`, background: partyColour(c) }} />
            ))}
            {s.oth > 0 && <i style={{ width: `${(s.oth / s.vs) * 100}%`, background: '#CBD5E1' }} />}
          </div>
          <div className="sk">
            {s.top.slice(0, 3).map(([c, n]) => (
              <span key={c}>
                <i style={{ background: partyColour(c) }} />
                {partyShort(c, lang)} <b>{n}</b>
              </span>
            ))}
          </div>
        </div>
      ) : (
        <p className="nas">{T.noA2}</p>
      )}
    </Link>
  );
};

const StateCards: React.FC<{ data: HomeSnapshot; lang: Lang }> = ({ data, lang }) => {
  const T = COPY[lang];
  const [f, setF] = useState('');
  const [region, setRegion] = useState(0); // 0 = all
  const [all, setAll] = useState(false);
  const [credits, setCredits] = useState(false);
  const [ref, inView] = useInView<HTMLDivElement>(0.05);
  const [phone, setPhone] = useState(() => window.matchMedia('(max-width: 600px)').matches);
  useEffect(() => {
    const m = window.matchMedia('(max-width: 600px)');
    const on = () => setPhone(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);

  // Biggest first, by number of MPs.
  const sorted = useMemo(() => [...data.states].sort((a, b) => b.ls - a.ls || a.slug.localeCompare(b.slug)), [data.states]);
  const fh = normHi(f);
  const hiF = /[ऀ-ॿ]/.test(fh);
  const fn = norm(f);
  const list = sorted.filter(
    (s) =>
      (!region || REGIONS[region - 1].includes(s.slug)) &&
      (hiF ? normHi(stateName(s.name, 'hi')).includes(fh) : !fn || norm(stateName(s.name, 'en')).includes(fn))
  );
  // With no filter: 9 cards on a computer, 6 on a phone, then the button. A region or a search shows all its matches.
  const first = phone ? 6 : 9;
  const cut = !all && !region && !f.trim() && list.length > first;
  const withCm = data.states.filter((s) => s.cm).length;
  return (
    <section className="band" id="states" style={{ paddingTop: 0 }}>
      <div className="wrap">
        <Reveal className="hd">
          <div>
            <h2>{T.sT}</h2>
            <p>{T.sS}</p>
          </div>
          <label className="filter">
            <IconFilter size={18} aria-hidden="true" />
            <input type="search" value={f} placeholder={T.sF} aria-label={T.sF} onChange={(e) => setF(e.target.value)} />
          </label>
        </Reveal>
        <div className="sreg" role="group" aria-label={T.regL}>
          {T.regs.map((r, i) => (
            <button key={r} type="button" aria-pressed={i === region} onClick={() => setRegion(i)}>
              {r}
            </button>
          ))}
        </div>
        <div className={`sgr ${inView ? 'in' : ''}`} ref={ref}>
          {(cut ? list.slice(0, first) : list).map((s) => (
            <StateCard key={s.slug} s={s} lang={lang} />
          ))}
        </div>
        {list.length === 0 && <p className="nas">{T.sNone}</p>}
        {cut && (
          <button type="button" className="smore" onClick={() => setAll(true)}>
            {T.sMore(list.length)}
          </button>
        )}
        {withCm > 0 && (
          <details className="pcr" onToggle={(e) => setCredits(e.currentTarget.open)}>
            <summary>
              {T.phC} ({withCm})
            </summary>
            {/* the list is loaded only when someone opens the box */}
            {credits && <CmCredits lang={lang} />}
          </details>
        )}
      </div>
    </section>
  );
};

/* ---------- B8: sarpanch ---------- */
const SarpanchBox: React.FC<{
  title: string;
  o: HomeSnapshot['local']['rajasthan'];
  lang: Lang;
  to: string;
  example?: HomeSnapshot['local']['example'];
}> = ({ title, o, lang, to, example }) => {
  const T = COPY[lang];
  const [ref, inView] = useInView<HTMLDivElement>();
  const mx = o.top[0]?.[1] || 1;
  return (
    <div className={`box rv ${inView ? 'in' : ''}`} ref={ref}>
      <h3>
        {title} <small className="yr">{o.year}</small>
      </h3>
      <div className="big">
        <CountUp n={o.n} run={inView} />
      </div>
      <p>
        {T.recs} · {o.districts} {T.dist}
        {o.unopposed ? (
          <>
            {' '}
            · <b>{num(o.unopposed)}</b> {T.unop}
          </>
        ) : null}
      </p>
      <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4, color: '#526176' }}>{T.top}</div>
      {o.top.map(([d, n]) => (
        <div className="dr" key={d}>
          <span>{districtName(d, lang)}</span>
          <span className="t" aria-hidden="true">
            <i style={{ width: `${(n / mx) * 100}%` }} />
          </span>
          <b>{num(n)}</b>
        </div>
      ))}
      <div className="ex all">
        <Link to={to}>
          {T.allR} →
        </Link>
      </div>
      {example && (
        <div className="ex">
          <IconHomeCheck size={28} aria-hidden="true" />
          <div>
            {T.ex(example)} <Link to={seatPath(example.slug)}>{T.exSeat}</Link>
          </div>
        </div>
      )}
    </div>
  );
};

const Sarpanch: React.FC<{ data: HomeSnapshot; lang: Lang }> = ({ data, lang }) => {
  const T = COPY[lang];
  return (
    <section className="band" id="sarpanch" style={{ background: '#fff' }}>
      <div className="wrap">
        <Reveal className="hd">
          <div>
            <h2>{T.pT}</h2>
            <p>{T.pS}</p>
          </div>
        </Reveal>
        <div className="two">
          <SarpanchBox title={T.raj} o={data.local.rajasthan} lang={lang} to="/panchayat/rajasthan" example={data.local.example} />
          <SarpanchBox title={T.tel} o={data.local.telangana} lang={lang} to="/panchayat/telangana" />
        </div>
      </div>
    </section>
  );
};

/* ---------- B9: sources ---------- */
const Sources: React.FC<{ data: HomeSnapshot; lang: Lang }> = ({ data, lang }) => {
  const T = COPY[lang];
  return (
    <section className="band" id="sources">
      <div className="wrap">
        <Reveal className="hd">
          <div>
            <h2>{T.oT}</h2>
            <p>{T.oS(lang === 'hi' ? hiDate(data.verified) : data.verified)}</p>
          </div>
        </Reveal>
        <Reveal className="src">
          {T.src.map(([h, p, l, u]) => (
            <div className="sc" key={u}>
              <IconShieldCheck size={28} aria-hidden="true" />
              <h3>{h}</h3>
              <p>{p}</p>
              <a href={u} target="_blank" rel="noopener noreferrer">
                {l} ↗
              </a>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
};

/* ---------- page ---------- */
export const HomePage: React.FC = () => {
  const { lang } = useApp();
  const L: Lang = lang === 'hi' ? 'hi' : 'en';
  const [data, setData] = useState<HomeSnapshot | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    loadHome()
      .then((d) => alive && setData(d))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  if (!data) {
    return (
      <div className="hp">
        <section className="hero" style={{ minHeight: '70svh' }}>
          <div className="shade" />
          {failed && (
            <div className="wrap hin">
              <p className="sub">{COPY[L].loadFail}</p>
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="hp">
      <Hero data={data} lang={L} />
      <Stats data={data} lang={L} />
      <div className="wrap">
        <Vote2027Strip className="mt-6 sm:mt-8" />
      </div>
      <LokSabhaChairs data={data} lang={L} />
      <CloseFights data={data} lang={L} />
      <StateCards data={data} lang={L} />
      <Sarpanch data={data} lang={L} />
      <Sources data={data} lang={L} />
    </div>
  );
};

export default HomePage;
