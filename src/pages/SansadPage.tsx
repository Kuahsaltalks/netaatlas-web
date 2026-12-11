// MP list (phase 2, tasks M1-M9): all sitting Lok Sabha MPs, who they are, and every one of them findable.
// /sansad shows all of India, /sansad/bihar is the page of one state.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import {
  IconArmchair,
  IconBrandWhatsapp,
  IconCalendarUser,
  IconChevronDown,
  IconFileText,
  IconListNumbers,
  IconScale,
  IconSchool,
  IconSparkles,
  IconUserCircle,
  IconUsers,
  IconWoman,
} from '@tabler/icons-react';
import { CaseRow, Crumbs, MoreLink, PageMessage, SourceLine, useGo, usePageTitle } from '../components/InnerParts';
import { BandSearch, FullTable, MoreButton, PersonCard, RemoveChip, Select, StateLinks, Tile, findPerson, useChoices, useListView } from '../components/PeopleList';
import { useApp } from '../context/AppContext';
import { NO_ASSEMBLY } from '../data/assemblies';
import { partyShort } from '../data/party';
import { stateNameOf } from '../data/stateNamesHi';
import { checkedDate, num, ordinal, pageUrl, pct1, toNum } from '../lib/seats';
import { loadSansad, loadSits, safeHttpUrl, type RealMP, type SansadSnapshot } from '../services/dataLoader';
import { ChangesBox } from '../components/WhoSits';
import type { Sits } from '../lib/whosits';
import './inner.css';

type Flag = 'women' | 'first' | 'cases' | 'grad';
const ORD_HI = ['', 'पहली', 'दूसरी', 'तीसरी', 'चौथी', 'पाँचवीं', 'छठी', 'सातवीं', 'आठवीं', 'नौवीं', 'दसवीं'];

