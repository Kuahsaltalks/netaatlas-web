// Seat page (phase 2, tasks S1-S12): who won and by how much first, then every candidate, turnout and the winner.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  IconAlertCircle,
  IconArrowAutofitWidth,
  IconArrowLeft,
  IconArrowRight,
  IconBolt,
  IconBriefcase,
  IconBuildingBank,
  IconCake,
  IconCalendarEvent,
  IconCheck,
  IconChevronRight,
  IconCircleCheckFilled,
  IconFileText,
  IconIdBadge2,
  IconMapPin,
  IconRefreshAlert,
  IconScale,
  IconSchool,
  IconUserCircle,
  IconUsers,
} from '@tabler/icons-react';
import { PartySymbol } from '../components/PartyBadge';
import { CaseRow, Crumbs, PageMessage, ShareRow, SourceLine, TenPeople, useGo, usePageTitle } from '../components/InnerParts';
import { NextVote, OldResult, Questions, SeatWords } from '../components/SeatExtras';
import { ResultPicture } from '../components/ResultPicture';
import { SeatBanner } from '../components/WhoSits';
import { useApp } from '../context/AppContext';
import { partyColour, partyShort } from '../data/party';
import { stateName } from '../data/stateNamesHi';
import {
  checkedDate,
  initials,
  isLater,
  latestPerSeat,
  num,
  pageUrl,
  partyInWords,
  partyLine,
  pct1,
  rankCandidates,
  resultsOfSeat,
  seatPath,
  seatTitle,
  sourceLine,
  timesAsMp,
  toNum,
} from '../lib/seats';
import { seatContext } from '../lib/seatContext';
import { CLOSE_FIGHT, closeFight, resultQuestions } from '../lib/questions';
import { resultTitle } from '../lib/titles';
import type { Sits } from '../lib/whosits';
import { OLD_MAP, changeOf, seatHead, type Facts27 } from '../lib/words27';
import {
  findSeatByPath,
  findSeatBySlug,
  friendlySlug,
  loadFacts27,
  loadSansad,
  loadSits,
  loadStateBundle,
  safeHttpUrl,
  type RealCandidate,
  type RealMP,
  type RealSeatRecord,
  type VacantSeat,
} from '../services/dataLoader';
import { LOCAL_ALIASES } from '../services/panchayat';
import { LocalSeatPage } from './LocalSeatPage';
import './inner.css';

type Level = RealSeatRecord['level'];
const fem = (c: { sex?: string | null } | undefined) => c?.sex === 'F' || c?.sex === 'Female';

