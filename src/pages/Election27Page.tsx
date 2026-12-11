// The 2027 election of one state: /elections/uttar-pradesh-2027. Where the dates stand, every seat, who holds it,
// the closest results, candidates named so far and the voter list. Facts: public/data/elections-2027.json.
import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { IconChevronDown, IconChevronRight, IconListCheck, IconMap2, IconSearch, IconUsers } from '@tabler/icons-react';
import { Crumbs, MoreLink, PageMessage, ShareRow, SourceLine, useGo, usePageTitle } from '../components/InnerParts';
import { PartySymbol } from '../components/PartyBadge';
import { Questions } from '../components/SeatExtras';
import { useApp } from '../context/AppContext';
import { houseSize } from '../data/assemblies';
import { partyColour, partyShort } from '../data/party';
import { STATE_NAMES_HI, stateName } from '../data/stateNamesHi';
import { matchesText } from '../lib/match';
import { fitOrNearly } from '../services/search';
import { todayIso } from '../lib/seatContext';
import { latestPerSeat, num, pageUrl, partyLine, seatPath, seatTitle } from '../lib/seats';
import { electionHead, electionLines, electionQuestions, electionTable, houseToday, phaseDistricts, todayNote } from '../lib/pages27';
import { VOTING_2027, changeOf, dateText, namedIn, numbersIn, partyTrail, type ElectionContext, type Facts27 } from '../lib/words27';
import { loadFacts27, loadHome, loadStateBundle, type RealSeatRecord } from '../services/dataLoader';
import { PageMissing } from '../components/PageMissing';
import './inner.css';

const nameOf = (slug: string) => Object.keys(STATE_NAMES_HI).find((n) => n.toLowerCase().replace(/&/g, 'and').replace(/\s+/g, '-') === slug) || slug;