const T = {
  en: {
    india: 'India',
    crumb: 'Lok Sabha MPs',
    kick: (n: number, v: number) => `18th Lok Sabha · ${n} MPs · ${v} seat${v === 1 ? '' : 's'} vacant`,
    h1: 'Your MPs in the Lok Sabha',
    kickS: (n: number, v: number) => `18th Lok Sabha · ${n} MP${n === 1 ? '' : 's'}${v ? ` · ${v} seat${v === 1 ? '' : 's'} vacant` : ''}`,
    h1S: (s: string) => `MPs from ${s}`,
    // the same words as in scripts/make-pages.mjs; only = the one MP of a state with one seat
    titleS: (s: string, y: string, n: number, v: number, only: string) =>
      `${only ? `${s} MP ${y}: ${only}` : `${s} MP list ${y}: ${v ? `${n} Lok Sabha MP${n === 1 ? '' : 's'}, ${v} seat${v === 1 ? '' : 's'} vacant` : `${n === 2 ? 'both' : `all ${n}`} Lok Sabha MPs, party and winning margin`}`} | Chunav Plus`,
    tab: (n: number, s: string) => `${n === 2 ? 'Both' : `All ${n}`} seats of ${s} in one table`,
    heads: ['No.', 'Seat', 'MP', 'Won by'],
    vacant: 'Vacant',
    dir: 'MP list of every state',
    dirO: 'MP lists of other states',
    moreT: (s: string) => `More from ${s}`,
    mlaL: (s: string) => `MLAs of ${s}`,
    resL: (s: string) => `All results of ${s}`,
    ph: 'Find your MP: name, seat or state',
    who: (p: string, s: string) => (p && s ? `Who are the ${p} MPs from ${s}` : s ? `Who are the MPs from ${s}` : p ? `Who are the ${p} MPs` : 'Who are our MPs'),
    whoS: 'Tap a box or a bar to see those MPs.',
    tiles: { women: 'Women', first: 'First time in Lok Sabha', cases: 'Declared a court case', grad: 'Graduate or more' } as Record<Flag, string>,
    age: 'Age',
    ageS: (a: string, y: number, o: number) => `Average ${a} · youngest ${y} · oldest ${o}`,
    st: 'State',
    allSt: 'All states',
    pt: 'Party',
    allP: 'All parties',
    so: 'Sort',
    sorts: { seat: 'State and seat', name: 'Name A–Z', big: 'Biggest win', close: 'Closest win', young: 'Youngest first', old: 'Oldest first', terms: 'Most terms' } as Record<string, string>,
    cnt: (a: number, b: number) => (
      <>
        <b>{num(b)}</b> MP{b === 1 ? '' : 's'}
        {a < b ? ` · showing ${a}` : ''}
      </>
    ),
    none: 'No MP matches. Check the spelling, or remove a filter.',
    share: 'Share this list',
    ageV: (a: number) => `Age ${a}`,
    term: (n: number) => `${ordinal(n)} term`,
    noC: 'No cases declared',
    unk: 'Court cases not in our data yet',
    known: (n: number, N: number) => `Known for ${n} of ${N}.`,
    nC: (n: number) => `${n} case${n > 1 ? 's' : ''} declared`,
    won: (m: number) => `won by ${num(m)}`,
    uo: 'won unopposed',
    edu: 'Education',
    work: 'Work',
    vs: 'Vote share',
    to: 'Turnout',
    casesT: 'Court cases',
    casesS: 'as declared by the MP',
    fine: 'A pending case is not a conviction.',
    moreC: (n: number) => `See the other ${n} case${n > 1 ? 's' : ''}`,
    full: 'Full result',
    prof: 'Full profile',
    doc: 'Source document (PDF)',
    vacT: 'Vacant seats',
    vacS: (p: string, n: string) => `Last MP: ${n} (${p})`,
    src: 'Parliament of India (sansad.in) · Election Commission of India (Form-20) · court cases as declared in sworn affidavits (ADR summary)',
    lbl: { '': 'All Lok Sabha MPs', women: 'Women MPs', first: 'First-time MPs', cases: 'MPs who declared a court case', grad: 'MPs who are graduates or more' } as Record<string, string>,
    from: (s: string) => ` from ${s}`,
    title: (n: number) => `All ${n} Lok Sabha MPs: seat, party, age and declared cases | Chunav Plus`,
    loading: 'Loading the MPs…',
    err: 'The list could not be loaded',
    errS: 'Please check your internet and try again.',
    retry: 'Try again',
  },
  hi: {
    india: 'भारत',
    crumb: 'लोकसभा सांसद',
    kick: (n: number, v: number) => `18वीं लोकसभा · ${n} सांसद · ${v} ${v === 1 ? 'सीट' : 'सीटें'} खाली`,
    h1: 'लोकसभा में आपके सांसद',
    kickS: (n: number, v: number) => `18वीं लोकसभा · ${n} सांसद${v ? ` · ${v} ${v === 1 ? 'सीट' : 'सीटें'} खाली` : ''}`,
    h1S: (s: string) => `${s} के सांसद`,
    titleS: (s: string, y: string, n: number, v: number, only: string) =>
      `${only ? `${s} के सांसद ${y}: ${only}` : `${s} सांसद लिस्ट ${y}: ${v ? `लोकसभा में ${n} सांसद, ${v} ${v === 1 ? 'सीट' : 'सीटें'} खाली` : `लोकसभा के ${n === 2 ? 'दोनों' : `सभी ${n}`} सांसद, पार्टी और जीत का अंतर`}`} | Chunav Plus`,
    tab: (n: number, s: string) => `${s} की ${n === 2 ? 'दोनों' : `सभी ${n}`} सीटें, एक ही टेबल में`,
    heads: ['नंबर', 'सीट', 'सांसद', 'जीत का अंतर'],
    vacant: 'खाली',
    dir: 'हर राज्य के सांसदों की लिस्ट',
    dirO: 'दूसरे राज्यों के सांसदों की लिस्ट',
    moreT: (s: string) => `${s} से और`,
    mlaL: (s: string) => `${s} के विधायक`,
    resL: (s: string) => `${s} के सभी नतीजे`,
    ph: 'अपना सांसद खोजें: नाम, सीट या राज्य',
    who: (p: string, s: string) => (p && s ? `${s} में ${p} के सांसद कौन हैं` : s ? `${s} के सांसद कौन हैं` : p ? `${p} के सांसद कौन हैं` : 'हमारे सांसद कौन हैं'),
    whoS: 'किसी डिब्बे या पट्टी पर टैप करें, वे सांसद दिखेंगे।',
    tiles: { women: 'महिलाएँ', first: 'पहली बार लोकसभा में', cases: 'कोर्ट केस बताया', grad: 'स्नातक या ज़्यादा पढ़े' } as Record<Flag, string>,
    age: 'उम्र',
    ageS: (a: string, y: number, o: number) => `औसत ${a} · सबसे कम ${y} · सबसे ज़्यादा ${o}`,
    st: 'राज्य',
    allSt: 'सभी राज्य',
    pt: 'पार्टी',
    allP: 'सभी पार्टियाँ',
    so: 'क्रम',
    sorts: { seat: 'राज्य और सीट', name: 'नाम के क्रम से', big: 'सबसे बड़ी जीत', close: 'सबसे करीबी जीत', young: 'सबसे कम उम्र पहले', old: 'सबसे ज़्यादा उम्र पहले', terms: 'सबसे ज़्यादा बार जीते' } as Record<string, string>,
    cnt: (a: number, b: number) => (
      <>
        <b>{num(b)}</b> सांसद{a < b ? ` · ${a} दिखा रहे` : ''}
      </>
    ),
    none: 'कोई सांसद नहीं मिला। स्पेलिंग जाँचें या कोई फ़िल्टर हटाएँ।',
    share: 'यह सूची भेजें',
    ageV: (a: number) => `उम्र ${a}`,
    term: (n: number) => `${ORD_HI[n] || `${n}वीं`} बार`,
    noC: 'कोई केस नहीं बताया',
    unk: 'कोर्ट केस की जानकारी अभी नहीं',
    known: (n: number, N: number) => `${N} में से ${n} की जानकारी है।`,
    nC: (n: number) => `${n} केस बताए`,
    won: (m: number) => `${num(m)} वोट से जीत`,
    uo: 'निर्विरोध जीत',
    edu: 'पढ़ाई',
    work: 'काम',
    vs: 'वोट हिस्सा',
    to: 'मतदान',
    casesT: 'कोर्ट केस',
    casesS: 'सांसद के अपने हलफ़नामे के अनुसार',
    fine: 'लंबित केस का मतलब सज़ा नहीं है।',
    moreC: (n: number) => `बाकी ${n} केस देखें`,
    full: 'पूरा नतीजा',
    prof: 'पूरी प्रोफ़ाइल',
    doc: 'असली दस्तावेज़ (PDF)',
    vacT: 'खाली सीटें',
    vacS: (p: string, n: string) => `पिछले सांसद: ${n} (${p})`,
    src: 'भारत की संसद (sansad.in) · भारत निर्वाचन आयोग (फ़ॉर्म-20) · कोर्ट केस शपथ-पत्र के अनुसार (ADR सारांश)',
    lbl: { '': 'लोकसभा के सभी सांसद', women: 'महिला सांसद', first: 'पहली बार के सांसद', cases: 'कोर्ट केस बताने वाले सांसद', grad: 'स्नातक या ज़्यादा पढ़े सांसद' } as Record<string, string>,
    from: (s: string) => ` · ${s}`,
    title: (n: number) => `लोकसभा के सभी ${n} सांसद: सीट, पार्टी, उम्र और बताए गए केस | Chunav Plus`,
    loading: 'सांसदों की सूची लोड हो रही है…',
    err: 'सूची लोड नहीं हो सकी',
    errS: 'अपना इंटरनेट देखें और दोबारा कोशिश करें।',
    retry: 'दोबारा कोशिश करें',
  },
};