const T = {
  en: {
    india: 'India',
    lv: { 'Lok Sabha': 'Lok Sabha', Assembly: 'Assembly', Panchayat: 'Gram panchayat' } as Record<Level, string>,
    no: (l: Level, n: number) => `${l === 'Lok Sabha' ? 'Lok Sabha' : 'Assembly'} seat ${n}`,
    yr: (r: RealSeatRecord) => (r.isByElection ? `${r.year} by-election` : `${r.year} result`),
    noOf: (n: number, all: number) => `Assembly seat ${n} of ${all}`,
    wonIn: (r: RealSeatRecord) => (r.isByElection ? `Won the ${r.year} by-election` : `Won in ${r.year}`),
    v27: 'Votes in 2027',
    oldMap: 'Assam redrew its seats in 2023 and elected a new assembly in 2026. This is a by-election under the old map, kept as a record.',
    ty: { GEN: 'Open seat', SC: 'Reserved: SC', ST: 'Reserved: ST', BL: 'Reserved: Bhutia-Lepcha' } as Record<string, string>,
    tyTip: {
      SC: 'Only Scheduled Caste candidates can stand here',
      ST: 'Only Scheduled Tribe candidates can stand here',
      BL: 'Only Bhutia and Lepcha candidates can stand here',
    } as Record<string, string>,
    nc: (n: number) => (n === 1 ? '1 candidate' : `${n} candidates`),
    won: (_f: boolean) => 'Won',
    wonBy: 'Won by',
    votes: (n: number) => (n === 1 ? 'vote' : 'votes'),
    p100: (p: string) => `That is ${p} of every 100 votes cast.`,
    unop: 'Elected unopposed',
    unopS: 'No one else stood, so there was no voting.',
    gotV: 'Votes won',
    noGap: 'The runner-up’s votes are not in our record yet, so the winning margin is not shown.',
    h2h: 'Winner and runner-up',
    gap: 'gap',
    full: 'Full result:',
    by: 'by-election',
    msg: (place: string, lv: string, who: string, p: string, m: number | null, unop: boolean, _f: boolean) =>
      `${place} (${lv}): ${who} (${p}) ${unop ? 'was elected unopposed' : m ? `won by ${num(m)} ${m === 1 ? 'vote' : 'votes'}` : 'won'}.`,
    picUo: (_f: boolean) => 'won unopposed',
    picBy: (n: number) => `by ${num(n)} ${n === 1 ? 'vote' : 'votes'}`,
    picClose: (p: string) => `Close fight: won by ${p} of every 100 votes`,
    fT: 'Full result',
    fS: (n: number, nota: boolean) =>
      n === 1 ? 'Only one candidate stood here.' : `All ${n} candidates, most votes first.${nota ? ' NOTA (None of the above) is always last.' : ''}`,
    f2: 'The first two candidates. The full list for this seat is not in our record yet.',
    nota: 'NOTA',
    notaS: 'None of the above',
    reg: 'Registered party',
    tT: 'How many people voted',
    tS: (v: string, e: string) => `${v} of ${e} registered voters came to vote.`,
    tNo: 'Votes cast',
    tNoS: 'The voter count for this election is not in our record yet.',
    tNone: 'Registered voters',
    tNoneS: 'The number of votes cast here is not in our record yet.',
    here: 'This seat',
    avg: (s: string) => `${s} average`,
    wT: 'About the winner',
    age: 'Age',
    ageV: (a: number, y: string) => `${a} (in ${y})`,
    term: 'In Lok Sabha',
    edu: 'Education',
    work: 'Work',
    cases: 'Court cases',
    casesS: 'as declared by the candidate',
    none: 'None declared',
    nCases: (n: number) => `${n} declared`,
    ser: 'Some are serious charges',
    conv: (n: number) => `${n} conviction${n > 1 ? 's' : ''} declared`,
    see: (n: number) => `See the ${n} case${n > 1 ? 's' : ''}`,
    fine: 'A pending case is not a conviction.',
    doc: 'See the source document (PDF)',
    prof: 'Full profile',
    all: (l: Level, s: string) => `All ${l === 'Lok Sabha' ? 'MPs' : 'MLAs'} from ${s}`,
    mla: 'Status',
    sit: 'Sitting MLA',
    nowIn: (p: string, none: boolean) => (none ? 'now without a party' : `now in the ${p}`),
    gone: 'This seat is vacant today',
    notSit: 'Not the MLA today — see the later result above.',
    sitMp: 'Sitting MP',
    notSitMp: 'Not the MP today — see the note above.',
    later: (y: string, bye: boolean, who: React.ReactNode, p: string, _f: boolean) => (
      <>
        {bye ? 'A by-election' : 'The general election'} was held here {bye ? 'in' : 'later, in'} {y}. <b>{who}</b> ({p}) won it.
      </>
    ),
    laterL: 'See that result',
    vac: (who: string) => `This seat is vacant today and waits for a by-election. ${who} won it in 2024.`,
    oth: 'Other results for this seat',
    nxT: 'Next to this seat',
    clT: (s: string) => `Closest fights in ${s}`,
    clV: (m: number) => (
      <>
        won by <em>{num(m)}</em> {m === 1 ? 'vote' : 'votes'}
      </>
    ),
    sameT: (n: string) => `Other seats named ${n}`,
    fix: 'Report a mistake',
    loading: 'Loading the result…',
    err: 'The result could not be loaded',
    errS: 'Please check your internet and try again.',
    retry: 'Try again',
    nf: 'This seat is not in our record',
    nfS: 'Check the address, or find the seat from the home page.',
    home: 'Home page',
  },
  hi: {
    india: 'भारत',
    lv: { 'Lok Sabha': 'लोकसभा', Assembly: 'विधानसभा', Panchayat: 'ग्राम पंचायत' } as Record<Level, string>,
    no: (l: Level, n: number) => `${l === 'Lok Sabha' ? 'लोकसभा' : 'विधानसभा'} सीट ${n}`,
    yr: (r: RealSeatRecord) => (r.isByElection ? `${r.year} उपचुनाव` : `${r.year} का नतीजा`),
    noOf: (n: number, all: number) => `विधानसभा सीट ${n} / ${all}`,
    wonIn: (r: RealSeatRecord) => (r.isByElection ? `${r.year} उपचुनाव की जीत` : `${r.year} की जीत`),
    v27: '2027 में वोटिंग',
    oldMap: 'असम की सीटें 2023 में नए सिरे से बनीं और 2026 में नई विधानसभा चुनी गई। यह पुराने नक्शे के समय का उपचुनाव है, रिकॉर्ड के लिए रखा गया है।',
    ty: { GEN: 'सामान्य सीट', SC: 'आरक्षित: अनुसूचित जाति', ST: 'आरक्षित: अनुसूचित जनजाति', BL: 'आरक्षित: भूटिया-लेप्चा' } as Record<string, string>,
    tyTip: {
      SC: 'यहाँ से सिर्फ़ अनुसूचित जाति के उम्मीदवार लड़ सकते हैं',
      ST: 'यहाँ से सिर्फ़ अनुसूचित जनजाति के उम्मीदवार लड़ सकते हैं',
      BL: 'यहाँ से सिर्फ़ भूटिया और लेप्चा उम्मीदवार लड़ सकते हैं',
    } as Record<string, string>,
    nc: (n: number) => `${n} उम्मीदवार`,
    won: (f: boolean) => (f ? 'जीतीं' : 'जीते'),
    wonBy: 'जीत का अंतर',
    votes: (_n: number) => 'वोट',
    p100: (p: string) => `यानी डाले गए हर 100 वोट में ${p} वोट का फ़र्क।`,
    unop: 'निर्विरोध चुनाव',
    unopS: 'और कोई उम्मीदवार नहीं था, इसलिए वोटिंग नहीं हुई।',
    gotV: 'मिले वोट',
    noGap: 'दूसरे नंबर वाले के वोट अभी हमारे रिकॉर्ड में नहीं हैं, इसलिए जीत का अंतर नहीं दिखाया गया।',
    h2h: 'जीतने वाले और दूसरे नंबर वाले',
    gap: 'अंतर',
    full: 'पूरा नतीजा:',
    by: 'उपचुनाव',
    msg: (place: string, lv: string, who: string, p: string, m: number | null, unop: boolean, f: boolean) =>
      `${place} (${lv}): ${who} (${p}) ${unop ? (f ? 'निर्विरोध चुनी गईं' : 'निर्विरोध चुने गए') : `${m ? `${num(m)} वोट से ` : ''}${f ? 'जीतीं' : 'जीते'}`}।`,
    picUo: (f: boolean) => (f ? 'निर्विरोध जीतीं' : 'निर्विरोध जीते'),
    picBy: (n: number) => `${num(n)} वोट से`,
    picClose: (p: string) => `कांटे की टक्कर: हर 100 वोट में ${p} का फ़र्क`,
    fT: 'पूरा नतीजा',
    fS: (n: number, nota: boolean) =>
      n === 1 ? 'यहाँ एक ही उम्मीदवार था।' : `सभी ${n} उम्मीदवार, सबसे ज़्यादा वोट वाले पहले।${nota ? ' नोटा (इनमें से कोई नहीं) हमेशा आख़िर में।' : ''}`,
    f2: 'पहले दो उम्मीदवार। इस सीट की पूरी सूची अभी हमारे रिकॉर्ड में नहीं है।',
    nota: 'नोटा',
    notaS: 'इनमें से कोई नहीं',
    reg: 'पंजीकृत दल',
    tT: 'कितने लोगों ने वोट डाला',
    tS: (v: string, e: string) => `${e} मतदाताओं में से ${v} वोट डालने आए।`,
    tNo: 'डाले गए वोट',
    tNoS: 'इस चुनाव के कुल मतदाताओं की संख्या अभी हमारे रिकॉर्ड में नहीं है।',
    tNone: 'कुल मतदाता',
    tNoneS: 'यहाँ कितने वोट पड़े, यह अभी हमारे रिकॉर्ड में नहीं है।',
    here: 'यह सीट',
    avg: (s: string) => `${s} का औसत`,
    wT: 'जीतने वाले के बारे में',
    age: 'उम्र',
    ageV: (a: number, y: string) => `${a} (${y} में)`,
    term: 'लोकसभा में',
    edu: 'पढ़ाई',
    work: 'काम',
    cases: 'कोर्ट केस',
    casesS: 'उम्मीदवार के अपने हलफ़नामे के अनुसार',
    none: 'कोई केस नहीं बताया',
    nCases: (n: number) => `${n} केस बताए`,
    ser: 'कुछ आरोप गंभीर हैं',
    conv: (n: number) => `${n} मामले में सज़ा बताई`,
    see: (n: number) => `${n} केस देखें`,
    fine: 'लंबित केस का मतलब सज़ा नहीं है।',
    doc: 'असली दस्तावेज़ देखें (PDF)',
    prof: 'पूरी प्रोफ़ाइल',
    all: (l: Level, s: string) => `${s} के सभी ${l === 'Lok Sabha' ? 'सांसद' : 'विधायक'}`,
    mla: 'स्थिति',
    sit: 'मौजूदा विधायक',
    nowIn: (p: string, none: boolean) => (none ? 'अब बिना पार्टी' : `अब ${p} में`),
    gone: 'यह सीट आज खाली है',
    notSit: 'आज विधायक नहीं — ऊपर बाद का नतीजा देखें।',
    sitMp: 'मौजूदा सांसद',
    notSitMp: 'आज सांसद नहीं — ऊपर की जानकारी देखें।',
    later: (y: string, bye: boolean, who: React.ReactNode, p: string, f: boolean) => (
      <>
        {y} में {bye ? 'यहाँ उपचुनाव हुआ' : 'इसके बाद यहाँ आम चुनाव हुआ'}। <b>{who}</b> ({p}) {f ? 'जीतीं' : 'जीते'}।
      </>
    ),
    laterL: 'वह नतीजा देखें',
    vac: (who: string) => `यह सीट आज खाली है और उपचुनाव बाकी है। 2024 में ${who} की जीत हुई थी।`,
    oth: 'इस सीट के दूसरे नतीजे',
    nxT: 'पास की सीटें',
    clT: (s: string) => `${s} में सबसे कांटे की टक्कर`,
    clV: (m: number) => (
      <>
        जीत का अंतर <em>{num(m)}</em> वोट
      </>
    ),
    sameT: (n: string) => `${n} नाम की दूसरी सीटें`,
    fix: 'गलती बताएँ',
    loading: 'नतीजा लोड हो रहा है…',
    err: 'नतीजा लोड नहीं हो सका',
    errS: 'अपना इंटरनेट देखें और दोबारा कोशिश करें।',
    retry: 'दोबारा कोशिश करें',
    nf: 'यह सीट हमारे रिकॉर्ड में नहीं है',
    nfS: 'पता जाँचें, या होम पेज से सीट खोजें।',
    home: 'होम पेज',
  },
};