const T = {
  en: {
    home: 'Home',
    el: 'Elections',
    kick: (n: number, m: number) => `${num(n)} seats · ${num(m)} for a majority`,
    when: 'When is the election?',
    find: 'Find your seat',
    findS: 'Type the seat, its number or the MLA. Or open your district.',
    ph: 'Seat, number or MLA',
    seats: (n: number) => (n === 1 ? '1 seat' : `${n} seats`),
    none: 'No seat matches. Check the spelling.',
    today: 'Who holds the seats today',
    empty: (n: number) => `Vacant today (${n})`,
    vac: 'vacant',
    in22: (n: number, y: string) => `${n} in ${y}`,
    maj: (n: number) => `${n} needed for a majority`,
    oth: 'Others',
    close: 'The closest seats last time',
    closeS: 'A few votes decided these. They are worth watching in 2027.',
    by: (m: number) => `won by ${num(m)} ${m === 1 ? 'vote' : 'votes'}`,
    named: 'Candidates named so far',
    namedS: (n: number) => `${n} ${n === 1 ? 'name' : 'names'}, each from a party list or a news report. More are added as lists come out.`,
    namedNo: 'No party’s confirmed list for this state is in our record yet. Names are added when a list is published.',
    list: (p: string, n: number, d: string) => `${p}: ${n} ${n === 1 ? 'name' : 'names'}, ${d}`,
    src: 'Source',
    phase: 'Which day did your district vote last time?',
    phaseS: 'The new plan can be different. It comes with the dates.',
    ph1: (n: number) => `Phase ${n}`,
    roll: 'Voter list 2027',
    rollS: (d: string) => `The final list comes out on ${d}. Check your name before that.`,
    rollOut: (d: string) => `The final list came out on ${d}. Check your name now.`,
    rollL: 'How to check your name',
    qa: 'Questions people ask',
    more: 'Also voting in early 2027',
    moreL: (s: string) => `${s} election 2027`,
    st: (s: string) => `All results of ${s}`,
    mla: (s: string) => `${s} MLA list`,
    msg: (h: string, u: string) => `${h}. Dates, seats and candidates in one place: ${u}`,
    srcN: 'Election Commission of India: results and terms of the houses',
    checked: 'News',
    loading: 'Loading…',
    err: 'The page could not be loaded',
    errS: 'Please check your internet and try again.',
    retry: 'Try again',
  },
  hi: {
    home: 'होम',
    el: 'चुनाव',
    kick: (n: number, m: number) => `${num(n)} सीटें · बहुमत के लिए ${num(m)}`,
    when: 'चुनाव कब है?',
    find: 'अपनी सीट खोजें',
    findS: 'सीट का नाम, नंबर या विधायक का नाम लिखें। या अपना ज़िला खोलें।',
    ph: 'सीट, नंबर या विधायक',
    seats: (n: number) => `${n} ${n === 1 ? 'सीट' : 'सीटें'}`,
    none: 'कोई सीट नहीं मिली। स्पेलिंग जाँचें।',
    today: 'आज किसके पास कितनी सीटें हैं',
    empty: (n: number) => `आज खाली सीटें (${n})`,
    vac: 'खाली',
    in22: (n: number, y: string) => `${y} में ${n}`,
    maj: (n: number) => `बहुमत के लिए ${n} चाहिए`,
    oth: 'अन्य',
    close: 'पिछली बार की सबसे करीबी सीटें',
    closeS: 'इन सीटों का फ़ैसला थोड़े से वोटों से हुआ था। 2027 में इन पर नज़र रखें।',
    by: (m: number) => `${num(m)} वोट से जीत`,
    named: 'अब तक घोषित उम्मीदवार',
    namedS: (n: number) => `${n} नाम, हर नाम किसी पार्टी की सूची या ख़बर से। नई सूची आते ही और जुड़ेंगे।`,
    namedNo: 'इस राज्य के लिए अभी किसी पार्टी की पक्की सूची हमारे रिकॉर्ड में नहीं है। सूची आते ही नाम यहाँ जुड़ेंगे।',
    list: (p: string, n: number, d: string) => `${p}: ${n} नाम, ${d}`,
    src: 'स्रोत',
    phase: 'पिछली बार आपके ज़िले में किस दिन वोट पड़े थे?',
    phaseS: 'इस बार का कार्यक्रम अलग हो सकता है। वह तारीखों के साथ आएगा।',
    ph1: (n: number) => `चरण ${n}`,
    roll: 'वोटर लिस्ट 2027',
    rollS: (d: string) => `फ़ाइनल लिस्ट ${d} को आएगी। उससे पहले अपना नाम देख लें।`,
    rollOut: (d: string) => `फ़ाइनल लिस्ट ${d} को आ चुकी है। अभी अपना नाम देख लें।`,
    rollL: 'अपना नाम कैसे देखें',
    qa: 'लोग ये भी पूछते हैं',
    more: '2027 की शुरुआत में यहाँ भी चुनाव हैं',
    moreL: (s: string) => `${s} चुनाव 2027`,
    st: (s: string) => `${s} के सभी नतीजे`,
    mla: (s: string) => `${s} विधायक लिस्ट`,
    msg: (h: string, u: string) => `${h}। तारीख, सीटें और उम्मीदवार एक ही जगह: ${u}`,
    srcN: 'भारत निर्वाचन आयोग: नतीजे और सदनों का कार्यकाल',
    checked: 'ख़बरें',
    loading: 'लोड हो रहा है…',
    err: 'पेज लोड नहीं हो सका',
    errS: 'अपना इंटरनेट देखें और दोबारा कोशिश करें।',
    retry: 'दोबारा कोशिश करें',
  },
};

const count = (list: RealSeatRecord[]) =>
  [...list.reduce((m, x) => m.set(x.leaderParty, (m.get(x.leaderParty) || 0) + 1), new Map<string, number>())].map(([p, n]) => ({ p, n })).sort((a, b) => b.n - a.n || a.p.localeCompare(b.p));

export const Election27Page: React.FC = () => {
  const { slug = '' } = useParams<{ slug: string }>();
  const state = slug.replace(/-2027$/, '');
  return VOTING_2027.includes(state) && slug.endsWith('-2027') ? <StateElection key={state} slug={state} /> : <PageMissing />;
};

