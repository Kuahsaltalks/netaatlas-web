// MLA list (phase 2, tasks MLA-A1 to MLA-A10): every sitting MLA, who holds each assembly, and how close each win was.
// /vidhayak shows all of India, /vidhayak/bihar is the page of one state.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  IconArmchair,
  IconArrowsExchange,
  IconBolt,
  IconBrandWhatsapp,
  IconChartPie,
  IconHelpCircle,
  IconListNumbers,
  IconMapPin,
  IconRefresh,
  IconUserCircle,
  IconUsers,
  IconWoman,
} from '@tabler/icons-react';
import { Crumbs, MoreLink, PageMessage, SourceLine, useGo, usePageTitle } from '../components/InnerParts';
import { PartySymbol } from '../components/PartyBadge';
import { BandSearch, FullTable, MoreButton, PersonCard, RemoveChip, Select, StateLinks, Tile, findPerson, useChoices, useListView } from '../components/PeopleList';
import { useApp } from '../context/AppContext';
import { MISSING_MLA_SEATS, houseSize } from '../data/assemblies';
import { normalizePartyCode, partyColour, partyShort } from '../data/party';
import { stateName, stateNameOf } from '../data/stateNamesHi';
import { checkedDate, num, pageUrl, pct1, seatTitle, toNum } from '../lib/seats';
import { fitOrNearly } from '../services/search';
import { loadMlas, loadSits, loadStateMlas, type MlasSnapshot, type RealMLA } from '../services/dataLoader';
import { Field } from './SansadPage';
import './inner.css';
import { ChangesBox } from '../components/WhoSits';
import { mlaListTitle, pageTitle } from '../lib/titles';
import { shortDate, type Sits } from '../lib/whosits';
import { partyTrail, seatPath } from '../lib/words27';

type Flag = 'women' | 'half' | 'close' | 'bye';