/** The first word of a seat name, when it really is a place ("Varanasi North" -> "Varanasi", not "New Delhi" -> "New"). */
const GENERIC = new Set(['new', 'north', 'south', 'east', 'west', 'central', 'old', 'sri', 'shri', 'st', 'port', 'fort', 'dr', 'sir', 'the', 'upper', 'lower', 'outer']);
const baseOf = (r: RealSeatRecord) => {
  const w = ((r as { titleEn?: string }).titleEn || r.title).split(/[\s-]/)[0];
  return w.length > 3 && !GENERIC.has(w.toLowerCase()) ? w.toLowerCase() : null;
};

interface Loaded {
  /** 2027 facts and the end of the assembly's term; null on Lok Sabha pages. */
  facts: Facts27 | null;
  /** Who sits today: empty seats and party changes. */
  sits: Sits | null;
  seat: RealSeatRecord;
  seats: RealSeatRecord[];
  mp: RealMP | null;
  vacant: VacantSeat | null;
}

export const SeatPage: React.FC = () => {
  const { slug = '', state, seat } = useParams<{ slug: string; state: string; seat: string }>();
  if (state && seat) return <HouseSeatPage id={`${state}/${seat}`} />;
  // Sarpanch results have their own page; addresses from before the 2026 results open the new one.
  if (Object.hasOwn(LOCAL_ALIASES, slug)) return <Navigate to={`/seat/${LOCAL_ALIASES[slug]}`} replace />;
  if (slug.startsWith('local-')) return <LocalSeatPage slug={slug} />;
  // Every assembly seat has one permanent address; the address of a single election opens it (the server does the same).
  const to = seatPath(friendlySlug(slug));
  if (to !== `/seat/${slug}`) return <Navigate to={to} replace />;
  return <HouseSeatPage id={slug} />;
};