const StateElection: React.FC<{ slug: string }> = ({ slug }) => {
  const { lang } = useApp();
  const t = T[lang];
  const [d, setD] = useState<{ file: Facts27; seats: RealSeatRecord[]; cm: { name: string; party: string } | null } | null>(null);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState('');
  const query = useDeferredValue(q.trim());

  const load = useCallback(() => {
    setFailed(false);
    Promise.all([loadFacts27(), loadStateBundle(slug), loadHome().catch(() => null)])
      .then(([file, b, home]) => {
        const cm = home?.states.find((s) => s.slug === slug)?.cm;
        setD({ file, seats: b.seats, cm: cm ? { name: cm.n, party: cm.p } : null });
      })
      .catch(() => setFailed(true));
  }, [slug]);
  useEffect(load, [load]);

  const short = useCallback((code: string) => partyShort(code, lang), [lang]);
  const m = useMemo(() => {
    if (!d) return null;
    const s = d.file.states[slug];
    const st = stateName(nameOf(slug), lang);
    const now = latestPerSeat(d.seats, 'Assembly');
    const general = d.seats.filter((x) => x.level === 'Assembly' && !x.isByElection);
    const genYear = general.reduce((a, x) => (x.year > a ? x.year : a), '');
    const house = houseSize(slug, now.length);
    const c: ElectionContext = {
      lang,
      slug,
      today: todayIso(),
      st,
      short: lang === 'hi' ? s.shortHi : s.short,
      house,
      majority: Math.floor(house / 2) + 1,
      sc: general.filter((x) => x.seatType === 'SC').length,
      stSeats: general.filter((x) => x.seatType === 'ST').length,
      s,
      file: d.file,
      genYear,
      byes: d.seats.filter((x) => x.level === 'Assembly' && x.isByElection).length,
      ...houseToday(now.map((x) => ({ slug: x.slug, year: x.year, bye: x.isByElection, party: x.leaderParty })), d.file),
      then: count(general),
      cm: d.cm,
      partyOf: short,
    };
    const byNo = new Map(now.map((x) => [x.constituencyNo, x]));
    return {
      c,
      now,
      byNo,
      close: general
        .filter((x) => x.marginNum && x.marginNum > 0)
        .sort((a, b) => a.marginNum! - b.marginNum!)
        .slice(0, 9),
      named: namedIn(d.file, slug, lang),
      phases: s.last.phases.length > 1 ? phaseDistricts(s, s.last.phases, lang, (n) => seatTitle(byNo.get(n)?.title || String(n))) : [],
    };
  }, [d, slug, lang, short]);

  const head = m ? electionHead(m.c) : null;
  const go = useGo(m ? slug : null);
  usePageTitle(head ? head.title : null);

  if (failed)
    return (
      <PageMessage title={t.err} text={t.errS}>
        <button type="button" className="btn" onClick={load}>
          {t.retry}
        </button>
      </PageMessage>
    );
  if (!m || !head)
    return (
      <div className="ip">
        <div className="miss" role="status">
          {t.loading}
        </div>
      </div>
    );

  const { c, now, byNo, close, named, phases } = m;
  const s = c.s;
  const date = (iso: string, y = true) => dateText(iso, lang, y);
  const lines = electionLines(c);
  const table = electionTable(c);
  const url = pageUrl(`/elections/${slug}-2027`);
  const max = Math.max(...c.now.map((x) => x.n), ...c.then.map((x) => x.n), c.majority);
  const was = new Map(c.then.map((x) => [x.p, x.n]));
  const shown = c.now.slice(0, 8);
  const rest = c.now.slice(8).reduce((a, x) => a + x.n, 0);
  const hits = query ? (/^\d+$/.test(query) ? now.filter((x) => String(x.constituencyNo) === query) : fitOrNearly(now, query, (x) => matchesText(query, [x.title, x.leaderName], x.searchEn), (x) => [x.title, x.leaderName])).slice(0, 40) : [];
  const row = (x: RealSeatRecord) => {
    const ch = changeOf(c.file, x.slug, x.year, x.isByElection);
    return (
    <li key={x.slug}>
      <Link className="row" to={seatPath(x.slug)}>
        <span className="no">{x.constituencyNo}</span>
        <PartySymbol code={x.leaderParty} size={34} />
        <span className="nm">
          <b>{seatTitle(x.title)}</b>
          {x.seatType !== 'GEN' && <span className="rst">{x.seatType}</span>}
          {ch.empty && <span className="rst">{t.vac}</span>}
          <small>
            {x.leaderName} · {partyTrail(short(x.leaderParty), ch.moved, lang, short)}
          </small>
        </span>
        <span className={`mg ${x.marginNum && x.marginNum < 1000 ? 'tight' : ''}`}>
          <b>{x.marginNum ? num(x.marginNum) : '—'}</b>
        </span>
        <IconChevronRight size={18} aria-hidden="true" />
      </Link>
    </li>
    );
  };

  return (
    <div className={`ip ${go ? 'go' : ''}`}>
      <section className="head lst">
        <div className="wrap">
          <Crumbs items={[{ label: t.home, to: '/' }, { label: t.el, to: '/elections' }, { label: t.moreL(c.short) }]} />
          <p className="kick">{t.kick(c.house, c.majority)}</p>
          <h1>{head.h1}</h1>
          <p className="hsub">{lines[0]}</p>
        </div>
      </section>

      <div className="wrap">
        <section className="card who e27">
          <h2 className="t">{t.when}</h2>
          <div className="tbw">
            <table className="two">
              <thead>
                <tr>
                  {table.head.map((x, i) => (
                    <th key={i} scope={i ? 'col' : undefined}>
                      {x}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((r) => (
                  <tr key={r[0]}>
                    <th scope="row">{r[0]}</th>
                    <td>{r[1]}</td>
                    <td className="new">{r[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="txt">
            {lines[1]} {lines[2]}
          </p>
          <ShareRow message={t.msg(head.h1, url)} url={url} />
        </section>

        <section className="sec" id="find">
          <h2>{t.find}</h2>
          <p className="sub">{t.findS}</p>
          <div className="find">
            <label className="sf">
              <IconSearch size={20} aria-hidden="true" />
              <input type="search" value={q} placeholder={t.ph} aria-label={t.ph} autoComplete="off" onChange={(e) => setQ(e.target.value)} />
            </label>
          </div>
          {query ? (
            <ol className="rows">{hits.length ? hits.map(row) : <li className="none">{t.none}</li>}</ol>
          ) : (
            <div className="gde dst">
              {s.districts.map((x) => {
                const list = numbersIn(x.seats)
                  .map((n) => byNo.get(n))
                  .filter((r): r is RealSeatRecord => Boolean(r));
                return (
                  <details key={x.name}>
                    <summary>
                      <span>
                        {lang === 'hi' ? x.hi : x.name} <small>{t.seats(list.length)}</small>
                      </span>
                      <IconChevronDown size={20} aria-hidden="true" />
                    </summary>
                    <ol className="rows">{list.map(row)}</ol>
                  </details>
                );
              })}
            </div>
          )}
        </section>

        <section className="sec" id="today">
          <h2>{t.today}</h2>
          <p className="sub">
            {todayNote(c)} {t.maj(c.majority)}.
          </p>
          <div className="card pad">
            <ul className="hb mk" style={{ ['--m' as string]: `${((c.majority / max) * 100).toFixed(1)}%` }}>
              {shown.map((x, i) => (
                <li key={x.p}>
                  <div className="ot" style={{ ['--c' as string]: partyColour(x.p) }}>
                    <span className="pn">
                      <PartySymbol code={x.p} size={28} />
                      <span title={partyLine(x.p, lang).main}>{short(x.p)}</span>
                      <small>{t.in22(was.get(x.p) || 0, c.genYear)}</small>
                    </span>
                    <span className="n">{x.n}</span>
                    <span className="tr">
                      <i style={{ ['--w' as string]: `${((x.n / max) * 100).toFixed(1)}%`, ['--d' as string]: `${i * 60}ms` }} />
                    </span>
                  </div>
                </li>
              ))}
            </ul>
            {rest > 0 && (
              <p className="fine">
                {t.oth}: {rest}
              </p>
            )}
            {c.empty.length > 0 && (
              <p className="fine vcs">
                <b>{t.empty(c.empty.length)}:</b>{' '}
                {c.empty.map((slug, i) => (
                  <React.Fragment key={slug}>
                    {i > 0 && ', '}
                    <Link to={seatPath(slug)}>{seatTitle(now.find((x) => x.slug === slug)!.title)}</Link>
                  </React.Fragment>
                ))}
              </p>
            )}
          </div>
        </section>

        <section className="sec" id="close">
          <h2>{t.close}</h2>
          <p className="sub">{t.closeS}</p>
          <div className="cl3">
            {close.map((x) => (
              <Link key={x.slug} className="lk" to={seatPath(x.slug)}>
                <PartySymbol code={x.leaderParty} size={36} />
                <span className="lt">
                  <b>{seatTitle(x.title)}</b>
                  <small>
                    {x.leaderName} · <em>{t.by(x.marginNum!)}</em>
                  </small>
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="sec" id="candidates">
          <h2>{t.named}</h2>
          <p className="sub">{named.length ? t.namedS(named.length) : t.namedNo}</p>
          {named.length > 0 && (
            <div className="gde cnd">
              {[...s.named]
                .sort((a, b) => b.on.localeCompare(a.on))
                .map((b, i) => (
                  <details key={`${b.party}-${b.on}`} open={i === 0 && Object.keys(b.names).length < 12}>
                    <summary>
                      <span className="pn">
                        <PartySymbol code={b.party} size={30} />
                        {t.list(short(b.party), Object.keys(b.names).length, date(b.on))}
                      </span>
                      <IconChevronDown size={20} aria-hidden="true" />
                    </summary>
                    <ol className="cnl">
                      {named
                        .filter((x) => x.party === b.party && x.on === b.on)
                        .map((x) => {
                          const seat = byNo.get(x.no);
                          return (
                            <li key={x.no}>
                              <Link to={seat ? seatPath(seat.slug) : '#'}>
                                <b>{x.name}</b>
                                <small>{seat ? seatTitle(seat.title) : x.no}</small>
                              </Link>
                            </li>
                          );
                        })}
                    </ol>
                    <p>
                      <a className="doc" href={b.source} target="_blank" rel="noopener noreferrer">
                        {t.src}
                      </a>
                    </p>
                  </details>
                ))}
            </div>
          )}
        </section>

        {s.note && (
          <p className="txt note27">
            {s.note[lang]}{' '}
            <a href={s.note.source} target="_blank" rel="noopener noreferrer">
              {t.src}
            </a>
          </p>
        )}

        {phases.length > 0 && (
          <section className="sec" id="phases">
            <h2>{t.phase}</h2>
            <p className="sub">{t.phaseS}</p>
            <ol className="phs">
              {phases.map((p) => (
                <li key={p.phase}>
                  <div>
                    <b>{date(p.date, false)}</b>
                    <small>
                      {t.ph1(p.phase)} · {t.seats(p.seats)}
                    </small>
                  </div>
                  <p>{p.districts.join(', ')}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section className="card nextv slim" id="voter-list">
          <IconListCheck size={26} aria-hidden="true" />
          <p>
            <b>{t.roll}.</b> {c.today >= s.roll.final ? t.rollOut(date(s.roll.final)) : t.rollS(date(s.roll.final))}{' '}
            <Link to={`/voter-list/${slug}`}>{t.rollL} →</Link>
          </p>
        </section>

        <Questions list={electionQuestions(c)} title={t.qa} rollTo={`/voter-list/${slug}`} />

        <section className="sec">
          <h2>{t.more}</h2>
          <div className="cl4" style={{ marginTop: 14 }}>
            {VOTING_2027.filter((x) => x !== slug).map((x) => (
              <MoreLink key={x} to={`/elections/${x}-2027`} icon={IconMap2} label={t.moreL(lang === 'hi' ? d!.file.states[x].shortHi : d!.file.states[x].short)} />
            ))}
            <MoreLink to={`/state/${slug}`} icon={IconMap2} label={t.st(c.st)} />
            <MoreLink to={`/vidhayak/${slug}`} icon={IconUsers} label={t.mla(c.st)} />
          </div>
        </section>

        <div style={{ marginTop: 28 }}>
          <SourceLine name={t.srcN} href={d!.file.termsSource} checked={date(d!.file.checked)}>
            {' · '}
            {t.checked}:{' '}
            {[d!.file.expected.source, ...s.news].map((u, i) => (
              <React.Fragment key={u}>
                {i > 0 && ', '}
                <a href={u} target="_blank" rel="noopener noreferrer">
                  {new URL(u).hostname.replace(/^www\./, '')}
                </a>
              </React.Fragment>
            ))}
          </SourceLine>
        </div>
      </div>
    </div>
  );
};