const T = {
  en: {
    india: 'India',
    crumb: 'MLAs',
    kick: (a: number, n: number) => `${a} Vidhan Sabhas · ${num(n)} MLAs`,
    h1: 'Your MLAs in the Vidhan Sabha',
    kickS: (n: number) => `Vidhan Sabha · ${num(n)} MLAs`,
    h1S: (s: string) => `MLAs of ${s}`,
    tab: (n: number, of: number, s: string) => `${n < of ? '' : 'All '}${num(n)} MLAs of ${s} in one table`,
    heads: ['No.', 'Seat', 'MLA', 'Won by'],
    dir: 'MLA list of every state',
    dirO: 'MLA lists of other states',
    moreT: (s: string) => `More from ${s}`,
    mpL: (s: string) => `MPs from ${s}`,
    resL: (s: string) => `All results of ${s}`,
    ph: 'Find your MLA: name, seat or state',
    who: (p: string, s: string) => (p && s ? `Who are the ${p} MLAs of ${s}` : s ? `Who are the MLAs of ${s}` : p ? `Who are the ${p} MLAs` : 'Who are our MLAs'),
    whoS: 'Tap a box or a bar to see those MLAs.',
    tiles: { women: 'Women', half: 'Won over half the votes', close: 'Close win (under 2%)', bye: 'Won a by-election' } as Record<Flag, string>,
    gRec: (n: number, N: number) => `Gender known for ${num(n)} of ${num(N)}.`,
    noG: (n: number, N: number) => `Not counted yet: gender is recorded for only ${num(n)} of ${num(N)} MLAs here.`,
    byP: 'Seats by party',
    byS: 'Where they are',
    allA: (n: number) => `Across ${n} assemblies`,
    maj: (m: number, s: number) => (
      <>
        Majority: <b>{m}</b> of {s} seats
      </>
    ),
    majK: 'Majority mark',
    own: (p: string) => `${p} has a majority on its own.`,
    noOwn: 'No party has a majority on its own.',
    asWon: 'Without the empty seats. An MLA who changed party is counted in the new one only after the House accepts it; see “What changed since the election”.',
    others: (n: number) => `Others (${n})`,
    seatsOf: (n: number, s: number) => `${num(n)} of ${num(s)} seats`,
    st: 'State',
    allSt: 'All states',
    pt: 'Party',
    allP: 'All parties',
    so: 'Sort',
    sorts: { seat: 'State and seat', name: 'Name A–Z', big: 'Biggest win', close: 'Closest win', share: 'Highest vote share', new: 'Newest result first' } as Record<string, string>,
    cnt: (a: number, b: number) => (
      <>
        <b>{num(b)}</b> MLA{b === 1 ? '' : 's'}
        {a < b ? ` · showing ${a}` : ''}
      </>
    ),
    none: 'No MLA matches. Check the spelling, or remove a filter.',
    share: 'Share this list',
    won: (m: number) => `won by ${num(m)}`,
    uo: 'won unopposed',
    el: (y: string) => `Elected ${y}`,
    bye: (y: string) => `By-election ${y}`,
    votes: 'Votes',
    vs: 'Vote share',
    to: 'Turnout',
    mg: 'Won by',
    mgP: (p: string) => `${p}% of votes`,
    noMg: 'Not in our data yet',
    full: 'Full result',
    prof: 'Full profile',
    missT: (n: number) => `Not in this list yet (${n})`,
    missS: 'Result not in our data yet',
    seatNo: (n: number) => `seat ${n}`,
    now: (p: string) => `Now: ${p}`,
    alone: 'Now: without a party',
    vac: 'Vacant',
    vacT: (n: number) => `Seats empty now (${n})`,
    vacS: (who: string, p: string, why: 'died' | 'resigned' | 'disqualified', on: string) => `Last MLA: ${who} (${p}), ${why} on ${on}`,
    src: (a: number, b: number) => `Election Commission of India: Vidhan Sabha results ${a === b ? a : `${a}–${b}`}, and by-elections`,
    lbl: { '': 'All MLAs', women: 'Women MLAs', half: 'MLAs who won over half the votes', close: 'MLAs who won by under 2% of votes', bye: 'MLAs who won a by-election' } as Record<string, string>,
    loading: 'Loading the MLAs…',
    err: 'The list could not be loaded',
    errS: 'Please check your internet and try again.',
    retry: 'Try again',
  },
  hi: {
    india: 'भारत',
    crumb: 'विधायक',
    kick: (a: number, n: number) => `${a} विधानसभाएँ · ${num(n)} विधायक`,
    h1: 'विधानसभा में आपके विधायक',
    kickS: (n: number) => `विधानसभा · ${num(n)} विधायक`,
    h1S: (s: string) => `${s} के विधायक`,
    tab: (n: number, of: number, s: string) => `${s} के ${n < of ? '' : 'सभी '}${num(n)} विधायक, एक ही टेबल में`,
    heads: ['नंबर', 'सीट', 'विधायक', 'जीत का अंतर'],
    dir: 'हर राज्य के विधायकों की लिस्ट',
    dirO: 'दूसरे राज्यों के विधायकों की लिस्ट',
    moreT: (s: string) => `${s} से और`,
    mpL: (s: string) => `${s} के सांसद`,
    resL: (s: string) => `${s} के सभी नतीजे`,
    ph: 'अपना विधायक खोजें: नाम, सीट या राज्य',
    who: (p: string, s: string) => (p && s ? `${s} में ${p} के विधायक कौन हैं` : s ? `${s} के विधायक कौन हैं` : p ? `${p} के विधायक कौन हैं` : 'हमारे विधायक कौन हैं'),
    whoS: 'किसी डिब्बे या पट्टी पर टैप करें, वे विधायक दिखेंगे।',
    tiles: { women: 'महिलाएँ', half: 'आधे से ज़्यादा वोट पाकर जीते', close: 'करीबी जीत (2% से कम)', bye: 'उपचुनाव में जीते' } as Record<Flag, string>,
    gRec: (n: number, N: number) => `${num(N)} में से ${num(n)} का लिंग पता है।`,
    noG: (n: number, N: number) => `अभी गिनती नहीं: यहाँ ${num(N)} में से सिर्फ़ ${num(n)} विधायकों का लिंग दर्ज है।`,
    byP: 'पार्टी के हिसाब से सीटें',
    byS: 'ये कहाँ हैं',
    allA: (n: number) => `${n} विधानसभाओं में`,
    maj: (m: number, s: number) => (
      <>
        बहुमत: {s} में से <b>{m}</b> सीटें
      </>
    ),
    majK: 'बहुमत की रेखा',
    own: (p: string) => `${p} के पास अकेले बहुमत है।`,
    noOwn: 'किसी एक पार्टी के पास अकेले बहुमत नहीं है।',
    asWon: 'खाली सीटें छोड़कर। पार्टी बदलने वाले विधायक नई पार्टी में तभी गिने जाते हैं, जब सदन इसे मान ले; देखें “चुनाव के बाद क्या बदला”।',
    others: (n: number) => `अन्य (${n})`,
    seatsOf: (n: number, s: number) => `${num(s)} में से ${num(n)} सीटें`,
    st: 'राज्य',
    allSt: 'सभी राज्य',
    pt: 'पार्टी',
    allP: 'सभी पार्टियाँ',
    so: 'क्रम',
    sorts: { seat: 'राज्य और सीट', name: 'नाम के क्रम से', big: 'सबसे बड़ी जीत', close: 'सबसे करीबी जीत', share: 'सबसे ज़्यादा वोट हिस्सा', new: 'नया नतीजा पहले' } as Record<string, string>,
    cnt: (a: number, b: number) => (
      <>
        <b>{num(b)}</b> विधायक{a < b ? ` · ${a} दिखा रहे` : ''}
      </>
    ),
    none: 'कोई विधायक नहीं मिला। स्पेलिंग जाँचें या कोई फ़िल्टर हटाएँ।',
    share: 'यह सूची भेजें',
    won: (m: number) => `${num(m)} वोट से जीत`,
    uo: 'निर्विरोध जीत',
    el: (y: string) => `${y} में चुने गए`,
    bye: (y: string) => `उपचुनाव ${y}`,
    votes: 'वोट',
    vs: 'वोट हिस्सा',
    to: 'मतदान',
    mg: 'जीत का अंतर',
    mgP: (p: string) => `${p}% वोट`,
    noMg: 'अभी हमारे डेटा में नहीं',
    full: 'पूरा नतीजा',
    prof: 'पूरी प्रोफ़ाइल',
    missT: (n: number) => `अभी इस सूची में नहीं (${n})`,
    missS: 'नतीजा अभी हमारे डेटा में नहीं',
    seatNo: (n: number) => `सीट ${n}`,
    vac: 'खाली',
    vacT: (n: number) => `अभी खाली सीटें (${n})`,
    vacS: (who: string, p: string, why: 'died' | 'resigned' | 'disqualified', on: string) => `पिछले विधायक: ${who} (${p}), ${on} को ${{ died: 'निधन', resigned: 'इस्तीफ़ा', disqualified: 'सदस्यता रद्द' }[why]}`,
    now: (p: string) => `अब: ${p}`,
    alone: 'अब: बिना पार्टी',
    src: (a: number, b: number) => `भारत निर्वाचन आयोग: विधानसभा नतीजे ${a === b ? a : `${a}–${b}`} और उपचुनाव`,
    lbl: { '': 'सभी विधायक', women: 'महिला विधायक', half: 'आधे से ज़्यादा वोट पाकर जीते विधायक', close: '2% से कम वोट से जीते विधायक', bye: 'उपचुनाव में जीते विधायक' } as Record<string, string>,
    loading: 'विधायकों की सूची लोड हो रही है…',
    err: 'सूची लोड नहीं हो सकी',
    errS: 'अपना इंटरनेट देखें और दोबारा कोशिश करें।',
    retry: 'दोबारा कोशिश करें',
  },
};