/** id: "uttar-pradesh/lucknow-cantt" for an assembly seat, or the address of one Lok Sabha result. */
const HouseSeatPage: React.FC<{ id: string }> = ({ id }) => {
  const { lang } = useApp();
  const t = T[lang];
  const [d, setD] = useState<Loaded | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'missing' | 'error'>('loading');

  const load = useCallback(
    (alive: () => boolean) => {
      setState('loading');
      const [state, seat] = id.split('/');
      (seat ? findSeatByPath(state, seat) : findSeatBySlug(id))
        .then(async (seat) => {
          if (!seat) {
            if (alive()) setState('missing');
            return;
          }
          const [bundle, sansad, facts, sits] = await Promise.all([
            loadStateBundle(seat.stateSlug),
            seat.level === 'Lok Sabha' ? loadSansad().catch(() => null) : Promise.resolve(null),
            seat.level === 'Assembly' ? loadFacts27().catch(() => null) : Promise.resolve(null),
            loadSits().catch(() => null),
          ]);
          if (!alive()) return;
          setD({
            facts,
            sits,
            seat,
            seats: bundle.seats,
            mp: sansad?.mps.find((m) => m.seatSlug === seat.slug) || null,
            vacant: sansad?.vacantSeats.find((v) => v.seatSlug === seat.slug) || null,
          });
          setState('ok');
        })
        .catch(() => alive() && setState('error'));
    },
    [id]
  );
  useEffect(() => {
    let on = true;
    load(() => on);
    return () => {
      on = false;
    };
  }, [load]);

  const v = useMemo(() => (d ? view(d) : null), [d]);
  const go = useGo(state === 'ok' && d ? d.seat.slug : null);
  const place = d ? seatTitle(d.seat.title) : '';
  const lvName = d ? t.lv[d.seat.level] : '';
  const unop = d?.seat.status === 'unopposed';
  const old = Boolean(d && OLD_MAP.has(d.seat.slug));
  const ctx = useMemo(() => (d?.facts && !old ? seatContext(d.seat, d.seats, d.facts, lang) : null), [d, old, lang]);
  usePageTitle(
    ctx
      ? seatHead(ctx, (c) => partyShort(c, lang)).title
      : d && v?.w
        ? resultTitle({ lang, place, house: d.seat.level === 'Lok Sabha' ? 'LS' : 'AS', year: d.seat.year, bye: Boolean(d.seat.isByElection), who: v.w.name, f: fem(v.w), party: partyShort(v.w.party, lang), margin: v.margin, unopposed: Boolean(unop) })
        : null
  );

  if (state === 'loading' && !d) {
    return (
      <div className="ip">
        <div className="miss" role="status">
          {t.loading}
        </div>
      </div>
    );
  }
  if (state === 'error') {
    return (
      <PageMessage title={t.err} text={t.errS}>
        <button type="button" className="btn" onClick={() => load(() => true)}>
          {t.retry}
        </button>
      </PageMessage>
    );
  }
  if (state === 'missing' || !d || !v) {
    return (
      <PageMessage title={t.nf} text={t.nfS}>
        <Link className="btn" to="/">
          {t.home}
        </Link>
      </PageMessage>
    );
  }

  const { seat: r, mp, vacant } = d;
  const { real, nota, w, ru, margin, same, later, avg, turnout, close, named, prev, next } = v;
  const st = stateName(r.state, lang);
  const colour = (c: RealCandidate) => partyColour(c.party, c.partyColor);
  const url = pageUrl(seatPath(r.slug));
  const message = `${t.msg(place, `${lvName} ${r.year}${r.isByElection ? ` ${t.by}` : ''}`, w.name, partyShort(w.party, lang), margin, unop, fem(w))} ${t.full} ${url}`;
  const top2 = /Top-2/.test(r.sourceName);
  const laterW = later ? rankCandidates(later).real[0] : null;
  const aff = mp
    ? { n: mp.declaredCases ?? null, serious: Boolean(mp.hasSeriousDeclared), conv: mp.convictionsDeclared || 0, url: mp.affidavitUrl, list: mp.cases || [] }
    : r.affidavit
      ? { n: r.affidavit.declaredCases, serious: r.affidavit.hasSeriousDeclared, conv: r.affidavit.convictionsDeclared, url: r.affidavit.affidavitUrl, list: [] }
      : null;
  const pdf = aff ? safeHttpUrl(aff.url) : null;
  const profile = r.level === 'Assembly' ? (later || old ? null : `/neta/mla-${r.stateSlug}-${r.constituencyNo}`) : mp ? `/neta/${mp.id}` : null;
  const sitting = r.level === 'Assembly' ? !later && !old && !ctx?.change.empty : Boolean(mp);
  // The seat is empty, or its member changed party, since this result. Not on a result that a later one replaced.
  const change = later || old ? null : changeOf({ sits: d.sits }, r.slug, r.year, r.isByElection);
  const nowIn = ctx?.change.moved?.to;
  const ageYear = r.year;
  const yourParty = partyLine(w.party, lang);
  const known = (x: string | null | undefined) => Boolean(x && x !== '—' && !/^n\/?a$/i.test(x));

  const card = (x: RealSeatRecord, kicker: string, main: string, line: React.ReactNode) => {
    const ww = rankCandidates(x).real[0];
    return (
      <Link key={x.slug} className="lk" to={seatPath(x.slug)}>
        <PartySymbol code={ww.party} size={36} />
        <span className="lt">
          <small>{kicker}</small>
          <b>{main}</b>
          <small>{line}</small>
        </span>
      </Link>
    );
  };
  const beside = (x: RealSeatRecord, right: boolean) => {
    const ww = rankCandidates(x).real[0];
    return (
      <Link className={`lk ${right ? 'r' : ''}`} to={seatPath(x.slug)}>
        {!right && <IconArrowLeft size={22} aria-hidden="true" />}
        <span className="lt">
          <small>{t.no(x.level, x.constituencyNo)}</small>
          <b>{seatTitle(x.title)}</b>
          <small>
            {ww.name} · {partyLine(ww.party, lang).main}
          </small>
        </span>
        {right && <IconArrowRight size={22} aria-hidden="true" />}
      </Link>
    );
  };

  return (
    <div className={`ip ${go ? 'go' : ''}`}>
      {/* S1 */}
      <section className="head">
        <div className="wrap">
          <Crumbs
            items={[
              { label: t.india, to: '/' },
              { label: st, to: `/state/${r.stateSlug}?l=${r.level === 'Lok Sabha' ? 'L' : 'A'}` },
              { label: place },
            ]}
          />
          <p className="kick">
            {ctx ? t.noOf(ctx.no, ctx.house) : `${t.no(r.level, r.constituencyNo)} · ${t.yr(r)}`}
          </p>
          <h1>
            {ctx ? ctx.place : place}
            {ctx && <span className="vs"> {t.lv.Assembly === 'Assembly' ? 'Vidhan Sabha' : t.lv.Assembly}</span>}
          </h1>
          <div className="tags">
            <span className={`tag ${r.seatType !== 'GEN' ? 'rs' : ''}`} title={t.tyTip[r.seatType]}>
              {t.ty[r.seatType] || r.seatType}
            </span>
            <span className="tag">
              <IconMapPin size={16} aria-hidden="true" />
              {st}
            </span>
            {!top2 && (
              <span className="tag">
                <IconUsers size={16} aria-hidden="true" />
                {t.nc(real.length)}
              </span>
            )}
            {ctx?.vote && (
              <a className="tag v27" href="#next">
                <IconCalendarEvent size={16} aria-hidden="true" />
                {t.v27}
              </a>
            )}
            {closeFight({ margin, cast: v.cast, ru }) && (
              <span className="tag hot" title={CLOSE_FIGHT[lang].tip}>
                <IconBolt size={16} aria-hidden="true" />
                {CLOSE_FIGHT[lang].tag}
              </span>
            )}
          </div>
          {change && <SeatBanner change={change} />}
        </div>
      </section>

      <div className="wrap">
        {/* S2, S3, S4, S9 */}
        <section className="card res" aria-label={t.won(fem(w))}>
          <div className="win">
            <div className="av" style={{ ['--c' as string]: colour(w) }} aria-hidden="true">
              {initials(w.name)}
              <PartySymbol code={w.party} size={34} />
            </div>
            <div>
              <p className="won">
                <IconCircleCheckFilled size={17} aria-hidden="true" />
                {ctx ? t.wonIn(r) : t.won(fem(w))}
              </p>
              <h2 className="wn">{w.name}</h2>
              <p className="wp">
                {yourParty.main}
                {yourParty.unknown ? ` · ${t.reg}` : ''}
              </p>
            </div>
          </div>
          <div className="by">
            {unop ? (
              <>
                <b className="tx">{t.unop}</b>
                <p className="p100">{t.unopS}</p>
              </>
            ) : margin !== null ? (
              <>
                <p>{t.wonBy}</p>
                <b>
                  {num(margin)} <small>{t.votes(margin)}</small>
                </b>
                {v.cast ? <p className="p100">{t.p100(pct1((margin / v.cast) * 100))}</p> : null}
              </>
            ) : (
              <>
                <p>{t.gotV}</p>
                <b>{w.votesNum !== null ? num(w.votesNum) : '—'}</b>
                <p className="p100">{t.noGap}</p>
              </>
            )}
          </div>
          {ru && margin !== null && w.votesNum && ru.votesNum !== null && (
            <div className="h2h">
              <h3>{t.h2h}</h3>
              {[w, ru].map((c, i) => {
                const len = `${(((c.votesNum || 0) / w.votesNum!) * 100).toFixed(2)}%`;
                return (
                  <div className="r" key={i} style={{ ['--c' as string]: colour(c), ['--g' as string]: colour(w) }}>
                    <span className="nm">
                      <PartySymbol code={c.party} size={24} />
                      <span>{c.name}</span>
                    </span>
                    <span className="v">{num(c.votesNum || 0)}</span>
                    <div className="tr">
                      <i style={{ ['--w' as string]: len, ['--d' as string]: `${i * 150}ms` }} />
                      {i === 1 && margin > 0 && <span className="gap" style={{ ['--l' as string]: len }} />}
                    </div>
                    {i === 1 && margin > 0 && (
                      <span className="gl">
                        <IconArrowAutofitWidth size={16} aria-hidden="true" />
                        {t.gap}: {num(margin)} {t.votes(margin)}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {later && laterW && (
            <div className="later">
              <IconRefreshAlert size={22} aria-hidden="true" />
              <span>
                {t.later(later.year, Boolean(later.isByElection), laterW.name, partyLine(laterW.party, lang).main, fem(laterW))}{' '}
                <Link to={seatPath(later.slug)}>{t.laterL} →</Link>
              </span>
            </div>
          )}
          {old && (
            <div className="later">
              <IconAlertCircle size={22} aria-hidden="true" />
              <span>
                {t.oldMap} <Link to={`/state/${r.stateSlug}`}>{st} →</Link>
              </span>
            </div>
          )}
          {/* the banner in the header says it when we know what happened */}
          {vacant && !change?.empty && (
            <div className="later">
              <IconAlertCircle size={22} aria-hidden="true" />
              <span>{t.vac(w.name)}</span>
            </div>
          )}
          <ShareRow message={message} url={url}>
            <ResultPicture
              file={`chunavplus-${r.slug}.png`}
              text={message}
              alt={`${place}: ${w.name}`}
              facts={{
                lang,
                kicker: `${t.lv[r.level]} · ${t.yr(r)}`,
                seat: place,
                place: st,
                won: lang === 'hi' ? (fem(w) ? 'जीतीं' : 'जीते') : 'won',
                winner: w.name,
                party: yourParty.main,
                colour: colour(w),
                by: unop ? t.picUo(fem(w)) : margin ? t.picBy(margin) : '',
                bars: !unop && ru && w.votesNum !== null && ru.votesNum !== null ? [{ name: w.name, votes: w.votesNum }, { name: ru.name, votes: ru.votesNum }] : [],
                note: closeFight({ margin, cast: v.cast, ru }) ? t.picClose(pct1((margin! / v.cast!) * 100)) : '',
                source: sourceLine(r.sourceName, lang),
              }}
            />
          </ShareRow>
        </section>

        {ctx && <NextVote c={ctx} stateSlug={r.stateSlug} />}

        <div className="grid2">
          {/* S5, S6, S10 */}
          <section className="card" id="full">
            <h2 className="t">{ctx ? `${t.fT}, ${t.yr(r).replace(/ result$| का नतीजा$/, '')}` : t.fT}</h2>
            <p className="sub">{top2 ? t.f2 : t.fS(real.length, nota.length > 0)}</p>
            <ol className="evm">
              {[...real, ...nota].map((c, i) => {
                const isN = i >= real.length;
                const p = partyLine(c.party, lang);
                const win = c === w;
                return (
                  <li
                    key={`${i}-${c.name}`}
                    className={`cr ${win ? 'w' : ''} ${isN ? 'nota' : ''}`}
                    style={{ ['--c' as string]: isN ? '#A8A29E' : colour(c) }}
                  >
                    <span className="no">{isN ? '' : i + 1}</span>
                    {isN ? (
                      <span className="nb" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="5" y="3.5" width="14" height="17" rx="2" />
                          <path d="M9 9l6 6M15 9l-6 6" />
                        </svg>
                      </span>
                    ) : (
                      <PartySymbol code={c.party} size={38} />
                    )}
                    <span className="nm">
                      <b>{isN ? t.nota : c.name}</b>
                      {win && (
                        <span className="wt">
                          <IconCheck size={13} stroke={3} aria-hidden="true" />
                          {t.won(fem(w))}
                        </span>
                      )}
                      <small>
                        {isN ? t.notaS : p.main}
                        {!isN && p.unknown ? ` · ${t.reg}` : ''}
                      </small>
                    </span>
                    <span className="vt">
                      <b>{c.votesNum !== null ? num(c.votesNum) : '—'}</b>
                      {c.share !== null && <small>{pct1(c.share)}%</small>}
                    </span>
                    <span className="br">
                      <i
                        style={{
                          ['--w' as string]: w.votesNum && c.votesNum !== null ? `${((c.votesNum / w.votesNum) * 100).toFixed(2)}%` : '0%',
                          ['--d' as string]: `${Math.min(i, 12) * 70}ms`,
                        }}
                      />
                    </span>
                    <span className="lamp" aria-hidden="true" />
                    <span className="key" aria-hidden="true" />
                  </li>
                );
              })}
            </ol>
            <SourceLine name={sourceLine(r.sourceName, lang)} href="https://www.eci.gov.in" checked={checkedDate(r.checkedAt)}>
              {' · '}
              <Link to="/corrections">{t.fix}</Link>
            </SourceLine>
          </section>


          <div className="side">
            {/* S7 */}
            {!unop && (
              <section className="card">
                {turnout !== null ? (
                  <>
                    <h2 className="t">{t.tT}</h2>
                    <TenPeople share={turnout} />
                    <div className="big">{pct1(turnout)}%</div>
                    <p className="tmsg">{t.tS(num(v.cast!), num(v.voters!))}</p>
                    <div className="cmp">
                      <span>{t.here}</span>
                      <span className="tr">
                        <i style={{ ['--w' as string]: `${turnout.toFixed(1)}%`, ['--c' as string]: 'var(--sa)' }} />
                      </span>
                      <b>{pct1(turnout)}%</b>
                      {avg !== null && (
                        <>
                          <span>{t.avg(st)}</span>
                          <span className="tr">
                            <i style={{ ['--w' as string]: `${avg.toFixed(1)}%` }} />
                          </span>
                          <b>{pct1(avg)}%</b>
                        </>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <h2 className="t">{v.cast ? t.tNo : t.tNone}</h2>
                    <div className="big" style={{ marginTop: 12 }}>
                      {v.cast || v.voters ? num((v.cast || v.voters)!) : '—'}
                    </div>
                    <p className="tmsg" style={{ margin: '10px 0 0' }}>
                      {v.cast ? t.tNoS : t.tNoneS}
                    </p>
                  </>
                )}
              </section>
            )}

            {/* S8 */}
            <section className="card">
              <h2 className="t">{t.wT}</h2>
              <dl className="facts">
                {!old && (r.level === 'Assembly' || !sitting) && (
                  <Fact icon={IconIdBadge2} label={t.mla}>
                    {sitting ? (
                      <span className="okc">
                        {r.level === 'Assembly' ? t.sit : t.sitMp}
                        {nowIn && ` · ${t.nowIn(partyShort(nowIn, lang), nowIn === 'NONE')}`}
                      </span>
                    ) : (
                      <span className="warn">{ctx?.change.empty ? t.gone : r.level === 'Assembly' ? t.notSit : t.notSitMp}</span>
                    )}
                  </Fact>
                )}
                {mp?.age ? (
                  <Fact icon={IconCake} label={t.age}>
                    {t.ageV(mp.age, ageYear)}
                  </Fact>
                ) : null}
                {mp?.noOfTerms ? (
                  <Fact icon={IconBuildingBank} label={t.term}>
                    {timesAsMp(mp.noOfTerms, lang)}
                  </Fact>
                ) : null}
                {known(mp?.qualification) && (
                  <Fact icon={IconSchool} label={t.edu}>
                    {mp!.qualification}
                  </Fact>
                )}
                {known(mp?.profession) && (
                  <Fact icon={IconBriefcase} label={t.work}>
                    {mp!.profession}
                  </Fact>
                )}
                {aff && aff.n !== null && (
                  <Fact icon={IconScale} label={t.cases} note={t.casesS}>
                    {aff.n ? (
                      <>
                        <span className="warn">{t.nCases(aff.n)}</span>
                        {aff.serious && <small>{t.ser}</small>}
                        {aff.conv > 0 && <small>{t.conv(aff.conv)}</small>}
                        {aff.list.length > 0 && (
                          <details className="cs">
                            <summary>
                              <IconChevronRight size={16} aria-hidden="true" />
                              {t.see(aff.list.length)}
                            </summary>
                            <ul className="cases" style={{ fontWeight: 400 }}>
                              {aff.list.map((k, i) => (
                                <CaseRow key={i} k={k} />
                              ))}
                            </ul>
                          </details>
                        )}
                      </>
                    ) : (
                      <span className="okc">{t.none}</span>
                    )}
                  </Fact>
                )}
              </dl>
              {aff?.n ? <p className="fine">{t.fine}</p> : null}
              <div className="docs">
                {profile && (
                  <Link className="doc" to={profile}>
                    <IconUserCircle size={19} aria-hidden="true" />
                    {t.prof}
                  </Link>
                )}
                <Link className="doc" to={`/${r.level === 'Lok Sabha' ? 'sansad' : 'vidhayak'}/${r.stateSlug}`}>
                  <IconUsers size={19} aria-hidden="true" />
                  {t.all(r.level, st)}
                </Link>
                {pdf && (
                  <a className="doc" href={pdf} target="_blank" rel="noopener noreferrer">
                    <IconFileText size={19} aria-hidden="true" />
                    {t.doc}
                  </a>
                )}
              </div>
            </section>
          </div>
        </div>

        {ctx && [...same].reverse().map((x) => <OldResult key={x.slug} r={x} lang={lang} />)}
        {ctx ? (
          <SeatWords c={ctx} stateSlug={r.stateSlug} />
        ) : (
          <Questions
            list={resultQuestions({
              lang,
              place,
              year: r.year,
              bye: r.isByElection,
              unopposed: unop,
              who: w.name,
              f: fem(w),
              party: partyInWords(w.party, lang),
              votes: w.votesNum,
              share: w.share,
              margin,
              ru: !unop && ru && ru.votesNum !== null ? { name: ru.name, f: fem(ru), party: partyInWords(ru.party, lang) } : null,
              cast: v.cast,
              voters: v.voters,
            })}
          />
        )}

        {/* S11 */}
        <section className="more">
          {!ctx && same.length > 0 && (
            <>
              <h2>{t.oth}</h2>
              <div className="cl3">
                {same.map((x) => card(x, t.yr(x), rankCandidates(x).real[0].name, x.marginNum ? t.clV(x.marginNum) : partyLine(x.leaderParty, lang).main))}
              </div>
            </>
          )}
          {(prev || next) && (
            <>
              <h2>{t.nxT}</h2>
              <div className="nx">
                {prev ? beside(prev, false) : <span />}
                {next ? beside(next, true) : null}
              </div>
            </>
          )}
          {named.length > 0 && (
            <>
              <h2>{t.sameT(place.split(/[\s-]/)[0])}</h2>
              <div className="cl3">{named.map((x) => card(x, `${t.lv[x.level]} · ${t.yr(x)}`, seatTitle(x.title), rankCandidates(x).real[0].name))}</div>
            </>
          )}
          {close.length > 0 && (
            <>
              <h2>{t.clT(st)}</h2>
              <div className="cl3">{close.map((x) => card(x, `${t.lv[x.level]} · ${t.yr(x)}`, seatTitle(x.title), t.clV(x.marginNum!)))}</div>
            </>
          )}
        </section>
      </div>
    </div>
  );
};

const Fact: React.FC<{ icon: typeof IconCake; label: string; note?: string; children: React.ReactNode }> = ({ icon: Ic, label, note, children }) => (
  <div>
    <span className="ic" aria-hidden="true">
      <Ic size={21} />
    </span>
    <div className="fx">
      <dt>
        {label} {note && <small>({note})</small>}
      </dt>
      <dd>{children}</dd>
    </div>
  </div>
);

/** Everything on the page that is worked out from the state's results. */
function view({ seat: r, seats }: Loaded) {
  const { real, nota } = rankCandidates(r);
  const w = real[0];
  const ru = real[1];
  const unop = r.status === 'unopposed';
  const margin = unop ? null : r.marginNum ?? (w.votesNum !== null && ru && ru.votesNum !== null ? w.votesNum - ru.votesNum : null);
  const cast = toNum(r.totalVotes);
  const voters = toNum(r.electors);
  const turnout = cast && voters && cast <= voters ? (cast / voters) * 100 : null;

  // State average: all votes ÷ all voters in the same election, by-elections left out.
  const peers = seats.filter((x) => x.level === r.level && x.year === r.year && !x.isByElection).sort((a, b) => a.constituencyNo - b.constituencyNo);
  const full = peers.map((x) => [toNum(x.totalVotes), toNum(x.electors)] as const).filter(([a, b]) => a && b);
  const avg =
    full.length > 3 ? (full.reduce((a, x) => a + x[0]!, 0) / full.reduce((a, x) => a + x[1]!, 0)) * 100 : null;

  const all = resultsOfSeat(seats, r);
  const same = all.filter((x) => x.slug !== r.slug);
  const last = all[all.length - 1];
  const later = last && isLater(last, r) ? last : null;

  // Seats next to this one, by seat number (a by-election page uses the neighbours of the general election).
  const list = r.isByElection
    ? seats.filter((x) => x.level === r.level && !x.isByElection).sort((a, b) => a.constituencyNo - b.constituencyNo)
    : peers;
  const prev = [...list].reverse().find((x) => x.constituencyNo < r.constituencyNo) || null;
  const next = list.find((x) => x.constituencyNo > r.constituencyNo) || null;

  const close = seats
    .filter((x) => x.level === r.level && x.slug !== r.slug && x.marginNum && x.marginNum > 0)
    .sort((a, b) => a.marginNum! - b.marginNum!)
    .slice(0, 3);
  const base = baseOf(r);
  const named = base
    ? [...latestPerSeat(seats, 'Lok Sabha'), ...latestPerSeat(seats, 'Assembly')]
        .filter((x) => baseOf(x) === base && !(x.level === r.level && x.constituencyNo === r.constituencyNo))
        .slice(0, 6)
    : [];
  return { real, nota, w, ru, margin, cast, voters, turnout, avg, same, later, prev, next, close, named };
}