type Row = RealMP & { mg: number | null; uo: boolean; grad: boolean; woman: boolean; seatN: string; res: string; stateEn?: string; seatEn?: string; qualificationEn?: string };

const GRAD = new Set(['Graduate', 'Post Graduate', 'Professional Post Graduate', 'Doctorate', 'Professional Graduate']);
const FLAGS: Record<Flag, { test: (m: Row) => boolean; colour: string; icon: typeof IconScale }> = {
  women: { test: (m) => m.woman, colour: '#BE185D', icon: IconWoman },
  first: { test: (m) => m.noOfTerms === 1, colour: '#0891B2', icon: IconSparkles },
  cases: { test: (m) => (m.declaredCases || 0) > 0, colour: '#B45309', icon: IconScale },
  grad: { test: (m) => m.grad, colour: '#4338CA', icon: IconSchool },
};
const BINS: [number, number, string][] = [
  [0, 34, '25–34'],
  [35, 44, '35–44'],
  [45, 54, '45–54'],
  [55, 64, '55–64'],
  [65, 74, '65–74'],
  [75, 200, '75+'],
];
const bySeat = (a: Row, b: Row) => a.state.localeCompare(b.state) || a.constituencyNo - b.constituencyNo;
const SORTS: Record<string, (a: Row, b: Row) => number> = {
  seat: bySeat,
  name: (a, b) => a.name.localeCompare(b.name),
  big: (a, b) => (b.mg ?? -1) - (a.mg ?? -1),
  close: (a, b) => (a.mg ?? 1e9) - (b.mg ?? 1e9),
  young: (a, b) => (a.age || 999) - (b.age || 999),
  old: (a, b) => (b.age || 0) - (a.age || 0),
  terms: (a, b) => b.noOfTerms - a.noOfTerms || (a.age || 0) - (b.age || 0),
};