type Row = RealMLA & {
  /** The party the House counts the MLA under today, the same as on the state page (moved.counted). */
  held: string;
  mg: number | null;
  uo: boolean;
  v: number | null;
  share: number | null;
  /** winning margin as % of all votes in the seat */
  cp: number | null;
  sex: 'M' | 'F' | '';
  seatN: string;
  res: string;
  stateEn?: string;
};
const FLAGS: Record<Flag, { test: (m: Row) => boolean; colour: string; icon: typeof IconBolt }> = {
  women: { test: (m) => m.sex === 'F', colour: '#BE185D', icon: IconWoman },
  half: { test: (m) => (m.share || 0) > 50, colour: '#0891B2', icon: IconChartPie },
  close: { test: (m) => m.cp !== null && m.cp < 2, colour: '#B45309', icon: IconBolt },
  bye: { test: (m) => Boolean(m.isByElection), colour: '#4338CA', icon: IconRefresh },
};
const bySeat = (a: Row, b: Row) => a.state.localeCompare(b.state) || a.constituencyNo - b.constituencyNo;
const SORTS: Record<string, (a: Row, b: Row) => number> = {
  seat: bySeat,
  name: (a, b) => a.name.localeCompare(b.name),
  big: (a, b) => (b.mg ?? -1) - (a.mg ?? -1),
  close: (a, b) => Number(a.uo) - Number(b.uo) || (a.mg ?? 1e9) - (b.mg ?? 1e9),
  share: (a, b) => (b.share ?? -1) - (a.share ?? -1),
  new: (a, b) => Number(b.year) - Number(a.year) || Number(b.isByElection) - Number(a.isByElection) || bySeat(a, b),
};
const count = (xs: Row[], key: (m: Row) => string): [string, number][] => {
  const m = new Map<string, number>();
  xs.forEach((x) => m.set(key(x), (m.get(key(x)) || 0) + 1));
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
};

