// State page (phase 2, tasks P1-P8): who holds the state first, then the closest results, every seat and the by-elections.
import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  IconArrowRight,
  IconBuildingCottage,
  IconCalendarEvent,
  IconChevronDown,
  IconChevronRight,
  IconCircleCheckFilled,
  IconDots,
  IconMap2,
  IconScale,
  IconSearch,
  IconUsers,
  IconX,
} from '@tabler/icons-react';
import { Chairs } from '../components/Chairs';
import { Crumbs, MoreLink, PageMessage, SourceLine, useGo, usePageTitle } from '../components/InnerParts';
import { PartySymbol } from '../components/PartyBadge';
import { useApp } from '../context/AppContext';
import { houseSize } from '../data/assemblies';
import { partyColour, partyShort } from '../data/party';
import { STATE_NAMES_HI, stateName } from '../data/stateNamesHi';
import { matchesText } from '../lib/match';
import { checkedDate, isLater, latestPerSeat, num, partyLine, resultsOfSeat, seatTitle } from '../lib/seats';
import { loadFacts27, loadHome, loadStateBundle, type RealSeatRecord } from '../services/dataLoader';
import './inner.css';
import { VOTING_2027, changeOf, partyTrail, seatPath, type Facts27 } from '../lib/words27';

type View = 'A' | 'L';
const LEVEL = { A: 'Assembly', L: 'Lok Sabha' } as const;
const TOP = 7;
const PAGE = 20;