export const SansadPage: React.FC = () => {
  const { lang } = useApp();
  const t = T[lang];
  const { state: inPath = '' } = useParams();
  const [data, setData] = useState<SansadSnapshot | null>(null);
  const [failed, setFailed] = useState(false);
  const [sits, setSits] = useState<Sits | null>(null);
  useEffect(() => void loadSits().then(setSits, () => undefined), []);
  const load = useCallback(() => {
    setFailed(false);
    loadSansad()
      .then(setData)
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const rows = useMemo<Row[]>(
    () =>
      (data?.mps || []).map((m) => ({
        ...m,
        mg: toNum(m.margin),
        uo: /unopposed|निर्विरोध/i.test(m.margin),
        grad: GRAD.has((m as Row).qualificationEn || m.qualification),
        woman: m.gender === 'Female' || m.gender === 'महिला',
        seatN: m.seat.replace(/\s*\((SC|ST|एससी|एसटी)\)$/, ''),
        res: (m.seat.match(/\((SC|ST|एससी|एसटी)\)$/) || [])[1] || '',
      })),
    [data]
  );
  const view = useListView({
    state: (v) => rows.some((m) => m.stateSlug === v),
    party: (v) => rows.some((m) => m.party === v),
    f: (v) => Object.hasOwn(FLAGS, v),
    age: (v) => /^[0-5]$/.test(v),
    sort: (v) => v !== 'seat' && Object.hasOwn(SORTS, v),
    q: (v) => v.length <= 80,
  }, rows.length > 0, '/sansad');
  const state = view.get('state');
  const party = view.get('party');
  const flag = view.get('f') as Flag | '';
  const ageBin = view.get('age');
  const sort = view.get('sort') || 'seat';
  const q = view.get('q');
  const { states, parties } = useChoices(rows, state, party);
  const base = useMemo(() => rows.filter((m) => (!state || m.stateSlug === state) && (!party || m.party === party)), [rows, state, party]);
  const list = useMemo(() => {
    let xs = base;
    if (flag) xs = xs.filter(FLAGS[flag].test);
    if (ageBin) xs = xs.filter((m) => (m.age || 0) >= BINS[+ageBin][0] && (m.age || 0) <= BINS[+ageBin][1]);
    if (q) xs = xs.filter((m) => findPerson(q, m));
    return [...xs].sort(SORTS[sort]);
  }, [base, flag, ageBin, q, sort]);
  const go = useGo(rows.length ? `${state}|${party}` : null);
  const stName = stateNameOf(state || inPath, lang);
  const own = useMemo(() => rows.filter((m) => m.stateSlug === state).sort(bySeat), [rows, state]);
  const vacant = (data?.vacantSeats || []).filter((v) => !state || v.stateSlug === state);
  const year = data?.generatedAt.match(/\d{4}/)?.[0] || '';
  const only = own.length === 1 && !vacant.length ? `${own[0].name} (${partyShort(own[0].party, lang)})` : '';
  usePageTitle(state ? t.titleS(stName, year, own.length, vacant.length, only) : rows.length ? t.title(rows.length) : null);

  if (data && inPath && !state) return <Navigate to="/sansad" replace />;
  if (failed) {
    return (
      <PageMessage title={t.err} text={t.errS}>
        <button type="button" className="btn" onClick={load}>
          {t.retry}
        </button>
      </PageMessage>
    );
  }

  if (!data) {
    return (
      <div className="ip">
        <section className="head lst">
          <div className="wrap">
            <Crumbs items={[{ label: t.india, to: '/' }, { label: t.crumb, ...(stName && { to: '/sansad' }) }, ...(stName ? [{ label: stName }] : [])]} />
            <p className="kick">{t.loading}</p>
            <h1>{stName ? t.h1S(stName) : t.h1}</h1>
          </div>
        </section>
      </div>
    );
  }

  const casesKnown = base.filter((m) => m.declaredCases != null).length;
  const ages = base.map((m) => m.age || 0).filter(Boolean);
  const bins = BINS.map(([a, b]) => ages.filter((x) => x >= a && x <= b).length);
  const top = Math.max(1, ...bins);
  const pName = party ? partyShort(party, lang) : '';
  const part = list.slice(0, view.shown);

  // The message says what this list is, with its link.
  const listUrl = pageUrl(view.address);
  const label = `${t.lbl[flag]}${stName ? t.from(stName) : ''}${pName ? ` (${pName})` : ''}${ageBin ? ` · ${t.age} ${BINS[+ageBin][2]}` : ''}${q ? ` · “${q}”` : ''}`;
  const seatOf = (m: Row) => `${m.seatN}${m.res ? ` (${m.res})` : ''}`;
  const perState = new Map<string, number>();
  for (const m of rows) perState.set(m.stateSlug, (perState.get(m.stateSlug) || 0) + 1);
  const others = [...perState]
    .filter(([s]) => s !== state)
    .map(([s, n]): [string, string, number] => [s, stateNameOf(s, lang), n])
    .sort((a, b) => a[1].localeCompare(b[1], lang));

  return (
    <div className={`ip ${go ? 'go' : ''}`}>
      {/* M1 */}
      <section className="head lst">
        <div className="wrap">
          <Crumbs items={[{ label: t.india, to: '/' }, { label: t.crumb, ...(state && { to: '/sansad' }) }, ...(state ? [{ label: stName }] : [])]} />
          <p className="kick">{state ? t.kickS(own.length, vacant.length) : t.kick(rows.length, vacant.length)}</p>
          <h1>{state ? t.h1S(stName) : t.h1}</h1>
          <BandSearch value={q} label={t.ph} onChange={(v) => view.set({ q: v })} />
        </div>
      </section>
      <div className="wrap">
        {/* M2 */}
        <section className="card who">
          <h2 className="t">{t.who(pName, stName)}</h2>
          <p className="sub">{t.whoS}</p>
          <div className="wgrid">
            <div className="tiles">
              {(Object.keys(FLAGS) as Flag[]).map((k) => (
                <Tile
                  key={k}
                  icon={FLAGS[k].icon}
                  label={t.tiles[k]}
                  colour={FLAGS[k].colour}
                  n={base.filter(FLAGS[k].test).length}
                  of={k === 'cases' ? casesKnown : base.length}
                  note={k === 'cases' && casesKnown < base.length ? t.known(casesKnown, base.length) : undefined}
                  on={flag === k}
                  onClick={() => view.set({ f: flag === k ? '' : k })}
                />
              ))}
            </div>
            <div className="agec">
              <span className="lab">
                <IconCalendarUser size={19} aria-hidden="true" />
                {t.age}
              </span>
              <p>{ages.length ? t.ageS((ages.reduce((a, b) => a + b, 0) / ages.length).toFixed(1), Math.min(...ages), Math.max(...ages)) : '—'}</p>
              <div className="bars">
                {BINS.map(([, , name], i) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={ageBin === String(i)}
                    aria-label={`${t.age} ${name}: ${bins[i]}`}
                    onClick={() => view.set({ age: ageBin === String(i) ? '' : String(i) })}
                  >
                    <b>{bins[i]}</b>
                    <i style={{ ['--h' as string]: `${Math.max(bins[i] ? 3 : 0, (bins[i] / top) * 100).toFixed(1)}%`, ['--d' as string]: `${i * 80}ms` }} />
                    <small>{name}</small>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* P4-1 */}
        {sits && <ChangesBox key={state} sits={sits} h="LS" st={state} />}

        {/* M3, M4 */}
        <div className="flt">
          <Select id="mp-st" label={t.st} value={state} options={[['', t.allSt], ...states]} onChange={(v) => view.set({ state: v })} />
          <Select id="mp-pt" label={t.pt} value={party} options={[['', t.allP], ...parties]} onChange={(v) => view.set({ party: v })} />
          <Select id="mp-so" label={t.so} value={sort} options={Object.entries(t.sorts)} onChange={(v) => view.set({ sort: v === 'seat' ? '' : v })} />
        </div>
        <div className="bar2">
          <p className="cnt" aria-live="polite">
            {t.cnt(part.length, list.length)}
          </p>
          <div className="chipsr">
            {flag && <RemoveChip label={t.tiles[flag]} onClick={() => view.set({ f: '' })} />}
            {ageBin && <RemoveChip label={`${t.age} ${BINS[+ageBin][2]}`} onClick={() => view.set({ age: '' })} />}
            {q && <RemoveChip label={`“${q}”`} onClick={() => view.set({ q: '' })} />}
          </div>
          <a className="btn wa" href={`https://wa.me/?text=${encodeURIComponent(`${label}: ${list.length} — ${listUrl}`)}`} target="_blank" rel="noopener noreferrer">
            <IconBrandWhatsapp size={20} aria-hidden="true" />
            {t.share}
          </a>
        </div>

        {/* M5 */}
        <ul className="plist">
          {part.map((m) => {
            const one = (m.seatEn || m.seat).toLowerCase().replace(/&/g, 'and') === (m.stateEn || m.state).toLowerCase();
            const cases = m.cases || [];
            const pdf = safeHttpUrl(m.affidavitUrl);
            return (
              <PersonCard
                key={m.id}
                name={m.name}
                party={m.party}
                line={one ? m.state : `${seatOf(m)} · ${m.state}`}
                open={own.length === 1 && list.length === 1}
                tags={
                  <>
                    {m.age ? <span className="f">{t.ageV(m.age)}</span> : null}
                    <span className="f">{t.term(m.noOfTerms)}</span>
                    <span className={`f ${m.declaredCases == null ? '' : m.declaredCases ? 'warnb' : 'okb'}`}>
                      <IconScale size={14} aria-hidden="true" />
                      {m.declaredCases == null ? t.unk : m.declaredCases ? t.nC(m.declaredCases) : t.noC}
                    </span>
                    {(m.uo || m.mg !== null) && <span className="f">{m.uo ? t.uo : t.won(m.mg!)}</span>}
                  </>
                }
              >
                {() => (
                  <>
                    <dl>
                      <Field label={t.edu} value={m.qualification} />
                      <Field label={t.work} value={m.profession} />
                      <Field label={t.vs} value={toNum(m.voteShare) !== null ? `${pct1(toNum(m.voteShare)!)}%` : ''} />
                      <Field label={t.to} value={toNum(m.turnout) !== null ? `${pct1(toNum(m.turnout)!)}%` : ''} />
                    </dl>
                    {cases.length > 0 && (
                      <>
                        <p className="chh">
                          {t.casesT} <small>({t.casesS})</small>
                        </p>
                        <ul className="cases">
                          {cases.slice(0, 3).map((k, i) => (
                            <CaseRow key={i} k={k} />
                          ))}
                        </ul>
                        {cases.length > 3 && (
                          <details className="allc">
                            <summary>
                              <IconChevronDown size={16} aria-hidden="true" />
                              {t.moreC(cases.length - 3)}
                            </summary>
                            <ul className="cases">
                              {cases.slice(3).map((k, i) => (
                                <CaseRow key={i} k={k} />
                              ))}
                            </ul>
                          </details>
                        )}
                        <p className="fine">{t.fine}</p>
                      </>
                    )}
                    <div className="docs">
                      {m.seatSlug && (
                        <Link className="doc" to={`/seat/${m.seatSlug}`}>
                          <IconListNumbers size={19} aria-hidden="true" />
                          {t.full} →
                        </Link>
                      )}
                      <Link className="doc" to={`/neta/${m.id}`}>
                        <IconUserCircle size={19} aria-hidden="true" />
                        {t.prof}
                      </Link>
                      {pdf && (
                        <a className="doc" href={pdf} target="_blank" rel="noopener noreferrer">
                          <IconFileText size={19} aria-hidden="true" />
                          {t.doc}
                        </a>
                      )}
                    </div>
                  </>
                )}
              </PersonCard>
            );
          })}
          {!part.length && <li className="none">{t.none}</li>}
        </ul>
        <MoreButton left={list.length - part.length} onClick={view.showMore} />

        {/* M6 */}
        {vacant.length > 0 && (
          <section className="sec">
            <h2>
              {t.vacT} ({vacant.length})
            </h2>
            <ul className="vac">
              {vacant.map((v) => (
                <li key={v.seatSlug}>
                  <Link to={`/seat/${v.seatSlug}`}>
                    <IconArmchair size={26} aria-hidden="true" />
                    <span>
                      <b>
                        {v.seat} · {v.state}
                      </b>
                      <small>{t.vacS(partyShort(v.formerParty, lang), v.formerMember)}</small>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* One page per state: every seat in one table, the other lists, and what else there is about the state */}
        <section className="sec gde">
          {state && own.length + vacant.length > 1 && (
            <FullTable
              title={t.tab(own.length + vacant.length, stName)}
              heads={t.heads}
              lines={[
                ...own.map((m) => ({ no: m.constituencyNo, seat: seatOf(m), seatTo: m.seatSlug ? `/seat/${m.seatSlug}` : undefined, name: m.name, to: `/neta/${m.id}`, party: partyShort(m.party, lang), won: m.uo ? t.uo : m.mg !== null ? num(m.mg) : '—' })),
                ...vacant.map((v) => ({ no: v.constituencyNo, seat: v.seat, seatTo: `/seat/${v.seatSlug}`, name: t.vacant, won: '—' })),
              ].sort((a, b) => a.no - b.no)}
            />
          )}
          <StateLinks title={state ? t.dirO : t.dir} page="/sansad" states={others} />
        </section>
        {state && (
          <section className="sec">
            <h2>{t.moreT(stName)}</h2>
            <div className="cl4" style={{ marginTop: 14 }}>
              {!NO_ASSEMBLY.has(state) && <MoreLink to={`/vidhayak/${state}`} icon={IconUsers} label={t.mlaL(stName)} />}
              <MoreLink to={`/state/${state}`} icon={IconListNumbers} label={t.resL(stName)} />
            </div>
          </section>
        )}

        {/* M7 */}
                  <div style={{ marginTop: 28 }}>
            <SourceLine name={t.src} href="https://sansad.in/ls/members" checked={checkedDate(data.generatedAt)} />
          </div>
      </div>
    </div>
  );
};

/** A field is left out when it is blank in the data. */
export const Field: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) =>
  value && value !== '—' ? (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  ) : null;