export const VidhayakPage: React.FC = () => {
  const { lang } = useApp();
  const t = T[lang];
  const { state: inPath = '' } = useParams();
  const [data, setData] = useState<MlasSnapshot | null>(null);
  const [all, setAll] = useState(false); // false: only the state in the address is here so far
  const [failed, setFailed] = useState(false);
  const [sits, setSits] = useState<Sits | null>(null);
  useEffect(() => void loadSits().then(setSits, () => undefined), []);
  const load = useCallback(() => {
    setFailed(false);
    loadMlas()
      .then((d) => {
        setData(d);
        setAll(true);
      })
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);
  // A state page starts with its own small file; the other states (for the menus) follow with the full list.
  const first = useRef(inPath).current;
  useEffect(() => {
    if (first) loadStateMlas(first).then((d) => setData((old) => old || d), () => undefined);
  }, [first]);

  const rows = useMemo<Row[]>(
    () =>
      (data?.mlas || []).map((m) => {
        const mg = toNum(m.margin);
        const v = toNum(m.votes);
        const share = toNum(m.voteShare);
        return {
          ...m,
          // This list keeps the party they won for (P4-1); the party of today is a chip on the card
          party: m.wonFor || m.party,
          // ...but the totals, the majority line and the party filter count them where the House does, like the state page
          held: normalizePartyCode(m.change?.moved ? m.change.moved.counted : m.wonFor || m.party),
          mg,
          v,
          share,
          uo: /unopposed|निर्विरोध/i.test(m.margin),
          cp: mg !== null && v && share ? (mg / ((v / share) * 100)) * 100 : null,
          sex: /^(F|Female|महिला)$/.test(m.gender) ? 'F' : /^(M|Male|पुरुष)$/.test(m.gender) ? 'M' : '',
          seatN: m.seat.replace(/\s*\((SC|ST|BL|एससी|एसटी|बीएल)\)$/, ''),
          res: (m.seat.match(/\((SC|ST|BL|एससी|एसटी|बीएल)\)$/) || [])[1] || '',
        };
      }),
    [data]
  );
  // Two seats with the same name in one state (Tiruppattur, Tamil Nadu): the seat number is shown too.
  const twice = useMemo(() => new Set(count(rows, (m) => `${m.stateSlug}|${m.seatN}`).filter(([, n]) => n > 1).map(([k]) => k)), [rows]);
  const houses = useMemo(() => new Set(rows.map((m) => m.stateSlug)), [rows]);

  const view = useListView({
    state: (v) => houses.has(v),
    party: (v) => rows.some((m) => m.held === v),
    f: (v) => Object.hasOwn(FLAGS, v),
    sort: (v) => v !== 'seat' && Object.hasOwn(SORTS, v),
    q: (v) => v.length <= 80,
  }, rows.length > 0, '/vidhayak');
  const state = view.get('state');
  const party = view.get('party');
  const flag = view.get('f') as Flag | '';
  const sort = view.get('sort') || 'seat';
  const q = view.get('q');
  const heldRows = useMemo(() => rows.map((m) => ({ ...m, party: m.held })), [rows]);
  const { states, parties } = useChoices(heldRows, state, party);
  const base = useMemo(() => rows.filter((m) => (!state || m.stateSlug === state) && (!party || m.held === party)), [rows, state, party]);
  const list = useMemo(() => {
    let xs = base;
    if (flag) xs = xs.filter(FLAGS[flag].test);
    if (q) xs = fitOrNearly(xs, q, (m) => findPerson(q, m), (m) => [m.name, m.seat]);
    return [...xs].sort(SORTS[sort]);
  }, [base, flag, q, sort]);
  const go = useGo(rows.length ? `${state}|${party}` : null);
  const stName = stateNameOf(state || inPath, lang);
  const own = useMemo(() => rows.filter((m) => m.stateSlug === state).sort(bySeat), [rows, state]);
  const vacant = useMemo(() => (data?.vacant || []).filter((m) => !state || m.stateSlug === state).sort((a, b) => a.state.localeCompare(b.state) || a.constituencyNo - b.constituencyNo), [data, state]);
  const size = state ? houseSize(state, own.length + vacant.length) : 0;
  const year = data?.generatedAt.match(/\d{4}/)?.[0] || '';
  usePageTitle(state ? mlaListTitle({ lang, st: stName, year, n: own.length, of: size }) : all ? pageTitle('vidhayak', lang, { mlas: rows.length }) : null);

  if (all && inPath && !state) return <Navigate to="/vidhayak" replace />;
  if (failed && !state) {
    return (
      <PageMessage title={t.err} text={t.errS}>
        <button type="button" className="btn" onClick={load}>
          {t.retry}
        </button>
      </PageMessage>
    );
  }

  if (!data || (!state && !all)) {
    return (
      <div className="ip">
        <section className="head lst">
          <div className="wrap">
            <Crumbs items={[{ label: t.india, to: '/' }, { label: t.crumb, ...(stName && { to: '/vidhayak' }) }, ...(stName ? [{ label: stName }] : [])]} />
            <p className="kick">{t.loading}</p>
            <h1>{stName ? t.h1S(stName) : t.h1}</h1>
          </div>
        </section>
      </div>
    );
  }

  const pName = party ? partyShort(party, lang) : '';
  const part = list.slice(0, view.shown);
  const years = (state ? own : rows).map((m) => Number(m.year));
  const known = base.filter((m) => m.sex).length;

  // Bars: one state = its whole assembly with the majority mark; one party (no state) = its MLAs by state; else the biggest parties.
  const where = Boolean(party && !state);
  const barRows = count(state ? rows.filter((m) => m.stateSlug === state) : base, (m) => (where ? m.stateSlug : m.held));
  let top = barRows.slice(0, 6);
  if (state && party && !top.some(([k]) => k === party)) {
    const own = barRows.find(([k]) => k === party);
    if (own) top = [...top.slice(0, 5), own];
  }
  const rest = barRows.filter(([k]) => !top.some((x) => x[0] === k));
  const restN = rest.reduce((a, [, n]) => a + n, 0);
  const maj = size ? Math.floor(size / 2) + 1 : 0;
  const scale = size || Math.max(1, ...barRows.map(([, n]) => n));
  const nameOfState = (slug: string) => rows.find((m) => m.stateSlug === slug)?.state || slug;

  const listUrl = pageUrl(view.address);
  const label = `${stName ? `${stName} · ` : ''}${t.lbl[flag]}${pName ? ` (${pName})` : ''}${q ? ` · “${q}”` : ''}`;
  const missing = MISSING_MLA_SEATS.filter((x) => (!state || x.stateSlug === state) && !rows.some((m) => m.stateSlug === x.stateSlug && m.constituencyNo === x.no));
  const seatOf = (m: Row) => `${m.seatN}${m.res ? ` (${m.res})` : ''}`;
  const others = count(rows, (m) => m.stateSlug)
    .filter(([s]) => s !== state)
    .map(([s, n]): [string, string, number] => [s, stateNameOf(s, lang), n])
    .sort((a, b) => a[1].localeCompare(b[1], lang));

  return (
    <div className={`ip ${go ? 'go' : ''}`}>
      {/* A1 */}
      <section className="head lst">
        <div className="wrap">
          <Crumbs items={[{ label: t.india, to: '/' }, { label: t.crumb, ...(state && { to: '/vidhayak' }) }, ...(state ? [{ label: stName }] : [])]} />
          <p className="kick">{state ? t.kickS(own.length) : t.kick(houses.size, rows.length)}</p>
          <h1>{state ? t.h1S(stName) : t.h1}</h1>
          <BandSearch value={q} label={t.ph} onChange={(v) => view.set({ q: v })} />
        </div>
      </section>
      <div className="wrap">
        {/* A2, A3 */}
        <section className="card who">
          <h2 className="t">{t.who(pName, stName)}</h2>
          <p className="sub">{t.whoS}</p>
          <div className="wgrid">
            <div className="tiles">
              {(Object.keys(FLAGS) as Flag[]).map((k) => {
                // Gender is missing for whole states: below half recorded a count would mislead, so the box says so instead.
                const few = k === 'women' && base.length > 0 && known < base.length / 2;
                return (
                  <Tile
                    key={k}
                    icon={FLAGS[k].icon}
                    label={t.tiles[k]}
                    colour={FLAGS[k].colour}
                    n={base.filter(FLAGS[k].test).length}
                    of={k === 'women' ? known : base.length}
                    on={flag === k}
                    onClick={() => view.set({ f: flag === k ? '' : k })}
                    noCount={few ? t.noG(known, base.length) : undefined}
                    note={k === 'women' && known < base.length ? t.gRec(known, base.length) : undefined}
                  />
                );
              })}
            </div>
            <div className="pty">
              <span className="lab">
                {where ? <IconMapPin size={19} aria-hidden="true" /> : <IconArmchair size={19} aria-hidden="true" />}
                {where ? t.byS : t.byP}
              </span>
              {state ? (
                <>
                  <p>{t.maj(maj, size)}</p>
                  <p>{barRows[0] && barRows[0][1] >= maj ? t.own(partyShort(barRows[0][0], lang)) : t.noOwn}</p>
                </>
              ) : (
                <p>{where ? t.seatsOf(base.length, rows.length) : t.allA(houses.size)}</p>
              )}
              <ul className={`hb ${size ? 'mk' : ''}`} style={size ? { ['--m' as string]: `${((maj / size) * 100).toFixed(2)}%` } : undefined}>
                {top.map(([k, n], i) => {
                  const name = where ? nameOfState(k) : partyShort(k, lang);
                  return (
                    <li key={k}>
                      <button
                        type="button"
                        aria-pressed={where ? state === k : party === k}
                        aria-label={`${name}: ${n}`}
                        style={{ ['--c' as string]: where ? '#C8501F' : partyColour(k) }}
                        onClick={() => view.set(where ? { state: k } : { party: party === k ? '' : k })}
                      >
                        <span className="pn">
                          {!where && <PartySymbol code={k} size={24} />}
                          <span>{name}</span>
                        </span>
                        <span className="n">{num(n)}</span>
                        <span className="tr" aria-hidden="true">
                          <i style={{ ['--w' as string]: `${Math.max(1, (n / scale) * 100).toFixed(2)}%`, ['--d' as string]: `${i * 70}ms` }} />
                        </span>
                      </button>
                    </li>
                  );
                })}
                {restN > 0 && (
                  <li>
                    <div className="ot" style={{ ['--c' as string]: '#A8A29E' }}>
                      <span className="pn">
                        <span>{t.others(rest.length)}</span>
                      </span>
                      <span className="n">{num(restN)}</span>
                      <span className="tr" aria-hidden="true">
                        <i style={{ ['--w' as string]: `${Math.min(100, Math.max(1, (restN / scale) * 100)).toFixed(2)}%` }} />
                      </span>
                    </div>
                  </li>
                )}
              </ul>
              {size > 0 && (
                <p className="mkk fn">
                  <i aria-hidden="true" />
                  {t.majK} ({maj})
                </p>
              )}
              <p className="fn">{t.asWon}</p>
            </div>
          </div>
        </section>

        {/* P4-1 */}
        {sits && <ChangesBox key={state} sits={sits} h="AS" st={state} />}

        {/* A4, A5 */}
        <div className="flt">
          <Select id="mla-st" label={t.st} value={state} options={[['', t.allSt], ...states]} onChange={(v) => view.set({ state: v })} disabled={!all} />
          <Select id="mla-pt" label={t.pt} value={party} options={[['', t.allP], ...parties]} onChange={(v) => view.set({ party: v })} />
          <Select id="mla-so" label={t.so} value={sort} options={Object.entries(t.sorts)} onChange={(v) => view.set({ sort: v === 'seat' ? '' : v })} />
        </div>
        <div className="bar2">
          <p className="cnt" aria-live="polite">
            {t.cnt(part.length, list.length)}
          </p>
          <div className="chipsr">
            {flag && <RemoveChip label={t.tiles[flag]} onClick={() => view.set({ f: '' })} />}
            {q && <RemoveChip label={`“${q}”`} onClick={() => view.set({ q: '' })} />}
          </div>
          <a className="btn wa" href={`https://wa.me/?text=${encodeURIComponent(`${label}: ${num(list.length)} — ${listUrl}`)}`} target="_blank" rel="noopener noreferrer">
            <IconBrandWhatsapp size={20} aria-hidden="true" />
            {t.share}
          </a>
        </div>

        {/* A6 */}
        <ul className="plist">
          {part.map((m) => {
            const hot = FLAGS.close.test(m);
            return (
              <PersonCard
                key={m.id}
                name={m.name}
                party={m.party}
                line={`${seatOf(m)}${twice.has(`${m.stateSlug}|${m.seatN}`) ? ` · ${t.seatNo(m.constituencyNo)}` : ''} · ${m.state}`}
                tags={
                  <>
                    {(m.uo || m.mg !== null) && (
                      <span className={`f ${hot ? 'warnb' : ''}`}>
                        {hot && <IconBolt size={14} aria-hidden="true" />}
                        {m.uo ? t.uo : t.won(m.mg!)}
                      </span>
                    )}
                    <span className="f">{m.isByElection ? t.bye(m.year) : t.el(m.year)}</span>
                    {m.change?.moved && (
                      <span className="f mvd">
                        <IconArrowsExchange size={14} aria-hidden="true" />
                        {m.change.moved.to === 'NONE' ? t.alone : t.now(partyShort(m.change.moved.to, lang))}
                      </span>
                    )}
                  </>
                }
              >
                {() => (
                  <>
                    <dl>
                      <Field label={t.votes} value={m.v !== null ? num(m.v) : ''} />
                      <Field label={t.vs} value={m.share !== null ? `${pct1(m.share)}%` : ''} />
                      {!m.uo && (
                        <Field
                          label={t.mg}
                          value={
                            m.mg !== null ? (
                              <>
                                {num(m.mg)} {m.cp !== null && <small>({t.mgP(m.cp < 1 ? m.cp.toFixed(2) : pct1(m.cp))})</small>}
                              </>
                            ) : (
                              <small>{t.noMg}</small>
                            )
                          }
                        />
                      )}
                      <Field label={t.to} value={toNum(m.turnout) !== null ? `${pct1(toNum(m.turnout)!)}%` : ''} />
                    </dl>
                    <div className="docs">
                      {m.seatSlug && (
                        <Link className="doc" to={seatPath(m.seatSlug)}>
                          <IconListNumbers size={19} aria-hidden="true" />
                          {t.full} →
                        </Link>
                      )}
                      <Link className="doc" to={`/neta/${m.id}`}>
                        <IconUserCircle size={19} aria-hidden="true" />
                        {t.prof}
                      </Link>
                    </div>
                  </>
                )}
              </PersonCard>
            );
          })}
          {!part.length && <li className="none">{t.none}</li>}
        </ul>
        <MoreButton left={list.length - part.length} onClick={view.showMore} />

        {/* A7 */}
        {missing.length > 0 && (
          <section className="sec">
            <h2>{t.missT(missing.length)}</h2>
            <ul className="vac">
              {missing.map((x) => (
                <li key={`${x.stateSlug}-${x.no}`}>
                  <div>
                    <IconHelpCircle size={26} aria-hidden="true" />
                    <span>
                      <b>
                        {lang === 'hi' ? x.seatHi : x.seat} ({t.seatNo(x.no)}) · {stateName(x.state, lang)}
                      </b>
                      <small>{t.missS}</small>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {vacant.length > 0 && (
          <section className="sec">
            <h2>{t.vacT(vacant.length)}</h2>
            <ul className="vac">
              {vacant.map((m) => (
                <li key={m.id}>
                  <Link to={m.seatSlug ? seatPath(m.seatSlug) : `/state/${m.stateSlug}`}>
                    <IconArmchair size={26} aria-hidden="true" />
                    <span>
                      <b>
                        {seatTitle(m.seat)} ({t.seatNo(m.constituencyNo)})
                        {!state && ` · ${m.state}`}
                      </b>
                      <small>{t.vacS(m.name, partyShort(m.party, lang), m.change!.empty!.why, shortDate(m.change!.empty!.on, lang))}</small>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* One page per state: everybody in one table, the other lists, and what else there is about the state */}
        <section className="sec gde">
          {state && (
            <FullTable
              title={t.tab(own.length, size, stName)}
              heads={t.heads}
              lines={[
                ...own.map((m) => ({ no: m.constituencyNo, seat: seatOf(m), seatTo: m.seatSlug ? seatPath(m.seatSlug) : undefined, name: m.name, to: `/neta/${m.id}`, party: partyTrail(partyShort(m.party, lang), m.change?.moved, lang, (c) => partyShort(c, lang)), won: m.uo ? t.uo : m.mg !== null ? num(m.mg) : '—' })),
                ...vacant.map((m) => ({ no: m.constituencyNo, seat: m.seat, seatTo: m.seatSlug ? seatPath(m.seatSlug) : undefined, name: t.vac, won: '—' })),
                ...missing.map((x) => ({ no: x.no, seat: lang === 'hi' ? x.seatHi : x.seat, name: t.missS, won: '—' })),
              ].sort((a, b) => a.no - b.no)}
            />
          )}
          {all && <StateLinks title={state ? t.dirO : t.dir} page="/vidhayak" states={others} />}
        </section>
        {state && (
          <section className="sec">
            <h2>{t.moreT(stName)}</h2>
            <div className="cl4" style={{ marginTop: 14 }}>
              <MoreLink to={`/sansad/${state}`} icon={IconUsers} label={t.mpL(stName)} />
              <MoreLink to={`/state/${state}`} icon={IconListNumbers} label={t.resL(stName)} />
            </div>
          </section>
        )}

        {/* A8 */}
                  <div style={{ marginTop: 28 }}>
            <SourceLine name={t.src(Math.min(...years), Math.max(...years))} href="https://results.eci.gov.in/" checked={checkedDate(data.generatedAt)} />
          </div>
      </div>
    </div>
  );
};