const T = {
  en: {
    india: 'India',
    kick: (a: number, l: number) =>
      [a ? `${a} assembly seats` : '', l ? `${l} Lok Sabha seat${l > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · '),
    lv: { A: 'Vidhan Sabha', L: 'Lok Sabha' },
    lvS: (v: View, n: number) => `${n} ${v === 'A' ? 'MLA' : 'MP'}${n > 1 ? 's' : ''}`,
    tA: 'Who holds the Vidhan Sabha today',
    tL: (y: number) => `Who won the Lok Sabha seats in ${y}`,
    tL1: (y: number) => `Who won the Lok Sabha seat in ${y}`,
    of: (n: number) => `of ${n} seat${n > 1 ? 's' : ''}`,
    maj: (n: number) => `${n} needed`,
    hasMaj: (p: string) => `${p} has a majority`,
    noMaj: 'No party has a majority alone',
    note: (n: number, y: number) =>
      n ? `Latest result for every seat: the ${y} election plus ${n} by-election${n > 1 ? 's' : ''} since.` : `From the ${y} election.`,
    tap: 'Tap a party to see its seats',
    oth: 'Others',
    chair: (no: number, n: string, w: string, p: string) => `Seat ${no} ${n}: ${w} (${p})`,
    clT: 'Won by a whisker',
    clS: 'The closest results in this state.',
    clV: (m: number) => (
      <>
        won by <em>{num(m)}</em> {m === 1 ? 'vote' : 'votes'}
      </>
    ),
    fT: 'Find your seat',
    fS: 'Type the seat name, its number or the winner’s name.',
    ph: 'Seat, number or winner',
    showing: (a: number, b: number) => `Showing ${a} of ${b} seat${b === 1 ? '' : 's'}`,
    more: (n: number, left: number) => `Show ${n} more (${left} left)`,
    wonBy: 'won by',
    unop: 'unopposed',
    none: 'No seat matches. Check the spelling, or clear the filter.',
    clear: 'Clear',
    byeTag: (y: string) => `by-election ${y}`,
    vac: 'vacant',
    vacN: (n: number) => `${n} seat${n === 1 ? ' is' : 's are'} vacant.`,
    mvd: 'An MLA who changed party is counted in the new one only after the House accepts it.',
    bT: 'By-elections',
    bS: (n: number, c: number, y: number) => `${n} held since ${y}. ${c} seat${c === 1 ? '' : 's'} changed party.`,
    chg: 'changed',
    src: (v: View, y: number, b: number) =>
      `Election Commission of India — ${v === 'L' ? `Lok Sabha ${y}` : y} results${b ? ', and by-election results' : ''}`,
    e27: (s: string) => `${s} election 2027: dates, candidates, voter list`,
    moreT: (s: string) => `More from ${s}`,
    mps: (n: number, s: string) => `All ${n} MP${n > 1 ? 's' : ''} from ${s}`,
    mlas: (n: number, s: string) => `All ${n} MLAs of ${s}`,
    vil: 'Find your village',
    sar: 'Sarpanch results',
    states: 'Other states',
    loading: 'Loading the results…',
    err: 'The results could not be loaded',
    errS: 'Please check your internet and try again.',
    retry: 'Try again',
    nf: 'This state is not in our record',
    nfS: 'Check the address, or pick a state on the home page.',
    title: (s: string, v: View, p: string, n: number, N: number) =>
      `${s} election results: ${p} holds ${n} of ${N} ${v === 'A' ? 'assembly' : 'Lok Sabha'} seat${N > 1 ? 's' : ''} | Chunav Plus`,
  },
  hi: {
    india: 'भारत',
    kick: (a: number, l: number) => [a ? `${a} विधानसभा सीटें` : '', l ? `${l} लोकसभा ${l > 1 ? 'सीटें' : 'सीट'}` : ''].filter(Boolean).join(' · '),
    lv: { A: 'विधानसभा', L: 'लोकसभा' },
    lvS: (v: View, n: number) => `${n} ${v === 'A' ? 'विधायक' : 'सांसद'}`,
    tA: 'आज विधानसभा में किसकी कितनी सीटें',
    tL: (y: number) => `${y} में लोकसभा सीटें किसने जीतीं`,
    tL1: (y: number) => `${y} में लोकसभा सीट किसने जीती`,
    of: (n: number) => (n > 1 ? `${n} सीटों में से` : '1 सीट में से'),
    maj: (n: number) => `${n} चाहिए`,
    hasMaj: (p: string) => `${p} को बहुमत`,
    noMaj: 'किसी पार्टी को अकेले बहुमत नहीं',
    note: (n: number, y: number) => (n ? `हर सीट का ताज़ा नतीजा: ${y} का चुनाव और उसके बाद के ${n} उपचुनाव।` : `${y} के चुनाव से।`),
    tap: 'किसी पार्टी पर टैप करें, उसकी सीटें दिखेंगी',
    oth: 'अन्य',
    chair: (no: number, n: string, w: string, p: string) => `सीट ${no} ${n}: ${w} (${p})`,
    clT: 'बाल-बाल जीत',
    clS: 'इस राज्य के सबसे करीबी नतीजे।',
    clV: (m: number) => (
      <>
        जीत का अंतर <em>{num(m)}</em> वोट
      </>
    ),
    fT: 'अपनी सीट खोजें',
    fS: 'सीट का नाम, नंबर या जीतने वाले का नाम लिखें।',
    ph: 'सीट, नंबर या विजेता',
    showing: (a: number, b: number) => `${b} में से ${a} सीटें`,
    more: (n: number, left: number) => `${n} और दिखाएँ (${left} बाकी)`,
    wonBy: 'जीत का अंतर',
    unop: 'निर्विरोध',
    none: 'कोई सीट नहीं मिली। स्पेलिंग जाँचें या फ़िल्टर हटाएँ।',
    clear: 'हटाएँ',
    byeTag: (y: string) => `उपचुनाव ${y}`,
    vac: 'खाली',
    vacN: (n: number) => `${n} सीट${n === 1 ? ' खाली है' : 'ें खाली हैं'}।`,
    mvd: 'पार्टी बदलने वाले विधायक नई पार्टी में तभी गिने जाते हैं, जब सदन इसे मान ले।',
    bT: 'उपचुनाव',
    bS: (n: number, c: number, y: number) => `${y} के बाद ${n} उपचुनाव हुए। ${c} सीटों पर पार्टी बदली।`,
    chg: 'पार्टी बदली',
    src: (v: View, y: number, b: number) =>
      `भारत निर्वाचन आयोग — ${v === 'L' ? `लोकसभा ${y}` : y} के नतीजे${b ? ' और उपचुनाव के नतीजे' : ''}`,
    e27: (s: string) => `${s} चुनाव 2027: तारीख, उम्मीदवार, वोटर लिस्ट`,
    moreT: (s: string) => `${s} से और`,
    mps: (n: number, s: string) => `${s} के ${n > 1 ? `सभी ${n} ` : ''}सांसद`,
    mlas: (n: number, s: string) => `${s} के सभी ${n} विधायक`,
    vil: 'अपना गाँव खोजें',
    sar: 'सरपंच नतीजे',
    states: 'दूसरे राज्य',
    loading: 'नतीजे लोड हो रहे हैं…',
    err: 'नतीजे लोड नहीं हो सके',
    errS: 'अपना इंटरनेट देखें और दोबारा कोशिश करें।',
    retry: 'दोबारा कोशिश करें',
    nf: 'यह राज्य हमारे रिकॉर्ड में नहीं है',
    nfS: 'पता जाँचें, या होम पेज पर राज्य चुनें।',
    title: (s: string, v: View, p: string, n: number, N: number) =>
      `${s} चुनाव नतीजे: ${N} ${v === 'A' ? 'विधानसभा' : 'लोकसभा'} ${N > 1 ? 'सीटों' : 'सीट'} में से ${n} ${p} के पास | Chunav Plus`,
  },
};

/** Counts and lists for one house, from the latest result of every seat. "p" is the party that holds it today (VAC: nobody does). */
function model(all: RealSeatRecord[], view: View, facts: Facts27 | null) {
  const level = LEVEL[view];
  const seats = latestPerSeat(all, level).map((x) => {
    const { empty, moved } = changeOf(view === 'A' ? facts : null, x.slug, x.year, x.isByElection);
    return { ...x, moved, p: empty ? 'VAC' : moved ? moved.counted : x.leaderParty };
  });
  if (!seats.length) return null;
  const general = all.filter((x) => x.level === level && !x.isByElection);
  const genYear = general.reduce((a, x) => Math.max(a, Number(x.year)), 0) || Number(seats[0].year);
  const count = new Map<string, number>();
  seats.forEach((x) => count.set(x.p, (count.get(x.p) || 0) + 1));
  const vac = count.get('VAC') || 0;
  count.delete('VAC');
  const tally = [...count].map(([code, n]) => ({ code, n })).sort((a, b) => b.n - a.n || a.code.localeCompare(b.code));
  // Only by-elections held after the last general election, each with the party that held the seat before.
  const byes = all
    .filter((x) => x.level === level && x.isByElection)
    .map((x) => {
      const before = resultsOfSeat(all, x).filter((y) => isLater(x, y));
      const from = before.length ? before[before.length - 1].leaderParty : null;
      return { r: x, from, changed: Boolean(from && from !== x.leaderParty), since: before.some((y) => !y.isByElection) };
    })
    .filter((b) => b.since)
    .sort((a, b) => Number(b.changed) - Number(a.changed) || Number(b.r.year) - Number(a.r.year) || a.r.constituencyNo - b.r.constituencyNo);
  return { seats, tally, byes, genYear, N: seats.length, vac, moved: seats.some((x) => x.moved) };
}

/** The parties, then the vacant seats as a block of their own. */
const withVac = (m: NonNullable<ReturnType<typeof model>>) => (m.vac ? [...m.tally, { code: 'VAC', n: m.vac }] : m.tally);

export const StatePage: React.FC = () => {
  const { slug = '' } = useParams<{ slug: string }>();
  // A new state is a new page: filters and the search start fresh.
  return <StateView key={slug} slug={slug} />;
};

const StateView: React.FC<{ slug: string }> = ({ slug }) => {
  const { lang } = useApp();
  const t = T[lang];
  const [params, setParams] = useSearchParams();
  const known = useMemo(() => Object.keys(STATE_NAMES_HI).find((n) => n.toLowerCase().replace(/&/g, 'and').replace(/\s+/g, '-') === slug), [slug]);
  const [all, setAll] = useState<RealSeatRecord[] | null>(null);
  const [vacant, setVacant] = useState<string[]>([]);
  const [facts, setFacts] = useState<Facts27 | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    if (!known) return;
    setFailed(false);
    // Together, so the numbers do not change under the reader's eyes.
    Promise.all([loadStateBundle(slug), loadFacts27().catch(() => null)])
      .then(([b, f]) => {
        setFacts(f);
        setAll(b.seats);
      })
      .catch(() => setFailed(true));
    loadHome()
      .then((h) => setVacant(h.vacantSeats || []))
      .catch(() => {});
  }, [slug, known]);
  useEffect(load, [load]);

  const nA = useMemo(() => {
    const n = all ? latestPerSeat(all, 'Assembly').length : 0;
    return n ? houseSize(slug, n) : 0;
  }, [all, slug]);
  const nL = useMemo(() => (all ? latestPerSeat(all, 'Lok Sabha').length : 0), [all]);
  const view: View = params.get('l') === 'L' || !nA ? 'L' : 'A';
  const m = useMemo(() => (all ? model(all, view, facts) : null), [all, view, facts]);
  const vacA = useMemo(() => (all ? model(all, 'A', facts)?.vac || 0 : 0), [all, facts]);
  const mlas = nA - vacA; // MLAs today: every seat without the vacant ones

  const [pin, setPin] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  // Hover is for mice only: on a phone it would stay on after a tap, and the second tap could not switch the party off.
  const [mouse] = useState(() => window.matchMedia('(hover: hover)').matches);
  const [q, setQ] = useState('');
  const [shown, setShown] = useState(PAGE);
  const query = useDeferredValue(q.trim());

  const name = stateName(known || '', lang);
  const short = (c: string) => (c === '__o' ? t.oth : partyShort(c, lang));
  const long = (c: string) => (c === '__o' ? t.oth : partyLine(c, lang).main);
  const top = useMemo(() => (m ? [...m.tally.slice(0, TOP).map((p) => p.code), ...(m.vac ? ['VAC'] : [])] : []), [m]);
  const go = useGo(m ? `${slug}-${view}` : null);
  usePageTitle(m && known ? t.title(name, view, short(m.tally[0].code), m.tally[0].n, view === 'A' ? nA : m.N) : null);

  const chairs = useMemo(
    () =>
      m
        ? withVac(m).flatMap((p) =>
            m.seats
              .filter((x) => x.p === p.code)
              .map((x) => ({ party: p.code, title: p.code === 'VAC' ? `${x.constituencyNo} ${seatTitle(x.title)}: ${t.vac}` : t.chair(x.constituencyNo, seatTitle(x.title), x.leaderName, partyShort(p.code, lang)) }))
          )
        : [],
    [m, t, lang]
  );

  const list = useMemo(() => {
    if (!m) return [];
    let xs = m.seats;
    if (pin) xs = xs.filter((x) => (pin === '__o' ? !top.includes(x.p) : x.p === pin));
    if (query)
      xs = /^\d+$/.test(query)
        ? xs.filter((x) => String(x.constituencyNo) === query)
        : xs.filter((x) => matchesText(query, [x.title, x.leaderName], x.searchEn));
    return xs;
  }, [m, pin, query, top]);

  if (!known) {
    return (
      <PageMessage title={t.nf} text={t.nfS}>
        <Link className="btn" to="/#states">
          {t.states}
        </Link>
      </PageMessage>
    );
  }
  if (failed) {
    return (
      <PageMessage title={t.err} text={t.errS}>
        <button type="button" className="btn" onClick={load}>
          {t.retry}
        </button>
      </PageMessage>
    );
  }
  if (!m) {
    return (
      <div className="ip">
        <div className="miss" role="status">
          {t.loading}
        </div>
      </div>
    );
  }

  const lead = m.tally[0];
  const house = view === 'A' ? nA : m.N; // the official size, also when one result is missing
  const maj = Math.floor(house / 2) + 1;
  const others = m.tally.slice(TOP).reduce((a, p) => a + p.n, 0);
  const few = m.N < 4; // one to three seats: a chart of chairs says nothing more than the number
  const changed = m.byes.filter((b) => b.changed).length;
  const focus = pin ?? hover;
  const focusN = focus ? m.seats.filter((x) => (focus === '__o' ? !top.includes(x.p) : x.p === focus)).length : m.N;
  const mpsNow = latestPerSeat(all!, 'Lok Sabha').filter((x) => !vacant.includes(x.slug)).length;
  const close = m.seats
    .filter((x) => x.marginNum && x.marginNum > 0)
    .sort((a, b) => a.marginNum! - b.marginNum!)
    .slice(0, 3);
  const toggle = (g: string) => {
    setPin((p) => (p === g ? null : g));
    setShown(PAGE);
  };
  const pick = (v: View) => {
    if (v === view) return;
    setPin(null);
    setHover(null);
    setQ('');
    setShown(PAGE);
    setParams({ l: v }, { replace: true, preventScrollReset: true });
  };
  const part = list.slice(0, shown);
  const left = list.length - part.length;
  const chip = (code: string, n: number) => (
    <button
      key={code}
      type="button"
      className={`lg ${focus === code ? 'on' : ''}`}
      title={long(code)}
      aria-pressed={pin === code}
      style={{ ['--c' as string]: code === '__o' ? '#64748B' : partyColour(code) }}
      onMouseEnter={() => mouse && !pin && setHover(code)}
      onClick={() => toggle(code)}
    >
      {code === '__o' ? (
        <span className="pbd" style={{ ['--c' as string]: '#64748B', ['--s' as string]: '30px' }} aria-hidden="true">
          <IconDots size={18} />
        </span>
      ) : (
        <PartySymbol code={code} size={30} />
      )}
      <span>{short(code)}</span>
      <b>{n}</b>
    </button>
  );

  return (
    <div className={`ip ${go ? 'go' : ''}`}>
      {/* P1 */}
      <section className="head">
        <div className="wrap">
          <Crumbs items={[{ label: t.india, to: '/#states' }, { label: name }]} />
          <p className="kick">{t.kick(nA, nL)}</p>
          <h1>{name}</h1>
          <div className="lvs" role="group" aria-label={`${t.lv.A} / ${t.lv.L}`}>
            {(['A', 'L'] as View[])
              .filter((v) => (v === 'A' ? nA : nL))
              .map((v) => (
                <button key={v} type="button" aria-pressed={v === view} onClick={() => pick(v)}>
                  <span className="lamp" aria-hidden="true" />
                  <span>
                    <b>{t.lv[v]}</b>
                    <small>{t.lvS(v, v === 'A' ? mlas : nL)}</small>
                  </span>
                </button>
              ))}
          </div>
        </div>
      </section>

      <div className="wrap">
        {/* P2, P3 */}
        <section className={`card tal ${few ? 'few' : ''}`}>
          <div className="hd">
            <h2 className="t">{view === 'A' ? t.tA : m.N === 1 ? t.tL1(m.genYear) : t.tL(m.genYear)}</h2>
            <div className="lead">
              <PartySymbol code={lead.code} size={52} />
              <b>{lead.n}</b>
              <span>
                <strong>{long(lead.code)}</strong>
                {t.of(house)}
              </span>
            </div>
            {view === 'A' && (
              <span className={`majn ${lead.n >= maj ? '' : 'no'}`}>
                {lead.n >= maj ? <IconCircleCheckFilled size={17} aria-hidden="true" /> : <IconScale size={17} aria-hidden="true" />}
                {lead.n >= maj ? t.hasMaj(short(lead.code)) : t.noMaj} · {t.maj(maj)}
              </span>
            )}
            <p className="sub">
              {t.note(m.byes.length, m.genYear)}
              {m.vac > 0 && ` ${t.vacN(m.vac)}`}
              {m.moved && ` ${t.mvd}`}
            </p>
          </div>
          {!few && (
          <div className="fw">
            <Chairs
              chairs={chairs}
              tally={withVac(m)}
              top={top}
              focus={focus}
              canHover={mouse && !pin}
              onHover={setHover}
              onToggle={toggle}
              name={long}
              label={view === 'A' ? t.tA : t.tL(m.genYear)}
              on={go}
              centre={<b>{focusN}</b>}
            />
            <p className="hcl" aria-live="polite">
              {focus ? `${long(focus)} · ${t.of(house)}` : t.tap}
            </p>
          </div>
          )}
          <div className="lgd" onMouseLeave={() => setHover(null)}>
            {m.tally.slice(0, TOP).map((p) => chip(p.code, p.n))}
            {others > 0 && chip('__o', others)}
            {m.vac > 0 && chip('VAC', m.vac)}
          </div>
        </section>

        {view === 'A' && VOTING_2027.includes(slug) && (
          <div className="e27l">
            <MoreLink to={`/elections/${slug}-2027`} icon={IconCalendarEvent} label={t.e27(name)} />
          </div>
        )}

        {/* P4 */}
        {close.length > 0 && m.N > 3 && (
          <section className="sec" id="close">
            <h2>{t.clT}</h2>
            <p className="sub">{t.clS}</p>
            <div className="cl3">
              {close.map((x) => (
                <Link key={x.slug} className="lk" to={seatPath(x.slug)}>
                  <PartySymbol code={x.leaderParty} size={36} />
                  <span className="lt">
                    <small>
                      {t.lv[view]} · {x.isByElection ? t.byeTag(x.year) : x.year}
                    </small>
                    <b>{seatTitle(x.title)}</b>
                    <small>
                      {x.leaderName} · {t.clV(x.marginNum!)}
                    </small>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* P5 */}
        <section className="sec" id="find">
          <h2>{t.fT}</h2>
          <p className="sub">{t.fS}</p>
          <div className="find">
            <label className="sf">
              <IconSearch size={20} aria-hidden="true" />
              <input
                type="search"
                value={q}
                placeholder={t.ph}
                aria-label={t.ph}
                autoComplete="off"
                onChange={(e) => {
                  setQ(e.target.value);
                  setShown(PAGE);
                }}
              />
            </label>
            {pin && (
              <button className="chip" type="button" onClick={() => toggle(pin)} aria-label={`${t.clear}: ${long(pin)}`}>
                {pin !== '__o' && <PartySymbol code={pin} size={30} />}
                <span>{long(pin)}</span>
                <span className="x" aria-hidden="true">
                  <IconX size={16} />
                </span>
              </button>
            )}
          </div>
          <p className="cnt" aria-live="polite">
            {t.showing(part.length, list.length)}
          </p>
          <ol className="rows">
            {part.map((x) => (
              <li key={x.slug}>
                <Link className="row" to={seatPath(x.slug)}>
                  <span className="no">{x.constituencyNo}</span>
                  <PartySymbol code={x.leaderParty} size={36} />
                  <span className="nm">
                    <b>{seatTitle(x.title)}</b>
                    {x.seatType !== 'GEN' && <span className="rst">{x.seatType}</span>}
                    {x.isByElection && <span className="byt">{t.byeTag(x.year)}</span>}
                    {(vacant.includes(x.slug) || x.p === 'VAC') && <span className="rst">{t.vac}</span>}
                    <small>
                      {x.leaderName} · <span title={long(x.leaderParty)}>{partyTrail(short(x.leaderParty), x.moved, lang, short)}</span>
                    </small>
                  </span>
                  <span className={`mg ${x.marginNum && x.marginNum < 1000 ? 'tight' : ''}`}>
                    {x.status === 'unopposed' ? (
                      <small>{t.unop}</small>
                    ) : (
                      <>
                        <small>{t.wonBy}</small>
                        <b>{x.marginNum !== null ? num(x.marginNum) : '—'}</b>
                      </>
                    )}
                  </span>
                  <IconChevronRight size={18} aria-hidden="true" />
                </Link>
              </li>
            ))}
            {!part.length && <li className="none">{t.none}</li>}
          </ol>
          {left > 0 && (
            <div className="morew">
              <button className="btn" type="button" onClick={() => setShown((n) => n + PAGE)}>
                <IconChevronDown size={20} aria-hidden="true" />
                {t.more(Math.min(PAGE, left), left)}
              </button>
            </div>
          )}
        </section>

        {/* P6 */}
        {m.byes.length > 0 && (
          <section className="sec" id="byes">
            <h2>{t.bT}</h2>
            <p className="sub">{t.bS(m.byes.length, changed, m.genYear)}</p>
            <ul className="bye">
              {m.byes.map(({ r, from, changed: ch }) => (
                <li key={r.slug}>
                  <Link className={ch ? 'chg' : ''} to={seatPath(r.slug)}>
                    <span className="yr">{r.year}</span>
                    <span>
                      <b>
                        {seatTitle(r.title)}
                        {ch && <span className="rst">{t.chg}</span>}
                      </b>
                      <small>
                        {r.leaderName} · {long(r.leaderParty)}
                      </small>
                    </span>
                    <span className="swp">
                      {from && (
                        <>
                          <PartySymbol code={from} size={28} />
                          <IconArrowRight size={16} aria-hidden="true" />
                        </>
                      )}
                      <PartySymbol code={r.leaderParty} size={28} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="sec">
          <h2>{t.moreT(name)}</h2>
          <div className="cl4" style={{ marginTop: 14 }}>
            {mpsNow > 0 && <MoreLink to={`/sansad/${slug}`} icon={IconUsers} label={t.mps(mpsNow, name)} />}
            {nA > 0 && <MoreLink to={`/vidhayak/${slug}`} icon={IconUsers} label={t.mlas(mlas, name)} />}
            {(slug === 'rajasthan' || slug === 'telangana') && <MoreLink to={`/panchayat/${slug}`} icon={IconBuildingCottage} label={t.sar} />}
            <MoreLink to={`/villages?state=${slug}`} icon={IconBuildingCottage} label={t.vil} />
            <MoreLink to="/#states" icon={IconMap2} label={t.states} />
          </div>
        </section>

        {/* P7 */}
        <div style={{ marginTop: 28 }}>
          <SourceLine name={t.src(view, m.genYear, m.byes.length)} href="https://www.eci.gov.in" checked={checkedDate(m.seats[0].checkedAt)} />
        </div>
      </div>
    </div>
  );
};
